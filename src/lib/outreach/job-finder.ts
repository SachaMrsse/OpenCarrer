import "server-only";
import { and, eq, isNotNull, or } from "drizzle-orm";
import { ask, profileContext } from "@/lib/ai/improve";
import { createApplication } from "@/lib/data/applications";
import { db, schema } from "@/lib/db";
import { anyOf, profilePlaces } from "@/lib/geo/places";
import { normalizeDomain } from "@/lib/import/mapping";
import { requireCredential } from "@/lib/integrations/credentials";
import { SEARCH_TYPES } from "@/lib/profile/search";
import { exaProvider } from "@/lib/search/providers/exa";
import type { SearchResult } from "@/lib/search/interfaces/search-provider";
import type { CompanyHit } from "./discover";

// Where job posts live. LinkedIn Jobs pages are public: no login, no LinkedIn account needed.
const JOB_BOARDS: Record<string, string> = {
  "linkedin.com": "LinkedIn",
  "welcometothejungle.com": "Welcome to the Jungle",
  "jobteaser.com": "JobTeaser",
  "jobs.lever.co": "Lever",
  "boards.greenhouse.io": "Greenhouse",
  "job-boards.greenhouse.io": "Greenhouse",
  "jobs.ashbyhq.com": "Ashby",
  "apply.workable.com": "Workable",
  "jobs.smartrecruiters.com": "SmartRecruiters",
  "hellowork.com": "HelloWork",
  "indeed.com": "Indeed",
  "fr.indeed.com": "Indeed",
  // New Zealand and Australia: Seek is where most offers are posted.
  "seek.co.nz": "Seek",
  "seek.com.au": "Seek",
  "trademe.co.nz": "Trade Me Jobs",
  "nz.indeed.com": "Indeed",
  "au.indeed.com": "Indeed",
};

/** A post that says it is closed. */
const CLOSED =
  /no longer accepting applications|this job (has )?expired|n'accepte plus de candidatures|offre (expirée|pourvue)/i;

/** A page of job posts (a list counts): never a LinkedIn profile, post or article. */
function isJobListing(url: string) {
  if (/linkedin\.com/.test(url)) return /\/jobs\//.test(url);
  if (/seek\.(co\.nz|com\.au)/.test(url)) return /\/job\/\d+|\/jobs?[/?-]|[?&]where=/.test(url);
  if (/trademe\.co\.nz/.test(url)) return /\/a\/jobs\//.test(url);
  return true;
}

/** A single job post (not a search page, a profile or an article) on a board that needs the check. */
function isJobPage(url: string) {
  if (/linkedin\.com/.test(url)) return /\/jobs\/view\//.test(url);
  if (/seek\.(co\.nz|com\.au)/.test(url)) return /\/job\/\d+/.test(url);
  if (/trademe\.co\.nz/.test(url)) return /\/jobs\/.*\/listing\/\d+/.test(url) || /\/listing\/\d+/.test(url);
  return true;
}

/** Offers below this fit are not added: Intéressant must stay worth reading. */
const MIN_SCORE = 55;

export interface FinderOptions {
  /** Your own words ("stage VC Paris"); empty = built from the profile. */
  query?: string;
  /** English place from the profile (checked by the caller); empty = one of the profile's places. */
  place?: string;
  /** One role from the profile; empty = up to three of them. */
  role?: string;
}

export interface FinderResult {
  found: number;
  added: number;
  joined: number;
  skipped: number;
  top: { company: string; title: string; score: number }[];
}

interface Scored {
  i: number;
  job: boolean;
  company: string;
  title: string;
  location: string;
  score: number;
  why: string;
}

async function profileQueries(userId: string, o: FinderOptions) {
  const [p] = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, userId));
  const type = SEARCH_TYPES.find((t) => t.id === p?.searchType)?.en.replace(/^an? /, "") ?? "internship";
  // Scoop: without a chosen place, each run tries another of the profile's places.
  const place = o.place ?? anyOf(profilePlaces(p?.targetLocations ?? []))?.en ?? "";
  if (o.query?.trim()) return [`${type} ${o.query.trim()}${place ? ` in ${place}` : ""}`];
  const all = p?.targetRoles.length ? [...p.targetRoles].sort(() => Math.random() - 0.5) : ["business"];
  const roles = o.role ? [o.role] : all.slice(0, 3);
  return roles.map((r) => `${type} job offer ${r}${place ? ` in ${place}` : ""}`);
}

/** Career pages of the companies you follow (Suivre or Cœur): offers there are the best leads. */
async function followedDomains(userId: string) {
  const rows = await db
    .select({ domain: schema.companies.domain })
    .from(schema.companies)
    .where(
      and(
        eq(schema.companies.userId, userId),
        isNotNull(schema.companies.domain),
        or(eq(schema.companies.isFavorite, true), eq(schema.companies.isCore, true)),
      ),
    )
    .limit(25);
  return rows.map((r) => r.domain!);
}

function sourceLabel(url: string, careers: Set<string>) {
  const d = normalizeDomain(url) ?? "";
  const board = Object.entries(JOB_BOARDS).find(([k]) => d === k || d.endsWith(`.${k}`));
  if (board) return board[1];
  return careers.has(d) ? "Site carrière" : d;
}

/** Without an AI: the share of the profile's words found in the post. Rough, but never empty. */
function keywordScore(r: SearchResult, words: string[]) {
  const text = `${r.title} ${r.text ?? ""}`.toLowerCase();
  const hit = words.filter((w) => text.includes(w)).length;
  return Math.min(90, Math.round((hit / Math.max(words.length, 1)) * 100) + 30);
}

async function scoreWithAI(userId: string, hits: SearchResult[]): Promise<Scored[]> {
  const context = await profileContext(userId);
  const list = hits
    .map((h, i) => `[${i}] ${h.title}\n${h.url}\n${(h.text ?? "").replace(/\s+/g, " ").slice(0, 500)}`)
    .join("\n\n");
  const out = await ask(
    userId,
    `Tu es un recruteur qui trie des offres pour un candidat. Pour chaque résultat, dis si c'est une vraie offre d'emploi ouverte (pas une liste, pas un article), puis note de 0 à 100 sa pertinence pour ce candidat : type de contrat, poste, secteur, lieu, niveau. Sois exigeant : 80+ seulement si tout colle. Réponds uniquement en JSON : un tableau d'objets {"i": numéro, "job": true|false, "company": "nom de l'entreprise qui recrute", "title": "intitulé court du poste", "location": "ville ou pays", "score": 0-100, "why": "raison en 12 mots max, en français"}.`,
    `Profil du candidat :\n${context}\n\nRésultats :\n${list}`,
    3000,
  );
  const json = out.slice(out.indexOf("["), out.lastIndexOf("]") + 1);
  const parsed = JSON.parse(json) as Scored[];
  return parsed.filter((s) => Number.isInteger(s.i) && hits[s.i]);
}

/**
 * The job round: Exa looks on job boards (LinkedIn Jobs, Welcome to the Jungle, Lever,
 * Greenhouse…) and on the career pages of the companies you follow; the AI keeps real, open
 * offers and scores their fit with your profile. The good ones land in Suivi > Intéressant,
 * with the link to apply. About 2 to 4 Exa searches and one AI call.
 */
export async function findOffers(userId: string, o: FinderOptions = {}): Promise<FinderResult> {
  const { secret } = await requireCredential(userId, "exa");
  const queries = await profileQueries(userId, o);
  const careers = await followedDomains(userId);
  const searches: Promise<SearchResult[]>[] = queries.slice(0, 3).map((query) =>
    // No date filter: job pages rarely carry one, and Exa then returns profiles instead.
    // Closed posts are dropped below, the AI checks the rest.
    exaProvider.search(secret!, {
      query,
      numResults: 10,
      includeDomains: Object.keys(JOB_BOARDS),
      textChars: 600,
    }),
  );
  if (careers.length && !o.query)
    searches.push(
      exaProvider.search(secret!, {
        query: `${queries[0]} careers page open position`,
        numResults: 10,
        includeDomains: careers,
        textChars: 600,
      }),
    );
  const settled = await Promise.allSettled(searches);
  if (settled.every((s) => s.status === "rejected")) throw (settled[0] as PromiseRejectedResult).reason;

  const known = new Set(
    (
      await db
        .select({ url: schema.applications.sourceUrl })
        .from(schema.applications)
        .where(and(eq(schema.applications.userId, userId), isNotNull(schema.applications.sourceUrl)))
    ).map((r) => r.url),
  );
  const seen = new Set<string>();
  const hits = settled
    .flatMap((s) => (s.status === "fulfilled" ? s.value : []))
    .filter((r) => {
      // LinkedIn, Seek, Trade Me: only the job pages, not profiles, posts or search pages.
      if (!isJobPage(r.url) || CLOSED.test(r.text ?? "")) return false;
      if (known.has(r.url) || seen.has(r.url)) return false;
      seen.add(r.url);
      return true;
    })
    .slice(0, 24);
  if (hits.length === 0) return { found: 0, added: 0, joined: 0, skipped: 0, top: [] };

  let scored: Scored[];
  try {
    scored = await scoreWithAI(userId, hits);
  } catch {
    const words = queries
      .join(" ")
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3);
    scored = hits.map((h, i) => ({
      i,
      job: true,
      company: normalizeDomain(h.url) ?? "",
      title: h.title.slice(0, 120),
      location: "",
      score: keywordScore(h, words),
      why: "Note estimée sans IA (mots du profil).",
    }));
  }

  const careerSet = new Set(careers);
  const kept = scored.filter((s) => s.job && s.company && s.score >= MIN_SCORE).sort((a, b) => b.score - a.score);
  let added = 0;
  let joined = 0;
  for (const s of kept) {
    const h = hits[s.i];
    const app = await createApplication(userId, {
      kind: "job",
      title: s.title.slice(0, 200),
      companyName: s.company.slice(0, 200),
      sourceUrl: h.url,
      source: sourceLabel(h.url, careerSet),
      status: "discovered",
      matchScore: Math.max(0, Math.min(100, Math.round(s.score))),
      notes: [s.why, s.location && `Lieu : ${s.location}`].filter(Boolean).join("\n"),
    });
    if (app.mergedInto) joined++;
    else added++;
  }
  return {
    found: hits.length,
    added,
    joined,
    skipped: hits.length - kept.length,
    top: kept.slice(0, 3).map((s) => ({ company: s.company, title: s.title, score: s.score })),
  };
}

/** "Qonto hiring Talent Acquisition Intern in Paris | LinkedIn" -> Qonto. */
function companyFromTitle(title: string) {
  return title.match(/^(.{2,60}?) hiring /)?.[1]?.trim() ?? null;
}

/**
 * Tour 1, "companies that are hiring": job posts on LinkedIn Jobs, Seek, Welcome to the Jungle…
 * tell which companies recruit right now. 1 Exa search and 1 AI call to read who posted them.
 * The site of each company is found later, in tour 2.
 */
export async function hiringCompanies(userId: string, query: string, n = 10) {
  const { secret } = await requireCredential(userId, "exa");
  // Lists of posts count too (a Trade Me or LinkedIn search page names many employers).
  const results = (
    await exaProvider.search(secret!, {
      query: `${query} jobs`,
      numResults: 20,
      includeDomains: Object.keys(JOB_BOARDS),
      textChars: 1500,
    })
  ).filter((r) => isJobListing(r.url) && !CLOSED.test(r.text ?? ""));
  if (results.length === 0) return [];

  let found: { i: number; company: string; title: string }[] = [];
  try {
    const out = await ask(
      userId,
      'Ces pages sont des offres d\'emploi ou des listes d\'offres. Pour chaque offre ouverte que tu y vois (plusieurs par page si c\'est une liste), donne le nom de l\'entreprise qui recrute (pas le site d\'offres, pas un cabinet de recrutement) et l\'intitulé court du poste. N\'invente rien. Réponds uniquement en JSON : [{"i": numéro de la page, "company": "...", "title": "..."}]',
      results.map((r, i) => `[${i}] ${r.title}\n${(r.text ?? "").replace(/\s+/g, " ").slice(0, 1200)}`).join("\n\n"),
      3000,
    );
    found = JSON.parse(out.slice(out.indexOf("["), out.lastIndexOf("]") + 1));
  } catch {
    found = results.flatMap((r, i) => {
      const company = companyFromTitle(r.title);
      return company ? [{ i, company, title: r.title.replace(/\s*\|.*$/, "").slice(0, 100) }] : [];
    });
  }

  const known = new Set(
    (
      await db.select({ name: schema.companies.name }).from(schema.companies).where(eq(schema.companies.userId, userId))
    ).map((c) => c.name.trim().toLowerCase()),
  );
  const seen = new Set<string>();
  const hits: CompanyHit[] = [];
  for (const f of found) {
    const r = results[f.i];
    const key = f.company?.trim().toLowerCase();
    if (!r || !key || known.has(key) || seen.has(key) || /recruit|recrutement|staffing|talent agency/i.test(key))
      continue;
    seen.add(key);
    hits.push({
      name: f.company.trim().slice(0, 80),
      domain: "",
      url: r.url,
      snippet: `Recrute : ${f.title} (${sourceLabel(r.url, new Set())})`,
    });
    if (hits.length >= n) break;
  }
  return hits;
}
