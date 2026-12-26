import * as T from 'three';
import { finesse } from '../lib/confort';
import { LANCEUR } from '../lib/lanceurs';
import { jette, modele, reflets, type Modele3D } from './modeles';
import { officiel } from './officiels';

/** Trois lampes de studio et une fusée : la même maquette que celle qui décolle. */
function studio(r: T.WebGLRenderer) {
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.setClearColor(0, 0);
  const s = new T.Scene(); s.environment = reflets(r, '#8fa9c8', '#20222a'); s.environmentIntensity = 0.7;
  const k = new T.DirectionalLight('#fff3e2', 3.2); k.position.set(-6, 5, 7); const f = new T.DirectionalLight('#8fb6ff', 1.5); f.position.set(7, 2, -5); s.add(k, f, new T.HemisphereLight('#a9c0de', '#2a2620', 0.5)); return s;
}
const garde: Record<string, string> = {};
/** Portraits de toutes les fusées, à la même échelle ou plein cadre. Un seul moteur de rendu, rendu au système après usage. */
export async function portraits(ids: string[], pret: (id: string, url: string) => void, vivant: () => boolean) {
  let r: T.WebGLRenderer | null = null; let s: T.Scene | null = null;
  try {
    for (const id of ids) {
      if (!vivant()) return;
      if (!garde[id]) {
        if (!r) { r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(300, 640, false); s = studio(r); }
        const l = LANCEUR[id]; const m = modele(l); await officiel(l, m, vivant); if (!vivant()) { jette(m.racine); return; } m.racine.rotation.y = -0.35; s!.add(m.racine); const h = l.height * 1.06; const w = Math.max(m.large * 1.15, h * 0.3); const cam = new T.PerspectiveCamera(12, 300 / 640, 1, 6000); const d = Math.max(h, (w * 640) / 300) / 2 / Math.tan((6 * Math.PI) / 180); cam.position.set(0, l.height * 0.62, d); cam.lookAt(0, l.height * 0.495, 0); r.render(s!, cam); garde[id] = r.domElement.toDataURL('image/webp', 0.9); s!.remove(m.racine); jette(m.racine);
        await new Promise((f) => setTimeout(f, 0));
      }
      pret(id, garde[id]);
    }
  } finally { s?.environment?.dispose(); r?.dispose(); r?.forceContextLoss(); }
}
/** Une fusée à faire tourner à la souris, et à démonter. */
export class Vitrine3D {
  private r: T.WebGLRenderer; private s: T.Scene; private cam = new T.PerspectiveCamera(22, 1, 0.5, 4000); private m: Modele3D | null = null; private id = ''; private bouge = 0; private e = 0; private boite = [0, 0];
  yaw = -0.4; pitch = 0.06; zoom = 1; eclate = false; tenu = false;
  constructor(readonly cv: HTMLCanvasElement) { this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); this.s = studio(this.r); }
  montre(id: string) { if (id === this.id) return; if (this.m) { this.s.remove(this.m.racine); jette(this.m.racine); } this.id = id; const m = (this.m = modele(LANCEUR[id])); void officiel(LANCEUR[id], m, () => this.m === m); this.s.add(this.m.racine); this.e = 0; this.zoom = 1; this.bouge = 1; }
  dessine(dt: number) {
    const [w, h] = [this.cv.clientWidth, this.cv.clientHeight]; const m = this.m; if (!m || !w || !h) return; const q = finesse(1.75); if (this.boite[0] !== w || this.boite[1] !== h) { this.boite = [w, h]; this.r.setPixelRatio(q); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    if (!this.tenu) this.yaw += dt * 0.22; this.e += ((this.eclate ? 1 : 0) - this.e) * Math.min(1, dt * 3); this.bouge = Math.max(0, this.bouge - dt * 1.6); const H = m.haut; const k = this.e;
    // Vue éclatée : chaque morceau s'écarte dans le sens où il se sépare en vol.
    m.etages.forEach((g, i) => (g.position.y = k * H * 0.16 * i)); const top = k * H * 0.16 * m.etages.length; m.charge.position.y = top; m.coiffes.forEach((g, i) => { g.position.y = top + (m.coiffes.length === 1 ? k * H * 0.08 : k * H * 0.03); g.position.x = m.coiffes.length === 1 ? 0 : (i ? -1 : 1) * k * H * 0.09; }); const J = m.jetsB; m.boosters.forEach((g, i) => { const n = Math.hypot(J[i].x, J[i].z) || 1; g.position.set(J[i].x * (1 + (k * H * 0.12) / n), J[i].y, J[i].z * (1 + (k * H * 0.12) / n)); });
    m.racine.rotation.y = this.yaw + this.bouge * this.bouge * 1.6; const hh = H * (1 + k * 0.16 * (m.etages.length + 0.6)); const ww = m.large + k * H * 0.26; const t = Math.tan((11 * Math.PI) / 180); const d = (Math.max(hh * 1.1, (ww * 1.2 * h) / w) / 2 / t) * this.zoom + m.large; const p = this.pitch; const cy = (hh / 2) * 0.99; this.cam.position.set(0, cy + Math.sin(p) * d, Math.cos(p) * d); this.cam.lookAt(0, cy, 0); this.r.render(this.s, this.cam);
  }
  fin() { if (this.m) jette(this.m.racine); this.m = null; this.s.environment?.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
