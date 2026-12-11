import { timingSafeEqual } from 'node:crypto'
import type { Context, Next } from 'hono'
import { env } from '../lib/env'

export const INTERNAL_SECRET_HEADER = 'x-internal-secret'

export const requireInternalSecret = async (c: Context, next: Next) => {
  const expected = env.INTERNAL_API_SECRET
  if (!expected) {
    return c.json({ error: 'Internal API is not configured on the server (INTERNAL_API_SECRET is unset)' }, 503)
  }

  const provided = c.req.header(INTERNAL_SECRET_HEADER) ?? ''
  const providedBuffer = Buffer.from(provided)
  const expectedBuffer = Buffer.from(expected)

  if (providedBuffer.length !== expectedBuffer.length || !timingSafeEqual(providedBuffer, expectedBuffer)) {
    return c.json({ error: 'Unauthorized' }, 401)
  }

  return next()
}
