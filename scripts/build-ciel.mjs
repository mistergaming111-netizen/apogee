/**
 * Construit src/data/ciel.json : 88 constellations (étoiles et traits) et le fond d'étoiles visibles à l'œil nu.
 * Source : d3-celestial d'Olaf Frohn (licence BSD 3-Clause). Usage : node scripts/build-ciel.mjs
 */
import { writeFileSync } from 'node:fs';

const BASE = 'https://cdn.jsdelivr.net/gh/ofrohn/d3-celestial@master/data/';
const get = async (f) => (await fetch(BASE + f)).json();
const [lines, names, stars, words] = await Promise.all(['constellations.lines.json', 'constellations.json', 'stars.6.json', 'starnames.json'].map(get));
const r = (n) => Math.round(n * 100) / 100;
const S = stars.features.map((f) => ({ x: f.geometry.coordinates[0], y: f.geometry.coordinates[1], m: f.properties.mag, b: Number(f.properties.bv) || 0, n: words[f.id]?.name || '' }));
const dist = (a, b, x, y) => Math.hypot((((a - x + 540) % 360) - 180) * Math.cos((b * Math.PI) / 180), b - y);
const FIX = { Cam: 'Girafe', Hya: 'Hydre', Hyi: 'Hydre mâle', Eri: 'Éridan', Sct: 'Écu de Sobieski', Tel: 'Télescope', CVn: 'Chiens de chasse', TrA: 'Triangle austral', CrA: 'Couronne australe', CrB: 'Couronne boréale', PsA: 'Poisson austral', Vol: 'Poisson volant', Ant: 'Machine pneumatique', Aps: 'Oiseau de paradis', Com: 'Chevelure de Bérénice' };
const out = {};
for (const f of lines.features) {
  const c = (out[f.id] ??= { v: [], e: [] });
  const at = ([x, y]) => {
    let i = c.v.findIndex((v) => dist(v[0], v[1], x, y) < 0.12);
    if (i < 0) {
      const s = S.reduce((a, b) => (dist(b.x, b.y, x, y) < dist(a.x, a.y, x, y) ? b : a));
      const near = dist(s.x, s.y, x, y) < 0.6;
      i = c.v.push([r(x), r(y), near ? r(s.m) : 5, near ? s.n : '']) - 1;
    }
    return i;
  };
  for (const l of f.geometry.coordinates) for (let k = 1; k < l.length; k++) {
    const [a, b] = [at(l[k - 1]), at(l[k])].sort((p, q) => p - q);
    if (a !== b && !c.e.some((e) => e[0] === a && e[1] === b)) c.e.push([a, b]);
  }
}
for (const f of names.features) if (out[f.id]) Object.assign(out[f.id], { fr: FIX[f.id] ?? f.properties.fr, en: f.properties.name, c: f.geometry.coordinates.map(r) });
const sky = S.filter((s) => s.m <= 5).sort((a, b) => a.m - b.m).map((s) => [r(s.x), r(s.y), Math.round(s.m * 10) / 10, Math.round(s.b * 10) / 10]);
writeFileSync(new URL('../src/data/ciel.json', import.meta.url), JSON.stringify({ con: out, sky }));
const n = Object.values(out).map((c) => c.e.length);
console.log(Object.keys(out).length, 'constellations,', sky.length, 'étoiles, traits de', Math.min(...n), 'à', Math.max(...n));
