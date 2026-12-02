// JSON-LD (schema.org) builders. Output is injected as a <script type="application/ld+json">.
import { formatAddress, mapsLink } from './util.mjs';

/** A LocalBusiness/Farm node for a single farm. */
export function farmNode(f, site, url) {
  const node = {
    '@type': ['LocalBusiness', 'Farm'],
    name: f.name,
    url,
    address: {
      '@type': 'PostalAddress',
      streetAddress: f.address?.street || undefined,
      addressLocality: f.city,
      addressRegion: 'MI',
      postalCode: f.address?.zip || undefined,
      addressCountry: 'US',
    },
    geo: { '@type': 'GeoCoordinates', latitude: f.lat, longitude: f.lng },
    hasMap: mapsLink(f),
  };
  if (f.phone) node.telephone = f.phone;
  if (f.website) node.sameAs = [f.website];
  if (f.description) node.description = f.description;
  return node;
}

/** A full LocalBusiness document for a farm detail page. */
export function farmPageSchema(f, site, url) {
  return { '@context': 'https://schema.org', ...farmNode(f, site, url) };
}

/** ItemList wrapping farm nodes for a list page. */
export function itemListSchema(farms, site, farmUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: farms.map((f, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: farmNode(f, site, farmUrl(f)),
    })),
  };
}

/** Breadcrumb trail. crumbs: [{name, url}]. */
export function breadcrumbSchema(crumbs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  };
}

/** FAQPage from [{q, a}]. */
export function faqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

/** WebSite node for the homepage. */
export function websiteSchema(site, url) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    url,
    description: site.description,
  };
}

/** Render one or more schema objects into a script tag string. */
export function jsonLd(...objects) {
  return objects
    .filter(Boolean)
    .map(
      (o) =>
        `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`
    )
    .join('\n');
}
