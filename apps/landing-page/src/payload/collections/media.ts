import type { CollectionConfig } from 'payload'
import { adminOrSocialMediaAccess } from '../access/roles'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
    create: adminOrSocialMediaAccess,
    update: adminOrSocialMediaAccess,
    delete: adminOrSocialMediaAccess,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: false,
      admin: { description: 'Optional. If left empty, it is generated from the file name.' },
    },
  ],
  upload: true,
  hooks: {
    // Alt text is optional in the CMS: when left empty, derive a readable one from the
    // file name (e.g. "max-hospital_logo.png" -> "Max hospital logo") so images are never alt-less.
    beforeValidate: [
      ({ data, req, originalDoc }) => {
        if (!data) return data
        if (typeof data.alt === 'string' && data.alt.trim()) return data
        const raw = (data.filename as string | undefined) ?? req?.file?.name ?? (originalDoc?.filename as string | undefined)
        if (raw) {
          const words = raw
            .replace(/\.[^.]+$/, '')
            .replace(/[-_]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
          if (words) data.alt = words.charAt(0).toUpperCase() + words.slice(1)
        }
        return data
      },
    ],
  },
}
