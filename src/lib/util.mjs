// Small, dependency-free helpers used across the generator.

/** Make a URL-safe slug from any string. */
export function slug(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Escape text for safe insertion into HTML. */
export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Great-circle distance between two lat/lng points, in miles. */
export function haversineMiles(aLat, aLng, bLat, bLng) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 3958.8; // Earth radius, miles
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const lat1 = toRad(aLat);
  const lat2 = toRad(bLat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * The "season year" to show in titles. Lavender blooms in summer, so from
 * September onward we look ahead to next year's season. Keeps titles fresh
 * without any manual edits.
 */
export function seasonYear(now = new Date()) {
  const y = now.getFullYear();
  return now.getMonth() >= 8 ? y + 1 : y; // month is 0-based; 8 = September
}

/** Return the N farms nearest to a point, within an optional radius (miles). */
export function nearestFarms(farms, lat, lng, { count = 10, radiusMi = Infinity } = {}) {
  return farms
    .map((f) => ({ farm: f, miles: haversineMiles(lat, lng, f.lat, f.lng) }))
    .filter((x) => x.miles <= radiusMi)
    .sort((a, b) => a.miles - b.miles)
    .slice(0, count);
}

/** Human one-line address. */
export function formatAddress(f) {
  const a = f.address || {};
  const parts = [a.street, a.city, a.zip ? `MI ${a.zip}` : 'MI'].filter(Boolean);
  return parts.join(', ');
}

/** Google Maps directions link for a farm. */
export function mapsLink(f) {
  const q = encodeURIComponent(`${f.name}, ${formatAddress(f)}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

/** Round miles to a friendly string. */
export function miles(n) {
  if (n < 10) return `${n.toFixed(1)} mi`;
  return `${Math.round(n)} mi`;
}
