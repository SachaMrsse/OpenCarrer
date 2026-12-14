"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { listResumes, pickResume } from "@/lib/data/resumes";
import { db, schema } from "@/lib/db";
import { composeOutreach } from "@/lib/outreach/compose";
import { verifyContactEmail } from "@/lib/outreach/contacts";
import { saveDraftToMailbox, sendOutreachDraft, updateDraft } from "@/lib/outreach/email";
import { TIERS } from "@/lib/outreach/tiers";
import { requireUser } from "@/lib/auth/session";
import { enrichCompanies } from "@/lib/outreach/enrich";
import { discoverCompanies, type CompanyHit } from "@/lib/outreach/discover";

export type DiscoverState = { ok: boolean; message: string; hits: CompanyHit[] } | null;

export async function discoverAction(_prev: DiscoverState, form: FormData): Promise<DiscoverState> {
  const user = await requireUser();
  const query = String(form.get("query") ?? "")
    .trim()
    .slice(0, 300);
  const n = Math.min(25, Math.max(5, Number(form.get("n")) || 10));
  if (!query) return { ok: false, message: "Décris les entreprises que tu cherches.", hits: [] };
  try {
    const hits = await discoverCompanies(user.id, query, n);
    return {
      ok: true,
      message: hits.length
        ? `${hits.length} entreprises que tu ne connais pas encore.`
        : "Rien de nouveau : essaie une autre formulation.",
      hits,
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Erreur.", hits: [] };
  }
}

export type EnrichState = { ok: boolean; message: string; notes: string[] } | null;

export async function enrichAction(_prev: EnrichState, form: FormData): Promise<EnrichState> {
  const user = await requireUser();
  const n = Math.min(25, Math.max(1, Number(form.get("n")) || 10));
  const tier = TIERS.find((t) => t.id === form.get("tier"))?.id;
  try {
    const r = await enrichCompanies(user.id, n, tier);
    revalidatePath("/spontaneous");
    revalidatePath("/contacts");
    revalidatePath("/companies");
    if (r.processed === 0)
      return {
        ok: true,
        message: "Rien à compléter dans cette sélection : tout est déjà trouvé ou déjà tenté.",
        notes: r.notes,
      };
    const cost = [
      r.hunterCredits > 0 &&
        `${r.hunterCredits} recherche${r.hunterCredits > 1 ? "s" : ""} Hunter facturée${r.hunterCredits > 1 ? "s" : ""}`,
      r.exaSearches > 0 && `${r.exaSearches} recherche${r.exaSearches > 1 ? "s" : ""} Exa`,
    ]
      .filter(Boolean)
      .join(", ");
    return {
      ok: true,
      message: `${r.processed} entreprises traitées : ${r.contacts} personnes ajoutées, ${r.websites} sites trouvés${cost ? ` (${cost})` : " (aucun crédit utilisé)"}. Il en reste ${r.remaining}.`,
      notes: r.notes,
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Erreur.", notes: [] };
  }
}

// One-by-one sending: prepare, then send now or put in the mailbox drafts, or skip.

export type PreparedEmail = {
  ok: true;
  draftId: string;
  to: string;
  subject: string;
  body: string;
  language: string;
  contact: { fullName: string; title: string | null; emailStatus: string };
  news: { title: string; url: string; date?: string }[];
  attachments: string[];
};
export type QueueResult = PreparedEmail | { ok: false; message: string } | { ok: true; message: string };

const failed = (err: unknown) => ({ ok: false as const, message: err instanceof Error ? err.message : "Erreur." });

export async function prepareOutreachAction(companyId: string): Promise<QueueResult> {
  const user = await requireUser();
  try {
    const r = await composeOutreach(user.id, z.uuid().parse(companyId));
    const lang = r.draft.language as "fr" | "en";
    const [cv, docs] = await Promise.all([pickResume(user.id, lang), listResumes(user.id, "attachment")]);
    return {
      ok: true,
      draftId: r.draft.id,
      to: r.draft.toEmail ?? "",
      subject: r.draft.subject,
      body: r.draft.body,
      language: lang,
      contact: r.contact,
      news: r.news,
      attachments: [cv, ...docs].filter((d) => d !== null).map((d) => d.fileName),
    };
  } catch (err) {
    return failed(err);
  }
}

const Finish = z.object({
  draftId: z.uuid(),
  to: z.email(),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(8000),
  intent: z.enum(["send", "draft"]),
});

export async function finishOutreachAction(input: z.input<typeof Finish>): Promise<QueueResult> {
  const user = await requireUser();
  const p = Finish.safeParse(input);
  if (!p.success) return { ok: false, message: "Destinataire, objet et texte requis." };
  try {
    await updateDraft(user.id, p.data.draftId, { subject: p.data.subject, body: p.data.body, toEmail: p.data.to });
    if (p.data.intent === "send") {
      const r = await sendOutreachDraft(user.id, p.data.draftId);
      revalidatePath("/spontaneous");
      return { ok: true, message: `Envoyé à ${p.data.to}${r.bcc ? `, copie cachée à ${r.bcc}` : ""}.` };
    }
    const r = await saveDraftToMailbox(user.id, p.data.draftId);
    revalidatePath("/spontaneous");
    return { ok: true, message: `Brouillon déposé dans « ${r.folder} ».` };
  } catch (err) {
    return failed(err);
  }
}

/** Leaves the company out of the sending list (it stays in the targets). */
export async function skipOutreachAction(companyId: string): Promise<QueueResult> {
  const user = await requireUser();
  await db
    .update(schema.companies)
    .set({ tags: sql`array_append(${schema.companies.tags}, 'outreach-skip')` })
    .where(
      and(
        eq(schema.companies.userId, user.id),
        eq(schema.companies.id, z.uuid().parse(companyId)),
        sql`not (${schema.companies.tags} @> array['outreach-skip']::text[])`,
      ),
    );
  revalidatePath("/spontaneous");
  return { ok: true, message: "Passée." };
}

export async function verifyOutreachAddressAction(contactId: string): Promise<QueueResult> {
  const user = await requireUser();
  try {
    const r = await verifyContactEmail(user.id, z.uuid().parse(contactId));
    revalidatePath("/spontaneous");
    const labels: Record<string, string> = {
      valid: "Adresse valide.",
      invalid: "Adresse invalide : ne l'utilise pas.",
      accept_all: "Le serveur accepte toutes les adresses : impossible de confirmer.",
    };
    return {
      ok: r.hunterStatus !== "invalid",
      message: labels[r.hunterStatus] ?? "Statut incertain chez Hunter.",
    } as QueueResult;
  } catch (err) {
    return failed(err);
  }
}
