import type { Context, Next } from 'hono'
import { auth } from '../lib/auth'

export const authMiddleware = async (c: Context, next: Next) => {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  })
  if (!session) {
    return c.json({ error: 'Unauthorized' }, 403)
  }
  c.set('session', session.session)
  c.set('user', session.user)
  return next()
}

export const requirePermission = (role: ('EXPERT' | 'ADMIN' | 'PATIENT' | 'RECEPTION')[]) => {
  return async (c: Context, next: Next) => {
    const user = c.get('user')

    if (!user) {
      return c.json({ error: 'Unauthorized' }, 403)
    }

    if (!role.includes(user.role)) {
      return c.json({ error: 'Forbidden: Insufficient permissions' }, 403)
    }

    return next()
  }
}

// Reception staff are either MAIN (everything) or ASSISTANT (can only raise bills). Users created
// before the split have no level and count as MAIN.
export const isAssistantReception = (user: { role?: string; receptionLevel?: unknown } | undefined) =>
  user?.role === 'RECEPTION' && user.receptionLevel === 'ASSISTANT'

export const blockAssistantReception = async (c: Context, next: Next) => {
  if (isAssistantReception(c.get('user'))) {
    return c.json({ error: 'Forbidden: this reception account can only create bills and prescriptions' }, 403)
  }
  return next()
}

// What an assistant needs to raise a bill: find a patient, the price list, clinic profile (next bill
// number, UPI), doctors, create the bill and collect its payment. Everything else is MAIN only.
const ASSISTANT_ALLOWED = [
  /^GET patients$/,
  /^POST patients$/,
  /^GET services$/,
  /^GET profile$/,
  /^GET doctors$/,
  /^POST bills$/,
  /^POST payments\//,
  // Prescriptions: print the form, then upload the doctor's handwritten copy
  /^GET prescriptions$/,
  /^POST prescriptions$/,
  /^GET prescriptions\/[^/]+$/,
  /^GET prescriptions\/[^/]+\/pdf$/,
  /^POST prescriptions\/[^/]+\/photos$/,
  /^POST prescriptions\/[^/]+\/share$/,
]

export const limitAssistantToBilling = async (c: Context, next: Next) => {
  if (isAssistantReception(c.get('user'))) {
    const tail = c.req.path.replace(/^.*?\/billing\/?/, '').replace(/\/+$/, '')
    if (!ASSISTANT_ALLOWED.some((rule) => rule.test(`${c.req.method} ${tail}`))) {
      return c.json({ error: 'Forbidden: this reception account can only create bills and prescriptions' }, 403)
    }
  }
  return next()
}
