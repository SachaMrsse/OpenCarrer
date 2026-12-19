import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Signed OAuth state, bound to the signed-in user. Unlike a single cookie, it survives several
// "Se connecter" clicks: any tab opened in the last 10 minutes can finish the flow.
const MAX_AGE_MS = 10 * 60 * 1000;

function sign(payload: string) {
  const key = process.env.BETTER_AUTH_SECRET;
  if (!key) throw new Error("BETTER_AUTH_SECRET is not set.");
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function makeOAuthState(userId: string, provider: string) {
  const body = `${Date.now()}.${randomBytes(12).toString("base64url")}`;
  return `${body}.${sign(`${provider}|${userId}|${body}`)}`;
}

export function checkOAuthState(state: string | null, userId: string, provider: string) {
  const parts = (state ?? "").split(".");
  if (parts.length !== 3) return false;
  const [ts, nonce, mac] = parts;
  const age = Date.now() - Number(ts);
  if (!Number.isFinite(age) || age < 0 || age > MAX_AGE_MS) return false;
  const want = Buffer.from(sign(`${provider}|${userId}|${ts}.${nonce}`));
  const got = Buffer.from(mac);
  return want.length === got.length && timingSafeEqual(want, got);
}

/**
 * OAuth providers send the user back to the redirect URI's host. Cookies set on another host
 * (127.0.0.1 vs localhost) are then missing, so start the flow on that host. Uses the public
 * host (proxy headers) and redirects at most once, so a proxy can never cause a loop.
 */
export function canonicalStart(req: Request, redirectUri: string): URL | null {
  const here = new URL(req.url);
  if (here.searchParams.has("canon")) return null;
  const target = new URL(redirectUri);
  const publicHost = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? here.host;
  if (publicHost === target.host) return null;
  const next = new URL(here.pathname, target.origin);
  next.searchParams.set("canon", "1");
  return next;
}
