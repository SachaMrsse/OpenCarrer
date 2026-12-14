import "server-only";
import {
  MissingIntegrationError,
  requireCredential,
  resolveCredential,
  rotateSecret,
} from "@/lib/integrations/credentials";
import { getIntegration } from "@/lib/integrations/registry";
import { connectionFrom, createDraft, sendMail, type DraftInput } from "./imap";
import { createGmailDraft, googleAccess, sendGmail } from "./google";
import { createOutlookDraft, refreshAccess } from "./microsoft";

async function imapDraft(userId: string, draft: DraftInput) {
  const cred = await requireCredential(userId, "email");
  return createDraft(connectionFrom(cred.config, cred.secret!), draft);
}

async function outlookDraft(userId: string, secret: string, draft: DraftInput) {
  const t = await refreshAccess(secret);
  if (t.refreshToken !== secret) await rotateSecret(userId, "outlook", t.refreshToken);
  return createOutlookDraft(t.accessToken, draft);
}

/**
 * Saves a draft in the mailbox the user connected: Gmail (Google) first, then Outlook,
 * then another IMAP mailbox, which is also the fallback when Outlook fails
 * (expired authorization, attachment too large). With `only`, uses that one alone.
 * Returns the folder used. Never sends.
 */
export async function saveDraft(
  userId: string,
  draft: DraftInput,
  only?: "gmail" | "outlook" | "email",
): Promise<string> {
  // Gmail connected through Google comes first: no app password, and it can also send.
  // If its authorization expired, the other connected mailboxes still work.
  const gmail = await resolveCredential(userId, getIntegration("gmail")!);
  let gmailError: unknown = null;
  if (gmail.secret && gmail.source === "user" && (!only || only === "gmail")) {
    try {
      return await createGmailDraft(await googleAccess(gmail.secret), draft);
    } catch (err) {
      if (only) throw err;
      gmailError = err;
      console.warn("Gmail draft failed, trying the other mailboxes:", err instanceof Error ? err.message : err);
    }
  }
  if (only === "gmail") throw new MissingIntegrationError("Connecte Gmail avec Google dans Paramètres > Connexions.");
  const outlook = await resolveCredential(userId, getIntegration("outlook")!);
  const hasOutlook = Boolean(outlook.secret && outlook.source === "user");
  const imap = await resolveCredential(userId, getIntegration("email")!);
  const hasImap = Boolean(imap.secret);
  // Gmail was the only mailbox: its own error says what to do (reconnect Google).
  if (gmailError && !hasOutlook && !hasImap) throw gmailError;

  if (only === "email" || (!only && !hasOutlook)) {
    if (!hasImap) {
      throw new MissingIntegrationError("Connecte une boîte mail (Outlook ou Gmail) dans Paramètres > Connexions.");
    }
    return imapDraft(userId, draft);
  }
  if (!hasOutlook) throw new MissingIntegrationError("Connecte Outlook dans Paramètres > Connexions.");
  try {
    return await outlookDraft(userId, outlook.secret!, draft);
  } catch (err) {
    if (only || !hasImap) throw err;
    console.warn("Outlook draft failed, falling back to IMAP:", err instanceof Error ? err.message : err);
    return `${await imapDraft(userId, draft)} (Outlook indisponible)`;
  }
}

/** The address drafts will be created in, for display. */
export async function mailboxAddress(userId: string, only?: "gmail" | "outlook" | "email"): Promise<string | null> {
  for (const id of only ? [only] : ["gmail", "outlook", "email"]) {
    const c = await resolveCredential(userId, getIntegration(id)!);
    if (c.secret && c.config.user) return c.config.user;
  }
  return null;
}

/** Sends right away: Gmail (Google) first, then an IMAP mailbox over SMTP. Outlook is drafts only. */
export async function sendNow(userId: string, mail: DraftInput): Promise<string> {
  const gmail = await resolveCredential(userId, getIntegration("gmail")!);
  const imapReady = Boolean((await resolveCredential(userId, getIntegration("email")!)).secret);
  if (gmail.secret && gmail.source === "user") {
    try {
      return await sendGmail(await googleAccess(gmail.secret), mail);
    } catch (err) {
      // Fall back only when Google refused before sending (expired authorization), never after.
      const code = (err as { code?: string }).code;
      if (!imapReady || code !== "invalid_grant") throw err;
    }
  }
  const imap = await resolveCredential(userId, getIntegration("email")!);
  if (!imap.secret) {
    throw new MissingIntegrationError(
      "L'envoi direct passe par Gmail (ou une autre boîte IMAP). Connecte-la dans Paramètres > Connexions, ou utilise « Mettre en brouillon ».",
    );
  }
  return sendMail(connectionFrom(imap.config, imap.secret), mail);
}
