"use server";

import { getT } from "@/lib/i18n/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { withOutlook } from "@/lib/email/mailbox";
import { sendOutlookMail } from "@/lib/email/microsoft";
import { sanitizeEmailHtml, textToHtml } from "@/lib/email/sanitize";

const SendSchema = z.object({
  to: z
    .string()
    .trim()
    .min(3)
    .max(1000)
    .transform((s) => s.split(/[,;\s]+/).filter(Boolean))
    .pipe(z.array(z.email()).min(1).max(20)),
  subject: z.string().trim().min(1).max(250),
  body: z.string().trim().min(1).max(50_000),
  format: z.enum(["text", "html"]),
});

export type SendState = { ok: boolean; message: string } | null;

/** Sends one email from the connected Outlook account. Only ever called by the user's click on Envoyer. */
export async function sendOutlookAction(_prev: SendState, form: FormData): Promise<SendState> {
  const t = await getT();
  const user = await requireUser();
  const p = SendSchema.safeParse({
    to: form.get("to") ?? "",
    subject: form.get("subject") ?? "",
    body: form.get("body") ?? "",
    format: form.get("format") ?? "text",
  });
  if (!p.success) {
    const field = String(p.error.issues[0]?.path[0] ?? "");
    const label: Record<string, string> = {
      to: t("Destinataire invalide (une ou plusieurs adresses séparées par des virgules)."),
      subject: "Objet requis.",
      body: t("Message vide."),
    };
    return { ok: false, message: label[field] ?? t("Champ invalide.") };
  }
  const { to, subject, body, format } = p.data;
  // HTML typed by the user is cleaned like incoming mail; plain text is escaped into simple HTML.
  const html = format === "html" ? sanitizeEmailHtml(body, { remoteImages: true }).html : textToHtml(body);
  try {
    await withOutlook(user.id, (token) => sendOutlookMail(token, { to: to.join(","), subject, text: body, html }));
    return { ok: true, message: t("Envoyé à {0}.", [to.join(", ")]) };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Envoi impossible." };
  }
}
