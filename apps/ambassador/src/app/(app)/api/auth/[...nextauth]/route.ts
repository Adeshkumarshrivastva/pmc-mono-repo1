import { NextRequest } from 'next/server'
import { handlers } from '@/server/auth'
import { BASE_PATH } from '@/lib/base-path'

// Auth.js builds its redirect and callback URLs from the request URL, but in a
// route handler that URL is not the public one:
// - Next.js strips its base path from it, while Auth.js matches the path against
//   its own `basePath` (which includes the prefix so those URLs point back here);
// - behind nginx its host is the container's own (e.g. 0.0.0.0:3000).
// The portal is served on more than one domain, so AUTH_URL can't pin the host —
// rebuild the URL from what nginx forwards instead.
function toPublicRequest(req: NextRequest) {
  const internal = new URL(req.url)
  const host = firstValue(req.headers.get('x-forwarded-host') ?? req.headers.get('host'))
  const proto = firstValue(req.headers.get('x-forwarded-proto'))
  // Built from scratch rather than by assigning url.host: that setter keeps the
  // old port (:3000) when the new host has none.
  const origin = `${proto ? `${proto}:` : internal.protocol}//${host ?? internal.host}`
  const url = new URL(`${internal.pathname}${internal.search}`, origin)
  if (BASE_PATH && !url.pathname.startsWith(`${BASE_PATH}/`)) {
    url.pathname = `${BASE_PATH}${url.pathname}`
  }
  return new NextRequest(url, req)
}

function firstValue(header: string | null) {
  return header?.split(',')[0]?.trim() || null
}

export const GET = (req: NextRequest) => handlers.GET(toPublicRequest(req))
export const POST = (req: NextRequest) => handlers.POST(toPublicRequest(req))
