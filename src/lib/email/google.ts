import "server-only";
import MailComposer from "nodemailer/lib/mail-composer";
import type { VerifyResult } from "@/lib/integrations/types";
import type { DraftInput } from "./imap";

// Gmail through Google OAuth 2.0: no app password needed. Scope gmail.compose lets CarIn
// create drafts and send the emails the user clicks "Envoyer" on; it cannot read the inbox.
//
// Each self-hosted instance creates its own OAuth client in Google Cloud
// (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET): see docs/integrations.md.

const AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me";
export const GOOGLE_SCOPES = "https://www.googleapis.com/auth/gmail.compose";

export function googleConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function googleRedirectUri() {
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/api/oauth/google/callback`;
}

export function googleAuthUrl(state: string) {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    response_type: "code",
    redirect_uri: googleRedirectUri(),
    scope: GOOGLE_SCOPES,
    state,
    // offline + consent: Google only returns a refresh token this way.
    access_type: "offline",
    prompt: "consent select_account",
    include_granted_scopes: "true",
  });
  return `${AUTH}?${p}`;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  error?: string;
  error_description?: string;
}

async function tokenRequest(params: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch(TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      ...params,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json()) as TokenResponse;
  if (!res.ok || json.error) {
    throw Object.assign(new Error(json.error_description || json.error || `HTTP ${res.status}`), { code: json.error });
  }
  return json;
}

export function exchangeGoogleCode(code: string) {
  return tokenRequest({ grant_type: "authorization_code", code, redirect_uri: googleRedirectUri() });
}

export async function googleAccess(refreshToken: string) {
  return (await tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken })).access_token;
}

async function gmail<T>(accessToken: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${GMAIL}${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) {
    const detail = ((await res.json().catch(() => ({}))) as { error?: { message?: string } }).error?.message;
    throw Object.assign(new Error(`Gmail : ${detail ?? `HTTP ${res.status}`}`), { status: res.status });
  }
  return (await res.json()) as T;
}

export async function gmailAddress(accessToken: string) {
  return (await gmail<{ emailAddress: string }>(accessToken, "/profile")).emailAddress;
}

async function raw(d: DraftInput & { from?: string }) {
  const node = new MailComposer({
    from: d.from,
    to: d.to,
    bcc: d.bcc || undefined,
    subject: d.subject,
    text: d.text,
    attachments: d.attachments,
  }).compile();
  // Keep the Bcc line: Gmail uses it to deliver the hidden copy, then removes it.
  node.keepBcc = true;
  return (await node.build()).toString("base64url");
}

export async function createGmailDraft(accessToken: string, d: DraftInput) {
  await gmail(accessToken, "/drafts", { message: { raw: await raw(d) } });
  return "Brouillons (Gmail)";
}

export async function sendGmail(accessToken: string, d: DraftInput) {
  return (await gmail<{ id: string }>(accessToken, "/messages/send", { raw: await raw(d) })).id;
}

export async function verifyGoogle(refreshToken: string): Promise<VerifyResult> {
  try {
    const address = await gmailAddress(await googleAccess(refreshToken));
    return { status: "connected", message: `Connecté à ${address}.` };
  } catch (err) {
    if ((err as { code?: string }).code === "invalid_grant") {
      return { status: "requires_authorization", message: "Autorisation expirée : reconnecte-toi avec Google." };
    }
    return { status: "connection_error", message: err instanceof Error ? err.message : String(err) };
  }
}
