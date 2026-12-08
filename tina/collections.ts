import type { Collection, TinaField } from 'tinacms';
import { schemas } from '../src/content.schema';
import { checked } from './validate';

// The editor's fields for every file in content/. They mirror the schemas in
// src/content.schema.ts, which check every save (./validate.ts) and every build;
// a test (tests/unit/tina.spec.ts) checks that every key in the content has a field.
// Kept apart from config.ts so the test can load them without Tina itself.
// When a client's content grows, add the field here and in content.schema.ts.
// Fields are required unless marked `required: false`, matching the Zod
// schemas, so the generated types (tina/__generated__/types.ts) aren't nullable.

const text = (name: string, label: string, extra: Partial<TinaField> = {}): TinaField =>
  ({ type: 'string', name, label, required: true, ...extra }) as TinaField;
const longText = (name: string, label: string, extra: Partial<TinaField> = {}): TinaField =>
  text(name, label, { ui: { component: 'textarea' }, ...extra });
const words = (name: string, label: string): TinaField => text(name, label, { list: true });
const group = (name: string, label: string, fields: TinaField[]): TinaField =>
  ({
    type: 'object',
    name,
    label,
    required: true,
    fields,
  }) as TinaField;
const list = (
  name: string,
  label: string,
  fields: TinaField[],
  itemLabel: (item: Record<string, unknown> | undefined) => unknown,
): TinaField => ({
  type: 'object',
  name,
  label,
  list: true,
  required: true,
  ui: { itemProps: (item) => ({ label: String(itemLabel(item) ?? '') }) },
  fields,
});
const link = (name: string, label: string): TinaField =>
  group(name, label, [text('label', 'Text'), text('href', 'Link to')]);
/** A photo and its alt text. Uploads go to src/assets/images (config.ts). */
const image = (name: string, label: string): TinaField =>
  group(name, label, [
    { type: 'image', name: 'src', label: 'Photo', required: true } as TinaField,
    text('alt', 'Describe the photo', {
      description: 'For people who can’t see it. Say what’s in it, in a short sentence.',
    }),
  ]);
/** A short page: the thanks page and the 404. */
const shortPage = (name: string, label: string): TinaField =>
  group(name, label, [
    text('title', 'Browser tab title'),
    text('heading', 'Heading'),
    longText('text', 'Text'),
    text('backLabel', 'Back link'),
  ]);
/** A single file in content/, edited as one document. */
const single = (name: string, label: string, file: string, fields: TinaField[]): Collection => ({
  name,
  label,
  path: 'content',
  format: 'json',
  match: { include: file },
  ui: { global: true, allowedActions: { create: false, delete: false } },
  fields,
});

// Fields the site's setup depends on, which the client shouldn't need to touch.
const setup = (description: string) => ({
  description: `Set by your web designer. ${description}`,
});

const site = single('site', 'Business details', 'site', [
  text('name', 'Business name'),
  text('themeColor', 'Phone toolbar color', {
    ui: { component: 'color' },
    ...setup('Matches the dark sections of the site.'),
  }),
  text('businessType', 'Business type for search engines', {
    ...setup('A type from schema.org, like LocalBusiness or Dentist.'),
  }),
  group('seo', 'Search results', [
    text('title', 'Title', {
      description: 'Up to 60 characters. Nothing that goes stale, like “today”.',
    }),
    longText('description', 'Description', {
      description: 'Up to 120 characters. Nothing that goes stale, like “today”.',
    }),
    text('imageAlt', 'Describe the share image', {
      description: 'For people who can’t see the picture shown when the site is shared.',
    }),
  ]),
  group('nav', 'Menu bar', [
    list('links', 'Links', [text('label', 'Text'), text('href', 'Link to')], (l) => l?.label),
    link('cta', 'Button'),
    group('toggle', 'Phone menu button', [
      text('closed', 'When closed'),
      text('open', 'When open'),
    ]),
  ]),
  group('contact', 'Contact card', [
    text('person', 'Name'),
    text('phone', 'Phone'),
    text('email', 'Email'),
  ]),
  {
    ...list(
      'social',
      'Social profiles',
      [
        text('network', 'Network', {
          options: [
            { value: 'facebook', label: 'Facebook' },
            { value: 'linkedin', label: 'LinkedIn' },
            { value: 'instagram', label: 'Instagram' },
            { value: 'youtube', label: 'YouTube' },
          ],
        }),
        text('label', 'For screen readers', { description: 'e.g. Business Name on Facebook' }),
        text('href', 'Profile address'),
      ],
      (profile) => profile?.network,
    ),
    description: 'Only list profiles you actually post to.',
  } as TinaField,
  text('googleBusinessProfile', 'Google Business Profile link', {
    required: false,
    ...setup('Not shown on the page; tells search engines it’s the same business.'),
  }),
  group('address', 'Location for search engines', [
    text('locality', 'Town'),
    text('region', 'State', { description: 'Two letters, e.g. PA' }),
    text('country', 'Country', { description: 'Two letters, e.g. US' }),
  ]),
  words('areaServed', 'Towns served'),
  text('alsoServes', 'Wider area also served', {
    required: false,
    description: 'Optional, e.g. United States',
  }),
  text('legalName', 'Legal name (in the footer)'),
  text('location', 'Location (in the footer)'),
]);

const home = single('home', 'Home page', 'home', [
  group('hero', 'Top of the page', [
    text('heading', 'Heading'),
    longText('lede', 'Intro'),
    link('cta', 'Button'),
  ]),
  group('services', 'Services', [
    text('heading', 'Heading'),
    longText('lede', 'Intro'),
    list('items', 'Services', [text('title', 'Name'), longText('text', 'Text')], (s) => s?.title),
  ]),
  group('about', 'About', [
    text('heading', 'Heading'),
    longText('lede', 'Intro'),
    longText('body', 'Text'),
    image('image', 'Photo'),
  ]),
  group('contact', 'Contact', [
    text('heading', 'Heading'),
    longText('lede', 'Intro'),
    group('form', 'Form', [
      text('nameLabel', 'Name label'),
      text('businessLabel', 'Business label'),
      text('contactLabel', 'Email or phone label'),
      text('messageLabel', 'Message label'),
      text('submitLabel', 'Button'),
      text('sendingLabel', 'Button while sending'),
      text('success', 'After sending'),
      text('error', 'If sending fails (your phone and email follow)'),
      group('emailSubject', 'Notification email subject', [
        text('fromPrefix', 'Before the sender’s name'),
        text('fallback', 'Without JavaScript'),
      ]),
    ]),
    shortPage('thanks', 'Thanks page (without JavaScript)'),
  ]),
  shortPage('notFound', 'Page not found'),
]);

export const collections: Collection[] = [checked(home, schemas.home), checked(site, schemas.site)];
