import { defineCollection, z } from 'astro:content';

// One Markdown file in src/content/synthesis/ = one article page.
const synthesis = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    updated: z.coerce.date(),
    status: z.enum(['planned', 'in progress', 'partly finished', 'finished']),
    references: z.array(z.string()).default([]),
    draft: z.boolean().default(false), // draft pages are not built
  }),
});
export const collections = { synthesis };
