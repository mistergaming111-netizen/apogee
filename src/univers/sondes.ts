import * as T from 'three';

/**
 * Les vraies formes des sondes : les modèles 3D publiés par la NASA (NASA 3D Resources, domaine public), allégés et cuits avec les matières du jeu.
 * Chacune se charge quand on s'en approche. En attendant, ou si le fichier manque, la maquette de `maquettes.ts` tient la place, à la même échelle.
 */
const VRAIES: Record<string, string> = {
  jwst: 'jwst', parker: 'parker', voyager: 'voyager', voyager2: 'voyager', pioneer: 'pioneer', pioneer10: 'pioneer', pioneer11: 'pioneer', chandra: 'chandra', tess: 'tess', roman: 'roman', soho: 'soho', lro: 'lro', mro: 'mro',
  kepler: 'kepler', 'kepler-s': 'kepler', spitzer: 'spitzer', ulysses: 'ulysses', stereo: 'stereo', 'm-venus': 'magellan', 'm-bennu': 'osiris', 'm-ceres': 'dawn', 'm-jupiter': 'juno', 'm-saturne': 'cassini',
};
const demandes = new Map<string, Promise<T.BufferGeometry | null>>(); const pretes = new Map<string, T.BufferGeometry>();
let lecteur: Promise<import('three/examples/jsm/loaders/GLTFLoader.js').GLTFLoader> | null = null;
const lis = () => (lecteur ??= Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/libs/meshopt_decoder.module.js')]).then(([{ GLTFLoader }, { MeshoptDecoder }]) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)));

async function charge(f: string) {
  const { scene } = await (await lis()).loadAsync(`${import.meta.env.BASE_URL}models/${f.includes('/') ? f : `sondes/${f}`}.glb`); let geo: T.BufferGeometry | null = null;
  scene.updateMatrixWorld(true); scene.traverse((o) => {
    const m = o as T.Mesh; if (!m.isMesh) return; const { position, normal, color, _mat } = m.geometry.attributes; const k = new T.Vector3(); const n = position.count; const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.fromBufferAttribute(position, i).applyMatrix4(m.matrixWorld).toArray(p, i * 3);
    geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3)); geo.setAttribute('normal', normal); geo.setAttribute('aC', color); geo.setAttribute('aM', _mat); geo.setIndex(m.geometry.index); (m.material as T.Material).dispose();
  });
  if (geo) pretes.set(f, geo); return geo as T.BufferGeometry | null;
}
/** La vraie forme d'un engin, par son identifiant ou par le nom de sa maquette. Rien si la NASA ne l'a pas publiée. */
export function vraie(id: string): Promise<T.BufferGeometry | null> {
  // La Station a déjà son modèle détaillé, celui des sorties : on le reprend, ramené à une unité pour 51,5 mètres.
  if (id === 'iss') { let d = demandes.get(id); if (!d) { d = import('./iss3d').then(({ iss3d, ECH }) => { const g = iss3d().clone().scale(ECH / 51.5, ECH / 51.5, ECH / 51.5); pretes.set(id, g); return g; }); demandes.set(id, d); } return d; }
  const f = VRAIES[id]; return f ? forme(f) : Promise.resolve(null);
}
/** Une forme cuite, par son fichier. */
export function forme(f: string): Promise<T.BufferGeometry | null> {
  let d = demandes.get(f); if (!d) { d = charge(f).catch(() => { demandes.delete(f); return null; }); demandes.set(f, d); } return d;
}
/** Rend la place prise sur la carte graphique ; les formes restent prêtes pour la prochaine visite. */
export const oublieVraies = () => pretes.forEach((g) => g.dispose());
