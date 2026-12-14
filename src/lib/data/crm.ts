import "server-only";
import { and, asc, count, eq, ilike, isNotNull, or, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { classifyRows, normalizeName, type ImportRow, type KnownData, type RowVerdict } from "@/lib/import/mapping";

const { contacts, companies, applications } = schema;

export async function loadKnown(userId: string): Promise<KnownData> {
  const rows = await db
    .select({
      fullName: contacts.fullName,
      email: contacts.email,
      linkedin: contacts.linkedinUrl,
      company: companies.name,
    })
    .from(contacts)
    .leftJoin(companies, eq(companies.id, contacts.companyId))
    .where(eq(contacts.userId, userId));
  const known: KnownData = { emails: new Set(), linkedins: new Set(), nameCompany: new Set() };
  for (const r of rows) {
    if (r.email) known.emails.add(r.email.toLowerCase());
    if (r.linkedin) known.linkedins.add(r.linkedin);
    if (r.company) known.nameCompany.add(`${normalizeName(r.fullName)}|${normalizeName(r.company)}`);
  }
  return known;
}

/** Domains already in the CRM: passed to search providers so they skip companies you know. */
export async function knownCompanyDomains(userId: string): Promise<string[]> {
  const rows = await db
    .select({ domain: companies.domain })
    .from(companies)
    .where(and(eq(companies.userId, userId), isNotNull(companies.domain)));
  return rows.map((r) => r.domain!);
}

export async function classifyForUser(userId: string, rows: ImportRow[]): Promise<RowVerdict[]> {
  return classifyRows(rows, await loadKnown(userId));
}

/** Inserts the rows classified as new. Companies are matched by domain, then by name. */
export async function importContacts(userId: string, rows: ImportRow[], source: string) {
  const verdicts = await classifyForUser(userId, rows);
  const fresh = rows.filter((_, i) => verdicts[i].status === "new");

  const existing = await db
    .select({ id: companies.id, name: companies.name, domain: companies.domain })
    .from(companies)
    .where(eq(companies.userId, userId));
  const byDomain = new Map(existing.filter((c) => c.domain).map((c) => [c.domain!, c.id]));
  const byName = new Map(existing.map((c) => [normalizeName(c.name), c.id]));

  let companiesCreated = 0;
  let contactsCreated = 0;

  await db.transaction(async (tx) => {
    for (const r of fresh) {
      let companyId: string | null = null;
      if (r.companyDomain && byDomain.has(r.companyDomain)) companyId = byDomain.get(r.companyDomain)!;
      else if (r.company && byName.has(normalizeName(r.company))) companyId = byName.get(normalizeName(r.company))!;
      else if (r.company || r.companyDomain) {
        const name = r.company ?? r.companyDomain!;
        const [created] = await tx
          .insert(companies)
          .values({
            userId,
            name,
            domain: r.companyDomain,
            website: r.companyDomain ? `https://${r.companyDomain}` : null,
            tags: ["import"],
          })
          .onConflictDoNothing()
          .returning({ id: companies.id });
        if (created) {
          companyId = created.id;
          companiesCreated++;
        } else if (r.companyDomain) {
          const [found] = await tx
            .select({ id: companies.id })
            .from(companies)
            .where(and(eq(companies.userId, userId), eq(companies.domain, r.companyDomain)));
          companyId = found?.id ?? null;
        }
        if (companyId) {
          if (r.companyDomain) byDomain.set(r.companyDomain, companyId);
          byName.set(normalizeName(name), companyId);
        }
      }

      const inserted = await tx
        .insert(contacts)
        .values({
          userId,
          companyId,
          fullName: r.fullName || r.email!,
          title: r.title,
          email: r.email,
          emailStatus: r.email ? "provided" : "unknown",
          linkedinUrl: r.linkedinUrl,
          notes: r.notes,
          source,
        })
        .onConflictDoNothing()
        .returning({ id: contacts.id });
      contactsCreated += inserted.length;
    }
  });

  return {
    contactsCreated,
    companiesCreated,
    duplicates: verdicts.filter((v) => v.status === "duplicate").length,
    invalid: verdicts.filter((v) => v.status === "invalid").length,
  };
}

export async function listContacts(userId: string, q?: string) {
  const term = q?.trim() ? `%${q.trim()}%` : null;
  return db
    .select({
      id: contacts.id,
      fullName: contacts.fullName,
      title: contacts.title,
      email: contacts.email,
      emailStatus: contacts.emailStatus,
      linkedinUrl: contacts.linkedinUrl,
      source: contacts.source,
      confidence: contacts.confidence,
      companyId: contacts.companyId,
      company: companies.name,
      isDemo: contacts.isDemo,
    })
    .from(contacts)
    .leftJoin(companies, eq(companies.id, contacts.companyId))
    .where(
      and(
        eq(contacts.userId, userId),
        term
          ? or(
              ilike(contacts.fullName, term),
              ilike(contacts.email, term),
              ilike(contacts.title, term),
              ilike(companies.name, term),
            )
          : undefined,
      ),
    )
    .orderBy(asc(contacts.fullName))
    .limit(500);
}

export async function listCompanies(userId: string, q?: string, followedOnly = false) {
  const term = q?.trim() ? `%${q.trim()}%` : null;
  const contactCount = db
    .select({ companyId: contacts.companyId, n: count().as("contact_n") })
    .from(contacts)
    .where(eq(contacts.userId, userId))
    .groupBy(contacts.companyId)
    .as("cc");
  const appCount = db
    .select({ companyId: applications.companyId, n: count().as("application_n") })
    .from(applications)
    .where(eq(applications.userId, userId))
    .groupBy(applications.companyId)
    .as("ac");
  return db
    .select({
      id: companies.id,
      name: companies.name,
      domain: companies.domain,
      sector: companies.sector,
      location: companies.location,
      isDemo: companies.isDemo,
      isFavorite: companies.isFavorite,
      source: companies.source,
      contacts: sql<number>`coalesce(${contactCount.n}, 0)`.mapWith(Number),
      applications: sql<number>`coalesce(${appCount.n}, 0)`.mapWith(Number),
    })
    .from(companies)
    .leftJoin(contactCount, eq(contactCount.companyId, companies.id))
    .leftJoin(appCount, eq(appCount.companyId, companies.id))
    .where(
      and(
        eq(companies.userId, userId),
        followedOnly ? eq(companies.isFavorite, true) : undefined,
        term
          ? or(ilike(companies.name, term), ilike(companies.domain, term), ilike(companies.sector, term))
          : undefined,
      ),
    )
    .orderBy(asc(companies.name))
    .limit(500);
}
