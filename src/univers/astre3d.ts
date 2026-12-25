import * as T from 'three';
import { firmament } from './firmament';
import { VOIE } from '../lib/gaia';
import * as N from './nuanceurs';

/** Pièces communes aux expériences en 3D : étoiles, planètes, trous noirs et fond de ciel. */
const un = (v: unknown): T.IUniform => ({ value: v });
export const AJOUT = { transparent: true, depthWrite: false, blending: T.AdditiveBlending } as const;
/** Couleur vue par l'œil d'un corps chauffé à cette température, d'après la loi de Planck. */
export function couleur(t: number): [number, number, number] {
  const k = Math.max(1000, Math.min(40_000, t)) / 100;
  const r = k <= 66 ? 255 : 329.7 * (k - 60) ** -0.1332; const g = k <= 66 ? 99.47 * Math.log(k) - 161.1 : 288.1 * (k - 60) ** -0.0755; const b = k >= 66 ? 255 : k <= 19 ? 0 : 138.5 * Math.log(k - 10) - 305;
  return [r, g, b].map((x) => (Math.max(0, Math.min(255, x)) / 255) ** 1.35) as [number, number, number];
}
const boule = (n: number) => new T.SphereGeometry(1, n * 2, n); let grosse: T.SphereGeometry | null = null;
const PLAN = () => new T.PlaneGeometry(2, 2);
/** Une étoile : sa surface qui bouillonne et sa lueur. */
export class Etoile {
  readonly o = new T.Group(); readonly m: T.ShaderMaterial; readonly h: T.ShaderMaterial; private halo: T.Mesh; r = 1; t = 5772; /** Part de rendu doré, comme sur les photos filtrées du Soleil. */ or = 0.22;
  /** De loin, on lisse la surface et on la pousse vers le blanc : l'œil verrait un disque éblouissant. */ private vif = 1;
  constructor(detail = 64) {
    this.m = new T.ShaderMaterial({ uniforms: { uMap: un(null), uCarte: un(0), uChaud: un(0), uJaune: un(1), uC: un(new T.Vector3(1, 1, 1)), uT: un(0), uCool: un(0), uLisse: un(0), uNaine: un(0), uPlat: un(0) }, vertexShader: N.soleilV, fragmentShader: N.soleilF });
    this.h = new T.ShaderMaterial({ ...AJOUT, uniforms: { uS: un(1), uC: un(new T.Vector3(1, 1, 1)), uX: un(new T.Vector3(1, 0, 0)), uY: un(new T.Vector3(0, 1, 0)), uPl: un(new T.Vector4(0, 1, 0, 1)), uI: un(1), uE: un(0.2), uCour: un(1), uT: un(0) }, vertexShader: N.quadV, fragmentShader: N.haloF });
    grosse ??= boule(64); this.o.add(new T.Mesh(detail > 40 ? grosse : boule(detail), this.m)); this.halo = new T.Mesh(PLAN(), this.h); this.halo.frustumCulled = false; this.halo.renderOrder = 3; this.o.add(this.halo); if (detail <= 40) { this.vif = 1.5; this.or = 0; this.m.uniforms.uLisse.value = 0.75; }
  }
  /** Rayon à l'écran, température, et taille de la lueur en rayons. */
  regle(r: number, t: number, lueur = 5, force = 1) {
    this.r = r; this.t = t; const c = couleur(t).map((x) => x * this.vif) as [number, number, number]; const u = this.m.uniforms; this.o.children[0].scale.setScalar(r); (u.uC.value as T.Vector3).set(...c); u.uCool.value = Math.max(0, Math.min(1, (4600 - t) / 1100)); u.uChaud.value = Math.max(0, Math.min(0.72, (t - 5900) / 4300)); u.uJaune.value = Math.max(0, Math.min(1, (7000 - t) / 1150)) * Math.max(0.35, Math.min(1, (t - 2500) / 2200)) * (1 - u.uCool.value * 0.75) * this.or;
    const h = this.h.uniforms; h.uS.value = r * lueur; h.uE.value = 1 / lueur; h.uI.value = force; const m = Math.max(...c); (h.uC.value as T.Vector3).set(c[0] / m, c[1] / m, c[2] / m);
  }
  avance(temps: number, cam: T.Camera) { this.m.uniforms.uT.value = this.h.uniforms.uT.value = temps; const e = cam.matrixWorld.elements; (this.h.uniforms.uX.value as T.Vector3).set(e[0], e[1], e[2]); (this.h.uniforms.uY.value as T.Vector3).set(e[4], e[5], e[6]); }
  dispose() { this.m.dispose(); this.h.dispose(); }
}
const planeteV = 'varying vec3 vL,vN,vW; void main(){ vL=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const planeteF = `precision highp float; float h1(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float br(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*br(p); p=p*2.07+5.3; a*=.5; } return s; }
uniform vec3 uA,uB,uC; uniform float uGaz,uG,uT; uniform vec3 uSol[4]; uniform vec3 uLum[4]; varying vec3 vL,vN,vW;
void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vW); vec3 c; if(uGaz>.5){ vec3 q=vec3(vL.x*1.6,vL.y*7.,vL.z*1.6)+uG; float w=fb(vL*5.+vec3(uT*.02,0.,uG)); float b=br(vec3(uG,vL.y*7.+w*.9,1.))*.6+br(vec3(uG+4.,vL.y*17.+w*1.6,2.))*.4; c=mix(uA,uB,smoothstep(.25,.75,b)); c=mix(c,uC,smoothstep(.62,.8,fb(q+w*2.))*.7); }
 else { float h=fb(vL*2.1+uG); float d=fb(vL*9.+uG*2.); c=mix(uA,uB,smoothstep(.44,.52,h+d*.12-.06)); c=mix(c,uC,smoothstep(.55,.72,fb(vL*4.3+uG*3.+vec3(uT*.012,0.,0.)))*.8); c*=.75+.5*d; }
 vec3 o=c*.012; for(int i=0;i<4;i++){ vec3 l=uSol[i]-vW; float k=dot(n,normalize(l)); o+=c*uLum[i]*max(k,0.); o+=uLum[i]*vec3(.35,.55,1.)*pow(1.-max(dot(n,v),0.),3.)*smoothstep(-.25,.6,k)*.35; } gl_FragColor=vec4(pow(o,vec3(.45)),1.); }`;
const TEINTES: [string, string, string][] = [['#123a66', '#4d6b35', '#dfe8ee'], ['#7a3a1d', '#b5683a', '#d8a878'], ['#6d6a66', '#95908a', '#b8b3aa'], ['#8a6c3c', '#c9ab72', '#e9d9b0']];
const GAZ: [string, string, string][] = [['#a8764c', '#e3cfae', '#f3ead8'], ['#b99b62', '#ead9a8', '#f4ead0'], ['#2c5aa8', '#5d8fd6', '#cfe0f6'], ['#6fa9b8', '#a7d3d8', '#e2f2f2']];
export class Planete {
  readonly o: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  constructor(gaz: boolean, graine: number) { const p = (gaz ? GAZ : TEINTES)[Math.abs(graine) % 4]; const c = (s: string) => { const k = new T.Color(s); return un(new T.Vector3(k.r, k.g, k.b)); }; this.o = new T.Mesh(boule(28), new T.ShaderMaterial({ uniforms: { uA: c(p[0]), uB: c(p[1]), uC: c(p[2]), uGaz: un(gaz ? 1 : 0), uG: un((graine * 1.37) % 20), uT: un(0), uSol: un([0, 1, 2, 3].map(() => new T.Vector3())), uLum: un([0, 1, 2, 3].map(() => new T.Vector3())) }, vertexShader: planeteV, fragmentShader: planeteF })); }
  dispose() { this.o.geometry.dispose(); this.o.material.dispose(); }
}
const trouF = `precision highp float; varying vec2 vQ; uniform float uT; uniform vec3 uX,uY; float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float br(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
void main(){ float r=length(vQ)*6.; if(r>6.) discard; vec3 V=cross(uX,uY); float inc=clamp(abs(V.y),.06,1.); vec2 ax=normalize(vec2(uX.y,uY.y)+1e-5); vec2 q=vec2(dot(vQ,vec2(ax.y,-ax.x)),dot(vQ,ax))*6.; float a=atan(q.y,q.x);
 // Le disque vu de biais, et son image repliée au-dessus et au-dessous par la gravité.
 vec2 d=vec2(q.x,q.y/inc); float rd=length(d); float an=atan(d.y,d.x); float n=br(vec2(an*3.+uT*2.2/pow(max(rd,1.),1.5)*2.,rd*3.))*.6+br(vec2(an*9.+uT*3./pow(max(rd,1.),1.5),rd*8.))*.4; float dop=pow(1./(1.+.42*q.x/max(rd,.1)),3.); float D=smoothstep(1.5,1.9,rd)*pow(2./max(rd,1.),2.2)*smoothstep(5.6,3.,rd)*(.35+1.1*n)*dop; float devant=step(q.y,0.);
 float arc=exp(-pow((r-1.42)/.13,2.))*(1.-inc*.4)*(.6+.5*n)*pow(1./(1.+.42*q.x/max(r,.1)),3.); float ph=exp(-pow((r-1.12)/.035,2.)); float trou=smoothstep(1.06,1.,r); vec3 ch=mix(vec3(1.,.34,.08),vec3(1.,.86,.66),clamp(D*.9,0.,1.)); vec3 o=ch*D*mix(1.-trou,1.,devant)+vec3(1.,.74,.45)*(arc+ph*.9); float al=max(trou,clamp(D*1.2,0.,1.)); o*=1.6; gl_FragColor=vec4(1.-exp(-o),max(al,max(o.r,.0)*.8)); }`;
export class TrouNoir {
  readonly o: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  constructor() { this.o = new T.Mesh(PLAN(), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: un(1), uT: un(0), uX: un(new T.Vector3()), uY: un(new T.Vector3()) }, vertexShader: N.quadV, fragmentShader: trouF })); this.o.frustumCulled = false; this.o.renderOrder = 4; }
  avance(t: number, cam: T.Camera) { const e = cam.matrixWorld.elements; const u = this.o.material.uniforms; u.uT.value = t; (u.uX.value as T.Vector3).set(e[0], e[1], e[2]); (u.uY.value as T.Vector3).set(e[4], e[5], e[6]); }
  dispose() { this.o.geometry.dispose(); this.o.material.dispose(); }
}
/** Le vrai ciel tout autour : la Voie lactée photographiée et les étoiles du catalogue, à leur place. */
export function fond(ratio: number, force = 1, pret: () => void = () => undefined) {
  const g = new T.Group(); const gal = new T.Matrix4().makeRotationX(1.05); const v = firmament(gal, { uSun: un(new T.Vector3(0, -9, 0)), uEtoiles: un(1) }, ratio, pret, true); v.o.renderOrder = -8;
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: { uMap: v.uCarteCiel, uOk: v.uCielPret, uM: v.uCielMat, uF: un(force) }, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: `precision highp float; varying vec3 vD; uniform sampler2D uMap; uniform float uOk,uF; uniform mat3 uM; ${VOIE} void main(){ if(uOk<.5){ gl_FragColor=vec4(0.,0.,0.,1.); return; } vec3 g=uM*normalize(vD); vec2 q=galq(g); float px=length(dFdx(normalize(vD))); vec3 c=voie(uMap,q,px)*.5; float gris=pow(dot(c,vec3(.333)),1./2.2); c+=tapis(g,px,gris)*(.14+.6*gris); c*=uF; gl_FragColor=vec4(pow(c,vec3(1./2.2))+(gh(gl_FragCoord.xy)-.5)/255.,1.); }` });
  const s = new T.Mesh(boule(20), m); s.frustumCulled = false; s.renderOrder = -9; g.add(s, v.o); return { o: g, fin: () => { v.fin(); m.dispose(); } };
}
