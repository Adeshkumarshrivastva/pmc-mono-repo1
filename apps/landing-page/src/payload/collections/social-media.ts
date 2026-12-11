import type { CollectionConfig, TextFieldSingleValidation, UploadFieldSingleValidation } from 'payload'
import { date, text, upload } from 'payload/shared'
import { adminOrSocialMediaAccess } from '../access/roles'

export const SOCIAL_MEDIA_POST_TYPES = [
  { label: 'Reels', value: 'reels' },
  { label: 'Video', value: 'video' },
  { label: 'Story', value: 'story' },
  { label: 'Post', value: 'post' },
  { label: 'Tour', value: 'tour' },
  { label: 'Podcast', value: 'podcast' },
  { label: 'Weekly Digest', value: 'weekly-digest' },
  { label: 'Interviews', value: 'interviews' },
  { label: 'Newsletter', value: 'newsletter' },
] as const

// A Newsletter can be saved with nothing but its type picked; every other post type
// still needs a title, media and date. The default validators run either way.
const isNewsletter = (siblingData: unknown) => (siblingData as { type?: string } | undefined)?.type === 'newsletter'
const validateTitle: TextFieldSingleValidation = (value, args) =>
  text(value, { ...args, required: !isNewsletter(args.siblingData) })
const validateMedia: UploadFieldSingleValidation = (value, args) =>
  upload(value, { ...args, required: !isNewsletter(args.siblingData) })

export const SocialMedia: CollectionConfig = {
  slug: 'social-media',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'type', 'publishedAt'],
    group: 'Awareness',
  },
  access: {
    read: () => true,
    create: adminOrSocialMediaAccess,
    update: adminOrSocialMediaAccess,
    delete: adminOrSocialMediaAccess,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      validate: validateTitle,
      admin: {
        description: 'Required for every type except Newsletter.',
      },
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      options: [...SOCIAL_MEDIA_POST_TYPES],
      admin: {
        description: 'Which Social Media tab this shows up under on the website.',
      },
    },
    {
      name: 'media',
      type: 'upload',
      relationTo: 'media',
      validate: validateMedia,
      admin: {
        description:
          'Upload the image or video for this Reel/Video/Story/Post/Tour (required). For a Newsletter it is optional: upload the newsletter PDF, or a cover image if you write the newsletter in the content box below.',
      },
    },
    {
      name: 'caption',
      type: 'textarea',
      admin: {
        description: 'Short line shown under the title on the card.',
      },
    },
    {
      name: 'description',
      type: 'textarea',
      admin: {
        description: 'Full description shown when someone opens the post. Line breaks are kept.',
        rows: 6,
      },
    },
    {
      name: 'content',
      type: 'richText',
      label: 'Newsletter Content',
      admin: {
        condition: (data) => data?.type === 'newsletter',
        description:
          'Optional: write the newsletter here (headings, images, links). Shown in full on the newsletter page, below the uploaded PDF/image.',
      },
    },
    {
      name: 'link',
      type: 'text',
      label: 'Original Post Link',
      admin: {
        description: 'Optional: link to the original Instagram/YouTube/Facebook post.',
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      validate: (value, args) => date(value, { ...args, required: !isNewsletter(args.siblingData) }),
      defaultValue: () => new Date().toISOString(),
      admin: {
        description: 'Required for every type except Newsletter.',
      },
    },
  ],
  timestamps: true,
}
