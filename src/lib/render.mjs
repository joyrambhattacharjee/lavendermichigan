// Page templates for the Michigan Lavender Almanac.
// Each returns a complete HTML string. Pure functions of data.
import { esc, formatAddress, mapsLink, miles } from './util.mjs';
import {
  jsonLd, farmPageSchema, itemListSchema, breadcrumbSchema, faqSchema, websiteSchema,
} from './schema.mjs';

/* ---------------- Shared marks & icons ---------------- */
const SPRIG = `<svg class="sprig" viewBox="0 0 24 24" fill="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M12 22V8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12 8c0-2 1.5-3.5 3.3-3.5M12 8c0-2-1.5-3.5-3.3-3.5M12 12c0-2 1.7-3.6 3.7-3.6M12 12c0-2-1.7-3.6-3.7-3.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="3.2" r="1.5" fill="currentColor"/></svg>`;
const I_CHECK = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12l4 4 10-10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const I_FEST = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3v18M7 7h10M7 11h10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
const I_SHOP = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 9h16v10H4zM4 9l2-5h12l2 5" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

const NAV = [
  { href: '/michigan/', label: 'Every farm' },
  { href: '/michigan/#regions', label: 'By region' },
  { href: '/festivals/', label: 'Festivals' },
  { href: '/guides/when-do-lavender-farms-bloom-in-michigan/', label: 'When to go' },
];

/* ---------------- Head / footer ---------------- */
function head(ctx, { title, description, path, schema }) {
  const canonical = ctx.abs(path);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(ctx.site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:locale" content="${esc(ctx.site.locale || 'en_US')}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#6e5b9e">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap">
<link rel="stylesheet" href="/assets/styles.css">
${schema ? schema + '\n' : ''}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header"><div class="wrap">
<a class="brand" href="/">${SPRIG}<span class="name">The Michigan Lavender <b>Almanac</b></span></a>
<nav class="site-nav" aria-label="Primary">
${NAV.map((n) => `<a href="${n.href}">${esc(n.label)}</a>`).join('')}
</nav>
</div></header>`;
}

function footer(ctx) {
  const regionLinks = Object.values(ctx.regions)
    .sort((a, b) => a.order - b.order)
    .map((r) => `<li><a href="/michigan/${r.slug}/">${esc(r.name)}</a></li>`)
    .join('');
  const metroLinks = ctx.metros
    .map((m) => `<li><a href="/michigan/${m.slug}/">Near ${esc(m.name)}</a></li>`)
    .join('');
  return `<footer class="site-footer"><div class="wrap">
<div class="cols">
<div>
<h4>The Michigan Lavender Almanac</h4>
<p class="tagline">${esc(ctx.site.tagline)}</p>
</div>
<div><h4>By region</h4><ul>${regionLinks}</ul></div>
<div><h4>Near a city</h4><ul>${metroLinks}</ul></div>
</div>
<div class="legal">
<p>Every listing is compiled from public sources and checked by hand. Hours, bloom timing, u-pick days and festival dates change every season — always confirm directly with the farm before you travel.</p>
<p>&copy; ${new Date().getFullYear()} ${esc(ctx.site.name)}. Not affiliated with the farms listed.</p>
</div>
</div></footer>
</body></html>`;
}

function crumbs(items) {
  const parts = items.map((c, i) =>
    i === items.length - 1
      ? `<span aria-current="page">${esc(c.name)}</span>`
      : `<a href="${c.url}">${esc(c.name)}</a>`
  );
  return `<div class="crumbs"><div class="wrap">${parts.join('<span class="sep">›</span>')}</div></div>`;
}

/* ---------------- Bloom calendar (signature component) ---------------- */
// Self-contained inline SVG + script; reads today's date in the browser.
function bloomCalendar() {
  return `<div class="almanac">
<div class="almanac-head">
<h2>The bloom calendar</h2>
<span class="status" id="bc-status">Reading the season…</span>
</div>
<div class="cal">
<svg viewBox="0 0 900 150" role="img" aria-label="Lavender bloom intensity across the Michigan summer, mid-June through mid-August, peaking in mid-July.">
<line x1="40" y1="112" x2="860" y2="112" stroke="var(--line)" stroke-width="1.5"/>
<g id="bc-ticks"></g>
<path id="bc-fill" d="" fill="var(--lav)" opacity="0.10"></path>
<path id="bc-line" class="draw" d="" fill="none" stroke="var(--lav)" stroke-width="2.5" stroke-linecap="round"></path>
<g id="bc-peak"></g>
<g id="bc-today"></g>
</svg>
<p class="note" id="bc-note"></p>
</div>
</div>
<script>
(function(){
  var X0=40,X1=860,Y0=112,YTOP=30,ns="http://www.w3.org/2000/svg",Y=new Date().getFullYear();
  var START=new Date(Y,5,1),END=new Date(Y,7,15),PEAK=new Date(Y,6,15),SPAN=END-START;
  function xOf(d){return X0+(d-START)/SPAN*(X1-X0);}
  function yOf(v){return Y0-v*(Y0-YTOP);}
  function intensity(d){var t=(d-START)/SPAN;if(t<0||t>1)return 0;var pk=(PEAK-START)/SPAN;var w=t<pk?pk*0.95:(1-pk)*1.15;var z=(t-pk)/w;return Math.max(0,Math.exp(-z*z*2.1));}
  var dL="",dF="M"+X0+" "+Y0;
  for(var i=0;i<=76;i++){var day=new Date(START.getTime()+i*86400000),x=xOf(day),y=yOf(intensity(day));dL+=(i===0?"M":"L")+x.toFixed(1)+" "+y.toFixed(1)+" ";dF+=" L"+x.toFixed(1)+" "+y.toFixed(1);}
  dF+=" L"+X1+" "+Y0+" Z";
  var line=document.getElementById('bc-line');line.setAttribute('d',dL);
  document.getElementById('bc-fill').setAttribute('d',dF);
  try{var len=line.getTotalLength();line.style.setProperty('--len',len);}catch(e){}
  var tg=document.getElementById('bc-ticks');
  [['Jun',new Date(Y,5,1)],['Jul',new Date(Y,6,1)],['Aug',new Date(Y,7,1)]].forEach(function(t){
    var x=xOf(t[1]);var l=document.createElementNS(ns,'line');l.setAttribute('x1',x);l.setAttribute('x2',x);l.setAttribute('y1',Y0);l.setAttribute('y2',Y0+6);l.setAttribute('stroke','var(--ink-soft)');l.setAttribute('stroke-width','1');tg.appendChild(l);
    var tx=document.createElementNS(ns,'text');tx.setAttribute('x',x);tx.setAttribute('y',Y0+22);tx.setAttribute('class','axis-label');tx.textContent=t[0];tg.appendChild(tx);
  });
  (function(){var x=xOf(PEAK),y=yOf(1),g=document.getElementById('bc-peak');
    var c=document.createElementNS(ns,'circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r','4.5');c.setAttribute('fill','var(--honey)');g.appendChild(c);
    var t=document.createElementNS(ns,'text');t.setAttribute('x',x);t.setAttribute('y',y-12);t.setAttribute('class','peak-label');t.textContent='PEAK · MID-JULY';g.appendChild(t);})();
  var now=new Date(),s0=new Date(now.getFullYear(),5,1),s1=new Date(now.getFullYear(),7,15);
  var inSeason=now>=s0&&now<=s1,statusEl=document.getElementById('bc-status'),noteEl=document.getElementById('bc-note'),g=document.getElementById('bc-today'),fmt={month:'long',day:'numeric'};
  if(inSeason){
    var nd=new Date(now.getFullYear(),now.getMonth(),now.getDate()),x=xOf(nd),v=intensity(nd),y=yOf(v);
    var l=document.createElementNS(ns,'line');l.setAttribute('x1',x);l.setAttribute('x2',x);l.setAttribute('y1',Y0);l.setAttribute('y2',y);l.setAttribute('stroke','var(--lav)');l.setAttribute('stroke-width','1.5');l.setAttribute('stroke-dasharray','3 3');g.appendChild(l);
    var c=document.createElementNS(ns,'circle');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r','5');c.setAttribute('fill','var(--surface)');c.setAttribute('stroke','var(--lav)');c.setAttribute('stroke-width','2.5');g.appendChild(c);
    var t=document.createElementNS(ns,'text');t.setAttribute('x',x);t.setAttribute('y',Y0+38);t.setAttribute('class','today-label');t.textContent='TODAY';g.appendChild(t);
    var pct=Math.round(v*100);
    statusEl.innerHTML='<b>In bloom now</b> · about '+pct+'% of peak';
    noteEl.innerHTML='Today is <b>'+now.toLocaleDateString('en-US',fmt)+'</b> and the fields are open. '+(pct>75?'You are right in the thick of it — go this week.':pct>35?'Color is building fast toward the mid-July peak.':'Early days yet; the northern farms will run latest.');
  }else{
    var nextOpen=new Date(now.getFullYear(),5,15);if(now>s1)nextOpen=new Date(now.getFullYear()+1,5,15);
    var days=Math.round((nextOpen-now)/86400000);
    line.setAttribute('stroke','var(--ink-soft)');line.setAttribute('opacity','0.35');
    document.getElementById('bc-fill').setAttribute('opacity','0.04');document.getElementById('bc-peak').setAttribute('opacity','0.4');
    var t=document.createElementNS(ns,'text');t.setAttribute('x',X0);t.setAttribute('y',YTOP-4);t.setAttribute('class','today-label');t.setAttribute('text-anchor','start');t.textContent='DORMANT NOW';g.appendChild(t);
    statusEl.innerHTML='<b>Off season</b> · fields are cut back';
    noteEl.innerHTML='It\\u2019s <b>'+now.toLocaleDateString('en-US',fmt)+'</b> — the lavender is dormant and the farms are closed for walking. The next bloom opens around <b>mid-June</b>, roughly <b>'+days+' days</b> from now, building to peak in mid-July.';
  }
})();
</script>`;
}

/* ---------------- Farm helpers ---------------- */
function marks(f) {
  const out = [];
  if (f.u_pick?.available) out.push(`<span class="m">${I_CHECK}U-pick</span>`);
  if (f.festival) out.push(`<span class="m fest">${I_FEST}${esc(f.festival.name)}</span>`);
  if (!f.u_pick?.available) out.push(`<span class="m">${I_SHOP}Visits &amp; shop</span>`);
  return `<div class="marks">${out.join('')}</div>`;
}

function regionOf(ctx, f) {
  return ctx.regions[f.region];
}

function farmEntry(ctx, f, { num, distanceMi } = {}) {
  const r = regionOf(ctx, f);
  const dist = distanceMi != null ? `<span class="dist">${miles(distanceMi)} away</span>` : '';
  return `<article class="farm${num ? '' : ' nonum'}">
${num ? `<span class="num">${num}</span>` : ''}
<div>
<h3><a href="/farms/${f.slug}/">${esc(f.name)}</a></h3>
<div class="where">${esc(f.city)}<span class="dot">·</span>${esc(f.county)}<span class="dot">·</span>${esc(r ? r.name.replace(' & Southeast Michigan', '').replace('Metro Detroit', 'Metro Detroit') : f.region)}${dist ? `<span class="dot">·</span>` : ''}${dist}</div>
<p>${esc(f.description)}</p>
${marks(f)}
</div>
</article>`;
}

function farmList(ctx, list, { numbered = false, distances = false } = {}) {
  const items = list
    .map((x, i) => {
      const f = distances ? x.farm : x;
      return farmEntry(ctx, f, {
        num: numbered ? String(i + 1).padStart(2, '0') : null,
        distanceMi: distances ? x.miles : null,
      });
    })
    .join('\n');
  return `<div class="farms">${items}</div>`;
}

/* ---------------- Home ---------------- */
export function home(ctx) {
  const { site, farms, regions, metros } = ctx;
  // Curated featured: spread across regions, favor festivals/websites.
  const score = (f) => (f.festival ? 2 : 0) + (f.website ? 1 : 0) + (f.u_pick?.available ? 1 : 0);
  const featured = [...farms].sort((a, b) => score(b) - score(a)).slice(0, 6);
  const regionsSorted = Object.entries(regions).sort((a, b) => a[1].order - b[1].order);
  const latRows = regionsSorted
    .map(([key, r]) => {
      const places = farms.filter((f) => f.region === key).map((f) => f.city);
      const uniquePlaces = [...new Set(places)].slice(0, 5).join(', ');
      return `<li>
<span class="reg"><a href="/michigan/${r.slug}/">${esc(r.name)}</a></span>
<span class="places">${esc(uniquePlaces || 'Farms across the region')}</span>
<span class="window">${esc(r.window)}<span>${esc(r.windowNote)}</span></span>
</li>`;
    })
    .join('');
  const metroList = metros
    .map((m) => `<li><a href="/michigan/${m.slug}/">Lavender farms near ${esc(m.name)}<span class="count">closest first</span></a></li>`)
    .join('');
  const schema = jsonLd(
    websiteSchema(site, ctx.abs('/')),
    itemListSchema(farms, site, (f) => ctx.abs(`/farms/${f.slug}/`))
  );
  return (
    head(ctx, {
      title: `Lavender Farms in Michigan (${ctx.year}) — U-Pick, Festivals & Bloom Season`,
      description: `A hand-checked field guide to ${farms.length}+ lavender farms in Michigan. See which are in bloom now, find u-pick and festivals by region, and plan the right week to visit.`,
      path: '/',
      schema,
    }) +
    `<section class="hero"><div class="wrap">
<span class="kicker">${SPRIG} A field guide to the season</span>
<h1>Michigan lavender blooms for about <em>three weeks</em> a year.</h1>
<p class="lead">${farms.length} farms across the state, from the Leelanau hills to the Thumb — and a straight answer to the question that matters: <a href="/guides/when-do-lavender-farms-bloom-in-michigan/">when is it actually open?</a></p>
${bloomCalendar()}
</div></section>
<main id="main">
<section class="section" id="regions"><div class="wrap">
<h2>The season moves north as summer goes on</h2>
<p class="lede">Lavender opens first in the warm south of the state and finishes last in the cool northern hills. Pick your region by when you can travel.</p>
<ul class="lat">${latRows}</ul>
</div></section>
<section class="section"><div class="wrap">
<h2>Farms worth the drive</h2>
<p class="lede">A place to start, not the whole list. Each entry is checked against the farm's own details — confirm hours and u-pick days before you go.</p>
${farmList(ctx, featured)}
<p class="backlink"><a href="/michigan/">See all ${farms.length} lavender farms in Michigan →</a></p>
</div></section>
<section class="section tight"><div class="wrap">
<h2>Can't get out of the city?</h2>
<p class="lede">There's no lavender field inside the big metros, but several sit within an easy drive. These pages list the closest farms to each city, nearest first.</p>
<ul class="linklist cols-3">${metroList}</ul>
</div></section>
<section class="section"><div class="wrap">
<div class="note-block">
<h2>Why this isn't just another list</h2>
<p>Most lavender-farm roundups are scraped once and left to rot — the same thin blurb on every farm, no sense of whether the place is even open when you'd visit.</p>
<p>This one is built around the season. Every farm is cross-checked, grouped by when it actually blooms, and the calendar up top shows where today sits in the year. If a detail here is wrong, it gets fixed.</p>
<p class="sig">— kept by hand, in Michigan</p>
</div>
</div></section>
</main>` +
    footer(ctx)
  );
}

/* ---------------- Michigan state page ---------------- */
export function statePage(ctx) {
  const { site, farms, regions, metros } = ctx;
  const faqs = [
    {
      q: 'When do lavender farms bloom in Michigan?',
      a: 'Most Michigan lavender blooms from mid-June through late July, with peak color usually in mid-July. Farms in the far north — Leelanau, Benzie, Boyne City — can run a week or two later, into early August.',
    },
    {
      q: 'Which Michigan lavender farms offer u-pick?',
      a: `Many do during peak bloom, including ${farms.filter((f) => f.u_pick?.available).slice(0, 4).map((f) => f.name).join(', ')} and others. U-pick days are weather-dependent, so confirm with the farm before you go.`,
    },
    {
      q: 'Where are the biggest Michigan lavender festivals?',
      a: 'The best-known are the Michigan Lavender Festival near Imlay City, Blake’s Lavender Festival in Armada, DeBuck’s Lavender Fest in Belleville, and the Lavender Harvest Festival in Milan. See the festivals page for timing.',
    },
    {
      q: 'Is there a lavender farm in Detroit or Grand Rapids?',
      a: 'Not inside the cities, but several are a short drive away. Use the "near a city" pages to find the closest lavender farms to Detroit, Grand Rapids, Ann Arbor, Lansing, Kalamazoo and Traverse City.',
    },
  ];
  const schema = jsonLd(
    breadcrumbSchema([
      { name: 'Home', url: ctx.abs('/') },
      { name: 'Michigan', url: ctx.abs('/michigan/') },
    ]),
    itemListSchema(farms, site, (f) => ctx.abs(`/farms/${f.slug}/`)),
    faqSchema(faqs)
  );
  const regionsSorted = Object.entries(regions).sort((a, b) => a[1].order - b[1].order);
  const regionSections = regionsSorted
    .map(([key, r]) => {
      const list = farms.filter((f) => f.region === key);
      if (!list.length) return '';
      return `<section class="section tight"><div class="wrap">
<div class="window-strip">
<span class="w-label">${esc(r.name)}</span>
<span class="w-val">${esc(r.window)}</span>
<span class="w-note">${esc(r.windowNote)} · ${list.length} farm${list.length === 1 ? '' : 's'} · <a href="/michigan/${r.slug}/">region guide →</a></span>
</div>
${farmList(ctx, list)}
</div></section>`;
    })
    .join('\n');
  const metroList = metros
    .map((m) => `<li><a href="/michigan/${m.slug}/">Near ${esc(m.name)}<span class="count">closest first</span></a></li>`)
    .join('');
  return (
    head(ctx, {
      title: `Lavender Farms in Michigan (${ctx.year}) — Full List by Region`,
      description: `Every lavender farm in Michigan, grouped by region and bloom timing. U-pick, festivals and farm shops for ${farms.length}+ farms, from the Thumb to the Leelanau hills.`,
      path: '/michigan/',
      schema,
    }) +
    crumbs([
      { name: 'Home', url: '/' },
      { name: 'Michigan', url: '/michigan/' },
    ]) +
    `<section class="hero compact"><div class="wrap">
<span class="kicker">${SPRIG} Every farm we track</span>
<h1>All ${farms.length} lavender farms in Michigan</h1>
<p class="lead">Grouped by region, in the order the season arrives — south first, north last. Tap any farm for its address, bloom season, u-pick details and shop hours.</p>
</div></section>
<main id="main">
<section class="section tight" id="regions"><div class="wrap">
<ul class="linklist cols-3">${metroList}</ul>
</div></section>
${regionSections}
<section class="section"><div class="wrap">
<h2>Michigan lavender, answered</h2>
<div class="faq">${faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
</div></section>
</main>` +
    footer(ctx)
  );
}

/* ---------------- Region page ---------------- */
export function regionPage(ctx, regionKey, region) {
  const list = ctx.farms.filter((f) => f.region === regionKey);
  const schema = jsonLd(
    breadcrumbSchema([
      { name: 'Home', url: ctx.abs('/') },
      { name: 'Michigan', url: ctx.abs('/michigan/') },
      { name: region.name, url: ctx.abs(`/michigan/${region.slug}/`) },
    ]),
    itemListSchema(list, ctx.site, (f) => ctx.abs(`/farms/${f.slug}/`))
  );
  return (
    head(ctx, {
      title: `Lavender Farms in ${region.name} (${ctx.year}) — Bloom Timing & U-Pick`,
      description: `${list.length} lavender farm${list.length === 1 ? '' : 's'} in ${region.name}. When the fields bloom here, which offer u-pick, and how the timing compares with the rest of the state.`,
      path: `/michigan/${region.slug}/`,
      schema,
    }) +
    crumbs([
      { name: 'Home', url: '/' },
      { name: 'Michigan', url: '/michigan/' },
      { name: region.name, url: `/michigan/${region.slug}/` },
    ]) +
    `<section class="hero compact"><div class="wrap">
<span class="kicker">${SPRIG} ${esc(region.windowNote)}</span>
<h1>Lavender farms in ${esc(region.name)}</h1>
<p class="lead">${esc(region.blurb)}</p>
</div></section>
<main id="main">
<section class="section tight"><div class="wrap">
<div class="window-strip">
<span class="w-label">Typical peak here</span>
<span class="w-val">${esc(region.window)}</span>
<span class="w-note">${list.length} farm${list.length === 1 ? '' : 's'} · <a href="/guides/when-do-lavender-farms-bloom-in-michigan/">full bloom guide →</a></span>
</div>
${farmList(ctx, list)}
<p class="backlink"><a href="/michigan/">← All lavender farms in Michigan</a></p>
</div></section>
</main>` +
    footer(ctx)
  );
}

/* ---------------- Town page (multi-farm towns only) ---------------- */
export function townPage(ctx, town) {
  const { list } = town;
  const r = ctx.regions[town.region];
  const schema = jsonLd(
    breadcrumbSchema([
      { name: 'Home', url: ctx.abs('/') },
      { name: 'Michigan', url: ctx.abs('/michigan/') },
      { name: town.name, url: ctx.abs(`/michigan/${town.slug}/`) },
    ]),
    itemListSchema(list, ctx.site, (f) => ctx.abs(`/farms/${f.slug}/`))
  );
  return (
    head(ctx, {
      title: `Lavender Farms in ${town.name}, MI (${ctx.year}) — U-Pick & Hours`,
      description: `The ${list.length} lavender farms in ${town.name}, Michigan: ${list.map((f) => f.name).join(', ')}. Addresses, bloom season, u-pick and shop hours.`,
      path: `/michigan/${town.slug}/`,
      schema,
    }) +
    crumbs([
      { name: 'Home', url: '/' },
      { name: 'Michigan', url: '/michigan/' },
      { name: town.name, url: `/michigan/${town.slug}/` },
    ]) +
    `<section class="hero compact"><div class="wrap">
<span class="kicker">${SPRIG} ${esc(town.county)}</span>
<h1>Lavender farms in ${esc(town.name)}, Michigan</h1>
<p class="lead">${list.length} lavender farms in ${esc(town.name)}${r ? `, in ${esc(r.name)} — typical peak ${esc(r.window.toLowerCase())}` : ''}.</p>
</div></section>
<main id="main">
<section class="section tight"><div class="wrap">
${farmList(ctx, list)}
<p class="notice">Bloom timing and u-pick days shift with the weather each year — confirm directly with the farm before visiting.</p>
<p class="backlink"><a href="/michigan/">← All lavender farms in Michigan</a></p>
</div></section>
</main>` +
    footer(ctx)
  );
}

/* ---------------- Metro "near city" page ---------------- */
export function metroPage(ctx, metro, nearList) {
  const schema = jsonLd(
    breadcrumbSchema([
      { name: 'Home', url: ctx.abs('/') },
      { name: 'Michigan', url: ctx.abs('/michigan/') },
      { name: `Near ${metro.name}`, url: ctx.abs(`/michigan/${metro.slug}/`) },
    ]),
    itemListSchema(nearList.map((x) => x.farm), ctx.site, (f) => ctx.abs(`/farms/${f.slug}/`))
  );
  const closest = nearList[0];
  return (
    head(ctx, {
      title: `Lavender Farms near ${metro.name}, MI (${ctx.year}) — Closest U-Pick`,
      description: `The ${nearList.length} lavender farms closest to ${metro.name}, Michigan, nearest first.${closest ? ` The nearest is ${closest.farm.name} in ${closest.farm.city}, about ${miles(closest.miles)} away.` : ''}`,
      path: `/michigan/${metro.slug}/`,
      schema,
    }) +
    crumbs([
      { name: 'Home', url: '/' },
      { name: 'Michigan', url: '/michigan/' },
      { name: `Near ${metro.name}`, url: `/michigan/${metro.slug}/` },
    ]) +
    `<section class="hero compact"><div class="wrap">
<span class="kicker">${SPRIG} Closest to ${esc(metro.name)}</span>
<h1>Lavender farms near ${esc(metro.name)}, Michigan</h1>
<p class="lead">${esc(metro.blurb)}</p>
</div></section>
<main id="main">
<section class="section tight"><div class="wrap">
${farmList(ctx, nearList, { numbered: true, distances: true })}
<p class="notice">Distances are straight-line estimates from central ${esc(metro.name)}, to help you compare — actual driving time will be longer.</p>
<p class="backlink"><a href="/michigan/">← All lavender farms in Michigan</a></p>
</div></section>
</main>` +
    footer(ctx)
  );
}

/* ---------------- Farm detail ---------------- */
export function farmPage(ctx, f, nearby) {
  const r = regionOf(ctx, f);
  const schema = jsonLd(
    breadcrumbSchema([
      { name: 'Home', url: ctx.abs('/') },
      { name: 'Michigan', url: ctx.abs('/michigan/') },
      ...(r ? [{ name: r.name, url: ctx.abs(`/michigan/${r.slug}/`) }] : []),
      { name: f.name, url: ctx.abs(`/farms/${f.slug}/`) },
    ]),
    farmPageSchema(f, ctx.site, ctx.abs(`/farms/${f.slug}/`))
  );
  const facts = [];
  facts.push(['Address', `<address>${esc(formatAddress(f))}</address>`]);
  if (f.bloom_season) facts.push(['Bloom season', esc(f.bloom_season)]);
  facts.push(['U-pick', f.u_pick?.available ? `Yes — ${esc(f.u_pick.notes || 'available in season')}` : esc(f.u_pick?.notes || 'Not offered, or varies — contact the farm')]);
  if (f.festival) facts.push(['Festival', `${esc(f.festival.name)}${f.festival.timing ? ` — ${esc(f.festival.timing)}` : ''}`]);
  if (f.shop_hours) facts.push(['Shop hours', esc(f.shop_hours)]);
  if (f.phone) facts.push(['Phone', `<a href="tel:${esc(f.phone.replace(/[^0-9+]/g, ''))}">${esc(f.phone)}</a>`]);
  if (f.website) facts.push(['Website', `<a href="${esc(f.website)}" rel="nofollow noopener" target="_blank">Official site ↗</a>`]);

  const cityBack = ctx.townSlugs.has(f.citySlug)
    ? `<a href="/michigan/${f.citySlug}/">Lavender farms in ${esc(f.city)}</a>`
    : (r ? `<a href="/michigan/${r.slug}/">Lavender farms in ${esc(r.name)}</a>` : '');

  const nearbyBlock = nearby.length
    ? `<section class="section"><div class="wrap">
<h2>Other lavender farms nearby</h2>
${farmList(ctx, nearby, { distances: true })}
</div></section>`
    : '';

  return (
    head(ctx, {
      title: `${f.name} — Lavender Farm in ${f.city}, MI (${ctx.year})`,
      description: `${f.name} in ${f.city}, Michigan. ${f.u_pick?.available ? 'U-pick lavender, ' : ''}bloom season, ${f.festival ? 'festival dates, ' : ''}address and farm shop hours.`,
      path: `/farms/${f.slug}/`,
      schema,
    }) +
    crumbs([
      { name: 'Home', url: '/' },
      { name: 'Michigan', url: '/michigan/' },
      ...(r ? [{ name: r.name, url: `/michigan/${r.slug}/` }] : []),
      { name: f.name, url: `/farms/${f.slug}/` },
    ]) +
    `<section class="hero compact detail"><div class="wrap">
<span class="kicker">${SPRIG} ${esc(f.city)}, MI · ${esc(f.county)}</span>
<h1>${esc(f.name)}</h1>
<p class="lead">${esc(f.description)}</p>
<div class="btnrow">
<a class="btn" href="${mapsLink(f)}" rel="nofollow noopener" target="_blank">Get directions ↗</a>
${f.website ? `<a class="btn secondary" href="${esc(f.website)}" rel="nofollow noopener" target="_blank">Visit website ↗</a>` : ''}
</div>
</div></section>
<main id="main">
<section class="section tight"><div class="wrap">
${r ? `<div class="window-strip">
<span class="w-label">Typical peak in ${esc(r.name)}</span>
<span class="w-val">${esc(r.window)}</span>
<span class="w-note">${esc(r.windowNote)} · <a href="/guides/when-do-lavender-farms-bloom-in-michigan/">when to go →</a></span>
</div>` : ''}
<h2>Visitor details</h2>
<ul class="facts">
${facts.map(([k, v]) => `<li><span class="k">${k}</span><div class="v">${v}</div></li>`).join('')}
</ul>
<p class="notice">Details are compiled from public sources. Hours, bloom timing and u-pick days change each season — confirm with ${esc(f.name)} before you travel.</p>
</div></section>
${nearbyBlock}
<section class="section tight"><div class="wrap">
<p class="backlink">${cityBack}${cityBack ? ' &nbsp;·&nbsp; ' : ''}<a href="/michigan/">All Michigan farms</a></p>
</div></section>
</main>` +
    footer(ctx)
  );
}

/* ---------------- Festivals ---------------- */
export function festivalsPage(ctx) {
  const fests = ctx.farms.filter((f) => f.festival).map((f) => ({ f, fest: f.festival }));
  const schema = jsonLd(
    breadcrumbSchema([
      { name: 'Home', url: ctx.abs('/') },
      { name: 'Festivals', url: ctx.abs('/festivals/') },
    ])
  );
  const rows = fests
    .map(
      ({ f, fest }) => `<tr>
<td><a href="/farms/${f.slug}/">${esc(fest.name)}</a></td>
<td>${esc(f.name)}</td>
<td>${esc(f.city)}, MI</td>
<td>${esc(fest.timing || 'Announced each spring')}</td>
</tr>`
    )
    .join('');
  return (
    head(ctx, {
      title: `Michigan Lavender Festivals (${ctx.year}) — Dates, Locations & Farms`,
      description: `A guide to Michigan lavender festivals: ${fests.map((x) => x.fest.name).slice(0, 5).join(', ')} and more. Locations, host farms and typical timing.`,
      path: '/festivals/',
      schema,
    }) +
    crumbs([
      { name: 'Home', url: '/' },
      { name: 'Festivals', url: '/festivals/' },
    ]) +
    `<section class="hero compact"><div class="wrap">
<span class="kicker">${SPRIG} Events</span>
<h1>Michigan lavender festivals</h1>
<p class="lead">The festivals run from early June through late July. Exact dates are announced by each farm in the spring — here's who hosts them and roughly when they fall.</p>
</div></section>
<main id="main">
<section class="section tight"><div class="wrap">
<div class="table-wrap">
<table class="ftable">
<thead><tr><th>Festival</th><th>Host farm</th><th>Location</th><th>Typical timing</th></tr></thead>
<tbody>${rows}</tbody>
</table>
</div>
<p class="notice">Dates vary year to year and popular events use timed tickets — always confirm on the host farm's website before making plans.</p>
<p class="backlink"><a href="/michigan/">← All lavender farms in Michigan</a></p>
</div></section>
</main>` +
    footer(ctx)
  );
}

/* ---------------- Bloom guide ---------------- */
export function guidePage(ctx) {
  const faqs = [
    { q: 'What month is best for lavender in Michigan?', a: 'July, and especially mid-July, is the safest bet across most of the state. Southern Michigan can peak in early July; the far north often peaks mid- to late July.' },
    { q: 'How long does the bloom last?', a: 'A given field usually holds good color for two to three weeks, but many farms keep a later-blooming variety going into August, and u-pick often continues past peak.' },
    { q: 'Do I need a reservation?', a: 'Casual visits and farm shops are usually walk-in. Festivals and workshops often sell timed tickets in advance — check the farm’s site.' },
  ];
  const schema = jsonLd(
    breadcrumbSchema([
      { name: 'Home', url: ctx.abs('/') },
      { name: 'Bloom Guide', url: ctx.abs('/guides/when-do-lavender-farms-bloom-in-michigan/') },
    ]),
    faqSchema(faqs)
  );
  return (
    head(ctx, {
      title: `When Do Lavender Farms Bloom in Michigan? (${ctx.year} Guide)`,
      description: 'When to visit Michigan lavender farms: bloom timing by region, how long the season lasts, u-pick tips and what to bring.',
      path: '/guides/when-do-lavender-farms-bloom-in-michigan/',
      schema,
    }) +
    crumbs([
      { name: 'Home', url: '/' },
      { name: 'Bloom Guide', url: '/guides/when-do-lavender-farms-bloom-in-michigan/' },
    ]) +
    `<section class="hero compact"><div class="wrap">
<span class="kicker">${SPRIG} The one question that matters</span>
<h1>When do lavender farms bloom in Michigan?</h1>
<p class="lead">The short answer: mid-June through late July, peaking in mid-July — a little later the farther north you go.</p>
${bloomCalendar()}
</div></section>
<main id="main"><div class="wrap"><section class="section prose">
<h2>Bloom timing by region</h2>
<ul>
<li><strong>Metro Detroit &amp; the Thumb (Milan, Belleville, Romeo, Imlay City):</strong> early to mid-July peak — the first fields to open.</li>
<li><strong>Mid-Michigan (around Lansing):</strong> a tidy mid-July window.</li>
<li><strong>West Michigan (Fennville, Mattawan, Niles, Grand Rapids area):</strong> mid-July peak, with u-pick often holding into early August.</li>
<li><strong>Northern Michigan (Boyne City, Leelanau, Benzie):</strong> mid- to late July, sometimes early August — cooler nights push it latest.</li>
</ul>
<h2>How to time your visit</h2>
<p>Lavender color is weather-driven, so follow a farm's social media in late June to catch the turn. Weekday mornings are quietest and best for photos; midday sun brings out the strongest scent and the most bees — harmless, but busy.</p>
<h2>U-pick tips</h2>
<ul>
<li>Bring cash or check the farm's payment options; many are cash-friendly.</li>
<li>Wear closed shoes and sun protection — the fields are open and get buggy later in the day.</li>
<li>Ask whether scissors and bundling are provided, or bring your own garden snips.</li>
<li>Cut in the morning after the dew dries for the longest-lasting bundles.</li>
</ul>
<h2>Common questions</h2>
<div class="faq">${faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
<p class="backlink"><a href="/michigan/">Browse all lavender farms in Michigan →</a></p>
</section></div></main>` +
    footer(ctx)
  );
}
