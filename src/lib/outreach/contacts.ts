import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { domainSearch, emailStatusFromHunter, emailStatusFromVerifier, verifyAddress } from "@/lib/contacts/hunter";
import { getCompany, setCompanyWebsite } from "@/lib/data/companies";
import { siteMatches } from "./site-match";
import { db, schema } from "@/lib/db";
import { requireCredential } from "@/lib/integrations/credentials";

const { contacts } = schema;

/** Decision-makers for a spontaneous application: people team, founders and executives, in one search. */
export const DECISION_DEPARTMENTS = "hr,executive,management";
/** Enough to pick a decision-maker; more addresses cost more on per-address plans. */
export const CONTACTS_PER_SEARCH = 5;

/**
 * Finds the people to write to with a single Hunter search: HR, founders and executives together.
 * Without a website, Hunter searches by company name and the site it finds is kept when it matches.
 * Known addresses are skipped, never duplicated.
 */
export async function findCompanyContacts(userId: string, companyId: string) {
  const company = await getCompany(userId, companyId);
  if (!company) throw new Error("Entreprise introuvable.");
  const { secret } = await requireCredential(userId, "hunter");

  const r = await domainSearch(
    secret!,
    { domain: company.domain, company: company.name },
    { department: DECISION_DEPARTMENTS, limit: CONTACTS_PER_SEARCH },
  );
  // Hunter charges only searches that return something.
  const creditsUsed = r.emails.length > 0 ? 1 : 0;
  let domainFound: string | null = null;
  let mismatch: string | null = null;
  let emails = r.emails;
  if (!company.domain) {
    if (r.domain && siteMatches(company.name, r.domain)) {
      try {
        await setCompanyWebsite(userId, companyId, r.domain);
        domainFound = r.domain;
      } catch {
        // The site belongs to another followed company (a duplicate line): keep the people anyway.
      }
    } else if (emails.length > 0) {
      // Hunter matched the name to another company: its people are not the ones to write to.
      mismatch = r.domain ?? r.organization ?? "?";
      emails = [];
    }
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
  return {
    found: emails.length,
    created,
    known: emails.length - created,
    creditsUsed,
    pattern: r.pattern,
    domainFound,
    /** Domain Hunter picked for the name when it did not match this company (people not saved). */
    mismatch,
  };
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
