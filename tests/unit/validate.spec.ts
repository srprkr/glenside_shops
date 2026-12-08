import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { TinaField } from 'tinacms';
import { collections } from '../../tina/collections';
import { problems } from '../../tina/validate';
import { schemas } from '../../src/content.schema';

// Tina refuses to save what the build would reject (tina/validate.ts).

type Name = keyof typeof schemas;

const fieldsOf = (name: Name) => collections.find((c) => c.name === name)!.fields as TinaField[];
const onDisk = (name: Name) => JSON.parse(readFileSync(`content/${name}.json`, 'utf8'));
const check = (name: Name, values: unknown) => problems(fieldsOf(name), schemas[name], values);

for (const collection of collections) {
  test(`${collection.name}: the content on disk can be saved`, () => {
    expect(check(collection.name as Name, onDisk(collection.name as Name))).toEqual([]);
  });

  test(`${collection.name}: saving runs the check`, () => {
    expect(collection.ui?.beforeSubmit).toBeDefined();
  });
}

const homeWith = (about: object) => {
  const home = onDisk('home');
  return { ...home, about: { ...home.about, ...about } };
};

test('the About section needs a photo, and the message names it', () => {
  const { image: _image, ...about } = onDisk('home').about;
  expect(check('home', { ...onDisk('home'), about })).toEqual(['About › Photo: required']);
});

test('a photo description without a photo is refused', () => {
  expect(check('home', homeWith({ image: { src: null, alt: 'A desk' } }))).toEqual([
    'About › Photo › Photo: required',
  ]);
  expect(check('home', homeWith({ image: { src: '', alt: 'A desk' } }))).toEqual([
    'About › Photo › Photo: choose a photo',
  ]);
});

test('a photo on Tina Cloud’s media server can be saved', () => {
  const image = { src: 'https://assets.tina.io/abc-123/about.jpg', alt: 'A desk' };
  expect(check('home', homeWith({ image }))).toEqual([]);
});

test('a missing list item field names its place in the form', () => {
  const home = onDisk('home');
  const items = [{ title: 'Design' }];
  expect(check('home', { ...home, services: { ...home.services, items } })).toEqual([
    'Services › Services › 1 › Text: required',
  ]);
});

test('the services list can’t be emptied', () => {
  const home = onDisk('home');
  expect(check('home', { ...home, services: { ...home.services, items: [] } })).toEqual([
    'Services › Services: at least 1',
  ]);
});

test('a badly formed email or link is refused', () => {
  const site = onDisk('site');
  const contact = { ...site.contact, email: 'not an email' };
  expect(check('site', { ...site, contact })).toEqual([
    'Contact card › Email: not in the right format',
  ]);
  const social = [{ ...site.social[0], href: 'facebook' }];
  expect(check('site', { ...site, social })).toEqual([
    'Social profiles › 1 › Profile address: not in the right format',
  ]);
});

test('the optional fields can be left blank', () => {
  const site = onDisk('site');
  expect(check('site', { ...site, googleBusinessProfile: '', alsoServes: '' })).toEqual([]);
  expect(check('site', { ...site, googleBusinessProfile: null, alsoServes: null })).toEqual([]);
  expect(check('site', { ...site, googleBusinessProfile: 'not a link' })).toEqual([
    'Google Business Profile link: not in the right format',
  ]);
});

test('a business with no social profiles can be saved', () => {
  const site = onDisk('site');
  expect(check('site', { ...site, social: [] })).toEqual([]);
  expect(check('site', { ...site, social: null })).toEqual([]);
});
