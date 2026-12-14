import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { resolveAI } from "@/lib/ai/resolve";
import { getCompany } from "@/lib/data/companies";
import { getDefaultResume, pickResume } from "@/lib/data/resumes";
import { db, schema } from "@/lib/db";
import { connectionFrom, createDraft } from "@/lib/email/imap";
import { MissingIntegrationError, requireCredential } from "@/lib/integrations/credentials";
import { readStoredFile } from "@/lib/storage";
import { buildSystemPrompt, buildUserPrompt, parseEmail, type Language } from "./prompt";

const { emailDrafts, contacts, profiles, applications, applicationEvents, user: users } = schema;

/** Writes a personalized email with the configured AI and stores it as a Career OS draft. */
export async function generateOutreachEmail(
  userId: string,
  companyId: string,
  contactId: string | null,
  language: Language,
) {
  const company = await getCompany(userId, companyId);
  if (!company) throw new Error("Entreprise introuvable.");
  const ai = await resolveAI(userId);
  if (!ai) throw new MissingIntegrationError("Connecte une IA dans Paramètres > Intégrations.");

  const [[profile], [me], resume] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, userId)),
    db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, userId)),
    pickResume(userId, language),
  ]);
  const [contact] = contactId
    ? await db
        .select()
        .from(contacts)
        .where(and(eq(contacts.userId, userId), eq(contacts.id, contactId)))
    : [];

  const res = await ai.provider.chat(ai.apiKey, {
    model: ai.model,
    system: buildSystemPrompt(language),
    maxTokens: 2000,
    messages: [
      {
        role: "user",
        content: buildUserPrompt(
          {
            name: me?.name ?? "",
            headline: profile?.headline,
            summary: profile?.summary,
            targetRoles: profile?.targetRoles ?? [],
            targetLocations: profile?.targetLocations ?? [],
            availability: profile?.availability,
            phone: profile?.phone,
            email: profile?.professionalEmail ?? me?.email,
            linkedinUrl: profile?.linkedinUrl,
            websiteUrl: profile?.websiteUrl,
            // The structured background is shorter than the raw PDF text: fewer tokens.
            cvText: profile?.background || resume?.extractedText,
          },
          company,
          { fullName: contact?.fullName, title: contact?.title },
        ),
      },
    ],
  });
  const email = parseEmail(res.text);
  const [draft] = await db
    .insert(emailDrafts)
    .values({
      userId,
      companyId,
      contactId: contact?.id ?? null,
      resumeId: resume?.id ?? null,
      toEmail: contact?.email ?? null,
      subject: email.subject,
      body: email.body,
      language,
      generatedBy: `${ai.provider.name}${res.model ? ` (${res.model})` : ""}`,
    })
    .returning();
  return draft;
}

export async function updateDraft(userId: string, id: string, v: { subject: string; body: string; toEmail: string }) {
  await db
    .update(emailDrafts)
    .set({ subject: v.subject, body: v.body, toEmail: v.toEmail || null })
    .where(and(eq(emailDrafts.userId, userId), eq(emailDrafts.id, id)));
}

export async function deleteDraft(userId: string, id: string) {
  await db.delete(emailDrafts).where(and(eq(emailDrafts.userId, userId), eq(emailDrafts.id, id)));
}

/**
 * Saves the email in the user's mailbox Drafts folder, with the CV attached,
 * and records a spontaneous application in "preparing". Nothing is sent:
 * the user reviews and sends from their mail app, then marks it as sent.
 */
export async function saveDraftToMailbox(userId: string, id: string) {
  const [draft] = await db
    .select()
    .from(emailDrafts)
    .where(and(eq(emailDrafts.userId, userId), eq(emailDrafts.id, id)));
  if (!draft) throw new Error("Brouillon introuvable.");
  if (!draft.toEmail) throw new Error("Ajoute l'adresse du destinataire.");
  const cred = await requireCredential(userId, "email");

  const resume = draft.resumeId
    ? (await db.select().from(schema.resumes).where(eq(schema.resumes.id, draft.resumeId)))[0]
    : await getDefaultResume(userId);
  const attachments = resume ? [{ filename: resume.fileName, content: await readStoredFile(resume.storagePath) }] : [];

  const folder = await createDraft(connectionFrom(cred.config, cred.secret!), {
    to: draft.toEmail,
    subject: draft.subject,
    text: draft.body,
    attachments,
  });

  await db.transaction(async (tx) => {
    let applicationId = draft.applicationId;
    if (!applicationId && draft.companyId) {
      // One spontaneous application per company, however many drafts.
      const [existing] = await tx
        .select({ id: applications.id })
        .from(applications)
        .where(
          and(
            eq(applications.userId, userId),
            eq(applications.companyId, draft.companyId),
            eq(applications.kind, "spontaneous"),
          ),
        )
        .limit(1);
      applicationId = existing?.id ?? null;
    }
    if (!applicationId && draft.companyId) {
      const company = await getCompany(userId, draft.companyId);
      const [app] = await tx
        .insert(applications)
        .values({
          userId,
          companyId: draft.companyId,
          contactId: draft.contactId,
          kind: "spontaneous",
          title: `Candidature spontanée, ${company?.name ?? ""}`.trim(),
          status: "preparing",
          source: "email",
        })
        .returning({ id: applications.id });
      applicationId = app.id;
      await tx.insert(applicationEvents).values({ userId, applicationId, toStatus: "preparing" });
    }
    await tx
      .update(emailDrafts)
      .set({ status: "in_mailbox", mailboxFolder: folder, savedToMailboxAt: sql`now()`, applicationId })
      .where(eq(emailDrafts.id, draft.id));
  });
  return { folder, attached: attachments.length > 0 };
}
