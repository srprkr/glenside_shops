import { defineConfig } from 'astro/config';

// TODO: confirm the real domain before launch.
export default defineConfig({
  site: 'https://glensideshops.com',
  build: { inlineStylesheets: 'always' },
});
