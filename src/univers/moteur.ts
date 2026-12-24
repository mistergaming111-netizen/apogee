import * as T from 'three';
import { srcOf } from '../components/Astro';
import { AL } from '../lib/astres';
import { etoiles, teinte } from '../lib/etoiles';
import { AU_KM, dayOf, orbit, state, type BodyId } from '../lib/orbites';
import { DISC, PHOTO, photoUrl } from '../lib/photos';
import { closest, LIEU, LIEUX, start, type Lieu } from './lieux';
import * as N from './nuanceurs';

type V = [number, number, number];
/** Repère galactique : x vers le centre, y dans le sens de rotation, z vers le nord. */
const G = [[-0.0548755604, 0.4941094279, -0.867666149], [-0.8734370902, -0.44482963, -0.1980763734], [-0.4838350155, 0.7469822445, 0.4559837762]];
const axe = (i: number): V => equ(G[0][i], G[1][i], G[2][i]);
const D2 = Math.PI / 180;
const EPS = 23.4392911 * D2;
/** Écliptique → repère de l'écran : le nord en haut. */
const ecl = (x: number, y: number, z: number): V => [x, z, -y];
/** Équatorial → repère de l'écran. */
const equ = (x: number, y: number, z: number): V => ecl(x, Math.cos(EPS) * y + Math.sin(EPS) * z, Math.cos(EPS) * z - Math.sin(EPS) * y);
const sky = (ra: number, de: number, d: number): V => equ(d * Math.cos(de) * Math.cos(ra), d * Math.cos(de) * Math.sin(ra), d * Math.sin(de));
/** Pôle et rotation de chaque monde, valeurs de l'Union astronomique internationale. */
const POLE: Record<string, [number, number, number, number]> = {
  soleil: [286.13, 63.87, 84.176, 14.1844], mercure: [281.0097, 61.4143, 329.5469, 6.1385025], venus: [272.76, 67.16, 160.2, -1.4813688], terre: [0, 90, 190.147, 360.9856235], mars: [317.68143, 52.8865, 176.63, 350.89198226],
  jupiter: [268.0566, 64.4953, 284.95, 870.536], saturne: [40.589, 83.537, 38.9, 810.7939024], uranus: [257.311, -15.175, 203.81, -501.1600928], neptune: [299.36, 43.46, 253.18, 536.3128492], lune: [269.9949, 66.5392, 38.3213, 13.17635815],
};
const W = 'https://upload.wikimedia.org/wikipedia/commons/';
const TEX = (p: string) => `${W}${p.slice(0, 5)}Solarsystemscope_texture_2k_${p.slice(5)}`;
const MAP: Record<string, string> = { mercure: '9/92/mercury.jpg', venus: '6/63/venus_atmosphere.jpg', terre: 'c/c3/earth_daymap.jpg', lune: '2/26/moon.jpg', mars: '4/46/mars.jpg', jupiter: 'b/be/jupiter.jpg', saturne: 'e/ea/saturn.jpg', uranus: '9/95/uranus.jpg', neptune: '1/1e/neptune.jpg' };
const TINT: Record<string, number> = { mercure: 0x8d8478, venus: 0xd9c190, terre: 0x35548c, lune: 0x8a8885, mars: 0xb1623c, jupiter: 0xc4a586, saturne: 0xcfb98a, uranus: 0x9fd0d8, neptune: 0x4a6fd0 };
const RIM: Record<string, V> = { terre: [0.3, 0.55, 1], venus: [0.7, 0.58, 0.32], mars: [0.4, 0.22, 0.13], uranus: [0.25, 0.42, 0.45], neptune: [0.16, 0.3, 0.62], jupiter: [0.16, 0.12, 0.09], saturne: [0.16, 0.13, 0.08] };
const PLAN = new T.PlaneGeometry(2, 2);
const add = { blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true } as const;
interface Obj { l: Lieu; mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; halo?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; air?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; ring?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; asked: boolean }
export interface Etat { focus: string; D: number; day: number; earth: number; wide: number; flying: boolean }

/**
 * L'espace entier dans un seul repère : à chaque image, tout est recentré sur la cible et divisé par la distance de la caméra.
 * On passe ainsi d'un astéroïde à l'Univers observable sans perdre de précision.
 */
export class Moteur {
  D: number; day = dayOf(Date.now()); speed = 1; yaw = 0.6; pitch = 0.32; focus: Lieu;
  labels = new Map<string, HTMLElement>();
  onState: (e: Etat) => void = () => undefined;
  onArrive: (id: string) => void = () => undefined;
  private want: number; private vy = 0; private vp = 0;
  private r: T.WebGLRenderer; private scene = new T.Scene(); private cam = new T.PerspectiveCamera(46, 1, 0.01, 1e12);
  private sky = new T.Group(); private objs = new Map<string, Obj>(); private lines: { o: T.LineLoop; b: BodyId; u: Record<string, T.IUniform> }[] = [];
  private stars?: T.Points<T.BufferGeometry, T.ShaderMaterial>; private milky: T.Points<T.BufferGeometry, T.ShaderMaterial>[] = []; private gal?: T.Points<T.BufferGeometry, T.ShaderMaterial>; private dots: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private ciel?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; private carte?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private cmb?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private hole: { scene: T.Scene; m: T.ShaderMaterial; rt: T.WebGLRenderTarget; copy: T.Scene; cube: T.WebGLCubeRenderTarget; cc: T.CubeCamera; made: string } | null = null;
  private fixed = new Map<string, V>(); private pos = new Map<string, V>(); private clock = 0; private last = 0; private raf = 0; private n = 0; private slow = 0; private ratio: number; private dead = false; private hole01 = 0;
  private fly: { a: V; from: Lieu; d0: number; d1: number; bump: number; cum: number[]; t: number; T: number; y0: number; y1: number; p0: number; p1: number } | null = null;
  private shift: V = [0, 0, 0];
  constructor(private cv: HTMLCanvasElement, at: string) {
    this.focus = LIEU[at] ?? LIEU.terre;
    this.D = this.want = start(this.focus) * 1.6;
    this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    this.r.outputColorSpace = T.LinearSRGBColorSpace;
    this.r.autoClear = true;
    this.ratio = Math.min(1.5, window.devicePixelRatio || 1);
    for (const l of LIEUX) if (l.sky) { const [a, d, k] = l.sky; this.fixed.set(l.id, sky(a * D2, d * D2, k * AL)); }
    this.fixed.set('soleil', [0, 0, 0]); this.fixed.set('fond', [0, 0, 0]);
    for (const l of LIEUX) this.make(l);
    this.face(this.focus);
    const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => this.makeMilky(im); im.onerror = () => this.makeMilky(null); im.src = `${W}thumb/8/82/Milky_Way_Galaxy.jpg/${window.innerWidth > 900 ? 1280 : 960}px-Milky_Way_Galaxy.jpg`;
    this.tex(`${W}thumb/6/60/ESO_-_Milky_Way.jpg/${window.innerWidth > 900 ? 3840 : 1920}px-ESO_-_Milky_Way.jpg`, (t) => {
      const u = { uMap: { value: t }, uFade: { value: 0 }, uA: { value: new T.Vector3(...axe(0)) }, uB: { value: new T.Vector3(...axe(1)) }, uC: { value: new T.Vector3(...axe(2)) } };
      t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter;
      this.ciel = new T.Mesh(new T.SphereGeometry(1, 48, 24), new T.ShaderMaterial({ ...add, side: T.BackSide, uniforms: u, vertexShader: N.cielV, fragmentShader: N.cielF })); this.ciel.frustumCulled = false; this.ciel.renderOrder = -5; this.sky.add(this.ciel); if (this.hole) this.hole.made = '';
    });
    this.scene.add(this.sky);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(LIEUX.length * 3), 3)); g.setAttribute('aC', new T.BufferAttribute(new Float32Array(LIEUX.length * 3), 3)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e30);
    this.dots = new T.Points(g, new T.ShaderMaterial({ ...add, uniforms: { uPx: { value: 1 } }, vertexShader: 'attribute vec3 aC;uniform float uPx;varying vec3 vC;varying float vA;void main(){vC=aC;vA=length(aC)>0.?1.:0.;gl_PointSize=5.*uPx;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: N.pointF }));
    this.dots.frustumCulled = false; this.dots.renderOrder = 6; this.scene.add(this.dots);
    for (const b of ['mercure', 'venus', 'terre', 'mars', 'ceres', 'jupiter', 'saturne', 'uranus', 'neptune', 'pluton'] as BodyId[]) {
      const pts = orbit(b, this.day, 360); const a = new Float32Array(pts.length * 3); pts.forEach((p, i) => a.set(ecl(p[0], p[1], p[2]), i * 3));
      const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(a, 3));
      const u = { uOff: { value: new T.Vector3() }, uK: { value: 1 }, uC: { value: new T.Color(b === 'terre' ? 0x5c8ae0 : TINT[b] ?? 0x8893a5) }, uFade: { value: 0 } };
      const o = new T.LineLoop(ge, new T.ShaderMaterial({ ...add, uniforms: u, vertexShader: N.traitV, fragmentShader: N.traitF })); o.frustumCulled = false; o.renderOrder = 2; this.scene.add(o); this.lines.push({ o, b, u });
    }
    void this.load();
    this.resize();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }
  /* ---------- Fabrication ---------- */
  private tex(url: string, on: (t: T.Texture) => void) { new T.TextureLoader().setCrossOrigin('anonymous').load(url, (t) => { if (this.dead) return t.dispose(); t.colorSpace = T.NoColorSpace; t.anisotropy = 4; on(t); }); }
  private make(l: Lieu) {
    if (l.forme === 'galaxie' || l.forme === 'rien') return;
    const sphere = (seg = 64) => new T.SphereGeometry(1, seg, seg / 2);
    if (l.forme === 'fond') { const m = new T.Mesh(sphere(64), new T.ShaderMaterial({ ...add, side: T.BackSide, uniforms: { uMap: { value: null }, uFade: { value: 0 } }, vertexShader: 'varying vec3 vN;void main(){vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: N.fondF })); m.renderOrder = -2; m.visible = false; m.frustumCulled = false; this.scene.add(m); this.cmb = m; return; }
    if (l.forme === 'trou') return;
    const o: Partial<Obj> = { l, asked: false };
    if (l.forme === 'planete') {
      o.mesh = new T.Mesh(sphere(96), new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { uMap: { value: null }, uNight: { value: null }, uCloud: { value: null }, uSun: { value: new T.Vector3(1, 0, 0) }, uRim: { value: new T.Vector3(...(RIM[l.id] ?? [0, 0, 0])) }, uTint: { value: new T.Color(TINT[l.id]) }, uEarth: { value: 0 }, uReady: { value: 0 }, uT: { value: 0 }, uRing: { value: l.id === 'saturne' ? 1 : 0 }, uR: { value: 1 }, uC: { value: new T.Vector3() }, uPole: { value: new T.Vector3(0, 1, 0) } }, vertexShader: N.planeteV, fragmentShader: N.planeteF }));
      if (['terre', 'venus', 'mars'].includes(l.id)) { o.air = new T.Mesh(o.mesh.geometry, new T.ShaderMaterial({ ...add, side: T.BackSide, uniforms: { uSun: o.mesh.material.uniforms.uSun, uRim: o.mesh.material.uniforms.uRim }, vertexShader: N.planeteV, fragmentShader: N.airF })); this.scene.add(o.air); }
      if (l.id === 'saturne') { o.ring = new T.Mesh(new T.RingGeometry(1.2, 2.3, 160, 1), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { uMap: { value: null }, uSun: o.mesh.material.uniforms.uSun, uC: o.mesh.material.uniforms.uC, uR: o.mesh.material.uniforms.uR, uReady: { value: 0 } }, vertexShader: N.anneauV, fragmentShader: N.anneauF })); this.scene.add(o.ring); }
    } else if (l.forme === 'etoile') {
      const c = teinte(l.t > 12_000 ? -0.3 : l.t > 9000 ? -0.05 : l.t > 7000 ? 0.25 : l.t > 5400 ? 0.62 : l.t > 4100 ? 1.2 : l.t > 2500 ? 1.75 : 2.2).map((x) => (x / 255) ** 1.25) as V;
      const cool = l.t < 4200 && l.r > 1e7 ? 1 : 0;
      o.mesh = new T.Mesh(sphere(64), new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { uC: { value: new T.Vector3(...c) }, uT: { value: 0 }, uCool: { value: cool } }, vertexShader: N.planeteV, fragmentShader: N.soleilF }));
      o.halo = new T.Mesh(PLAN, new T.ShaderMaterial({ ...add, uniforms: { uC: { value: new T.Vector3(...c) }, uI: { value: 0.75 }, uE: { value: 0.2 }, uS: { value: 1 } }, vertexShader: N.quadV, fragmentShader: N.haloF })); o.halo.frustumCulled = false; this.scene.add(o.halo);
    } else if (l.forme === 'disque') {
      const d = DISC[l.id] ?? [0.5, 0.5, 0.5]; const p = PHOTO[l.id];
      o.mesh = new T.Mesh(PLAN, new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { uMap: { value: null }, uFade: { value: p.w / p.h }, uD: { value: new T.Vector3(d[0], d[1], d[2]) }, uS: { value: 1 } }, vertexShader: N.quadV, fragmentShader: N.disqueF }));
    } else o.mesh = new T.Mesh(PLAN, new T.ShaderMaterial({ ...add, uniforms: { uMap: { value: null }, uFade: { value: 0 }, uAsp: { value: new T.Vector2(1, 1) }, uS: { value: 1 } }, vertexShader: N.quadV, fragmentShader: N.imageF }));
    o.mesh!.frustumCulled = false; o.mesh!.visible = false;
    this.scene.add(o.mesh!);
    this.objs.set(l.id, o as Obj);
  }
  /** Les textures n'arrivent que lorsqu'on s'approche. */
  private ask(o: Obj) {
    if (o.asked) return;
    o.asked = true;
    const u = o.mesh.material.uniforms;
    if (o.l.forme === 'planete') {
      this.tex(TEX(MAP[o.l.id]), (t) => { t.wrapS = T.RepeatWrapping; u.uMap.value = t; u.uReady.value = 1; });
      if (o.l.id === 'terre') { this.tex(TEX('2/2f/earth_nightmap.jpg'), (n) => { u.uNight.value = n; this.tex(TEX('e/ed/earth_clouds.jpg'), (c) => { c.wrapS = T.RepeatWrapping; u.uCloud.value = c; u.uEarth.value = 1; }); }); }
      if (o.ring) { const q = o.ring.material.uniforms; this.tex(TEX('7/7d/saturn_ring_alpha.png'), (t) => { q.uMap.value = t; q.uReady.value = 1; }); }
    } else if (o.l.forme === 'disque') this.tex(photoUrl(o.l.id, 960), (t) => { u.uMap.value = t; });
    else if (o.l.forme === 'image') this.tex(srcOf(o.l.id, 960), (t) => { const i = t.image as HTMLImageElement; const a = i.naturalWidth / i.naturalHeight; u.uAsp.value.set(Math.min(1, a), Math.min(1, 1 / a)).multiplyScalar(1.25); u.uMap.value = t; });
  }
  private points(n: number, attrs: Record<string, [Float32Array, number]>, vert: string, frag: string, u: Record<string, T.IUniform>) {
    const g = new T.BufferGeometry();
    for (const [k, [a, s]] of Object.entries(attrs)) g.setAttribute(k, new T.BufferAttribute(a, s));
    g.setDrawRange(0, n);
    const p = new T.Points(g, new T.ShaderMaterial({ ...add, uniforms: { uOff: { value: new T.Vector3() }, uCam: { value: new T.Vector3() }, uK: { value: 1 }, uPx: { value: 1 }, uFade: { value: 0 }, uH: { value: 800 }, ...u }, vertexShader: vert, fragmentShader: frag }));
    p.frustumCulled = false; this.sky.add(p); return p;
  }
  private async load() {
    try {
      const s = await etoiles();
      if (this.dead) return;
      const [p, m, c] = [new Float32Array(s.n * 3), new Float32Array(s.n), new Float32Array(s.n * 3)];
      for (let i = 0; i < s.n; i++) { p.set(sky(s.ra[i], s.de[i], s.d[i]), i * 3); m[i] = s.m[i] - 5 * Math.log10(s.d[i] / 32.6156); c.set(teinte(s.bv[i]).map((x) => (x / 255) ** 1.4), i * 3); }
      // Les étoiles de la liste prennent leur place exacte dans le catalogue.
      for (const l of LIEUX) if (l.rayon === 'etoiles' && l.sky) { const [a, d] = [l.sky[0] * D2, l.sky[1] * D2]; for (let i = 0; i < 1600; i++) if (Math.abs(s.de[i] - d) < 0.004 && Math.abs(s.ra[i] - a) * Math.cos(d) < 0.004) { const q = this.fixed.get(l.id)!; p.set(q.map((x) => x / AL), i * 3); m[i] = s.m[i] - 5 * Math.log10(l.sky[2] / 32.6156); break; } }
      this.stars = this.points(s.n, { position: [p, 3], aM: [m, 1], aC: [c, 3] }, N.etoilesV, N.pointF, {});
      if (this.hole) this.hole.made = '';
    } catch { /* Sans réseau, le reste fonctionne. */ }
    try {
      const v = new DataView(await (await fetch('./data/galaxies.bin')).arrayBuffer());
      if (this.dead) return;
      const n = Math.floor(v.byteLength / 7);
      const [p, m, c] = [new Float32Array(n * 3), new Float32Array(n), new Float32Array(n * 3)];
      for (let i = 0; i < n; i++) { const o = i * 7; const f = 3.26156 / 90; p.set(equ(v.getInt16(o, true) * f, v.getInt16(o + 2, true) * f, v.getInt16(o + 4, true) * f), i * 3); const k = v.getUint8(o + 6) / 255; m[i] = k; const h = Math.abs(Math.sin(i * 127.1) * 43758.5) % 1; c.set(h > 0.55 ? [1, 0.8 + h * 0.1, 0.62] : [0.68, 0.8, 1], i * 3); }
      this.gal = this.points(n, { position: [p, 3], aL: [m, 1], aC: [c, 3] }, N.galaxiesV, N.pointF, {});
    } catch { /* idem */ }
    this.tex(srcOf('fond', 1920), (t) => { if (this.cmb) this.cmb.material.uniforms.uMap.value = t; });
  }
  /** Modèle de la Voie lactée : barre centrale, quatre bras, disque mince. Le Soleil est à 26 700 années-lumière du centre. */
  private makeMilky(im: HTMLImageElement | null) {
    if (this.dead) return;
    let q = 7; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
    const put = (x: number, y: number, z: number) => equ(G[0][0] * x + G[0][1] * y + G[0][2] * z, G[1][0] * x + G[1][1] * y + G[1][2] * z, G[2][0] * x + G[2][1] * y + G[2][2] * z);
    const S0 = 26_700;
    const P = Math.tan(12.8 * D2);
    // Avec la carte de la NASA, chaque point est tiré au sort selon la lumière de la carte à cet endroit.
    const M = 135_000; const K = 256; let px: Uint8ClampedArray | null = null;
    if (im) { try { const c = document.createElement('canvas'); c.width = c.height = K; const g = c.getContext('2d')!; g.drawImage(im, 0, 0, K, K); px = g.getImageData(0, 0, K, K).data; } catch { px = null; } }
    const lot = (n: number, cloud: boolean) => {
      const [p, s, c, l] = [new Float32Array(n * 3), new Float32Array(n), new Float32Array(n * 3), new Float32Array(n)];
      for (let i = 0; i < n; i++) {
        const k = rnd(); let x: number, y: number, z: number, col: V, lum = cloud ? 0.02 : 0.2, size = cloud ? 2600 + rnd() * 2600 : 90 + rnd() * 150;
        if (px) {
          let i4 = 0; let b = 0; let a = 0; let e = 0;
          for (let t = 0; t < 60; t++) { a = rnd(); e = rnd(); i4 = (Math.floor(e * K) * K + Math.floor(a * K)) * 4; b = (px[i4] + px[i4 + 1] + px[i4 + 2]) / 765; if (Math.hypot(a - 0.5, e - 0.5) < 0.47 && rnd() < b ** 1.7 * 1.6) break; }
          x = (0.5 - e) * M; y = (0.5 - a) * M; const R = Math.hypot(x, y); z = gauss() * (260 + 2100 * Math.exp(-((R / 7500) ** 2)));
          const mx = Math.max(px[i4], px[i4 + 1], px[i4 + 2], 1); col = [(px[i4] / mx) ** 1.7, (px[i4 + 1] / mx) ** 1.7, (px[i4 + 2] / mx) ** 1.7]; lum *= 0.5 + b;
          if (cloud) size = 1300 + rnd() * 1900;
        } else if (k < (cloud ? 0.26 : 0.2)) { const a = gauss() * 6200; const b = gauss() * 2500; const t = 27 * D2; x = a * Math.cos(t) - b * Math.sin(t); y = a * Math.sin(t) + b * Math.cos(t); z = gauss() * 1700; col = [1, 0.78, 0.5]; lum *= cloud ? 1.5 : 1.2; }
        else {
          const R = 9000 + (-Math.log(1 - rnd() * 0.965)) * 11_500; const arm = k > (cloud ? 0.4 : 0.44);
          let th = rnd() * 6.2832; if (arm) th = Math.log(R / 33_000) / P + Math.floor(rnd() * 4) * 1.5708 + (gauss() * 1500) / R + gauss() * 0.07; 
          x = R * Math.cos(th); y = -R * Math.sin(th); z = gauss() * (arm ? 260 : 620) * (1 + R / 60_000);
          const h = rnd(); col = arm ? (h > 0.9 ? [1, 0.42, 0.55] : [0.62, 0.76, 1]) : [1, 0.86, 0.68]; lum *= arm ? 1 : 0.62; if (R > 48_000) lum *= 0.5; if (arm && !cloud && h > 0.97) size *= 2.2;
        }
        // Le Soleil est en (−26 700, 0) vu du centre : on recentre sur lui.
        p.set(put(x + S0, y, z), i * 3); s[i] = size; c.set(col, i * 3); l[i] = lum;
      }
      return this.points(n, { position: [p, 3], aS: [s, 1], aC: [c, 3], aL: [l, 1] }, N.lacteeV, N.nuageF, {});
    };
    this.milky = [lot(9000, true), lot(52_000, false)];
    if (im && px) {
      const t = new T.Texture(im); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true;
      const g = new T.PlaneGeometry(1, 1, 24, 24); const uv = g.attributes.uv; const p = g.attributes.position;
      for (let i = 0; i < uv.count; i++) p.setXYZ(i, ...put(S0 + (uv.getY(i) - 0.5) * M, (0.5 - uv.getX(i)) * M, 0));
      g.setAttribute('aU', uv);
      this.carte = new T.Mesh(g, new T.ShaderMaterial({ ...add, side: T.DoubleSide, uniforms: { uMap: { value: t }, uOff: { value: new T.Vector3() }, uK: { value: 1 }, uFade: { value: 0 }, uC: { value: new T.Vector3(...axe(2)) } }, vertexShader: N.carteV, fragmentShader: N.carteF })); this.carte.frustumCulled = false; this.carte.renderOrder = -1; this.sky.add(this.carte);
    }
    if (this.hole) this.hole.made = '';
  }
  /* ---------- Positions ---------- */
  private at(l: Lieu): V {
    const f = this.fixed.get(l.id);
    if (f) return f;
    const c = this.pos.get(l.id);
    if (c) return c;
    let v: V;
    if (l.body) { const r = state(l.body, this.day).r; v = ecl(r[0] * AU_KM, r[1] * AU_KM, r[2] * AU_KM); }
    else { const [b, a, l0, n] = l.moon!; const p = this.at(LIEU[b]); const w = ((l0 + n * this.day) % 360) * D2; let q = ecl(Math.cos(w) * a, Math.sin(w) * a, 0); if (l.id === 'lune') q = ecl(Math.cos(w) * a, Math.sin(w) * a, Math.sin(w - (125.04 - 0.05295 * this.day) * D2) * a * 0.0898); if (b === 'saturne') { const t = new T.Vector3(Math.cos(w) * a, 0, -Math.sin(w) * a).applyMatrix4(this.spin('saturne', false)); q = [t.x, t.y, t.z]; } v = [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; }
    this.pos.set(l.id, v);
    return v;
  }
  private spin(id: string, turn = true) {
    const [a, d, w0, w1] = POLE[id];
    const M = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
    const R = new T.Matrix4();
    return M.clone().multiply(R.makeRotationX(-EPS)).multiply(new T.Matrix4().makeRotationZ((a + 90) * D2)).multiply(new T.Matrix4().makeRotationX((90 - d) * D2)).multiply(new T.Matrix4().makeRotationZ(turn ? ((w0 + w1 * this.day) % 360) * D2 : 0)).multiply(M.clone().invert());
  }
  /* ---------- Commandes ---------- */
  drag(dx: number, dy: number) { this.vy = -dx * 0.0052; this.vp = dy * 0.0046; this.yaw += this.vy; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + this.vp)); }
  zoom(k: number) { this.setD(this.want * k); }
  setD(d: number) { if (this.fly) return; this.want = Math.max(closest(this.focus), Math.min(1.9e11 * AL, d)); }
  get target() { return this.want; }
  /** Angle d'arrivée : du côté éclairé, avec un peu de nuit pour le relief. */
  private view(l: Lieu): [number, number] | null {
    if (l.forme !== 'planete' && !l.moon) return null;
    const p = this.at(l); return [Math.atan2(-p[2], -p[0]) + 0.8, l.id === 'saturne' ? 0.42 : 0.2];
  }
  private face(l: Lieu) { const v = this.view(l); if (v) [this.yaw, this.pitch] = v; }
  go(id: string, d?: number, slow = 1) {
    const l = LIEU[id];
    if (!l) return;
    const a = this.here();
    const b = this.at(l);
    const gap = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const [d0, d1] = [Math.log(this.D), Math.log(d ?? start(l))];
    const bump = gap > 0 ? Math.max(0, Math.log(gap * 1.25) - Math.max(d0, d1)) : 0;
    // Le déplacement se fait surtout quand on est haut : la vitesse apparente reste constante.
    const cum = [0];
    for (let i = 1; i <= 200; i++) { const t = (i - 0.5) / 200; cum.push(cum[i - 1] + Math.exp(this.log(t, d0, d1, bump) - Math.max(d0, d1) - bump)); }
    for (let i = 0; i <= 200; i++) cum[i] /= cum[200];
    const v = this.view(l) ?? [this.yaw, l.forme === 'galaxie' ? this.pitch : Math.max(-0.35, Math.min(l.forme === 'trou' ? 0.24 : 0.35, this.pitch))];
    const turn = Math.atan2(Math.sin(v[0] - this.yaw), Math.cos(v[0] - this.yaw));
    this.vy = this.vp = 0;
    this.fly = { y0: this.yaw, y1: this.yaw + turn, p0: this.pitch, p1: v[1], a, from: this.focus, d0, d1, bump, cum, t: 0, T: slow * Math.min(9, 2.2 + (Math.abs(d1 - d0) + bump * 2) * 0.13) };
    this.focus = l;
    if (this.hole) this.hole.made = '';
  }
  private log(t: number, d0: number, d1: number, bump: number) { const e = t * t * (3 - 2 * t); return d0 + (d1 - d0) * e + bump * Math.sin(Math.PI * t) ** 1.2; }
  /** Point visé, en km. */
  private here(): V { const b = this.at(this.focus); return [b[0] + this.shift[0], b[1] + this.shift[1], b[2] + this.shift[2]]; }
  resize = () => { const w = this.cv.clientWidth || 1; const h = this.cv.clientHeight || 1; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 62 : 46; this.cam.updateProjectionMatrix(); this.hole?.rt.setSize(Math.round(w * this.ratio * 0.62), Math.round(h * this.ratio * 0.62)); };
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.scene.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); const k = m.material as T.ShaderMaterial | undefined; if (k?.uniforms) { for (const u of Object.values(k.uniforms)) (u.value as T.Texture | null)?.isTexture && (u.value as T.Texture).dispose(); k.dispose(); } }); this.hole?.rt.dispose(); this.hole?.cube.dispose(); this.r.dispose(); }
  /* ---------- Boucle ---------- */
  private loop = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden) { this.last = now; return; }
    const dt = Math.min(0.06, (now - this.last) / 1000);
    // Si l'ordinateur peine, on réduit la finesse plutôt que la fluidité.
    if (now - this.last > 30 && now - this.last < 400) { if (++this.slow > 45 && this.ratio > 0.75) { this.ratio *= 0.82; this.slow = 0; this.resize(); } } else this.slow = Math.max(0, this.slow - 0.5);
    this.last = now;
    this.clock += dt;
    this.day += (dt * this.speed) / 86_400;
    this.pos.clear();
    if (this.fly) {
      const f = this.fly; f.t = Math.min(1, f.t + dt / f.T);
      this.D = Math.exp(this.log(f.t, f.d0, f.d1, f.bump));
      const i = f.t * 200; const k = Math.floor(i); const s = f.t >= 1 ? 1 : f.cum[k] + (f.cum[Math.min(200, k + 1)] - f.cum[k]) * (i - k);
      const b = this.at(this.focus); this.shift = s >= 1 ? [0, 0, 0] : [(f.a[0] - b[0]) * (1 - s), (f.a[1] - b[1]) * (1 - s), (f.a[2] - b[2]) * (1 - s)];
      this.want = this.D;
      if (!this.held) { const e = f.t * f.t * (3 - 2 * f.t); this.yaw = f.y0 + (f.y1 - f.y0) * e; this.pitch = f.p0 + (f.p1 - f.p0) * e; }
      if (f.t >= 1) { this.fly = null; this.shift = [0, 0, 0]; this.onArrive(this.focus.id); }
    } else this.D *= Math.exp(Math.log(this.want / this.D) * Math.min(1, dt * 7));
    if (!this.held && !this.fly) { this.yaw += this.vy; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + this.vp)); this.vy *= 0.92; this.vp *= 0.92; this.yaw += dt * 0.006; }
    this.draw();
    if (++this.n % 12 === 0) { const e = this.at(LIEU.terre); const h = this.here(); this.onState({ focus: this.focus.id, D: this.D, day: this.day, earth: Math.hypot(h[0] - e[0], h[1] - e[1], h[2] - e[2]), wide: this.D * 2 * Math.tan((this.cam.fov * D2) / 2) * this.cam.aspect, flying: !!this.fly }); }
  };
  held = false;
  private layer(p: T.Points<T.BufferGeometry, T.ShaderMaterial>, f: V, unit: number, dir: T.Vector3, fade: number, h = this.cv.clientHeight / 0.85) {
    const u = p.material.uniforms; p.visible = fade > 0.004; if (!p.visible) return;
    u.uOff.value.set(-f[0] / unit, -f[1] / unit, -f[2] / unit); u.uK.value = unit / this.D; u.uCam.value.copy(dir).multiplyScalar(this.D / unit); u.uPx.value = this.ratio; u.uFade.value = fade; u.uH.value = h;
  }
  private draw() {
    const { D, cam } = this;
    const f = this.here();
    const dir = new T.Vector3(Math.cos(this.pitch) * Math.cos(this.yaw), Math.sin(this.pitch), Math.cos(this.pitch) * Math.sin(this.yaw));
    cam.position.copy(dir); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    const H = this.cv.clientHeight; const Wd = this.cv.clientWidth;
    const tan = Math.tan((cam.fov * D2) / 2);
    const out = Math.hypot(...f) / AL; const d = D / AL;
    const step = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (Math.log(x) - Math.log(a)) / (Math.log(b) - Math.log(a)))); return t * t * (3 - 2 * t); };
    if (this.stars) this.layer(this.stars, f, AL, dir, (1 - step(3e4, 3e5, d)) * (1 - step(3e4, 3e5, out)), Math.min(4.5, 1.5 * Math.log10(1 + d / 8)));
    const inside = Math.max(d, 1);
    // Près du Soleil, la vraie photo du ciel ; dehors, la carte en relief.
    const near = this.ciel ? (1 - step(60, 4e3, d)) * (1 - step(4e3, 1.6e4, Math.max(1, out))) : 0;
    if (this.ciel) { this.ciel.visible = near > 0.01; this.ciel.material.uniforms.uFade.value = near * 0.72; }
    const away = (1 - step(4e6, 6e7, Math.max(d, out * 0.4))) * step(4e3, 5e4, inside);
    if (this.carte) { const u = this.carte.material.uniforms; this.carte.visible = away > 0.01; u.uOff.value.set(-f[0] / AL, -f[1] / AL, -f[2] / AL); u.uK.value = AL / D; u.uFade.value = away; }
    this.milky.forEach((m, i) => this.layer(m, f, AL, dir, (1 - near) * (0.42 + 0.58 * step(2e3, 4e4, inside)) * (1 - step(4e6, 6e7, Math.max(d, out * 0.4))) * (i ? 1 : 0.9)));
    if (this.gal) this.layer(this.gal, f, 1e6 * AL, dir, Math.max(step(2e5, 6e6, d), out > 1e6 ? 0.85 : 0) * (1 - 0.35 * step(5e9, 6e10, d)));
    for (const { b, u } of this.lines) { const au = AU_KM; u.uOff.value.set(-f[0] / au, -f[1] / au, -f[2] / au); u.uK.value = au / D; u.uFade.value = 0.95 * step(4e6, 6e7, D) * (1 - step(6e10, 9e11, D)) * (b === 'ceres' || b === 'pluton' ? 0.45 : 1); }
    for (const { o, u } of this.lines) o.visible = u.uFade.value > 0.01 && out < 0.05;
    if (this.cmb) { const k = step(1.2e10, 6e10, d); this.cmb.visible = k > 0.01 && !!this.cmb.material.uniforms.uMap.value; const R = (4.65e10 * AL) / D; this.cmb.scale.setScalar(R); this.cmb.position.set(-f[0] / D, -f[1] / D, -f[2] / D); this.cmb.material.uniforms.uFade.value = k * 0.62; }
    // Mondes, étoiles et images.
    const v = new T.Vector3(); const sun = this.at(LIEU.soleil);
    const dp = this.dots.geometry.attributes.position as T.BufferAttribute; const dc = this.dots.geometry.attributes.aC as T.BufferAttribute;
    const spots: { l: Lieu; x: number; y: number; px: number; w: number; far: number }[] = [];
    LIEUX.forEach((l, i) => {
      const p = this.at(l); const rel = Math.hypot(p[0] - f[0], p[1] - f[1], p[2] - f[2]);
      v.set((p[0] - f[0]) / D, (p[1] - f[1]) / D, (p[2] - f[2]) / D);
      const away = v.distanceTo(cam.position); const px = ((l.r / D / away / tan) * H) / 2;
      const o = this.objs.get(l.id);
      dc.setXYZ(i, 0, 0, 0);
      if (o) {
        const solid = l.forme !== 'image';
        const show = px > (solid ? 0.9 : 2.5);
        if (px > 3 || l === this.focus) this.ask(o);
        const ready = l.forme === 'planete' || l.forme === 'etoile' || !!o.mesh.material.uniforms.uMap.value;
        o.mesh.visible = show && ready;
        const order = 10 + Math.max(0, 1000 - Math.log(away + 1e-9) * 20);
        if (o.halo) { const hs = Math.max((l.r / D) * 7, (away * tan * (l.id === 'soleil' ? 34 : 22) * 2) / H); o.halo.visible = l.id === 'soleil' ? out < 0.4 && d < 0.05 : px > 0.7 || l === this.focus; o.halo.position.copy(v); o.halo.material.uniforms.uS.value = hs; o.halo.material.uniforms.uE.value = Math.min(0.9, l.r / D / hs); o.halo.renderOrder = order - 1; }
        if (o.mesh.visible) {
          const u = o.mesh.material.uniforms; const s = l.r / D;
          o.mesh.position.copy(v); o.mesh.renderOrder = order;
          if (l.forme === 'planete') {
            u.uSun.value.set(sun[0] - p[0], sun[1] - p[1], sun[2] - p[2]).normalize(); u.uT.value = this.clock; u.uC.value.copy(v); u.uR.value = s;
            const m = this.spin(l.id); o.mesh.quaternion.setFromRotationMatrix(m); o.mesh.scale.setScalar(s); u.uPole.value.set(0, 1, 0).applyMatrix4(m);
            if (o.air) { o.air.visible = px > 8; o.air.position.copy(v); o.air.quaternion.copy(o.mesh.quaternion); o.air.scale.setScalar(s * (l.id === 'terre' ? 1.045 : 1.03)); o.air.renderOrder = order - 0.5; }
            if (o.ring) { o.ring.visible = true; o.ring.position.copy(v); o.ring.scale.setScalar(s); o.ring.quaternion.copy(o.mesh.quaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2)); o.ring.renderOrder = order + 0.5; }
          } else if (l.forme === 'etoile') { u.uT.value = this.clock; o.mesh.scale.setScalar(s); }
          else { u.uS.value = s * (l.forme === 'image' ? 1.15 : 1); if (l.forme === 'image') u.uFade.value = Math.min(1, (px - 2.5) / 14) * 1.05 * (l === this.focus ? 1 : 1 - step(3e2, 2e4, Math.max(1, rel / D))); }
        } else { if (o.air) o.air.visible = false; if (o.ring) o.ring.visible = false; }
        if (!o.mesh.visible && solid && l.rayon === 'sys' && l.body && D < 4e10 && out < 0.1) { const c = new T.Color(TINT[l.id] ?? 0xbfb8ae); dp.setXYZ(i, v.x, v.y, v.z); dc.setXYZ(i, c.r + 0.25, c.g + 0.25, c.b + 0.25); }
      }
      if (l.id === 'soleil' && d > 3e3 && d < 4e5) { dp.setXYZ(i, v.x, v.y, v.z); dc.setXYZ(i, 1, 0.95, 0.6); }
      if (l.forme === 'trou' && rel < D * 6 && (l !== this.focus || D > l.r * 900)) { dp.setXYZ(i, v.x, v.y, v.z); dc.setXYZ(i, 1, 0.75, 0.45); }
      // Étiquettes : seulement ce qui a un sens à cette échelle.
      if (l.forme !== 'fond' && (l === this.focus || (rel < D * 2.6 && rel > D * 0.045 && !(l.id === 'soleil' && d > 3)) || (l.id === 'soleil' && d > 3 && d < 4e5))) {
        const q = v.clone().project(cam);
        if (q.z < 1 && Math.abs(q.x) < 1.02 && Math.abs(q.y) < 1.02 && v.clone().sub(cam.position).dot(dir) < 0) spots.push({ l, x: (q.x * 0.5 + 0.5) * Wd, y: (0.5 - q.y * 0.5) * H, px, far: away, w: l === this.focus ? 1e9 : l.id === 'soleil' ? 1e8 : l.body && l.forme === 'planete' ? 1e7 : l.r });
      }
    });
    dp.needsUpdate = true; dc.needsUpdate = true; this.dots.material.uniforms.uPx.value = this.ratio;
    if (this.n % 2 === 0) this.tags(spots, Wd, H);
    // Trou noir.
    const l = this.focus; const rs = D / l.r;
    if (l.forme === 'trou' && rs < 900 && Math.hypot(...this.shift) < D * 0.02) this.warp(l, rs, dir, tan, out); else { this.hole01 = 0; this.r.render(this.scene, cam); }
  }
  private warp(l: Lieu, rs: number, dir: T.Vector3, tan: number, out: number) {
    if (!this.hole) {
      const cube = new T.WebGLCubeRenderTarget(768); const rt = new T.WebGLRenderTarget(8, 8, { depthBuffer: false });
      const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uCam: { value: new T.Vector3() }, uX: { value: new T.Vector3() }, uY: { value: new T.Vector3() }, uZ: { value: new T.Vector3() }, uF: { value: new T.Vector2() }, uT: { value: 0 }, uHot: { value: 1 }, uBlue: { value: 0 }, uReal: { value: 1 }, uFade: { value: 1 }, uSky: { value: cube.texture } }, vertexShader: N.trouV, fragmentShader: N.trouF });
      const s = new T.Scene(); const q = new T.Mesh(PLAN, m); q.frustumCulled = false; s.add(q);
      const c = new T.Scene(); const w = new T.Mesh(PLAN, new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uMap: { value: rt.texture } }, vertexShader: N.trouV, fragmentShader: N.copieF })); w.frustumCulled = false; c.add(w);
      this.hole = { scene: s, m, rt, copy: c, cube, cc: new T.CubeCamera(0.01, 1e12, cube), made: '' };
      this.resize();
    }
    const h = this.hole; const u = h.m.uniforms;
    u.uReal.value = out < 2e5 ? 1 : 0;
    if (u.uReal.value && h.made !== l.id && this.stars) {
      // Le vrai ciel, vu de cet endroit, gardé en mémoire pour être dévié ensuite.
      h.made = l.id;
      const hide = this.scene.children.filter((o) => o !== this.sky && o.visible); hide.forEach((o) => (o.visible = false));
      if (this.carte) this.carte.visible = false;
      for (const p of [this.stars, ...this.milky]) { p.material.uniforms.uCam.value.set(0, 0, 0); p.material.uniforms.uPx.value = 1; p.material.uniforms.uH.value = p === this.stars ? 0 : 384; }
      h.cc.position.set(0, 0, 0); h.cc.update(this.r, this.scene); hide.forEach((o) => (o.visible = true));
    }
    this.hole01 = Math.min(1, this.hole01 + 0.03);
    const e = this.cam.matrixWorld.elements;
    u.uX.value.set(e[0], e[1], e[2]); u.uY.value.set(e[4], e[5], e[6]); u.uZ.value.set(e[8], e[9], e[10]); u.uF.value.set(tan * this.cam.aspect, tan);
    u.uCam.value.copy(dir).multiplyScalar(rs); u.uT.value = this.clock; u.uHot.value = l.hot![0]; u.uBlue.value = l.hot![1]; u.uFade.value = 0.25 + 0.75 * this.hole01;
    this.r.setRenderTarget(h.rt); this.r.render(h.scene, this.cam); this.r.setRenderTarget(null); this.r.render(h.copy, this.cam);
  }
  /** Place les noms sans qu'ils se chevauchent, les plus importants d'abord. */
  private tags(list: { l: Lieu; x: number; y: number; px: number; w: number; far: number }[], W0: number, H: number) {
    const taken: [number, number, number, number][] = []; const seen = new Set<string>();
    list.sort((a, b) => b.w - a.w);
    const big = list.find((s) => s.l === this.focus && ['planete', 'etoile', 'disque'].includes(s.l.forme));
    for (const s of list) {
      const el = this.labels.get(s.l.id); if (!el) continue;
      const w = s.l.name.length * 8.4 + 22; const y = s.y + Math.min(H * 0.36, s.px * (s.l.id === 'saturne' ? 1.3 : 1.06)) + 6; const x = s.x;
      if (s.px > H * 0.42 || (s.l === this.focus && (s.px > 46 || s.l.forme === 'trou' || s.l.forme === 'galaxie'))) continue;
      if (big && s !== big && s.far > big.far && Math.hypot(s.x - big.x, s.y - big.y) < big.px) continue;
      const b: [number, number, number, number] = [x - w / 2, y, x + w / 2, y + 26];
      if (b[0] < -40 || b[2] > W0 + 40 || y > H - 20 || taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1])) continue;
      taken.push(b); seen.add(s.l.id); if (taken.length > 26) break;
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateX(-50%)`; el.style.visibility = 'visible';
    }
    for (const [id, el] of this.labels) if (!seen.has(id)) el.style.visibility = 'hidden';
  }
}
