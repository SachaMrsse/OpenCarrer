import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getCompany, setCompanyWebsite } from "@/lib/data/companies";
import { db, schema } from "@/lib/db";
import { normalizeDomain } from "@/lib/import/mapping";
import { findCompanyContacts, findCompanySite } from "./contacts";
import { ready } from "./enrich";
import { analyzeCompany } from "./intel";

const { companies, contacts } = schema;

export interface CompanyEdit {
  name: string;
  website: string;
  sector: string;
  location: string;
  tier: string;
  priority: string;
  notes: string;
}

/** Saves the fields the user typed. The website goes through the dedup check. */
export async function updateCompany(userId: string, id: string, v: CompanyEdit) {
  const company = await getCompany(userId, id);
  if (!company) throw new Error("Entreprise introuvable.");
  if (v.name.trim().toLowerCase() !== company.name.trim().toLowerCase()) {
    const [twin] = await db
      .select({ id: companies.id })
      .from(companies)
      .where(and(eq(companies.userId, userId), sql`lower(${companies.name}) = lower(${v.name.trim()})`))
      .limit(1);
    if (twin && twin.id !== id) throw new Error(`Une autre entreprise s'appelle déjà « ${v.name.trim()} ».`);
  }
  if (v.website && normalizeDomain(v.website) !== company.domain) await setCompanyWebsite(userId, id, v.website);
  if (!v.website && company.domain)
    await db
      .update(companies)
      .set({ domain: null, website: null })
      .where(and(eq(companies.userId, userId), eq(companies.id, id)));
  await db
    .update(companies)
    .set({
      name: v.name,
      sector: v.sector || null,
      location: v.location || null,
      tier: v.tier || null,
      priority: v.priority || null,
      notes: v.notes || null,
    })
    .where(and(eq(companies.userId, userId), eq(companies.id, id)));
}

/**
 * Everything Robin can learn about one company, cheapest first:
 * its site (1 Exa search, only when missing), a brief read from the site (1 Exa call),
 * then the people to write to (1 Hunter search, once per company ever).
 */
export async function enrichCompany(userId: string, id: string) {
  const company = await getCompany(userId, id);
  if (!company) throw new Error("Entreprise introuvable.");
  const [exa, hunter] = await Promise.all([ready(userId, "exa"), ready(userId, "hunter")]);
  if (!exa && !hunter) throw new Error("Connecte Exa ou Hunter dans Key & Connect.");
  const done: string[] = [];
  const notes: string[] = [];
  let website = company.website;

  if (!website && exa) {
    const d = await findCompanySite(exa.secret!, company.name, company.location);
    if (d) {
      await setCompanyWebsite(userId, id, d).then(
        () => {
          website = `https://${d}`;
          done.push(`site ${d}`);
        },
        (err: Error) => notes.push(err.message),
      );
    } else notes.push("site introuvable avec certitude");
  }

  if (website && exa && !company.intel) {
    await analyzeCompany(userId, id).then(
      () => done.push("résumé"),
      (err: Error) => notes.push(`résumé : ${err.message}`),
    );
  }

  // People: Exa (LinkedIn) first, Hunter only for Cœur companies. Either one is enough.
  {
    const [known] = await db
      .select({ n: sql<number>`count(*)`.mapWith(Number) })
      .from(contacts)
      .where(
        and(
          eq(contacts.userId, userId),
          eq(contacts.companyId, id),
          sql`${contacts.email} is not null and ${contacts.emailStatus} <> 'invalid'`,
        ),
      );
    if (known.n > 0) notes.push(`${known.n} contact${known.n > 1 ? "s" : ""} déjà connu${known.n > 1 ? "s" : ""}`);
    else if (company.tags.includes("enrich-tried")) notes.push("contacts déjà cherchés, sans résultat");
    else {
      const r = await findCompanyContacts(userId, id);
      // Only a search that really ran (and cost something) marks the company as tried.
      if (r.exaSearches + r.creditsUsed > 0)
        await db
          .update(companies)
          .set({ tags: sql`array_append(${companies.tags}, 'enrich-tried')` })
          .where(and(eq(companies.id, id), sql`not (${companies.tags} @> array['enrich-tried']::text[])`));
      if (r.mismatch) notes.push(`Hunter a confondu avec ${r.mismatch}`);
      else if (r.created) done.push(`${r.created} contact${r.created > 1 ? "s" : ""}`);
      else notes.push("aucun contact trouvé");
    }
  }
  return { done, notes };
}
