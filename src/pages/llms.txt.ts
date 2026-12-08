import type { APIRoute } from 'astro';
import { getHome, getSite } from '../lib/site';

// A plain summary of the business for AI tools (https://llmstxt.org). Built
// from the same content as the pages, so details can't drift. The format allows
// only an h1, a quote and plain text before the h2s, and only lists of links
// under the h2s. Add a line here for anything the client wants tools to know,
// like prices.
export const GET: APIRoute = async ({ site: siteUrl }) => {
  const site = await getSite();
  const { services } = await getHome();
  const url = (path: string) => new URL(path, siteUrl).href;
  // en-GB: no comma before "and".
  const towns = new Intl.ListFormat('en-GB').format(site.areaServed);
  const wider = site.alsoServes
    ? `, and also works with clients anywhere in the ${site.alsoServes}`
    : '';

  const body = [
    `# ${site.name}`,
    '',
    `> ${site.seo.description}`,
    '',
    `${site.legalName} is based in ${site.location}, serving ${towns}${wider}.`,
    '',
    'Services:',
    '',
    ...services.items.map(({ title, text }) => `- ${title}: ${text}`),
    '',
    'Contact:',
    '',
    `- ${site.contact.person}`,
    `- Phone: ${site.contact.phone}`,
    `- Email: ${site.contact.email}`,
    ...site.social.map(({ label, href }) => `- ${label}: ${href}`),
    '',
    '## Pages',
    '',
    `- [Home](${url('/')}): services, about and contact details`,
    `- [Contact form](${url('/#contact')}): send a message`,
    '',
  ].join('\n');

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
