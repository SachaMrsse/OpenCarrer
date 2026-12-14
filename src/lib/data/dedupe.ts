import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { duplicateGroups } from "@/lib/outreach/company-key";

const { companies, contacts, applications, emailDrafts } = schema;

// Fields copied from a duplicate when the kept company has none.
const FILL = [
  "domain",
  "website",
  "description",
  "sector",
  "sizeRange",
  "location",
  "country",
  "tier",
  "target",
  "priority",
  "score",
  "careersUrl",
  "intel",
  "intelUpdatedAt",
  "notes",
] as const;

/**
 * Merges companies that are the same one (same name once cleaned, or same domain): people,
 * applications and drafts move to one company, empty fields are filled from the others,
 * then the duplicates are deleted. Returns how many companies were removed.
 */
export async function mergeDuplicateCompanies(userId: string): Promise<number> {
  const rows = await db.select().from(companies).where(eq(companies.userId, userId));
  const groups = duplicateGroups(
    rows.map((r) => ({
      ...r,
      filled: FILL.filter((f) => r[f] !== null && r[f] !== "").length,
    })),
  );
  let removed = 0;
  for (const [keep, ...dupes] of groups) {
    const ids = dupes.map((d) => d.id);
    const patch: Record<string, unknown> = {};
    for (const f of FILL) {
      if (keep[f] !== null && keep[f] !== "") continue;
      const from = dupes.find((d) => d[f] !== null && d[f] !== "");
      if (from) patch[f] = from[f];
    }
    patch.isFavorite = keep.isFavorite || dupes.some((d) => d.isFavorite);
    patch.tags = [...new Set([keep, ...dupes].flatMap((d) => d.tags ?? []))];
    await db.transaction(async (tx) => {
      await tx.update(contacts).set({ companyId: keep.id }).where(inArray(contacts.companyId, ids));
      await tx.update(applications).set({ companyId: keep.id }).where(inArray(applications.companyId, ids));
      await tx.update(emailDrafts).set({ companyId: keep.id }).where(inArray(emailDrafts.companyId, ids));
      // Delete first: the domain is unique per user and may move to the kept company.
      await tx.delete(companies).where(and(eq(companies.userId, userId), inArray(companies.id, ids)));
      await tx
        .update(companies)
        .set({ ...patch, updatedAt: sql`now()` })
        .where(eq(companies.id, keep.id));
    });
    removed += ids.length;
  }
  return removed;
}
