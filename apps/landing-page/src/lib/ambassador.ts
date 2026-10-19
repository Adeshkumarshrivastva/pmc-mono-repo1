/**
 * The ambassador portal (apps/ambassador) — its own home page, enrolment,
 * ambassador login and dashboard, and its own admin. It used to live on
 * ambassador.positivemindcare.com. The header/footer "Ambassador" links open it
 * directly; the old /ambassador path redirects here (next.config.mjs).
 *
 * It is a separate Next.js app served under this path prefix (its `basePath`),
 * not a route of this app, so links to it must be plain `<a>` elements — same
 * reason as ACADEMY_APP_URL in ./academy.ts.
 *
 * In dev, next.config.mjs proxies this prefix to its dev server on :3004; in
 * prod, nginx proxies it to the ambassador container.
 */
export const AMBASSADOR_APP_URL = '/ambassador-app'
