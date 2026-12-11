import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createSession } from "@/lib/auth";
import { listEmployees } from "@/lib/queries";
import { publicOrigin } from "@/lib/base-path";

/**
 * One-click sign-in from the PMC portal's reception desk ("HRMS Module" button).
 * The portal server signs `base64url(json{exp,...}).hmac-sha256` with HRMS_SSO_SECRET; we verify it and
 * open a session as the first active admin employee. Without HRMS_SSO_SECRET this route is disabled.
 */
function verify(token: string | null): boolean {
  const secret = process.env.HRMS_SSO_SECRET;
  if (!secret || !token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(payload).digest("base64url"));
  const actual = Buffer.from(sig);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

// Route handlers see the URL without basePath, so add it back.
function redirectUrl(request: NextRequest, pathname: string) {
  const origin = publicOrigin(request.headers, { protocol: request.nextUrl.protocol, host: request.nextUrl.host })
  return new URL(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${pathname}`, origin);
}

export async function GET(request: NextRequest) {
  if (!verify(request.nextUrl.searchParams.get("token"))) {
    return NextResponse.redirect(redirectUrl(request, "/login"));
  }
  const admin = (await listEmployees()).find((e) => e.role === "ADMIN" && e.active);
  if (!admin) return NextResponse.redirect(redirectUrl(request, "/login"));
  await createSession(admin.id);
  return NextResponse.redirect(redirectUrl(request, "/dashboard"));
}
