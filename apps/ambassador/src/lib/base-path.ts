// The app is served under a path prefix on the shared mindsai.tech domain
// (next.config.ts `basePath`), next to the landing page at `/` and the academy
// at `/academy-app`. Next.js adds the prefix on its own for <Link>, router.push
// and redirect(), but NOT for fetch/axios calls, <img src>, window.open or
// next-auth callback URLs — those go through withBasePath().
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export function withBasePath(path: string) {
  if (!BASE_PATH || !path.startsWith('/')) return path
  if (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`)) return path
  return path === '/' ? BASE_PATH : `${BASE_PATH}${path}`
}

// Public URL of the app including the base path, e.g.
// https://mindsai.tech/ambassador-app. NEXT_PUBLIC_APP_URL may be set with or
// without the prefix; either form works.
export function getAppUrl() {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.NEXTAUTH_URL ??
    `http://localhost:${process.env.PORT ?? 3000}`
  const url = configured.replace(/\/$/, '')
  return BASE_PATH && !url.endsWith(BASE_PATH) ? `${url}${BASE_PATH}` : url
}
