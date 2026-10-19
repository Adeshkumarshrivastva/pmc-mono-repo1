import { CollectionConfig } from 'payload'
import { anyone } from '../access/anyone'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: anyone,
  },
  upload: {
    mimeTypes: ['image/*', 'video/*'],
  },
  fields: [
    {
      type: 'text',
      name: 'alt',
      required: false,
    },
  ],
}
