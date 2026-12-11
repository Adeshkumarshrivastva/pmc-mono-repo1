import type { GlobalConfig } from 'payload'

import { adminAccess, hiddenFromNonAdmin } from '../access/roles'

export const OurBlogs: GlobalConfig = {
  slug: 'our-blogs',
  access: {
    read: () => true,
    update: adminAccess,
  },
  label: 'Our Blogs',
  admin: {
    hidden: hiddenFromNonAdmin,
  },
  fields: [
    {
      name: 'title',
      label: 'Title',
      type: 'text',
    },
    {
      name: 'description',
      label: 'Description',
      type: 'textarea',
    },
  ],
}
