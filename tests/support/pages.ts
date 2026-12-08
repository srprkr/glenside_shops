import { readdirSync } from 'node:fs';

// Every page the site builds, worked out from src/pages/, so a new page is
// covered without listing it anywhere. Only .astro files are pages: endpoints
// (.ts), such as the icons, robots.txt and the editor's tina-island route,
// are left out.

// The pages behind each dynamic route. A new dynamic route fails here until
// it's added.
const dynamic: Record<string, string[]> = {};

export const pages = readdirSync('src/pages', { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.astro'))
  .sort()
  .flatMap((file) => {
    if (file.includes('[')) {
      if (!dynamic[file]) throw new Error(`tests/support/pages.ts: list the pages for ${file}`);
      return dynamic[file];
    }
    // The 404 page, at an address that doesn't exist.
    if (file === '404.astro') return ['/no-such-page/'];
    const route = file.replace(/(^|\/)index\.astro$/, '').replace(/\.astro$/, '/');
    return [`/${route}`];
  });
