import type { GlobalConfig } from 'payload'

import { adminAccess, hiddenFromNonAdmin } from '../access/roles'

export const ContactUs: GlobalConfig = {
  slug: 'contact-us',
  access: {
    read: () => true,
    update: adminAccess,
  },
  label: 'Contact Us',
  admin: {
    hidden: hiddenFromNonAdmin,
  },
  fields: [
    {
      name: 'contactUs',
      label: 'Contact Us',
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
      ],
    },
  ],
}
