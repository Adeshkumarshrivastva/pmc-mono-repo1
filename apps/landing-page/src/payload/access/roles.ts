import type { Access, FieldAccess } from 'payload'

export const ADMIN_ROLE = 'admin' as const
export const SOCIAL_MEDIA_ROLE = 'social-media' as const
// Clinic front-desk staff. They never use this CMS — the role only exists here so an
// admin can grant portal (reception dashboard) access by phone number.
export const RECEPTION_ROLE = 'reception' as const
// Same front desk, but can only create bills in the portal
export const RECEPTION_ASSISTANT_ROLE = 'reception-assistant' as const
export const RECEPTION_ROLES: readonly string[] = [RECEPTION_ROLE, RECEPTION_ASSISTANT_ROLE]
// Grants admin-dashboard access on apps/ambassador by mobile number — never uses this CMS.
export const AMBASSADOR_ADMIN_ROLE = 'ambassador-admin' as const

type RoleLike = { role?: string | null } | null | undefined

// Accounts created before the `role` field existed (the original admin account,
// managed directly on the server) have no role stored — treat those as admin so
// that existing admin access is never narrowed by this change.
export function isAdmin(user: RoleLike): boolean {
  return Boolean(user) && (user?.role === ADMIN_ROLE || !user?.role)
}

export function isReception(user: RoleLike): boolean {
  return RECEPTION_ROLES.includes(user?.role ?? '')
}

function isAdminOrSocialMediaRole(user: RoleLike): boolean {
  return isAdmin(user) || user?.role === SOCIAL_MEDIA_ROLE
}

export const adminAccess: Access = ({ req: { user } }) => isAdmin(user)

export const adminOrSocialMediaAccess: Access = ({ req: { user } }) => isAdminOrSocialMediaRole(user)

export const adminFieldAccess: FieldAccess = ({ req: { user } }) => isAdmin(user)

// Hides a collection/global from the admin nav sidebar for every role except admin.
// Typed loosely: the admin UI passes a ClientUser (a stripped-down, untyped shape),
// not the full server-side User.
export const hiddenFromNonAdmin = ({ user }: { user: any }) => !isAdmin(user)
