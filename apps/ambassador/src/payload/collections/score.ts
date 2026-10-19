import { CollectionConfig } from 'payload'

export const Score: CollectionConfig = {
  slug: 'score',
  fields: [
    {
      type: 'relationship',
      name: 'questionCategory',
      label: 'Question Category',
      relationTo: 'questionCategory',
    },
    {
      type: 'relationship',
      name: 'gender',
      label: 'Gender',
      relationTo: 'gender',
    },
    {
      type: 'relationship',
      name: 'age',
      label: 'Age',
      relationTo: 'age',
    },
    {
      type: 'relationship',
      name: 'grade',
      label: 'Grade',
      relationTo: 'grade',
    },
    {
      type: 'number',
      name: 'min',
      label: 'Min',
      required: true,
    },
    {
      type: 'number',
      name: 'max',
      label: 'Max',
      required: true,
    },
    {
      type: 'text',
      name: 'message',
      label: 'Message',
      required: true,
    },
  ],
}
