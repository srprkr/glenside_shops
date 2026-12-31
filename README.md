# Glenside Shops

A free walking guide to the independent shops in Glenside, PA, pitched as a Saturday out ("Spend Saturday in Glenside"). Two shopping areas, shown as tabs on a walking map: **Keswick Village** (Keswick Ave and N Easton Rd, by the Keswick Theatre) and **Easton Road** (S Easton Rd from Waverly Rd down to Glenside station). It leans into the art and book shops. Sister site to Jenkintown Shops: free basic listings, and Old York Digital clients get a featured listing they can edit.

Built on the client site starter (below) from mockup C ("Mural"). The mockup and its handoff notes are in `refs/glenside-shops-handoff/` (`HANDOFF.md`), for reference only: nothing in `refs/` is built or checked. Mural art by a commissioned artist comes later, into slots the layout already holds (HANDOFF.md section 5).

## The process

1. What features do they need? Build out a todo list of steps (the site gets built in pieces).
2. Are the new functionalities this feature brings tested?
3. Are there shared components or code inconsistencies/efficiencies that can be addressed this round?
4. Was the new code looked at in GitLens and understood? You can ask the AI to walk you through changes.
5. Did you manually test the new feature? Request a testing plan if you don't recognize where it is and what steps to do to recreate expected behaviors.

Ground rules: Small commits. Make sure tests pass. Readable code. Make it clean.

## What's included

- **Pages:** home, `/thanks` and a 404, plus generated `sitemap`, `robots.txt` and `llms.txt`.
- **Sections:** a demo bar while the shops are samples, sticky header with a phone menu, hero with "Open right now", "Pick your kind of Saturday" tiles, the walking map (Keswick Village and Easton Road tabs), every shop's card with category buttons, events and "Own a shop in Glenside?" in the marigold band, the "Add your shop" form and the footer.
- **Shops and events:** one JSON file each in `content/shops/` and `content/events/`, which Tina can add to. Hours are one line a day (`10:00-18:00`, blank when closed), and the visitor's browser works out "Open till 6pm" and "Open right now" (`src/scripts/hours.ts`). Events show only from the day the site is built onward.
- **Mural art slots:** places for the commissioned art around the page (`src/components/ArtSlot.astro`). Save a file named after a slot in `src/assets/art/` and rebuild; add `#slots` to the address to see them all outlined.
- **Add your shop form:** the starter's contact form, asking for a free listing. Sends in place, with a spam trap, and falls back to `/thanks` without JavaScript. Its markup is still Netlify Forms' until it moves to an endpoint that emails through Resend (Future improvements).
- **SEO:** titles, descriptions, canonical URLs, link previews, and structured data for the guide and every shop with its address and hours (`ItemList`), from `content/`. `llms.txt` lists every shop too.
- **Speed:** self-hosted fonts, CSS inlined in the built pages, and year-long caching for built files.
- **Editing:** TinaCMS over every file in `content/`, with click-to-edit: in the editor, clicking a section opens its field and typing updates the page live. `npm run dev` runs Tina and Astro together, with the editor at `/admin`. Deployed, the editor works against Tina Cloud, and saves commit to `main`. `npm run dev:lan` does the same, and also serves the site to other devices on your network (to try it on a phone): open the Network address it prints. There's no way to run Astro without Tina: the sections load their content through Tina's local server.
- **Photos:** uploaded in Tina's editor into `src/assets/images/`, then resized and compressed at build time. The hero, the tiles and every shop card use the pattern.
- **Hosting:** a Cloudflare Worker (`wrangler.jsonc`), deployed by Workers Builds on every push to `main`. `public/_headers` and `public/_redirects` set caching, the editor's `noindex` and the `/admin` redirect.
- **Quality:** Playwright tests on desktop and phone, automated accessibility checks (axe, WCAG 2.2 AA) on every page, screenshot baselines, Prettier, type checks and a GitHub Actions workflow.

## Start a new client

Needs Docker, and Node from `.tool-versions`.

[ X ] Copy this folder into a new repo, then `npm install`.

[ X ] Run the three checks to confirm a clean start: `npm run format:check`, `npm run check`, `npm test`.

[ ] Branch protection: GitHub Settings → Rules → Rulesets → new branch ruleset on `main`, "Require status checks to pass", add `test`. Add the Tina Cloud GitHub app to the ruleset's bypass list once it's installed (launch checklist), or the client's saves can't commit to `main`.

[ X ] Name the Worker: `name` in `wrangler.jsonc`, short and lowercase (it's also the `workers.dev` address).

[ ] Fill in `content/site.json`, including `businessType` from [schema.org](https://schema.org/LocalBusiness), and `site` in `astro.config.mjs`. Tests that name placeholder values need updating in the same change, and `tests/sitemap.spec.ts` has the address too.

[ X ] Fonts in `astro.config.mjs` and design tokens at the top of `src/styles/global.css`. The starter palette is a grayscale e-ink theme; swap in the mockup colors there. Sections with `.on-dark` use the `--dark-*` tokens, including `--dark-accent` for their buttons. Keep `themeColor` in `site.json` matching `--dark` (`tests/theme.spec.ts` checks it, and checks buttons stand out from their section).

[ X ] Check the client's palette passes `tests/a11y.spec.ts` (axe's WCAG 2.2 AA checks, contrast included). Mockup colors often don't; adjust the tokens rather than the test.

[ X ] Logo in `src/components/Logo.astro`, as an outlined SVG. Check it fits beside the Menu button on phones.

[ X ] Replace `public/favicon.svg` and `public/og-image.png` (1200x630). `favicon.ico` and `apple-touch-icon.png` are made from the SVG at build time, so they follow it.

[ X ] Replace the About placeholder photo (`src/assets/images/about.jpg`) and its alt text, or remove the photo. More photos follow the same pattern: an `image` field in both schemas, the file in `src/assets/images/`, and `contentImage()` with Astro's `<Image>`.

[ X ] Copy in `content/home.json`, and record the client's voice ("I" or "we") in `CLAUDE.md`. Any new content field goes in both `src/content.schema.ts` and `tina/collections.ts`, with plain labels the client will understand.

[ ] Tell the client which social profiles to list. Only list ones they actually post to.

[ X ] Update the screenshot baselines (`npm run test:update-screenshots`) and look at them.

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

The mockup, built into the starter a piece at a time (one branch each).

[ X ] Kickoff: name, `glensideshops.com` as the address, Worker name, DM Serif Display and Figtree, the teal and cream palette, the flower logo, favicon and share image.

[ X ] Hero: kicker, heading, intro, "Plan your walk" and "Browse the shops", the arched photo with its caption.

[ X ] Shops: one JSON file per shop in `content/shops/` (a Tina collection), shop cards with photos, hours and Directions, the category buttons, and schema.org `ItemList` in place of the starter's `LocalBusiness` (the site is a guide, not a business). The nav is Walking map, Shops, This month, List your shop.

[ X ] Walking map: Keswick Village and Easton Road tabs (arrow keys, Home and End), pins and the numbered list.

[ X ] "Pick your kind of Saturday": the four photo tiles that show a category's shops.

[ X ] Events: `content/events/`, upcoming ones only, in the marigold band.

[ X ] "Own a shop in Glenside?": the box, and the starter's contact form reworded as "Add your shop".

[ X ] Open now: the hero's open-now list and each shop's status, worked out in the visitor's browser.

[ X ] Mural art slots (`ArtSlot`) and the footer from the mockup, with the "Demo" bar while the shops are samples.

[ X ] Remove the starter's Services and About sections and `about.jpg`.

[ ] The contact card beside the form: who to reach about a listing, their phone and email (`content/site.json`; `check:launch` lists them). And social profiles, if Glenside Shops gets any.

[ ] Remove the demo bar (blank in the editor) once the shops are real.

## Future improvements

[ ] Confirm `glensideshops.com` is available and the one to use (`site` in `astro.config.mjs`, `tests/sitemap.spec.ts`, `tests/home.spec.ts`).

[ ] Real shops from public info, real photos from each shop, and a hero photo of Keswick Village or Easton Rd (HANDOFF.md section 4). Stock photos can't stand in for a real shop at launch.

[ ] While the shops are samples (the demo bar is on), keep them away from search engines: `noindex` on the homepage, and no shops in the structured data or `llms.txt`. Do this before the site is public.

[ ] Redraw both maps from OpenStreetMap and set each shop's pin position.

[ ] A page per shop (`/shops/<slug>`), for search.

[ ] A daily rebuild so past events drop off.

[ ] Featured owners edit their own listing (`/manage`), shared with Jenkintown Shops.

[ ] Swap in the commissioned mural art (HANDOFF.md section 5). Then check `tests/a11y.spec.ts` still passes: a piece that sits over text or a button stops axe checking its contrast, which the test treats as a failure. Keep pieces clear of them, as the brief says.

[ ] The "Add my shop" form: point it at the same request form Jenkintown Shops uses, if that one differs (HANDOFF.md section 4, step 9).

[ ] `sameAs` links in the structured data once shops have social profiles (HANDOFF.md, AI search checklist).

[ X ] Stop tracking `.wrangler/`: it was committed by mistake, and `npm test` rewrites the local database files in it. It stays in `.gitignore`.

[ X ] Tina on Netlify: `build:netlify` against Tina Cloud, the `/admin` redirect and editor-only `noindex` in `netlify.toml`, the account steps in the launch checklist, and `npm run check:live` for the deployed site. (Since moved to Cloudflare, below. The Netlify version is kept on the `netlify` branch.)

[ X ] Photo uploads: Tina's media manager uploads into `src/assets/images/`, `src/lib/images.ts` turns content paths into optimized images (`src/lib/media.ts` maps Tina Cloud's media URLs back), and an `image` field (photo plus alt text) in both schemas, used by the About photo.

[ X ] Starter favicon: a white outlined triangle on black. `check:launch` catches it by a "Starter favicon" marker in the SVG (no hash to keep in step), and `favicon.ico` and `apple-touch-icon.png` are built from the SVG. The share image (`og-image.png`) is the same triangle on black.

[ X ] Tina save check: `tina/validate.ts` runs the build's own schemas (`src/content.schema.ts`) before every save, so the editor can't save something that would break the site.

[ X ] Tina click-to-edit: every section is a `<TinaIsland>` with `data-tina-field`s, and the phone menu and contact form scripts survive the editor swapping in a fresh copy.

[ X ] Hosting on Cloudflare Workers: `@astrojs/cloudflare` and `wrangler.jsonc`, `public/_headers` and `public/_redirects` for caching, the editor's `noindex` and the `/admin` redirect, `tests/hosting.spec.ts` against the built Worker, `check:live`, and the launch checklist's Cloudflare and DNS steps.

[ ] Contact form through an endpoint that emails with Resend, replacing the Netlify Forms markup.
