import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { googleAuthUrl, googleConfigured } from "@/lib/email/google";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.redirect(new URL("/login", req.url));
  if (!googleConfigured()) return NextResponse.redirect(new URL("/settings?p=gmail&err=config", req.url));
  const state = randomBytes(24).toString("base64url");
  (await cookies()).set("google_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(req.url).protocol === "https:",
    path: "/api/oauth/google",
    maxAge: 600,
  });
  return NextResponse.redirect(googleAuthUrl(state));
}
