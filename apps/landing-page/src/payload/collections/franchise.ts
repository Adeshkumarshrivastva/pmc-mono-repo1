import type { CollectionConfig } from 'payload'
import { adminAccess, hiddenFromNonAdmin } from '../access/roles'

export const FranchiseRequest: CollectionConfig = {
  slug: 'franchiseRequest',
  admin: {
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'email', 'phone'],
    hidden: hiddenFromNonAdmin,
  },
  access: {
    read: () => true,
    create: () => true,
    update: () => true,
    delete: adminAccess,
  },
  fields: [
    {
      name: 'fullName',
      label: 'Full Name',
      type: 'text',
      required: true,
    },
    {
      name: 'email',
      label: 'Email Address',
      type: 'email',
    },
    {
      name: 'phone',
      label: 'Phone Number',
      type: 'text',
      required: true,
    },
    {
      name: 'message',
      label: 'Message',
      type: 'textarea',
    },
  ],
  timestamps: true,
}
