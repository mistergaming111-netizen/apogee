import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Lanceur } from '../lib/lanceurs';
import type { Modele3D } from './modeles';

/** Les pièces que la NASA a publiées en 3D (domaine public) : orbiteur, réservoir et propulseurs de la navette, capsule Mercury, tour mobile du SLS. Nos formes tiennent la place tant qu'elles ne sont pas là. */
const POUCE = 0.0254; const fichiers = new Map<string, Promise<T.Group>>();
function lis(f: string) { let p = fichiers.get(f); if (!p) { p = Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/libs/meshopt_decoder.module.js')]).then(async ([{ GLTFLoader }, { MeshoptDecoder }]) => (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${import.meta.env.BASE_URL}models/lanceurs/${f}.glb`)).scene); p.catch(() => fichiers.delete(f)); fichiers.set(f, p); } return p; }
const PIECES: Record<string, string[]> = { navette: ['orbiteur', 'reservoir', 'propulseur', 'porte-babord', 'porte-tribord'], redstone: ['capsule'], sls: ['tour'], sls2: ['tour'] };
/** Commence à charger ce dont ce lanceur aura besoin. */
export const precharge = (id: string) => { PIECES[id]?.forEach((f) => void lis(f).catch(() => undefined)); };

/** Copie d'une pièce, rangée par matière et posée par `m`. Chaque scène a la sienne : la rendre n'abîme pas les autres. */
function copie(src: T.Group, m: T.Matrix4, regle?: (x: T.MeshStandardMaterial) => void) {
  const l = new Map<T.Material, T.BufferGeometry[]>(); src.updateMatrixWorld(true);
  src.traverse((o) => { const q = o as T.Mesh; if (!q.isMesh) return; const g = new T.BufferGeometry(); const n = q.geometry.attributes.position.count; const v = new T.Vector3(); const w = m.clone().multiply(q.matrixWorld); const nm = new T.Matrix3().getNormalMatrix(w); for (const k of ['position', 'normal'] as const) { const s = q.geometry.attributes[k]; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { v.fromBufferAttribute(s, i); if (k === 'position') v.applyMatrix4(w); else v.applyMatrix3(nm).normalize(); v.toArray(a, i * 3); } g.setAttribute(k, new T.BufferAttribute(a, 3)); } const uv = q.geometry.attributes.uv; const u = new Float32Array(n * 2); if (uv) for (let i = 0; i < n; i++) { u[i * 2] = uv.getX(i); u[i * 2 + 1] = uv.getY(i); } g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.setIndex(q.geometry.index ? Array.from(q.geometry.index.array) : Array.from({ length: n }, (_, i) => i)); const k = q.material as T.Material; l.set(k, [...(l.get(k) ?? []), g]); });
  const s = new T.Group(); for (const [k, gs] of l) { const x = (k as T.MeshStandardMaterial).clone(); x.name = k.name; if (x.map) { x.map = x.map.clone(); x.map.anisotropy = 8; } regle?.(x); const o = new T.Mesh(mergeGeometries(gs)!, x); o.castShadow = o.receiveShadow = true; s.add(o); gs.forEach((g) => g.dispose()); } return s;
}
/** Le fichier mélange les photos des deux flancs, et le « United States » de tribord se lisait à l'envers : chaque triangle reprend la photo de son côté. */
function flancs(g: T.Group) {
  const de = (n: string) => g.children.find((o) => ((o as T.Mesh).material as T.Material).name === n) as T.Mesh | undefined; const [t, b] = [de('side stb'), de('side prt')]; if (!t || !b) return;
  const tout = mergeGeometries([t.geometry, b.geometry])!; const p = tout.attributes.position; const ix = tout.index!.array; const tri: number[] = []; const bab: number[] = [];
  for (let i = 0; i < ix.length; i += 3) (p.getX(ix[i]) + p.getX(ix[i + 1]) + p.getX(ix[i + 2]) > 0 ? tri : bab).push(ix[i], ix[i + 1], ix[i + 2]);
  for (const [m, l] of [[t, tri], [b, bab]] as [T.Mesh, number[]][]) { m.geometry.dispose(); m.geometry = tout.clone(); m.geometry.setIndex(l); } tout.dispose();
}
/** Colonnes : où vont les axes x, y et z du fichier. */
const base = (x: T.Vector3Tuple, y: T.Vector3Tuple, z: T.Vector3Tuple, e: number, p: T.Vector3Tuple) => new T.Matrix4().makeBasis(new T.Vector3(...x), new T.Vector3(...y), new T.Vector3(...z)).scale(new T.Vector3(e, e, e)).setPosition(...p);
const vide = (o: T.Object3D) => { o.removeFromParent(); o.traverse((q) => { const m = q as T.Mesh; if (!m.isMesh) return; m.geometry.dispose(); for (const x of [m.material].flat() as T.MeshStandardMaterial[]) { x.map?.dispose(); x.dispose(); } }); };

/** Met les vraies pièces à la place des nôtres. `la` dit si la scène existe encore à l'arrivée. */
export async function officiel(l: Lanceur, M: Modele3D, la: () => boolean = () => true) {
  try {
    if (l.id === 'navette') {
      const [o, r, p, pb, pt] = await Promise.all(PIECES.navette.map(lis)); if (!la()) return; const dz = -3.4;
      const mat = (x: T.MeshStandardMaterial) => { x.metalness = 0; x.roughness = /belly|nose tip/.test(x.name) ? 0.62 : 0.8; if (/glass/.test(x.name)) { x.color.set('#0b0e14'); x.roughness = 0.08; x.metalness = 0.4; } if (/belly/.test(x.name)) x.color.set('#17181b'); };
      const pose = base([0, 1, 0], [-1, 0, 0], [0, 0, 1], POUCE, [0, 17.7, dz + 8.3]); const orb = copie(o, pose, mat); flancs(orb); for (const q of [pb, pt]) orb.add(copie(q, pose, (x) => { x.metalness = 0; x.roughness = 0.8; x.color.set('#e9e8e4'); x.side = T.DoubleSide; })); const res = copie(r, base([0, 1, 0], [0, 0, 1], [1, 0, 0], POUCE, [0, 32.1, dz]), (x) => { x.metalness = 0; x.roughness = 0.93; if (x.name === 'et all') x.color.set('#ffffff'); });
      M.provisoire.forEach(vide); M.provisoire.length = 0; M.etages[0].add(orb, res); M.boosters.forEach((g, i) => { const s = M.jetsB[i].x > 0 ? 1 : -1; g.add(copie(p, base([0, 1, 0], [s, 0, 0], [0, 0, -s], POUCE, [0, 22.62, 0]), (x) => { x.metalness = 0.05; x.roughness = 0.55; x.color.set('#ffffff'); })); });
    } else if (l.id === 'redstone') {
      const [k] = await Promise.all(PIECES.redstone.map(lis)); if (!la()) return; const c = copie(k, base([1, 0, 0], [0, 1, 0], [0, 0, 1], 1, [0, 19.25, 0]), () => undefined); c.children.forEach((q) => { const m = q as T.Mesh; (m.material as T.Material).dispose(); m.material = new T.MeshStandardMaterial({ color: '#33363b', roughness: 0.46, metalness: 0.62 }); }); M.provisoire.forEach(vide); M.provisoire.length = 0; M.charge.add(c);
    }
  } catch { /* Hors ligne : nos formes restent. */ }
}
/** La tour mobile du SLS, à sa vraie taille : 116 mètres. Le bras d'accès de l'équipage est détaché pour pouvoir s'écarter. */
export async function tourMobile(la: () => boolean) {
  const s = await lis('tour').catch(() => null); if (!s || !la()) return null; const E = 49.5; const g = copie(s, base([0, 0, -1], [0, 1, 0], [1, 0, 0], E, [0, -15.4, 0.05 * E]), (x) => { x.roughness = 0.62; x.metalness = 0.35; x.color.set('#cfd4d8'); });
  // Dans ce repère, la tour est en -z ; le bras va d'elle vers la fusée, à 85 mètres de haut.
  const bras = new T.Group(); const axe = new T.Vector3(3.6, 0, -10.6); bras.position.copy(axe);
  for (const q of [...g.children] as T.Mesh[]) { const p = q.geometry.attributes.position; const [reste, pris]: number[][] = [[], []]; const ix = q.geometry.index!.array; for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; const z = Math.min(...t.map((k) => p.getZ(k))); const y = t.reduce((a, k) => a + p.getY(k), 0) / 3; (z > axe.z && y > 60 ? pris : reste).push(...t); } if (pris.length) { const b = q.geometry.clone(); b.setIndex(pris); b.translate(-axe.x, 0, -axe.z); const o = new T.Mesh(b, q.material); o.castShadow = o.receiveShadow = true; bras.add(o); } q.geometry.setIndex(reste); }
  g.add(bras); return { g, bras, base: -15.4 };
}
