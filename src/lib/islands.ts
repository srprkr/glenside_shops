import type { IslandRegistry } from '@tinacms/astro/experimental';
import DemoBar from '../components/DemoBar.astro';
import Header from '../components/Header.astro';
import Hero from '../components/Hero.astro';
import Moods from '../components/Moods.astro';
import WalkMap from '../components/WalkMap.astro';
import ShopList from '../components/ShopList.astro';
import Events from '../components/Events.astro';
import Contact from '../components/Contact.astro';
import Footer from '../components/Footer.astro';
import ShortMessage from '../components/ShortMessage.astro';
import { getEventsDoc, getHomeDoc, getShopsDoc, getSiteDoc } from './tina';
import { eventList, shopList } from './guide';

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

async function shops() {
  return shopList((await getShopsDoc()).data);
}

async function events() {
  return eventList((await getEventsDoc()).data);
}

export const loadIsland = {
  // Every page. The minimal header (just the logo) is for pages other than home.
  header: async (minimal = false) => ({ site: await siteData(), minimal }),
  footer: async () => ({ site: await siteData() }),
  demo: async () => ({ home: await homeData() }),
  hero: async () => ({ hero: (await homeData()).hero }),
  moods: async () => ({ moods: (await homeData()).moods }),
  walk: async () => {
    const [home, list] = await Promise.all([homeData(), shops()]);
    return { walk: home.walk, shops: list };
  },
  shops: async () => {
    const [home, site, list] = await Promise.all([homeData(), siteData(), shops()]);
    return { section: home.shops, areas: home.walk.areas, town: site.address, shops: list };
  },
  events: async () => {
    const [home, list] = await Promise.all([homeData(), events()]);
    return { section: home.events, listing: home.listing, areas: home.walk.areas, events: list };
  },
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
  demo: island(DemoBar, loadIsland.demo),
  hero: island(Hero, loadIsland.hero),
  moods: island(Moods, loadIsland.moods),
  walk: island(WalkMap, loadIsland.walk),
  shops: island(ShopList, loadIsland.shops),
  events: island(Events, loadIsland.events),
  contact: island(Contact, loadIsland.contact),
  thanks: island(ShortMessage, loadIsland.thanks),
  notFound: island(ShortMessage, loadIsland.notFound),
};
