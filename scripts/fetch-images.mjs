/* Fetches REAL, licensed photos for every destination from the Wikimedia Commons API.
   Run on a machine with internet:  npm run images
   Output: src/data/images.json  ({ [id]: { image, gallery:[{url,credit,page}], attribution } })
   Only freely licensed JPEGs are kept (CC BY, CC BY-SA, CC0, Public Domain). NC/ND are rejected.
   Nothing is invented: a destination with no acceptable result stays empty and shows the fallback. */
import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/data/destinations.js', import.meta.url), 'utf8');
const rows = [...src.matchAll(/^d\('([^']+)','([^']+)','([^']+)'/gm)].map(m => ({ id: m[1], name: m[2], city: m[3] }));
const API = 'https://commons.wikimedia.org/w/api.php';
const OK = /^(CC BY(-SA)? [\d.]+|CC BY(-SA)?( [\d.]+)?( \w+)?|CC0.*|Public domain|PD.*)/i;
const BAD = /(NC|ND)\b/i;
const strip = s => (s || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const wait = ms => new Promise(r => setTimeout(r, ms));

async function search(q) {
  const u = new URL(API);
  Object.entries({ action: 'query', format: 'json', generator: 'search', gsrnamespace: 6, gsrlimit: 20, gsrsearch: q,
    prop: 'imageinfo', iiprop: 'url|mime|size|extmetadata', iiurlwidth: 1280 }).forEach(([k, v]) => u.searchParams.set(k, v));
  const res = await fetch(u, { headers: { 'User-Agent': 'HeritageRouteGuide/0.1 (educational project)' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const pages = Object.values((await res.json()).query?.pages || {}).sort((a, b) => a.index - b.index);
  return pages.map(p => ({ i: p.imageinfo?.[0], title: p.title })).filter(({ i }) => i)
    .filter(({ i }) => i.mime === 'image/jpeg' && i.width >= 1600 && i.height >= 900)
    .map(({ i }) => {
      const m = i.extmetadata || {}, lic = strip(m.LicenseShortName?.value);
      return { url: i.thumburl || i.url, page: i.descriptionurl, license: lic, artist: strip(m.Artist?.value) || 'Unknown author' };
    }).filter(x => OK.test(x.license) && !BAD.test(x.license));
}

const out = {};
for (const r of rows) {
  try {
    const hits = (await search(`${r.name} ${r.city}`)).slice(0, 5);
    if (!hits.length) { console.log('· none  ', r.id); continue; }
    const credit = h => `Photo: ${h.artist.slice(0, 60)} · ${h.license} · Wikimedia Commons`;
    out[r.id] = { image: hits[0].url, attribution: credit(hits[0]),
      gallery: hits.map(h => ({ url: h.url, credit: credit(h), page: h.page })) };
    console.log('✓', r.id, hits.length, 'photos');
  } catch (e) { console.log('✗', r.id, e.message); }
  await wait(400);
}
writeFileSync(new URL('../src/data/images.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(`\nWrote src/data/images.json (${Object.keys(out).length}/${rows.length} destinations). Review results before shipping.`);
