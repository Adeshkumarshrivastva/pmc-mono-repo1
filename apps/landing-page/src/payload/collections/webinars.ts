import type { CollectionConfig } from 'payload'
import { adminOrSocialMediaAccess } from '../access/roles'

export const Webinars: CollectionConfig = {
  slug: 'webinars',
  access: {
    read: () => true,
    create: adminOrSocialMediaAccess,
    update: adminOrSocialMediaAccess,
    delete: adminOrSocialMediaAccess,
  },
  admin: {
    useAsTitle: 'title',
    group: 'Awareness',
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'date', type: 'date', required: true },
    {
      name: 'speaker',
      type: 'group',
      fields: [
        { name: 'name', type: 'text' },
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          admin: {
            description: 'Webinar image — shown on the webinar card and at the top of the webinar page.',
          },
        },
        { name: 'profession', type: 'text' },
      ],
    },
    // Superseded by speaker.image (having both confused editors). Hidden rather than
    // removed so webinars that only ever had a poster keep showing it.
    {
      name: 'poster',
      type: 'upload',
      relationTo: 'media',
      admin: {
        hidden: true,
      },
    },
    { name: 'videoLink', type: 'text' },
    { name: 'description', type: 'richText' },
    {
      name: 'slug',
      type: 'text',
      label: 'Slug',
      required: true,
      unique: true,
      admin: {
        position: 'sidebar',
      },
      hooks: {
        beforeValidate: [
          ({ data, operation, value }) => {
            if (operation === 'create' || operation === 'update') {
              if (!value && data?.title) {
                return data.title
                  .trim()
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, '-')
                  .replace(/(^-|-$)/g, '')
              }
            }
            return value
          },
        ],
      },
    },
  ],
}
