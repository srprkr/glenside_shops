import { z } from 'astro/zod';
import { mediaPath } from './lib/media';
import { DAYS } from './lib/hours';

export { DAYS };

// What each file in /content must look like. The build checks every file
// against these (content.config.ts), and Tina checks a document against them
// before saving it (tina/validate.ts), so the editor can never save something
// that breaks the build. Keep this file free of anything from astro:.

const link = z.object({
  label: z.string(),
  href: z.string(),
});

// A path under src/, as Tina's media manager writes it; see src/lib/images.ts.
// Tina Cloud's editor holds its own media URLs for the same files (lib/media.ts).
const photo = z
  .string()
  .refine((src) => mediaPath(src).startsWith('/assets/images/'), 'choose a photo');

const image = z.object({ src: photo, alt: z.string() });

// A link that may be left out. Clearing the field in Tina leaves a blank behind.
const optionalUrl = z.preprocess((value) => value || undefined, z.url().optional());

const site = z.object({
  name: z.string(),
  // Browser toolbar color on phones. Match --dark in global.css.
  themeColor: z.string(),
  seo: z.object({
    title: z.string(),
    description: z.string(),
    // Describes the share image (public/og-image.png) for screen readers.
    imageAlt: z.string(),
  }),
  nav: z.object({
    links: z.array(link),
    cta: link,
    // Phone menu button label when the menu is closed and open.
    toggle: z.object({ closed: z.string(), open: z.string() }),
  }),
  // Who to reach about a listing: shown beside the "Add my shop" form.
  contact: z.object({
    person: z.string(),
    phone: z.string(),
    email: z.email(),
  }),
  // Icon links beside the form. "network" picks the icon in SocialLinks.astro;
  // "label" is what screen readers announce. Only list profiles the site
  // actually posts to.
  social: z
    .array(
      z.object({
        network: z.enum(['facebook', 'linkedin', 'instagram', 'youtube']),
        label: z.string(),
        href: z.url(),
      }),
    )
    .default([]),
  // The town the guide covers, for search engines (structured data).
  address: z.object({
    locality: z.string(),
    region: z.string(),
    postalCode: z.string(),
    country: z.string(),
  }),
  // "<note>" on the left, "<creditText> <credit>" on the right.
  footer: z.object({ note: z.string(), creditText: z.string(), credit: link }),
});

// The two shopping areas, each a tab on the walking map.
export const AREAS = ['keswick', 'easton'] as const;
export const CATEGORIES = ['Books', 'Art & paper', 'Craft', 'Coffee & bakery', 'Music'] as const;

const area = z.enum(AREAS);

// One day's hours, in 24-hour Eastern time: "10:00-18:00". Blank means closed.
const day = z.preprocess(
  (value) => value ?? '',
  z
    .string()
    .trim()
    .regex(/^(|([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d)$/)
    .refine((hours) => !hours || hours.slice(0, 5) < hours.slice(6), 'closing is before opening'),
);

const shop = z.object({
  name: z.string(),
  area,
  category: z.enum(CATEGORIES),
  address: z.string(),
  blurb: z.string().max(220),
  hours: z.object({ mon: day, tue: day, wed: day, thu: day, fri: day, sat: day, sun: day }),
  // 4:3, at least 800 x 600.
  photo: image,
  phone: z.preprocess((value) => value || undefined, z.string().optional()),
  website: optionalUrl,
  // Its number on that area's map, 1 first, and where its pin sits on the
  // map: percent from the left and from the top.
  stop: z.number().int().min(1),
  mapX: z.number().min(0).max(100),
  mapY: z.number().min(0).max(100),
});

const event = z.object({
  title: z.string(),
  date: z.iso.date(),
  time: z.preprocess((value) => value || undefined, z.string().optional()),
  area,
  blurb: z.string().max(300),
});

const areaCopy = z.object({
  label: z.string(),
  hint: z.string(),
  foot: z.string(),
  // What screen readers hear for the map.
  mapLabel: z.string(),
});

const home = z.object({
  // A thin bar above the header. Blank hides it.
  demo: z.preprocess((value) => value ?? '', z.string()),
  hero: z.object({
    kicker: z.string(),
    heading: z.string(),
    lede: z.string(),
    cta: link,
    secondary: link,
    // 4:5, in an arched frame.
    photo: image,
    caption: z.object({ title: z.string(), text: z.string() }),
    openNow: z.object({ heading: z.string(), checking: z.string(), none: z.string() }),
  }),
  moods: z.object({
    heading: z.string(),
    lede: z.string(),
    items: z
      .array(
        z.object({
          title: z.string(),
          text: z.string(),
          // Picking it shows the shops in this category.
          category: z.enum(CATEGORIES),
          // Decorative: the title and text say what it is.
          photo,
        }),
      )
      .min(1),
  }),
  walk: z.object({
    heading: z.string(),
    lede: z.string(),
    mapNote: z.string(),
    areas: z.object({ keswick: areaCopy, easton: areaCopy }),
  }),
  shops: z.object({ heading: z.string(), lede: z.string(), allLabel: z.string() }),
  events: z.object({ heading: z.string(), lede: z.string(), none: z.string() }),
  listing: z.object({ heading: z.string(), text: z.string(), cta: link }),
  contact: z.object({
    heading: z.string(),
    lede: z.string(),
    form: z.object({
      nameLabel: z.string(),
      businessLabel: z.string(),
      contactLabel: z.string(),
      messageLabel: z.string(),
      submitLabel: z.string(),
      // Shown in place after sending (JavaScript). The error is followed by
      // the phone number and email from site.json.
      sendingLabel: z.string(),
      success: z.string(),
      error: z.string(),
      // Subject of Netlify's notification email. With JavaScript it names the
      // sender ("<fromPrefix> Pat (Pat's Bakery)"); otherwise the fallback is
      // used, where Netlify fills in %{submissionId}.
      emailSubject: z.object({ fromPrefix: z.string(), fallback: z.string() }),
    }),
    // The /thanks page, shown after sending when JavaScript is off.
    thanks: z.object({
      title: z.string(),
      heading: z.string(),
      text: z.string(),
      backLabel: z.string(),
    }),
  }),
  // The 404 page, for addresses that don't exist.
  notFound: z.object({
    title: z.string(),
    heading: z.string(),
    text: z.string(),
    backLabel: z.string(),
  }),
});

export const schemas = { site, home, shop, event };
