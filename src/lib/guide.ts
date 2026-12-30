import type { EventsConnectionQuery, ShopsConnectionQuery } from '../../tina/__generated__/types';
import { AREAS, CATEGORIES } from '../content.schema';

// The shops and events as the sections use them, from Tina's results
// (src/lib/tina.ts). Each keeps Tina's own object, so tinaField() can still
// point the editor at its document.

type ShopNode = NonNullable<
  NonNullable<NonNullable<ShopsConnectionQuery['shopsConnection']['edges']>[number]>['node']
>;
type EventNode = NonNullable<
  NonNullable<NonNullable<EventsConnectionQuery['eventsConnection']['edges']>[number]>['node']
>;

export type Shop = ShopNode;
export type GuideEvent = EventNode;
export type Area = (typeof AREAS)[number];

/** The map tabs, in order, and the category buttons. */
export { AREAS, CATEGORIES };

/** A shop's id on the page (its card), from its file name: "marquee-books". */
export const shopId = (shop: Shop) => shop._sys.filename;

const nodes = <T>(edges: ({ node: T | null } | null)[] | null | undefined): T[] =>
  (edges ?? []).flatMap((edge) => (edge?.node ? [edge.node] : []));

/** Every shop, Keswick Village first, then by its number on the map. */
export function shopList(result: ShopsConnectionQuery): Shop[] {
  return nodes(result.shopsConnection.edges).sort(
    (a, b) => AREAS.indexOf(a.area as Area) - AREAS.indexOf(b.area as Area) || a.stop - b.stop,
  );
}

export function eventList(result: EventsConnectionQuery): GuideEvent[] {
  return nodes(result.eventsConnection.edges);
}

/** A Google Maps search for the shop, for "Directions". */
export function directionsUrl(shop: Shop, town: string): string {
  const query = `${shop.name}, ${shop.address}, ${town}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
