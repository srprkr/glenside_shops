// Checks the deployed site, after launch (or after any deploy):
//
//   npm run check:live                                     the `site` in astro.config.mjs
//   npm run check:live -- https://<name>.<account>.workers.dev   any other address
//
// What it checks is what only the deployed site shows: the editor being the
// Tina Cloud build, plus the /admin redirect, noindex on the editor only and
// the year-long cache on built files as Cloudflare actually serves them.
// The checks are exported so tests/unit/check-live.spec.ts can run them
// against made-up responses.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** @typedef {(url: string, init?: RequestInit) => Promise<Response>} Fetch */

/** The live address: the first argument, or `site` in astro.config.mjs. */
export function liveAddress(args = process.argv.slice(2), config = readConfig()) {
  const address = args[0] ?? config.match(/^\s*site:\s*'([^']+)'/m)?.[1];
  if (!address) throw new Error('No address: pass one, or set `site` in astro.config.mjs.');
  return new URL(address).origin;
}

function readConfig() {
  return readFileSync('astro.config.mjs', 'utf8');
}

/** True if the response's X-Robots-Tag asks search engines to skip it. */
const noindex = (/** @type {Response} */ res) =>
  /noindex/i.test(res.headers.get('x-robots-tag') ?? '');

/**
 * Every check, as a list of problems (empty when the site is right).
 * @param {string} origin e.g. "https://example.com"
 * @param {Fetch} fetch
 */
export async function checkLive(origin, fetch) {
  /** @type {string[]} */
  const problems = [];
  const get = (/** @type {string} */ path, /** @type {RequestInit} */ init = {}) =>
    fetch(new URL(path, origin).href, init);

  // 1. /admin opens the editor on the live preview (public/_redirects).
  const admin = await get('/admin', { redirect: 'manual' });
  const location = admin.headers.get('location') ?? '';
  if (admin.status < 300 || admin.status >= 400 || !location.endsWith('/admin/index.html#/~/')) {
    problems.push(
      `/admin should redirect to /admin/index.html#/~/, got ${admin.status} ${location}`.trim(),
    );
  }

  // 2. The editor is built against Tina Cloud. A local build (`npm run build`
  //    instead of `build:cloudflare`, or missing TINA_CLIENT_ID) bakes in
  //    ".../content/null/github/..." where the client ID goes.
  const editor = await get('/admin/index.html');
  if (!editor.ok) {
    problems.push(`/admin/index.html: ${editor.status}, so the editor isn't deployed`);
  } else {
    if (!noindex(editor)) problems.push('/admin/index.html is missing X-Robots-Tag: noindex');
    const script = (await editor.text()).match(/src="(\/admin\/assets\/index-[^"]+\.js)"/)?.[1];
    const bundle = script ? await (await get(script)).text() : '';
    const clientId = bundle.match(/content\.tinajs\.io\/[\d.]+\/content\/([^/"]+)\/github\//)?.[1];
    if (!clientId || clientId === 'null') {
      problems.push(
        "The editor isn't connected to Tina Cloud: check TINA_CLIENT_ID in the Workers Builds settings and that the build command is npm run build:cloudflare",
      );
    }
  }

  // 3. The site itself stays in search results.
  const home = await get('/');
  const html = await home.text();
  if (!home.ok) problems.push(`/: ${home.status}`);
  if (noindex(home) || /<meta name="robots" content="[^"]*noindex/.test(html)) {
    problems.push('The home page is marked noindex, so it would drop out of search results');
  }

  // 4. Built files are cached for a year (public/_headers).
  const asset = html.match(/["'(](\/_astro\/[^"')]+)/)?.[1];
  if (!asset) {
    problems.push('No /_astro/ file linked from the home page to check the cache on');
  } else {
    const cache = (await get(asset, { method: 'HEAD' })).headers.get('cache-control') ?? '';
    if (!cache.includes('max-age=31536000') || !cache.includes('immutable')) {
      problems.push(`${asset} should be cached for a year, got Cache-Control: ${cache || 'none'}`);
    }
  }

  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const origin = liveAddress();
  const problems = await checkLive(origin, fetch);
  if (problems.length > 0) {
    console.error(`${origin} isn't right yet:\n\n${problems.map((p) => `  ${p}`).join('\n')}\n`);
    process.exit(1);
  }
  console.log(`${origin}: editor, redirects, noindex and caching all look right.`);
}
