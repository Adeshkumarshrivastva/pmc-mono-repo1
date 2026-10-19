import { CollectionConfig } from 'payload'

export const Question: CollectionConfig = {
  slug: 'question',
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
      type: 'text',
      name: 'question',
      label: 'Question',
      required: true,
    },
    {
      type: 'array',
      label: 'Options',
      name: 'options',
      fields: [
        {
          type: 'text',
          name: 'answer',
          label: 'Answer',
          required: true,
        },
        {
          type: 'number',
          name: 'score',
          label: 'Score',
          required: true,
        },
      ],
    },
  ],
}
