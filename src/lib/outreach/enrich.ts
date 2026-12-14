import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { setCompanyWebsite } from "@/lib/data/companies";
import { db, schema } from "@/lib/db";
import { normalizeDomain, normalizeName } from "@/lib/import/mapping";
import { getIntegration, hasCredentials } from "@/lib/integrations/registry";
import { resolveCredential } from "@/lib/integrations/credentials";
import { exaProvider } from "@/lib/search/providers/exa";
import { findCompanyContacts } from "./contacts";

const { companies, contacts } = schema;

// Directories and social networks: they talk about the company, they are not its site.
const AGGREGATORS =
  /(^|\.)(linkedin|wikipedia|crunchbase|welcometothejungle|indeed|glassdoor|facebook|twitter|x|instagram|youtube|medium|github|societe|pappers|lesechos|maddyness|techcrunch|bloomberg|dealroom|pitchbook)\.[a-z.]+$/;

/** True when a search result plausibly is the company's own site, not a news page about it. */
export function siteMatches(name: string, domain: string): boolean {
  if (AGGREGATORS.test(domain)) return false;
  const words = normalizeName(name).split(" ");
  const key = words.join("").replace(/[^a-z0-9]/g, "");
  // The registrable label: "fr.mistral.ai" -> "mistral", "kyutai.org" -> "kyutai".
  const parts = domain.split(".");
  const label = parts[Math.max(0, parts.length - 2)].replace(/[^a-z0-9]/g, "");
  if (key.length < 2 || label.length < 3) return false;
  if (label.includes(key)) return true;
  // "mistral" for "Mistral AI": the label must be a long enough part of the name, from its start.
  if (key.startsWith(label) && label.length >= 4) return true;
  const first = (words[0] ?? "").replace(/[^a-z0-9]/g, "");
  return first.length >= 4 && label.startsWith(first);
}

async function ready(userId: string, id: string) {
  const cred = await resolveCredential(userId, getIntegration(id)!);
  return hasCredentials(getIntegration(id)!, cred, Boolean(cred.ownerAccess)) ? cred : null;
}

export interface EnrichReport {
  processed: number;
  websites: number;
  contacts: number;
  hunterCredits: number;
  remaining: number;
  notes: string[];
}

/**
 * Completes followed companies, a few at a time to keep costs visible:
 * 1. no website -> one Exa search for the official site (kept only if it matches the name);
 * 2. website but no email -> Hunter domain search (recruiters first, then executives).
 * Nothing is guessed: an unsure site is left empty and reported.
 */
export async function enrichCompanies(userId: string, limit = 10): Promise<EnrichReport> {
  const [exa, hunter] = await Promise.all([ready(userId, "exa"), ready(userId, "hunter")]);
  if (!exa && !hunter) throw new Error("Connecte Exa et Hunter dans Paramètres > Connexions.");

  const todo = await db
    .select({ id: companies.id, name: companies.name, domain: companies.domain, location: companies.location })
    .from(companies)
    .where(
      and(
        eq(companies.userId, userId),
        eq(companies.isFavorite, true),
        sql`(${companies.domain} is null or not exists (
          select 1 from ${contacts}
          where ${contacts.companyId} = ${companies.id} and ${contacts.email} is not null
        ))`,
        // Companies already tried and left without a match are not retried forever.
        sql`not (${companies.tags} @> array['enrich-tried']::text[])`,
      ),
    )
    .orderBy(desc(companies.updatedAt));

  const report: EnrichReport = { processed: 0, websites: 0, contacts: 0, hunterCredits: 0, remaining: 0, notes: [] };
  // Only companies we can do something about right now: no website needs Exa, a website needs Hunter.
  const actionable = todo.filter((c) => (c.domain ? hunter : exa));
  for (const c of actionable.slice(0, limit)) {
    report.processed++;
    let domain = c.domain;
    // Marked as tried only when every search that ran finished without error.
    let finished = true;
    if (!domain && exa) {
      try {
        const hits = await exaProvider.search(exa.secret!, {
          query: `${c.name}${c.location ? ` ${c.location}` : ""} official website`,
          category: "company",
          numResults: 3,
        });
        const d = hits.map((h) => normalizeDomain(h.url)).find((x) => x && siteMatches(c.name, x));
        if (d) {
          await setCompanyWebsite(userId, c.id, d);
          domain = d;
          report.websites++;
        } else report.notes.push(`${c.name} : site introuvable avec certitude, à ajouter à la main.`);
      } catch (err) {
        finished = false;
        report.notes.push(`${c.name} : ${err instanceof Error ? err.message : "erreur Exa"}`);
      }
    }
    if (domain && hunter) {
      try {
        const r = await findCompanyContacts(userId, c.id);
        report.contacts += r.created;
        report.hunterCredits += r.creditsUsed;
        if (r.found === 0) report.notes.push(`${c.name} : aucun email public chez Hunter.`);
      } catch (err) {
        finished = false;
        report.notes.push(`${c.name} : ${err instanceof Error ? err.message : "erreur Hunter"}`);
      }
    } else if (domain && !hunter) {
      // Website found, contacts still to search once Hunter is connected.
      finished = false;
    }
    if (!finished) continue;
    await db
      .update(companies)
      .set({ tags: sql`array_append(${companies.tags}, 'enrich-tried')` })
      .where(and(eq(companies.id, c.id), sql`not (${companies.tags} @> array['enrich-tried']::text[])`));
  }
  report.remaining = Math.max(0, actionable.length - report.processed);
  const blocked = todo.length - actionable.length;
  if (blocked > 0)
    report.notes.push(
      `${blocked} entreprises attendent ${hunter ? "Exa (site à trouver)" : "Hunter (contacts à chercher)"} : connecte-le dans Paramètres > Connexions.`,
    );
  return report;
}
