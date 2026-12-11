import type { CollectionConfig } from 'payload'
import { sendBlogNotification } from '../../lib/onesignal'
import { adminOrSocialMediaAccess } from '../access/roles'

export const Blog: CollectionConfig = {
  slug: 'blog',
  admin: {
    useAsTitle: 'title',
    group: 'Awareness',
  },
  access: {
    create: adminOrSocialMediaAccess,
    read: () => true,
    update: adminOrSocialMediaAccess,
    delete: adminOrSocialMediaAccess,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Blog Title',
      required: true,
    },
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
    {
      name: 'author',
      type: 'text',
      label: 'Author',
      required: true,
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'services',
      label: 'Category',
      hasMany: true,
      validate: (value, { siblingData }) => {
        const isFestival = (siblingData as { isFestival?: boolean } | undefined)?.isFestival
        if (isFestival) return true
        return Array.isArray(value) && value.length > 0 ? true : 'Category is required unless this is a Festival blog.'
      },
      admin: {
        description: 'Required unless this is a Festival blog.',
      },
    },
    {
      name: 'isFestival',
      type: 'checkbox',
      label: 'Festival',
      defaultValue: false,
      admin: {
        description: 'Tick to list this blog under the "Festival" category on the blogs page.',
      },
    },
    {
      name: 'image',
      type: 'upload',
      label: 'Image',
      relationTo: 'media',
    },
    {
      name: 'content',
      type: 'richText',
      label: 'Blog Content',
      required: true,
    },
    {
      name: 'publishedAt',
      type: 'date',
      label: 'Published At',
      required: true,
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc, operation }) => {
        if (operation === 'create') {
          await sendBlogNotification(doc)
        }
        return doc
      },
    ],
  },
}
