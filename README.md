# Client site starter

An empty Astro site with my process built in: content in JSON, a contact form, SEO setup, hosting on Cloudflare Workers, tests in Docker, CI and the Claude working agreement in `CLAUDE.md`. Every name, address and image is a placeholder.

When starting a client, rewrite this first section to describe their site.

## The process

1. What features do they need? Build out a todo list of steps (the site gets built in pieces).
2. Are the new functionalities this feature brings tested?
3. Are there shared components or code inconsistencies/efficiencies that can be addressed this round?
4. Was the new code looked at in GitLens and understood? You can ask the AI to walk you through changes.
5. Did you manually test the new feature? Request a testing plan if you don't recognize where it is and what steps to do to recreate expected behaviors.

Ground rules: Small commits. Make sure tests pass. Readable code. Make it clean.

## What's included

- **Pages:** home, `/thanks` and a 404, plus generated `sitemap`, `robots.txt` and `llms.txt`.
- **Sections:** sticky header with a phone menu, hero, services, about, contact form and footer.
- **Contact form:** sends in place, with a spam trap, and falls back to `/thanks` without JavaScript. Its markup is still Netlify Forms' until it moves to an endpoint that emails through Resend (Future improvements).
- **SEO:** titles, descriptions, canonical URLs, link previews and structured data, all from `content/site.json`.
- **Speed:** self-hosted fonts, CSS inlined in the built pages, and year-long caching for built files.
- **Editing:** TinaCMS over every file in `content/`, with click-to-edit: in the editor, clicking a section opens its field and typing updates the page live. `npm run dev` runs Tina and Astro together, with the editor at `/admin`. Deployed, the editor works against Tina Cloud, and saves commit to `main`. `npm run dev:lan` does the same, and also serves the site to other devices on your network (to try it on a phone): open the Network address it prints. There's no way to run Astro without Tina: the sections load their content through Tina's local server.
- **Photos:** uploaded in Tina's editor into `src/assets/images/`, then resized and compressed at build time. The About section has a placeholder photo showing the pattern.
- **Hosting:** a Cloudflare Worker (`wrangler.jsonc`), deployed by Workers Builds on every push to `main`. `public/_headers` and `public/_redirects` set caching, the editor's `noindex` and the `/admin` redirect.
- **Quality:** Playwright tests on desktop and phone, automated accessibility checks (axe, WCAG 2.2 AA) on every page, screenshot baselines, Prettier, type checks and a GitHub Actions workflow.

## Start a new client

Needs Docker, and Node from `.tool-versions`.

[ ] Copy this folder into a new repo, then `npm install`.

[ ] Run the three checks to confirm a clean start: `npm run format:check`, `npm run check`, `npm test`.

[ ] Branch protection: GitHub Settings → Rules → Rulesets → new branch ruleset on `main`, "Require status checks to pass", add `test`. Add the Tina Cloud GitHub app to the ruleset's bypass list once it's installed (launch checklist), or the client's saves can't commit to `main`.

[ ] Name the Worker: `name` in `wrangler.jsonc`, short and lowercase (it's also the `workers.dev` address).

[ ] Fill in `content/site.json`, including `businessType` from [schema.org](https://schema.org/LocalBusiness), and `site` in `astro.config.mjs`. Tests that name placeholder values need updating in the same change, and `tests/sitemap.spec.ts` has the address too.

[ ] Fonts in `astro.config.mjs` and design tokens at the top of `src/styles/global.css`. The starter palette is a grayscale e-ink theme; swap in the mockup colors there. Sections with `.on-dark` use the `--dark-*` tokens, including `--dark-accent` for their buttons. Keep `themeColor` in `site.json` matching `--dark` (`tests/theme.spec.ts` checks it, and checks buttons stand out from their section).

[ ] Check the client's palette passes `tests/a11y.spec.ts` (axe's WCAG 2.2 AA checks, contrast included). Mockup colors often don't; adjust the tokens rather than the test.

[ ] Logo in `src/components/Logo.astro`, as an outlined SVG. Check it fits beside the Menu button on phones.

[ ] Replace `public/favicon.svg` and `public/og-image.png` (1200x630). `favicon.ico` and `apple-touch-icon.png` are made from the SVG at build time, so they follow it.

[ ] Replace the About placeholder photo (`src/assets/images/about.jpg`) and its alt text, or remove the photo. More photos follow the same pattern: an `image` field in both schemas, the file in `src/assets/images/`, and `contentImage()` with Astro's `<Image>`.

[ ] Copy in `content/home.json`, and record the client's voice ("I" or "we") in `CLAUDE.md`. Any new content field goes in both `src/content.schema.ts` and `tina/collections.ts`, with plain labels the client will understand.

[ ] Tell the client which social profiles to list. Only list ones they actually post to.

[ ] Update the screenshot baselines (`npm run test:update-screenshots`) and look at them.

## Launch checklist

[ ] `npm run check:launch` passes.

[ ] **Tina Cloud:** at app.tina.io, sign in with GitHub and give Tina's GitHub app access to the client's repo. Add that app to the `main` ruleset's bypass list (Start a new client). Import the repo as a project, branch `main`.

[ ] Tina Cloud project settings: Site URLs are the live `https://` address, the `https://<name>.<account>.workers.dev` address (once Cloudflare has made it) and `http://localhost:4321`, comma-separated. Copy the Client ID, and under Tokens create a read-only token limited to `main`. Invite the client as an editor.

[ ] **Cloudflare:** Workers & Pages → Create → Import a repository, and pick the repo. The project name must match `name` in `wrangler.jsonc`. Build command `npm run build:cloudflare`, deploy command `npx wrangler deploy`, production branch `main`. Builds of other branches upload preview versions that never go live; turn them off under Settings → Build if you'd rather not spend build minutes on them.

[ ] Build variables (Settings → Build → Variables and secrets): `TINA_CLIENT_ID`, `TINA_TOKEN`, and `NODE_VERSION` set to the version in `.tool-versions`. The token is read-only, and Tina allows read-only tokens in browser code. Then deploy; without the Tina variables the build fails.

[ ] **DNS:** add the domain to Cloudflare (Add a domain, Free plan) and check that the records it copies in match the old ones, MX and TXT especially, including any behind Namecheap's SHOW MORE button. Then switch the domain's nameservers at the registrar to the two Cloudflare gives you, and wait for Cloudflare to say the domain is active.

[ ] On the Worker, Settings → Domains & Routes → Add a custom domain, for the root address and for `www`. Then Rules → Redirect Rules → "Redirect from WWW to root", so there's one canonical address. Delete any leftover URL Redirect or parking record on `@`. It should answer with Cloudflare's addresses:

    dig +short @1.1.1.1 clientdomain.com A

[ ] Send a test email afterward if the client's email is on this domain.

[ ] HTTPS: `https://` and `https://www.` both end up on the canonical address, with the padlock.

[ ] **Send a real test message through the contact form,** and check it reaches the client.

[ ] `npm run check:live` passes: `/admin` opens the live preview, the editor is the Tina Cloud build, only the editor is noindex, and built files are cached for a year. Before DNS is pointed, pass the Worker's address: `npm run check:live -- https://<name>.<account>.workers.dev`.

[ ] Live editor: `/admin` asks for a Tina Cloud login, then opens the live preview, and clicking a section opens its field. A small saved edit makes a commit on `main` in GitHub and Workers Builds redeploys. From now on, `git pull` before working locally: the client's saves land on `main`.

[ ] `llms.txt` shows accented characters correctly on the live site.

[ ] PageSpeed Insights on the `https://` address, mobile and desktop.

[ ] Link previews: Facebook's Sharing Debugger and LinkedIn's Post Inspector.

[ ] Structured data: Google's [Rich Results Test](https://search.google.com/test/rich-results).

[ ] Search Console: verify the domain, submit `sitemap-index.xml`, and request indexing for each page. "Problem submitting" on a request is usually temporary or the daily limit, so try again the next day.

[ ] Google Business Profile: name, phone and website match the site exactly. Add its link as `googleBusinessProfile` in `site.json`.

[ ] Bing Places, Apple Business Connect and local listings, using the same details. Then ask for reviews.

## Optional, as a client needs it

- **More pages:** add them under `src/pages/` using `Layout.astro`, list them in the nav and `tests/sitemap.spec.ts`, and give each its own title (up to 60 characters) and description (70 to 120), and nothing that goes stale (no 'today' or 'this week'). Don't make town pages that only swap the town name.
- **PDFs:** to keep files out of search, add their folder to `public/_headers` with `X-Robots-Tag: noindex`, and don't block it in `robots.txt`.

## Current Todos

[ ] First piece of this client's site.

## Future improvements

[ X ] Tina on Netlify: `build:netlify` against Tina Cloud, the `/admin` redirect and editor-only `noindex` in `netlify.toml`, the account steps in the launch checklist, and `npm run check:live` for the deployed site. (Since moved to Cloudflare, below. The Netlify version is kept on the `netlify` branch.)

[ X ] Photo uploads: Tina's media manager uploads into `src/assets/images/`, `src/lib/images.ts` turns content paths into optimized images (`src/lib/media.ts` maps Tina Cloud's media URLs back), and an `image` field (photo plus alt text) in both schemas, used by the About photo.

[ X ] Starter favicon: a white outlined triangle on black. `check:launch` catches it by a "Starter favicon" marker in the SVG (no hash to keep in step), and `favicon.ico` and `apple-touch-icon.png` are built from the SVG. The share image (`og-image.png`) is the same triangle on black.

[ X ] Tina save check: `tina/validate.ts` runs the build's own schemas (`src/content.schema.ts`) before every save, so the editor can't save something that would break the site.

[ X ] Tina click-to-edit: every section is a `<TinaIsland>` with `data-tina-field`s, and the phone menu and contact form scripts survive the editor swapping in a fresh copy.

[ X ] Hosting on Cloudflare Workers: `@astrojs/cloudflare` and `wrangler.jsonc`, `public/_headers` and `public/_redirects` for caching, the editor's `noindex` and the `/admin` redirect, `tests/hosting.spec.ts` against the built Worker, `check:live`, and the launch checklist's Cloudflare and DNS steps.

[ ] Contact form through an endpoint that emails with Resend, replacing the Netlify Forms markup.
