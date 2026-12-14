import "server-only";
import type { VerifyResult } from "@/lib/integrations/types";
import type { DraftInput } from "./imap";

// Outlook / Microsoft 365 through Microsoft Graph with OAuth 2.0. Microsoft turned
// off password logins for IMAP in 2024, so this is the only reliable way in.
// CarIn asks for Mail.ReadWrite to CREATE DRAFTS only. It never sends.
//
// Each self-hosted instance registers its own app in Microsoft Entra
// (MICROSOFT_CLIENT_ID / MICROSOFT_CLIENT_SECRET): see docs/integrations.md.

const AUTHORITY = "https://login.microsoftonline.com/common/oauth2/v2.0";
const GRAPH = "https://graph.microsoft.com/v1.0";
export const MICROSOFT_SCOPES = "offline_access User.Read Mail.ReadWrite";

export function microsoftConfigured() {
  return Boolean(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET);
}

export function microsoftRedirectUri() {
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/api/oauth/microsoft/callback`;
}

export function microsoftAuthUrl(state: string) {
  const p = new URLSearchParams({
    client_id: process.env.MICROSOFT_CLIENT_ID ?? "",
    response_type: "code",
    redirect_uri: microsoftRedirectUri(),
    response_mode: "query",
    scope: MICROSOFT_SCOPES,
    state,
    prompt: "select_account",
  });
  return `${AUTHORITY}/authorize?${p}`;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  error?: string;
  error_description?: string;
}

async function tokenRequest(params: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch(`${AUTHORITY}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.MICROSOFT_CLIENT_ID ?? "",
      client_secret: process.env.MICROSOFT_CLIENT_SECRET ?? "",
      scope: MICROSOFT_SCOPES,
      ...params,
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const json = (await res.json()) as TokenResponse;
  if (!res.ok || json.error) {
    throw Object.assign(new Error(json.error_description?.split("\r\n")[0] || json.error || `HTTP ${res.status}`), {
      code: json.error,
    });
  }
  return json;
}

export function exchangeCode(code: string) {
  return tokenRequest({ grant_type: "authorization_code", code, redirect_uri: microsoftRedirectUri() });
}

/** Returns a fresh access token and the (possibly rotated) refresh token. */
export async function refreshAccess(refreshToken: string) {
  const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: refreshToken });
  return { accessToken: t.access_token, refreshToken: t.refresh_token ?? refreshToken };
}

async function graph<T>(accessToken: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${GRAPH}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", ...init?.headers },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw Object.assign(new Error(`Microsoft Graph : HTTP ${res.status}`), { status: res.status });
  return (await res.json()) as T;
}

export async function microsoftMe(accessToken: string) {
  return graph<{ mail: string | null; userPrincipalName: string }>(accessToken, "/me?$select=mail,userPrincipalName");
}

export async function verifyMicrosoft(refreshToken: string): Promise<VerifyResult & { refreshToken?: string }> {
  try {
    const t = await refreshAccess(refreshToken);
    const me = await microsoftMe(t.accessToken);
    return {
      status: "connected",
      message: `Connecté à ${me.mail ?? me.userPrincipalName}.`,
      refreshToken: t.refreshToken,
    };
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "invalid_grant") {
      return { status: "requires_authorization", message: "Autorisation expirée : reconnecte-toi avec Microsoft." };
    }
    return { status: "connection_error", message: err instanceof Error ? err.message : String(err) };
  }
}

// Graph caps one request near 4 MB, and attachments travel in base64 (a third larger).
export const OUTLOOK_MAX_REQUEST = 4 * 1024 * 1024;
const REQUEST_OVERHEAD = 64 * 1024;
const base64Size = (bytes: number) => Math.ceil(bytes / 3) * 4;

/** Creates a draft in the Outlook Drafts folder (attachments of about 2.9 MB at most in total). */
export async function createOutlookDraft(accessToken: string, d: DraftInput) {
  const size = (d.attachments ?? []).reduce((n, a) => n + a.content.length, 0);
  if (base64Size(size) + REQUEST_OVERHEAD > OUTLOOK_MAX_REQUEST) {
    throw new Error(
      `CV trop lourd pour Outlook (${(size / 1024 / 1024).toFixed(1)} Mo, environ 2,9 Mo maximum). Compresse le PDF ou utilise Gmail.`,
    );
  }
  await graph(accessToken, "/me/messages", {
    method: "POST",
    body: JSON.stringify({
      subject: d.subject,
      body: { contentType: "Text", content: d.text },
      toRecipients: d.to ? [{ emailAddress: { address: d.to } }] : [],
      bccRecipients: d.bcc ? [{ emailAddress: { address: d.bcc } }] : [],
      attachments: (d.attachments ?? []).map((a) => ({
        "@odata.type": "#microsoft.graph.fileAttachment",
        name: a.filename,
        contentBytes: a.content.toString("base64"),
      })),
    }),
  });
  return "Brouillons (Outlook)";
}
