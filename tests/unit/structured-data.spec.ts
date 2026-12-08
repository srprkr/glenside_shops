import { test, expect } from '@playwright/test';
import { businessSchema, toJsonLd } from '../../src/lib/structured-data';

const site = {
  name: 'Test Business',
  businessType: 'Dentist',
  seo: { description: 'A test.' },
  contact: { person: 'Test Person', phone: '555-555-0100', email: 'hi@example.com' },
  social: [{ href: 'https://example.com/profile' }],
  address: { locality: 'Testville', region: 'PA', country: 'US' },
  areaServed: ['Testville', 'Next Town'],
};
const url = new URL('https://example.com');

test.describe('businessSchema', () => {
  const schema = businessSchema(site, url);

  test('uses the business type and absolute URLs', () => {
    expect(schema['@type']).toBe('Dentist');
    expect(schema.url).toBe('https://example.com/');
    expect(schema.image).toBe('https://example.com/og-image.png');
  });

  test('writes the phone number with its country code', () => {
    expect(schema.telephone).toBe('+1-555-555-0100');
  });

  test('names each town with its state, and nothing wider unless asked', () => {
    expect(schema.areaServed).toEqual([
      { '@type': 'Place', name: 'Testville, PA' },
      { '@type': 'Place', name: 'Next Town, PA' },
    ]);
  });

  test('lists only the social profiles unless there is a Business Profile', () => {
    expect(schema.sameAs).toEqual(['https://example.com/profile']);
  });

  test('adds the optional wider area and Business Profile', () => {
    const full = businessSchema(
      { ...site, alsoServes: 'Testland', googleBusinessProfile: 'https://example.com/business' },
      url,
    );
    expect(full.areaServed.at(-1)).toEqual({ '@type': 'Country', name: 'Testland' });
    expect(full.sameAs).toEqual(['https://example.com/profile', 'https://example.com/business']);
  });
});

test.describe('toJsonLd', () => {
  test('escapes "<" so content cannot close the script tag', () => {
    const json = toJsonLd({ name: '</script><b>' });
    expect(json).not.toContain('<');
    expect(JSON.parse(json)).toEqual({ name: '</script><b>' });
  });
});
