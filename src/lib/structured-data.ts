interface BusinessDetails {
  name: string;
  businessType: string;
  seo: { description: string };
  contact: { person: string; phone: string; email: string };
  social: { href: string }[];
  googleBusinessProfile?: string;
  address: { locality: string; region: string; country: string };
  areaServed: string[];
  alsoServes?: string;
}

/** Schema.org description of the business, for search engines. */
export function businessSchema(site: BusinessDetails, siteUrl: URL) {
  const { address, contact } = site;
  return {
    '@context': 'https://schema.org',
    '@type': site.businessType,
    name: site.name,
    description: site.seo.description,
    url: siteUrl.href,
    image: new URL('/og-image.png', siteUrl).href,
    telephone: `+1-${contact.phone}`,
    email: contact.email,
    founder: { '@type': 'Person', name: contact.person },
    address: {
      '@type': 'PostalAddress',
      addressLocality: address.locality,
      addressRegion: address.region,
      addressCountry: address.country,
    },
    areaServed: [
      ...site.areaServed.map((name) => ({
        '@type': 'Place',
        name: `${name}, ${address.region}`,
      })),
      ...(site.alsoServes ? [{ '@type': 'Country', name: site.alsoServes }] : []),
    ],
    sameAs: [
      ...site.social.map(({ href }) => href),
      ...(site.googleBusinessProfile ? [site.googleBusinessProfile] : []),
    ],
  };
}

/** JSON that's safe inside a script tag: "<" can't close it early. */
export function toJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
