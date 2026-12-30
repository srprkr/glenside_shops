// Fails while any starter placeholder is still in the site. Run before launch:
//
//   npm run check:launch
//
// It's separate from `npm test` on purpose: the tests have to pass on day one,
// while everything is still a placeholder.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const PLACEHOLDERS = [
  'example.com',
  'Business Name',
  'Contact Person',
  '555-0100',
  'Town',
  'ST |',
  'First service',
  'A clear headline',
  'A placeholder for a photo',
  // The demo bar (content/home.json), shown while the shops are samples.
  'sample shops and stock photos',
  // In public/favicon.svg; any replacement drops it.
  'Starter favicon',
  // The Worker's name in wrangler.jsonc.
  'client-site-starter',
];
// The starter's own images, by hash, so a forgotten one gets caught too.
// A client's site may delete one instead of replacing it (about.jpg), which is fine.
const STARTER_IMAGES = {
  'public/og-image.png': '3fcd0f0c2ccde9c74ea779a8c29ab41b4198717ca36bfa0543e987c7d667aa4b',
  'src/assets/images/about.jpg': '240ee15ce1fb75c6e4fd78d8c1a724cce5a096fb48ad5046b73c872960e218fb',
};

const problems = [];
const files = [
  'astro.config.mjs',
  'wrangler.jsonc',
  'public/favicon.svg',
  ...readdirSync('content', { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.json'))
    .map((file) => `content/${file}`),
];
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const text of PLACEHOLDERS) {
      if (line.includes(text)) problems.push(`${file}:${i + 1} still has "${text}"`);
    }
  });
}
for (const [file, hash] of Object.entries(STARTER_IMAGES)) {
  if (!existsSync(file)) continue;
  const actual = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (actual === hash) problems.push(`${file} is still the starter's image`);
}

if (problems.length > 0) {
  console.error(`Not ready to launch:\n\n${problems.map((p) => `  ${p}`).join('\n')}\n`);
  process.exit(1);
}
console.log('No starter placeholders left. Next: the launch checklist in README.md.');
