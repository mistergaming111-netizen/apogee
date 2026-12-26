/** Catalogue Hipparcos, réduit à 8 octets par étoile : ascension droite, déclinaison, distance, éclat, couleur. */
export interface Etoiles { n: number; ra: Float32Array; de: Float32Array; /** Années-lumière. */ d: Float32Array; m: Float32Array; bv: Float32Array }
const deja = new Map<string, Promise<Etoiles>>();
/** `suite` : les 59 000 étoiles suivantes, jusqu'à la magnitude 8,6. L'œil ne les voit que d'un monde sans air, la nuit. */
export function etoiles(suite = false): Promise<Etoiles> {
  const nom = suite ? 'etoiles-1' : 'etoiles'; let once = deja.get(nom); if (once) return once;
  once = fetch(`./data/${nom}.bin`).then((r) => { if (!r.ok) throw new Error('étoiles'); return r.arrayBuffer(); }).then((b) => {
    const v = new DataView(b);
    const n = b.byteLength / 8;
    const o: Etoiles = { n, ra: new Float32Array(n), de: new Float32Array(n), d: new Float32Array(n), m: new Float32Array(n), bv: new Float32Array(n) };
    for (let i = 0; i < n; i++) { o.ra[i] = (v.getUint16(i * 8, true) / 65535) * 2 * Math.PI; o.de[i] = ((v.getInt16(i * 8 + 2, true) / 32767) * Math.PI) / 2; o.d[i] = 10 ** ((v.getUint16(i * 8 + 4, true) / 65535) * 5); o.m[i] = v.getUint8(i * 8 + 6) / 14 - 2; o.bv[i] = v.getUint8(i * 8 + 7) / 80 - 0.5; }
    return o;
  }).catch((e) => { deja.delete(nom); throw e; });
  deja.set(nom, once); return once;
}
/** Couleur d'une étoile d'après son indice B−V. */
export function teinte(bv: number): [number, number, number] {
  const t = 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
  const k = t / 100;
  const c = (v: number) => Math.min(255, Math.max(0, v));
  return [k <= 66 ? 255 : c(329.7 * (k - 60) ** -0.1332), k <= 66 ? c(99.47 * Math.log(k) - 161.12) : c(288.12 * (k - 60) ** -0.0755), k >= 66 ? 255 : c(138.52 * Math.log(k - 10) - 305.04)];
}
