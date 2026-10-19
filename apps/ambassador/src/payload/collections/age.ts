import { CollectionConfig } from 'payload'

export const Age: CollectionConfig = {
  slug: 'age',
  fields: [
    {
      type: 'text',
      name: 'age',
      label: 'Age',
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
