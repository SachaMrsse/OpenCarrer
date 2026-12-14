import "server-only";
import { companyKey } from "@/lib/outreach/company-key";
import { mergeDuplicateCompanies } from "./dedupe";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { AppRow } from "@/lib/import/applications";
import type { Status } from "@/lib/stats/funnel";
import { NO_RESPONSE_DAYS } from "@/lib/outreach/targets";
import { upsertCompany } from "./companies";

const { applications, applicationEvents, companies, contacts } = schema;

// Statuses at or after which the application has been sent.
const SENT: Status[] = [
  "applied",
  "screening",
  "interview",
  "technical_interview",
  "final_interview",
  "team_matching",
  "offer",
  "accepted",
  "declined",
];

export function listApplications(userId: string, kind: "job" | "spontaneous") {
  return db
    .select({
      id: applications.id,
      title: applications.title,
      status: applications.status,
      source: applications.source,
      sourceUrl: applications.sourceUrl,
      appliedAt: applications.appliedAt,
      createdAt: applications.createdAt,
      notes: applications.notes,
      isDemo: applications.isDemo,
      companyId: applications.companyId,
      company: companies.name,
      contact: contacts.fullName,
    })
    .from(applications)
    .leftJoin(companies, eq(companies.id, applications.companyId))
    .leftJoin(contacts, eq(contacts.id, applications.contactId))
    .where(and(eq(applications.userId, userId), eq(applications.kind, kind)))
    .orderBy(desc(applications.updatedAt))
    .limit(1000);
}

export interface NewApplication {
  kind: "job" | "spontaneous";
  title: string;
  companyName?: string;
  companyWebsite?: string;
  sourceUrl?: string;
  source?: string;
  status: Status;
  notes?: string;
}

export async function createApplication(userId: string, v: NewApplication) {
  let companyId: string | null = null;
  if (v.companyName) {
    const { company } = await upsertCompany(userId, {
      name: v.companyName,
      website: v.companyWebsite || null,
      source: "candidature",
    });
    companyId = company.id;
  }
  return db.transaction(async (tx) => {
    const [app] = await tx
      .insert(applications)
      .values({
        userId,
        kind: v.kind,
        title: v.title,
        companyId,
        sourceUrl: v.sourceUrl || null,
        source: v.source || null,
        status: v.status,
        notes: v.notes || null,
        appliedAt: SENT.includes(v.status) ? sql`now()` : null,
      })
      .returning();
    await tx.insert(applicationEvents).values({ userId, applicationId: app.id, toStatus: v.status });
    return app;
  });
}

/** Changes the status and appends it to the history (which feeds the Sankey). */
export async function setApplicationStatus(userId: string, id: string, status: Status) {
  await db.transaction(async (tx) => {
    const [app] = await tx
      .select({ status: applications.status, appliedAt: applications.appliedAt })
      .from(applications)
      .where(and(eq(applications.userId, userId), eq(applications.id, id)))
      .for("update");
    if (!app || app.status === status) return;
    await tx
      .update(applications)
      .set({ status, appliedAt: app.appliedAt ?? (SENT.includes(status) ? sql`now()` : null) })
      .where(eq(applications.id, id));
    await tx.insert(applicationEvents).values({ userId, applicationId: id, fromStatus: app.status, toStatus: status });
  });
}

export async function updateApplicationNotes(userId: string, id: string, notes: string) {
  await db
    .update(applications)
    .set({ notes: notes || null })
    .where(and(eq(applications.userId, userId), eq(applications.id, id)));
}

export async function deleteApplication(userId: string, id: string) {
  await db.delete(applications).where(and(eq(applications.userId, userId), eq(applications.id, id)));
}

/**
 * Imports applications from a tracking spreadsheet. A row that matches an existing
 * application (same company, same title, same type) is skipped, so re-importing is safe.
 */
export async function importApplications(userId: string, rows: AppRow[]) {
  let created = 0;
  let duplicates = 0;
  // Same key as the duplicate merge, so "Qonto SAS" finds the "Qonto" it was merged into.
  const known = new Map(
    (
      await db.select({ id: companies.id, name: companies.name }).from(companies).where(eq(companies.userId, userId))
    ).map((c) => [companyKey(c.name), c.id]),
  );
  for (const r of rows) {
    const knownId = known.get(companyKey(r.company));
    const company = knownId
      ? { id: knownId }
      : (await upsertCompany(userId, { name: r.company, website: r.website || null, source: "import" })).company;
    known.set(companyKey(r.company), company.id);
    const [existing] = await db
      .select({ id: applications.id })
      .from(applications)
      .where(
        and(
          eq(applications.userId, userId),
          eq(applications.companyId, company.id),
          eq(applications.kind, r.kind),
          sql`lower(${applications.title}) = lower(${r.title})`,
        ),
      )
      .limit(1);
    if (existing) {
      duplicates++;
      continue;
    }
    await db.transaction(async (tx) => {
      const [app] = await tx
        .insert(applications)
        .values({
          userId,
          kind: r.kind,
          title: r.title,
          companyId: company.id,
          sourceUrl: r.sourceUrl || null,
          source: r.source || "import",
          status: r.status,
          notes: r.notes || null,
          appliedAt: r.appliedAt ?? (SENT.includes(r.status) && !r.dateUnreadable ? sql`now()` : null),
        })
        .returning({ id: applications.id });
      await tx.insert(applicationEvents).values({ userId, applicationId: app.id, toStatus: r.status });
    });
    created++;
  }
  await mergeDuplicateCompanies(userId);
  return { created, duplicates };
}

/**
 * Moves applications sent NO_RESPONSE_DAYS ago with no news to "no_response", dated at that deadline
 * so the dashboard periods stay right. Cheap (one query), run when a pipeline page opens.
 * A reply later is just a new status: the user moves it, nothing is lost.
 */
export async function sweepNoResponse(userId: string) {
  const moved = await db
    .update(applications)
    .set({ status: "no_response" })
    .where(
      and(
        eq(applications.userId, userId),
        eq(applications.status, "applied"),
        sql`${applications.appliedAt} < now() - make_interval(days => ${NO_RESPONSE_DAYS})`,
        // Only once: if the user moved it back to "applied", that choice stays.
        sql`not exists (select 1 from ${applicationEvents} e where e.application_id = ${applications.id} and e.to_status = 'no_response')`,
      ),
    )
    .returning({ id: applications.id, appliedAt: applications.appliedAt });
  if (moved.length > 0) {
    await db.insert(applicationEvents).values(
      moved.map((m) => ({
        userId,
        applicationId: m.id,
        fromStatus: "applied" as const,
        toStatus: "no_response" as const,
        occurredAt: new Date(m.appliedAt!.getTime() + NO_RESPONSE_DAYS * 864e5),
        note: `Aucune réponse ${NO_RESPONSE_DAYS} jours après l'envoi`,
      })),
    );
  }
  return moved.length;
}
