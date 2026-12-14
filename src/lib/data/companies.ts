import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { normalizeDomain } from "@/lib/import/mapping";

const { companies, contacts, applications, emailDrafts } = schema;

export async function getCompany(userId: string, id: string) {
  const [row] = await db
    .select()
    .from(companies)
    .where(and(eq(companies.userId, userId), eq(companies.id, id)));
  return row ?? null;
}

export interface NewCompany {
  name: string;
  website?: string | null;
  description?: string | null;
  location?: string | null;
  sector?: string | null;
  source: string;
  follow?: boolean;
}

/** Adds a company once: an existing row with the same domain is reused (and followed if asked). */
export async function upsertCompany(userId: string, c: NewCompany) {
  const domain = c.website ? normalizeDomain(c.website) : null;
  if (domain) {
    const [existing] = await db
      .select()
      .from(companies)
      .where(and(eq(companies.userId, userId), eq(companies.domain, domain)));
    if (existing) {
      if (c.follow && !existing.isFavorite) {
        await db.update(companies).set({ isFavorite: true }).where(eq(companies.id, existing.id));
      }
      return { company: existing, created: false };
    }
  }
  const [company] = await db
    .insert(companies)
    .values({
      userId,
      name: c.name.slice(0, 200),
      domain,
      website: domain ? `https://${domain}` : null,
      description: c.description?.slice(0, 2000) || null,
      location: c.location || null,
      sector: c.sector || null,
      source: c.source,
      isFavorite: c.follow ?? false,
    })
    .returning();
  return { company, created: true };
}

export async function setFollow(userId: string, id: string, follow: boolean) {
  await db
    .update(companies)
    .set({ isFavorite: follow })
    .where(and(eq(companies.userId, userId), eq(companies.id, id)));
}

export async function updateCompanyNotes(userId: string, id: string, notes: string) {
  await db
    .update(companies)
    .set({ notes: notes || null })
    .where(and(eq(companies.userId, userId), eq(companies.id, id)));
}

export async function deleteCompany(userId: string, id: string) {
  await db.delete(companies).where(and(eq(companies.userId, userId), eq(companies.id, id)));
}

export function companyContacts(userId: string, companyId: string) {
  return db
    .select()
    .from(contacts)
    .where(and(eq(contacts.userId, userId), eq(contacts.companyId, companyId)))
    .orderBy(desc(contacts.confidence), asc(contacts.fullName));
}

export function companyApplications(userId: string, companyId: string) {
  return db
    .select()
    .from(applications)
    .where(and(eq(applications.userId, userId), eq(applications.companyId, companyId)))
    .orderBy(desc(applications.createdAt));
}

export function companyDrafts(userId: string, companyId: string) {
  return db
    .select()
    .from(emailDrafts)
    .where(and(eq(emailDrafts.userId, userId), eq(emailDrafts.companyId, companyId)))
    .orderBy(desc(emailDrafts.createdAt));
}
