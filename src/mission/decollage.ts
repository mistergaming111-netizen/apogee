import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { finesse, plancher } from '../lib/confort';
import type { Lanceur } from '../lib/lanceurs';
import { alt, RT, spin, type Vol } from '../lib/vol';
import { carteUrl, SURF } from '../univers/surfaces';
import { jette, modele, reflets, treillis, type Ergol, type Jet, type Modele3D } from './modeles';
import { officiel, precharge, tourMobile } from './officiels';

/**
 * Le lancement en trois dimensions, en mètres. La fusée reste au centre et le monde défile autour d'elle : rien ne tremble, même à 200 km.
 * Le ciel, le sol et la Terre sont calculés point par point : un rayon part de l'œil, traverse l'air et touche une vraie sphère.
 */
export type Vue3 = 'auto' | 'sol' | 'suivi' | 'bord';
const un = <X>(value: X) => ({ value });
const PI = Math.PI;
/** Longitude du pas de tir, et ce qu'on voit autour : 0 côte plate, 1 steppe, 2 forêt au bord de la mer, 3 pointe herbeuse au-dessus de l'océan. */
const SITE: Record<string, [number, number]> = { soyouz: [63.3, 1], energia: [63.3, 1], ariane6: [-52.8, 2], electron: [177.9, 3], lvm3: [80.2, 2], starship: [-97.2, 0] };
/** Les moteurs d'un même étage ne brûlent pas tous la même chose : couleur du cœur, du jet, et traînée laissée derrière. */
const FEU: Record<Ergol, { a: string; b: string; c: string; long: number; fumee: number; clair: number }> = {
  kero: { a: '#fff2d6', b: '#ffb45a', c: '#ff5f1c', long: 11, fumee: 0.45, clair: 1 }, h2: { a: '#eaf1ff', b: '#8ea6ee', c: '#c77a5a', long: 8, fumee: 0.06, clair: 0.34 }, ch4: { a: '#eae6ff', b: '#8f8cff', c: '#ff7d52', long: 10, fumee: 0.16, clair: 0.7 }, poudre: { a: '#fffaf0', b: '#ffd07a', c: '#ff7a24', long: 13, fumee: 1, clair: 1.5 }, hydra: { a: '#ffeedd', b: '#ffae78', c: '#e0603a', long: 7, fumee: 0.2, clair: 0.42 },
};
const BRUIT = `float hs(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13+p.y); }
float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y); }
/* Du bruit a plusieurs tailles, qui s'efface sous la finesse d'un pixel e. */
float fb(vec2 p,float e){ float a=.5,s=0.,n=0.; for(int i=0;i<6;i++){ float k=smoothstep(1.2,.35,e); if(k<=0.){ s+=a*.5; n+=a; } else { s+=a*mix(.5,nz(p),k); n+=a; } p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; e*=2.; a*=.5; } return s/n; }`;
const cielV = 'varying vec2 vU; void main(){ vU=position.xy; gl_Position=vec4(position.xy,1.,1.); }';
const cielF = `precision highp float; varying vec2 vU; uniform mat4 uInv; uniform mat3 uTerre; uniform vec3 uSun,uCam; uniform float uX,uPix,uOk,uSite,uFeu,uT,uGraine; uniform sampler2D uMap;
const float R=6371.; ${BRUIT}
/* Distance jusqu'a la sphere de rayon R+s, depuis la hauteur h. Ecrite pour rester juste au ras du sol. */
vec2 coupe(float h,float y,float s){ float b=y*(R+h),c=(h-s)*(2.*R+h+s),q=b*b-c; if(q<0.) return vec2(-1.); q=sqrt(q); float t1=b>0.?-b-q:-b-q; float t2=b<0.?-b+q:-b+q; if(b<0.&&c>0.) t1=c/(-b+q); if(b>0.&&c<0.) t2=-c/(b+q); return vec2(t1,t2); }
float nuee(vec2 p,float e){ float g=fb(p*.045+uGraine,e*.045); return smoothstep(.56,.80,fb(p*.42+g*3.,e*.42)*.55+g*.56); }
void main(){ vec4 w=uInv*vec4(vU,1.,1.); vec3 d=normalize(w.xyz); float h=uCam.y; vec2 g=coupe(h,d.y,0.); bool sol=g.x>0.&&d.y<0.; float tg=sol?g.x:1e6;
 vec3 br=vec3(.0058,.0135,.0331),c=vec3(0.),tv=vec3(1.); float bm=.0042;
 vec3 li=exp(-(br*8.+bm*1.2)/max(.12,uSun.y));
 if(sol){ vec2 q=vec2(d.x*tg+uX,d.z*tg+uCam.z); float e=tg*uPix/max(.05,-d.y),en=tg*uPix; vec3 n=normalize(vec3(d.x*tg,R+h+d.y*tg,d.z*tg)); float near=smoothstep(60.,14.,h)*smoothstep(1500.,250.,length(q));
  vec3 k=vec3(.03,.055,.10); float mer=0.;
  if(uOk>.5){ vec3 o=uTerre*n; vec2 uv=vec2(atan(o.x,o.z)/6.2831853+.5,asin(clamp(o.y,-1.,1.))/3.14159265+.5); k=pow(textureLod(uMap,uv,max(0.,log2(en/10.4))).rgb,vec3(1.9)); mer=smoothstep(.0,.05,k.b-k.r*1.05); k*=.86+.28*fb(q*.12,en*.12); }
  if(near>0.){ float a=fb(q*.9+3.,e*.9),b=fb(q*9.,e*9.),f=fb(q*90.,e*90.); vec3 s; float m2=0.;
   if(uSite>.5&&uSite<1.5){ s=mix(vec3(.26,.20,.115),vec3(.155,.135,.075),smoothstep(.35,.65,a)); s*=.75+.5*b; s=mix(s,vec3(.34,.29,.20),smoothstep(.62,.72,fb(q*2.3+9.,e*2.3))*.6); }
   else { vec3 v1=uSite>2.5?vec3(.115,.17,.05):uSite>1.5?vec3(.022,.060,.020):vec3(.055,.085,.032),v2=uSite>2.5?vec3(.20,.21,.085):uSite>1.5?vec3(.045,.085,.028):vec3(.135,.135,.066); s=mix(v1,v2,smoothstep(.38,.62,b*.6+a*.4)); s*=.6+.8*f; float cote=uSite>2.5?.45:.62; float bord=q.x-cote-(fb(vec2(q.y*.55,1.),e)-.5)*.9; float lag=uSite<.5?smoothstep(.60,.63,fb(q*1.15+vec2(21.,4.),e*1.15))*smoothstep(-.4,-1.2,q.x):0.; s=mix(s,vec3(.42,.36,.26)*(.8+.4*f),smoothstep(-.11,-.05,bord)); m2=max(smoothstep(-.012,.012,bord),lag); vec3 eau=mix(vec3(.030,.085,.095),vec3(.008,.030,.055),smoothstep(0.,1.2,bord)); float v=fb(q*vec2(26.,9.)+vec2(uT*.35,0.),e*22.); eau+=smoothstep(.66,.84,v)*.022; float ec=smoothstep(.05,.0,abs(bord-.03-.02*sin(uT*.5+q.y*9.)))*step(.45,fb(q*vec2(30.,60.),e*40.)); s=mix(s,eau,m2); s=mix(s,vec3(.55),ec*.7*(1.-lag)); }
   /* Aire de beton, chemin des chenilles et routes de service. */
   float r=length(q); float al=smoothstep(.150,.146,max(abs(q.x),abs(q.y)))*(uSite>1.5?1.:1.); vec3 bet=vec3(.30,.29,.27)*(.75+.4*fb(q*60.,e*60.))*(1.-.12*step(.94,max(fract(q.x*40.),fract(q.y*40.)))*smoothstep(.02,.004,e)); bet*=1.-.45*smoothstep(.075,.0,r); float rt=max(smoothstep(.020,.018,abs(q.y+.01))*step(q.x,0.),max(smoothstep(.006,.005,abs(abs(q.x+.34)-.0))*step(abs(q.y),2.4),smoothstep(.166,.160,abs(r-.0))*step(.150,r)*.8)); s=mix(s,vec3(.23,.215,.185)*(.8+.4*f),rt*.85*(1.-m2)); s=mix(s,bet,al);
   s+=vec3(1.,.50,.18)*uFeu*exp(-r*r/.012)*1.7; k=mix(k,s,near); mer=mix(mer,m2,near); }
  float nl=max(0.,dot(n,uSun)); c=k*(li*nl*3.3+vec3(.16,.22,.32)*.9); vec3 hv=normalize(uSun-d); float sp=pow(max(0.,dot(n,hv)),mix(90.,260.,step(h,20.))); c+=li*sp*mer*1.1;
  /* L'ombre des nuages sur le sol. */
  vec2 qs=q+uSun.xz/uSun.y*2.; c*=1.-.42*nuee(qs,en); }
 vec2 nn=coupe(h,d.y,2.); float t2=h<2.?nn.y:nn.x; if((h>=2.&&nn.x>0.&&d.y<0.)||h<2.){ if(t2>0.&&t2<tg&&t2<900.+h*60.){ vec2 q=vec2(d.x*t2+uX,d.z*t2+uCam.z); float e=t2*uPix/max(.06,abs(d.y)); float a=nuee(q,e); if(a>.002){ float o=nuee(q+uSun.xz*.55,e); float den=fb(q*1.9+5.,e*1.9); vec3 n2=normalize(vec3(d.x*t2,R+h+d.y*t2,d.z*t2)); float nl=max(0.,dot(n2,uSun)); vec3 cl=li*(nl*2.6)*(1.-.45*o*a)*(.82+.36*den)+vec3(.20,.26,.36)*.75; if(h<2.) cl*=mix(1.,.62,a); float al=a*smoothstep(900.+h*60.,300.+h*30.,t2)*(h<2.?smoothstep(.02,.10,d.y):1.); c=mix(c,cl,al*.95); } } }
 /* L'air lui-meme : la lumiere du Soleil, diffusee vers l'oeil tout le long du rayon. */
 vec2 at=coupe(h,d.y,75.); float t0=h>75.?at.x:0.,t1=min(at.y,tg); if((h<=75.||at.x>0.)&&t1>t0){ float pw=h<12.?2.2:1.; if(h>=12.&&sol) pw=.6; float L=t1-t0; vec3 so=vec3(0.),od=vec3(0.); float mu=dot(d,uSun),pr=.0597*(1.+mu*mu),gg=.76,pm=.1194*(1.-gg*gg)*(1.+mu*mu)/((2.+gg*gg)*pow(1.+gg*gg-2.*gg*mu,1.5)); float a=0.; for(int i=0;i<18;i++){ float f1=pow((float(i)+1.)/18.,pw),ds=(f1-a)*L,t=t0+(a+f1)*.5*L; a=f1; float y=h+d.y*t+(t*t*(1.-d.y*d.y))/(2.*(R+h)); if(h>30.) y=length(vec3(d.x*t,R+h+d.y*t,d.z*t))-R; y=max(y,0.); float r1=exp(-y/8.),m1=exp(-y/1.2); vec3 dt=(br*r1+bm*1.1*m1)*ds; vec3 su=exp(-(br*8.*r1+bm*1.2*m1)/max(.12,uSun.y)); so+=exp(-(od+dt*.5))*su*(br*r1*pr+bm*m1*pm)*ds; od+=dt; } tv=exp(-od); c=c*tv+so*22.; }
 /* Le Soleil. */
 if(!sol){ float s=dot(d,uSun); c+=tv*(vec3(60.)*smoothstep(.99994,.99998,s)+vec3(1.,.9,.75)*pow(max(s,0.),900.)*1.6); }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/** Le jet : un cône souple, plus large et plus pâle à mesure que l'air disparaît. */
export const jetV = `uniform float uR,uL,uVide,uT; varying float vS; varying vec3 vN,vP; float prof(float s){ float o=mix(.55,5.2,uVide); return uR*(.92+o*pow(s,mix(1.1,.62,uVide)))*mix(1.,1.-s*.35,1.-uVide); }
void main(){ float s=uv.y; s=1.-s; vS=s; float a=atan(position.x,position.z); float r=prof(s)*(1.+.05*sin(uT*31.+s*17.+a*3.)*s*(1.-uVide)); vec3 p=vec3(sin(a)*r,-s*uL,cos(a)*r); float dr=(prof(min(1.,s+.02))-prof(max(0.,s-.02)))/(.04*uL); vec3 n=normalize(vec3(sin(a),dr,cos(a))); vN=normalize(normalMatrix*n); vec4 v=modelViewMatrix*vec4(p,1.); vP=v.xyz; gl_Position=projectionMatrix*v; }`;
export const jetF = `precision highp float; uniform vec3 uA,uB,uC; uniform float uK,uVide,uT,uGraine,uDia; varying float vS; varying vec3 vN,vP; ${BRUIT}
void main(){ float f=abs(dot(normalize(vN),normalize(-vP))); float a=atan(vN.x,vN.z); float b=fb(vec2(a*1.6+uGraine,vS*7.-uT*9.),.01)*.68+fb(vec2(a*4.3-uGraine,vS*23.-uT*21.),.02)*.32; float bord=pow(f,mix(1.7,2.6,uVide)); float fin=mix(smoothstep(1.,.25,vS+(b-.5)*.55),pow(1.-vS,1.8),uVide); float dia=1.+uDia*(1.-uVide)*pow(.5+.5*cos(vS*46.),6.)*exp(-vS*3.4)*1.6;
 float q=vS+(1.-f)*.40+(b-.5)*.30; vec3 c=mix(mix(vec3(.72,.86,1.)*1.7,uA*1.5,smoothstep(.0,.07,vS)),uB*1.15,smoothstep(.06,.40,q)); c=mix(c,uC,smoothstep(.38,.95,q)*(1.-uVide*.8)); c*=1.-.45*smoothstep(.55,.78,b)*smoothstep(.12,.5,vS)*(1.-uVide); float k=uK*bord*fin*dia*mix(1.,.24,uVide)*(.7+.6*b); k+=uK*exp(-vS*mix(16.,30.,uVide))*bord*1.1; gl_FragColor=vec4(c*k*2.1,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/** Bouffées de fumée : des disques tournés vers l'œil, éclairés comme des boules, rongés par du bruit. */
const fumV = `attribute vec4 aP; attribute vec4 aQ; varying vec2 vU; varying vec4 vQ; varying float vD; void main(){ vU=position.xy; vQ=aQ; vec4 v=viewMatrix*vec4(aP.xyz,1.); vD=-v.z; v.xy+=position.xy*aP.w; v.z+=aP.w*.35; gl_Position=projectionMatrix*v; }`;
const fumF = `precision highp float; varying vec2 vU; varying vec4 vQ; varying float vD; uniform float uLoin; uniform vec3 uSun,uCiel,uFeuC; uniform mat3 uVue; ${BRUIT}
void main(){ float r2=dot(vU,vU); if(r2>1.) discard; vec3 n=vec3(vU,sqrt(1.-r2)); float g=vQ.y*37.; float b=fb(vU*1.5+g,.02),b2=fb(vU*3.4-g,.03); float al=smoothstep(1.,.1,sqrt(r2)+(b-.5)*1.25)*vQ.x*smoothstep(.30,.82,vD/uLoin); if(al<.006) discard; n=normalize(n+vec3(b-.5,b2-.5,0.)*1.7); float l=clamp(dot(n,uVue*uSun)*.55+.5,0.,1.); vec3 c=vec3(vQ.w)*(uCiel+vec3(1.,.95,.87)*l*l*1.75); c+=uFeuC*vQ.z*(.5+b)*1.5; gl_FragColor=vec4(c,al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
const NMAX = 900;
interface Bouffee { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; gr: number; a: number; da: number; feu: number; s: number; g: number }
interface Debris { o: T.Object3D; v: T.Vector3; w: T.Vector3; t: number; axe: T.Vector3 }

/** Câbles et tuyaux souples d'un bras : ils pendent, puis rejoignent la fusée. */
function ombilic(L: number, e: number, m: T.Material) {
  const l = [-0.36, -0.12, 0.14, 0.36].map((z, i) => { const c = new T.CatmullRomCurve3([new T.Vector3(L * 0.05, -e * 0.5, z * e), new T.Vector3(L * 0.4, -e * (1.5 + i * 0.35), z * e * 1.3), new T.Vector3(L * 0.78, -e * (1.7 + i * 0.3), z * e * 1.2), new T.Vector3(L * 0.99, -e * 0.2, z * e * 0.8)]); return new T.TubeGeometry(c, 18, e * (0.07 + (i % 2) * 0.05), 7).toNonIndexed(); });
  for (let i = 0; i < 7; i++) l.push(new T.BoxGeometry(L * 0.012 + 0.05, e * 1.25, e * 1.1).translate((L * (i + 0.5)) / 7, 0, 0).toNonIndexed()); for (const s of [-1, 1]) l.push(new T.BoxGeometry(L, e * 0.07, e * 0.07).translate(L / 2, e * 1.35, s * e * 0.42).toNonIndexed()); for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) l.push(new T.BoxGeometry(e * 0.06, e * 0.9, e * 0.06).translate((L * i) / 8, e * 0.92, s * e * 0.42).toNonIndexed());
  const o = new T.Mesh(mergeGeometries(l)!, m); o.castShadow = true; return o;
}
/** Ce qui traîne sur une vraie table de lancement : mâchoires, tuyaux d'eau et d'ergols, coffrets, projecteurs. */
function equipe(pose: (g: T.BufferGeometry, m: T.Material, x?: number, y?: number, z?: number) => T.Mesh, l: Lanceur, w: number, base: number, socle: number) {
  const acier = new T.MeshStandardMaterial({ color: '#7d838a', roughness: 0.55, metalness: 0.6 }); const jaune = new T.MeshStandardMaterial({ color: '#b98a2e', roughness: 0.7, metalness: 0.2 }); const blanc = new T.MeshStandardMaterial({ color: '#d8dad8', roughness: 0.6, metalness: 0.15 }); const haut = -socle * 0.04; const A: T.BufferGeometry[] = []; const J: T.BufferGeometry[] = []; const B: T.BufferGeometry[] = []; const cyl = (r: number, h: number, x: number, y: number, z: number, axe: 'x' | 'y' | 'z') => { const g = new T.CylinderGeometry(r, r, h, 12); if (axe === 'x') g.rotateZ(PI / 2); if (axe === 'z') g.rotateX(PI / 2); return g.translate(x, y, z); };
  const e = w * 0.02; if (l.id !== 'soyouz') for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8; const g = new T.BoxGeometry(w * 0.07, socle * 0.16, w * 0.11).translate(0, haut + socle * 0.08, w * 0.68).rotateY(a); A.push(g, new T.BoxGeometry(w * 0.03, socle * 0.1, w * 0.12).translate(0, haut + socle * 0.17, w * 0.62).rotateY(a)); }
  // Le déluge : deux conduites géantes, et leurs buses tournées vers la tranchée.
  for (const s of [-1, 1]) { B.push(cyl(e * 1.5, w * 2.9, 0, haut + e * 2.4, s * w * 0.95, 'x'), cyl(e * 1.5, socle * 0.95, s * w * 1.4, base + socle * 0.5, s * w * 0.95, 'y')); for (let i = -4; i <= 4; i++) B.push(cyl(e * 0.6, w * 0.16, i * w * 0.24, haut + e * 2.4, s * w * 0.87, 'z')); A.push(cyl(e * 0.7, w * 2.9, 0, haut + e, s * w * 1.0, 'x'), cyl(e * 0.5, w * 2.1, s * w * 1.42, haut + e, 0, 'z')); }
  let n = 5; const al = () => ((n = (n * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 16; i++) { const x = (al() < 0.5 ? -1 : 1) * w * (1.05 + al() * 0.36); const z = (al() - 0.5) * w * 1.7; const h = 0.6 + al() * 1.3; (al() < 0.3 ? J : al() < 0.6 ? B : A).push(new T.BoxGeometry(0.5 + al() * 1.2, h, 0.5 + al() * 0.9).translate(x, haut + h / 2, z)); }
  // Nervures de la table et projecteurs sur leurs mâts.
  for (let i = -6; i <= 6; i++) for (const s of [-1, 1]) A.push(new T.BoxGeometry(0.14, socle * 0.3, w * 0.03).translate(i * w * 0.235, -socle * 0.19, s * w * 1.115)); for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { A.push(cyl(0.09, 5, a * w * 1.42, haut + 2.5, b * w * 1.02, 'y')); B.push(new T.BoxGeometry(1.1, 0.5, 0.35).rotateY(Math.atan2(-a, -b)).translate(a * w * 1.42, haut + 5, b * w * 1.02)); }
  if (A.length) pose(mergeGeometries(A)!, acier); if (J.length) pose(mergeGeometries(J)!, jaune); pose(mergeGeometries(B)!, blanc);
}
/** Le pas de tir : tour, table de lancement, paratonnerres. Un style par base. */
function rampe(l: Lanceur, M: Modele3D) {
  const g = new T.Group(); const mt = new T.MeshStandardMaterial({ color: '#8d949b', roughness: 0.6, metalness: 0.5 }); const beton = new T.MeshStandardMaterial({ color: '#a19e96', roughness: 0.95 }); const sombre = new T.MeshStandardMaterial({ color: '#3a3c40', roughness: 0.85, metalness: 0.3 }); const rouge = new T.MeshStandardMaterial({ color: '#a8483a', roughness: 0.7, metalness: 0.3 });
  const table: T.Object3D[] = []; const paratonnerres = new T.Group(); g.add(paratonnerres); let ou: T.Object3D = g; const pose = (geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; ou.add(o); if (ou === g) table.push(o); return o; };
  const [h, w] = [l.height, Math.max(6, M.large)]; const bras: { o: T.Object3D; de: number; a: number }[] = [];
  const socle = 5 + w * 0.12; const base = -socle;
  // Table percée : le feu descend dans la tranchée et ressort sur les côtés.
  const dalle = new T.Shape([[-w * 1.5, -w * 1.1], [w * 1.5, -w * 1.1], [w * 1.5, w * 1.1], [-w * 1.5, w * 1.1]].map(([a, b]) => new T.Vector2(a, b))); const trou = new T.Path(); trou.absarc(0, 0, w * 0.62, 0, PI * 2, true); dalle.holes.push(trou); const dg = new T.ExtrudeGeometry(dalle, { depth: socle * 0.3, bevelEnabled: false }); dg.rotateX(-PI / 2); pose(dg, mt, 0, -socle * 0.34);
  for (const a of [-1, 1]) for (const b of [-1, 1]) pose(new T.BoxGeometry(w * 0.34, socle * 0.72, w * 0.34), beton, a * w * 1.25, base + socle * 0.34, b * w * 0.9);
  pose(new T.BoxGeometry(w * 0.5, socle * 0.4, w * 2), sombre, 0, base + socle * 0.12);
  const barreaux: T.BufferGeometry[] = []; for (let i = -7; i <= 7; i++) barreaux.push(new T.BoxGeometry(0.12, 1.1, 0.12).translate(i * w * 0.2, 0.4, w * 1.08), new T.BoxGeometry(0.12, 1.1, 0.12).translate(i * w * 0.2, 0.4, -w * 1.08)); barreaux.push(new T.BoxGeometry(w * 3, 0.1, 0.1).translate(0, 0.95, w * 1.08), new T.BoxGeometry(w * 3, 0.1, 0.1).translate(0, 0.95, -w * 1.08)); pose(mergeGeometries(barreaux)!, rouge);
  if (l.id === 'soyouz') {
    // Les quatre « tulipes » de Baïkonour : elles tiennent la fusée par la taille, puis s'ouvrent d'elles-mêmes.
    for (let i = 0; i < 4; i++) { const p = new T.Group(); const a = (i * PI) / 2 + PI / 4; p.rotation.y = -a; const q = new T.Group(); q.position.x = 8.6; const o = new T.Mesh(treillis(0, 0, 0, 24, 2.6, 0.8, 7, 0.13), mt); o.castShadow = true; q.add(o); p.add(q); g.add(p); q.rotation.z = 0.2; bras.push({ o: q, de: 0.2, a: -0.75 }); }
    pose(treillis(-17, -9, base, h * 0.94, 3.4, 2.6, 12, 0.14), mt);
  } else {
    // La tour, ses paliers et ses bras, qui s'écartent au départ.
    const tx = -(w * 0.5 + 9 + h * 0.03); const tl = Math.max(4, h * 0.11); const ht = h * (l.id === 'starship' ? 1.18 : l.id === 'electron' ? 1.05 : 1.12); const n = Math.max(5, Math.round((ht - base) / (tl * 0.95)));
    pose(treillis(tx, 0, base, ht, tl, tl * (h > 80 ? 0.94 : 0.8), n, 0.05 + tl * 0.028), l.id === 'navette' || l.id === 'electron' ? mt : new T.MeshStandardMaterial({ color: l.id === 'saturnv' ? '#b5483a' : '#878f97', roughness: 0.6, metalness: 0.45 }));
    const pal: T.BufferGeometry[] = []; for (let i = 1; i <= n; i++) pal.push(new T.BoxGeometry(tl * 1.16, 0.28, tl * 1.16).translate(tx, base + ((ht - base) * i) / n, 0)); pal.push(new T.BoxGeometry(tl * 0.42, ht - base, tl * 0.42).translate(tx, (ht + base) / 2, 0)); pose(mergeGeometries(pal)!, sombre); const gc: T.BufferGeometry[] = []; const pi: T.BufferGeometry[] = []; const D = tl * 0.58; const ph = (ht - base) / n; for (let i = 1; i <= n; i++) { const y = base + ph * i; for (const s of [-1, 1]) for (const k of [0.55, 1.05]) gc.push(new T.BoxGeometry(D * 2, 0.06, 0.06).translate(tx, y + k, s * D), new T.BoxGeometry(0.06, 0.06, D * 2).translate(tx + s * D, y + k, 0)); for (let j = -2; j <= 2; j++) for (const s of [-1, 1]) gc.push(new T.BoxGeometry(0.06, 1.05, 0.06).translate(tx + (j * D) / 2, y + 0.55, s * D), new T.BoxGeometry(0.06, 1.05, 0.06).translate(tx + s * D, y + 0.55, (j * D) / 2)); const q = new T.BoxGeometry(tl * 0.16, 0.12, Math.hypot(ph, tl * 0.8)); q.rotateX((i % 2 ? 1 : -1) * Math.atan2(ph, tl * 0.8)).translate(tx - tl * 0.36, y - ph / 2, 0); gc.push(q); } [0.13, 0.09, 0.06, 0.1].forEach((r0, i) => pi.push(new T.CylinderGeometry(r0 * tl * 0.24, r0 * tl * 0.24, ht - base, 10).translate(tx + tl * 0.44, (ht + base) / 2, (i - 1.5) * tl * 0.15))); pose(mergeGeometries(gc)!, mt); pose(mergeGeometries(pi)!, new T.MeshStandardMaterial({ color: '#cfd2d4', roughness: 0.45, metalness: 0.35 }));
    const L = -tx - tl / 2 - (l.boost && l.boost.n === 2 && l.id !== 'navette' ? l.stages[0].d / 2 : l.stages[0].d / 2) - 0.3; const hs = l.id === 'saturnv' ? [0.17, 0.3, 0.42, 0.56, 0.7, 0.86] : l.id === 'starship' ? [0.56, 0.6] : h < 30 ? [0.66, 0.86] : [0.42, 0.64, 0.86];
    hs.forEach((k, i) => { const q = new T.Group(); q.position.set(tx + tl / 2, h * k, 0); const e = 0.5 + tl * 0.1; const st = l.id === 'starship'; const o = new T.Mesh(new T.BoxGeometry(L * (st ? 1.7 : 1), e, e * 0.8), st ? sombre : mt); o.position.set((L * (st ? 1.7 : 1)) / 2, 0, st ? (i ? 6.4 : -6.4) : 0); o.castShadow = true; q.add(o); const t = new T.Mesh(new T.CylinderGeometry(e * 0.22, e * 0.22, L, 8), sombre); t.rotation.z = PI / 2; t.position.set(L / 2, -e * 0.7, 0); if (!st) q.add(t); if (!st) q.add(ombilic(L, e, sombre)); g.add(q); table.push(q); bras.push({ o: q, de: 0, a: st ? (i ? -0.32 : 0.32) : 1.35 }); });
    pose(new T.CylinderGeometry(0.12, 0.3, h * 0.16, 8), mt, tx, ht + h * 0.08);
  }
  equipe(pose, l, w, base, socle);
  ou = paratonnerres;
  if (h > 30) for (const [a, b] of [[1, -1], [-1.35, -1], [0.75, 1.25]]) { const [x, z] = [a * (w * 0.9 + h * 0.52), b * (w * 0.9 + h * 0.42)]; const t = h * 1.32; pose(treillis(x, z, base, t * 0.86, 3, 0.9, 13, 0.1), mt); pose(new T.CylinderGeometry(0.18, 0.3, t * 0.14, 8), mt, x, t * 0.93, z); }
  // Château d'eau : un million de litres se déversent sous les moteurs pour étouffer le bruit.
  if (h > 40 && l.id !== 'soyouz') { const x = -w - h * 1.05; const z = -h * 0.75; pose(new T.CylinderGeometry(1.6, 2.2, h * 0.5, 16), beton, x, h * 0.25 + base, z); const s = pose(new T.SphereGeometry(h * 0.075, 26, 16), beton, x, h * 0.54, z); s.scale.y = 0.72; }
  return { g, bras, base, sol: base, table, paratonnerres };
}

export class Decollage {
  private r: T.WebGLRenderer; private scene = new T.Scene(); private fond = new T.Scene(); private cam = new T.PerspectiveCamera(38, 1, 0.6, 9000); private camF = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); private ciel: T.ShaderMaterial; readonly M: Modele3D; private pad: ReturnType<typeof rampe>; private pivot = new T.Group();
  private jets: { o: T.Mesh; u: Record<string, { value: unknown }>; de: Jet; bo: boolean; et: number; halo: T.Sprite }[] = []; private feu = new T.PointLight('#ff9a48', 0, 0, 1.6); private soleil = new T.DirectionalLight('#fff', 3); private hemi = new T.HemisphereLight('#9cc0ea', '#5a5648', 1);
  private fum: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>; private bouf: Bouffee[] = []; private aP = new Float32Array(NMAX * 4); private aQ = new Float32Array(NMAX * 4);
  private debris: Debris[] = []; private cible = new T.Vector3(); private pos = new T.Vector3(); private neuf = true; private milieu = 0; private taille = 0; private ouvre = 0; private secousse = 0; private trace = 0; private az = 0.42; private reste = 0; private melange = 0; private etat = 0;
  private lent = 0; private bout = 0; private images = 0; private ratio: number; private depart = 0; private ligne: T.Matrix3; private carte: T.Texture | null = null; private chocF = 0; private sun: T.Vector3; mort = false; vue: Vue3 = 'auto'; /** Regard ajouté à la main, et zoom. */ yaw = 0; pitch = 0; zoom = 1; /** Durée moyenne d'une image, en ms. */ cadence = 0;
  constructor(readonly cv: HTMLCanvasElement, private l: Lanceur, mission: string) {
    const r = (this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' })); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.92; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.autoClear = false; this.ratio = finesse(1.5);
    this.scene.environment = reflets(r); this.scene.environmentIntensity = 0.55;
    const [lon, site] = SITE[l.id] ?? [-80.6, 0]; const R = PI / 180; const [la, lo] = [l.lat * R, lon * R];
    // Repère local : x vers l'est, y vers le haut, z vers le sud. Repère de la carte : y au pôle, z au méridien de Greenwich.
    const haut = new T.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)); const est = new T.Vector3(Math.cos(lo), 0, -Math.sin(lo)); const sud = est.clone().cross(haut); this.ligne = new T.Matrix3().set(est.x, haut.x, sud.x, est.y, haut.y, sud.y, est.z, haut.z, sud.z);
    let gr = 0; for (const c of mission + l.id) gr = (gr * 31 + c.charCodeAt(0)) % 997; const el = (24 + (gr % 5) * 6) * R; const az = 0.55 + (gr % 3) * 0.35; this.sun = new T.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    this.ciel = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uInv: un(new T.Matrix4()), uTerre: un(new T.Matrix3()), uSun: un(this.sun), uCam: un(new T.Vector3()), uX: un(0), uPix: un(0.001), uOk: un(0), uSite: un(site), uFeu: un(0), uT: un(0), uGraine: un(gr * 0.37), uMap: un(null) }, vertexShader: cielV, fragmentShader: cielF });
    const plan = new T.Mesh(new T.PlaneGeometry(2, 2), this.ciel); plan.frustumCulled = false; this.fond.add(plan);
    const s = SURF('terre'); if (s) new T.TextureLoader().setCrossOrigin('anonymous').load(carteUrl(s, window.innerWidth > 700 ? 3840 : 1920), (t) => { if (this.mort) return t.dispose(); t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 8; this.carte = t; this.ciel.uniforms.uMap.value = t; this.ciel.uniforms.uOk.value = 1; }, undefined, () => undefined);
    precharge(l.id); this.M = modele(l, mission); void officiel(l, this.M, () => !this.mort); this.pivot.add(this.M.racine); this.scene.add(this.pivot); this.pad = rampe(l, this.M); this.scene.add(this.pad.g); if (l.id.startsWith('sls')) void tourMobile(() => !this.mort).then((t) => { if (!t) return; const p = this.pad; p.table.forEach((o) => { o.removeFromParent(); jette(o); }); p.bras.length = 0; p.g.add(t.g); p.base = t.base; p.paratonnerres.position.y = t.base - p.sol; p.bras.push({ o: t.bras, de: 0, a: -1.45 }); });
    const li = Math.max(l.height * 0.75, 26); this.soleil.position.copy(this.sun).multiplyScalar(400); this.soleil.color.set('#fff1dc'); this.soleil.castShadow = true; this.soleil.shadow.mapSize.set(2048, 2048); const c = this.soleil.shadow.camera; c.left = -li; c.right = li; c.top = li; c.bottom = -li; c.near = 100; c.far = 800; this.soleil.shadow.bias = -0.0006; this.soleil.shadow.normalBias = 0.12; this.soleil.target.position.set(0, l.height * 0.45, 0); this.scene.add(this.soleil, this.soleil.target, this.hemi, this.feu);
    const lueur = document.createElement('canvas'); lueur.width = lueur.height = 128; const g = lueur.getContext('2d')!; const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgb(255 255 255 / 1)'); q.addColorStop(0.2, 'rgb(255 255 255 / .42)'); q.addColorStop(0.5, 'rgb(255 255 255 / .1)'); q.addColorStop(1, 'rgb(255 255 255 / 0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); const tl = new T.CanvasTexture(lueur);
    const tube = new T.CylinderGeometry(1, 1, 1, 40, 40, true); const ajoute = (de: Jet, bo: boolean, et: number, sur: T.Object3D) => { const f = FEU[de.ergol]; const u = { uR: un(de.r), uL: un(1), uVide: un(0), uT: un(0), uA: un(new T.Color(f.a)), uB: un(new T.Color(f.b)), uC: un(new T.Color(f.c)), uK: un(0), uGraine: un(de.x + et * 3), uDia: un(de.ergol === 'poudre' ? 0 : 1) }; const o = new T.Mesh(tube, new T.ShaderMaterial({ uniforms: u, vertexShader: jetV, fragmentShader: jetF, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); o.frustumCulled = false; o.renderOrder = 4; const halo = new T.Sprite(new T.SpriteMaterial({ map: tl, color: f.b, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); halo.renderOrder = 5; if (bo) { o.position.set(0, 0, 0); halo.position.set(0, -de.r * 0.8, 0); } else { o.position.set(de.x, de.y, de.z); halo.position.set(de.x, de.y - de.r * 0.8, de.z); } sur.add(o, halo); this.jets.push({ o, u, de, bo, et, halo }); };
    this.M.jets.forEach((j, i) => j.forEach((d) => ajoute(d, false, i, this.M.etages[i]))); this.M.jetsB.forEach((d, i) => ajoute(d, true, 0, this.M.boosters[i]));
    const geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('aP', new T.InstancedBufferAttribute(this.aP, 4).setUsage(T.DynamicDrawUsage)); geo.setAttribute('aQ', new T.InstancedBufferAttribute(this.aQ, 4).setUsage(T.DynamicDrawUsage)); geo.instanceCount = 0;
    this.fum = new T.Mesh(geo, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uLoin: un(100), uSun: un(this.sun), uCiel: un(new T.Vector3(0.3, 0.36, 0.45)), uFeuC: un(new T.Vector3(1, 0.45, 0.14)), uVue: un(new T.Matrix3()) }, vertexShader: fumV, fragmentShader: fumF })); this.fum.frustumCulled = false; this.fum.renderOrder = 3; this.scene.add(this.fum);
    this.milieu = this.M.haut / 2; this.taille = this.M.haut; this.reste = 0;
  }
  private bouffee(b: Bouffee) { if (this.bouf.length >= NMAX) this.bouf.shift(); this.bouf.push(b); }
  /** Un morceau s'en va. À appeler juste après la séparation du modèle de vol. */
  separe(quoi: 'boost' | 'coiffe' | number) {
    const part = (o: T.Object3D, v: [number, number, number], w: [number, number, number]) => { this.debris.push({ o, v: new T.Vector3(...v), w: new T.Vector3(...w), t: 0, axe: new T.Vector3(0, 1, 0) }); };
    if (quoi === 'boost') this.M.boosters.forEach((b) => { const n = Math.hypot(b.position.x, b.position.z) || 1; const [x, z] = [b.position.x / n, b.position.z / n]; part(b, [x * 5.5, -1, z * 5.5], [z * -0.13, 0.05, x * 0.13]); });
    else if (quoi === 'coiffe') this.M.coiffes.forEach((c, i) => { if (this.M.coiffes.length === 1) part(c, [2, 26, 0], [0, 0.4, -0.2]); else part(c, [i ? -7 : 7, 1.5, 0], [0, 0, i ? 0.42 : -0.42]); });
    else part(this.M.etages[quoi], [0, -4, 0.4], [0.012, 0.02, 0.02]);
    this.secousse = 0.6;
  }
  /** La fusée se brise. */
  explose() { if (this.chocF) return; this.chocF = 0.001; const s = this.M; [...s.etages, ...s.boosters, ...s.coiffes, s.charge].forEach((o, i) => { if (!this.debris.some((d) => d.o === o)) this.debris.push({ o, v: new T.Vector3(Math.sin(i * 2.1) * 16, 6 - i * 3, Math.cos(i * 2.1) * 16), w: new T.Vector3(Math.sin(i) * 1.2, 0.4, Math.cos(i * 1.7) * 1.4), t: 0, axe: new T.Vector3(0, 1, 0) }); }); this.secousse = 2.4; }
  dessine(v: Vol, phase: string, compte: number, dt: number, vite: number) {
    if (this.mort) return; const [w, h] = [this.cv.clientWidth, this.cv.clientHeight]; if (!w || !h) return; const l = this.l; const M = this.M;
    // La finesse baisse si l'ordinateur peine, et remonte s'il respire.
    this.images++; this.lent += (dt * 1000 - this.lent) * 0.06; this.cadence = this.lent; if (this.images % 45 === 0) { const [bas, max] = [plancher(0.6), finesse(1.5)]; if (this.lent > 21 && this.ratio > bas) this.ratio = Math.max(bas, this.ratio * 0.85); else if (this.lent < 14 && this.ratio < max) this.ratio = Math.min(max, this.ratio * 1.06); }
    if (Math.abs(this.r.getPixelRatio() - this.ratio) > 0.01 || this.cv.width !== Math.floor(w * this.ratio) || this.cv.height !== Math.floor(h * this.ratio)) { this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    this.depart += dt; const a = alt(v); /* Distance parcourue au-dessus du sol : la Terre tourne aussi. */ const angle = v.th - (spin(v) * v.t) / RT; const X = angle * RT; const vol = phase === 'vol' || phase === 'fin'; const allume = (phase === 'vol' && v.on && !v.cut) || (phase === 'compte' && compte <= 1); const boost = v.boost && (v.bprop > 0 || !vol) && (vol ? phase === 'vol' && !v.cut : allume); const vide = 1 - Math.min(1, Math.exp(-a / 11_000)); const T0 = this.depart;
    // La fusée : inclinée autour de son milieu.
    const penche = -(PI / 2 - v.pitch); const mil = M.y[v.stage] + (M.haut - M.y[v.stage]) / 2; this.milieu += (mil - this.milieu) * Math.min(1, dt * 1.3); const tg = M.haut - M.y[v.stage] + (v.boost && l.boost ? 0 : 0); this.taille += (tg - this.taille) * Math.min(1, dt * 1.3);
    this.pivot.rotation.z = penche; const axe = new T.Vector3(-Math.sin(penche), Math.cos(penche), 0); this.pivot.position.set(0, 0, 0);
    this.ouvre += ((vol ? 1 : 0) - this.ouvre) * Math.min(1, dt * 2.2); this.pad.bras.forEach((b) => { if (l.id === 'soyouz') b.o.rotation.z = b.de + (b.a - b.de) * this.ouvre; else b.o.rotation.y = b.de + (b.a - b.de) * this.ouvre; });
    this.pad.g.visible = a < 9000; this.pad.g.position.set(-X, -a, 0);
    // Moteurs.
    let clair = 0; const tardif = !!l.tard && v.boost && v.bprop > l.boost!.prop * 0.06;
    for (const j of this.jets) { const on = j.bo ? boost : allume && j.et === v.stage && !tardif; const f = FEU[j.de.ergol]; const k = (j.u.uK as { value: number }); const but = on ? (j.bo ? 1 : 0.45 + 0.55 * v.throttle) : 0; k.value += (but - k.value) * Math.min(1, dt * (on ? 5 : 9)); const vis = k.value > 0.01; j.o.visible = j.halo.visible = vis; if (!vis) continue; (j.u.uT as { value: number }).value = T0; (j.u.uVide as { value: number }).value = vide; (j.u.uL as { value: number }).value = j.de.r * (f.long + vide * 9) * (0.6 + 0.4 * k.value) * (1 + 0.03 * Math.sin(T0 * 43)); (j.u.uK as { value: number }).value = k.value; j.halo.scale.setScalar(j.de.r * (9 + vide * 4) * (0.94 + 0.06 * Math.sin(T0 * 37 + j.de.x))); j.halo.material.opacity = 0.42 * f.clair * k.value * (1 - vide * 0.82); clair += f.clair * k.value * j.de.r; }
    M.chaud.emissiveIntensity = Math.min(1.4, clair * 0.5); const cl = clair * (0.92 + 0.08 * Math.sin(T0 * 51)); this.feu.position.copy(axe).multiplyScalar(M.y[v.stage] - 7 - clair); this.feu.intensity = cl * 420 * (1 - vide * 0.75);
    // Lumière : le bleu du ciel s'éteint avec l'altitude, l'éclat de la Terre reste.
    const k = Math.exp(-a / 16_000); this.hemi.intensity = 0.35 + 1.1 * k; this.hemi.color.setRGB(0.05 + 0.5 * k, 0.08 + 0.62 * k, 0.14 + 0.78 * k); this.hemi.groundColor.setRGB(0.16 + 0.18 * k, 0.24 + 0.1 * k, 0.4 - 0.18 * k); this.soleil.intensity = 3.4 + 0.8 * (1 - k); this.scene.environmentIntensity = 0.22 + 0.4 * k;
    this.soleil.castShadow = true; this.soleil.target.position.copy(axe).multiplyScalar(this.milieu); this.soleil.position.copy(this.soleil.target.position).addScaledVector(this.sun, 400);
    this.fumee(v, phase, allume, boost && true, a, X, axe, dt, vite, tardif);
    // Morceaux largués : la fusée continue d'accélérer, eux non.
    for (const d of this.debris) { d.t += dt; const q = dt * Math.min(2.2, Math.max(1, vite * 0.4)); if (!this.chocF) d.v.y -= Math.min(24, (v.on && !v.cut ? v.acc : 0) * 5) * q; else d.v.y -= 3 * q; d.o.position.addScaledVector(d.v, q); d.o.rotation.x += d.w.x * q; d.o.rotation.y += d.w.y * q; d.o.rotation.z += d.w.z * q; if (d.t > 9) d.o.visible = false; }
    this.camera(v, phase, a, X, axe, dt, allume);
    // Fond, puis scène.
    const u = this.ciel.uniforms; this.cam.updateMatrixWorld(); const mv = this.cam.matrixWorldInverse.clone(); mv.setPosition(0, 0, 0); (u.uInv.value as T.Matrix4).copy(this.cam.projectionMatrix).multiply(mv).invert(); (u.uCam.value as T.Vector3).set(this.cam.position.x / 1000, Math.max(0.0012, (a + this.cam.position.y - this.pad.base) / 1000), this.cam.position.z / 1000); u.uX.value = (X + this.cam.position.x) / 1000; u.uPix.value = (2 * Math.tan((this.cam.fov * PI) / 360)) / (h * this.ratio); u.uFeu.value = allume ? Math.exp(-a / 130) * Math.min(2, clair * 0.4) : 0; u.uT.value = T0;
    // Repère de la Terre sous la fusée : la base, tournée du chemin parcouru vers l'est.
    const c = Math.cos(angle); const s = Math.sin(angle); const rot = new T.Matrix3().set(c, s, 0, -s, c, 0, 0, 0, 1); (u.uTerre.value as T.Matrix3).copy(this.ligne).multiply(rot);
    this.r.clear(); this.r.render(this.fond, this.camF); this.r.clearDepth(); this.r.render(this.scene, this.cam);
  }
  private fumee(v: Vol, phase: string, allume: boolean, boost: boolean, a: number, X: number, axe: T.Vector3, dt: number, vite: number, tardif: boolean) {
    const M = this.M; const vol = phase === 'vol'; const R = Math.random; const ech = Math.max(0.5, M.large / 10);
    // Au sol : la vapeur du déluge d'eau jaillit de la tranchée, des deux côtés.
    if (allume && a < 260) { this.reste += dt * 85 * (1 - a / 300); while (this.reste > 1) { this.reste--; const s = R() < 0.5 ? -1 : 1; const an = (R() - 0.5) * 1.1 - 0.25 * s + (s < 0 ? PI : 0); const vi = (12 + R() * 26) * ech ** 0.6; this.bouffee({ x: Math.cos(an) * M.large * 0.5, y: this.pad.base + 1 + R() * 3, z: Math.sin(an) * M.large * 0.5, vx: Math.cos(an) * vi, vy: 1.5 + R() * 5, vz: Math.sin(an) * vi, r: (2 + R() * 3) * ech, gr: (3.6 + R() * 4.4) * ech ** 0.7, a: 0.5, da: 0.045 + R() * 0.05, feu: 0.9, s: R(), g: 0.95 }); } }
    // Avant l'allumage : l'oxygène qui bout s'échappe par les évents, coule le long du corps et se perd.
    if (phase === 'compte' && !allume) { this.bout += dt * 7; while (this.bout > 1) { this.bout--; const i = Math.floor(R() * M.y.length); const y = M.y[Math.min(i, M.y.length - 1)] * 0.94 + 4 + R() * 2; const an = 0.6 + i * 2.2 + (R() - 0.5) * 0.3; const r0 = this.l.stages[Math.min(i, this.l.stages.length - 1)].d * 0.52; this.bouffee({ x: Math.cos(an) * r0, y, z: Math.sin(an) * r0, vx: Math.cos(an) * 2.6 + 0.9, vy: -0.7 - R(), vz: Math.sin(an) * 2.6, r: 0.25 * ech, gr: (0.7 + R() * 0.8) * ech ** 0.5, a: 0.34, da: 0.1 + R() * 0.07, feu: 0, s: R(), g: 1 }); } }
    // En vol : la traînée, dense derrière la poudre, presque rien derrière l'hydrogène.
    if (vol && allume && a > 60 && a < 42_000) { const lst: { j: Jet; f: number; b: boolean }[] = []; if (!tardif) for (const j of M.jets[v.stage]) lst.push({ j, f: FEU[j.ergol].fumee, b: false }); if (boost) for (const j of M.jetsB) lst.push({ j, f: FEU[j.ergol].fumee, b: true }); const dis = Math.max(1, Math.hypot(v.vr, v.vt - spin(v)) * dt * vite); this.trace += dis; const pas = Math.max(5 * ech, dis / 5); while (this.trace > pas) { this.trace -= pas; for (const { j, f } of lst) { if (f < 0.1 || (lst.length > 3 && R() > 0.55)) continue; const L = -(j.r * 11 + R() * 4 + this.trace); const px = new T.Vector3(j.x, j.y + L, j.z).applyAxisAngle(new T.Vector3(0, 0, 1), this.pivot.rotation.z); const e = 1 + a / 14_000; this.bouffee({ x: X + px.x, y: a + px.y, z: px.z, vx: (R() - 0.5) * 5, vy: (R() - 0.5) * 5, vz: (R() - 0.5) * 5, r: j.r * (1.5 + R()) * e, gr: j.r * (1.6 + R() * 2.2) * e, a: 0.62 * f * Math.exp(-a / 26_000), da: 0.05 + 0.10 * (1 - f), feu: 0.8, s: R(), g: f > 0.8 ? 0.95 : 0.7 }); } } void axe; } else this.trace = 0;
    if (this.chocF) { const t = (this.chocF += dt); if (t < 0.5) for (let i = 0; i < 9; i++) { const [p, q, vi] = [R() * 6.28, Math.acos(2 * R() - 1), 8 + R() * 42]; this.bouffee({ x: X + (R() - 0.5) * 6, y: a + this.milieu + (R() - 0.5) * 20, z: (R() - 0.5) * 6, vx: Math.sin(q) * Math.cos(p) * vi, vy: Math.cos(q) * vi, vz: Math.sin(q) * Math.sin(p) * vi, r: 3 + R() * 5, gr: 9 + R() * 12, a: 0.95, da: 0.22, feu: 2.6, s: R(), g: 0.45 }); } }
    const l = this.bouf; const frein = Math.exp(-dt * 1.1); for (const b of l) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vx *= frein; b.vz *= frein; b.vy = b.vy * frein + (a < 400 ? 1.6 * dt : 0); if (b.y - b.r * 0.5 < this.pad.base) b.y += (this.pad.base + b.r * 0.5 - b.y) * Math.min(1, dt * 3); b.r += b.gr * dt; b.gr *= Math.exp(-dt * 0.42); b.a -= b.da * dt * (1 + vite * 0.1); b.feu *= Math.exp(-dt * 1.9); }
    this.bouf = l.filter((b) => b.a > 0.01 && a - b.y < 9000); const cx = this.cam.position; const tri = this.bouf.map((b) => { const [x, y, z] = [b.x - X, b.y - a, b.z]; return { b, x, y, z, d: (x - cx.x) ** 2 + (y - cx.y) ** 2 + (z - cx.z) ** 2 }; }).sort((p, q) => q.d - p.d); let n = 0; for (const { b, x, y, z } of tri) { const pr = allume ? Math.exp(-(x * x + z * z) / (420 * ech)) * Math.exp(-Math.max(0, -y) / (40 * ech)) * 0.5 : 0; this.aP.set([x, y, z, b.r], n * 4); this.aQ.set([Math.min(1, b.a), b.s, b.feu + pr, b.g], n * 4); n++; } const g = this.fum.geometry; g.instanceCount = n; g.attributes.aP.needsUpdate = g.attributes.aQ.needsUpdate = true;
  }
  private camera(v: Vol, phase: string, a: number, X: number, axe: T.Vector3, dt: number, allume: boolean) {
    const M = this.M; const H = this.M.haut; const ty = Math.max(this.taille, 9); const asp = this.cam.aspect; const large = asp < 0.9 ? 1.25 : 1; const mil = axe.clone().multiplyScalar(this.milieu); const w = new T.Vector3(); const c = new T.Vector3(); let fov = 38;
    const auto = this.vue === 'auto'; const loin = phase === 'vol' || phase === 'fin';
    // Au sol : un long plan bas, près du béton, puis la caméra lève les yeux.
    const sol = (o: T.Vector3, t: T.Vector3) => { const an = this.az + this.yaw + (loin ? 0 : Math.sin(this.depart * 0.05) * 0.16); const d = (H * 1.75 + 16) * large * this.zoom; o.set(Math.cos(an) * d - X, this.pad.base + 2.5 + H * (0.05 + Math.max(0, this.pitch)) - a, Math.sin(an) * d); t.copy(mil); if (!loin) t.y = H * 0.47; };
    const suit = (o: T.Vector3, t: T.Vector3) => { const an = 0.92 + this.yaw + Math.sin(this.depart * 0.045) * 0.55; const p = 0.07 + this.pitch + 0.1 * Math.min(1, a / 60_000); const d = (ty * 2.15 + 8) * large * this.zoom; o.set(Math.cos(an) * Math.cos(p) * d, Math.sin(p) * d, Math.sin(an) * Math.cos(p) * d).add(mil); t.copy(mil).addScaledVector(axe, -ty * 0.26); };
    if (this.vue === 'bord') { const r = M.large * 0.5 + 1.2; const y = M.y[v.stage] + (M.haut - M.y[v.stage]) * 0.62; const an = 1.15 + this.yaw; const p = new T.Vector3(Math.cos(an) * (r + 1.3), y, Math.sin(an) * (r + 1.3)); const q = new T.Vector3(Math.cos(an) * r * 0.55, y - Math.max(18, H * 0.5), Math.sin(an) * r * 0.55); w.copy(p).applyAxisAngle(new T.Vector3(0, 0, 1), this.pivot.rotation.z); c.copy(q).applyAxisAngle(new T.Vector3(0, 0, 1), this.pivot.rotation.z); fov = 66; }
    else if (this.vue === 'sol' || (auto && !loin)) { sol(w, c); if (this.vue === 'sol' && loin) { const d = Math.hypot(w.x - c.x, w.y - c.y, w.z - c.z); fov = Math.max(1.2, Math.min(38, ((2 * Math.atan((ty * 0.95) / d)) * 180) / PI)); } }
    else if (auto) { this.melange = Math.min(1, this.melange + (v.t > 5.5 ? dt / 3.4 : 0)); const m = this.melange * this.melange * (3 - 2 * this.melange); if (m < 1) { sol(w, c); const [p, q] = [new T.Vector3(), new T.Vector3()]; suit(p, q); w.lerp(p, m); c.lerp(q, m); } else suit(w, c); }
    else suit(w, c);
    // Changer de point de vue glisse au lieu de sauter ; le suivi, lui, est exact.
    const cle = ['auto', 'sol', 'suivi', 'bord'].indexOf(this.vue); if (cle !== this.etat || this.neuf) { this.etat = cle; if (this.neuf) { this.pos.set(0, 0, 0); this.cible.set(0, 0, 0); } else { this.pos.copy(this.cam.position).sub(w); if (this.pos.length() > 600) this.pos.setLength(600); this.cible.set(0, 0, 0); } this.neuf = false; }
    this.pos.multiplyScalar(Math.exp(-dt * 3)); w.add(this.pos); this.secousse = Math.max(0, this.secousse - dt); const j = ((allume ? 0.0035 * Math.exp(-a / 9000) : 0) + this.secousse * 0.006) * w.distanceTo(c) * (this.vue === 'sol' ? fov / 38 : 1); /* Vibration continue, la même à 30 ou à 144 images par seconde. */ const z = this.depart; const tr = (o: number) => (Math.sin(z * 41 + o) + Math.sin(z * 67.3 + o * 2.1) * 0.6 + Math.sin(z * 23.7 + o * 3.7) * 0.8) * 0.2 * j; c.x += tr(0); c.y += tr(2.4); c.z += tr(4.1);
    const sous = this.pad.base + 1.2 - a; if (w.y < sous) w.y = sous; this.cam.position.copy(w); this.cam.lookAt(c); if (Math.abs(this.cam.fov - fov) > 0.01) { this.cam.fov += (fov - this.cam.fov) * Math.min(1, dt * 6); this.cam.updateProjectionMatrix(); } const e = w.length(); this.fum.material.uniforms.uLoin.value = Math.max(8, w.distanceTo(c)); this.cam.near = Math.max(0.15, e * 0.002); this.cam.far = Math.max(4000, e + 3000); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); (this.fum.material.uniforms.uVue.value as T.Matrix3).setFromMatrix4(this.cam.matrixWorldInverse);
  }
  fin() { this.mort = true; jette(this.scene); this.jets.forEach((j) => { (j.o.material as T.Material).dispose(); j.halo.material.map?.dispose(); j.halo.material.dispose(); }); this.scene.environment?.dispose(); this.carte?.dispose(); this.ciel.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
