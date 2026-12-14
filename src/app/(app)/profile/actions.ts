"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { attempt, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth/session";
import { addResume, deleteResume, setDefaultResume } from "@/lib/data/resumes";
import { db, schema } from "@/lib/db";

// TagInput submits a JSON array of strings.
const tags = z
  .string()
  .default("[]")
  .transform((s, ctx) => {
    try {
      const v = z.array(z.string().trim().min(1).max(100)).max(30).parse(JSON.parse(s));
      return [...new Set(v)];
    } catch {
      ctx.addIssue({ code: "custom", message: "Liste invalide" });
      return z.NEVER;
    }
  });
const optionalUrl = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]);
const optionalEmail = z.union([z.literal(""), z.email()]);

const ProfileSchema = z.object({
  headline: z.string().max(200),
  summary: z.string().max(4000),
  background: z.string().max(20000).default(""),
  location: z.string().max(200),
  phone: z.string().max(40),
  professionalEmail: optionalEmail,
  linkedinUrl: optionalUrl,
  websiteUrl: optionalUrl,
  targetLocations: tags,
  targetRoles: tags,
  targetSectors: tags,
  skills: tags,
  languages: tags,
  availability: z.string().max(200),
});

export async function saveProfileAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = ProfileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { ok: false, message: `Champ invalide : ${String(field ?? "?")}. Vérifie les emails et les URL.` };
  }
  const v = parsed.data;
  const values = {
    ...v,
    headline: v.headline || null,
    summary: v.summary || null,
    background: v.background || null,
    location: v.location || null,
    phone: v.phone || null,
    professionalEmail: v.professionalEmail || null,
    linkedinUrl: v.linkedinUrl || null,
    websiteUrl: v.websiteUrl || null,
    availability: v.availability || null,
  };
  await db
    .insert(schema.profiles)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: schema.profiles.userId, set: values });
  revalidatePath("/profile");
  return { ok: true, message: "Profil enregistré." };
}

export async function uploadResumeAction(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choisis un fichier PDF." };
  return attempt(async () => {
    const r = await addResume(user.id, file);
    revalidatePath("/profile");
    return r.extractedText
      ? `CV ajouté. ${r.extractedText.length} caractères lus.`
      : "CV ajouté, mais son texte n'a pas pu être lu (PDF scanné ?).";
  });
}

export async function setDefaultResumeAction(id: string) {
  const user = await requireUser();
  await setDefaultResume(user.id, id);
  revalidatePath("/profile");
}

export async function deleteResumeAction(id: string) {
  const user = await requireUser();
  await deleteResume(user.id, id);
  revalidatePath("/profile");
}
