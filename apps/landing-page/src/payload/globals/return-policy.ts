import type { GlobalConfig } from 'payload'

import { adminAccess, hiddenFromNonAdmin } from '../access/roles'

export const ReturnPolicy: GlobalConfig = {
  slug: 'return-policy',
  access: {
    read: () => true,
    update: adminAccess,
  },
  label: 'Return Policy',
  admin: {
    hidden: hiddenFromNonAdmin,
  },
  fields: [
    {
      name: 'title',
      label: 'Page Title',
      type: 'text',
      required: true,
      defaultValue: 'Return & Refund Policy',
    },
    {
      name: 'lastUpdated',
      label: 'Last Updated Date',
      type: 'date',
      required: true,
    },
    {
      name: 'content',
      label: 'Policy Content',
      type: 'richText',
      required: true,
    },
  ],
}
