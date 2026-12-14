import "server-only";
import { fillFromPatterns } from "@/lib/data/email-patterns";
import { and, eq, sql } from "drizzle-orm";
import {
  domainSearch,
  emailFinder,
  emailStatusFromHunter,
  emailStatusFromVerifier,
  verifyAddress,
} from "@/lib/contacts/hunter";
import { exaProvider } from "@/lib/search/providers/exa";
import { getIntegration } from "@/lib/integrations/registry";
import { parsePersonHit } from "./linkedin";
import { roleRank } from "./targets";
import { getCompany, setCompanyWebsite } from "@/lib/data/companies";
import { siteMatches } from "./site-match";
import { db, schema } from "@/lib/db";
import { requireCredential, resolveCredential } from "@/lib/integrations/credentials";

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

  // The goal is talent acquisition or HR. If Hunter gave none with an email, look for their
  // LinkedIn profile with Exa, then ask Hunter for that one person's address.
  const people = mismatch
    ? null
    : // A failed Exa search (quota, key) must not lose what Hunter already found and charged.
      await findPeopleTeam(userId, companyId, company.name, company.domain ?? domainFound, secret!).catch(() => null);
  // Colleagues found without an address get the company's format (free, marked as guessed).
  const fromPattern = mismatch ? 0 : await fillFromPatterns(userId, { companyId, hint: r.pattern });
  return {
    fromPattern,
    found: emails.length + (people?.created ?? 0),
    created: created + (people?.created ?? 0),
    known: emails.length - created,
    creditsUsed: creditsUsed + (people?.finderCredits ?? 0),
    exaSearches: people?.exaSearches ?? 0,
    linkedinFound: people?.created ?? 0,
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
  // A new address teaches the format, a new name without one gets it.
  if (inserted.length > 0 && companyId) await fillFromPatterns(userId, { companyId });
  return inserted.length > 0;
}

export async function deleteContact(userId: string, id: string) {
  await db.delete(contacts).where(and(eq(contacts.userId, userId), eq(contacts.id, id)));
}

/** At most this many LinkedIn profiles get an email lookup per company (1 Hunter credit each, if found). */
const PEOPLE_LOOKUPS = 2;

async function findPeopleTeam(
  userId: string,
  companyId: string,
  name: string,
  domain: string | null,
  hunterKey: string,
) {
  const known = await db
    .select({
      title: contacts.title,
      email: contacts.email,
      emailStatus: contacts.emailStatus,
      linkedinUrl: contacts.linkedinUrl,
    })
    .from(contacts)
    .where(and(eq(contacts.userId, userId), eq(contacts.companyId, companyId)));
  const hasHr = known.some((c) => c.email && c.emailStatus !== "invalid" && roleRank(c.title) <= 2);
  if (hasHr) return null;
  const exa = await resolveCredential(userId, getIntegration("exa")!);
  if (!exa.secret) return null;

  const hits = await exaProvider.search(exa.secret, {
    query: `${name} talent acquisition OR recruteur OR DRH OR head of people`,
    category: "people",
    numResults: 8,
    textChars: 300,
  });
  const seen = new Set(known.map((c) => c.linkedinUrl).filter(Boolean));
  const profiles = hits
    .map((h) => parsePersonHit(h, name))
    .filter((p) => p !== null && !seen.has(p.linkedinUrl) && roleRank(p.headline) <= 2)
    .sort((a, b) => roleRank(a!.headline) - roleRank(b!.headline))
    .slice(0, PEOPLE_LOOKUPS);

  let created = 0;
  let finderCredits = 0;
  for (const p of profiles) {
    if (!p) continue;
    const found = domain
      ? await emailFinder(hunterKey, { domain, firstName: p.firstName, lastName: p.lastName }).catch(() => null)
      : null;
    if (found?.email) finderCredits++;
    const status = !found?.email
      ? "unknown"
      : found.verification?.status === "valid"
        ? "verified"
        : (found.score ?? 0) >= 80
          ? "found"
          : "guessed";
    const inserted = await db
      .insert(contacts)
      .values({
        userId,
        companyId,
        fullName: p.fullName,
        title: p.headline,
        email: found?.email?.toLowerCase() ?? null,
        emailStatus: status,
        confidence: found?.score ?? null,
        department: "hr",
        linkedinUrl: p.linkedinUrl,
        sources: [{ uri: p.linkedinUrl, seen: new Date().toISOString().slice(0, 10) }],
        source: found?.email ? "exa+hunter" : "exa",
        verifiedAt: status === "verified" ? new Date() : null,
      })
      .onConflictDoNothing()
      .returning({ id: contacts.id });
    created += inserted.length;
  }
  return { created, finderCredits, exaSearches: 1 };
}
