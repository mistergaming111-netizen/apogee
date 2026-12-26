import * as T from 'three';
import { etoiles, teinte } from '../lib/etoiles';
import { GAIA } from '../lib/gaia';

/** Le ciel étoilé d'un paysage : la carte de la Voie lactée du satellite Gaia et les étoiles du catalogue Hipparcos, à leur place et à leur couleur. */
const D = Math.PI / 180;
export const vec = (a: number, d: number) => new T.Vector3(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d));
export const Z = vec(192.859 * D, 27.128 * D);
export const X = vec(266.405 * D, -28.936 * D);
export const Y = Z.clone().cross(X);
/** Du monde vers la galaxie. Le centre de la Voie lactée est posé de biais, à côté de ce que l'on regarde. */
export function pose(cap: [number, number], graine: number) {
  const cote = graine % 2 ? 1 : -1;
  const a = Math.atan2(cap[1], cap[0]) + cote * (0.27 + (graine % 5) * 0.05);
  const h = 0.3 + (graine % 7) * 0.035;
  const x = new T.Vector3(Math.cos(a) * Math.cos(h), Math.sin(h), Math.sin(a) * Math.cos(h));
  const d = new T.Vector3(0, 1, 0).cross(x).normalize();
  // Le plan de la galaxie penche d'une cinquantaine de degrés : la bande monte en diagonale.
  const z = d.applyAxisAngle(x, cote * 0.62).normalize();
  const y = z.clone().cross(x);
  return new T.Matrix4().makeBasis(x, y, z);
}
export function firmament(gal: T.Matrix4, u: { uSun: T.IUniform; uEtoiles: T.IUniform }, ratio: number, pret: () => void, tout = false) {
  const inv = new T.Matrix3().setFromMatrix4(gal).transpose();
  const uCarteCiel: T.IUniform = { value: null };
  const uCielPret: T.IUniform = { value: 0 };
  const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  let mort = false; const large = window.innerWidth > 900;
  const pose1 = (t: T.Texture) => { if (mort) return t.dispose(); t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 16; (uCarteCiel.value as T.Texture | null)?.dispose(); uCarteCiel.value = t; uCielPret.value = 1; pret(); };
  const lis = (w: 1920 | 3840, apres?: () => void) => new T.TextureLoader().setCrossOrigin('anonymous').load(GAIA(w), (t) => { pose1(t); apres?.(); }, undefined, () => undefined);
  if (!saver) lis(1920, () => { if (large) window.setTimeout(() => { if (!mort) lis(3840); }, 600); });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3));
  const m = new T.ShaderMaterial({
    uniforms: { uSun: u.uSun, uEtoiles: u.uEtoiles, uGal: { value: new T.Matrix3().setFromMatrix4(gal) }, uR: { value: ratio } }, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 aT; attribute float aM; uniform mat3 uGal; uniform vec3 uSun; uniform float uR,uEtoiles; varying vec3 vC; varying float vK;
void main(){ vec3 d=uGal*position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(d,1.); float f=pow(10.,-.4*(aM-2.6)); float s=1.5+2.6*pow(f,.4); vK=step(aM,3.4); if(vK>.5) s*=2.7; s=min(s,30.); gl_PointSize=s*uR; float pres=smoothstep(.02,.35,acos(clamp(dot(d,uSun),-1.,1.)));
 vC=aT*min(1.,.17+.66*pow(f,.44))*(.45+.55*uEtoiles)*pres*smoothstep(0.,.2,uEtoiles); gl_Position=d.y<${tout ? '-9.' : '-.35'}?vec4(2.,2.,2.,1.):p.xyww; }`,
    fragmentShader: 'varying vec3 vC; varying float vK; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float a=vK>.5?smoothstep(.34,.12,r)+.34*pow(1.-r,3.):smoothstep(1.,.25,r); gl_FragColor=vec4(vC*a,1.); }',
  });
  const o = new T.Points(g, m);
  o.frustumCulled = false; o.renderOrder = -9.5;
  void etoiles().then((s) => {
    if (mort) return;
    const p = new Float32Array(s.n * 3); const c = new Float32Array(s.n * 3); const k = new Float32Array(s.n);
    for (let i = 0; i < s.n; i++) {
      const v = vec(s.ra[i], s.de[i]);
      p.set([v.dot(X), v.dot(Y), v.dot(Z)], i * 3);
      c.set(teinte(s.bv[i]).map((x) => (x / 255) ** 1.9), i * 3);
      k[i] = s.m[i];
    }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aT', new T.BufferAttribute(c, 3)); g.setAttribute('aM', new T.BufferAttribute(k, 1));
    pret();
  }).catch(() => undefined);
  return { o, uCarteCiel, uCielPret, uCielMat: { value: inv } as T.IUniform, fin: () => { mort = true; (uCarteCiel.value as T.Texture | null)?.dispose(); } };
}
