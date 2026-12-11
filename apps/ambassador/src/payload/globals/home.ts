import type { GlobalConfig } from 'payload'

export const Home: GlobalConfig = {
  slug: 'home',
  label: 'Home',
  // Public page content (already shown to everyone on the site) — readable
  // without a login so the PMC mobile app can show the same Ambassador page.
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'heroSection',
      label: 'Hero Section',
      type: 'group',
      fields: [
        {
          name: 'heroSectionTitle',
          label: 'Hero Section Title',
          type: 'text',
        },
        {
          name: 'heroSectionDescription',
          label: 'Hero Section Description',
          type: 'textarea',
        },
        {
          name: 'heroSectionImage',
          label: 'Hero Section Image',
          type: 'relationship',
          relationTo: 'media',
        },
        {
          name: 'heroSectionButtonText',
          label: 'Hero Section Button Text',
          type: 'text',
        },
        {
          name: 'heroSectionButtonLink',
          label: 'Hero Section Button Link',
          type: 'text',
        },
      ],
    },
    {
      name: 'keyHighlightsSection',
      label: 'Key Highlights Section',
      type: 'group',
      fields: [
        {
          name: 'sectionTitle',
          label: 'Section Title',
          type: 'text',
        },
        {
          name: 'sectionDescription',
          label: 'Key Highlights Section Description',
          type: 'textarea',
        },
        {
          name: 'sectionCards',
          label: 'Section Cards',
          type: 'array',
          fields: [
            {
              name: 'cardTitle',
              label: 'Card Title',
              type: 'text',
            },
            {
              name: 'cardDescription',
              label: 'Card Description',
              type: 'textarea',
            },
            {
              name: 'cardIcon',
              label: 'Card Icon',
              type: 'relationship',
              relationTo: 'media',
            },
          ],
        },
      ],
    },
    {
      name: 'whoCanApplySection',
      label: 'Who Can Apply Section',
      type: 'group',
      fields: [
        {
          name: 'sectionTitle',
          label: 'Section Title',
          type: 'text',
        },
        {
          name: 'sectionDescription',
          label: 'Section Description',
          type: 'text',
        },
        {
          name: 'topRow',
          label: 'Top Row Cards',
          type: 'array',
          maxRows: 3,
          fields: [
            {
              name: 'icon',
              label: 'Icon',
              type: 'upload',
              relationTo: 'media',
            },
            {
              name: 'heading',
              label: 'Heading',
              type: 'text',
            },
            {
              name: 'subHeading',
              label: 'Sub Heading',
              type: 'text',
            },
          ],
        },
        {
          name: 'bottomRow',
          label: 'Bottom Row Cards',
          type: 'array',
          maxRows: 3,
          fields: [
            {
              name: 'icon',
              label: 'Icon',
              type: 'upload',
              relationTo: 'media',
            },
            {
              name: 'heading',
              label: 'Heading',
              type: 'text',
            },
            {
              name: 'subHeading',
              label: 'Sub Heading',
              type: 'text',
            },
          ],
        },
      ],
    },
    {
      name: 'benefitsSection',
      label: 'Benefits Section',
      type: 'group',
      fields: [
        {
          name: 'sectionTitle',
          label: 'Section Title',
          type: 'text',
        },
        {
          name: 'sectionDescription',
          label: 'Section Description',
          type: 'text',
        },
        {
          name: 'reasons',
          label: 'Reasons',
          type: 'array',
          fields: [
            {
              name: 'title',
              label: 'Title',
              type: 'text',
            },
            {
              name: 'description',
              label: 'Description',
              type: 'text',
            },
            {
              name: 'points',
              label: 'Points',
              type: 'array',
              fields: [
                {
                  name: 'point',
                  label: 'Point',
                  type: 'text',
                },
              ],
            },
            {
              name: 'image',
              label: 'Image',
              type: 'relationship',
              relationTo: 'media',
            },
          ],
        },
      ],
    },
  ],
}
