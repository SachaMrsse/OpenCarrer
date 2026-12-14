"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { attempt, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/session";
import { deleteCompany, setCompanyWebsite, setFollow, updateCompanyNotes, upsertCompany } from "@/lib/data/companies";
import { addManualContact, deleteContact, findCompanyContacts, verifyContactEmail } from "@/lib/outreach/contacts";
import { deleteDraft, generateOutreachEmail, saveDraftToMailbox, updateDraft } from "@/lib/outreach/email";
import { analyzeCompany } from "@/lib/outreach/intel";

const uuid = z.uuid();
const field = (form: FormData, k: string) => String(form.get(k) ?? "").trim();

function refresh(companyId?: string) {
  revalidatePath("/companies");
  revalidatePath("/spontaneous");
  revalidatePath("/contacts");
  if (companyId) revalidatePath(`/companies/${companyId}`);
}

export async function addCompanyAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const name = field(form, "name");
  if (!name) return { ok: false, message: "Donne un nom à l'entreprise." };
  return attempt(async () => {
    const { company, created } = await upsertCompany(user.id, {
      name,
      website: field(form, "website") || null,
      source: field(form, "source") || "manuel",
      description: field(form, "description") || null,
      follow: form.get("follow") !== "false",
    });
    refresh(company.id);
    return created ? `${company.name} ajoutée et suivie.` : `${company.name} était déjà dans ta liste : suivie.`;
  });
}

export async function toggleFollowAction(id: string, follow: boolean) {
  const user = await requireUser();
  await setFollow(user.id, uuid.parse(id), follow);
  refresh(id);
}

export async function deleteCompanyAction(id: string) {
  const user = await requireUser();
  await deleteCompany(user.id, uuid.parse(id));
  refresh();
  redirect("/companies");
}

export async function saveNotesAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = uuid.parse(field(form, "companyId"));
  await updateCompanyNotes(user.id, id, field(form, "notes").slice(0, 5000));
  revalidatePath(`/companies/${id}`);
  return { ok: true, message: "Notes enregistrées." };
}

export async function analyzeCompanyAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = uuid.parse(field(form, "companyId"));
  return attempt(async () => {
    await analyzeCompany(user.id, id);
    refresh(id);
    return "Analyse à jour.";
  });
}

export async function findContactsAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = uuid.parse(field(form, "companyId"));
  return attempt(async () => {
    const r = await findCompanyContacts(user.id, id);
    refresh(id);
    if (r.found === 0) return "Aucun décideur trouvé chez Hunter (recherche non facturée).";
    const via = r.linkedinFound ? `, dont ${r.linkedinFound} trouvés sur LinkedIn` : "";
    return `${r.created} nouveaux contacts${via}, ${r.known} déjà connus (${r.creditsUsed} crédit${r.creditsUsed > 1 ? "s" : ""} Hunter${r.exaSearches ? ", 1 recherche Exa" : ""}).${r.fromPattern ? ` ${r.fromPattern} adresse${r.fromPattern > 1 ? "s" : ""} déduite${r.fromPattern > 1 ? "s" : ""} du format de l'entreprise.` : ""}`;
  });
}

export async function verifyContactAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const contactId = uuid.parse(field(form, "contactId"));
  return attempt(async () => {
    const r = await verifyContactEmail(user.id, contactId);
    refresh(field(form, "companyId") || undefined);
    const labels: Record<string, string> = {
      valid: "adresse valide",
      invalid: "adresse invalide",
      accept_all: "domaine qui accepte tout : impossible de confirmer",
      webmail: "adresse personnelle",
      disposable: "adresse jetable",
      unknown: "résultat inconnu",
    };
    return `Hunter : ${labels[r.hunterStatus] ?? r.hunterStatus} (score ${r.score}).`;
  });
}

const ContactSchema = z.object({
  fullName: z.string().trim().min(1).max(200),
  title: z.string().trim().max(200),
  email: z.union([z.literal(""), z.email()]),
  linkedinUrl: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]),
});

export async function addContactAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = ContactSchema.safeParse({
    fullName: field(form, "fullName"),
    title: field(form, "title"),
    email: field(form, "email"),
    linkedinUrl: field(form, "linkedinUrl"),
  });
  if (!parsed.success) return { ok: false, message: "Nom requis, email et LinkedIn valides." };
  const companyId = field(form, "companyId") ? uuid.parse(field(form, "companyId")) : null;
  const added = await addManualContact(user.id, companyId, parsed.data);
  refresh(companyId ?? undefined);
  return added ? { ok: true, message: "Contact ajouté." } : { ok: false, message: "Cet email existe déjà." };
}

export async function deleteContactAction(id: string, companyId?: string) {
  const user = await requireUser();
  await deleteContact(user.id, uuid.parse(id));
  refresh(companyId);
}

export async function generateEmailAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const companyId = uuid.parse(field(form, "companyId"));
  const contactId = field(form, "contactId") ? uuid.parse(field(form, "contactId")) : null;
  const language = field(form, "language") === "en" ? "en" : "fr";
  return attempt(async () => {
    const d = await generateOutreachEmail(user.id, companyId, contactId, language);
    refresh(companyId);
    return `Email rédigé par ${d.generatedBy}. Relis-le avant tout.`;
  });
}

const DraftSchema = z.object({
  id: z.uuid(),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(6000),
  toEmail: z.union([z.literal(""), z.email()]),
});

function parseDraft(form: FormData) {
  return DraftSchema.safeParse({
    id: field(form, "id"),
    subject: field(form, "subject"),
    body: String(form.get("body") ?? "").trim(),
    toEmail: field(form, "toEmail"),
  });
}

export async function saveDraftAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = parseDraft(form);
  if (!parsed.success) return { ok: false, message: "Objet et texte requis, destinataire valide." };
  const intent = field(form, "intent");
  return attempt(async () => {
    await updateDraft(user.id, parsed.data.id, parsed.data);
    if (intent !== "mailbox") {
      refresh(field(form, "companyId") || undefined);
      return "Modifications enregistrées.";
    }
    const r = await saveDraftToMailbox(user.id, parsed.data.id);
    refresh(field(form, "companyId") || undefined);
    return `Brouillon créé dans « ${r.folder} »${r.attached ? ` avec ${r.attached} pièce${r.attached > 1 ? "s" : ""} jointe${r.attached > 1 ? "s" : ""}` : " (sans CV : ajoute-le dans Profil)"}. Relis-le et envoie-le depuis ta boîte.`;
  });
}

export async function deleteDraftAction(id: string, companyId: string) {
  const user = await requireUser();
  await deleteDraft(user.id, uuid.parse(id));
  refresh(companyId);
}

export async function setWebsiteAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const id = uuid.parse(field(form, "companyId"));
  return attempt(async () => {
    await setCompanyWebsite(user.id, id, field(form, "website"));
    refresh(id);
    return "Site web enregistré.";
  });
}
