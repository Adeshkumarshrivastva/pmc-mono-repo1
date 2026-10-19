import { CollectionConfig } from 'payload'

export const Gender: CollectionConfig = {
  slug: 'gender',
  fields: [
    {
      type: 'text',
      name: 'gender',
      label: 'Gender',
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
