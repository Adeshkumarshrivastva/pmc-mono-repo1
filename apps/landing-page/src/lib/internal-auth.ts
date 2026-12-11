import { timingSafeEqual } from 'node:crypto'
import { env } from '@/env'

export const INTERNAL_SECRET_HEADER = 'x-internal-secret'

// For server-to-server calls from apps/server, which shares INTERNAL_API_SECRET.
export function isInternalRequest(request: Request): boolean {
  const expected = env.INTERNAL_API_SECRET
  if (!expected) return false

  const provided = Buffer.from(request.headers.get(INTERNAL_SECRET_HEADER) ?? '')
  const expectedBuffer = Buffer.from(expected)
  return provided.length === expectedBuffer.length && timingSafeEqual(provided, expectedBuffer)
}
