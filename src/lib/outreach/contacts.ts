import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { domainSearch, emailStatusFromHunter, emailStatusFromVerifier, verifyAddress } from "@/lib/contacts/hunter";
import { getCompany } from "@/lib/data/companies";
import { db, schema } from "@/lib/db";
import { requireCredential } from "@/lib/integrations/credentials";

const { contacts } = schema;

/**
 * Finds recruiters / HR first, then founders and executives (small companies
 * often have no HR team). Known addresses are skipped, never duplicated.
 */
export async function findCompanyContacts(userId: string, companyId: string) {
  const company = await getCompany(userId, companyId);
  if (!company) throw new Error("Entreprise introuvable.");
  if (!company.domain) throw new Error("Ajoute d'abord le site web de l'entreprise (Hunter cherche par domaine).");
  const { secret } = await requireCredential(userId, "hunter");

  const hr = await domainSearch(secret!, company.domain, { department: "hr", limit: 10 });
  let emails = hr.emails;
  let creditsUsed = 1;
  if (emails.length < 3) {
    const exec = await domainSearch(secret!, company.domain, { department: "executive,management", limit: 10 });
    emails = [...emails, ...exec.emails];
    creditsUsed++;
  }

  let created = 0;
  for (const e of emails) {
    const name = [e.first_name, e.last_name].filter(Boolean).join(" ") || e.value.split("@")[0];
    const inserted = await db
      .insert(contacts)
      .values({
        userId,
        companyId,
        fullName: name,
        title: e.position,
        email: e.value.toLowerCase(),
        emailStatus: emailStatusFromHunter(e),
        confidence: e.confidence,
        department: e.department,
        linkedinUrl: e.linkedin,
        sources: e.sources.slice(0, 3).map((s) => ({ uri: s.uri, seen: s.extracted_on })),
        source: "hunter",
        verifiedAt: e.verification?.status === "valid" && e.verification.date ? new Date(e.verification.date) : null,
      })
      .onConflictDoNothing()
      .returning({ id: contacts.id });
    created += inserted.length;
  }
  return { found: emails.length, created, known: emails.length - created, creditsUsed, pattern: hr.pattern };
}

/** Checks one address with Hunter's verifier (0.5 credit). */
export async function verifyContactEmail(userId: string, contactId: string) {
  const [c] = await db
    .select()
    .from(contacts)
    .where(and(eq(contacts.userId, userId), eq(contacts.id, contactId)));
  if (!c?.email) throw new Error("Ce contact n'a pas d'email.");
  const { secret } = await requireCredential(userId, "hunter");
  const r = await verifyAddress(secret!, c.email);
  const status = emailStatusFromVerifier(r.status, c.emailStatus);
  await db
    .update(contacts)
    .set({
      emailStatus: status,
      confidence: r.score,
      verifiedAt: status === "verified" ? sql`now()` : c.verifiedAt,
    })
    .where(eq(contacts.id, c.id));
  return { status, hunterStatus: r.status, score: r.score };
}

export async function addManualContact(
  userId: string,
  companyId: string | null,
  v: { fullName: string; title?: string; email?: string; linkedinUrl?: string },
) {
  const inserted = await db
    .insert(contacts)
    .values({
      userId,
      companyId,
      fullName: v.fullName,
      title: v.title || null,
      email: v.email?.toLowerCase() || null,
      emailStatus: v.email ? "provided" : "unknown",
      linkedinUrl: v.linkedinUrl || null,
      source: "manuel",
    })
    .onConflictDoNothing()
    .returning({ id: contacts.id });
  return inserted.length > 0;
}

export async function deleteContact(userId: string, id: string) {
  await db.delete(contacts).where(and(eq(contacts.userId, userId), eq(contacts.id, id)));
}
