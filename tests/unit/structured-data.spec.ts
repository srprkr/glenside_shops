import { test, expect } from '@playwright/test';
import { guideSchema, shopType, toJsonLd } from '../../src/lib/structured-data';

// Schema.org data for the home page (src/lib/structured-data.ts).

const site = {
  name: 'Test Guide',
  seo: { description: 'A guide to the shops.' },
  address: { locality: 'Testville', region: 'PA', postalCode: '19000', country: 'US' },
};
const closed = { mon: '', tue: '', wed: '', thu: '', fri: '', sat: '', sun: '' };
const shops = [
  {
    slug: 'the-book-nook',
    name: 'The Book Nook',
    category: 'Books',
    address: '1 Main St',
    blurb: 'Books.',
    hours: { ...closed, sat: '10:00-18:00' },
    phone: '215-555-0199',
    website: 'https://example.com/books',
  },
  {
    slug: 'clay-place',
    name: 'Clay Place',
    category: 'Craft',
    address: '2 Main St',
    blurb: 'Pots.',
    hours: closed,
  },
];
const url = new URL('https://example.com');
const [website, list] = guideSchema(site, shops, url)['@graph'];

test('describes the guide as a website', () => {
  expect(website).toMatchObject({
    '@type': 'WebSite',
    name: 'Test Guide',
    url: 'https://example.com/',
    image: 'https://example.com/og-image.png',
  });
});

test('lists every shop in order, each linking to its card', () => {
  expect(list['@type']).toBe('ItemList');
  expect(list.name).toBe('Independent shops in Testville, PA');
  const items = list.itemListElement!;
  expect(items.map((i) => [i.position, i.item.name, i.item.url])).toEqual([
    [1, 'The Book Nook', 'https://example.com/#the-book-nook'],
    [2, 'Clay Place', 'https://example.com/#clay-place'],
  ]);
});

test('gives each shop its address in town, and its open days only', () => {
  const [book, clay] = list.itemListElement!.map((i) => i.item);
  expect(book.address).toEqual({
    '@type': 'PostalAddress',
    streetAddress: '1 Main St',
    addressLocality: 'Testville',
    addressRegion: 'PA',
    postalCode: '19000',
    addressCountry: 'US',
  });
  expect(book.openingHoursSpecification).toEqual([
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: 'Saturday',
      opens: '10:00',
      closes: '18:00',
    },
  ]);
  expect(clay.openingHoursSpecification).toEqual([]);
});

test('adds a phone and website only when the shop has them', () => {
  const [book, clay] = list.itemListElement!.map((i) => i.item);
  expect(book.telephone).toBe('+1-215-555-0199');
  expect(book.sameAs).toEqual(['https://example.com/books']);
  expect(clay).not.toHaveProperty('telephone');
  expect(clay).not.toHaveProperty('sameAs');
});

test('picks the closest schema.org type for a category', () => {
  expect(shopType('Books')).toBe('BookStore');
  expect(shopType('Coffee & bakery')).toBe('CafeOrCoffeeShop');
  expect(shopType('Craft')).toBe('Store');
});

test('a "<" in the content can’t close the script tag early', () => {
  expect(toJsonLd({ name: '</script>' })).toBe('{"name":"\\u003c/script>"}');
});
