import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { canonicalStart, makeOAuthState } from "@/lib/email/oauth-state";
import { googleAuthUrl, googleConfigured, googlePreflight, googleRedirectUri } from "@/lib/email/google";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", req.url));
  if (!(await googleConfigured())) return NextResponse.redirect(new URL("/settings?p=gmail&err=config", req.url));
  // The session cookie must live on the host Google sends the user back to (localhost vs 127.0.0.1).
  const canonical = canonicalStart(req, googleRedirectUri());
  if (canonical) return NextResponse.redirect(canonical);
  // Catch a misconfigured client here, with a clear fix, instead of Google's bare 400 page.
  const check = await googlePreflight();
  if (check === "redirect_uri_mismatch" || check === "invalid_client")
    return NextResponse.redirect(new URL(`/settings?p=gmail&err=${check}`, req.url));
  const state = makeOAuthState(session.user.id, "google");
  return NextResponse.redirect(await googleAuthUrl(state));
}
