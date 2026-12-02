# Michigan Lavender Farms — directory site

A fast, SEO-focused directory of lavender farms in Michigan. It auto-generates one page per
**farm**, per **city/town**, and per **metro area** ("lavender farms near Detroit"), plus a
state page, a festivals page and a bloom guide — all plain static HTML with schema.org markup,
a sitemap and clean URLs. No framework, no `npm install`, no database.

This is a **programmatic SEO** play: the niche has strong search demand ("lavender farm in
michigan" and 100+ variants) but no dedicated directory ranking. One good page for every
city-level search is how you win that traffic.

---

## Quick start

You need [Node.js](https://nodejs.org) (v18+). Check with `node --version`.

```powershell
# 1. Build the site into dist/
node src/build.mjs

# 2. Preview it locally (then open http://localhost:8080)
node src/serve.mjs
```

`dist/` is the finished website — that folder is what you deploy.

---

## Before you deploy: set your domain

Open `data/site.json` and change `"domain"` from the placeholder to your real site, e.g.:

```json
"domain": "https://michiganlavenderfarms.com"
```

Then rebuild (`node src/build.mjs`). This makes canonical URLs, Open Graph tags and the sitemap
point at your real domain — important for SEO. You can also set `name`, `shortName` and
`tagline` here.

---

## Deploy (you're on Netlify / Vercel / Cloudflare Pages)

**Option A — drag & drop (simplest).** After `node src/build.mjs`, drag the `dist/` folder onto:
- Netlify: <https://app.netlify.com/drop>
- Cloudflare Pages: *Create project → Direct Upload*
- Vercel: `npx vercel deploy dist --prod` (or use the dashboard)

Then connect your domain in the host's dashboard (Domains / Custom domains).

**Option B — connect your Git repo (auto-rebuilds on every push).**
Config files are already included:
- **Netlify** reads `netlify.toml` → build `node src/build.mjs`, publish `dist`.
- **Vercel** reads `vercel.json` → same.
- **Cloudflare Pages**: set *Build command* = `node src/build.mjs`, *Build output directory* = `dist`.

---

## Keeping it current (do this each spring)

Lavender blooms in summer and festival dates are announced in spring, so refresh before each
season (and whenever a farm changes):

1. Edit `data/farms.json` — update hours, bloom timing, festival dates, add/remove farms.
2. `node src/build.mjs` and redeploy.

Titles show the season year automatically (from September on they roll to next year), so you
never hand-edit "(2027)".

---

## Editing the data

Everything lives in `data/`:

| File | What it controls |
|------|------------------|
| `farms.json` | The farms. One object each — see the fields below. |
| `cities.json` | The metro "near {city}" pages (name, coordinates, how far/how many to list). |
| `regions.json` | The four region groupings and their blurbs. |
| `site.json` | Site name, domain, tagline, locale. |

### Adding a farm

Add an object to `data/farms.json`:

```json
{
  "name": "Example Lavender Farm",
  "city": "Holland",
  "county": "Ottawa County",
  "region": "west",
  "address": { "street": "123 Example Rd", "city": "Holland", "zip": "49423" },
  "lat": 42.7875,
  "lng": -86.1089,
  "phone": "616-555-0100",
  "website": "https://example.com/",
  "bloom_season": "Mid-June through July.",
  "u_pick": { "available": true, "notes": "U-pick in July." },
  "festival": { "name": "Lavender Days", "timing": "Mid-July" },
  "shop_hours": "Seasonal; confirm before visiting.",
  "description": "A short, original description of the farm.",
  "source_urls": ["https://example.com/"]
}
```

- `region` must be one of the keys in `regions.json` (`northern`, `west`, `metro-detroit`, `mid`).
- `lat`/`lng` power the "nearest farms" sorting and map/geo data. Town-level coordinates are fine;
  for exact ones, search the address on Google Maps, right-click the pin → copy the numbers.
- `festival` can be `null` if the farm has none.
- Slugs (page URLs) are generated automatically from the name and city.

A new farm automatically appears on its town page, the state page, the right region, the nearest
metro pages, and gets its own detail page + sitemap entry on the next build.

### Adding a city/metro page

Add an entry to `metros` in `data/cities.json` (coordinates = city center):

```json
{ "name": "Flint", "slug": "flint", "lat": 43.0125, "lng": -83.6875, "radiusMi": 60, "count": 10,
  "blurb": "The closest lavender farms to Flint, nearest first." }
```

---

## How it's built

```
data/            your content (JSON) — edit this
src/
  build.mjs      the generator — reads data/, writes dist/
  serve.mjs      local preview server
  styles.css     the single stylesheet
  lib/
    util.mjs     slugs, distance math, season year, formatting
    schema.mjs   schema.org / JSON-LD builders
    render.mjs   the page templates (HTML)
dist/            GENERATED output — deploy this (safe to delete; rebuild remakes it)
```

Every page includes: a matching `<title>`/meta/H1, canonical + Open Graph tags, JSON-LD
(LocalBusiness/Farm, ItemList, BreadcrumbList, FAQPage), breadcrumbs and internal links. The
build also writes `sitemap.xml` and `robots.txt`.

---

## Notes on the data

Listings are factual directory information (name, address, hours) compiled from public sources,
with original descriptions written for this site. No photos are copied from other sites. Always
verify a farm's current details before relying on them — seasonal hours change often. Provenance
for each farm is in its `source_urls`.

## Where to take it next

- **More states:** copy the Michigan pattern — the engine is state-agnostic; add farm data and
  region/metro configs for another state.
- **Fuller/auto data:** top up listings with a Google Maps pull via DataForSEO (~$6 for all US),
  Apify or Outscraper when you want more farms or other states.
- **Monetize once traffic grows:** claimed/featured farm listings, display ads, or affiliate
  links to farm products.
