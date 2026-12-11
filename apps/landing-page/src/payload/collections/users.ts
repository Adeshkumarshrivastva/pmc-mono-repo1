import type { CollectionConfig } from 'payload'
import {
  ADMIN_ROLE,
  AMBASSADOR_ADMIN_ROLE,
  RECEPTION_ASSISTANT_ROLE,
  RECEPTION_ROLE,
  RECEPTION_ROLES,
  SOCIAL_MEDIA_ROLE,
  adminAccess,
  adminFieldAccess,
  hiddenFromNonAdmin,
  isAdmin,
  isReception,
} from '../access/roles'
import {
  revokeReceptionAccessBeforeDelete,
  syncReceptionAccessBeforeChange,
} from './users-reception-sync'
import {
  revokeAmbassadorAdminBeforeDelete,
  syncAmbassadorAdminBeforeChange,
} from './users-ambassador-sync'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    hidden: hiddenFromNonAdmin,
  },
  auth: true,
  hooks: {
    beforeChange: [syncReceptionAccessBeforeChange, syncAmbassadorAdminBeforeChange],
    beforeDelete: [revokeReceptionAccessBeforeDelete, revokeAmbassadorAdminBeforeDelete],
  },
  access: {
    // Reception staff and ambassador admins work in their own portals only, where they
    // sign in with their phone number — never in this CMS.
    admin: ({ req: { user } }) => !isReception(user) && (user as { role?: string } | null)?.role !== AMBASSADOR_ADMIN_ROLE,
    create: adminAccess,
    // Admins can see/manage every account; everyone else can only see their own.
    read: ({ req: { user } }) => {
      if (isAdmin(user)) return true
      if (!user) return false
      return { id: { equals: user.id } }
    },
    update: ({ req: { user } }) => {
      if (isAdmin(user)) return true
      if (!user) return false
      return { id: { equals: user.id } }
    },
    delete: adminAccess,
  },
  fields: [
    // Email added by default
    {
      name: 'role',
      type: 'select',
      // Not required: existing accounts created before this field existed (e.g. the
      // original admin, managed directly on the server) have no stored value, and
      // isAdmin() already treats that as admin — don't force them to backfill it.
      defaultValue: ADMIN_ROLE,
      options: [
        { label: 'Admin', value: ADMIN_ROLE },
        { label: 'Social Media', value: SOCIAL_MEDIA_ROLE },
        { label: 'Reception (Main)', value: RECEPTION_ROLE },
        { label: 'Reception (Assistant)', value: RECEPTION_ASSISTANT_ROLE },
        { label: 'Ambassador Admin', value: AMBASSADOR_ADMIN_ROLE },
      ],
      admin: {
        description: 'Controls what this user can see and manage. Reception (Main) sees all of reception; Reception (Assistant) can only create bills. Ambassador Admin grants sign-in to the ambassador portal’s admin dashboard by mobile number, using this account’s email — no access to this CMS.',
      },
      // Only an admin can change a role — stops a user from promoting themselves.
      access: {
        update: adminFieldAccess,
      },
    },
    {
      name: 'name',
      type: 'text',
      label: 'Name',
      admin: {
        description: 'Shown on the reception dashboard.',
        condition: (data) => RECEPTION_ROLES.includes(data?.role) || data?.role === AMBASSADOR_ADMIN_ROLE,
      },
      validate: (value: string | null | undefined, { siblingData }: { siblingData: { role?: string } }) => {
        if (
          (RECEPTION_ROLES.includes(siblingData?.role ?? '') || siblingData?.role === AMBASSADOR_ADMIN_ROLE) &&
          !value?.trim()
        )
          return 'Name is required for this role.'
        return true
      },
    },
    {
      name: 'phone',
      type: 'text',
      label: 'Phone Number',
      admin: {
        description:
          'Optional. Reception staff sign in to the portal, and an Ambassador Admin to the ambassador dashboard, with an OTP sent to this number — add it whenever it’s ready; access is only granted once a number is saved here.',
        condition: (data) =>
          data?.role === SOCIAL_MEDIA_ROLE || RECEPTION_ROLES.includes(data?.role) || data?.role === AMBASSADOR_ADMIN_ROLE,
      },
      // Not required: the user record can be saved before a phone number is decided. A role
      // that needs one (reception, ambassador admin) just has no portal access until it's added.
      validate: (value: string | null | undefined) => {
        if (!value?.trim()) return true
        const digits = value.replace(/\D/g, '')
        return digits.length >= 10 || 'Enter a valid 10-digit mobile number, or leave it blank.'
      },
    },
  ],
}
