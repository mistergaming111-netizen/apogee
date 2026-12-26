import * as T from 'three';
import type { Modele } from './engins';
import { maquette } from './maquettes';
import * as N from './nuanceurs';

export interface Pose { /** Rotation autour de la verticale, bascule et inclinaison, en degrés. */ yaw?: number; pitch?: number; roll?: number; w?: number; h?: number; /** Part de l'image occupée. */ plein?: number; /** Lumière d'ambiance. */ amb?: number; /** Reflet d'un astre voisin, par en dessous. */ reflet?: string }
const garde: Record<string, string> = {};
let r: T.WebGLRenderer | null = null;
let fin = 0;
const D = Math.PI / 180;

/** Photographie une maquette 3D sur fond transparent. Le moteur de rendu est rendu au système après usage. */
export function portrait(m: Modele, { yaw = 30, pitch = 18, roll = 0, w = 640, h = 640, plein = 0.94, amb = 0.5, reflet = '#24303f' }: Pose = {}, forme: T.BufferGeometry | null = null): string {
  const cle = JSON.stringify([m, forme?.uuid, yaw, pitch, roll, w, h, plein, amb, reflet]);
  if (garde[cle]) return garde[cle];
  if (!r) { r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.outputColorSpace = T.LinearSRGBColorSpace; r.setClearColor(0, 0); }
  // Deux fois plus grand, puis réduit : les fils et les treillis restent nets.
  r.setPixelRatio(1); r.setSize(w * 2, h * 2, false);
  const sc = new T.Scene();
  const geo = forme ?? maquette(m);
  const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uOmbre: { value: null }, uOM: { value: new T.Matrix4() }, uMo: { value: new T.Matrix4() }, uOk: { value: 0 }, uSun: { value: new T.Vector3(-0.55, 0.62, 0.56).normalize() }, uDown: { value: new T.Vector3(0.3, -1, 0.1).normalize() }, uGlow: { value: new T.Vector3(...new T.Color(reflet).convertLinearToSRGB().toArray()) }, uLit: { value: 1.08 }, uAmb: { value: amb } }, vertexShader: N.enginV, fragmentShader: N.enginF });
  const o = new T.Mesh(geo, mat);
  o.quaternion.setFromEuler(new T.Euler(pitch * D, yaw * D, roll * D, 'ZXY')); o.updateMatrixWorld(true);
  mat.uniforms.uMo.value.copy(o.matrixWorld);
  sc.add(o);
  // Cadrage au plus juste, d'après les points réellement visibles.
  const p = geo.attributes.position; const v = new T.Vector3(); const b = new T.Box3();
  for (let i = 0; i < p.count; i += 2) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
  const [t, c] = [b.getSize(new T.Vector3()), b.getCenter(new T.Vector3())];
  const e = Math.max(t.x / w, t.y / h) / plein / 2;
  const cam = new T.PerspectiveCamera(16, w / h, 0.1, 200);
  cam.position.set(c.x, c.y, c.z + (e * h) / Math.tan(8 * D) + t.z * 0.4); cam.updateMatrixWorld();
  r.render(sc, cam);
  const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(r.domElement, 0, 0, w, h);
  mat.dispose();
  window.clearTimeout(fin); fin = window.setTimeout(() => { r?.dispose(); r?.forceContextLoss(); r = null; }, 4000);
  return (garde[cle] = k.toDataURL('image/png'));
}
