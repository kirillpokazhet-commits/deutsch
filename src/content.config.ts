import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const lessons = defineCollection({
  loader: glob({ base: './src/content/lessons', pattern: '*.md' }),
  schema: z.object({
    number: z.number().int().positive(),
    title: z.string().min(1),
    subtitle: z.string().min(1),
    goal: z.string().min(1),
    practice: z.object({ prompt: z.string(), model: z.string() }),
  }),
});

export const collections = { lessons };
