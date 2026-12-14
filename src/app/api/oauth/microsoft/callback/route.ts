import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { exchangeCode, microsoftMe } from "@/lib/email/microsoft";
import { recordVerification, saveCredential } from "@/lib/integrations/credentials";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", req.url));
  const url = new URL(req.url);
  const back = (err?: string) =>
    NextResponse.redirect(new URL(`/settings?p=outlook${err ? `&err=${encodeURIComponent(err)}` : ""}`, req.url));

  const jar = await cookies();
  const expected = jar.get("ms_oauth_state")?.value;
  jar.delete({ name: "ms_oauth_state", path: "/api/oauth/microsoft" });
  if (!expected || url.searchParams.get("state") !== expected) return back("state");
  if (url.searchParams.get("error")) return back(url.searchParams.get("error_description") ?? "refus");
  const code = url.searchParams.get("code");
  if (!code) return back("code");

  try {
    const t = await exchangeCode(code);
    if (!t.refresh_token) return back("Pas de jeton de rafraîchissement (scope offline_access manquant).");
    const me = await microsoftMe(t.access_token);
    const address = me.mail ?? me.userPrincipalName;
    await saveCredential(session.user.id, "outlook", t.refresh_token, { user: address });
    await recordVerification(session.user.id, "outlook", { status: "connected", message: `Connecté à ${address}.` });
    return back();
  } catch (err) {
    console.error(err);
    return back(err instanceof Error ? err.message : "échange");
  }
}
