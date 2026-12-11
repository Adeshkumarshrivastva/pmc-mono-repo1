import { APIError, type CollectionBeforeChangeHook, type CollectionBeforeDeleteHook } from 'payload'
import { env } from '@/env'
import { AMBASSADOR_ADMIN_ROLE, isAdmin } from '../access/roles'

type UserLike = {
  id?: string
  role?: string | null
  email?: string | null
  phone?: string | null
  name?: string | null
}

async function callAmbassadorApi(path: string, init: RequestInit) {
  if (!env.AMBASSADOR_API_BASE_URL || !env.INTERNAL_API_SECRET) {
    throw new APIError(
      'Ambassador admin access cannot be updated: AMBASSADOR_API_BASE_URL / INTERNAL_API_SECRET is not set.',
      500,
      null,
      true,
    )
  }

  let response: Response
  try {
    response = await fetch(`${env.AMBASSADOR_API_BASE_URL.replace(/\/+$/, '')}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', 'x-internal-secret': env.INTERNAL_API_SECRET },
      cache: 'no-store',
    })
  } catch {
    throw new APIError('Could not reach the ambassador app to update admin access. Please try again.', 502, null, true)
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null
    throw new APIError(
      body?.error ?? `The ambassador app refused the admin update (HTTP ${response.status}).`,
      response.status === 409 ? 409 : 400,
      null,
      true,
    )
  }
}

const grantAmbassadorAdmin = (input: { name: string; email: string; mobileNumber: string }) =>
  callAmbassadorApi('/api/internal/admins', { method: 'PUT', body: JSON.stringify(input) })

const revokeAmbassadorAdmin = (email: string) =>
  callAmbassadorApi(`/api/internal/admins?email=${encodeURIComponent(email)}`, { method: 'DELETE' })

const hasPhone = (phone: string | null | undefined) => (phone ?? '').replace(/\D/g, '').length >= 10

// Runs before the CMS write so a rejected number (e.g. already used by another admin) blocks
// the save with a visible error, instead of leaving the CMS and the ambassador app out of sync.
export const syncAmbassadorAdminBeforeChange: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const previous = (originalDoc ?? {}) as UserLike
  const next = { ...previous, ...data } as UserLike

  const wasAmbassadorAdmin = previous.role === AMBASSADOR_ADMIN_ROLE
  const isAmbassadorAdmin = next.role === AMBASSADOR_ADMIN_ROLE
  if (!wasAmbassadorAdmin && !isAmbassadorAdmin) return data

  // Users may edit their own account; only an admin may change who has ambassador-admin access.
  if (req.user && !isAdmin(req.user)) {
    const changed = previous.role !== next.role || previous.phone !== next.phone || previous.name !== next.name
    if (changed) throw new APIError('Only an admin can change ambassador-admin details.', 403, null, true)
    return data
  }

  // Collection beforeChange runs before field validation; leave bad input to the
  // field validators (which reject the save) instead of syncing it to the ambassador app.
  if (isAmbassadorAdmin && (!hasPhone(next.phone) || !next.name?.trim() || !next.email?.trim())) return data

  if (isAmbassadorAdmin) {
    // If the email changed, revoke the old one first so it doesn't linger as a second admin login
    if (wasAmbassadorAdmin && previous.email && previous.email !== next.email) {
      await revokeAmbassadorAdmin(previous.email).catch(() => null)
    }
    await grantAmbassadorAdmin({ name: next.name!.trim(), email: next.email!, mobileNumber: next.phone! })
  } else if (wasAmbassadorAdmin && previous.email) {
    await revokeAmbassadorAdmin(previous.email)
  }

  return data
}

export const revokeAmbassadorAdminBeforeDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const doc = (await req.payload.findByID({ collection: 'users', id, depth: 0, overrideAccess: true, req })) as UserLike
  if (doc.role === AMBASSADOR_ADMIN_ROLE && doc.email) {
    await revokeAmbassadorAdmin(doc.email)
  }
}
