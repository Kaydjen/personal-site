// One folder per project in src/content/projects: index.md (header and README text) and its media.
// A new folder is a new project on the site; nothing else has to change.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({
    base: './src/content/projects',
    pattern: '*/index.md',
    // The name of the folder is the name of the project
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: ({ image }) =>
    z.object({
      order: z.number(),
      // Colour of the frame behind the media: the colour of the media at its edges
      surface: z.string(),
      // A video with its first frame, or a picture; without both the frame shows the name
      video: z.string().optional(),
      poster: image().optional(),
      image: image().optional(),
      links: z.array(z.object({ label: z.string(), url: z.url() })),
    }),
});

export const collections = { projects };
