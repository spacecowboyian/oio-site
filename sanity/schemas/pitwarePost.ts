import { defineField, defineType } from 'sanity';

export const pitwareVideo = defineType({
  name: 'pitwareVideo',
  title: 'Video',
  type: 'object',
  fields: [
    defineField({
      name: 'url',
      title: 'YouTube or Vimeo URL',
      type: 'url',
      validation: (Rule) => Rule.required().uri({ scheme: ['https'] }),
    }),
    defineField({
      name: 'caption',
      title: 'Caption',
      type: 'string',
    }),
  ],
});

export const pitwarePost = defineType({
  name: 'pitwarePost',
  title: 'Pitware Post',
  type: 'document',

  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'publishedAt',
      title: 'Publication date',
      type: 'date',
      initialValue: () => new Date().toISOString().slice(0, 10),
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'excerpt',
      title: 'Excerpt',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'primaryLink',
      title: 'Top project link',
      description: 'Optional button near the start of the post. Add a tested public URL only.',
      type: 'object',
      fields: [
        defineField({ name: 'label', title: 'Button text', type: 'string', validation: (Rule) => Rule.required() }),
        defineField({ name: 'url', title: 'URL', type: 'url', validation: (Rule) => Rule.required().uri({ scheme: ['https'] }) }),
      ],
    }),
    defineField({
      name: 'coverImage',
      title: 'Post image',
      description: 'Shown on the Pitware index and at the top of the post.',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt text',
          type: 'string',
          validation: (Rule) => Rule.required(),
        }),
        defineField({ name: 'caption', title: 'Caption or credit', type: 'string' }),
      ],
    }),
    defineField({
      name: 'topics',
      title: 'Topic tags',
      type: 'array',
      of: [{ type: 'string' }],
    }),
    defineField({
      name: 'body',
      title: 'Body',
      type: 'array',
      of: [
        {
          type: 'block',
          styles: [
            { title: 'Normal', value: 'normal' },
            { title: 'Heading 2', value: 'h2' },
            { title: 'Heading 3', value: 'h3' },
            { title: 'Quote', value: 'blockquote' },
          ],
          marks: {
            annotations: [
              {
                name: 'link',
                title: 'Link',
                type: 'object',
                fields: [
                  defineField({
                    name: 'href',
                    title: 'URL',
                    type: 'url',
                    validation: (Rule) => Rule.required().uri({ allowRelative: true }),
                  }),
                ],
              },
            ],
          },
        },
        {
          type: 'image',
          options: { hotspot: true },
          fields: [
            defineField({
              name: 'alt',
              title: 'Alt text',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({ name: 'caption', title: 'Caption', type: 'string' }),
            defineField({
              name: 'thumbnailFit',
              title: 'Story thumbnail',
              type: 'string',
              options: {
                list: [
                  { title: 'Crop to frame', value: 'cover' },
                  { title: 'Show whole image', value: 'contain' },
                ],
                layout: 'radio',
              },
              initialValue: 'cover',
            }),
          ],
        },
        { type: 'pitwareVideo' },
      ],
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({
      name: 'relatedPosts',
      title: 'Earlier Pitware posts',
      description: 'Optional links to earlier posts in the Pitware archive.',
      type: 'array',
      of: [
        {
          type: 'reference',
          to: [{ type: 'pitwarePost' }],
          options: { disableNew: true },
        },
      ],
    }),
  ],

  orderings: [
    {
      title: 'Publication date, newest first',
      name: 'publishedAtDesc',
      by: [
        { field: 'publishedAt', direction: 'desc' },
        { field: '_createdAt', direction: 'desc' },
      ],
    },
  ],

  preview: {
    select: {
      title: 'title',
      subtitle: 'publishedAt',
      media: 'coverImage',
    },
  },
});
