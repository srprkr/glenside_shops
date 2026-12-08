import { z } from 'astro/zod';
import { mediaPath } from './lib/media';

// What each file in /content must look like. The build checks every file
// against these (content.config.ts), and Tina checks a document against them
// before saving it (tina/validate.ts), so the editor can never save something
// that breaks the build. Keep this file free of anything from astro:.

const link = z.object({
  label: z.string(),
  href: z.string(),
});

// A path under src/, as Tina's media manager writes it; see src/lib/images.ts.
const image = z.object({
  // Tina Cloud's editor holds its own media URLs for the same files (lib/media.ts).
  src: z.string().refine((src) => mediaPath(src).startsWith('/assets/images/'), 'choose a photo'),
  alt: z.string(),
});

// A link that may be left out. Clearing the field in Tina leaves a blank behind.
const optionalUrl = z.preprocess((value) => value || undefined, z.url().optional());

const site = z.object({
  name: z.string(),
  // Browser toolbar color on phones. Match --dark in global.css.
  themeColor: z.string(),
  // A schema.org type: https://schema.org/LocalBusiness lists the options,
  // like Dentist, Attorney or CafeOrCoffeeShop.
  businessType: z.string(),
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
  contact: z.object({
    person: z.string(),
    phone: z.string(),
    email: z.email(),
  }),
  // Icon links in the contact card, and profiles in the structured data.
  // "network" picks the icon in SocialLinks.astro; "label" is what screen
  // readers announce. Only list profiles the client actually posts to.
  social: z
    .array(
      z.object({
        network: z.enum(['facebook', 'linkedin', 'instagram', 'youtube']),
        label: z.string(),
        href: z.url(),
      }),
    )
    .default([]),
  // Not shown on the page: search engines get it as another profile of this
  // business. Use https://www.google.com/search?kgmid=<the listing's ID>.
  googleBusinessProfile: optionalUrl,
  // For search engines (structured data). Leave out the street address unless
  // the client wants it public and it matches their Business Profile.
  address: z.object({ locality: z.string(), region: z.string(), country: z.string() }),
  areaServed: z.array(z.string()),
  // A wider area clients can also come from, like "United States". Optional.
  alsoServes: z.string().optional(),
  legalName: z.string(),
  location: z.string(),
});

const home = z.object({
  hero: z.object({ heading: z.string(), lede: z.string(), cta: link }),
  services: z.object({
    heading: z.string(),
    lede: z.string(),
    items: z.array(z.object({ title: z.string(), text: z.string() })).min(1),
  }),
  about: z.object({ heading: z.string(), lede: z.string(), body: z.string(), image }),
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

export const schemas = { site, home };
