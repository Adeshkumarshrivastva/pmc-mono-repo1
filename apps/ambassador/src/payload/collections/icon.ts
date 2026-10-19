import { CollectionConfig } from 'payload'

export const Icon: CollectionConfig = {
  slug: 'age',
  fields: [
    {
      type: 'text',
      name: 'icon',
      label: 'Icon',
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
