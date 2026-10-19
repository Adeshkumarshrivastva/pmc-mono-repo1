import { CollectionConfig } from 'payload'
import { prisma } from '@/server/db'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: true,
  fields: [
    {
      name: 'mobileNumber',
      type: 'text',
      label: 'Phone Number',
      admin: {
        description: 'Mobile number used for OTP login on the portal',
      },
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc }) => {
        if (!doc.email) return

        try {
          await prisma.user.upsert({
            where: { email: doc.email },
            update: {
              mobileNumber: doc.mobileNumber ?? null,
              type: 'ADMIN',
            },
            create: {
              email: doc.email,
              mobileNumber: doc.mobileNumber ?? null,
              type: 'ADMIN',
            },
          })
        } catch (err) {
          console.error('[Payload] Failed to sync user to Prisma:', err)
        }
      },
    ],
  },
}
