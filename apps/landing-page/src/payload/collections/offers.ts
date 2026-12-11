import type { CollectionConfig } from 'payload'
import { adminAccess, hiddenFromNonAdmin } from '../access/roles'

export const Offers: CollectionConfig = {
  slug: 'offers',
  access: {
    read: () => true,
    create: adminAccess,
    update: adminAccess,
    delete: adminAccess,
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'isActive', 'order', 'updatedAt'],
    hidden: hiddenFromNonAdmin,
  },
  defaultSort: 'order',
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Offer Title',
      required: true,
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Offer Image',
      required: true,
      admin: {
        description: 'Shown on the Offers page; clicking it opens the image full screen',
      },
    },
    {
      name: 'description',
      type: 'textarea',
      label: 'Description (Optional)',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startDate',
          type: 'date',
          label: 'Offer Start Date',
          admin: {
            date: { pickerAppearance: 'dayOnly', displayFormat: 'dd MMM yyyy' },
            description: 'Shown on the Offers page',
          },
        },
        {
          name: 'endDate',
          type: 'date',
          label: 'Offer End Date',
          admin: {
            date: { pickerAppearance: 'dayOnly', displayFormat: 'dd MMM yyyy' },
            description: 'Shown on the Offers page',
          },
        },
      ],
    },
    {
      name: 'isActive',
      type: 'checkbox',
      label: 'Is Active',
      defaultValue: true,
      admin: {
        description: 'Only active offers are shown on the website',
      },
    },
    {
      name: 'order',
      type: 'number',
      label: 'Display Order',
      defaultValue: 0,
      admin: {
        description: 'Lower numbers are shown first',
      },
    },
  ],
}
