/**
 * Étend le ciel : les étoiles d'Hipparcos absentes de `public/data/etoiles.bin`, au même format de 8 octets.
 * `etoiles.bin` n'est jamais modifié. Deux fichiers triés par éclat sortent, chargés l'un après l'autre par le moteur :
 *   etoiles-1.bin  jusqu'à la magnitude 8,6     etoiles-2.bin  le reste du catalogue
 *
 *   node scripts/build-etoiles.mjs [table.tsv]
 *
 * Source : The Hipparcos and Tycho Catalogues, ESA SP-1200 (1997), table I/239/hip_main de VizieR (CDS, Strasbourg).
 * Sans fichier, la table est demandée au miroir de VizieR.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const SOURCE = 'https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=I/239/hip_main&-out=HIP,Vmag,RAICRS,DEICRS,Plx,e_Plx,B-V&-out.max=unlimited';
const COUPE = 8.6;
const dir = new URL('../public/data/', import.meta.url);
const texte = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : await (await fetch(SOURCE)).text();

const base = readFileSync(new URL('etoiles.bin', dir));
const cle = (ra, de) => `${Math.floor(ra * 20)}:${Math.floor(de * 20)}`;
const deja = new Map();
for (let o = 0; o < base.length; o += 8) {
  const e = { ra: (base.readUInt16LE(o) / 65535) * 360, de: (base.readInt16LE(o + 2) / 32767) * 90, m: base[o + 6] / 14 - 2 };
  const k = cle(e.ra, e.de); if (!deja.has(k)) deja.set(k, []); deja.get(k).push(e);
}
/** La même étoile est déjà dans le fichier de base : même place à une minute et demie d'arc près (le mouvement propre compte), éclat voisin. */
const connue = (ra, de, m) => {
  const c = Math.max(0.02, Math.cos((de * Math.PI) / 180)); const large = Math.min(3600, Math.ceil(0.025 / c / 0.05) + 1);
  for (let i = -large; i <= large; i++) for (let j = -1; j <= 1; j++) for (const e of deja.get(cle((ra + i * 0.05 + 360) % 360, de + j * 0.05)) ?? []) {
    const dr = Math.abs(((e.ra - ra + 540) % 360) - 180) * c; if (Math.hypot(dr, e.de - de) < 0.025 && Math.abs(e.m - m) < 0.6) return true;
  }
  return false;
};

const l = []; let vues = 0; let sans = 0; let bornees = 0;
for (const ligne of texte.split('\n')) {
  const c = ligne.split('\t'); if (c.length < 7 || !/^\s*\d+\s*$/.test(c[0])) continue;
  vues++;
  const [m, ra, de, plx, err, bv] = c.slice(1).map((x) => (x.trim() ? Number(x) : NaN));
  if (![m, ra, de].every(Number.isFinite)) { sans++; continue; }
  if (connue(ra, de, m)) continue;
  // Une parallaxe plus petite que son erreur ne donne pas de distance : on garde alors la distance minimale compatible avec la mesure.
  const e = Number.isFinite(err) && err > 0 ? err : 1; const p = Math.max(Number.isFinite(plx) ? plx : 0, e); if (p === e) bornees++;
  l.push({ ra, de, m, d: Math.min(99_000, Math.max(1, (1000 / p) * 3.26156)), bv: Number.isFinite(bv) ? bv : 0.6 });
}
if (vues < 100_000) throw new Error(`Table incomplète : ${vues} lignes`);
l.sort((a, b) => a.m - b.m);
const borne = (v, a, b) => Math.min(b, Math.max(a, Math.round(v)));
const ecris = (nom, s) => {
  const b = Buffer.alloc(s.length * 8);
  s.forEach((e, i) => { const o = i * 8; b.writeUInt16LE(borne((e.ra / 360) * 65535, 0, 65535), o); b.writeInt16LE(borne((e.de / 90) * 32767, -32767, 32767), o + 2); b.writeUInt16LE(borne((Math.log10(e.d) / 5) * 65535, 0, 65535), o + 4); b[o + 6] = borne((e.m + 2) * 14, 0, 255); b[o + 7] = borne((e.bv + 0.5) * 80, 0, 255); });
  writeFileSync(new URL(nom, dir), b); console.log(`${nom} : ${s.length} étoiles, ${(b.length / 1024).toFixed(0)} Ko`);
};
ecris('etoiles-1.bin', l.filter((e) => e.m <= COUPE)); ecris('etoiles-2.bin', l.filter((e) => e.m > COUPE));
console.log(`${vues} lignes lues, ${sans} sans place ni éclat, ${vues - sans - l.length} déjà connues, ${bornees} distances bornées, total ${base.length / 8 + l.length}`);
