import type { GlobalConfig } from 'payload'

import { adminAccess, hiddenFromNonAdmin } from '../access/roles'

export const Franchise: GlobalConfig = {
  slug: 'franchise',
  access: {
    read: () => true,
    update: adminAccess,
  },
  label: 'Franchise',
  admin: {
    hidden: hiddenFromNonAdmin,
  },
  fields: [
    {
      name: 'franchise',
      label: 'Franchise',
      type: 'group',
      fields: [
        {
          name: 'title',
          label: 'Title',
          type: 'text',
        },
        {
          name: 'subtitle',
          label: 'SubTitle',
          type: 'textarea',
        },
        {
          name: 'description',
          label: 'Description',
          type: 'richText',
        },
        {
          name: 'mainImage',
          label: 'Main Image',
          type: 'upload',
          relationTo: 'media',
          required: false,
        },
        {
          name: 'benefits',
          label: 'Franchise Benefits',
          type: 'array',
          fields: [
            {
              name: 'benefit',
              label: 'Benefit',
              type: 'text',
              required: true,
            },
          ],
        },
      ],
    },
  ],
}
