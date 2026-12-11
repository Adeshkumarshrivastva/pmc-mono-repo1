import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session-cookie";
import { publicOrigin } from "@/lib/base-path";

// nextUrl keeps the /hrms-app basePath that `new URL(path, request.url)` would drop, but its origin
// is the standalone server's own HOSTNAME/PORT bind address, not the real public domain - fix that up.
function redirectTo(request: NextRequest, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  const origin = publicOrigin(request.headers, { protocol: request.nextUrl.protocol, host: request.nextUrl.host })
  const fixed = new URL(url.pathname + url.search, origin);
  return fixed;
}

// Cheap gate only: checks that a session cookie exists. The signature and the
// user are verified server-side in requireUser()/requireAdmin().
export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has(SESSION_COOKIE);
  const { pathname } = request.nextUrl;

  if (pathname === "/sso") return NextResponse.next(); // portal single sign-on (token checked in the route)
  if (pathname === "/login") {
    return hasSession ? NextResponse.redirect(redirectTo(request, "/dashboard")) : NextResponse.next();
  }
  if (!hasSession) return NextResponse.redirect(redirectTo(request, "/login"));
  if (pathname === "/") return NextResponse.redirect(redirectTo(request, "/dashboard"));
  return NextResponse.next();
}

export const config = {
  // Skip Next internals and any file with an extension (logo.png, favicon.ico, ...).
  matcher: ["/((?!_next/static|_next/image|.*[.].*).*)"],
};
