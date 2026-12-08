import type { IslandRegistry } from '@tinacms/astro/experimental';
import Header from '../components/Header.astro';
import Hero from '../components/Hero.astro';
import Services from '../components/Services.astro';
import About from '../components/About.astro';
import Contact from '../components/Contact.astro';
import Footer from '../components/Footer.astro';
import ShortMessage from '../components/ShortMessage.astro';
import { getHomeDoc, getSiteDoc } from './tina';

// The sections Tina's editor can re-render while someone edits them. Each one
// is wrapped in a <TinaIsland> on its page with the same name and wrapper;
// /tina-island/[name] (src/pages/tina-island/[name].ts) serves them. Add a
// new section here, and to tests/visual-editing.spec.ts.

// The components bring their own <section>; the wrapper is display: contents.
export const WRAPPER = { tag: 'div', className: 'tina-island' };

async function homeData() {
  return (await getHomeDoc()).data.home;
}

async function siteData() {
  return (await getSiteDoc()).data.site;
}

export const loadIsland = {
  // Every page. The minimal header (just the logo) is for pages other than home.
  header: async (minimal = false) => ({ site: await siteData(), minimal }),
  footer: async () => ({ site: await siteData() }),
  hero: async () => ({ hero: (await homeData()).hero }),
  services: async () => ({ services: (await homeData()).services }),
  about: async () => ({ about: (await homeData()).about }),
  contact: async () => {
    const [home, site] = await Promise.all([homeData(), siteData()]);
    return { contact: home.contact, site };
  },
  // /thanks (with the phone and email) and the 404 page.
  thanks: async () => {
    const [home, site] = await Promise.all([homeData(), siteData()]);
    return { page: home.contact.thanks, contact: site.contact };
  },
  notFound: async () => ({ page: (await homeData()).notFound }),
};

/** An island whose loader already returns the component's props. */
const island = (
  component: IslandRegistry[string]['component'],
  fetch: IslandRegistry[string]['fetch'],
) => ({
  fetch,
  component,
  wrapper: WRAPPER,
  propsFromData: (data: unknown) => data as Record<string, unknown>,
});

export const islands: IslandRegistry = {
  header: island(Header, (_request, params) => loadIsland.header(params.has('minimal'))),
  footer: island(Footer, loadIsland.footer),
  hero: island(Hero, loadIsland.hero),
  services: island(Services, loadIsland.services),
  about: island(About, loadIsland.about),
  contact: island(Contact, loadIsland.contact),
  thanks: island(ShortMessage, loadIsland.thanks),
  notFound: island(ShortMessage, loadIsland.notFound),
};
