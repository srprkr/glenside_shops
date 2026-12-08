import type { APIRoute } from 'astro';

// Built from `site` in astro.config.mjs, so the address can't go stale. /thanks
// stays crawlable on purpose: crawlers have to read its noindex tag.
export const GET: APIRoute = ({ site }) =>
  new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap-index.xml', site).href}\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
