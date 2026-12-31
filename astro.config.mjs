// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import cloudflare from '@astrojs/cloudflare';
import tina from '@tinacms/astro/integration';

// In dev, /admin and /admin/ open Tina's editor on the home page's live
// preview (#/~/); without that hash it opens the plain dashboard.
/** @type {import('vite').Plugin} */
const adminIndex = {
  name: 'admin-index',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url !== '/admin' && req.url !== '/admin/') return next();
      res.writeHead(302, { Location: '/admin/index.html#/~/' }).end();
    });
  },
};

export default defineConfig({
  // The client's live address. Canonical URLs, the sitemap, robots.txt,
  // llms.txt and link previews are all built from this.
  // glensideshops.com is still to be confirmed (README, Launch checklist).
  site: 'https://glensideshops.com',
  // Pages stay static for now. The site runs as a Cloudflare Worker
  // (wrangler.jsonc), which serves the one on-demand route,
  // /tina-island/[name], that Tina's editor calls to re-render a section while
  // someone edits it (src/pages/tina-island/[name].ts).
  output: 'static',
  adapter: cloudflare({
    // Photos are resized with sharp at build time, as before; the Worker
    // serves them as built. (Cloudflare's own image resizing is a paid add-on.)
    imageService: { build: 'compile', runtime: 'passthrough' },
    // Build static pages in Node, not Cloudflare's runtime, so sharp can make
    // favicon.ico and apple-touch-icon.png (src/lib/icons.ts).
    prerenderEnvironment: 'node',
  }),
  // Nothing uses Astro sessions, so the adapter needn't set up storage for them.
  session: false,

  // In the built pages only, put the CSS in each page instead of separate
  // files, so the browser can draw without waiting on extra requests. Source
  // files stay as they are.
  build: { inlineStylesheets: 'always' },

  // /thanks is noindex, so it stays out of the sitemap too. tina(): click a
  // section in the editor to edit it, with live preview. Visitors get the same
  // static HTML.
  integrations: [sitemap({ filter: (page) => new URL(page).pathname !== '/thanks/' }), tina()],

  vite: { plugins: [adminIndex] },

  // Self-hosted at build time. cssVariable names match the design tokens.
  // DM Serif Display comes in one weight (400); headings use it as it is.
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'DM Serif Display',
      cssVariable: '--heading',
      weights: [400],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['Georgia', 'serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Figtree',
      cssVariable: '--body',
      weights: [400, 600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['Arial', 'sans-serif'],
    },
  ],
});
