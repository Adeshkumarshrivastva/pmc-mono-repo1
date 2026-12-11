import type { CollectionConfig } from 'payload'
import { adminAccess, hiddenFromNonAdmin } from '../access/roles'

export const TeamMembers: CollectionConfig = {
  slug: 'team-members',
  admin: {
    hidden: hiddenFromNonAdmin,
  },
  access: {
    create: () => true,
    read: () => true,
    update: adminAccess,
    delete: adminAccess,
  },
  fields: [
    {
      name: 'memberName',
      type: 'text',
      label: 'Member Name',
      required: true,
    },
    {
      name: 'image',
      type: 'upload',
      label: 'Image',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'role',
      type: 'text',
      label: 'Member Role',
      required: true,
    },
    {
      name: 'bio',
      type: 'textarea',
      label: 'Bio',
      required: true,
    },
  ],
}
