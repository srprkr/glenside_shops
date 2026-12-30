import type { Collection, TinaField } from 'tinacms';
import { AREAS, CATEGORIES, DAYS, schemas } from '../src/content.schema';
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
/** A photo whose words are elsewhere (a tile with its own title): no alt text. */
const photo = (name: string, label: string): TinaField =>
  ({ type: 'image', name, label, required: true }) as TinaField;
const number = (name: string, label: string, description: string): TinaField =>
  ({ type: 'number', name, label, required: true, description }) as TinaField;
const choice = (name: string, label: string, options: readonly string[], labels?: string[]) =>
  text(name, label, {
    options: options.map((value, i) => ({ value, label: labels?.[i] ?? value })),
  });
const AREA_LABELS = ['Keswick Village', 'Easton Road'];
const DAY_LABELS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** What a map tab says about its area. */
const areaCopy = (name: string, label: string): TinaField =>
  group(name, label, [
    text('label', 'Tab name'),
    text('hint', 'Small text on the tab'),
    longText('foot', 'Under the list'),
    text('mapLabel', 'Map, for screen readers', {
      description: 'For people who can’t see the map. Say which streets and landmarks it shows.',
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

const site = single('site', 'Site details', 'site', [
  text('name', 'Site name'),
  text('themeColor', 'Phone toolbar color', {
    ui: { component: 'color' },
    ...setup('Matches the dark sections of the site.'),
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
  group('contact', 'Contact card (beside the Add your shop form)', [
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
        text('label', 'For screen readers', { description: 'e.g. Glenside Shops on Instagram' }),
        text('href', 'Profile address'),
      ],
      (profile) => profile?.network,
    ),
    description: 'Only list profiles you actually post to.',
  } as TinaField,
  group('address', 'Town, for search engines', [
    text('locality', 'Town'),
    text('region', 'State', { description: 'Two letters, e.g. PA' }),
    text('postalCode', 'ZIP code'),
    text('country', 'Country', { description: 'Two letters, e.g. US' }),
  ]),
  group('footer', 'Footer', [
    longText('note', 'Text'),
    text('creditText', 'Before the credit link'),
    link('credit', 'Credit link'),
  ]),
]);

const home = single('home', 'Home page', 'home', [
  text('demo', 'Demo bar', {
    required: false,
    description: 'A thin bar above the menu. Leave blank to hide it.',
  }),
  group('hero', 'Top of the page', [
    text('kicker', 'Small line above the heading'),
    text('heading', 'Heading'),
    longText('lede', 'Intro'),
    link('cta', 'Button'),
    link('secondary', 'Second button'),
    image('photo', 'Photo (tall, 4:5)'),
    group('caption', 'Photo caption', [text('title', 'Name'), text('text', 'Text')]),
    group('openNow', 'Open right now box', [
      text('heading', 'Heading'),
      text('checking', 'While checking'),
      text('none', 'When nothing is open'),
    ]),
  ]),
  group('moods', 'Pick your kind of Saturday', [
    text('heading', 'Heading'),
    longText('lede', 'Intro'),
    list(
      'items',
      'Tiles',
      [
        text('title', 'Title'),
        text('text', 'Text'),
        choice('category', 'Shows the shops in', CATEGORIES),
        photo('photo', 'Photo (tall, 3:4)'),
      ],
      (item) => item?.title,
    ),
  ]),
  group('walk', 'Walking map', [
    text('heading', 'Heading'),
    longText('lede', 'Intro'),
    text('mapNote', 'Under the map'),
    group('areas', 'Areas', [
      areaCopy('keswick', 'Keswick Village tab'),
      areaCopy('easton', 'Easton Road tab'),
    ]),
  ]),
  group('shops', 'Every shop', [
    text('heading', 'Heading'),
    longText('lede', 'Intro'),
    text('allLabel', 'Button that shows every shop'),
  ]),
  group('events', 'Events', [
    text('heading', 'Heading'),
    longText('lede', 'Intro'),
    text('none', 'When nothing is coming up'),
  ]),
  group('listing', 'Own a shop box', [
    text('heading', 'Heading'),
    longText('text', 'Text'),
    link('cta', 'Button'),
  ]),
  group('contact', 'Add your shop form', [
    text('heading', 'Heading'),
    longText('lede', 'Intro'),
    group('form', 'Form', [
      text('nameLabel', 'Name label'),
      text('businessLabel', 'Shop name label'),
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

/** A folder of JSON files, one document each, that the editor can add to. */
const folder = (name: string, label: string, fields: TinaField[]): Collection => ({
  name,
  label,
  path: `content/${name}`,
  format: 'json',
  ui: {
    // The file name, from the first field: "Marquee Books" -> marquee-books.json.
    filename: {
      slugify: (values: Record<string, unknown>) =>
        String(values[fields[0].name] ?? '')
          .toLowerCase()
          .replace(/&/g, 'and')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, ''),
    },
  },
  fields,
});

const shops = folder('shops', 'Shops', [
  text('name', 'Shop name', { isTitle: true }),
  choice('area', 'Area (which map tab)', AREAS, AREA_LABELS),
  choice('category', 'Category', CATEGORIES),
  text('address', 'Street address'),
  longText('blurb', 'Short write-up', { description: 'Up to 220 characters.' }),
  group(
    'hours',
    'Hours',
    DAYS.map((day, i) =>
      text(day, DAY_LABELS[i], {
        required: false,
        description: 'Like 10:00-18:00, in 24-hour time. Leave blank if closed.',
      }),
    ),
  ),
  image('photo', 'Photo (wide, 4:3)'),
  text('phone', 'Phone', { required: false }),
  text('website', 'Website', { required: false, description: 'The full address, https://…' }),
  number('stop', 'Number on the map', '1 is the first stop in its area.'),
  number('mapX', 'Pin: across the map', 'Percent from the left edge, 0 to 100.'),
  number('mapY', 'Pin: down the map', 'Percent from the top edge, 0 to 100.'),
]);

const events = folder('events', 'Events', [
  text('title', 'Event', { isTitle: true }),
  text('date', 'Date', { description: 'Like 2026-12-12. Past events drop off the page.' }),
  text('time', 'Time', { required: false, description: 'e.g. 5 to 9pm' }),
  choice('area', 'Area', AREAS, AREA_LABELS),
  longText('blurb', 'Short write-up', { description: 'Up to 300 characters.' }),
]);

export const collections: Collection[] = [
  checked(home, schemas.home),
  checked(site, schemas.site),
  checked(shops, schemas.shop),
  checked(events, schemas.event),
];
