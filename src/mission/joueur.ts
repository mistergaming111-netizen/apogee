import * as T from 'three';
import { finesse } from '../lib/confort';
import type { Ware } from '../lib/look';
import { jetF, jetV } from './decollage';
import { grille, metalTuyere, Trousse, tuyere } from './finitions';
import { bande, damier, jette, maille, mots, ogive, peau, reflets } from './modeles';

/** La fusée du joueur en vraie 3D, avec sa peinture, son carburant et son écusson. Une unité vaut un mètre, le bas du corps à zéro. */
export interface Tenue { paint: Ware; flame: Ware; patch: Ware; /** Le dessin de l'écusson, en SVG. */ svg: string; /** Niveaux : coiffe, réservoir, moteur, propulseurs, ailettes. */ lv: number[] }
const PI = Math.PI; const METAUX: Record<string, [number, number]> = { 'paint:or': [0.92, 0.26], 'paint:cuivre': [0.92, 0.3] };
const tour = (p: [number, number][], n = 96) => new T.LatheGeometry(p.map(([r, y]) => new T.Vector2(r, y)), n);
/** Le SVG d'un écusson, devenu image. */
const image = (svg: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"').replace(/ class="[^"]*"/g, ''))}`; });
/** Une tôle peinte, vernie comme une carrosserie, ou en métal poli pour l'or et le cuivre. */
function tole(c: string, d: number, h: number, id: string, dessin?: Parameters<typeof peau>[3] extends infer P ? (P extends { dessin?: infer D } ? D : never) : never, plus: Omit<NonNullable<Parameters<typeof peau>[3]>, 'dessin'> = {}) {
  const [met, rug] = METAUX[id] ?? [0.04, 0.44]; const m = peau(c, d, h, { dessin, rug, met, sale: 0.05, ...plus }); const v = new T.MeshPhysicalMaterial({ map: m.map, bumpMap: m.bumpMap, bumpScale: 1.1, roughnessMap: m.roughnessMap, roughness: 1, metalness: met, clearcoat: met > 0.5 ? 0.15 : 0.55, clearcoatRoughness: 0.32 }); m.dispose(); return v;
}
export interface Joueur { o: T.Group; haut: number; large: number; R: number; h1: number; feux: T.ShaderMaterial[] }
export async function fusee(q: Tenue): Promise<Joueur> {
  const [cap, tank, eng, boost, fin] = q.lv.map((n) => Math.min(8, n)); const [a, b] = q.paint.colors; const id = q.paint.id; const o = new T.Group(); const ecu = await image(q.svg);
  const R = 1.5 + tank * 0.05; const Rc = R + 0.2 + cap * 0.05; const h1 = 11.4 + tank * 0.7; const h2 = 3.4 + cap * 0.2; const nez = 4.8 + cap * 0.3; const y2 = h1 + 0.9; const y3 = y2 + h2 + 0.5; const haut = y3 + 1.4 + nez;
  const noir = new T.MeshStandardMaterial({ color: '#191b1f', roughness: 0.62, metalness: 0.25 }); const alu = new T.MeshStandardMaterial({ color: '#a9aeb5', roughness: 0.36, metalness: 0.85 }); const titane = new T.MeshStandardMaterial({ color: '#7d766d', roughness: 0.42, metalness: 0.9 }); const clair = new T.MeshStandardMaterial({ color: '#d9dadb', roughness: 0.55, metalness: 0.12 });
  // Premier étage : réservoirs, large bande peinte, écusson au-dessus du nom.
  const m1 = tole(a, R * 2, h1, id, (g, w, H, m) => {
    if (id === 'paint:damier') { damier(g, w, H, m, h1 * 0.76, h1 * 0.84, 8); damier(g, w, H, m, h1 * 0.84, h1 * 0.92, 8, 1); damier(g, w, H, m, h1 * 0.02, h1 * 0.09, 8); } else { bande(g, w, H, m, h1 * 0.76, h1 * 0.92, b); bande(g, w, H, m, h1 * 0.735, h1 * 0.747, b); bande(g, w, H, m, h1 * 0.015, h1 * 0.085, b); }
    mots(g, w, H, m, 'APOGÉE', R * 0.52, h1 * 0.16, id === 'paint:prune' ? '#efe6d2' : b);
    if (ecu) for (const u of [0.5, 0, 1]) { const t = R * 1.25 * m; const x = (u + 0) * w; g.drawImage(ecu, x - (t * (w / (PI * 2 * R * m))) / 2, H - h1 * 0.66 * m - t / 2, t * (w / (PI * 2 * R * m)), t); }
  }, { suie: h1 * 0.2, givre: [[h1 * 0.42, h1 * 0.7]] });
  o.add(maille(tour([[R, 0], [R, h1]]), m1)); const k = new Trousse(o);
  for (const y of [0.05, h1 * 0.34, h1 * 0.72, h1 - 0.02]) k.bride(alu, R, y, 0.045);
  // Jupe des moteurs et inter-étage : noirs, à lisses.
  k.met(noir, tour([[R * 0.98, -0.75], [R + 0.03, -0.7], [R + 0.02, 0]]), new T.CircleGeometry(R * 0.98, 48).rotateX(PI / 2).translate(0, -0.72, 0), tour([[R, h1], [R + 0.012, h1 + 0.03], [R + 0.012, y2 - 0.03], [R, y2]])).lisses(noir, R, h1 + 0.08, y2 - 0.08, 44, 0.045).lisses(noir, R, -0.66, -0.06, 44, 0.045).bride(alu, R, y2, 0.045);
  k.conduite(clair, alu, R, 0.7, h1 * 0.7, 1.15, 0.075).conduite(alu, alu, R, 0.7, h1 * 0.9, 1.42, 0.04).conduite(clair, alu, R, 0.7, h1 * 0.7, -1.95, 0.075); k.bosses(noir, R, h1 * 0.71, [0.62, 2.6, -2.2], 0.22, 0.36).fusees(clair, titane, R, h1 + 0.45, [0.8, 2.4, -0.8, -2.4], 0.42, 0.13);
  // Second étage, anneau de charge utile, coiffe en deux moitiés.
  o.add(maille(tour([[R, 0], [R, h2]]).translate(0, y2, 0), tole(a, R * 2, h2, id, (g, w, H, m) => bande(g, w, H, m, h2 * 0.82, h2 * 0.92, b), { givre: [[0.4, h2 * 0.7]] }))); k.bride(alu, R, y2 + h2, 0.045).conduite(clair, alu, R, y2 + 0.4, y2 + h2 - 0.5, 1.15, 0.06).fusees(clair, titane, R, y2 + 0.5, [0.5, 2.1, -1, -2.7], 0.3, 0.1);
  k.met(noir, tour([[R, y2 + h2], [Rc, y3]])); const hc = 1.4 + nez; const coif = tole(a, Rc * 2, hc, id, (g, w, H, m) => { bande(g, w, H, m, 0.22, 0.62, b); g.fillStyle = 'rgb(0 0 0 / .5)'; for (const u of [0.25, 0.75]) g.fillRect(u * w - 1.5, 0, 3, H); });
  const pts: [number, number][] = [[Rc, 0], [Rc, 1.4], ...ogive(Rc, 1.4, nez).slice(1)]; const gc = tour(pts, 96); { const p = gc.attributes.position; const uv = gc.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, p.getY(i) / hc); } o.add(maille(gc.translate(0, y3, 0), coif)); k.bride(alu, Rc, y3 + 0.03, 0.04).bosses(noir, Rc, y3 + 1, [0.9, -2.2], 0.16, 0.16);
  // Grilles de guidage : elles grandissent avec leur niveau.
  if (fin > 0) { const t = 0.85 + fin * 0.09; for (let i = 0; i < 4; i++) { const w = PI / 4 + (i * PI) / 2; const g = grille(t, t * 1.1, 0.16, t / 5).rotateZ(PI / 2).rotateX(0).translate(0, 0, 0); g.rotateY(w - PI / 2); const r = R + t * 0.62; k.met(titane, g.translate(Math.sin(w) * r, h1 - 0.75, Math.cos(w) * r)); k.bosses(noir, R, h1 - 0.75, [w], 0.4, 0.44, 0.26); } }
  // Moteurs : un, cinq ou neuf selon le niveau.
  const cloche = metalTuyere(false); const jets: [number, number, number, number][] = []; const met = (x: number, z: number, r: number, y = -1.05) => { const h = r * 2.5; const e = tuyere(x, y - h * 0.8, z, r, h, true); o.add(...e.bell.map((g) => maille(g, cloche))); k.met(titane, ...e.pump); jets.push([x, y - h * 0.8, z, r]); };
  const n = eng >= 6 ? 8 : eng >= 3 ? 4 : 0; const r = (n === 8 ? 0.36 : n ? 0.5 : 0.8) + eng * 0.012; met(0, 0, r); for (let i = 0; i < n; i++) { const w = ((i + 0.5) / n) * PI * 2; const d = R - r * 1.02; met(Math.sin(w) * d, Math.cos(w) * d, r); }
  // Propulseurs d'appoint.
  let large = Rc; if (boost > 0) { const rb = 0.72 + boost * 0.045; const hb = 6 + boost * 0.85; const mb = tole(a, rb * 2, hb, id, (g, w, H, m) => { bande(g, w, H, m, hb * 0.8, hb * 0.9, b); bande(g, w, H, m, hb * 0.03, hb * 0.07, b); }, { suie: hb * 0.22 }); const mc = tole(b, rb * 2, rb * 2.8, id); large = R + rb * 2 + 0.2;
    for (const s of [-1, 1]) { const x = s * (R + rb + 0.16); o.add(maille(tour([[rb, 0], [rb, hb]], 64).translate(x, -0.2, 0), mb), maille(tour([...ogive(rb, 0, rb * 2.8)], 64).translate(x, hb - 0.2, 0), mc)); k.met(noir, tour([[rb * 0.92, -0.45], [rb + 0.03, -0.4], [rb + 0.02, 0]], 48).translate(x, -0.2, 0)); for (const y of [0.9, hb * 0.86]) for (const z of [-0.35, 0.35]) k.met(alu, new T.CylinderGeometry(0.06, 0.06, rb * 1.1 + 0.3, 10).rotateZ(PI / 2).translate(s * (R + 0.1), y, z)); for (const y of [0.02, hb * 0.33, hb * 0.66, hb]) { const c = new T.TorusGeometry(rb + 0.015, 0.03, 8, 64).rotateX(PI / 2).translate(x, y - 0.2, 0); k.met(alu, c); } met(x, 0, rb * 0.72, -0.7); }
  }
  k.fin();
  // Le jet : la même flamme que celle du décollage, aux couleurs du carburant.
  const [f0, f1, f2] = q.flame.colors; const lin = (c: string) => new T.Color(c); const feux = jets.map(([x, y, z, rj]) => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, /* La toile est transparente : la flamme ajoute sa lumière sans jamais noircir ce qui est derrière. */ blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, side: T.DoubleSide, uniforms: { uR: { value: rj * 0.92 }, uL: { value: rj * 15 }, uVide: { value: 0 }, uT: { value: 0 }, uA: { value: lin(f0) }, uB: { value: lin(f1) }, uC: { value: lin(f2 ?? f1).multiplyScalar(f2 ? 1 : 0.6) }, uK: { value: n && Math.abs(x) < R ? 0.24 : 0.46 }, uGraine: { value: x * 3 + z }, uDia: { value: 1 } }, vertexShader: jetV, fragmentShader: jetF }); const g = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 40, 60, true), m); g.position.set(x, y, z); g.frustumCulled = false; g.renderOrder = 3; o.add(g); return m; });
  return { o, haut, large, R, h1, feux };
}
/** Un studio noir : une grande lampe douce, un filet froid derrière, et la lueur du moteur par-dessous. */
function studio(r: T.WebGLRenderer) {
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.95; r.setClearColor(0, 0); const s = new T.Scene(); s.environment = reflets(r, '#7f95b3', '#15171d'); s.environmentIntensity = 0.55;
  const c = new T.DirectionalLight('#fff1df', 3.4); c.position.set(-6, 5, 7); const f = new T.DirectionalLight('#86aaff', 2.6); f.position.set(8, 3, -6); s.add(c, f); return { s, c, f };
}
/** Broderie : des fils serrés, inclinés selon la couleur, et un gros liseré tout autour. */
function ecusson(i: HTMLImageElement | null, b: string) {
  const N = 512; const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d')!; g.fillStyle = b; g.fillRect(0, 0, N, N); if (i) g.drawImage(i, 0, 0, N, N); const d = g.getImageData(0, 0, N, N); const h = document.createElement('canvas'); h.width = h.height = N; const gh = h.getContext('2d')!; const e = gh.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; const l = d.data[k] * 0.3 + d.data[k + 1] * 0.59 + d.data[k + 2] * 0.11; const w = l > 128 ? x * 0.8 + y * 0.6 : x * 0.6 - y * 0.8; const fil = 0.5 + 0.5 * Math.sin(w * 1.05); const brin = 0.5 + 0.5 * Math.sin((l > 128 ? x * 0.6 - y * 0.8 : x * 0.8 + y * 0.6) * 0.16 + Math.floor(w / 6) * 2.4); const v = 60 + fil * 90 + brin * 30 + (l > 128 ? 50 : 0); e.data[k] = e.data[k + 1] = e.data[k + 2] = v; e.data[k + 3] = 255; const o = 0.72 + fil * 0.3 + brin * 0.08; for (let c = 0; c < 3; c++) d.data[k + c] = Math.min(255, d.data[k + c] * o); }
  g.putImageData(d, 0, 0); gh.putImageData(e, 0, 0); const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; const bump = new T.CanvasTexture(h); map.anisotropy = bump.anisotropy = 8; const o = new T.Group();
  const m = new T.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 3, roughness: 0.7, sheen: 0.8, sheenRoughness: 0.4, sheenColor: new T.Color('#ffffff') }); const disque = new T.CircleGeometry(1, 96); o.add(new T.Mesh(disque, m)); const fil = new T.MeshPhysicalMaterial({ color: b, roughness: 0.6, sheen: 1, sheenRoughness: 0.4 }); const un = new T.CapsuleGeometry(0.024, 0.1, 4, 8).rotateZ(PI / 2); const I = new T.InstancedMesh(un, fil, 190); const q = new T.Object3D(); for (let i2 = 0; i2 < 190; i2++) { const w = (i2 / 190) * PI * 2; q.position.set(Math.cos(w) * 0.985, Math.sin(w) * 0.985, 0.02); q.rotation.set(0, 0, w + 0.16); q.updateMatrix(); I.setMatrixAt(i2, q.matrix); } o.add(I); return o;
}
/** Un petit monde cratérisé, éclairé par la lumière en vente. */
function monde() {
  const [w, h] = [1024, 512]; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!; g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); let s = 7; const al = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 620; i++) { const r = 1.6 + al() ** 6 * 46; const [x, y] = [al() * w, h * 0.06 + al() * h * 0.88]; for (const dx of [-w, 0, w]) { const c = g.createRadialGradient(x + dx, y, 0, x + dx, y, r); c.addColorStop(0, 'rgb(88 88 88 / .4)'); c.addColorStop(0.62, 'rgb(92 92 92 / .4)'); c.addColorStop(0.82, 'rgb(176 176 176 / .45)'); c.addColorStop(1, 'rgb(128 128 128 / 0)'); g.fillStyle = c; g.fillRect(x + dx - r, y - r, r * 2, r * 2); } }
  const bump = new T.CanvasTexture(cv); bump.wrapS = T.RepeatWrapping; return new T.Mesh(new T.SphereGeometry(1, 96, 64), new T.MeshStandardMaterial({ color: '#d6d0c6', map: bump, bumpMap: bump, bumpScale: 4, roughness: 0.96 }));
}
const garde: Record<string, string> = {}; export const portrait = (id: string) => garde[id];
/** Photographie chaque objet en vente, l'un après l'autre, puis rend la carte graphique. */
export async function catalogue(l: Ware[], de: (w: Ware) => Omit<Tenue, 'svg'>, svg: (id: string) => string, pret: () => void, vivant: () => boolean) {
  const reste = l.filter((w) => !garde[w.id]); if (!reste.length) return; const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(480, 330, false); /* Fond plein : une flamme n'a pas d'opacité, elle disparaîtrait d'une image transparente. */ const fond = new T.Color(); const { s, c, f } = studio(r); const cam = new T.PerspectiveCamera(20, 480 / 330, 0.1, 400);
  try { for (const w of reste) {
    if (!vivant()) return; let o: T.Object3D; c.color.set('#fff1df'); f.color.set('#86aaff'); c.position.set(-6, 5, 7); f.position.set(8, 3, -6); s.environmentIntensity = 0.55;
    if (w.kind === 'patch') { o = ecusson(await image(svg(w.id)), w.colors[1]); o.rotation.set(-0.12, 0.3, 0.03); cam.position.set(0, 0, 6.5); cam.lookAt(0, 0, 0); c.position.set(-7, 5, 4); }
    else if (w.kind === 'theme') { o = monde(); o.rotation.set(0.25, 1.1, 0.2); o.position.set(0.45, -0.5, 0); cam.position.set(0, 0, 6); cam.lookAt(0, 0, 0); c.color.set(w.colors[1]); c.position.set(-7, 5, 2.5); f.color.set(w.colors[2]); f.position.set(6, -1, -5); s.environmentIntensity = 0.02; }
    else { const t = de(w); const q = await fusee({ ...t, svg: svg(t.patch.id) }); o = q.o; for (const m of q.feux) { m.uniforms.uT.value = 3.1; m.uniforms.uK.value *= w.kind === 'flame' ? 1 : 0; } o.rotation.y = -0.3;
      if (w.kind === 'paint') { cam.position.set(-7, q.h1 * 0.86, 27); cam.lookAt(0.2, q.h1 * 0.79, 0); cam.up.set(0.5, 1, 0); cam.lookAt(0.2, q.h1 * 0.79, 0); } else { cam.position.set(-9, -1.5, 32); cam.up.set(0.75, 1, 0); cam.lookAt(-0.9, -4.1, 0); } }
    s.add(o); fond.set(w.kind === 'theme' ? w.colors[0] : '#0e1521'); s.background = fond; r.render(s, cam); cam.up.set(0, 1, 0); garde[w.id] = r.domElement.toDataURL('image/webp', 0.9); s.remove(o); jette(o); pret(); await new Promise((k) => setTimeout(k, 0));
  } } finally { s.environment?.dispose(); r.dispose(); r.forceContextLoss(); }
}
/** La fusée du joueur sur son présentoir : elle tourne seule, ou sous la souris. */
export class Presentoir {
  private r: T.WebGLRenderer; private s: T.Scene; private cam = new T.PerspectiveCamera(20, 1, 0.5, 600); private j: Joueur | null = null; private lueur = new T.PointLight('#ffb060', 0, 0, 1.6); private boite = [0, 0]; private tour = 0; private n = 0; private t = 0; mort = false; yaw = -0.45; tenu = false;
  constructor(private cv: HTMLCanvasElement) { this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); this.s = studio(this.r).s; this.s.add(this.lueur); }
  async montre(q: Tenue) { const n = ++this.n; const j = await fusee(q); if (this.mort || n !== this.n) return jette(j.o); if (this.j) { this.s.remove(this.j.o); jette(this.j.o); this.tour = 1; } this.j = j; this.s.add(j.o); this.lueur.color.set(q.flame.colors[1]); this.lueur.position.set(0, -5, 0); }
  dessine(dt: number) {
    const { j, cam, cv } = this; const [w, h] = [cv.clientWidth, cv.clientHeight]; if (!j || !w || !h) return; if (this.boite[0] !== w || this.boite[1] !== h) { this.boite = [w, h]; this.r.setPixelRatio(finesse(1.75)); this.r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    this.t += dt; if (!this.tenu) this.yaw += dt * 0.2; this.tour = Math.max(0, this.tour - dt * 1.4); j.o.rotation.y = this.yaw + this.tour ** 2 * 2.4; for (const m of j.feux) m.uniforms.uT.value = this.t; this.lueur.intensity = 60 + Math.sin(this.t * 23) * 6 + Math.sin(this.t * 37) * 5;
    const bas = -12; const H = j.haut - bas; const t = Math.tan((10 * PI) / 180); const d = Math.max((H * 1.04) / 2 / t, (j.large * 2.3 * h) / w / 2 / t); const cy = (j.haut + bas) / 2; cam.position.set(0, cy + d * 0.06, d); cam.lookAt(0, cy, 0); this.r.render(this.s, cam);
  }
  fin() { this.mort = true; if (this.j) { this.s.remove(this.j.o); jette(this.j.o); } this.j = null; this.s.environment?.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
