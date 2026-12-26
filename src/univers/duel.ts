import * as T from 'three';
import { depart, GALAXIES, pas, tire, type Duo } from '../lib/rencontre';
import { AJOUT } from './astre3d';
import { Scene3 } from './scene3';

/** Deux galaxies en étoiles, une à une : chacune tombe dans l'attraction des deux halos. Une unité vaut mille années-lumière. */
const PEAU = `attribute vec3 aC; attribute float aS; varying vec3 vC; uniform float uR,uF,uK,uG,uN; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); float d=max(-q.z,.02); float s=aS*uF/d*uG; float px=max(s,1.15*uR); float k=min(1.,(s*s)/(px*px)); vC=aC*uK*max(k,.012); gl_PointSize=min(px,150.*uR); vC*=smoothstep(uN*.2,uN,d); gl_Position=projectionMatrix*q; }`;
const GRAIN = 'precision highp float; varying vec3 vC; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; gl_FragColor=vec4(vC*(1.-r)*(1.-r),1.); }';
const CIBLE = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }'; const FIN = `precision highp float; varying vec2 vU; uniform sampler2D uI,uL; uniform float uE; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } void main(){ vec3 c=texture2D(uI,vU).rgb*uE; vec3 g=texture2D(uL,vU).rgb; float m=max(max(g.r,g.g),g.b); c+=g*m/(m+.05); float l=max(max(c.r,c.g),c.b); c=c/(1.+l*.72); c=mix(c,vec3(1.,.96,.88)*max(max(c.r,c.g),c.b),smoothstep(1.2,6.,l)*.6); gl_FragColor=vec4(pow(c,vec3(1./2.2))+(h(gl_FragCoord.xy)-.5)/255.,1.); }`;
const alea = (g: number) => { let s = g; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
const NORM = [new T.Vector3(0.25, 0.92, 0.3).normalize(), new T.Vector3(-0.58, 0.62, 0.53).normalize()];
export class Duel extends Scene3 {
  duo: Duo = depart(57); cote = 57; n: number; private pos: Float32Array; private vit: Float32Array; private col: Float32Array; private tai: Float32Array; private base: Float32Array; private pts: T.Points<T.BufferGeometry, T.ShaderMaterial>; private cible: T.WebGLRenderTarget; private lueur: T.WebGLRenderTarget; private ecr = new T.Scene(); private fin: T.ShaderMaterial; private fixe = new T.Camera(); private fonds: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  yaw = 0.35; pitch = 0.95; loin = 3600; private zVers = 3600; auto = true; ciel = false; private yc = 0; private pc = 0; fc = 62; /** L'étoile qui porte la Terre. */ private soleil = 0; /** Les bras restent figés tant que l'autre galaxie est loin. */ private libre = false; private tour = 0; readonly nous = new T.Vector3(); readonly centres = [new T.Vector3(), new T.Vector3()]; flambee = 0;
  constructor(cv: HTMLCanvasElement) {
    super(cv); const tel = window.innerWidth < 700; this.n = tel ? 26_000 : 62_000; const n = this.n; this.pos = new Float32Array(n * 3); this.vit = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.tai = new Float32Array(n); this.base = new Float32Array(n * 3);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('aC', new T.BufferAttribute(this.col, 3)); g.setAttribute('aS', new T.BufferAttribute(this.tai, 1)); this.pts = new T.Points(g, new T.ShaderMaterial({ ...AJOUT, depthTest: false, uniforms: { uR: { value: 1 }, uF: { value: 900 }, uK: { value: tel ? 2.1 : 1 }, uG: { value: 1 }, uN: { value: 1.4 } }, vertexShader: PEAU, fragmentShader: GRAIN })); this.pts.frustumCulled = false; this.scene.add(this.pts);
    // Des galaxies lointaines, pour que l'espace ne soit pas vide.
    const r = alea(7); const m = 900; const p = new Float32Array(m * 3); const c = new Float32Array(m * 3); const s = new Float32Array(m); for (let i = 0; i < m; i++) { const [u, a] = [r() * 2 - 1, r() * 6.2832]; const q = Math.sqrt(1 - u * u); p.set([q * Math.cos(a) * 3e4, u * 3e4, q * Math.sin(a) * 3e4], i * 3); const k = 0.16 + 1.6 * r() ** 6; const t = r(); c.set([k, k * (0.8 + 0.15 * t), k * (0.6 + 0.5 * t)], i * 3); s[i] = 26 + 70 * r() ** 5; }
    const f = new T.BufferGeometry(); f.setAttribute('position', new T.BufferAttribute(p, 3)); f.setAttribute('aC', new T.BufferAttribute(c, 3)); f.setAttribute('aS', new T.BufferAttribute(s, 1)); this.fonds = new T.Points(f, (this.pts.material as T.ShaderMaterial).clone()); this.fonds.frustumCulled = false; this.scene.add(this.fonds); this.cam.near = 0.05; this.cam.far = 80_000;
    this.cible = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }); this.lueur = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }); this.fin = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uI: { value: this.cible.texture }, uL: { value: this.lueur.texture }, uE: { value: 1 } }, vertexShader: CIBLE, fragmentShader: FIN }); const e = new T.Mesh(new T.PlaneGeometry(2, 2), this.fin); e.frustumCulled = false; this.ecr.add(e); this.seme(); this.remet(57);
  }
  taille() { super.taille(); const s = this.r.getDrawingBufferSize(new T.Vector2()); this.cible?.setSize(s.x, s.y); this.lueur?.setSize(Math.ceil(s.x / 4), Math.ceil(s.y / 4)); }
  /** Sème les étoiles : bulbe jaune, vieux disque, bras bleus, nuages roses. */
  private seme() {
    const r = alea(11); const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r()); let best = 1e9;
    for (let i = 0; i < this.n; i++) {
      const g = i % 11 < 5 ? 0 : 1; const G = GALAXIES[g]; const t = r(); let [x, y, z] = [0, 0, 0]; let c = [1, 0.8, 0.55]; let k = 1; let s = 1;
      if (t < 0.17) { const q = 5.2 * (G.r / 52) * r() ** 1.7 * 1.6; const [u, a] = [r() * 2 - 1, r() * 6.2832]; const w = Math.sqrt(1 - u * u); [x, y, z] = [q * w * Math.cos(a), q * u * 0.62, q * w * Math.sin(a)]; k = 0.5; s = 1.7; c = [1, 0.76, 0.47]; }
      else { const h = G.r * 0.27; let q = 0; do q = -h * Math.log(Math.max(1e-6, r() * r()) ** 0.72); while (q > G.r * 1.08 || q < 1.5); let a = r() * 6.2832; const bras = t > 0.42; const nb = g ? 2 : 4; if (bras) { const w = Math.log(q / 3) / Math.tan(((g ? 9 : 13) * Math.PI) / 180); a = w + (Math.floor(r() * nb) * 6.2832) / nb + (gauss() * (0.16 + 0.05 * r())) * (nb === 2 ? 1.5 : 1); } y = gauss() * (bras ? 0.32 : 0.8); [x, z] = [q * Math.cos(a), q * Math.sin(a)];
        if (t > 0.955) { c = [1, 0.28, 0.42]; k = 0.95; s = 1.25; } else if (bras) { const v = r(); c = [0.42 + 0.3 * v, 0.6 + 0.2 * v, 1]; k = 0.42 + 0.9 * r() ** 6; s = 1.05 + r() * 0.5; } else { c = [1, 0.8, 0.58]; k = 0.24; s = 2.1; } }
      this.base.set([x, y, z], i * 3); this.col.set(c.map((v) => v * k * 0.5), i * 3); this.tai[i] = s; if (!g && t > 0.17) { const e = Math.abs(Math.hypot(x, z) - 26.7) + Math.abs(y) * 4; if (e < best) { best = e; this.soleil = i; } }
    }
  }
  remet(cote: number) { this.cote = cote; this.duo = depart(cote); this.libre = false; this.tour = 0; this.flambee = 0; this.pose(); this.zVers = this.loin = 3425 * Math.max(1, 1.25 / this.cam.aspect); this.auto = true; this.vise(); }
  private axes(g: number) { const n = NORM[g]; const u = new T.Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize(); return [u, n, new T.Vector3().crossVectors(u, n)] as const; }
  /** Tant que rien ne les dérange, les galaxies tournent d'un bloc, bras compris. */
  private pose() {
    const P = this.pos; const d = this.duo; for (let g = 0; g < 2; g++) { const [u, n, w] = this.axes(g); const a = -this.tour * (g ? 0.72 : 1); const [c, s] = [Math.cos(a), Math.sin(a)]; const o = d.p[g]; for (let i = 0; i < this.n; i++) { if ((i % 11 < 5 ? 0 : 1) !== g) continue; const [x0, y, z0] = [this.base[i * 3], this.base[i * 3 + 1], this.base[i * 3 + 2]]; const [x, z] = [x0 * c - z0 * s, x0 * s + z0 * c]; P[i * 3] = o[0] + u.x * x + n.x * y + w.x * z; P[i * 3 + 1] = o[1] + u.y * x + n.y * y + w.y * z; P[i * 3 + 2] = o[2] + u.z * x + n.z * y + w.z * z; } }
    this.pts.geometry.attributes.position.needsUpdate = true;
  }
  /** Les marées arrivent : chaque étoile reçoit sa vraie vitesse de rotation, puis suit seule. */
  private lache() {
    const d = this.duo; const q = new T.Vector3(); const e = new T.Vector3(); const r = alea(23); for (let i = 0; i < this.n; i++) { const g = i % 11 < 5 ? 0 : 1; const n = NORM[g]; q.set(this.pos[i * 3] - d.p[g][0], this.pos[i * 3 + 1] - d.p[g][1], this.pos[i * 3 + 2] - d.p[g][2]); const l = q.length(); const v = Math.sqrt(-tire(GALAXIES[g], l) * l * l); e.crossVectors(q, n).normalize(); if (Math.hypot(this.base[i * 3], this.base[i * 3 + 2]) < 7) e.addScaledVector(new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5), 1.2).normalize(); const b = 0.045 * v; this.vit[i * 3] = d.v[g][0] + e.x * v + (r() - 0.5) * b; this.vit[i * 3 + 1] = d.v[g][1] + e.y * v + (r() - 0.5) * b; this.vit[i * 3 + 2] = d.v[g][2] + e.z * v + (r() - 0.5) * b; } this.libre = true;
  }
  /** Fait passer du temps, en millions d'années. */
  passe(my: number) {
    const d = this.duo; let reste = my; const [A, B] = GALAXIES; const [P, V, n] = [this.pos, this.vit, this.n];
    while (reste > 1e-6) {
      const h = Math.min(reste, this.libre && this.ecart() < 300 ? 3 : 6); reste -= h; const e0 = this.ecart(); pas(d, h); if (!this.libre) { this.tour += h * 0.0075; if (e0 < 420) { this.pose(); this.lache(); } continue; }
      const [a, b] = d.p; for (let i = 0; i < n; i++) { const j = i * 3; const [x, y, z] = [P[j], P[j + 1], P[j + 2]]; const [ax, ay, az] = [a[0] - x, a[1] - y, a[2] - z]; const [bx, by, bz] = [b[0] - x, b[1] - y, b[2] - z]; const [ra, rb] = [Math.sqrt(ax * ax + ay * ay + az * az + 1), Math.sqrt(bx * bx + by * by + bz * bz + 1)]; const [ka, kb] = [-tire(A, ra) * h, -tire(B, rb) * h]; V[j] += ax * ka + bx * kb; V[j + 1] += ay * ka + by * kb; V[j + 2] += az * ka + bz * kb; P[j] = x + V[j] * h; P[j + 1] = y + V[j + 1] * h; P[j + 2] = z + V[j + 2] * h; }
      const e = this.ecart(); const f = e < 130 && d.t - Math.max(0, d.tMin) < 900 ? Math.max(0, 1 - e / 130) : 0; this.flambee += (f - this.flambee) * Math.min(1, h / 40);
    }
    if (!this.libre) this.pose(); else this.pts.geometry.attributes.position.needsUpdate = true;
  }
  ecart() { const [a, b] = this.duo.p; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  private haut = new T.Vector3(0, 1, 0); vise() { this.yc = this.pc = 0; }
  tourne(dx: number, dy: number) { if (this.ciel) { this.yc += dx * 0.003; this.pc = Math.max(-1.3, Math.min(1.3, this.pc + dy * 0.003)); } else { this.yaw -= dx * 0.006; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + dy * 0.005)); } }
  zoom(k: number) { if (this.ciel) this.fc = Math.max(12, Math.min(85, this.fc * k)); else { this.auto = false; this.zVers = Math.max(40, Math.min(9000, this.zVers * k)); } }
  avance(dt: number) {
    const e = this.ecart(); const d = this.duo; this.centres[0].set(...d.p[0]); this.centres[1].set(...d.p[1]); const j = this.soleil * 3; this.nous.set(this.pos[j], this.pos[j + 1], this.pos[j + 2]); const etroit = Math.max(1, 1.25 / this.cam.aspect); if (this.auto) this.zVers = Math.max(430, e * 1.25 + 300) * etroit; this.loin += (this.zVers - this.loin) * Math.min(1, dt * 2.4); const u = this.pts.material.uniforms; const h = this.r.domElement.height;
    if (this.ciel) {
      // Dans le ciel de la Terre : on regarde Andromède, le plan de notre galaxie en travers.
      const v = this.centres[1].clone().sub(this.nous).normalize(); this.haut.copy(NORM[0]).addScaledVector(v, -NORM[0].dot(v)).normalize(); const r = new T.Vector3().crossVectors(v, this.haut); this.haut.applyAxisAngle(v, 0.6); r.applyAxisAngle(v, 0.6); v.applyAxisAngle(this.haut, this.yc).applyAxisAngle(r, this.pc); this.cam.fov = this.fc; this.cam.up.copy(this.haut); this.cam.position.copy(this.nous); this.cam.lookAt(this.nous.clone().add(v));
    } else { if (!this.tenu) this.yaw += dt * 0.025; this.cam.fov = 40; this.cam.up.set(0, 1, 0); this.cam.position.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)).multiplyScalar(this.loin); this.cam.lookAt(0, 0, 0); }
    this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); const f = h / 2 / Math.tan((this.cam.fov * Math.PI) / 360); for (const m of [this.pts.material, this.fonds.material]) { m.uniforms.uF.value = f * 1.35; m.uniforms.uR.value = this.ratio; } u.uF.value = f * (this.ciel ? 1.5 : 1.35); this.fonds.position.copy(this.cam.position); this.fonds.material.uniforms.uK.value = 1; this.fonds.material.uniforms.uF.value = f * 1.6;
    const base = window.innerWidth < 700 ? 2.1 : 1; u.uK.value = base * (this.ciel ? 0.34 : Math.max(1, Math.min(7, (this.loin / 420) ** 1.0))) * (1 + this.flambee * 0.5); this.fin.uniforms.uE.value = 1;
  }
  dessine() {
    // La lueur : les mêmes étoiles, larges et floues, dans une petite image. C'est la lumière des milliards d'autres qu'on ne dessine pas.
    const u = this.pts.material.uniforms; const [f, k, q] = [u.uF.value as number, u.uK.value as number, u.uR.value as number]; const gros = 8.5; u.uF.value = f / 4; u.uG.value = gros; u.uR.value = q / 4 + 0.6; u.uK.value = (k * (this.ciel ? 0.15 : 1.5)) / gros / gros; u.uN.value = this.ciel ? 24 : 1.4; this.fonds.visible = false; this.r.setRenderTarget(this.lueur); this.r.clear(); this.r.render(this.scene, this.cam); this.fonds.visible = true; u.uF.value = f; u.uG.value = 1; u.uN.value = this.ciel ? 5 : 1.4; u.uR.value = q; u.uK.value = k * (this.ciel ? 0.7 : 0.62 + Math.max(0, Math.min(2.5, this.loin / 1400 - 0.6)));
    this.r.setRenderTarget(this.cible); this.r.clear(); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null); this.r.clear(); this.r.render(this.ecr, this.fixe); u.uK.value = k; }
  dispose() { this.cible.dispose(); this.lueur.dispose(); this.fin.dispose(); super.dispose(); }
}
