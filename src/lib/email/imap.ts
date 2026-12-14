import "server-only";
import { ImapFlow } from "imapflow";
import MailComposer from "nodemailer/lib/mail-composer";
import type { VerifyResult } from "@/lib/integrations/types";

// Email via IMAP + app password: works with Gmail, Outlook, iCloud, Fastmail...
// Career OS only creates DRAFTS (IMAP APPEND to the Drafts folder) and reads
// the inbox to detect replies. It never sends: you send from your mail app.

export interface EmailConnection {
  host: string;
  port: number;
  user: string;
  password: string;
}

export const EMAIL_PRESETS: Record<string, { host: string; port: number; help: string }> = {
  gmail: {
    host: "imap.gmail.com",
    port: 993,
    help: "Gmail : active la validation en 2 étapes, puis crée un mot de passe d'application sur myaccount.google.com/apppasswords.",
  },
  outlook: {
    host: "outlook.office365.com",
    port: 993,
    help: "Outlook : mot de passe d'application depuis account.microsoft.com > Sécurité.",
  },
  icloud: {
    host: "imap.mail.me.com",
    port: 993,
    help: "iCloud : mot de passe d'application depuis account.apple.com.",
  },
};

function client(conn: EmailConnection) {
  return new ImapFlow({
    host: conn.host,
    port: conn.port,
    secure: true,
    auth: { user: conn.user, pass: conn.password },
    logger: false,
  });
}

async function findDrafts(c: ImapFlow): Promise<string | null> {
  const boxes = await c.list();
  return boxes.find((b) => b.specialUse === "\\Drafts")?.path ?? null;
}

export async function verifyEmail(conn: EmailConnection): Promise<VerifyResult> {
  const c = client(conn);
  try {
    await c.connect();
    const drafts = await findDrafts(c);
    await c.logout();
    if (!drafts) {
      return { status: "connection_error", message: "Connecté, mais aucun dossier Brouillons trouvé." };
    }
    return { status: "connected", message: `Connecté à ${conn.user}. Brouillons : ${drafts}.` };
  } catch (err) {
    const e = err as { authenticationFailed?: boolean; message?: string };
    c.close();
    if (e.authenticationFailed) {
      return {
        status: "invalid_credentials",
        message:
          "Identifiants refusés. Avec Gmail, il faut un mot de passe d'application, pas ton mot de passe habituel.",
      };
    }
    return { status: "connection_error", message: `Connexion IMAP impossible : ${e.message ?? String(err)}` };
  }
}

export interface DraftInput {
  to: string;
  subject: string;
  text: string;
  attachments?: { filename: string; content: Buffer }[];
}

/** Saves a draft in the mailbox. Returns the Drafts folder used. */
export async function createDraft(conn: EmailConnection, draft: DraftInput): Promise<string> {
  const raw = await new MailComposer({
    from: conn.user,
    to: draft.to,
    subject: draft.subject,
    text: draft.text,
    attachments: draft.attachments,
  })
    .compile()
    .build();

  const c = client(conn);
  await c.connect();
  try {
    const drafts = await findDrafts(c);
    if (!drafts) throw new Error("Aucun dossier Brouillons trouvé.");
    await c.append(drafts, raw, ["\\Draft"]);
    return drafts;
  } finally {
    await c.logout().catch(() => c.close());
  }
}
