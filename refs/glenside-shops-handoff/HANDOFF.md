# Glenside Shops: build handoff

Dec 8, 2026. From the "Mock up a Glenside Shops site" thread. Sean picked mockup C ("Mural") and asked for the drawn flowers to come out, because a human artist will draw them later.

This folder is a working Astro starter, not just notes. It builds clean (`npm install && npm run build`) and looks like mockup C without the flowers. What's left is real content, the editor, hosting, and the commissioned art.

How to read the tags: **[Decided]** Sean decided it (source given). **[Inferred]** my recommendation, Sean can overrule. **[Verify]** check before relying on it.

---

## 1. What the site is

- A free walking guide to Glenside's independent shops, pitched in tone as a Saturday out ("Spend Saturday in Glenside"). Look and copy carry the day-out feeling. It is not an itinerary planner. **[Decided]** (Sean, Dec 7: "style wise... a weekend staycation destination, minus the overnight part")
- Sister site to Jenkintown Shops. Same model: free basic listings, Old York Digital clients get a featured listing they can edit. **[Decided]** (website-focus.md section 3, Oct 30)
- Two shopping areas, shown as tabs on the walking map: **Keswick Village** (Keswick Ave and N Easton Rd, by the Keswick Theatre) and **Easton Road** (S Easton Rd from Waverly Rd down to Glenside station). **[Decided]** (Sean, Dec 7)
- Leans into the art and book shops. **[Decided]** (Sean, Dec 7)

## 2. What's in the starter

```
src/
  content.config.ts        shops + events schemas (zod)
  content/shops/*.md       12 sample shops, one file each
  content/events/*.md      3 sample events
  pages/index.astro        the whole page
  components/
    WalkMap.astro          Keswick / Easton tabs, pins, numbered list
    MapKeswick.astro       street drawing for the Keswick tab (SVG, 160 x 110)
    MapEaston.astro        street drawing for the Easton tab
    ShopCard.astro         photo card with hours, open-now, directions
    ArtSlot.astro          one mural slot (see section 5)
  lib/hours.ts             same helpers as Jenkintown Shops
  lib/areas.ts             tab labels, hints and footnotes per area
  scripts/site.js          open-now, tabs (arrow keys work), category chips, photo tiles
  styles/global.css        all styles; art slot rules are at the bottom
  assets/art/              empty: commissioned art goes here
public/images/             stock photos (sources in PHOTO-SOURCES.md)
```

Differences from Jenkintown Shops' schema: `area` (`keswick` or `easton`) picks the map tab; `stop`, `mapX`, `mapY` are per area; `photo` and `photoAlt` replace `swatch`; categories are Books, Art & paper, Craft, Coffee & bakery, Music. **[Inferred]** Add categories when real shops need them (food, services), and add a chip for each.

## 3. Design tokens

| Token | Value | Used for |
|---|---|---|
| teal | `#0f4c47` | hero, active tab, Easton pins, listing box |
| cream | `#fff8ec` | page background |
| tomato | `#e4572e` (`#b93a17` for text) | primary buttons, Keswick pins |
| marigold | `#f4b83a` | events band, nav button, kicker text |
| pink | `#f29cb7` | small accents |
| ink | `#1d2b2a` | text, outlines, footer |

Type: DM Serif Display (headings) and Figtree (body), both Google Fonts. Arched photo tops (`border-radius: 999px 999px 16px 16px`) echo arched shop windows and are the site's main shape.

## 4. Steps to launch

1. **Domain.** `astro.config.mjs` has `glensideshops.com` as a placeholder. **[Verify]** that it's available and that Sean wants it.
2. **Hosting.** Same as every client site: Cloudflare Workers on the $5/month plan already in use. **[Decided]** ("Choose hosting for client sites" thread, Nov 21). The `cloudflare-static-launch` skill covers deploy, apex domain and www redirect.
3. **Real shops.** Replace the 12 samples in `src/content/shops/` with real ones from public info (name, address, hours, category). Drop `(sample address)` from addresses. Remove the "Demo" bar in `index.astro` when the samples are gone.
4. **Redraw the two maps.** `MapKeswick.astro` and `MapEaston.astro` are rough, not to scale, with made-up side streets. **[Verify]** Redraw both from OpenStreetMap (trace the real streets into the same 160 x 110 viewBox), then set each shop's `mapX`/`mapY`. Keep the landmarks: Keswick Theatre on the Keswick tab, Glenside station and the tracks on the Easton tab. The "arts festival block" note is real: the Downtown Glenside arts festival runs on S Easton Rd between Waverly Rd and Glenside Ave.
5. **Photos.** Ask each shop for 1 storefront or interior photo (4:3, at least 800 x 600) and save as `public/images/<shop-slug>.jpg`. Replace the hero photo (`public/images/hero.jpg`, 4:5) with one Sean takes in Keswick Village or on Easton Rd. Stock photos are fine for the demo and must not stand in for a real shop at launch.
6. **Editing.** Sean edits listings and events in TinaCMS at `/edit` with the Old York Digital skin, like other sites. **[Decided]** (website-focus.md section 5, Nov 5). Featured owners edit their own page through `/manage`, built the same way as Jenkintown Shops. Reuse `handoff/jenkintown-shops-hosting/PLAN.md` and `BUILD-NOTES.md` as they are, swapping the names. **[Inferred]** Build Jenkintown's first and share the code.
7. **Shop pages.** Add `src/pages/shops/[slug].astro` so each shop has its own URL for search (same to-do as Jenkintown). Point the card titles at them.
8. **Events.** The page shows only upcoming events, decided at build time. Set a daily rebuild (Cloudflare cron or a scheduled deploy hook) so past events drop off. First Friday and Christmas in the Village are real Keswick Village events. **[Verify]** the dates each year; the ones in the starter are samples.
9. **"Add my shop" form.** The button goes nowhere yet. Point it at the same request form Jenkintown uses.
10. **AI search checklist** (website-focus.md section 5). Already in: plain-text name, address, hours and town, and schema.org per shop (`BookStore`, `CafeOrCoffeeShop` or `Store` with opening hours) in an `ItemList`. Still to do: `sameAs` links once shops have social profiles, `robots.txt` that doesn't block AI search crawlers, a sitemap, Search Console and Bing Webmaster Tools.

## 5. Mural art slots (for the commissioned artist)

Sean will commission a human artist for flowery mural pieces on the edges of the site. **[Decided]** (Sean, Dec 7). The layout already holds a place for each piece, so adding art needs no relayout.

**How it works:** save a file named after the slot in `src/assets/art/` (for example `src/assets/art/hero-corner-bl.svg`) and rebuild. `ArtSlot.astro` finds it and shows it. With no file the slot is an empty, invisible box. Add `#slots` to the URL to see every slot outlined and labelled (screenshot: `previews/c-art-slots.png`). `previews/c-desktop-with-placeholder-art.png` shows the rough placeholder flowers from the mockup, for placement only. They are not the art direction.

| Slot | Where | Canvas | Behaviour |
|---|---|---|---|
| `hero-corner-bl` | Bottom-left corner of the arched hero photo, spilling over the frame | 420 x 520 (portrait) | Anchored bottom-left |
| `hero-corner-tr` | Top-right corner of the hero photo | 420 x 520 | Anchored top-right |
| `edge-left`, `edge-right` | Full-height vines on the page's left and right edges (hero and main) | 100 px wide, tile about 100 x 800 | Repeats down; only shown on screens 1344 px and wider |
| `hero-garland` | Along the bottom edge of the teal hero | 84 px tall, tile about 1400 x 84 | Repeats across |
| `band-garland` | Along the top edge of the marigold events band | 84 px tall, tile about 1400 x 84 | Repeats across |
| `map-sprig` | Top-left corner of the walking map | square, about 300 x 300 | Anchored |
| `listing-sprig` | Bottom-right corner of the "Own a shop in Glenside?" box | square, about 300 x 300 | Anchored bottom-right |
| `footer-bed` | A bed of flowers growing up from the dark footer | 210 px tall, tile about 1400 x 240 | Repeats across, anchored to the bottom |

Brief for the artist **[Inferred]**:
- Painted-mural look: flat colour fills with a dark outline, like a mural on a brick wall in town. Flowers, leaves and vines; Glenside-y touches welcome (a book, a paintbrush, the theatre's star).
- Palette: the tokens above, plus leaf greens. Outlines in ink `#1d2b2a`. The pieces must read on both teal and cream.
- Delivery: SVG preferred (transparent background, outlines as strokes or shapes, no embedded raster). PNG at 2x with transparency also works. Tiles must repeat seamlessly where the table says "Repeats".
- Keep pieces out of the middle of each canvas edge facing the content, so text and buttons stay clear. The hero corners can overlap the photo, not the headline.
- Rights: Old York Digital needs a licence to use the art on glensideshops.com and in its own marketing. Put that in the commission agreement.

## 6. Known gaps

- `look-at-art.jpg` and other photos are stock (Pexels licence). Sources are in `PHOTO-SOURCES.md`.
- The "open now" list and statuses are worked out in the visitor's browser, like Jenkintown. That's fine for a directory; nothing here needs the server-rendered /today board.
- No phone numbers or websites in the samples, so the cards show only Directions. Add Call and Website links once real shops have them.
