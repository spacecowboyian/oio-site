import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { visionTool } from '@sanity/vision';
import { schemaTypes } from './schemas';

export default defineConfig({
  name: 'pitware',
  title: 'Pitware — OIO Racing',

  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? 'mxtdl2ha',
  dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',

  document: {
    newDocumentOptions: (options) => options.filter(({ templateId }) => templateId !== 'pitwareSettings'),
    actions: (actions, { schemaType }) => schemaType === 'pitwareSettings'
      ? actions.filter(({ action }) => action !== 'duplicate')
      : actions,
  },

  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Pitware')
          .items([
            S.listItem()
              .title('Pitware Settings')
              .id('pitwareSettings')
              .child(
                S.document()
                  .schemaType('pitwareSettings')
                  .documentId('pitwareSettings'),
              ),
            S.divider(),
            S.documentTypeListItem('pitwarePost').title('Pitware Posts'),
          ]),
    }),
    visionTool(),
  ],

  schema: {
    types: schemaTypes,
  },
});
