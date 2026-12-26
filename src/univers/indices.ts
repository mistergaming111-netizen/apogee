import * as T from 'three';
import { Scene3 } from './scene3';

/** Un échantillon de roche en gros plan. La surface est calculée une fois dans une texture (hauteur et matière), puis éclairée avec de vraies ombres rasantes. */
export type Roche = 'galets' | 'forage' | 'taches';
/** Largeur montrée, en millimètres. */
export const LARGE: Record<Roche, number> = { galets: 160, forage: 110, taches: 90 };
export const [GANGUE, GALET, VEINE, BORD, COEUR, POUDRE, TROU] = [0, 1, 2, 3, 4, 5, 6];
const N = 1024;
const BRUIT = `
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*br(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}`;
/** p est en millimètres. Rend hauteur (mm), matière, taille de l'objet (mm), teinte. */
const CUIT = `precision highp float;varying vec2 v;uniform float uL;${BRUIT}
float gris=0.;
vec4 galet(vec2 p,float pas,float seuil,float g,vec4 sol){vec2 c=floor(p/pas);vec4 o=sol;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 k=c+vec2(i,j);vec2 a=h2(k+g);if(h1(k*1.7+g+4.)>seuil)continue;vec2 d=p-(k+.22+a*.56)*pas;float w=h1(k+g+9.)*6.283;d=mat2(cos(w),-sin(w),sin(w),cos(w))*d;float r=pas*(.2+.27*h1(k+g+21.));float al=.62+.35*h1(k+g+31.);d.y/=al;float e=r*(1.+.1*(br(d/r*1.3+a*40.)-.5));float q=length(d)/e;if(q<1.){float b=sqrt(1.-q*q*.93);float h=r*al*(.62*b-.26+.2*(h1(k+g+41.)-.5))+.16*fb(p*.9);if(h>o.x)o=vec4(h,1.,r*2.,h1(k+g+51.));}}return o;}
float trait(vec2 p,vec2 d,float o,float f){vec2 n=vec2(-d.y,d.x);return abs(dot(p,n)-o+f*(fb(p*.035+o)-.5)+.8*(br(p*.5)-.5));}
vec4 sol(vec2 p){vec4 o;gris=0.;

#if #K==0
{float h=1.6*fb(p*.08)+1.1*fb(p*.35)+.5*fb(p*1.6);o=vec4(h-1.4,0.,0.,fb(p*.05));o=galet(p,5.,.6,3.,o);o=galet(p,11.,.62,7.,o);o=galet(p,24.,.6,13.,o);o=galet(p,46.,.42,29.,o);}
#elif #K==1
{float h=1.5*fb(p*.025)+.35*fb(p*.22)+.12*fb(p*1.3);float f=abs(br(p*.036+7.)+.12*br(p*.21)-.56);h-=.55*smoothstep(.018,.0,f)*smoothstep(.35,.6,br(p*.05+30.));o=vec4(h,0.,0.,fb(p*.06));
 float t=trait(p,normalize(vec2(1.,.35)),-17.,16.);if(t<.75){o=vec4(h+.28*(1.-t/.75),2.,1.5,.5);}float t2=trait(p,normalize(vec2(.3,1.)),-31.,12.);if(t2<.45)o=vec4(h+.2,2.,.9,.5);
 vec2 c=vec2(6.,2.);float r=length(p-c);float tas=3.1*exp(-pow(max(0.,r-11.)/5.5,1.6))*(.75+.6*fb(p*.13+2.))*smoothstep(7.8,10.,r);float w=atan(p.y-c.y,p.x-c.x);tas*=.65+.5*br(vec2(w*2.2+9.,1.));float moite=.3*fb(p*1.1)+.16*br(p*3.);gris=smoothstep(.02,.4,tas+.25*(fb(p*.5)-.5));gris=max(gris,smoothstep(11.,9.,r));o.x=mix(o.x,h+tas+moite*min(1.,tas),gris);if(gris>.5)o=vec4(o.x,5.,0.,fb(p*.5));if(r<8.)o=vec4(mix(h,-22.+1.5*fb(p*.6),smoothstep(8.,6.6,r)),6.,16.,.5);
 vec2 c2=vec2(-27.,-19.);float r2=length(p-c2);float t3=1.3*exp(-pow(max(0.,r2-9.)/3.,1.6))*(.6+.8*fb(p*.2));float g2=smoothstep(.02,.35,t3+.2*(fb(p*.5)-.5));if(r2<8.)o=vec4(mix(h,-5.+.8*fb(p*.6),smoothstep(8.,7.,r2)),6.,16.,.5);else if(g2>0.&&r>=8.){o.x=mix(o.x,h+t3+.2*fb(p*1.2),g2);gris=max(gris,g2);if(g2>.5)o=vec4(o.x,5.,0.,fb(p*.5));}}
#else
{float h=2.2*fb(p*.03)+.5*fb(p*.2)+.22*fb(p*.9)+.08*br(p*4.);o=vec4(h,0.,0.,fb(p*.05));
 for(int s=0;s<3;s++){float pas=s==0?8.5:s==1?5.2:3.;float g=float(s)*17.+5.;vec2 c=floor(p/pas);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 k=c+vec2(i,j);if(h1(k+g)>.42)continue;vec2 a=h2(k+g+3.);vec2 d=p-(k+.25+a*.5)*pas;float ta=pas*(.17+.15*h1(k+g+8.));float q=length(d)*(1.+.55*(br(d/ta*1.1+a*30.)-.5))/ta;if(q<1.&&o.y<.5){float bord=smoothstep(.62,.72,q);o=vec4(h-.06*(1.-q)+.05*bord,bord>.5?3.:4.,ta*2.,q);}}}
 float t=trait(p,normalize(vec2(1.,-.28)),27.,20.);if(t<2.6)o=vec4(h+.7*(1.-t/2.6)+.18*fb(p*.9),2.,5.2,fb(p*.3));float t2=trait(p,normalize(vec2(1.,-.2)),-31.,16.);if(t2<1.6)o=vec4(h+.45*(1.-t2/1.6),2.,3.2,fb(p*.3));}
#endif
return o;}
vec3 teinte(vec2 p,vec4 m){int k=int(m.y+.5);float g=fb(p*2.7);float g2=br(p*9.);vec3 c;
if(#K==0){vec3 t=m.w<.35?vec3(.20,.165,.145):m.w<.65?vec3(.29,.215,.17):m.w<.85?vec3(.15,.14,.145):vec3(.37,.285,.22);c=k==1?t*(.8+.4*g)*(.92+.16*g2):vec3(.35,.20,.12)*(.62+.72*g)*(.84+.32*g2);}
else if(#K==1){c=mix(vec3(.40,.215,.125),vec3(.31,.19,.13),smoothstep(.4,.62,m.w))*(.72+.5*g)*(.9+.2*g2);if(k==2)c=vec3(.66,.61,.55)*(.8+.36*g);c=mix(c,vec3(.27,.28,.285)*(.8+.3*g+.14*g2),gris);if(k==6)c=vec3(.2,.205,.21)*(.75+.5*g);}
else{c=mix(vec3(.37,.155,.085),vec3(.29,.145,.09),smoothstep(.4,.62,m.w))*(.68+.58*g)*(.88+.24*g2);if(k==2)c=vec3(.70,.65,.58)*(.76+.42*g);if(k==3)c=vec3(.055,.062,.072)*(.7+.7*g);if(k==4)c=vec3(.50,.42,.32)*(.78+.4*g);}
if(k!=5&&k!=6&&k!=3)c=mix(c,vec3(.42,.225,.125),(#K==0?.42:.2)*fb(p*.12)*(1.-gris));return c;}
void main(){vec2 p=v*uL;vec4 m=sol(p);
#ifdef PEAU
gl_FragColor=vec4(sqrt(teinte(p,m)),1.);
#else
gl_FragColor=m;
#endif
}`;
const VS = `varying vec2 u;varying vec3 w;uniform sampler2D uH;uniform float uL;void main(){u=uv;vec3 p=vec3((uv.x-.5)*uL,texture2D(uH,uv).x,(.5-uv.y)*uL);w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const FS = `precision highp float;varying vec2 u;varying vec3 w;uniform sampler2D uH;uniform sampler2D uT;uniform float uL;uniform vec3 uS;uniform vec3 uO;uniform vec4 uM;${BRUIT}
float H(vec2 q){return texture2D(uH,q).x;}
void main(){vec4 m=texture2D(uH,u);float e=1./${N}.;float mm=uL*e;vec3 n=normalize(vec3(H(u-vec2(e,0))-H(u+vec2(e,0)),2.*mm,H(u+vec2(0,e))-H(u-vec2(0,e))));vec2 p=w.xz;
int k=int(m.y+.5);vec3 c=texture2D(uT,u).xyz;c*=c;
float om=1.;float bj=h1(gl_FragCoord.xy)*.8+.4;for(int i=0;i<26;i++){float d=mm*(1.2+float(i)*float(i)*.13)*bj;vec3 q=w+uS*d;vec2 z=vec2(q.x/uL+.5,.5-q.z/uL);if(z.x<0.||z.x>1.||z.y<0.||z.y>1.)break;om=min(om,1.-clamp((H(z)-q.y)/(.12+d*.09),0.,1.));}
float ao=0.;for(int i=0;i<8;i++){float a=float(i)*.785+bj;float r=mm*(5.+9.*float(i-(i/3)*3));ao+=clamp((H(u+vec2(cos(a),sin(a))*r/uL)-w.y)/r,0.,1.2);}ao=1./(1.+ao*.34);if(#K==1)ao*=exp(min(0.,w.y+.4)*.16);
float l=max(dot(n,uS),0.);vec3 V=normalize(uO-w);vec3 hv=normalize(uS+V);float sp=pow(max(dot(n,hv),0.),k==2||k==1?40.:14.)*(k==2?.2:k==1?.09:.025);
vec3 o=c*(l*om*vec3(2.35,2.1,1.8)+ao*(.2+.16*n.y)*vec3(.95,.8,.68))+sp*om*l*2.;
if(uM.w>0.){float d=abs(length(p-uM.xy)-uM.z)/(length(uO-w)*.0016);o=mix(o,vec3(1.,.72,.25),(1.-smoothstep(1.,2.,d))*uM.w);}
float b=max(abs(u.x-.5),abs(u.y-.5));o*=smoothstep(.5,.44,b);o=o*(2.51*o+.03)/(o*(2.43*o+.59)+.14);gl_FragColor=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),1.);}`;
export interface Vu { matiere: number; taille: number; x: number; z: number }
export class Echantillon extends Scene3 {
  private rt: T.WebGLRenderTarget; private peau: T.WebGLRenderTarget; private m: T.ShaderMaterial; private pix = new Float32Array(N * N * 4); readonly large: number;
  private az = 0.5; private el = 1.0; private d = 0; private dv: number; private but = new T.Vector3(); private halo = 0; /** Direction du Soleil autour de l'échantillon, et sa hauteur. */ soleil = 0.7; haut = 0.42;
  constructor(cv: HTMLCanvasElement, readonly sorte: Roche) {
    super(cv); const L0 = (this.large = LARGE[sorte]); const k = sorte === 'galets' ? 0 : sorte === 'forage' ? 1 : 2; this.dv = L0 * 0.68; this.d = L0 * 1.05; this.cam.near = 1; this.cam.far = L0 * 8;
    this.rt = new T.WebGLRenderTarget(N, N, { type: T.FloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
    const cuit = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { uL: { value: L0 } }, vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: CUIT.replace(/#K/g, String(k)) })); cuit.frustumCulled = false;
    const s = new T.Scene(); s.add(cuit); this.r.setRenderTarget(this.rt); this.r.render(s, this.cam); this.r.readRenderTargetPixels(this.rt, 0, 0, N, N, this.pix); const G = 2048; this.peau = new T.WebGLRenderTarget(G, G, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: this.r.capabilities.getMaxAnisotropy(), depthBuffer: false }); cuit.material.defines = { PEAU: 1 }; cuit.material.needsUpdate = true; this.r.setRenderTarget(this.peau); this.r.render(s, this.cam); this.r.setRenderTarget(null); cuit.geometry.dispose(); cuit.material.dispose();
    this.m = new T.ShaderMaterial({ uniforms: { uH: { value: this.rt.texture }, uT: { value: this.peau.texture }, uL: { value: L0 }, uS: { value: new T.Vector3(0, 1, 0) }, uO: { value: this.cam.position }, uM: { value: new T.Vector4() } }, vertexShader: VS, fragmentShader: FS.replace(/#K/g, String(k)) });
    const g = new T.Mesh(new T.PlaneGeometry(1, 1, 420, 420), this.m); g.frustumCulled = false; this.scene.add(g);
  }
  tourne(dx: number, dy: number) { this.az -= dx * 0.005; this.el = Math.min(1.5, Math.max(0.42, this.el + dy * 0.004)); }
  zoom(k: number) { this.dv = Math.min(this.large * 0.95, Math.max(this.large * 0.2, this.dv * k)); }
  avance(dt: number) {
    this.d += (this.dv - this.d) * Math.min(1, dt * 5); const c = Math.cos(this.el); const large = Math.max(1, 1.15 / this.cam.aspect); this.cam.position.set(Math.sin(this.az) * c, Math.sin(this.el), Math.cos(this.az) * c).multiplyScalar(this.d * large).add(this.but); this.cam.lookAt(this.but);
    const h = Math.cos(this.haut); (this.m.uniforms.uS.value as T.Vector3).set(Math.sin(this.soleil) * h, Math.sin(this.haut), Math.cos(this.soleil) * h); this.halo = Math.max(0, this.halo - dt * 0.12); (this.m.uniforms.uM.value as T.Vector4).w = Math.min(1, this.halo * 2);
  }
  /** Ce que montre la surface sous le doigt, en pixels de la toile. */
  touche(px: number, py: number): Vu | null {
    const o = this.cam.position; const v = new T.Vector3((px / this.cv.clientWidth) * 2 - 1, 1 - (py / this.cv.clientHeight) * 2, 0.5).unproject(this.cam).sub(o).normalize(); if (v.y > -0.05) return null;
    const lit = (x: number, z: number) => { const i = Math.floor((x / this.large + 0.5) * N); const j = Math.floor((0.5 - z / this.large) * N); return i < 0 || j < 0 || i >= N || j >= N ? -1 : (j * N + i) * 4; };
    let t = (12 - o.y) / v.y; const pas = this.large / N; for (let k = 0; k < 900; k++, t += pas) { const [x, y, z] = [o.x + v.x * t, o.y + v.y * t, o.z + v.z * t]; const i = lit(x, z); if (y < -30) return null; if (i >= 0 && this.pix[i] >= y) { const r = { matiere: Math.round(this.pix[i + 1]), taille: this.pix[i + 2], x, z }; /* Une veine est plus fine qu'un doigt : on l'attrape aussi juste à côté. */ if (r.matiere === GANGUE) for (let q = 0; q < 24; q++) { const e = 0.8 + (q >> 3) * 0.8; const j = lit(x + Math.cos(q * 0.785) * e, z + Math.sin(q * 0.785) * e); if (j >= 0 && Math.round(this.pix[j + 1]) === VEINE) { r.matiere = VEINE; r.taille = 3; break; } } this.halo = 1; (this.m.uniforms.uM.value as T.Vector4).set(x, z, Math.max(2, r.taille * 0.62), 1); return r; } }
    return null;
  }
  dispose() { this.rt.dispose(); this.peau.dispose(); super.dispose(); }
}
