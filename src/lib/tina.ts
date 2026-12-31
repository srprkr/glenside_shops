import { requestWithMetadata } from '@tinacms/astro';
import { createClient } from 'tinacms/dist/client';
import generatedClient from '../../tina/__generated__/client';
import { queries } from '../../tina/__generated__/types';

// Content for the click-to-edit sections, loaded through Tina's generated
// client. requestWithMetadata stamps the data so tinaField() can mark
// elements, and in the editor it swaps in unsaved changes. (Zod in
// src/content.schema.ts still checks the same files at build time, and
// src/lib/site.ts reads them for everything that isn't a section: the <head>,
// structured data, llms.txt.)

// `npm run build` (and so `npm test`) regenerates the client for its own
// port, even while `npm run dev` is running, so dev passes its own address.
const devUrl = process.env.TINA_GRAPHQL_URL;
const client = devUrl ? createClient({ url: devUrl, token: 'null', queries }) : generatedClient;

/**
 * Run a Tina query, retrying a couple of times: during `npm run build` pages
 * query Tina's local server at once, and a connection occasionally fails. A
 * third failure is still thrown.
 */
async function retry<T>(query: () => Promise<T>, attempts = 3): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await query();
    } catch (error) {
      if (attempt >= attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
    }
  }
}

/** content/home.json: the page's own document, which the editor opens first. */
export const getHomeDoc = () =>
  requestWithMetadata(
    retry(() => client.queries.home({ relativePath: 'home.json' })),
    { priority: 'primary' },
  );

/** content/site.json: shared by every page. */
export const getSiteDoc = () =>
  requestWithMetadata(retry(() => client.queries.site({ relativePath: 'site.json' })));

// Every shop and every event: one document each in content/shops/ and
// content/events/. Clicking a card in the editor opens that shop's document.
// 500 is far more than a town has; the query returns at most this many.
const ALL = { first: 500 };

export const getShopsDoc = () =>
  requestWithMetadata(retry(() => client.queries.shopsConnection(ALL)));

export const getEventsDoc = () =>
  requestWithMetadata(retry(() => client.queries.eventsConnection(ALL)));
