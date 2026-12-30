import { getCollection, getEntry } from 'astro:content';
import { AREAS } from '../content.schema';

/** Site-wide settings from content/site.json. */
export async function getSite() {
  const site = await getEntry('site', 'site');
  if (!site) throw new Error('Missing content/site.json');
  return site.data;
}

/** Home page copy from content/home.json. */
export async function getHome() {
  const home = await getEntry('home', 'home');
  if (!home) throw new Error('Missing content/home.json');
  return home.data;
}

/** Every shop in content/shops/, Keswick Village first, then by map number. */
export async function getShops() {
  return (await getCollection('shops')).sort(
    (a, b) => AREAS.indexOf(a.data.area) - AREAS.indexOf(b.data.area) || a.data.stop - b.data.stop,
  );
}
