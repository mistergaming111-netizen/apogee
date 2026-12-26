import * as T from 'three';
import { LIEUX, type Lieu } from './lieux';

/**
 * Les galaxies vues de loin. Chacune est un disque posé dans l'espace, avec son propre axe : son ellipse, ses bras et sa bande de poussière changent quand on tourne autour.
 * Tout tient dans un sprite par galaxie : ni texture, ni marche dans un volume. La taille est la vraie, avec un plancher d'un pixel ou deux.
 */
const DISQUE = `
/** Lumière d'un disque incliné. p : place dans le sprite, haut en haut ; n : axe vu par la caméra ; g : graine ; e : part elliptique. */
vec3 disque(vec2 p,vec3 n,vec3 c,float g,float e,float fin){
 float r=length(p); float pl=length(n.xy); vec2 a=pl>.001?n.xy/pl:vec2(0.,1.); float k=mix(max(abs(n.z),.17),.72,e); vec2 q=vec2(p.x*a.y-p.y*a.x,dot(p,a)/k)*2.3; float d=length(q);
 float bras=1.+.6*fin*(1.-e)*smoothstep(.16,.55,d)*sin(2.*atan(q.y,q.x)*sign(n.z+1e-4)+5.6*log(d+.09)+g*6.28);
 float corps=exp(-d*mix(3.1,4.2,e))*bras; float bulbe=exp(-dot(p,p)*mix(58.,34.,e));
 /* La poussière du disque passe devant le bulbe, du côté tourné vers nous. */ float ligne=(dot(p,a)*sign(n.z+1e-4)+.035)/.045; float poudre=1.-.62*fin*(1.-e)*(1.-k)*exp(-ligne*ligne)*smoothstep(1.5,.3,abs(q.x));
 float halo=exp(-r*r*5.5)*.085; vec3 chaud=vec3(1.,.87,.68);
 return ((mix(c,chaud,exp(-d*3.2)*.75)*corps*.8+chaud*bulbe*.75)*poudre+mix(c,chaud,.35)*halo)*smoothstep(1.,.55,r);
}`;
/** Les galaxies du relevé 2MASS. Leur axe est tiré de leur position : il ne change jamais. */
export const releveV = `
attribute float aL; attribute vec3 aC; uniform vec3 uOff,uCam; uniform float uK,uPx,uFade,uH; varying vec3 vC,vN; varying float vA,vD,vG,vE;
float h(float k){ return fract(sin(dot(position,vec3(12.98,78.23,37.72))*k)*4375.85); }
void main(){ vec3 q=position+uOff; float d=max(length(q-uCam),1e-5); float px=(.075+.13*aL)/d*uH*1.15; float base=1.15+aL*aL*2.6; float s=max(base,min(px,110.)); gl_PointSize=s*uPx;
 vG=h(.71); vE=step(.9,aC.r)*step(.35,h(.37)); vD=smoothstep(3.5,9.,s); vN=mat3(viewMatrix)*normalize(vec3(h(1.),h(1.3),h(1.7))-.5+1e-3); vC=aC;
 vA=(.26+aL*.6)*uFade*mix(1.,.85,vD)*smoothstep(420.,120.,px); gl_Position=projectionMatrix*viewMatrix*vec4(q*uK,1.); }`;
export const releveF = `${DISQUE}
varying vec3 vC,vN; varying float vA,vD,vG,vE;
void main(){ vec2 p=(gl_PointCoord-.5)*vec2(2.,-2.); float r=length(p); if(r>1.)discard; vec3 c=mix(vC,vec3(1.),smoothstep(.5,0.,r)*.55)*smoothstep(1.,.25,r); if(vD>.01)c=mix(c,disque(p,vN,vC,vG,vE,vD)*1.35,vD); gl_FragColor=vec4(c*vA,1.); }`;
/** La trame : une galaxie sur cinq porte un voile très large et presque éteint. Là où elles se serrent, les voiles s'ajoutent et les filaments luisent. */
export const trameV = `
attribute float aL; attribute vec3 aC; uniform vec3 uOff,uCam; uniform float uK,uPx,uFade,uH; varying vec3 vC; varying float vA;
void main(){ vec3 q=position+uOff; float d=max(length(q-uCam),1e-3); float g=fract(sin(dot(position,vec3(3.17,9.41,5.73)))*917.3); float px=34./d*uH; if(g>.2||px<3.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; vA=0.; vC=aC; return; }
 gl_PointSize=min(px,56.)*uPx; vA=uFade*(.6+aL)*smoothstep(3.,9.,px)*smoothstep(900.,120.,px); vC=mix(aC,vec3(.42,.50,1.),.7); gl_Position=projectionMatrix*viewMatrix*vec4(q*uK,1.); }`;
export const trameF = `varying vec3 vC; varying float vA; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float r2=dot(p,p); if(r2>1.)discard; float a=1.-r2; gl_FragColor=vec4(vC*vA*a*a*.0135,1.); }`;

/** Les galaxies qui ont un nom : un halo d'étoiles autour de la photo, et de plus loin un disque qui prend sa place en fondu. */
const nomV = `
attribute vec3 aN,aC; attribute vec4 aK; uniform float uPx; varying vec3 vC,vN; varying vec4 vK;
void main(){ vC=aC; vN=mat3(viewMatrix)*aN; vK=aK; gl_PointSize=min(max(5.,aK.x*7.),900.)*uPx; gl_Position=aK.y<=.003?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position,1.); }`;
const nomF = `${DISQUE}
varying vec3 vC,vN; varying vec4 vK;
void main(){ vec2 p=(gl_PointCoord-.5)*vec2(2.,-2.); float r=length(p); if(r>1.)discard; vec3 c=vec3(0.);
 if(vK.z>.01){ float w=vK.x*4.6; vec2 u=p*1.52; if(dot(u,u)<1.)c+=disque(u,vN,vC,fract(vK.w),step(1.,vK.w),smoothstep(5.,14.,w))*1.7*vK.z; c+=vec3(1.,.92,.8)*exp(-r*r*7.)*smoothstep(9.,5.,w)*.55*vK.z; }
 /* Halo : large, aplati comme le disque, un peu grumeleux, et nul bien avant le bord du sprite. */
 float pl=length(vN.xy); vec2 a=pl>.001?vN.xy/pl:vec2(0.,1.); vec2 q=vec2(p.x*a.y-p.y*a.x,dot(p,a)/mix(.62,1.,abs(vN.z))); float d=length(q); float g=1.+.16*sin(q.x*7.+vK.w*20.+vN.x*3.)*sin(q.y*6.-vK.w*11.+vN.y*3.);
 c+=mix(vC,vec3(1.,.86,.7),.3)*(exp(-d*6.5)*.42+exp(-d*2.6)*.075)*g*smoothstep(1.,.5,r)*(1.-vK.z*.6); gl_FragColor=vec4(c*vK.y,1.); }`;
/** Le gaz très ténu entre les galaxies du Groupe local et de ses voisins : de grands voiles, les uns devant, les autres derrière, qui glissent quand on tourne. Leur forme est une interprétation. */
const voileV = `
attribute vec4 aD; uniform vec3 uOff,uCam; uniform float uK,uPx,uFade,uH; varying float vA,vT;
void main(){ vec3 q=position+uOff; float d=max(length(q-uCam),1e-3); float px=aD.x/d*uH; gl_PointSize=min(px,420.)*uPx; vT=aD.y; vA=uFade*aD.z*smoothstep(6.,40.,px)*smoothstep(1500.,420.,px); gl_Position=vA<.002?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(q*uK,1.); }`;
const voileF = `varying float vA,vT; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float r2=dot(p,p); if(r2>1.)discard; float a=(1.-r2); a*=a; a*=.72+.28*sin(p.x*3.3+vT*40.)*sin(p.y*2.9-vT*23.); gl_FragColor=vec4(mix(vec3(.30,.36,.62),vec3(.55,.40,.42),vT)*a*vA,1.); }`;

type Points = T.Points<T.BufferGeometry, T.ShaderMaterial>;
const doux = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const add = { blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true } as const;
export class Lointaines {
  readonly noms: Points; readonly voile: Points; private readonly rang = new Map<string, number>();
  /** `nord` : axe de la Voie lactée. `soleil` : place du Soleil, pour retrouver le plan de chaque photo. */
  constructor(nord: number[], place: (l: Lieu) => number[], mince: boolean) {
    const l = LIEUX.filter((x) => x.id === 'voielactee' || (x.rayon === 'galaxies' && x.forme === 'image' && !x.nue && x.vol?.sorte !== 'champ')); const n = l.length; const [N, C, K] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 4)]; const s = place(LIEUX.find((x) => x.id === 'soleil')!);
    l.forEach((x, i) => {
      this.rang.set(x.id, i); const el = x.vol?.sorte === 'ellip' || x.vol?.sorte === 'boule'; let v = nord;
      if (x.id !== 'voielactee') { const p = place(x); const z = new T.Vector3(s[0] - p[0], s[1] - p[1], s[2] - p[2]).normalize(); const X = new T.Vector3(0, 1, 0).cross(z).normalize(); const Y = new T.Vector3().crossVectors(z, X); const f = ((x.vol?.angle ?? 0) * Math.PI) / 180; const a = ((x.vol?.incl ?? 50) * Math.PI) / 180; v = X.multiplyScalar(-Math.sin(f) * Math.sin(a)).addScaledVector(Y, Math.cos(f) * Math.sin(a)).addScaledVector(z, Math.cos(a)).toArray(); }
      N.set(v, i * 3); C.set(el ? [1, 0.84, 0.64] : [0.68, 0.79, 1], i * 3); K[i * 4 + 3] = ((x.id.charCodeAt(0) * 7 + x.id.length * 13) % 97) / 98 + (el ? 1 : 0);
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aN', new T.BufferAttribute(N, 3)); g.setAttribute('aC', new T.BufferAttribute(C, 3)); g.setAttribute('aK', new T.BufferAttribute(K, 4));
    this.noms = new T.Points(g, new T.ShaderMaterial({ ...add, uniforms: { uPx: { value: 1 } }, vertexShader: nomV, fragmentShader: nomF })); this.noms.frustumCulled = false; this.noms.renderOrder = -1;
    // Voiles : un tirage fixe, plus serré près du plan local où les galaxies voisines se rangent.
    let h = 77; const r = () => ((h = (Math.imul(h, 1_664_525) + 1_013_904_223) >>> 0) / 4_294_967_296); const m = mince ? 34 : 72; const [P, D] = [new Float32Array(m * 3), new Float32Array(m * 4)];
    for (let i = 0; i < m; i++) { const a = r() * 6.283; const d = 0.6 + 13 * r() ** 1.6; P.set([Math.cos(a) * d, (r() - 0.5) * (1 + d * 0.45), Math.sin(a) * d], i * 3); D.set([(0.9 + 2.3 * r()) * (0.6 + d * 0.09), r(), 0.045 + 0.05 * r(), 0], i * 4); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(P, 3)); q.setAttribute('aD', new T.BufferAttribute(D, 4));
    this.voile = new T.Points(q, new T.ShaderMaterial({ ...add, uniforms: { uOff: { value: new T.Vector3() }, uCam: { value: new T.Vector3() }, uK: { value: 1 }, uPx: { value: 1 }, uFade: { value: 0 }, uH: { value: 800 } }, vertexShader: voileV, fragmentShader: voileF })); this.voile.frustumCulled = false; this.voile.renderOrder = -3;
  }
  a(l: Lieu) { return this.rang.has(l.id); }
  /** Place une galaxie nommée. `px` : son rayon à l'écran ; `large` : hauteur de l'écran ; `rel` : distance au centre de la vue, en largeurs de vue ; `portee` : distance de la vue à la Terre, en années-lumière ; `photo` : vrai si sa photo prend le relais. */
  met(l: Lieu, x: number, y: number, z: number, px: number, large: number, rel: number, portee: number, photo: boolean, force: number) {
    const i = this.rang.get(l.id)!; const p = this.noms.geometry.attributes.position as T.BufferAttribute; const k = this.noms.geometry.attributes.aK as T.BufferAttribute; p.setXYZ(i, x, y, z);
    const vu = force * doux(Math.log(1.5e5), Math.log(9e5), Math.log(Math.max(1, portee))) * (1 - doux(5, 9, rel)) * (1 - doux(large * 0.16, large * 0.42, px));
    k.setX(i, px); k.setY(i, vu); k.setZ(i, photo ? 1 - doux(4, 15, px) : 1 - doux(10, 34, px)); p.needsUpdate = k.needsUpdate = true;
  }
  montre(on: boolean, ratio: number) { this.noms.visible = on; if (!on) this.voile.visible = false; this.noms.material.uniforms.uPx.value = ratio; }
}
/** Force des voiles selon la largeur de la vue, en années-lumière. */
export const brumeK = (d: number) => doux(Math.log(7e5), Math.log(4e6), Math.log(Math.max(1, d))) * (1 - doux(Math.log(2.5e7), Math.log(1.6e8), Math.log(Math.max(1, d))));
