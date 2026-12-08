import { getEntry } from 'astro:content';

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
