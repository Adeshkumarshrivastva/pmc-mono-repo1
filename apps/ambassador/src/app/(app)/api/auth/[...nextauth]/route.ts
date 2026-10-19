import { NextRequest } from 'next/server'
import { handlers } from '@/server/auth'
import { BASE_PATH } from '@/lib/base-path'

// Next.js strips its base path from route-handler request URLs, but Auth.js
// matches the request path against its own `basePath` — which has to include
// the prefix so the URLs it generates (OAuth redirect_uri, sign-in redirects)
// point back into this app. Put the prefix back before handing the request over.
function withBasePathUrl(req: NextRequest) {
  const url = new URL(req.url)
  if (!BASE_PATH || url.pathname.startsWith(`${BASE_PATH}/`)) return req
  url.pathname = `${BASE_PATH}${url.pathname}`
  return new NextRequest(url, req)
}

export const GET = (req: NextRequest) => handlers.GET(withBasePathUrl(req))
export const POST = (req: NextRequest) => handlers.POST(withBasePathUrl(req))
