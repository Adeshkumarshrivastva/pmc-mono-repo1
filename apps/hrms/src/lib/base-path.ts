// Served at <domain>/hrms-app (see next.config.ts). next/link, redirect() and router handle the prefix
// themselves; plain <a href>, <Image unoptimized src> and public files need it added by hand.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const withBase = (path: string) => `${BASE_PATH}${path}`;

// The standalone server (output: "standalone") builds request.nextUrl's origin from the Node
// server's own HOSTNAME/PORT bind address (0.0.0.0:3000) instead of the request's Host header, so
// behind nginx any redirect built from it points at 0.0.0.0:3000 instead of the real domain. Use the
// forwarded headers nginx sets instead.
export function publicOrigin(headers: Headers, fallback: { protocol: string; host: string }): string {
  const proto = headers.get("x-forwarded-proto") ?? fallback.protocol.replace(":", "");
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? fallback.host;
  return `${proto}://${host}`;
}
