import type { APIRoute } from 'astro';
import { getHome, getShops, getSite } from '../lib/site';
import { formatDay, DAYS, DAY_LABELS } from '../lib/hours';

// A plain summary of the guide for AI tools (https://llmstxt.org). Built from
// the same content as the pages, so details can't drift. The format allows
// only an h1, a quote and plain text before the h2s, and only lists of links
// under the h2s.
export const GET: APIRoute = async ({ site: siteUrl }) => {
  const site = await getSite();
  const home = await getHome();
  const shops = await getShops();
  const url = (path: string) => new URL(path, siteUrl).href;
  const town = `${site.address.locality}, ${site.address.region} ${site.address.postalCode}`;
  const { areas } = home.walk;
  const hours = (shop: (typeof shops)[number]['data']) =>
    DAYS.map((day) => `${DAY_LABELS[day]} ${formatDay(shop.hours[day])}`).join(', ');

  const body = [
    `# ${site.name}`,
    '',
    `> ${site.seo.description}`,
    '',
    `${site.footer.note} Shops are in two areas: ${areas.keswick.label} (${areas.keswick.foot}) and ${areas.easton.label} (${areas.easton.foot}) Hours are in Eastern time.`,
    '',
    'Listing a shop is free. Contact:',
    '',
    `- ${site.contact.person}`,
    `- Phone: ${site.contact.phone}`,
    `- Email: ${site.contact.email}`,
    '',
    '## Shops',
    '',
    ...shops.map(
      ({ id, data: shop }) =>
        `- [${shop.name}](${url(`/#${id}`)}): ${shop.category}, ${shop.address}, ${town} (${areas[shop.area].label}). ${shop.blurb} Hours: ${hours(shop)}.`,
    ),
    '',
    '## Pages',
    '',
    `- [Home](${url('/')}): every shop, the walking map and upcoming events`,
    `- [Add your shop](${url('/#contact')}): ask for a free listing`,
    '',
  ].join('\n');

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
