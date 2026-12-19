import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { microsoftAuthUrl, microsoftConfigError, microsoftRedirectUri, pkcePair } from "@/lib/email/microsoft";
import { canonicalStart } from "@/lib/email/oauth-state";

const COOKIE = { httpOnly: true, sameSite: "lax" as const, path: "/api/oauth/microsoft", maxAge: 600 };

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", req.url));
  const configError = microsoftConfigError();
  if (configError)
    return NextResponse.redirect(new URL(`/settings?p=outlook&err=${encodeURIComponent(configError)}`, req.url));

  // The state and PKCE cookies must live on the host Microsoft sends the user back to.
  const canonical = canonicalStart(req, microsoftRedirectUri());
  if (canonical) return NextResponse.redirect(canonical);

  // state: ties the answer to this browser (CSRF). PKCE verifier: only this server can redeem the code.
  const state = randomBytes(24).toString("base64url");
  const { verifier, challenge } = pkcePair();
  const secure = new URL(req.url).protocol === "https:";
  const jar = await cookies();
  jar.set("ms_oauth_state", `${state}.${session.user.id}`, { ...COOKIE, secure });
  jar.set("ms_oauth_pkce", verifier, { ...COOKIE, secure });
  return NextResponse.redirect(microsoftAuthUrl(state, challenge));
}
