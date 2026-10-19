import type { CollectionConfig } from 'payload'

export const DailyUpdates: CollectionConfig = {
  slug: 'daily-updates',
  admin: {
    useAsTitle: 'date',
  },
  fields: [
    {
      name: 'ambassadorEmail',
      label: 'Ambassador Email',
      type: 'email',
      required: true,
    },
    {
      name: 'task',
      label: 'Related Task',
      type: 'relationship',
      relationTo: 'tasks',
      required: false,
    },
    {
      name: 'date',
      type: 'date',
      required: true,
    },
    {
      name: 'personName',
      label: 'Person Name (Who They Met)',
      type: 'text',
      required: true,
    },
    {
      name: 'personMobile',
      label: 'Person Mobile Number',
      type: 'text',
      required: true,
    },
    {
      name: 'personEmail',
      label: 'Person Email (Optional)',
      type: 'email',
      required: false,
    },
    {
      name: 'description',
      type: 'textarea',
      required: true,
    },
    {
      name: 'photo',
      label: 'Photo (Image URL)',
      type: 'text',
      required: false,
    },
    {
      name: 'pdfUrl',
      label: 'PDF Document URL',
      type: 'text',
      required: false,
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Submitted', value: 'submitted' },
      ],
      defaultValue: 'draft',
    },
  ],
}
