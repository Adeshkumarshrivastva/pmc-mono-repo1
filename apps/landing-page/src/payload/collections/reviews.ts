import type { CollectionConfig } from 'payload'
import { adminAccess, adminFieldAccess, hiddenFromNonAdmin, isAdmin } from '../access/roles'

export const Reviews: CollectionConfig = {
  slug: 'reviews',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'rating', 'status', 'createdAt'],
    hidden: hiddenFromNonAdmin,
    description: 'Visitor reviews. Set Status to "Approved" to publish a review on the website.',
  },
  access: {
    // The public site only ever sees approved reviews; admins see everything.
    read: ({ req: { user } }) => (isAdmin(user) ? true : { status: { equals: 'approved' } }),
    create: () => true,
    update: adminAccess,
    delete: adminAccess,
  },
  defaultSort: '-createdAt',
  fields: [
    {
      name: 'name',
      label: 'Name',
      type: 'text',
      required: true,
    },
    {
      name: 'rating',
      label: 'Rating',
      type: 'number',
      required: true,
      min: 1,
      max: 5,
    },
    {
      name: 'message',
      label: 'Review',
      type: 'textarea',
      required: true,
    },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
      ],
      defaultValue: 'pending',
      required: true,
      index: true,
      access: {
        // Public submissions can never pick their own status.
        create: adminFieldAccess,
        update: adminFieldAccess,
      },
      admin: { position: 'sidebar' },
    },
  ],
  timestamps: true,
}
