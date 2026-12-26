import * as T from 'three';
import type { P3 } from './maquettes';

/**
 * Le matériel embarqué : de vrais objets numérisés, en GLB, greffés sur les engins. Domaine public (Poly Haven, CC0), servis par le site.
 * La texture est cuite dans les sommets : l'objet rejoint la caisse, sans matière ni appel de dessin en plus. Tant qu'il n'est pas arrivé, l'engin s'en passe.
 */
export type Objet = 'old_tyre' | 'metal_jerrycan' | 'ammo_box';
/** Matière du rendu, voir maquettes.ts, éclat, et part de couleur gardée : le bidon scanné était rouge essence, ici il porte de l'eau. */
const FAIT: Record<Objet, [number, number, number]> = { old_tyre: [8, 0.05, 1], metal_jerrycan: [0, 0.35, 0.06], ammo_box: [0, 0.3, 1] };
const prets = new Map<Objet, T.BufferGeometry>(); const oreilles = new Set<() => void>(); let demande: Promise<void> | null = null;

/** Lit la couleur d'une image à chaque coordonnée de texture. */
function lecteur(im: CanvasImageSource & { width: number; height: number }) {
  const c = document.createElement('canvas'); [c.width, c.height] = [im.width, im.height]; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; const tour = (x: number) => x - Math.floor(x);
  return (u: number, v: number) => { const i = (Math.min(c.height - 1, Math.floor(tour(v) * c.height)) * c.width + Math.min(c.width - 1, Math.floor(tour(u) * c.width))) * 4; return [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255]; };
}
/** Ramène l'objet à l'essentiel : sommets en mètres, centré, posé sur y = 0, avec les mêmes attributs qu'une pièce d'atelier. */
function cuit(racine: T.Object3D, id: Objet): T.BufferGeometry {
  racine.updateMatrixWorld(true); const b = new T.Box3().setFromObject(racine); const c = b.getCenter(new T.Vector3()); const [P, N, C]: number[][] = [[], [], []]; const [m, s, vif] = FAIT[id]; const teint = (c: number[]) => { const g = Math.min(0.9, Math.max(c[0], c[1], c[2]) * 1.35); return vif < 1 ? c.map((x) => g + (x - g) * vif) : c; }; const [p, n] = [new T.Vector3(), new T.Vector3()];
  racine.traverse((o) => {
    const k = o as T.Mesh; if (!k.isMesh) return; const mat = k.material as T.MeshStandardMaterial; const lis = mat.map?.image ? lecteur(mat.map.image as ImageBitmap) : null; const { position, normal, uv } = k.geometry.attributes; const ix = k.geometry.index; const nm = new T.Matrix3().getNormalMatrix(k.matrixWorld);
    for (let i = 0; i < (ix?.count ?? position.count); i++) { const v = ix ? ix.getX(i) : i; p.fromBufferAttribute(position, v).applyMatrix4(k.matrixWorld); n.fromBufferAttribute(normal, v).applyMatrix3(nm).normalize(); P.push(p.x - c.x, p.y - b.min.y, p.z - c.z); N.push(n.x, n.y, n.z); C.push(...teint(lis ? lis(uv.getX(v), uv.getY(v)) : [0.5, 0.5, 0.5]), s); }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 4)); g.setAttribute('aM', new T.Float32BufferAttribute(new Float32Array(P.length / 3).fill(m), 1)); return g;
}
/** Rend au système ce que le chargeur a créé : il ne reste que la version cuite. */
function libere(racine: T.Object3D) { racine.traverse((o) => { const k = o as T.Mesh; if (!k.isMesh) return; k.geometry.dispose(); const mat = k.material as T.MeshStandardMaterial; for (const t of new Set([mat.map, mat.normalMap, mat.roughnessMap, mat.metalnessMap, mat.aoMap])) { (t?.image as ImageBitmap | undefined)?.close?.(); t?.dispose(); } mat.dispose(); }); }

/** Va chercher les objets, une seule fois. Un fichier absent n'empêche ni les autres ni l'engin. */
export function chargeGreffes() {
  return (demande ??= import('three/examples/jsm/loaders/GLTFLoader.js').then(async ({ GLTFLoader }) => {
    const l = new GLTFLoader().setPath(`${import.meta.env.BASE_URL}models/`);
    await Promise.all((Object.keys(FAIT) as Objet[]).map(async (id) => { try { const { scene } = await l.loadAsync(`${id}.glb`); prets.set(id, cuit(scene, id)); libere(scene); } catch { /* l'engin garde ses propres pièces */ } }));
    oreilles.forEach((f) => f());
  }).catch(() => undefined));
}
/** Prévenu quand les objets sont là. Rend de quoi ne plus l'être. */
export const surGreffes = (f: () => void) => { oreilles.add(f); return () => void oreilles.delete(f); };
/** Change quand un objet arrive : la forme de l'engin en dépend. */
export const etatGreffes = () => prets.size;
/** Une copie de l'objet, à sa place. Rien s'il n'est pas arrivé. */
export function greffe(id: Objet, at: P3, rot: P3 = [0, 0, 0], k = 1): T.BufferGeometry | null {
  return prets.get(id)?.clone().applyMatrix4(new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(k, k, k))) ?? null;
}
