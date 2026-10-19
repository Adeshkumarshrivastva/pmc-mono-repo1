import { CollectionConfig } from 'payload'

export const QuestionCategory: CollectionConfig = {
  slug: 'questionCategory',
  fields: [
    {
      type: 'text',
      name: 'questionCategory',
      label: 'Question Category',
      required: true,
    },
    {
      type: 'upload',
      name: 'image',
      relationTo: 'media',
      label: 'Image',
      required: true,
    },
    {
      type: 'text',
      name: 'slug',
      label: 'Slug',
      required: true,
    },
  ],
}
