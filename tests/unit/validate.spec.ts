import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import type { TinaField } from 'tinacms';
import { collections } from '../../tina/collections';
import { problems } from '../../tina/validate';
import { schemas } from '../../src/content.schema';

// Tina refuses to save what the build would reject (tina/validate.ts).

type Name = keyof typeof schemas;

const fieldsOf = (name: Name) => collections.find((c) => c.name === name)!.fields as TinaField[];
const onDisk = (name: Name) => JSON.parse(readFileSync(`content/${name}.json`, 'utf8'));
const check = (name: Name, values: unknown) => problems(fieldsOf(name), schemas[name], values);

for (const collection of collections.filter((c) => c.match?.include)) {
  test(`${collection.name}: the content on disk can be saved`, () => {
    expect(check(collection.name as Name, onDisk(collection.name as Name))).toEqual([]);
  });
}

for (const collection of collections) {
  test(`${collection.name}: saving runs the check`, () => {
    expect(collection.ui?.beforeSubmit).toBeDefined();
  });
}

const onDiskShop = () => JSON.parse(readFileSync('content/shops/marquee-books.json', 'utf8'));
const checkShop = (values: unknown) => problems(fieldsOf('shops' as Name), schemas.shop, values);
const heroWith = (photo: object) => {
  const home = onDisk('home');
  return { ...home, hero: { ...home.hero, photo: { ...home.hero.photo, ...photo } } };
};

test('the hero needs a photo, and the message names it', () => {
  const { photo: _photo, ...hero } = onDisk('home').hero;
  expect(check('home', { ...onDisk('home'), hero })).toEqual([
    'Top of the page › Photo (tall, 4:5): required',
  ]);
});

test('a photo description without a photo is refused', () => {
  expect(check('home', heroWith({ src: null }))).toEqual([
    'Top of the page › Photo (tall, 4:5) › Photo: required',
  ]);
  expect(check('home', heroWith({ src: '' }))).toEqual([
    'Top of the page › Photo (tall, 4:5) › Photo: choose a photo',
  ]);
});

test('a photo on Tina Cloud’s media server can be saved', () => {
  expect(check('home', heroWith({ src: 'https://assets.tina.io/abc-123/hero.jpg' }))).toEqual([]);
});

test('a missing list item field names its place in the form', () => {
  const home = onDisk('home');
  const items = [{ title: 'Books', category: 'Books', photo: '/assets/images/hero.jpg' }];
  expect(check('home', { ...home, moods: { ...home.moods, items } })).toEqual([
    'Pick your kind of Saturday › Tiles › 1 › Text: required',
  ]);
});

test('the tiles can’t be emptied', () => {
  const home = onDisk('home');
  expect(check('home', { ...home, moods: { ...home.moods, items: [] } })).toEqual([
    'Pick your kind of Saturday › Tiles: at least 1',
  ]);
});

test('the demo bar can be left blank to hide it', () => {
  expect(check('home', { ...onDisk('home'), demo: '' })).toEqual([]);
  expect(check('home', { ...onDisk('home'), demo: null })).toEqual([]);
});

test('every shop and event on disk can be saved', () => {
  for (const [folder, schema] of [
    ['shops', schemas.shop],
    ['events', schemas.event],
  ] as const) {
    for (const file of readdirSync(`content/${folder}`)) {
      const values = JSON.parse(readFileSync(`content/${folder}/${file}`, 'utf8'));
      expect(problems(fieldsOf(folder as Name), schema, values), file).toEqual([]);
    }
  }
});

test('hours must look like 10:00-18:00, and blank means closed', () => {
  const shop = onDiskShop();
  const withMonday = (mon: unknown) => checkShop({ ...shop, hours: { ...shop.hours, mon } });
  expect(withMonday('')).toEqual([]);
  expect(withMonday(null)).toEqual([]);
  expect(withMonday('07:30-21:00')).toEqual([]);
  expect(withMonday('10am-6pm')).toEqual(['Hours › Monday: not in the right format']);
  expect(withMonday('18:00-10:00')).toEqual(['Hours › Monday: closing is before opening']);
});

test('a shop needs a known area and category, and a pin on the map', () => {
  const shop = onDiskShop();
  expect(checkShop({ ...shop, area: 'jenkintown' })).toEqual([
    'Area (which map tab): pick one of the options',
  ]);
  expect(checkShop({ ...shop, category: 'Shoes' })).toEqual(['Category: pick one of the options']);
  expect(checkShop({ ...shop, mapX: 140 })).toEqual(['Pin: across the map: 100 at most']);
});

test('a shop’s phone and website can be left blank, but a website must be a link', () => {
  const shop = onDiskShop();
  expect(checkShop({ ...shop, phone: '', website: '' })).toEqual([]);
  expect(checkShop({ ...shop, phone: null, website: null })).toEqual([]);
  expect(checkShop({ ...shop, website: 'marqueebooks' })).toEqual([
    'Website: not in the right format',
  ]);
});

test('an event needs a real date', () => {
  const event = JSON.parse(readFileSync('content/events/first-friday.json', 'utf8'));
  const checkEvent = (values: unknown) =>
    problems(fieldsOf('events' as Name), schemas.event, values);
  expect(checkEvent({ ...event, time: '' })).toEqual([]);
  expect(checkEvent({ ...event, date: 'Dec 4' })).toEqual(['Date: not in the right format']);
  expect(checkEvent({ ...event, date: '2026-02-30' })).toEqual(['Date: not in the right format']);
});

test('a badly formed email or link is refused', () => {
  const site = onDisk('site');
  const contact = { ...site.contact, email: 'not an email' };
  expect(check('site', { ...site, contact })).toEqual([
    'Contact card (beside the Add your shop form) › Email: not in the right format',
  ]);
  const social = [{ network: 'instagram', label: 'On Instagram', href: 'instagram' }];
  expect(check('site', { ...site, social })).toEqual([
    'Social profiles › 1 › Profile address: not in the right format',
  ]);
});

test('a site with no social profiles can be saved', () => {
  const site = onDisk('site');
  expect(check('site', { ...site, social: [] })).toEqual([]);
  expect(check('site', { ...site, social: null })).toEqual([]);
});
