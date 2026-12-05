import { defineField, defineType } from 'sanity';

export const pitwareSettings = defineType({
  name: 'pitwareSettings',
  title: 'Pitware Settings',
  type: 'document',
  fields: [
    defineField({
      name: 'featuredPost',
      title: 'Featured post',
      description: 'Choose one published Pitware post to feature above the newest-first archive.',
      type: 'reference',
      to: [{ type: 'pitwarePost' }],
      options: { disableNew: true },
    }),
  ],
});
