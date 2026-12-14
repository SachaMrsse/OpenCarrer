import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { microsoftAuthUrl, microsoftConfigured } from "@/lib/email/microsoft";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", req.url));
  if (!microsoftConfigured()) return NextResponse.redirect(new URL("/settings?p=outlook&err=config", req.url));
  const state = randomBytes(24).toString("base64url");
  (await cookies()).set("ms_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(req.url).protocol === "https:",
    path: "/api/oauth/microsoft",
    maxAge: 600,
  });
  return NextResponse.redirect(microsoftAuthUrl(state));
}
