import * as T from 'three';

/** Le téléphone comme fenêtre : son orientation devient celle du regard. */
export const gyroPossible = typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && window.matchMedia('(pointer: coarse)').matches;
/** Demande l'accès si l'appareil l'exige (iPhone). À appeler depuis un geste. */
export async function permettre(): Promise<boolean> {
  const D = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  if (!D.requestPermission) return true;
  // Hors iPhone, un refus de principe ne prouve rien : on laisse le capteur répondre, ou non.
  const pomme = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  try { return (await D.requestPermission()) === 'granted' || !pomme; } catch { return !pomme; }
}
const R = Math.PI / 180; const [ax, az] = [new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1)];
const debout = new T.Quaternion().setFromAxisAngle(ax, -Math.PI / 2);
/** Orientation de la caméra d'après les angles de l'appareil et le sens de l'écran. */
export function regard(alpha: number, beta: number, gamma: number, ecran: number, q = new T.Quaternion()) {
  return q.setFromEuler(new T.Euler(beta * R, alpha * R, -gamma * R, 'YXZ')).multiply(debout).multiply(new T.Quaternion().setFromAxisAngle(az, -ecran * R));
}
/** Suit l'appareil et rend cap, hauteur et penché. `rien` est appelé si aucun capteur ne répond. */
export function suivre(on: (cap: number, haut: number, penche: number) => void, rien: () => void) {
  let vu = false; const q = new T.Quaternion(); const doux = new T.Quaternion(); const e = new T.Euler();
  const f = (v: DeviceOrientationEvent) => {
    if (v.alpha === null || v.beta === null || v.gamma === null) return;
    regard(v.alpha, v.beta, v.gamma, window.screen.orientation?.angle ?? Number((window as unknown as { orientation?: number }).orientation ?? 0), q);
    if (!vu) doux.copy(q); else doux.slerp(q, 0.4); vu = true; e.setFromQuaternion(doux, 'YXZ'); on(e.y, e.x, e.z);
  };
  window.addEventListener('deviceorientation', f); const t = window.setTimeout(() => { if (!vu) rien(); }, 1500);
  return () => { window.clearTimeout(t); window.removeEventListener('deviceorientation', f); };
}
