import { APIError, type CollectionBeforeChangeHook, type CollectionBeforeDeleteHook } from 'payload'
import { env } from '@/env'
import { apiUrl } from '@/lib/api'
import { RECEPTION_ASSISTANT_ROLE, RECEPTION_ROLES, isAdmin } from '../access/roles'

type UserLike = {
  id?: string
  role?: string | null
  email?: string | null
  phone?: string | null
  name?: string | null
}

async function callApiServer(path: string, init: RequestInit) {
  if (!env.INTERNAL_API_SECRET) {
    throw new APIError(
      'Reception access cannot be updated: INTERNAL_API_SECRET is not set for the website/CMS.',
      500,
      null,
      true,
    )
  }

  let response: Response
  try {
    response = await fetch(apiUrl(path), {
      ...init,
      headers: { 'Content-Type': 'application/json', 'x-internal-secret': env.INTERNAL_API_SECRET },
      cache: 'no-store',
    })
  } catch {
    throw new APIError('Could not reach the API server to update reception access. Please try again.', 502, null, true)
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null
    throw new APIError(
      body?.error ?? `The API server refused the reception update (HTTP ${response.status}).`,
      response.status === 409 ? 409 : 400,
      null,
      true,
    )
  }
}

const grantReceptionAccess = (input: {
  phoneNumber: string
  name: string
  level: 'MAIN' | 'ASSISTANT'
  previousPhoneNumber?: string
}) => callApiServer('/server/internal/receptionists', { method: 'PUT', body: JSON.stringify(input) })

const revokeReceptionAccess = (phoneNumber: string) =>
  callApiServer(`/server/internal/receptionists/${encodeURIComponent(phoneNumber)}`, { method: 'DELETE' })

const hasPhone = (phone: string | null | undefined) => (phone ?? '').replace(/\D/g, '').length >= 10

// Runs before the CMS write so a rejected number (e.g. it belongs to an admin) blocks the
// save with a visible error instead of leaving the CMS and the portal out of sync.
export const syncReceptionAccessBeforeChange: CollectionBeforeChangeHook = async ({ data, originalDoc, req }) => {
  const previous = (originalDoc ?? {}) as UserLike
  const next = { ...previous, ...data } as UserLike

  const wasReception = RECEPTION_ROLES.includes(previous.role ?? '')
  const isReception = RECEPTION_ROLES.includes(next.role ?? '')
  if (!wasReception && !isReception) return data

  // Users may edit their own account; only an admin may change who has reception access.
  if (req.user && !isAdmin(req.user)) {
    const changed = previous.role !== next.role || previous.phone !== next.phone || previous.name !== next.name
    if (changed) throw new APIError('Only an admin can change reception staff details.', 403, null, true)
    return data
  }

  // Collection beforeChange runs before field validation; leave bad input to the
  // field validators (which reject the save) instead of syncing it to the API server.
  if (isReception && (!hasPhone(next.phone) || !next.name?.trim())) return data

  if (isReception) {
    // One number can only be one reception login, or the second save silently takes over the first
    const digits = (value: string | null | undefined) => (value ?? '').replace(/\D/g, '').slice(-10)
    const { docs } = await req.payload.find({
      collection: 'users',
      where: { role: { in: [...RECEPTION_ROLES] } },
      limit: 200,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const clash = (docs as UserLike[]).find((doc) => doc.id !== previous.id && digits(doc.phone) === digits(next.phone))
    if (clash) {
      throw new APIError(`${next.phone} is already used by reception user ${clash.name ?? clash.email}. Use a different number.`, 400, null, true)
    }

    // Grant first: if the API server rejects the number, nothing is revoked yet.
    await grantReceptionAccess({
      phoneNumber: next.phone!,
      name: next.name!.trim(),
      level: next.role === RECEPTION_ASSISTANT_ROLE ? 'ASSISTANT' : 'MAIN',
      previousPhoneNumber: wasReception && hasPhone(previous.phone) ? previous.phone! : undefined,
    })
    // The number was changed: the old one stops being reception (no-op when the same user moved over)
    if (wasReception && hasPhone(previous.phone) && previous.phone !== next.phone) {
      await revokeReceptionAccess(previous.phone!)
    }
    return data
  }

  // No longer reception
  if (hasPhone(previous.phone)) await revokeReceptionAccess(previous.phone!)
  return data
}

export const revokeReceptionAccessBeforeDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const doc = (await req.payload.findByID({
    collection: 'users',
    id,
    depth: 0,
    overrideAccess: true,
    req,
  })) as UserLike | null

  if (RECEPTION_ROLES.includes(doc?.role ?? '') && hasPhone(doc?.phone)) await revokeReceptionAccess(doc!.phone!)
}
