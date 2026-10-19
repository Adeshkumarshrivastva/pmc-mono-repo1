import { CollectionConfig } from 'payload'

export const Grade: CollectionConfig = {
  slug: 'grade',
  fields: [
    {
      type: 'text',
      name: 'obtainedGrade',
      label: 'Grade',
      required: true,
    },
    {
      type: 'text',
      name: 'colorCode',
      label: 'Color Code',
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
