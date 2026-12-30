import { DAYS, DAY_NAMES, openingTimes, type Hours } from './hours';

// Schema.org data for search engines and AI search: the guide itself, and
// every shop in it with its address and hours (HANDOFF.md, AI search checklist).

interface SiteDetails {
  name: string;
  seo: { description: string };
  address: { locality: string; region: string; postalCode: string; country: string };
}

export interface ShopDetails {
  slug: string;
  name: string;
  category: string;
  address: string;
  blurb: string;
  hours: Hours;
  phone?: string | null;
  website?: string | null;
}

/** The closest schema.org type for a category. */
export function shopType(category: string): string {
  if (category === 'Books') return 'BookStore';
  if (category === 'Coffee & bakery') return 'CafeOrCoffeeShop';
  return 'Store';
}

/** The guide (a WebSite) and its shops (an ItemList), in one graph. */
export function guideSchema(site: SiteDetails, shops: ShopDetails[], siteUrl: URL) {
  const { address } = site;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: site.name,
        description: site.seo.description,
        url: siteUrl.href,
        image: new URL('/og-image.png', siteUrl).href,
      },
      {
        '@type': 'ItemList',
        name: `Independent shops in ${address.locality}, ${address.region}`,
        itemListElement: shops.map((shop, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': shopType(shop.category),
            name: shop.name,
            description: shop.blurb,
            // Each card on the page has the shop's id.
            url: new URL(`/#${shop.slug}`, siteUrl).href,
            address: {
              '@type': 'PostalAddress',
              streetAddress: shop.address,
              addressLocality: address.locality,
              addressRegion: address.region,
              postalCode: address.postalCode,
              addressCountry: address.country,
            },
            openingHoursSpecification: DAYS.flatMap((day) => {
              const times = openingTimes(shop.hours[day]);
              if (!times) return [];
              return [
                {
                  '@type': 'OpeningHoursSpecification',
                  dayOfWeek: DAY_NAMES[day],
                  opens: times[0],
                  closes: times[1],
                },
              ];
            }),
            ...(shop.phone ? { telephone: `+1-${shop.phone}` } : {}),
            ...(shop.website ? { sameAs: [shop.website] } : {}),
          },
        })),
      },
    ],
  };
}

/** JSON that's safe inside a script tag: "<" can't close it early. */
export function toJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
