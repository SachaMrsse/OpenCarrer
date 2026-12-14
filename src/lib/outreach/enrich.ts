import "server-only";
import { and, asc, desc, eq, inArray, isNull, notInArray, or, sql } from "drizzle-orm";
import { setCompanyWebsite } from "@/lib/data/companies";
import { db, schema } from "@/lib/db";
import { normalizeDomain } from "@/lib/import/mapping";
import { getIntegration, hasCredentials } from "@/lib/integrations/registry";
import { resolveCredential } from "@/lib/integrations/credentials";
import { exaProvider } from "@/lib/search/providers/exa";
import { findCompanyContacts } from "./contacts";
import { siteMatches } from "./site-match";
import { SKIP_CONTACT_SEARCH, type TierId } from "./tiers";

export { siteMatches } from "./site-match";

const { companies, contacts } = schema;
const SITE_TRIED = "site-tried";
// Talent acquisition or HR, as in roleRank: a company that already has one with an email is done.
const HR_TITLE =
  "(talent|recrut|recruit|sourcing|\\mdrh\\M|\\mrh\\M|\\mhr\\M|people|ressources humaines|human resources)";

export async function ready(userId: string, id: string) {
  const cred = await resolveCredential(userId, getIntegration(id)!);
  return hasCredentials(getIntegration(id)!, cred, Boolean(cred.ownerAccess)) ? cred : null;
}

export interface EnrichReport {
  processed: number;
  websites: number;
  contacts: number;
  hunterCredits: number;
  exaSearches: number;
  remaining: number;
  notes: string[];
}

/**
 * Companies that still need a talent acquisition or HR email, best first (priority A, then score).
 * Already found, already tried and, unless asked, big groups (where a cold email to HR rarely
 * works) are left out: no credit is spent on them.
 */
export async function enrichQueue(userId: string, tier?: TierId) {
  return db
    .select({
      id: companies.id,
      name: companies.name,
      domain: companies.domain,
      location: companies.location,
      tags: companies.tags,
    })
    .from(companies)
    .where(
      and(
        eq(companies.userId, userId),
        eq(companies.isFavorite, true),
        tier ? eq(companies.tier, tier) : or(isNull(companies.tier), notInArray(companies.tier, SKIP_CONTACT_SEARCH)),
        sql`not exists (
          select 1 from ${contacts}
          where ${contacts.companyId} = ${companies.id} and ${contacts.email} is not null
            and ${contacts.emailStatus} <> 'invalid'
            and ${contacts.title} ~* ${HR_TITLE}
        )`,
        sql`not (${companies.tags} @> array['enrich-tried']::text[])`,
      ),
    )
    .orderBy(sql`${companies.priority} asc nulls last`, desc(companies.score), asc(companies.name));
}

/**
 * Completes a batch of companies with the fewest paid calls:
 * - Hunter connected: one search per company (by site, or by name when the site is unknown);
 *   Hunter charges it only if it finds someone.
 * - Hunter not connected: one Exa search to find the official site, so the company is ready later.
 * Nothing is guessed: an unsure site is left empty and reported.
 */
export async function enrichCompanies(userId: string, limit = 10, tier?: TierId): Promise<EnrichReport> {
  const [exa, hunter] = await Promise.all([ready(userId, "exa"), ready(userId, "hunter")]);
  if (!exa && !hunter) throw new Error("Connecte Hunter (ou Exa pour les sites) dans Paramètres > Connexions.");

  const all = await enrichQueue(userId, tier);
  // Without Hunter, only companies without a site, never searched on Exa before, are worth a search.
  const queue = hunter ? all : all.filter((c) => !c.domain && !c.tags.includes(SITE_TRIED));
  const report: EnrichReport = {
    processed: 0,
    websites: 0,
    contacts: 0,
    hunterCredits: 0,
    exaSearches: 0,
    remaining: 0,
    notes: [],
  };
  const tried: string[] = [];
  const siteTried: string[] = [];

  for (const c of queue.slice(0, limit)) {
    report.processed++;
    try {
      if (hunter) {
        const r = await findCompanyContacts(userId, c.id);
        report.contacts += r.created;
        report.hunterCredits += r.creditsUsed;
        report.exaSearches += r.exaSearches;
        if (r.domainFound) report.websites++;
        if (r.mismatch)
          report.notes.push(
            `${c.name} : Hunter a trouvé une autre entreprise (${r.mismatch}), contacts ignorés. Ajoute le site à la main.`,
          );
        else if (r.found === 0)
          report.notes.push(
            `${c.name} : personne trouvée chez Hunter${c.domain ? "" : " (ajoute le site pour une recherche plus précise)"}.`,
          );
        // Tried once, with or without result: not retried automatically (that would cost again).
        tried.push(c.id);
      } else if (exa) {
        report.exaSearches++;
        const hits = await exaProvider.search(exa.secret!, {
          query: `${c.name}${c.location ? ` ${c.location}` : ""} official website`,
          category: "company",
          numResults: 3,
        });
        const d = hits.map((h) => normalizeDomain(h.url)).find((x) => x && siteMatches(c.name, x));
        if (d) {
          await setCompanyWebsite(userId, c.id, d);
          report.websites++;
        } else report.notes.push(`${c.name} : site introuvable avec certitude, à ajouter à la main.`);
        // Searched once on Exa: not paid again. Hunter can still look it up by name later.
        siteTried.push(c.id);
      }
    } catch (err) {
      report.notes.push(`${c.name} : ${err instanceof Error ? err.message : "erreur"}`);
      // A quota or key error will hit every next company too: stop here, nothing more is spent.
      if (/quota|clé|refusé|Trop de requêtes/i.test(String(err))) break;
    }
  }
  for (const [ids, tag] of [
    [tried, "enrich-tried"],
    [siteTried, SITE_TRIED],
  ] as const)
    if (ids.length > 0)
      await db
        .update(companies)
        .set({ tags: sql`array_append(${companies.tags}, ${tag})` })
        .where(and(inArray(companies.id, [...ids]), sql`not (${companies.tags} @> array[${tag}]::text[])`));

  report.remaining = Math.max(0, queue.length - report.processed);
  if (!hunter) report.notes.push("Connecte Hunter pour trouver les décideurs et leurs emails.");
  return report;
}
