import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  GraphError,
  getOutlookMessage,
  isGraphId,
  listOutlookInbox,
  microsoftAuthUrl,
  microsoftConfigError,
  pkcePair,
  sendOutlookMail,
} from "./microsoft";

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });

beforeEach(() => {
  vi.stubEnv("MICROSOFT_CLIENT_ID", "client-123");
  vi.stubEnv("MICROSOFT_CLIENT_SECRET", "secret");
  vi.stubEnv("MICROSOFT_TENANT_ID", "");
  vi.stubEnv("MICROSOFT_REDIRECT_URI", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("OAuth request", () => {
  it("uses PKCE S256: the challenge is the hash of the verifier", () => {
    const { verifier, challenge } = pkcePair();
    expect(verifier).toMatch(/^[\w-]{43}$/);
    expect(challenge).toBe(createHash("sha256").update(verifier).digest("base64url"));
  });

  it("asks only the delegated scopes, on the work/school authority by default", () => {
    const url = new URL(microsoftAuthUrl("state-1", "challenge-1"));
    expect(url.origin + url.pathname).toBe("https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize");
    expect(url.searchParams.get("scope")).toBe("offline_access User.Read Mail.ReadWrite Mail.Send");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("state")).toBe("state-1");
    expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:3000/api/oauth/microsoft/callback");
  });

  it("follows the tenant and redirect URI from the environment", () => {
    vi.stubEnv("MICROSOFT_TENANT_ID", "contoso.edu");
    vi.stubEnv("MICROSOFT_REDIRECT_URI", "https://robin.example/api/oauth/microsoft/callback");
    const url = new URL(microsoftAuthUrl("s", "c"));
    expect(url.pathname).toBe("/contoso.edu/oauth2/v2.0/authorize");
    expect(url.searchParams.get("redirect_uri")).toBe("https://robin.example/api/oauth/microsoft/callback");
  });

  it("names the missing variables", () => {
    vi.stubEnv("MICROSOFT_CLIENT_SECRET", "");
    expect(microsoftConfigError()).toContain("MICROSOFT_CLIENT_SECRET");
    vi.stubEnv("MICROSOFT_CLIENT_SECRET", "x");
    vi.stubEnv("MICROSOFT_TENANT_ID", "bad tenant/../");
    expect(microsoftConfigError()).toContain("MICROSOFT_TENANT_ID");
  });
});

describe("Graph calls", () => {
  it("lists the inbox newest first, 20 per page, with only the needed fields", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      json(200, {
        value: [
          {
            id: "AAMkAD-msg-1",
            subject: "Entretien",
            bodyPreview: "Bonjour Jane",
            receivedDateTime: "2026-12-15T09:00:00Z",
            isRead: false,
            hasAttachments: true,
            from: { emailAddress: { name: "Léa RH", address: "lea@corp.fr" } },
          },
        ],
        "@odata.nextLink": "https://graph.microsoft.com/v1.0/me/mailFolders/inbox/messages?$skip=40",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const r = await listOutlookInbox("token", 2);
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe("/v1.0/me/mailFolders/inbox/messages");
    expect(url.searchParams.get("$top")).toBe("20");
    expect(url.searchParams.get("$skip")).toBe("40");
    expect(url.searchParams.get("$orderby")).toBe("receivedDateTime desc");
    expect(url.searchParams.get("$select")).not.toContain("body,");
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer token");
    expect(r.hasMore).toBe(true);
    expect(r.items[0]).toMatchObject({ subject: "Entretien", fromName: "Léa RH", isRead: false });
  });

  it("refuses a malformed message id before calling Graph", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(isGraphId("../me/sendMail")).toBe(false);
    await expect(getOutlookMessage("token", "../../users/x")).rejects.toBeInstanceOf(GraphError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("turns 401 into an expired-session error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(401, { error: { code: "InvalidAuthenticationToken" } })));
    const err = await listOutlookInbox("old", 0).catch((e) => e);
    expect(err).toBeInstanceOf(GraphError);
    expect(err.status).toBe(401);
    expect(err.message).toMatch(/expirée/);
  });

  it("waits and retries when Graph throttles (429 Retry-After)", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(429, { error: { code: "TooManyRequests" } }, { "Retry-After": "1" }))
      .mockResolvedValueOnce(json(200, { value: [] }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await listOutlookInbox("token", 0);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(r.items).toEqual([]);
  });

  it("sends with one recipient per address, HTML body, and a copy in Sent Items", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(202, undefined));
    vi.stubGlobal("fetch", fetchMock);
    await sendOutlookMail("token", { to: "a@x.fr, b@y.fr", subject: "Hello", text: "Hi", html: "<p>Hi</p>" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://graph.microsoft.com/v1.0/me/sendMail");
    const body = JSON.parse(init.body);
    expect(body.saveToSentItems).toBe(true);
    expect(body.message.body).toEqual({ contentType: "HTML", content: "<p>Hi</p>" });
    expect(body.message.toRecipients).toEqual([
      { emailAddress: { address: "a@x.fr" } },
      { emailAddress: { address: "b@y.fr" } },
    ]);
  });
});
