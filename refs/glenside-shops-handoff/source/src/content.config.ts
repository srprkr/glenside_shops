import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Same shape as Jenkintown Shops, plus `area` for the Keswick / Easton map tabs and a real photo per shop.
const day = z.union([z.tuple([z.string(), z.string()]), z.literal('closed')]);

const shops = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/shops' }),
  schema: z.object({
    name: z.string(),
    area: z.enum(['keswick', 'easton']), // which map tab the shop sits on
    category: z.enum(['Books', 'Art & paper', 'Craft', 'Coffee & bakery', 'Music']),
    address: z.string(),
    phone: z.string().optional(),
    website: z.string().url().optional(),
    instagram: z.string().optional(),
    blurb: z.string().max(220),
    // Mon..Sun, 24h "HH:MM" pairs in Eastern time
    hours: z.object({ mon: day, tue: day, wed: day, thu: day, fri: day, sat: day, sun: day }),
    photo: z.string(), // path under /public, 4:3, at least 800x600
    photoAlt: z.string().default(''),
    stop: z.number().int(), // number on that area's map, 1 = first
    mapX: z.number(), // position on the area map, 0-100 (% from left)
    mapY: z.number(), // 0-100 (% from top)
    featured: z.boolean().default(false),
  }),
});

const events = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/events' }),
  schema: z.object({
    title: z.string(),
    date: z.string(), // YYYY-MM-DD
    time: z.string().optional(),
    area: z.enum(['keswick', 'easton']),
    blurb: z.string().max(300),
    organizer: z.string().optional(),
    source: z.string().url().optional(),
  }),
});

export const collections = { shops, events };
