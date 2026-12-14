import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { exchangeGoogleCode, gmailAddress } from "@/lib/email/google";
import { recordVerification, saveCredential } from "@/lib/integrations/credentials";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", req.url));
  const url = new URL(req.url);
  const back = (err?: string) =>
    NextResponse.redirect(new URL(`/settings?p=gmail${err ? `&err=${encodeURIComponent(err)}` : ""}`, req.url));

  const jar = await cookies();
  const expected = jar.get("google_oauth_state")?.value;
  jar.delete({ name: "google_oauth_state", path: "/api/oauth/google" });
  if (!expected || url.searchParams.get("state") !== expected) return back("state");
  if (url.searchParams.get("error")) return back(url.searchParams.get("error") ?? "refus");
  const code = url.searchParams.get("code");
  if (!code) return back("code");
  if (!(url.searchParams.get("scope") ?? "").includes("gmail.compose")) return back("scope");

  try {
    const t = await exchangeGoogleCode(code);
    if (!t.refresh_token)
      return back(
        "Google n'a pas renvoyé de jeton durable : retire l'accès CarIn sur myaccount.google.com/permissions puis recommence.",
      );
    const address = await gmailAddress(t.access_token);
    await saveCredential(session.user.id, "gmail", t.refresh_token, { user: address });
    await recordVerification(session.user.id, "gmail", { status: "connected", message: `Connecté à ${address}.` });
    return back();
  } catch (err) {
    console.error(err);
    return back(err instanceof Error ? err.message : "échange");
  }
}
