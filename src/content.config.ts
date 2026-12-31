import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { schemas } from './content.schema';

// Editable content lives in /content, one JSON file per document, shaped so
// TinaCMS can edit the same files. Their schemas are in content.schema.ts.

const site = defineCollection({
  loader: glob({ pattern: 'site.json', base: './content' }),
  schema: schemas.site,
});

const home = defineCollection({
  loader: glob({ pattern: 'home.json', base: './content' }),
  schema: schemas.home,
});

// One file per shop and per event; the file name is its id.
const shops = defineCollection({
  loader: glob({ pattern: '*.json', base: './content/shops' }),
  schema: schemas.shop,
});

const events = defineCollection({
  loader: glob({ pattern: '*.json', base: './content/events' }),
  schema: schemas.event,
});

export const collections = { site, home, shops, events };
