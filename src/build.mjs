// Michigan Lavender Farms — static site generator.
// Run: node src/build.mjs   (no dependencies, no install)
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { slug, seasonYear, nearestFarms, haversineMiles } from './lib/util.mjs';
import * as R from './lib/render.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DATA = join(ROOT, 'data');
const DIST = join(ROOT, 'dist');

const readJson = (p) => JSON.parse(readFileSync(join(DATA, p), 'utf8'));

// ---- Load data ----
const site = readJson('site.json');
const regions = readJson('regions.json');
const citiesCfg = readJson('cities.json');
const rawFarms = readJson('farms.json');

// ---- Enrich farms ----
const farms = rawFarms.map((f) => ({
  ...f,
  slug: slug(f.name),
  citySlug: slug(f.city),
}));

// ---- Context passed to templates ----
const year = seasonYear();
const domain = String(site.domain || '').replace(/\/$/, '');
const ctx = {
  site,
  regions,
  metros: citiesCfg.metros,
  farms,
  year,
  haversineMiles,
  abs: (path) => `${domain}${path}`,
};

// ---- Group farms into town pages (one page per distinct city) ----
const townsMap = new Map();
for (const f of farms) {
  if (!townsMap.has(f.citySlug)) {
    townsMap.set(f.citySlug, { name: f.city, slug: f.citySlug, county: f.county, region: f.region, list: [] });
  }
  townsMap.get(f.citySlug).list.push(f);
}
const towns = [...townsMap.values()];

// Only towns with 2+ farms get their own page; a single-farm town page would
// just duplicate the farm page (thin content), so those fall back to the
// region page instead. Expose the kept slugs so templates link correctly.
const townPages = towns.filter((t) => t.list.length >= 2);
ctx.townSlugs = new Set(townPages.map((t) => t.slug));

// Guard: region, metro and town slugs all share the /michigan/ namespace and
// must not collide.
const regionSlugs = new Set(Object.values(regions).map((r) => r.slug));
const allTownSlugs = new Set(towns.map((t) => t.slug));
for (const m of ctx.metros) {
  if (allTownSlugs.has(m.slug) || regionSlugs.has(m.slug)) {
    throw new Error(`Metro slug "${m.slug}" collides with a region or town slug. Rename the metro in data/cities.json.`);
  }
}
for (const slug of regionSlugs) {
  if (allTownSlugs.has(slug)) {
    throw new Error(`Region slug "${slug}" collides with a farm town slug. Rename the region in data/regions.json.`);
  }
}

// ---- Output helpers ----
const pages = []; // {path, changefreq, priority}
function emit(urlPath, html, { priority = 0.6, changefreq = 'monthly' } = {}) {
  const rel = urlPath === '/' ? 'index.html' : join(urlPath.replace(/^\/|\/$/g, ''), 'index.html');
  const outFile = join(DIST, rel);
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, html, 'utf8');
  pages.push({ path: urlPath, priority, changefreq });
}

// ---- Clean + assets ----
rmSync(DIST, { recursive: true, force: true });
mkdirSync(join(DIST, 'assets'), { recursive: true });
cpSync(join(__dirname, 'styles.css'), join(DIST, 'assets', 'styles.css'));
writeFileSync(
  join(DIST, 'assets', 'favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#6e5b9e"/><g fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"><path d="M12 21V9"/><path d="M12 9c0-2 1.4-3.5 3.2-3.5M12 9c0-2-1.4-3.5-3.2-3.5M12 13c0-2 1.6-3.6 3.6-3.6M12 13c0-2-1.6-3.6-3.6-3.6"/></g><circle cx="12" cy="4" r="1.4" fill="#fff"/></svg>`,
  'utf8'
);

// ---- Generate pages ----
emit('/', R.home(ctx), { priority: 1.0, changefreq: 'weekly' });
emit('/michigan/', R.statePage(ctx), { priority: 0.9, changefreq: 'weekly' });
emit('/festivals/', R.festivalsPage(ctx), { priority: 0.8, changefreq: 'monthly' });
emit('/guides/when-do-lavender-farms-bloom-in-michigan/', R.guidePage(ctx), { priority: 0.7 });

// Region pages (grouped by bloom timing — the main mid-tier)
for (const [key, r] of Object.entries(regions)) {
  if (!farms.some((f) => f.region === key)) continue;
  emit(`/michigan/${r.slug}/`, R.regionPage(ctx, key, r), { priority: 0.8, changefreq: 'weekly' });
}

// Metro "near {city}" pages
for (const m of ctx.metros) {
  const near = nearestFarms(farms, m.lat, m.lng, { count: m.count, radiusMi: m.radiusMi });
  emit(`/michigan/${m.slug}/`, R.metroPage(ctx, m, near), { priority: 0.7, changefreq: 'weekly' });
}

// Town pages — only towns with 2+ farms
for (const t of townPages) {
  emit(`/michigan/${t.slug}/`, R.townPage(ctx, t), { priority: 0.6 });
}

// Farm detail pages (+ nearby farms, excluding self)
for (const f of farms) {
  const nearby = nearestFarms(
    farms.filter((x) => x.slug !== f.slug),
    f.lat,
    f.lng,
    { count: 3, radiusMi: 60 }
  );
  emit(`/farms/${f.slug}/`, R.farmPage(ctx, f, nearby), { priority: 0.6 });
}

// ---- sitemap.xml ----
const lastmod = new Date().toISOString().slice(0, 10);
const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  pages
    .map(
      (p) =>
        `  <url><loc>${domain}${p.path}</loc><lastmod>${lastmod}</lastmod><changefreq>${p.changefreq}</changefreq><priority>${p.priority.toFixed(1)}</priority></url>`
    )
    .join('\n') +
  `\n</urlset>\n`;
writeFileSync(join(DIST, 'sitemap.xml'), sitemap, 'utf8');

// ---- robots.txt ----
writeFileSync(
  join(DIST, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${domain}/sitemap.xml\n`,
  'utf8'
);

// ---- Summary ----
const regionPageCount = Object.entries(regions).filter(([key]) => farms.some((f) => f.region === key)).length;
console.log(`\n  Built ${pages.length} pages into dist/`);
console.log(`   • 1 home, 1 state, 1 festivals, 1 guide`);
console.log(`   • ${regionPageCount} region pages`);
console.log(`   • ${ctx.metros.length} metro "near" pages`);
console.log(`   • ${townPages.length} town pages (towns with 2+ farms)`);
console.log(`   • ${farms.length} farm pages`);
console.log(`   • sitemap.xml + robots.txt`);
if (!domain || /example\.com/.test(domain)) {
  console.log(`\n  ⚠  ACTION NEEDED: set "domain" in data/site.json to your real site (e.g. https://yourdomain.com), then rebuild.`);
  console.log(`     Until you do, canonical URLs, Open Graph tags and the sitemap point at a placeholder.\n`);
}
