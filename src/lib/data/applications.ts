import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import type { Status } from "@/lib/stats/funnel";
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
