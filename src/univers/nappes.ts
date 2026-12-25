import * as T from 'three';
import { comble } from './comble';

/**
 * Les mosaïques des sondes, en très haute définition.
 * Les cartes de base suffisent de loin. De près, seules les tuiles que l'on regarde arrivent, au bon niveau de détail,
 * et se fondent dans la carte de base en gardant ses couleurs.
 */
interface Nappe {
  url: (z: number, x: number, y: number) => string;
  /** Côté d'une tuile, et son étendue en degrés au niveau 0. */
  px: number; deg: number;
  /** Premier et dernier niveau, et latitude au-delà de laquelle il n'y a plus d'image. */
  min: number; max: number; lat?: number;
  /** Vrai si la mosaïque commence au méridien 0 et non au méridien 180. */
  zero?: boolean;
  /** Mosaïque locale : ouest, sud, est, nord. Elle ne sert que si toute la vue tient dedans. */
  boite?: [number, number, number, number];
  /** Demandes en même temps au plus, pour les serveurs qui calculent chaque image. */
  file?: number;
  /** La sonde a laissé des bandes noires : on les remplace par la carte de base. */
  trous?: boolean;
  /** Des bandes étroites manquent partout : on les comble avec le terrain voisin. */
  bandes?: boolean;
  /** Contraste rendu aux détails d'une mosaïque terne. */
  vif?: number;
}
const trek = (astre: string, nom: string, max: number, ext = 'jpg', plus: Partial<Nappe> = {}): Nappe => ({ url: (z, x, y) => `https://trek.nasa.gov/tiles/${astre}/EQ/${nom}/1.0.0/default/default028mm/${z}/${y}/${x}.${ext}`, px: 256, deg: 180, min: 3, max, ...plus });
/** Les cartes de l'USGS se demandent par rectangle : `n` tuiles de 512 points font le tour du monde au niveau 0. */
const usgs = (carte: string, couche: string, n: number, min: number, max: number, trous = false): Nappe => ({ url: (z, x, y) => { const s = 360 / n / 2 ** z; return `https://planetarymaps.usgs.gov/cgi-bin/mapserv?map=/maps/${carte}_simp_cyl.map&service=WMS&version=1.1.1&request=GetMap&layers=${couche}&styles=&srs=EPSG:4326&bbox=${[x * s - 180, 90 - (y + 1) * s, (x + 1) * s - 180, 90 - y * s].map((k) => +k.toFixed(6)).join(',')}&width=512&height=512&format=image/${trous ? 'png&transparent=true' : 'jpeg'}`; }, px: 512, deg: 360 / n, min, max, file: 8, trous });
const ici = (astre: string, nom: string, boite: Nappe['boite'], min: number, max: number) => trek(astre, nom, max, 'png', { min, boite });
export const NAPPES: Record<string, Nappe[]> = {
  lune: [trek('Moon', 'LRO_WAC_Mosaic_Global_303ppd_v02', 8), ici('Moon', 'ApolloZone_MetricCam_Mosaic_Global_3033ppd', [13, -11, 19, -7], 9, 10), ici('Moon', 'ApolloZone_MetricCam_Mosaic_Global_3033ppd', [22, 15, 66, 22.5], 9, 10), ici('Moon', 'ApolloZone_MetricCam_Mosaic_Global_3033ppd', [126.5, -22, 131.5, -18.5], 9, 10), ici('Moon', 'Apollo15_MetricCam_Mosaic_Global_4096ppd', [-2, 22, 10, 28.5], 9, 11)],
  mars: [trek('Mars', 'Mars_Viking_MDIM21_ClrMosaic_global_232m', 7), trek('Mars', 'THEMIS_DayIR_ControlledMosaics_100m_v2_oct2018', 9, 'png', { min: 8, lat: 62 }), ici('Mars', 'curiosity_ctx_mosaic', [136.28, -7.2, 139.38, -3.59], 9, 10), ici('Mars', 'curiosity_hirise_mosaic', [137.125, -4.92, 137.725, -4.25], 11, 13), ici('Mars', 'NES_JEZ_MID_Visible_Mosaic_HiRISE_CTX_HRSC_GCS_MARS_07-10-2018', [76.8, 17.6, 77.72, 18.68], 10, 13), ici('Mars', 'CLH_Visible_Mosaic_HiRISE_CTX_HRSC_GCS_MARS_07-10-2018', [175.18, -14.82, 175.69, -14.33], 10, 13), ici('Mars', 'opportunity_hirise_mosaic', [-5.59, -2.74, -5, -1.9], 10, 13), ici('Mars', 'InSightCTXMosaic_112917', [133.95, 3.74, 137.26, 5.06], 9, 12)],
  mercure: [trek('Mercury', 'Mercury_MESSENGER_MDIS_Basemap_BDR_Mosaic_Global_166m', 7)],
  ceres: [trek('Ceres', 'Ceres_Dawn_FC_DLR_global_59ppd_Feb2016', 5)],
  vesta: [trek('Vesta', 'Vesta_Dawn_FC_HAMO_Mosaic_Global_74ppd', 6)],
  europe: [trek('Europa', '20150218_europa_global_map_20000x10000', 5, 'png')],
  ganymede: [trek('Ganymede', 'Ganymede_global_equi_000_359m', 6, 'png')],
  callisto: [trek('Callisto', 'Callisto_Voyager_GalileoSSI_global_mosaic_1km', 5, 'png')],
  io: [trek('Io', 'Io_GalileoSSI_Voyager_Global_Mosaic_ClrMerge_1km', 4, 'png')],
  encelade: [trek('Enceladus', 'Enceladus_Cassini_mosaic_global_110m', 5, 'png', { zero: true })],
  phobos: [trek('Phobos', 'Phobos_Viking_Mosaic_40ppd_DLRcontrol', 5)],
  venus: [{ ...usgs('venus/venus', 'MAGELLAN', 8, 2, 5, true), bandes: true, vif: 2 }],
  pluton: [usgs('pluto/pluto', 'NEWHORIZONS_PLUTO_MOSAIC', 6, 1, 3, true)], charon: [usgs('pluto/charon', 'NEWHORIZONS_CHARON_MOSAIC', 6, 0, 2, true)], triton: [usgs('neptune/triton', 'TRITON_VOYAGER2', 14, 0, 1, true)],
  dione: [usgs('saturn/dione', 'CASSINI_VOYAGER', 11, 1, 2)], rhea: [usgs('saturn/rhea', 'CASSINI_VOYAGER', 11, 1, 1)], tethys: [usgs('saturn/tethys', 'CASSINI', 11, 1, 1)], japet: [usgs('saturn/iapetus', 'CASSINI_VOYAGER', 12, 0, 0)], mimas: [usgs('saturn/mimas', 'CASSINI_MIMAS_MOSAIC', 12, 0, 0)],
  terre: [{ url: (z, x, y) => `https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/BlueMarble_ShadedRelief_Bathymetry/default/2004-08/500m/${z}/${y}/${x}.jpeg`, px: 512, deg: 288, min: 3, max: 7 }],
};
/** Nombre de points d'une carte entière, d'un bord à l'autre, à ce niveau. */
const large = (n: Nappe, z: number) => (n.px * 360 * 2 ** z) / n.deg;
export const finesse = (id: string) => { const l = NAPPES[id]; return l ? Math.max(...l.map((n) => (n.boite ? 0 : large(n, n.max)))) : 0; };
/** La même chose à un endroit précis : les sites d'atterrissage ont leurs propres images. */
export const finesseIci = (id: string, lon: number, lat: number) => Math.max(finesse(id), ...(NAPPES[id] ?? []).map((n) => (n.boite && lon > n.boite[0] && lon < n.boite[2] && lat > n.boite[1] && lat < n.boite[3] ? large(n, n.max) : 0)));

interface Pan { t: T.FramebufferTexture | null; b: T.Vector4; k: T.Vector3; id: string; z: number; n: Nappe | null; fin: number; /** Où en est le fondu de chaque tuile : les images apparaissent une à une, le centre d'abord. */ a: T.DataTexture | null; vit: boolean }
interface Charge { id: string; n: Nappe; z: number; x0: number; y0: number; nx: number; ny: number; pan: Pan; reste: number; rates: number; pret: { im: ImageBitmap | null; i: number; j: number }[]; neuf: number[]; stop: AbortController }
const RIEN = new T.Vector3();
/** Les dernières tuiles reçues restent en mémoire : certains serveurs calculent chaque image et interdisent au navigateur de la garder. */
const RESERVE = new Map<string, Promise<Blob>>();
const demande = (url: string, o: RequestInit) => fetch(url, o).then((q) => { if (!q.ok) throw new Error(String(q.status)); return q.blob(); });
const range = (url: string, p: Promise<Blob>) => { RESERVE.delete(url); RESERVE.set(url, p); if (RESERVE.size > 180) RESERVE.delete(RESERVE.keys().next().value!); };
/** Une tuile, prise dans la réserve si elle y est. Un échec n'y reste pas. */
const prendre = (url: string, signal: AbortSignal) => { const r = RESERVE.get(url); if (r) { range(url, r); return r; } return demande(url, { signal }).then((b) => { range(url, Promise.resolve(b)); return b; }); };

export class Nappes {
  private pans: Pan[] = [0, 1].map(() => ({ t: null, b: new T.Vector4(), k: new T.Vector3(), id: '', z: -1, n: null, fin: 0, a: null, vit: false }));
  private dessus = 0; private en: Charge | null = null; private cadreGl: WebGLFramebuffer | null = null; private mip = 0;
  /** Longitude et latitude du sol au centre de la vue. */
  centre: [number, number] | null = null;
  private lui: Record<string, T.IUniform> | null = null; private vu: [number, number, number] = [0, 0, 0]; private panne = new Map<string, number>();
  private W: number; private H: number;
  constructor(private r: T.WebGLRenderer, private mince: boolean) { this.W = mince ? 1536 : 2560; this.H = mince ? 1536 : 2048; }

  /** `oeil` et `vers` dans le repère de l'astre, en rayons. `tan` et `asp` : ouverture de la vue ; `H` : hauteur de l'image en points. */
  suit(id: string, u: Record<string, T.IUniform>, oeil: T.Vector3, vers: T.Vector3, tan: number, asp: number, H: number, base: number, now: number, libre: boolean) {
    const L = NAPPES[id]; if (!L || !u.uMap.value) return this.quitte();
    if (this.lui !== u) { this.quitte(); this.lui = u; }
    const [bas, haut] = this.dessus ? [this.pans[0], this.pans[1]] : [this.pans[1], this.pans[0]];
    for (const [t, b, k, p] of [['uDa', 'uBa', 'uKa', bas], ['uDb', 'uBb', 'uKb', haut]] as const) { u[t === 'uDa' ? 'uAa' : 'uAb'].value = p.a; const on = p.id === id && p.t; u[t].value = on ? p.t : null; u[b].value = p.b; u[k].value = on ? p.k : RIEN; }
    u.uTrou.value = L[0].trous ? 1 : 0; u.uVif.value = L[0].vif ?? 1; u.uTxM.value = 1 / Math.max(finesse(id), haut.id === id ? haut.fin : 0);
    // Le point du sol au centre de la vue, sinon celui qui est juste dessous.
    const b = oeil.dot(vers); const c = oeil.lengthSq() - 1; const det = b * b - c; const s = det > 0 ? -b - Math.sqrt(det) : -1;
    const g = s > 0 ? oeil.clone().addScaledVector(vers, s) : oeil.clone().normalize(); const h = s > 0 ? s : Math.max(1e-4, oeil.length() - 1);
    const lat = Math.asin(Math.max(-1, Math.min(1, g.y))) / D2; const lon = Math.atan2(-g.z, g.x) / D2; this.centre = [lon, lat];
    const { n, z, vx, vy } = this.choix(L, lon, lat, oeil.length(), h, tan, asp, H);
    if (z < n.min || large(n, z) < base * 1.4 || (this.panne.get(id) ?? 0) > now) { if (libre && haut.id === id && large(n, Math.max(z, 0)) < base * 0.7) this.lache(); return; }
    // On ne charge que si la vue est posée : ni en plein geste, ni quand le monde tourne à toute vitesse.
    const bouge = Math.hypot((((lon - this.vu[0] + 540) % 360) - 180) * Math.cos(lat * D2), lat - this.vu[1]) > vy * 0.14; if (bouge) this.vu = [lon, lat, now]; if (!libre || now - this.vu[2] < 220) return;
    const tient = (p: { id: string; z: number; n: Nappe | null }, q: T.Vector4) => { if (p.id !== id || p.n !== n || p.z !== z || p.z < 0) return false; const cx = (((lon + 180) / 360 - q.x) % 1 + 1) % 1; const cy = (90 - lat) / 180 - q.y; const [w, e] = [1 / q.z, 1 / q.w]; const mx = Math.min(w * 0.46, vx / 720 + w * 0.035); const my = Math.min(e * 0.46, vy / 360 + e * 0.035); return cx > mx * 0.98 && cx < w - mx * 0.98 && (cy > my * 0.98 || q.y <= 0) && (cy < e - my * 0.98 || q.y + e >= 1); };
    if (tient(haut, haut.b) || (this.en && tient(this.en, this.cadre(this.en)))) return;
    this.lance(id, n, z, lon, lat, base);
  }
  /** Quelle mosaïque, et à quelle finesse, pour ce que l'on voit d'ici. */
  private choix(L: Nappe[], lon: number, lat: number, dist: number, h: number, tan: number, asp: number, H: number) {
    // Étendue visible, en degrés, bornée par l'horizon.
    const hor = Math.acos(1 / Math.max(1.0001, dist)) / D2; const vy = Math.min(hor, Math.atan(tan * h) / D2) * 2; const vx = Math.min(hor * 2, Math.min(hor, Math.atan(tan * asp * h) / D2) * 2 / Math.max(0.08, Math.cos(lat * D2)));
    const besoin = (H / Math.max(0.01, vy)) * 360 / (this.mince ? 1.5 : 1.2);
    let n = L[0]; let z = 0; const niveau = (q: Nappe) => { const v = Math.log2((besoin * q.deg) / (360 * q.px)); let k = Math.ceil(v - 0.3); while (k > q.min && (vx * 1.12 > ((this.W - q.px) * 360) / large(q, k) || vy * 1.12 > ((this.H - q.px) * 360) / large(q, k))) k--; if (q.file && k === q.min && vx > ((this.W - q.px) * 360) / large(q, k) * 1.1) return -1; return Math.min(q.max, k); };
    for (const q of L) { if (q.lat && Math.abs(lat) + vy / 2 > q.lat) continue; const c = q.boite; if (c && (lon - vx * 0.42 < c[0] || lon + vx * 0.42 > c[2] || lat - vy * 0.42 < c[1] || lat + vy * 0.42 > c[3])) continue; const k = niveau(q); if (k >= q.min) { n = q; z = k; } }
    return { n, z, vx, vy };
  }
  /** La caméra va descendre ici : on demande les images tout de suite, elles seront là à l'arrivée. */
  prevoir(id: string, lon: number, lat: number, alt: number, tan: number, asp: number, H: number, base: number, now: number) {
    const L = NAPPES[id]; if (!L || (this.panne.get(id) ?? 0) > now) return; const { n, z } = this.choix(L, lon, lat, 1 + alt, alt, tan, asp, H);
    const p = this.pans[this.dessus]; if (z < n.min || large(n, z) < base * 1.4 || (p.id === id && p.n === n && p.z === z && Math.abs(((((lon + 180) / 360 - p.b.x) % 1 + 1) % 1) * p.b.z - 0.5) < 0.15 && Math.abs(((90 - lat) / 180 - p.b.y) * p.b.w - 0.5) < 0.15)) return; this.lance(id, n, z, lon, lat, base);
  }
  private tour = 0;
  /** Prochaine étape d'une visite : ses tuiles, le centre d'abord, attendent en réserve sans gêner celles que l'on regarde. */
  annonce(id: string, lon: number, lat: number, alt: number, tan: number, asp: number, H: number, now: number) {
    const L = NAPPES[id]; if (!L || (this.panne.get(id) ?? 0) > now) return; const { n, z, vx, vy } = this.choix(L, lon, lat, 1 + alt, alt, tan, asp, H); if (z < n.min) return;
    const [C, R] = [Math.round(large(n, z) / n.px), Math.round(large(n, z) / 2 / n.px)]; const pas = n.deg / 2 ** z; const [nx, ny] = [this.W / n.px, this.H / n.px];
    const [cx, cy] = [(lon + 180) / pas, (90 - lat) / pas]; const x0 = Math.round(cx - nx / 2); const y0 = Math.max(0, Math.min(R - ny, Math.round(cy - ny / 2))); const l: [number, string][] = [];
    for (let j = y0; j < y0 + ny; j++) for (let i = x0; i < x0 + nx; i++) { const [dx, dy] = [i + 0.5 - cx, j + 0.5 - cy]; if (Math.abs(dx) < vx / pas / 2 + 1 && Math.abs(dy) < vy / pas / 2 + 1) l.push([Math.hypot(dx, dy), n.url(z, (((i + (n.zero ? C / 2 : 0)) % C) + C) % C, j)]); }
    l.sort((a, b) => a[0] - b[0]); const moi = ++this.tour; let k = 0;
    const suite = (): void => { if (moi !== this.tour || k >= l.length) return; const url = l[k++][1]; if (RESERVE.has(url)) return suite(); const p = demande(url, { priority: 'low' } as RequestInit); range(url, p); p.then(suite, () => { RESERVE.delete(url); suite(); }); };
    for (let q = 0; q < 4; q++) suite();
  }
  /** Vrai si toutes les images de la vue sont là. */
  get calme() { return !this.en; }
  private cadre(c: Charge) { const l = large(c.n, c.z); return new T.Vector4((c.x0 * c.n.px) / l, (c.y0 * c.n.px * 2) / l, l / this.W, l / 2 / this.H); }
  private lance(id: string, n: Nappe, z: number, lon: number, lat: number, base: number) {
    // Une image à peine commencée laisse sa place ; l'ancienne reste dessous en attendant.
    const garde = !this.en || this.en.reste < this.en.nx * this.en.ny * 0.5; this.en?.stop.abort(); this.en = null;
    const l = large(n, z); const [nx, ny] = [this.W / n.px, this.H / n.px]; const [C, R] = [Math.round(l / n.px), Math.round(l / 2 / n.px)];
    const x0 = Math.round((((lon + 180) / 360) * l) / n.px - nx / 2); const y0 = Math.max(0, Math.min(R - ny, Math.round((((90 - lat) / 180) * l) / 2 / n.px - ny / 2)));
    const pan = this.pans[garde ? 1 - this.dessus : this.dessus];
    if (!pan.t) { const t = new T.FramebufferTexture(this.W, this.H); t.colorSpace = T.NoColorSpace; t.flipY = false; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 16; pan.t = t; this.r.initTexture(t); t.generateMipmaps = false; }
    this.efface(pan.t); if (pan.a?.image.width !== nx || pan.a.image.height !== ny) { pan.a?.dispose(); pan.a = new T.DataTexture(new Uint8Array(nx * ny), nx, ny, T.RedFormat); pan.a.magFilter = pan.a.minFilter = T.LinearFilter; } (pan.a.image.data as unknown as Uint8Array).fill(0); pan.a.needsUpdate = true; pan.vit = false;
    this.tour++; const c: Charge = { id, n, z, x0, y0, nx, ny, pan, reste: nx * ny, rates: 0, pret: [], neuf: [], stop: new AbortController() }; this.en = c;
    pan.b.copy(this.cadre(c)); pan.id = id; pan.z = z; pan.n = n; pan.fin = n.boite ? large(n, n.max) : 0; pan.k.set(1, Math.max(1, Math.log2(l / base) + 2), 2); this.dessus = this.pans.indexOf(pan);
    // Le centre d'abord.
    const cases: [number, number][] = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) cases.push([i, j]);
    cases.sort((a, b) => Math.hypot(a[0] - nx / 2 + 0.5, a[1] - ny / 2 + 0.5) - Math.hypot(b[0] - nx / 2 + 0.5, b[1] - ny / 2 + 0.5));
    let k = 0; const suite = () => { if (k < cases.length && !c.stop.signal.aborted) charge(cases[k++], 0); };
    const pas = n.deg / 2 ** z;
    const charge = ([i, j]: [number, number], essai: number) => {
      // Hors de sa boîte, une mosaïque locale n'a rien : inutile de le demander.
      if (n.boite) { const [o, s] = [(x0 + i) * pas - 180, 90 - (y0 + j + 1) * pas]; if (o > n.boite[2] || o + pas < n.boite[0] || s > n.boite[3] || s + pas < n.boite[1]) { c.pret.push({ im: null, i, j }); return suite(); } }
      prendre(n.url(z, (((x0 + i + (n.zero ? C / 2 : 0)) % C) + C) % C, y0 + j), c.stop.signal).then((q) => (n.bandes ? comble(q) : createImageBitmap(q, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }))).then((im) => { if (this.en === c) c.pret.push({ im, i, j }); else im.close(); suite(); }, () => { if (c.stop.signal.aborted) return; if (!essai && n.file) return void window.setTimeout(() => charge([i, j], 1), 350); if (this.en === c) { c.rates++; c.pret.push({ im: null, i, j }); } suite(); });
    };
    for (let q = n.file ?? cases.length; q > 0; q--) suite();
  }
  /** Deux tuiles par image au plus vont sur la carte graphique, puis chacune apparaît en fondu. */
  avance(dt: number, now: number) {
    const c = this.en;
    if (c) {
      for (let q = 0; q < 2 && c.pret.length; q++) {
        const { im, i, j } = c.pret.shift()!; c.reste--; if (!im) continue; const src = new T.Texture(im); src.flipY = false;
        this.r.copyTextureToTexture(src, c.pan.t!, null, new T.Vector2(i * c.n.px, j * c.n.px)); im.close(); c.neuf.push(j * c.nx + i);
      }
      if (c.neuf.length && (!c.reste || now - this.mip > 140)) {
        this.mip = now; const gl = this.r.getContext() as WebGL2RenderingContext; this.r.state.bindTexture(gl.TEXTURE_2D, this.brute(c.pan.t!)); gl.generateMipmap(gl.TEXTURE_2D);
        const d = c.pan.a!.image.data as unknown as Uint8Array; for (const k of c.neuf) d[k] = 1; c.neuf.length = 0; c.pan.vit = true;
      }
      if (!c.reste) { this.en = null; if (c.rates > (c.nx * c.ny) / 2) { this.panne.set(c.id, now + 60_000); c.pan.id = ''; c.pan.z = -1; c.pan.k.set(0, 0, 0); } }
    }
    for (const p of this.pans) if (p.vit) { const d = p.a!.image.data as unknown as Uint8Array; p.vit = false; for (let k = 0; k < d.length; k++) if (d[k] && d[k] < 255) { d[k] = Math.min(255, d[k] + Math.max(1, (dt / 0.6) * 255)); p.vit = true; } p.a!.needsUpdate = true; }
  }
  private brute(t: T.Texture) { return (this.r.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture; }
  /** Vide une nappe avant de la remplir ailleurs. */
  private efface(t: T.Texture) {
    const gl = this.r.getContext() as WebGL2RenderingContext; this.cadreGl ??= gl.createFramebuffer(); const s = this.r.state as unknown as { bindFramebuffer(a: number, b: WebGLFramebuffer | null): void }; const avant = this.r.getRenderTarget();
    s.bindFramebuffer(gl.FRAMEBUFFER, this.cadreGl); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.brute(t), 0); gl.colorMask(true, true, true, true); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); s.bindFramebuffer(gl.FRAMEBUFFER, null); this.r.setRenderTarget(avant);
  }
  private lache() { this.en?.stop.abort(); this.en = null; for (const p of this.pans) { p.id = ''; p.z = -1; p.k.set(0, 0, 0); } }
  /** On s'éloigne : plus rien n'est dessiné, ni chargé. */
  quitte() { this.centre = null; if (!this.lui) return; const u = this.lui; this.lui = null; u.uDa.value = u.uDb.value = null; u.uKa.value = u.uKb.value = RIEN; this.lache(); }
  /** Vrai tant qu'une nappe arrive ou apparaît : l'image doit continuer à se rafraîchir. */
  get active() { return !!this.en || this.pans.some((p) => p.vit); }
  dispose() { this.quitte(); this.pans.forEach((p) => { p.t?.dispose(); p.a?.dispose(); }); }
}
const D2 = Math.PI / 180;
/** Uniformes à prévoir sur la surface d'un astre. */
export const nappeU = () => ({ uDa: { value: null }, uDb: { value: null }, uAa: { value: null }, uAb: { value: null }, uBa: { value: new T.Vector4() }, uBb: { value: new T.Vector4() }, uKa: { value: RIEN }, uKb: { value: RIEN }, uTxM: { value: 1 }, uTrou: { value: 0 }, uVif: { value: 1 }, uNu: { value: 1 } });
