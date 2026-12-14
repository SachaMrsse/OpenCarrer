"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { db, schema } from "@/lib/db";

const list = z
  .string()
  .max(1000)
  .transform((s) =>
    s
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  );
const optionalUrl = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]);
const optionalEmail = z.union([z.literal(""), z.email()]);

const ProfileSchema = z.object({
  headline: z.string().max(200),
  summary: z.string().max(4000),
  location: z.string().max(200),
  professionalEmail: optionalEmail,
  linkedinUrl: optionalUrl,
  websiteUrl: optionalUrl,
  targetRoles: list,
  targetSectors: list,
  availability: z.string().max(200),
});

export async function saveProfileAction(_prev: { ok: boolean; message: string } | null, form: FormData) {
  const user = await requireUser();
  const parsed = ProfileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    return { ok: false, message: "Vérifie les champs : email ou URL invalide." };
  }
  const v = parsed.data;
  const values = {
    headline: v.headline || null,
    summary: v.summary || null,
    location: v.location || null,
    professionalEmail: v.professionalEmail || null,
    linkedinUrl: v.linkedinUrl || null,
    websiteUrl: v.websiteUrl || null,
    targetRoles: v.targetRoles,
    targetSectors: v.targetSectors,
    availability: v.availability || null,
  };
  await db
    .insert(schema.profiles)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: schema.profiles.userId, set: values });
  revalidatePath("/profile");
  return { ok: true, message: "Profil enregistré." };
}
