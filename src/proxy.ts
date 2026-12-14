// Optimistic redirect only: real authorization happens in pages and actions
// through requireUser(). See Next.js docs: "Proxy is not an auth solution".
import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|api/auth|_next|favicon.ico|.*\\.(?:svg|png|jpg|ico)$).*)"],
};
