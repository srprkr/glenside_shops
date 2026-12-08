import { defineConfig } from 'tinacms';
import { collections } from './collections';

// Local editing: `npm run dev`, then /admin. Tina Cloud (clientId and token)
// comes with deploying; until then the editor works only on this machine.
export default defineConfig({
  // Workers Builds names the branch it's building in WORKERS_CI_BRANCH.
  branch: process.env.TINA_BRANCH ?? process.env.WORKERS_CI_BRANCH ?? 'main',
  clientId: process.env.TINA_CLIENT_ID ?? null,
  token: process.env.TINA_TOKEN ?? null,
  // The editor is written to public/admin (gitignored). `npm run build` and
  // `npm run check` set TINA_PUBLIC_FOLDER=.tina-build so they don't overwrite
  // the editor a running `npm run dev` is serving.
  build: { outputFolder: 'admin', publicFolder: process.env.TINA_PUBLIC_FOLDER ?? 'public' },
  // Uploads go to src/assets/images and are saved as "/assets/images/<file>",
  // which src/lib/images.ts turns into optimized images.
  media: { tina: { publicFolder: 'src', mediaRoot: 'assets/images' } },
  schema: { collections },
});
