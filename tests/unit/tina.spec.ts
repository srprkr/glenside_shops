import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import type { TinaField } from 'tinacms';
import { collections } from '../../tina/collections';

// Every key in every content file needs a Tina field, or the client can't
// edit it (and Tina may drop it on save). Same check as the demos'.

type Fields = TinaField[];

/** Paths in `value` that have no matching field, e.g. "hero.cta.label". */
function unmatched(value: unknown, fields: Fields, path: string): string[] {
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, child]) => {
    const field = fields.find((f) => f.name === key);
    const here = path ? `${path}.${key}` : key;
    if (!field) return [here];
    if (field.type !== 'object') return [];
    const sub = (field as { fields: Fields }).fields;
    if (field.list && Array.isArray(child)) {
      return child.flatMap((item, i) => unmatched(item, sub, `${here}[${i}]`));
    }
    return unmatched(child, sub, here);
  });
}

/** The files a collection covers: one file, or every file in its folder. */
const filesOf = (collection: (typeof collections)[number]) =>
  collection.match?.include
    ? [`${collection.path}/${collection.match.include}.json`]
    : readdirSync(collection.path).map((name) => `${collection.path}/${name}`);

for (const collection of collections) {
  test(`Tina can edit every field in ${collection.name}`, () => {
    const files = filesOf(collection);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const data = JSON.parse(readFileSync(file, 'utf8'));
      expect(unmatched(data, collection.fields as Fields, ''), file).toEqual([]);
    }
  });
}

test('every content file belongs to a Tina collection', () => {
  const covered = collections.flatMap(filesOf);
  const files = readdirSync('content', { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.json'))
    .map((name) => `content/${name}`);
  expect(files.sort()).toEqual(covered.sort());
});

test('the check itself catches a key with no field', () => {
  const fields = [{ type: 'string', name: 'heading', label: 'Heading' }] as Fields;
  expect(unmatched({ heading: 'Hi', lede: 'Missing' }, fields, 'hero')).toEqual(['hero.lede']);
});

test('Tina is pinned exactly, so an upgrade is always on purpose', () => {
  // tina/validate.ts relies on how Tina handles a refused save, which its docs
  // don't promise. After upgrading, save a bad email inside a panel in the
  // editor: it should be refused, and the panels should still open afterwards.
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const name of ['tinacms', '@tinacms/cli', '@tinacms/astro']) {
    expect(deps[name], name).toMatch(/^\d+\.\d+\.\d+$/);
  }
});
