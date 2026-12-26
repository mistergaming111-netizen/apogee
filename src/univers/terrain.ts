import * as T from 'three';
import { CARTE, VOLUME, type Abri } from './abri';
import type { Emprise } from './emprise';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { airDe, MASSE } from './airs';
import { firmament, pose } from './firmament';
import { suivi } from './mesure';
import type { Perf } from './perf';
import { finesse, plancher, qualite, surQualite } from '../lib/confort';
import { VOIE } from '../lib/gaia';
import type { P3 } from './maquettes';
import { FINITION } from './matieres';
import { construis, MACHINES, type Ancre, type Machine } from './poses';
import { Prets } from './prets';
import { GLSL_REEL, mesure, planche } from './reel';
import type { C, Relief } from './terrains';

/** Le sol d'un autre monde, en vraie 3D : un relief calculé sans fin autour de soi, sa lumière, ses pierres et son ciel. Une unité vaut un mètre. */
/** Qui veut chaque image dessinée, juste après son rendu : l'enregistrement d'un film. */
export const aFilmer: { image: ((cv: HTMLCanvasElement) => void) | null } = { image: null };
const H1 = 374761393; const H2 = 668265263; const H3 = 1274126177;
const COMMUN = `
precision highp float; precision highp int;
uniform vec3 uCam,uSun; uniform float uG,uAmp,uPers,uR,uFente,uCrat,uDoux; uniform vec4 uMont,uPlat; uniform vec2 uCol;
/** Un chantier : le terrain y est nivelé, et les pierres qui gênent sont retirées. */
float chantier(vec2 p){ return uPlat.z>0.?smoothstep(uPlat.z*1.75,uPlat.z,length(p-uPlat.xy)):0.; }
float hh(ivec2 p,int s){ uint h=uint(p.x)*${H1}u+uint(p.y)*${H2}u+uint(s)*2246822519u+uint(uG); h=(h^(h>>13))*${H3}u; h^=h>>16; return float(h&0xffffffu)/16777215.; }
vec3 bruit(vec2 x,int s){ vec2 i=floor(x),f=x-i; ivec2 c=ivec2(i); vec2 u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.); float a=hh(c,s),b=hh(c+ivec2(1,0),s),d=hh(c+ivec2(0,1),s),e=hh(c+ivec2(1,1),s); float k=a-b-d+e; return vec3(a+(b-a)*u.x+(d-a)*u.y+k*u.x*u.y-.5,du*(vec2(b-a,d-a)+k*u.yx)); }
const mat2 M=mat2(.8,.6,-.6,.8);
float cratere(vec2 p,float L,int s,float dens,float e){ if(L*.2<e*.8) return 0.; p=mat2(cos(float(s)),sin(float(s)),-sin(float(s)),cos(float(s)))*p; vec2 i=floor(p/L); ivec2 c=ivec2(i); if(hh(c,s)>dens) return 0.; float r=L*(.06+.14*pow(hh(c,s+1),1.6)); float m=.5-2.3*r/L; vec2 o=(i+.5+vec2(hh(c,s+2)-.5,hh(c,s+3)-.5)*2.*m)*L; float d=length(p-o)/r; if(d>2.3) return 0.; /* fondu sur la distance vraie, avant de déformer le bord : sinon une marche entoure le cratère */ float fin=smoothstep(2.3,1.55,d); float us=hh(c,s+4),a=atan(p.y-o.y,p.x-o.x),f=hh(c,s+5)*6.283; d*=1.+.05*sin(a*2.+f)+.035*sin(a*3.+f*2.)+.018*sin(a*7.+f*3.); float w=.42-.22*us,x=(d-1.)/w,t=max(0.,1.-d*d/1.1); return r*(.3+.7*us)*smoothstep(.8,2.4,r/e)*(-.38*pow(t,1.35)+.15*exp(-x*x*(d<1.?1.6:.55))*fin); }
/** Distance à la fissure la plus proche, en mètres, pour une maille donnée. */
float fente(vec2 p,float L,int s){ float w=float(s)*1.7; p=mat2(cos(w),sin(w),-sin(w),cos(w))*p; p.y*=.24; vec3 n=bruit(p/L,s); vec3 q=bruit(p/L*2.3,s+7); vec2 g=(n.yz+q.yz*.7)*vec2(1.,.24); return abs(n.x+q.x*.3)/max(length(g),.25)*L; }
${GLSL_REEL}
float relief(vec2 p,float e){ float h=0.; vec2 q=p; float L=1400.,a=uAmp;
#ifdef REEL
 vec2 vrai=mesure(p); h=vrai.x;
#endif
 for(int i=0;i<16;i++){ if(L<e) break;
#ifdef REEL
  if(L<vrai.y*3.2) h+=bruit(q/L,i).x*a*min(1.,(L-e)/(e*1.5))*smoothstep(vrai.y*3.2,vrai.y*1.1,L);
#else
  h+=bruit(q/L,i).x*a*min(1.,(L-e)/(e*1.5));
#endif
  q=M*q; L*=.47; a*=uPers; }
 if(uMont.z>0.){ float m=smoothstep(uMont.x,uMont.y,length(p)+bruit(p/1900.,40).x*uMont.x*1.3)*(1.-.86*smoothstep(.78,.985,dot(p,uCol)/max(length(p),1.)))-.001; if(m>0.){ q=p/uMont.w; L=uMont.w; float b=1.,s=0.; vec2 d=vec2(0.); for(int i=0;i<9;i++){ if(L<e) break; vec3 n=bruit(q,50+i); d+=n.yz; s+=b*(n.x+.5)/(1.+dot(d,d)*uDoux)*min(1.,(L-e)/(e*1.5)); b*=.5; q=M*q*2.; L*=.5; } h+=m*uMont.z*max(0.,s-.32); } }
 if(uCrat>0.){ float D=uCrat; if(e<6.) h+=cratere(p,17.,60,D*.55,e); if(e<30.) h+=cratere(p,83.,65,D*.7,e);
#ifdef REEL
  if(false)
#endif
  { if(e<140.) h+=cratere(p,410.,70,D*.8,e); if(e<700.) h+=cratere(p+90.,2100.,75,D*.8,e); h+=cratere(p+3900.,11000.,80,D*.8,e); } }
 if(uFente>0.){ for(int k=0;k<3;k++){ float l=k==0?900.:k==1?230.:52.; if(l*.05<e*.5) break; float w=l*.06,d=fente(p,l,90+k*3); float r=(d-w)/(w*.55),t=d/(w*.45); h+=uFente*l/900.*(k==2?.3:1.)*smoothstep(.8,2.2,w/e)*(exp(-r*r)-.8*exp(-t*t)); } }
 if(uPlat.z>0.) h=mix(h,uPlat.w,chantier(p)*.965);
 return h; }
vec3 lisse(vec3 c){ return pow(max(c,0.),vec3(2.2)); }
`;
const CIEL = `
uniform vec3 uTop,uLow,uSoleil,uHalo; uniform float uLarge,uAir,uVoile;
vec3 ciel(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uLow,uTop,uAir>.2?pow(y,.62):smoothstep(0.,.16,y)); float a=acos(clamp(dot(d,uSun),-1.,1.)); if(uVoile<.5) c+=uHalo*(uAir*(exp(-a*5.)*.45+exp(-a*16.)*.5))*smoothstep(.5,.2,uVoile); if(uVoile>0.) c*=1.+.35*uVoile*exp(-a*1.6); return c; }
`;
/** Une ombre projetée a son propre programme, minuscule : la matière n'y sert à rien. */
const DOUBLE = `
#ifdef OMBRE
#define uOmbreP 1.
#else
#define uOmbreP 0.
#endif`;
/** Lumière : le Soleil, l'ombre du relief, le ciel ou le clair de planète. */
const LUMIERE = `
uniform vec3 uJour,uAmb; uniform float uBrume,uNet; uniform vec4 uLamp; uniform vec3 uLampD,uLampC;
/** Lampe de casque ou phares : un faisceau serré, un halo large, et une force qui baisse avec la distance. p : point vu depuis la caméra. */
vec3 lampe(vec3 p,vec3 n){ if(uLamp.w<=0.) return vec3(0.); vec3 d=uLamp.xyz-p; float r=max(length(d),.05); d/=r; float a=dot(-d,uLampD); return uLampC*uLamp.w*(smoothstep(.55,.95,a)*.3+smoothstep(.9,.985,a))*pow(max(dot(n,d),0.),.7)/(1.+r*r*.016); }
vec3 sortie(vec3 c,vec3 d,float dist){ float k=uBrume>0.?1.-exp(-pow(dist*uBrume,1.15)):0.; c=mix(c,ciel(normalize(vec3(d.x,max(d.y,.004),d.z))),k); c=c/(1.+max(max(c.r,c.g),c.b)*.22); /* Sans air, rien n'adoucit le Soleil : courbe de film, noirs plus denses et hautes lumières qui s'arrondissent au lieu de brûler. */ if(uAir<.2){ vec3 g=pow(clamp(c*1.07,0.,1.),vec3(1./2.2)); g=mix(g,g*g*(3.-2.*g),.34); c=pow(g,vec3(2.2)); } /* Un demi-niveau de bruit : les longues pentes à l'ombre ne font plus de marches. */ return pow(max(c,0.),vec3(1./2.2))+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; }
`;
/** Hauteur, ombre portée et lumière du ciel en un point du sol. */
const POSE = `vec3 pose(vec2 p,float aR){ float e=max(.12,aR*.075); float h=0.,o=1.,t=max(.5,aR*.05),pen=uFente>0.?.17:.05,a=0.,r=max(1.5,aR*.09),R=r,E=e; vec2 P=p; int N=uFente>0.?28:18; float pas=uFente>0.?1.34:1.62;
 // Une seule boucle pour la hauteur, l'ombre portée (17 pas, 27 près des failles, dont les crêtes minces passeraient entre deux pas) puis le ciel visible (12 points) : le relief n'est écrit qu'une fois, le programme se prépare plus vite.
 for(int i=0;i<40;i++){ if(i>=N+12) break; float k=relief(P,E); if(i==0) h=k; else if(i<N){ o=min(o,.5+(h+.05*aR+e*.4+uSun.y*t-k)/(t*pen*2.)); t*=pas; if(o<=0.) i=N-1; } else a+=clamp((k-h)/R,0.,1.);
  if(i<N-1){ P=p+uSun.xz*t; E=max(e,t*.2); } else { int j=i-(N-1); bool l=(j&1)==1; float w=float(j/2)*1.0472; R=l?r*5.:r; P=p+vec2(cos(w),sin(w))*R; E=max(e,l?r*2.:r*.5); } } return vec3(h,clamp(o,0.,1.),clamp(1.-a/6.5,.25,1.)); }
`;
/** Le relief ne change que si l'on marche : la carte graphique le calcule une fois et le garde dans une image, un point par sommet. */
const passeV = 'void main(){ gl_Position=vec4(position.xy,0.,1.); }';
/**
 * La grille du sol est ancrée au monde, pas au marcheur : des carrés emboîtés, chacun deux fois plus large et deux fois plus lâche que le précédent.
 * Leur centre avance par pas entiers de maille, donc un sommet reste toujours au même endroit du terrain. Une grille qui glisse avec le marcheur
 * échantillonne les crêtes à un endroit différent à chaque pas : les bords des cratères ondulent comme de la gélatine.
 */
const GRILLE = `
uniform vec2 uC,uS[NIV]; uniform float uFin;
vec2 lieu(ivec2 k,int n){ return uS[n]+vec2(k-COTE/2)*uFin*float(1<<n); }
`;
const passeSol = `${COMMUN}${POSE}${GRILLE}
void main(){ ivec2 k=ivec2(gl_FragCoord.xy); int n=k.y/(COTE+1); k.y-=n*(COTE+1); ivec2 g=abs(k-COTE/2);
 // Le milieu est couvert par le carré plus fin.
 if(n>0&&max(g.x,g.y)<COTE/4-2){ gl_FragColor=vec4(0.); return; } vec2 p=lieu(k,n); gl_FragColor=vec4(pose(p,length(p-uC)),1.); }`;
const PIERRE = `vec4 pierre(vec4 A,vec2 C,float T){ vec2 c=A.xy*T; c+=T*floor((C-c)/T+.5); float g=0.,o=1.,t=max(A.z*2.5,1.5),E=max(.25,min(A.z,2.)); vec2 P=c; for(int i=0;i<9;i++){ float k=relief(P,E); if(i==0) g=k; else { o=min(o,.5+(g+A.z*.4+uSun.y*t-k)/(t*.1)); if(o<=0.) break; t*=2.6; } P=c+uSun.xz*t; E=max(1.5,t*.3); } return vec4(c,g,clamp(o,0.,1.)); }
`;
const passePierre = `${COMMUN}${PIERRE}
uniform vec2 uC; uniform float uTuile; uniform highp sampler2D uListe;
void main(){ gl_FragColor=pierre(texelFetch(uListe,ivec2(gl_FragCoord.xy),0),uC,uTuile); }`;
const solV = `${COMMUN}${POSE}${GRILLE}
uniform highp sampler2D uCache; uniform int uN; varying vec2 vP; varying float vO,vA,vH; varying vec3 vD;
#ifdef CACHE
vec3 lis(ivec2 k){ return texelFetch(uCache,ivec2(k.x,uN*(COTE+1)+k.y),0).xyz; }
float haut(ivec2 k){ return lis(k).x; }
#else
vec3 lis(ivec2 k){ vec2 p=lieu(k,uN); return pose(p,length(p-uC)); }
float haut(ivec2 k){ vec2 p=lieu(k,uN); return relief(p,max(.12,length(p-uC)*.075)); }
#endif
void main(){ ivec2 k=ivec2(gl_VertexID%(COTE+1),gl_VertexID/(COTE+1));
 // Sur le bord, un sommet sur deux n'existe pas dans le carré voisin : il rejoint le précédent, pour ne laisser aucune fente.
 if((k.x==0||k.x==COTE)&&(k.y&1)==1) k.y--; if((k.y==0||k.y==COTE)&&(k.x&1)==1) k.x--;
 vec2 p=lieu(k,uN); vec3 q=lis(k); ivec2 i=ivec2(k.x&1,k.y&1);
 // Vers le bord, les sommets en trop glissent en hauteur vers la forme du carré suivant : le passage de l'un à l'autre ne se voit pas.
 if(i.x+i.y>0){ vec2 d=abs(p-uC); float b=float(COTE/8),m=clamp((max(d.x,d.y)/(uFin*float(1<<uN))-float(COTE/2-1)+b)/b,0.,1.); if(m>0.){ if(i.x+i.y==2) i.y=-1; q.x=mix(q.x,(haut(k+i)+haut(k-i))*.5,m); } }
 vH=q.x; vO=q.y; vA=q.z; vP=p; float r=length(p-uCam.xz); vec3 w=vec3(p.x-uCam.x,vH-uCam.y-r*r/(2.*uR),p.y-uCam.z); vD=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const solF = `${COMMUN}${CIEL}${LUMIERE}
uniform vec3 uRoche,uSombre,uTache,uVeine,uSol; uniform float uTaches,uLave,uT,uSable,uLac,uGrain,uRond;
/** Un gravier au plus par maille : sa pente et sa hauteur au point donné. */
vec3 gravier(vec2 p,float L,int s,float dens){ float w=float(s)*1.3; mat2 R=mat2(cos(w),sin(w),-sin(w),cos(w)); p=R*p; vec2 i=floor(p/L); ivec2 c=ivec2(i); if(hh(c,s)>dens) return vec3(0.); float r=L*(.09+.17*pow(hh(c,s+1),2.2)); float m=.5-1.32*r/L; vec2 d=(p-(i+.5+vec2(hh(c,s+2)-.5,hh(c,s+3)-.5)*2.*m)*L)/r; float a=atan(d.y,d.x)+hh(c,s+4)*6.283; float q=length(d)/(1.+uRond*(.15*sin(a*2.)+.09*sin(a*3.+1.)+.05*sin(a*5.+2.))); if(q>1.) return vec3(0.); float z=sqrt(1.-q*q); vec2 g=normalize(d+1e-4)*q/(z+.3); if(uRond>.5){ float f=(floor(a*.8+hh(c,s+6)*3.)+.5)*1.25; g=mix(g,vec2(cos(f),sin(f))*(.2+.75*smoothstep(.25,.7,q)),.42); } return vec3(g*R,max(.02,min(1.,z*1.5))); }
/** Dalles : distance au joint le plus proche (en part de dalle), numéro et bascule de la dalle. */
vec4 dalle(vec2 p,float L,int s){ p=p/L*mat2(.94,.34,-.34,.94); p.y*=1.35; p+=vec2(bruit(p*2.1,s).x,bruit(p*2.1,s+1).x)*.16+vec2(bruit(p*9.,s+7).x,bruit(p*9.,s+8).x)*.05; vec2 i=floor(p); float a=9.,b=9.; ivec2 k=ivec2(0); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ ivec2 c=ivec2(i)+ivec2(x,y); vec2 d=vec2(c)+.12+.76*vec2(hh(c,s+2),hh(c,s+3))-p; float q=dot(d,d); if(q<a){ b=a; a=q; k=c; } else b=min(b,q); } return vec4(sqrt(b)-sqrt(a),hh(k,s+4),hh(k,s+5)-.5,hh(k,s+6)-.5); }
uniform float uReg,uPix;
/** Petit cratère adouci par l'âge, un au plus par maille : sa pente, puis sa profondeur (négative au fond, positive sur la lèvre). */
vec3 creux(vec2 p,float L,int s,float e){ float w=float(s)*1.1; mat2 R=mat2(cos(w),sin(w),-sin(w),cos(w)); p=R*p; vec2 i=floor(p/L); ivec2 c=ivec2(i); if(hh(c,s)>.72) return vec3(0.); float r=L*(.07+.15*pow(hh(c,s+1),1.8)); float k=smoothstep(.55,.18,e/r); if(k<=0.) return vec3(0.); float m=.5-1.9*r/L; vec2 o=p-(i+.5+vec2(hh(c,s+2)-.5,hh(c,s+3)-.5)*2.*m)*L; float d=length(o)/r; if(d>1.9) return vec3(0.); float bout=smoothstep(1.9,1.5,d); float us=hh(c,s+4),a=atan(o.y,o.x)+us*40.; d*=1.+.07*sin(a*2.)+.05*sin(a*3.+1.)+.03*sin(a*5.+2.); float q=.5-.22*us,x=(d-1.)/q,t=max(0.,1.-d*d/1.1); float g=.93*d*pow(t+1e-4,.35)-.3*x/q*(d<1.?1.6:.55)*exp(-x*x*(d<1.?1.6:.55)); float fo=(.22+.6*us*us)*k*bout; return vec3((normalize(o+1e-5)*g*fo)*R,(.55*exp(-x*x*(d<1.?2.6:.9))-pow(t+1e-4,1.35))*fo); }
varying vec2 vP; varying float vO,vA,vH; varying vec3 vD;
void main(){ float dist=length(vD); vec3 v=-vD/dist; vec2 fx=dFdx(vP),fy=dFdy(vP); float px=max(length(fx),length(fy)); float pm=min(length(fx),length(fy)); /* Sur les triangles en lame des raccords, ces mesures s'affolent : la distance donne les bornes. */ float ep=dist*uPix*1.6; float er=clamp(min(sqrt(px*pm)*1.6,ep*9.),ep*.7,ep*9.),e=max(.018,er); /* creusé : hauteur des petits détails, pour ombrer leurs fonds */ float cav=0.,lev=0.,spe=0.; float s=max(e*.6,.006);
 float h=0.,hx=0.,hz=0.; for(int i=0;i<3;i++){ float k=relief(vP+(i==1?vec2(s,0.):i==2?vec2(0.,s):vec2(0.)),e); if(i==0) h=k; else if(i==1) hx=k; else hz=k; } vec3 n=normalize(vec3(h-hx,s,h-hz));
 // Cailloutis : trop petit pour être modelé, il accroche la lumière.
 float pr=smoothstep(.09,.012,e); if(pr>0.){ vec3 g=bruit(vP*34.,120)*1.+bruit(M*vP*71.,121)*.7; n=normalize(n-vec3(g.y,0.,g.z)*.062*uGrain*pr); cav+=g.x*.55*pr; }
 // Au pied du marcheur : le grain lui-même, jusqu'au millimètre.
 float mic=smoothstep(.021,.006,er); if(mic>0.){ vec3 g=bruit(M*vP*118.,182),q=bruit(vP*263.,183); n=normalize(n-vec3(g.y+q.y*.7,0.,g.z+q.z*.7)*.085*(.45+.55*uGrain)*mic); cav+=(g.x+q.x*.7)*.6*mic;
  // Grains distincts, clairs ou sombres : c'est ce qui rend un sol net de près.
  vec2 gp=M*vP*170.; ivec2 gi=ivec2(floor(gp)); float gh1=hh(gi,189); vec2 go=fract(gp)-.3-.4*vec2(hh(gi,190),hh(gi,191)); spe=(gh1>.62?(gh1-.62)*2.2:gh1<.22?-.75:0.)*smoothstep(.34,.14,length(go))*mic; }
 float peau=0.; if(uReg>0.){ vec2 g=vec2(0.); float le=log2(e*1.7),i0=floor(le),fr=le-i0; for(int i=0;i<4;i++){ float o=i0+float(i); float w=i==0?1.-fr:i==3?fr*.8:1.; vec3 q=bruit(M*vP*exp2(-o)+o*17.3,int(o)+260); /* crêtes vives plutôt que bosses molles */ float cr=i<3?1.:0.; float sg=q.x<0.?-1.:1.; g+=q.yz*w*(i>1?.8:1.)*mix(1.,.45-sg*.9,cr*.5); peau+=(q.x*(1.-cr*.5)+(.18-abs(q.x))*cr*.9)*w; } g*=.135; float L=6.4,ec=max(e,min(px,e*5.)*.62); for(int i=0;i<6;i++){ if(L*.22<ec*1.8) break; vec3 q=creux(vP,L,300+i*7,ec); g+=q.xy*1.02; cav+=min(q.z,0.)*1.5; lev+=max(q.z,0.); L*=.46; } cav+=peau*.42*uReg; /* Au loin, les crêtes et les versants gardent leur peau : ravines, petits impacts, blocs, à la taille du pixel. */ n=normalize(n-vec3(g.x,0.,g.y)*uReg*n.y*mix(smoothstep(6.,1.2,e),.85*smoothstep(90.,12.,e),smoothstep(1.2,6.,e))); }
 // Vue rasante : un pixel couvre une bande longue et étroite. On lit le grain fin en trois points de cette bande, au lieu de tout flouter à sa longueur.
 float ras=smoothstep(1.8,4.,px/max(pm,1e-6))*smoothstep(.45,.06,e); if(ras>0.){ vec2 ax=length(fx)>length(fy)?fx:fy; ax*=min(1.,e*3.5/max(length(ax),1e-6)); float o=floor(log2(e*.8)),w=exp2(-o),fr=log2(e*.8)-o; vec3 g=vec3(0.); for(int i=0;i<3;i++){ vec2 q=vP+ax*(float(i)-1.)*.33; g+=bruit(M*q*w+o*17.3,int(o)+290)*(1.-fr*.5)+bruit(q*w*2.+o*9.1,int(o)+289)*.6*(1.-fr); } g/=2.1; n=normalize(n-vec3(g.y,0.,g.z)*.17*ras*(.4+.6*uGrain)); cav+=g.x*.85*ras; }
 if(uSable>0.){ float z=smoothstep(.06,.28,bruit(vP/23.,113).x+bruit(vP/7.,114).x*.4)*uSable*(1.-smoothstep(.04,.16,1.-n.y)); vec2 w=vP+vec2(bruit(vP/2.3,115).x,bruit(vP/2.9,116).x)*1.3; float ph=dot(w,vec2(.83,.56))*17.; vec2 g=vec2(.83,.56)*cos(ph)+vec2(.2,-.1)*cos(ph*.31+1.); float zf=z*smoothstep(.16,.03,e); n=normalize(n-vec3(g.x,0.,g.y)*.17*zf); cav+=(sin(ph)-.4)*.2*zf; }
 vec3 nu=n;
 float pente=1.-n.y; float b37=bruit(vP/37.,101).x,b5=bruit(vP/5.3,102).x; float t=.5+bruit(vP/210.,100).x*.8+b37*.55*step(e,30.)+(b5*.5*step(e,5.)+bruit(vP/.7,103).x*.45*step(e,.6))*(1.-.6*uReg);
 vec3 c=mix(uSombre,uRoche,clamp(t*.62+.42-smoothstep(.12,.5,pente)*.38,0.,1.)); c*=1.+peau*.16*uReg;
 // Poussière, régolithe, roche : la poussière claire comble les creux plats, la roche nue perce sur les pentes et les crêtes, en strates.
 float nu0=smoothstep(.13,.36,pente+b5*.15+b37*.12+cav*.05)*smoothstep(48.,10.,e); if(nu0>.01){ vec2 st=vec2(vH*1.9+bruit(vP/6.,186).x*2.4,dot(vP,vec2(.6,.8))*.35); vec3 a=bruit(st,187),b=bruit(vP*2.7,188); float rf=smoothstep(1.2,.15,e); c=mix(c,mix(uSombre,uRoche,.30+.55*(a.x+.5))*(.92+.3*b.x),nu0*.62); n=normalize(n-vec3(b.y*.10+a.y*.05,0.,b.z*.10+a.y*.05)*nu0*rf*2.*n.y); cav+=(a.x+b.x*.7)*.5*nu0*rf; }
 c=mix(c,c*1.10+uRoche*.03,smoothstep(.02,-.35,cav)*(1.-nu0)*smoothstep(.10,.02,pente)*.6); c*=(1.+min(lev,.4)*.42)*(1.+spe*.42); c*=.9+.34*bruit(vP*19.,104).x*pr+(bruit(M*vP*4.1,105).x*.22*step(e,.2)+bruit(M*M*vP*47.,109).x*.3)*pr;
 if(uTaches>0.){ float k=bruit(vP/640.+3.,106).x+bruit(vP/170.,107).x*.5+bruit(vP/29.,108).x*.22; c=mix(c,uTache*(.85+.3*t),smoothstep(.06,.3,k)*uTaches*(1.-smoothstep(.15,.45,pente))); }
 float feu=0.; if(uFente>0.||uLave>0.){ float a=fente(vP,230.,93)/230.,b=fente(vP,900.,90)/900.,d=fente(vP,52.,96)/52.; float k=max(max(smoothstep(.06,.0,b),smoothstep(.05,.0,a)*.8),smoothstep(.05,.0,d)*.45*step(e,8.)); c=mix(c,uVeine,k*(1.-uLave)*.8);
  if(uLave>0.){ float w=.35+.65*smoothstep(-.2,.25,bruit(vP/70.+uT*.004,110).x); feu=max(smoothstep(.030,.004,b+bruit(vP/6.,111).x*.012),smoothstep(.034,.004,a+bruit(vP/3.,112).x*.02)*.9)*w; c=mix(c,vec3(.012),smoothstep(.09,.03,min(a,b))*.7); feu*=1.-smoothstep(.10,.28,pente);
   // Croûte refroidie en plaques : la lave luit dans les joints, par endroits.
   c=mix(c,c*c*.9+.006,.75); float pr2=smoothstep(3.,.5,e); if(pr2>0.){ vec4 d=dalle(vP,3.1,132),d2=e<.3?dalle(vP+7.,.8,133):vec4(1.); float zone=smoothstep(-.12,.22,bruit(vP/26.+uT*.002,134).x+bruit(vP/8.,135).x*.6)*(1.-smoothstep(.08,.24,pente)); float r=.02+.05*zone; float j=smoothstep(r+max(e*.3,.012),r*.35,d.x)+smoothstep(.05,.015,d2.x)*.35*smoothstep(.3,.08,e); float pul=.7+.3*sin(uT*.6+d.y*40.); feu=max(feu,min(1.,j)*zone*pr2*pul); c*=mix(1.,.75+.6*d.y,pr2); c+=vec3(.30,.035,.003)*zone*pr2*smoothstep(.34,.0,d.x)*.35; n=normalize(n+vec3(d.z,0.,d.w)*.34*pr2); } } }
 // De près : dalles fendues, glace craquelée, graviers et leur ombre.
 float omb=1.,eclat=0.;
 if(uSol.y>0.&&e<.5){ float k=smoothstep(.5,.12,e)*min(1.,uSol.y)*smoothstep(.2-.6*uSol.y,.42-.6*uSol.y,bruit(vP/9.,130).x+bruit(vP/31.,131).x*.8); if(k>.01){ vec4 d=dalle(vP,1.35,132); float l=.02+.05*hh(ivec2(floor(vP*.7)),138); float j=smoothstep(l*.5,l*1.6,d.x),u=smoothstep(l,l*2.,d.x)*smoothstep(.22,.08,d.x); n=normalize(n+vec3(d.z,0.,d.w)*.3*k*j); float ter=smoothstep(.05,.3,bruit(vP/2.1,136).x+bruit(vP/.6,137).x*.5+(d.y-.5)*.5); c=mix(c,mix(mix(c*.4,c*(.78+.5*d.y)+uRoche*.09,j),c*.8,ter*.85),k); u*=1.-ter; n=normalize(n+vec3(bruit(vP*5.,139).y,0.,bruit(vP*5.,139).z)*.03*k); c*=1.+.12*u*k; } }
 if(uSol.z>0.&&e<1.2){ float k=smoothstep(1.2,.2,e)*uSol.z; float a=fente(vP,11.,140),b=e<.12?fente(vP+3.,2.6,143):9.; float w=max(e*.7,.012); float f=max(smoothstep(w*3.,w*.6,a),smoothstep(w*2.2,w*.5,b)*.55); c=mix(c,uVeine*.75,f*.42*k); vec3 q=bruit(vP*vec2(1.6,.55),146); n=normalize(n-vec3(q.y,0.,q.z*.4)*.045*k*smoothstep(.3,.06,e));
  if(e<.09){ ivec2 g=ivec2(floor(vP*70.)); float h1=hh(g,147); if(h1>.965){ vec3 m=normalize(vec3(hh(g,148)-.5,.55,hh(g,149)-.5)); eclat=pow(max(dot(m,normalize(v+uSun)),0.),90.)*smoothstep(.09,.02,e)*k; } } }
 if(uSol.x>0.){ vec2 vers=normalize(uSun.xz+1e-4)*min(1.7,length(uSun.xz)/max(uSun.y,.05)*.62); float D=uSol.x; vec3 g=vec3(0.); float o=0.,teint=0.,gk=0.,ec=max(e,min(px,e*5.)*.62);
  for(int i=1;i<4;i++){ float L=i==1?.19:i==2?.092:.044; float k=smoothstep(L*.11,L*.035,ec); if(k<=0.) continue; int s=151+i*7; float d=D*(i==1?.30:i==2?.5:.62); vec3 a=gravier(vP,L,s,d); if(a.z>0.&&k>.02){ g=a; gk=k; teint=hh(ivec2(floor(vP/L*.7)),s+5); o=0.; } else { float z=max(gravier(vP+vers*L*.05,L,s,d).z,gravier(vP+vers*L*.11,L,s,d).z*.8); o=max(o,smoothstep(0.,.35,z)*k); } }
  if(g.z>0.){ vec3 gg=bruit(vP*75.,176); n=normalize(mix(n,normalize(nu*.45+vec3(g.x*1.25,.7,g.y*1.25)+vec3(gg.y,0.,gg.z)*.10),gk)); c=mix(c,mix(uSombre,uRoche,.32+.62*teint)*(.96+.34*gg.x),.8*gk)*mix(1.,mix(.55,1.,smoothstep(.0,.45,g.z)),gk); cav=mix(cav,max(cav,-.1),gk); } omb=1.-o*(1.-uVoile*.55)*.86; }
 float rive=uLac>-900.?smoothstep(1.6,.05,vH-uLac):0.; c*=1.-.5*rive;
 // Les fonds reçoivent moins de ciel, et le bord des creux se découpe.
 float occ=clamp(1.+cav*.95,.38,1.12);
 float nl=dot(n,uSun); float l=max(nl,0.)*mix(1.,occ,.42); if(uAir<.2) l=mix(l,l/(l+max(dot(n,v),.02)+.0001)*1.25*smoothstep(0.,.12,nl),.45); l*=mix(vO,1.,uVoile)*omb;
 vec3 am=uAmb*(uAir>.2?(.55+.45*n.y):1.)*vA*vA*1.08*occ*mix(1.,omb,.45); vec3 o=c*(uJour*l+am+lampe(vD,n)*occ);
 // Sans air, un sol poudreux renvoie la lumière vers le Soleil : un halo clair entoure l'ombre de celui qui regarde.
 if(uAir<.2) o*=1.+.34*exp((dot(v,uSun)-1.)*16.);
 else if(uVoile<.5) o+=uJour*vO*omb*uSol.y*.05*pow(max(dot(n,normalize(v+uSun)),0.),18.);
 // La glace garde un reflet large et doux.
 if(uSol.z>0.){ float f0=pow(1.-max(dot(n,v),0.),4.); o+=(uJour*pow(max(dot(n,normalize(v+uSun)),0.),34.)*.5*vO*omb+uAmb*f0)*uSol.z*.55; } o+=c*uJour*max(0.,dot(n,normalize(vec3(-uSun.x,.25,-uSun.z))))*.03*vA;
 o+=uJour*eclat*2.4*vO*omb;
 o+=vec3(3.2,.62,.07)*feu*feu*1.6+vec3(.7,.1,.01)*feu*.6; gl_FragColor=vec4(sortie(o,-v,dist),1.); }`;
const pierreV = `${COMMUN}${PIERRE}${DOUBLE}
uniform highp sampler2D uCache; attribute vec4 iA; attribute vec3 iB; uniform float uTuile; varying vec3 vN,vQ,vD; varying float vO,vF,vB; varying vec2 vP;
void main(){
#ifdef CACHE
 vec4 pp=texelFetch(uCache,ivec2(gl_InstanceID%64,gl_InstanceID/64),0);
#else
 vec4 pp=pierre(iA,uCam.xz,uTuile);
#endif
 vec2 c=pp.xy; float d=length(c-uCam.xz); float s=iA.z*smoothstep(uTuile*.49,uTuile*.4,d); float e=max(.25,min(iA.z,2.)); float g=pp.z; vO=pp.w;
 // Dans le dos, ou trop petite pour être vue : on ne calcule rien.
 vec3 av=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); if(s<.004||(iA.z>.1&&chantier(c)>.4)||dot(vec3(c.x-uCam.x,g-uCam.y,c.y-uCam.z),av)<-iA.z*(uOmbreP>.5?14.:3.)||(uOmbreP>.5&&vO<.02)){ vN=vec3(0.,1.,0.); vQ=vD=vec3(0.); vF=vB=0.; vP=c; gl_Position=vec4(2.,2.,2.,1.); return; }
 vec3 q=position; q.y*=iB.x; q.x*=iB.y; float ca=cos(iA.w),sa=sin(iA.w); q.xz=mat2(ca,sa,-sa,ca)*q.xz; vec3 n=normal; n.y/=iB.x; n.x/=iB.y; n.xz=mat2(ca,sa,-sa,ca)*n.xz; vN=normalize(n);
 vec3 w=vec3(c.x,g-(.05+.3*iB.z)*iA.z*iB.x,c.y)+q*s; vQ=q*s+iA.xyz*37.; vF=dot(vN,uSun); vB=(w.y-g)/max(s*iB.x,.001);
 if(uOmbreP>.5){ float z=max(0.,w.y-g); vec2 f=w.xz-uSun.xz*z/max(uSun.y,.12); w=vec3(f.x,relief(f,e*.6)+.012+d*.0006,f.y); }
 w-=vec3(uCam.x,uCam.y,uCam.z); w.y-=d*d/(2.*uR); vD=w; vP=w.xz+uCam.xz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const pierreF = `${COMMUN}${CIEL}${LUMIERE}${DOUBLE}
uniform vec3 uRoche,uSombre; uniform float uGrain,uEch; varying vec3 vN,vQ,vD; varying float vO,vF,vB; varying vec2 vP;
float n3(vec3 x){ vec3 i=floor(x),f=x-i; f=f*f*(3.-2.*f); ivec3 c=ivec3(i); vec4 a=vec4(hh(c.xy,c.z),hh(c.xy+ivec2(1,0),c.z),hh(c.xy+ivec2(0,1),c.z),hh(c.xy+ivec2(1,1),c.z)),b=vec4(hh(c.xy,c.z+1),hh(c.xy+ivec2(1,0),c.z+1),hh(c.xy+ivec2(0,1),c.z+1),hh(c.xy+ivec2(1,1),c.z+1)); a=mix(a,b,f.z); vec2 d=mix(a.xz,a.yw,f.x); return mix(d.x,d.y,f.y)-.5; }
/** Grain de la roche à l'échelle du pixel : deux tailles qui se relaient quand on approche, donc toujours net et sans scintiller. */
float grain3(vec3 p,float l,float fr){ return (.32-abs(n3(p/l)))*(1.-fr)+(.32-abs(n3(p.zxy/(l*.5)+3.)))+(.32-abs(n3(p.yzx/(l*.25)+7.)))*.6*fr; }
float h3(vec3 p){ return (.5-abs(n3(p))*2.)*.55+(.5-abs(n3(p.yzx*2.3+5.))*2.)*.34+n3(p.zxy*5.1+9.)*.34+n3(p*11.7+3.)*.2; }
void main(){
#ifdef OMBRE
 if(vF<0.) discard; gl_FragColor=vec4(0.,0.,0.,.82*vO*uNet);
#else
 float dist=length(vD); vec3 v=-vD/dist; vec3 n=normalize(vN); float f=dist*.0016; float k=smoothstep(.05,.008,f); vec3 q=vQ*3.2/uEch; float a=h3(q); vec3 gn=vec3(0.); float ga=0.; if(dist<45.){ float le=log2(max(dist*.0016,.0006)*14.),i0=floor(le),l=exp2(i0+1.),fr=1.-(le-i0),s=l*.16; ga=grain3(vQ,l,fr); gn=vec3(grain3(vQ+vec3(s,0.,0.),l,fr),grain3(vQ+vec3(0.,s,0.),l,fr),grain3(vQ+vec3(0.,0.,s),l,fr))-ga; } n=normalize(n-(vec3(h3(q+vec3(.15,0.,0.)),h3(q+vec3(0.,.15,0.)),h3(q+vec3(0.,0.,.15)))-a)*1.5*uGrain*k-gn*1.05*(.35+.65*uGrain)); a+=dist<45.?(ga-.25)*.38:0.;
 vec3 c=mix(uSombre,uRoche,clamp(.42+a*.5+n.y*.24,0.,1.))*(.86+.1*a);
 // Des lits plus sombres dans la roche, de la poussière posée sur le dessus, et le pied dans l'ombre du sol.
 c*=1.-.16*smoothstep(.05,.3,n3(vec3(q.x*.35,q.y*2.6,q.z*.35)+4.))*uGrain; float pous=smoothstep(.55,.92,n.y+a*.25)*.5+smoothstep(.34,.0,vB)*.4; c=mix(c,mix(uSombre,uRoche,.72),pous); float pied=mix(.36,1.,smoothstep(-.05,.52,vB)); float fond=clamp(1.+a*.75,.5,1.1);
 float nl=dot(n,uSun); float l=max(nl,0.)*vO; l=mix(l,smoothstep(-.4,1.,nl),uVoile); float sol=smoothstep(-.7,.6,n.y);
 vec3 o=c*(uJour*l*mix(pied,1.,.62)*fond+uAmb*(.3+.7*sol)*pied*fond+uJour*uRoche*max(uSun.y,0.)*.10*(1.-sol)*pied+uJour*.055*max(0.,dot(n,normalize(vec3(-uSun.x,.35,-uSun.z))))*pied*fond+lampe(vD,n)*fond); if(uAir<.2) o*=1.+.3*exp((dot(v,uSun)-1.)*16.); o+=uJour*vO*(1.-uVoile)*.035*pow(max(dot(n,normalize(v+uSun)),0.),22.); gl_FragColor=vec4(sortie(o,-v,dist),1.);
#endif
}`;
/** Assise d'une pierre : le sol s'assombrit tout contre elle. Un petit disque par pierre proche, qui suit le relief. */
const assiseV = `${COMMUN}${PIERRE}
uniform highp sampler2D uCache; attribute vec4 iA; attribute vec3 iB; uniform float uTuile; varying float vR,vK; void main(){
#ifdef CACHE
 vec4 pp=texelFetch(uCache,ivec2(gl_InstanceID%64,gl_InstanceID/64),0);
#else
 vec4 pp=pierre(iA,uCam.xz,uTuile);
#endif
 float d=length(pp.xy-uCam.xz),far=26.+iA.z*60.; vec3 av=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); vR=length(position.xy); vK=smoothstep(far,far*.6,d)*smoothstep(uTuile*.49,uTuile*.4,d); if(vK<.01||(iA.z>.1&&chantier(pp.xy)>.4)||dot(vec3(pp.x-uCam.x,pp.z-uCam.y,pp.y-uCam.z),av)<-iA.z*3.){ gl_Position=vec4(2.,2.,2.,1.); return; }
 float ca=cos(iA.w),sa=sin(iA.w); vec2 q=position.xy*vec2(iB.y,1.)*iA.z*1.55; q=mat2(ca,sa,-sa,ca)*q; vec2 p=pp.xy+q; vec3 w=vec3(p.x,relief(p,max(.12,d*.05))+.008+d*.0007,p.y)-uCam; w.y-=d*d/(2.*uR); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const assiseF = 'uniform float uForceA; varying float vR,vK; void main(){ float a=smoothstep(1.,.42,vR); gl_FragColor=vec4(0.,0.,0.,a*a*uForceA*vK); }';
/** Machines posées : le même Soleil, le même ciel, et une ombre projetée sur le relief. */
const engV = `${COMMUN}${DOUBLE}
attribute vec4 aC; attribute float aM; uniform mat4 uPose; varying vec3 vN,vD,vL,vC,vK; varying float vM,vS,vH,vO;
void main(){ vK=normal; vec3 w=(uPose*vec4(position,1.)).xyz; float vY=w.y; vN=normalize(mat3(uPose)*normal); vL=position; vC=lisse(aC.rgb); vS=aC.a; vM=aM; float g=0.,o=1.,t=12.,E=.5; vec2 P=w.xz,f=P;
 // Hauteur du sol, puis sept pas vers le Soleil, puis le sol sous l'ombre.
 for(int i=0;i<9;i++){ float k=relief(P,E); if(i==0) g=k; else if(i<8){ o=min(o,.5+(w.y+uSun.y*t-k)/(t*.1)); t*=2.6; if(o<=0.) i=7; } else w=vec3(f.x,k+.02+length(f-uCam.xz)*.0011,f.y);
  if(i<7){ P=w.xz+uSun.xz*t; E=t*.3; } else if(uOmbreP<.5) break; else if(i==7){ f=w.xz-uSun.xz*max(0.,w.y-g)/max(uSun.y,.12); P=f; E=.3; } } vH=vY-g; vO=clamp(o,0.,1.); vD=w-uCam; gl_Position=projectionMatrix*viewMatrix*vec4(vD,1.); }`;
const f1 = (x: number) => x.toFixed(4);
const engF = `${COMMUN}${CIEL}${LUMIERE}${DOUBLE}${FINITION}
uniform vec4 uAbri; uniform vec3 uAbriQ;
/** Un point est-il à l'intérieur du dôme ou de son sas ? p : depuis le centre du dôme. Mêmes limites que la coque (abri.ts). */
float abri(vec3 p){ if(uAbri.w<=0.||p.y<.1) return 0.; float v=max(p.y-${f1(VOLUME.ceinture)},0.)/.7; return max(step(dot(p.xz,p.xz)+v*v,${f1(VOLUME.rayon ** 2)}),step(abs(p.x),${f1(VOLUME.large)})*step(6.,p.z)*step(p.z,${f1(VOLUME.loin)})*step(p.y,${f1(VOLUME.haut)})); }
/** L'éclairage de la pièce vient des douze tubes sous la voûte, ou des deux rampes du sas. uAbriO : ce que les meubles cachent des tubes (r) et du reste de la pièce (g), au sol. */
uniform sampler2D uAbriO;
vec3 dedans(vec3 p,vec3 n,vec3 v,float du,out float sp){ float li=0.; sp=0.; bool s=p.z>6.55; int N=s?2:12;
 for(int i=0;i<12;i++){ if(i>=N) break; vec3 a=vec3(i==0?-.72:.72,2.58,clamp(p.z,7.25,9.3)),f=vec3(0.,-1.,0.); if(!s){ float w=(float(i)+.5)*.5235988; vec2 d=vec2(sin(w),cos(w)); a=vec3(d.x*4.96,5.34,d.y*4.96); f=vec3(-d.x*.55,-.835,-d.y*.55); } vec3 l=a-p; float r2=dot(l,l); l*=inversesqrt(r2); float k=(s?.62:6.6)*(.045+.955*max(dot(-l,f),0.))/(r2+(s?.7:.8)); li+=k*max(dot(n,l),0.); sp+=k*pow(max(dot(n,normalize(l+v)),0.),du); }
 vec2 o=vec2(1.,.72+.28*smoothstep(0.,.35,1.15-abs(p.x))); if(!s){ o=texture2D(uAbriO,(p.xz+n.xz*.09)/${f1(CARTE)}+.5).rg; if(n.y<.6||p.y>.34) o=mix(vec2(mix(1.,o.r,.55),o.g),vec2(1.),smoothstep(0.,.6,p.y-.26)); }
 vec2 q=p.xz-uAbriQ.xz; if(n.y>.6&&p.y<.34) o*=1.-vec2(.38,.72)*exp(-dot(q,q)*vec2(5.,11.)); sp*=o.r; return vec3(1.,.925,.81)*li*o.r*mix(1.,o.g,.45)+vec3(.90,.95,1.)*(.115+.045*n.y)*o.g*o.g; }
uniform float uSoi,uBas; uniform vec3 uRocheE; uniform highp sampler2D uOmbre; uniform mat4 uOM,uPose; varying vec3 vN,vD,vL,vC,vK; varying float vM,vS,vH,vO;
float n3(vec3 x){ vec3 i=floor(x),f=x-i; f=f*f*(3.-2.*f); ivec3 c=ivec3(i); vec4 a=vec4(hh(c.xy,c.z),hh(c.xy+ivec2(1,0),c.z),hh(c.xy+ivec2(0,1),c.z),hh(c.xy+ivec2(1,1),c.z)),b=vec4(hh(c.xy,c.z+1),hh(c.xy+ivec2(1,0),c.z+1),hh(c.xy+ivec2(0,1),c.z+1),hh(c.xy+ivec2(1,1),c.z+1)); a=mix(a,b,f.z); vec2 d=mix(a.xz,a.yw,f.x); return mix(d.x,d.y,f.y)-.5; }
/** La peau d'une roche : arêtes et creux du mètre au centimètre, jusqu'à la taille d'un pixel. */
float roche(vec3 p,float e){ float h=0.,L=.9; for(int i=0;i<6;i++){ float k=smoothstep(L*.5,L*.2,e); if(k<=0.) break; float n=n3(p/L+float(i)*7.3); h+=(i<3?.5-abs(n)*2.3:n*1.3)*L*k*(i<2?.2:.26); p=p.yzx; L*=.42; } return h; }
/** Toile épaisse : grands plis aux articulations, petites rides, puis la trame. */
float toile(vec3 p,float e){ float a=n3(p*vec3(5.,13.,5.)),b=n3(p*vec3(12.,34.,12.)+4.),c=n3(p*vec3(27.,64.,27.)+9.); return (.32-sqrt(a*a+.004))*.022+(.32-sqrt(b*b+.003))*.0105*smoothstep(.03,.008,e)+(.32-sqrt(c*c+.003))*.0042*smoothstep(.014,.004,e)+n3(p*150.)*.0006*smoothstep(.004,.0012,e); }
/** Housse cousue, tendue sur une boîte rigide : de fins plis nets qui partent des coutures. */
float housse(vec3 p,float e){ return n3(p*vec3(3.1,4.3,3.1))*.0075+n3(p*vec3(8.,23.,8.)+3.)*.0019+n3(p*vec3(31.,12.,31.)+7.)*.0009*smoothstep(.02,.006,e)+n3(p*95.)*.0005*smoothstep(.005,.0015,e); }
/** Le ciel étoilé dans un miroir : des points fixes sur la voûte, jamais sur l'écran. */
uniform float uEtoiles; vec3 etoilee(vec3 d){ vec3 a=abs(d); vec2 p=a.x>a.y&&a.x>a.z?d.yz/a.x:a.y>a.z?d.xz/a.y+7.:d.xy/a.z+17.; p*=26.; vec2 i=floor(p),f=p-i-.5; float h=ha(i); if(h<.84) return vec3(0.); vec2 o=vec2(ha(i+5.3),ha(i+9.1))-.5; float w=max(fwidth(p.x)+fwidth(p.y),.05); return mix(vec3(.75,.85,1.),vec3(1.,.9,.75),ha(i+2.7))*exp(-dot(f-o*.7,f-o*.7)/(w*w*.16))*pow((h-.84)/.16,2.)*1.5*smoothstep(1.4,.3,w); }
/** L'engin se fait de l'ombre à lui-même : bord adouci sur quatre pixels de carte. */
float soi(vec3 q,vec3 n,float nl){ if(uSoi<.5) return 1.; vec2 T=vec2(textureSize(uOmbre,0)); float tx=2./(T.x*length(vec3(uOM[0][0],uOM[1][0],uOM[2][0]))); vec3 c=(uOM*vec4(q+n*tx*1.6,1.)).xyz*.5+.5; vec2 p=c.xy*T-.5,i=floor(p),f=p-i; float b=(1.2+2.2*min(4.,sqrt(1.-nl*nl)/max(nl,.05)))/T.x*.5,s=0.; for(int y=-1;y<3;y++)for(int x=-1;x<3;x++){ float w=(x<0?1.-f.x:x>1?f.x:1.)*(y<0?1.-f.y:y>1?f.y:1.); s+=w*step(c.z-b,texelFetch(uOmbre,ivec2(i)+ivec2(x,y),0).r); } return s/9.; }
/** Trait fin et net à toute distance, qui s'efface avant de scintiller. */
float joint(float x,float w){ float a=fwidth(x),f=abs(fract(x)-.5); return smoothstep(.5-w-a,.5-w*.5,f)*clamp(1.5-a*9.,0.,1.); }
/** Pente d'une matière (xyz) et sa hauteur (w) : quatre lectures, dans une boucle pour n'écrire chaque matière qu'une fois. */
vec4 pli(int m,float s,float e){ vec4 r=vec4(0.); for(int i=0;i<4;i++){ vec3 p=vL+(i==1?vec3(s,0.,0.):i==2?vec3(0.,s,0.):i==3?vec3(0.,0.,s):vec3(0.)); float k; if(m==1) k=roche(p,e); else if(m==2) k=housse(p,e); else k=toile(p,e); if(i==0) r.w=k; else r+=(k-r.w)/s*vec4(i==1,i==2,i==3,0.); } return r; }
void main(){
#ifdef OMBRE
 gl_FragColor=vec4(0.,0.,0.,.82*vO*uNet);
#else
 float dist=length(vD); vec3 v=-vD/dist; float cote=dot(normalize(vN),v)<0.?-1.:1.; vec3 pa3=vD+uCam-uAbri.xyz; float ab=abri(pa3); vec3 nk=normalize(vK)*cote,ng=normalize(mat3(uPose)*nk); vec3 c=vC; float br=.25+.5*vS,du=26.,met=0.,rug=.35,ani=0.,sale=0.,e=dist*.0013; vec3 a3=abs(vK); vec2 q=a3.y>.62?vL.xz:a3.x>.62?vL.zy:vL.xy;
 vec3 ta=normalize(a3.x>.62?vec3(0.,1.,0.)-nk*nk.y:vec3(1.,0.,0.)-nk*nk.x),tb=cross(nk,ta); float cou=courbure(vK,vL),use=smoothstep(55.,170.,cou)*smoothstep(.012,.003,e); int ma=vM>5.5&&vM<6.5?1:vM>9.5&&vM<=10.5?2:vM>6.5&&vM<=7.5?3:-1; vec4 pl=vec4(0.); if(ma>=0) pl=pli(ma,ma==1?max(.006,e*.7):max(.0035,e*.8),e); vec3 g=pl.xyz;
 /* Toile technique d'un dôme gonflé : 24 laizes soudées, coupées tous les 1,3 m, deux rangs de couture, et la trame antidéchirure de tout près. */ if(vM>19.5&&vM<20.5){ float R=length(vL.xz),A=atan(vL.x,vL.z)*3.8197,E1=atan((vL.y-${f1(VOLUME.ceinture)})/.7,R)*6.6,fu=fract(A),fv=fract(E1/1.3+.06),mx=R*.2618,d1=min(fu,1.-fu)*mx,d2=min(fv,1.-fv)*1.3,d=min(d1,d2),al=d1<d2?E1:A*mx; vec3 tu=normalize(vec3(vL.z,0.,-vL.x)),tv=cross(normalize(vK),tu); float la=smoothstep(.037+e*.6,.037-e*.6,d),bo=smoothstep(.006+e,.0,abs(d-.037)),pt=smoothstep(.0028,.0014,abs(abs(d-.022)-.006))*step(.38,fract(al*62.))*smoothstep(.0045,.0015,e);
  vec2 w=vec2(A*mx,E1); float tr=max(joint(w.x*28.,.03),joint(w.y*28.,.03)),fi=sin(w.x*1900.)*sin(w.y*1900.)*smoothstep(.0009,.0003,e); vec2 pc=floor(vec2(A,E1/1.3+.06)); c*=.965+.07*ha(pc+3.7)+.05*n3(vL*1.3); c*=1.+.05*la-.42*bo*(.55+.45*smoothstep(.008,.002,e))-.07*tr*(1.-la)+.05*fi; c=mix(c,vec3(.36,.31,.24),pt*.75); c*=1.-.10*smoothstep(.16,.03,d)*(1.-la);
  nk=normalize(nk+(tu*(fu-.5)+tv*(fv-.5))*-.20*(1.-la)+(d1<d2?tu*sign(fu-.5):tv*sign(fv-.5))*bo*.35+(tu*n3(vL*2.1)+tv*n3(vL*2.1+7.))*.05); br=.16; du=16.; rug=.8; }
 /* Revêtement de sol à pastilles, en dalles de 60 cm : mat, moucheté, éclairci là où l'on passe. */ else if(vM>20.5&&vM<21.5){ vec2 t=vL.xz/.6; float g=max(joint(t.x,.007),joint(t.y,.007)),fin=smoothstep(.006,.002,e); vec2 k=fract(vL.xz*20.)-.5; float r=length(k),pa=smoothstep(.36,.30,r),an=smoothstep(.10,.0,abs(r-.33)); float pas=max(exp(-vL.x*vL.x*2.2)*smoothstep(.8,2.2,vL.z),exp(-pow(length(vL.xz)-1.95,2.)*3.)); c*=.93+.10*ha(floor(t)+1.3)+.16*n3(vL*vec3(160.,1.,160.))*smoothstep(.006,.0015,e)+.10*n3(vL*2.3); c*=1.+(pa-.45)*.13*fin; c=mix(c,c*1.28+.012,pas*(.45+.8*n3(vL*3.7))); c*=1.-.55*g; nk=normalize(nk+vec3(k.x,0.,k.y)*an*.9*fin+vec3(n3(vL*31.),0.,n3(vL*31.+5.))*.05); br=.14+.10*pas; du=12.; rug=.75; }
 /* Laque satinée sur panneau composite : grands panneaux vissés aux murs, chants éclaircis par l'usage. */ else if(vM>21.5&&vM<22.5){ float ta1=n3(vL*2.7)+n3(vL*11.)*.5,ra=rayures(q+a3.xy,e),R=length(vL.xz); c*=.985+.035*ta1; if(R>6.5&&R<6.68&&a3.y<.4){ float A=atan(vL.x,vL.z)*3.8197+.5,fu=fract(A),d=min(fu,1.-fu)*R*.2618,y=vL.y-.4,j=min(d,abs(y-.62)); float g=smoothstep(.004+e,.003,j); vec2 vi=vec2(d-.05,(fract(y/.4055)-.5)*.4055); float vs=smoothstep(.011+e*.5,.010,length(vi)); c*=1.-.62*g; c=mix(c,vec3(.34,.34,.33),vs*.75); c*=1.-.10*smoothstep(.05,.0,j)-.16*smoothstep(.5,.0,vL.y-.36)*(.6+n3(vL*vec3(5.,2.,5.))); } c=mix(c,vec3(.40,.38,.35),max(use*.55,ra*.30)); nk=normalize(nk+vec3(n3(vL*61.),n3(vL*61.+7.),n3(vL*61.+3.))*.035); br=.55; du=36.; rug=.45; }
 else if(vM>18.5||(vM>.5&&vM<1.5)){ /* Isolant métallisé : des facettes planes, froissées à la main, chacune avec son reflet. */ vec2 qf=a3.y>.62?vL.zx:a3.x>.62?vL.yz:vL.xy; vec3 fe=feuille(qf,.031,e); vec3 on=vec3(n3(vL*7.),n3(vL*7.+3.),n3(vL*7.+7.))*.55+vec3(n3(vL*vec3(23.,61.,23.)),n3(vL*vec3(61.,23.,23.)+3.),n3(vL*vec3(23.,23.,61.)+7.))*.55*smoothstep(.02,.005,e); /* Entre les facettes, de longs plis doux : la feuille est tendue par endroits et flotte ailleurs. */ float w1=n3(vL*vec3(3.1,4.7,3.1)),w2=n3(vL*vec3(9.,5.,9.)+11.),cr=1.-smoothstep(0.,.10,abs(w1+.4*w2)); nk=normalize(nk+(ta*fe.x+tb*fe.y)*.50+on*.62+(ta*w2+tb*w1)*.42); c*=.86+.10*fe.z+.30*w1+.22*cr*smoothstep(.02,.004,e); br=2.1; du=26.; met=.90; rug=.95; }
 /* Maille d'acier tissée : on voit au travers, tant qu'un fil est plus gros qu'un pixel. */ else if(vM>13.5&&vM<14.95){ float vv=(vM-14.)/.9; vec2 p=vec2(vS+vv*22.,vS-vv*22.); float fin=smoothstep(.0085,.0035,e); vec4 k=maille(p,.17); if(fin>.02&&k.w<.5*fin) discard; vec3 t1=normalize(cross(nk,vec3(1.,0.,0.))),t2=cross(nk,t1); vec2 z=(k.x*vec2(1.,1.)+k.y*vec2(1.,-1.))*.7*fin; nk=normalize(nk+t1*z.x+t2*z.y); c*=mix(.50,.62+.55*k.z,fin)*(.82+.4*(n3(vL*11.)+.5)); br=1.3*mix(.5,1.,fin); du=38.; met=.75; rug=.4; sale=.30; }
 /* Tube et tôle d'aluminium qui ont vécu : oxyde en plaques, rayures, arêtes mises à nu. */ else if(vM>14.95&&vM<15.5){ float ox=n3(vL*vec3(6.,8.,6.))+n3(vL*23.)*.5,ra=rayures(q+a3.xy,e); c*=.80+.34*ox+.10*n3(vL*vec3(170.,170.,170.))*smoothstep(.005,.001,e); c=mix(c,c*1.5+.05,max(ra*.55,use*.45)); nk=normalize(nk+(vec3(n3(vL*47.),n3(vL*47.+7.),n3(vL*47.+3.))*.10+vec3(n3(vL*8.),n3(vL*8.+4.),n3(vL*8.+9.))*.07)); br=1.0+.7*ox+ra*.5; du=20.+22.*ox; met=.66; rug=.42-.2*ox; }
 /* Fibre de verre : trame noyée dans la résine, teinte passée, éclats clairs au bord. */ else if(vM>15.5&&vM<16.5){ vec2 w=q*330.; float tr=sin(w.x)*sin(w.y)*smoothstep(.0022,.0007,e),ta1=n3(vL*vec3(7.,9.,7.))+n3(vL*27.)*.5,ra=rayures(q+a3.xy,e); c*=.84+.30*ta1+.07*tr; c=mix(c,vec3(dot(c,vec3(.33)))*1.35+.05,.16+.25*clamp(ta1,0.,1.)); float ec=smoothstep(.40,.46,n3(vL*vec3(150.,110.,150.))+n3(vL*39.)*.45+use*.18); c=mix(c,vec3(.36,.29,.21),max(ec*.6,ra*.40)*smoothstep(.006,.0015,e)); c*=1.-.22*smoothstep(.1,.4,n3(vL*vec3(31.,9.,31.))); nk=normalize(nk+vec3(n3(vL*15.),n3(vL*15.+7.),n3(vL*15.+3.))*.12+(ta*sin(w.x)+tb*sin(w.y))*.03*smoothstep(.0022,.0007,e)); br=.10; du=14.; rug=.8; sale=.10; }
 /* Titane usé : poli par le sol sur les arêtes, bruni ailleurs. */ else if(vM>16.5&&vM<17.5){ float ox=n3(vL*21.)+n3(vL*67.)*.5,ra=rayures(q*1.3+a3.xy,e); c*=.66+.42*ox; c=mix(c,c*vec3(1.12,1.,.86),clamp(ox+.4,0.,1.)*.6); c=mix(c,vec3(.66,.65,.63),max(use*.75,ra*.6)); nk=normalize(nk+vec3(n3(vL*61.),n3(vL*61.+7.),n3(vL*61.+3.))*.22); br=.9+use; du=30.+30.*use; met=.80; rug=.35; sale=.24; }
 /* Sangle tissée, tendue : pas de pli, une trame serrée et deux ourlets d'usure. */ else if(vM>17.5&&vM<18.5){ vec2 w=q*420.; float tr=sin(w.x)*sin(w.y)*smoothstep(.0018,.0006,e); c*=.84+.10*tr+.26*n3(vL*vec3(17.,31.,17.))+.12*n3(vL*5.); nk=normalize(nk+(ta*sin(w.x)+tb*sin(w.y))*.10*smoothstep(.0018,.0006,e)); br=.03; du=8.; rug=1.; }
 else if(vM>2.5&&vM<4.5){ float ox=n3(vL*9.)+n3(vL*31.)*.5,ra=rayures(q+a3.xy,e); c*=.82+.26*(n3(vL*vec3(240.,9.,240.))*smoothstep(.006,.001,e))+.24*ox; c=mix(c,c*1.45+.04,max(ra*.5,use*.4)); nk=normalize(nk+vec3(n3(vL*19.),n3(vL*19.+5.),n3(vL*19.+9.))*.10+vec3(n3(vL*71.),n3(vL*71.+5.),n3(vL*71.+9.))*.07); br=.8+.6*ox; du=40.+26.*ox; met=vM<3.5?.76:.35; rug=.34-.2*ox; }
 else if(vM>5.5&&vM<6.5){ float a=pl.w; nk=normalize(nk-(g-dot(g,nk)*nk)*.85); br=0.; float cl=smoothstep(.12,.24,n3(vL*5.3)+n3(vL*13.)*.4); c=mix(c,c*1.35+.02,cl*.5)*(.86+.9*clamp(a*1.6+.06,-.25,.3))*(1.+.3*n3(vL*41.)*smoothstep(.02,.004,e)); }
 /* Laque nette : panneaux ajustés, presque pas de grain, un vernis qui garde un reflet serré. */ else if(vM>11.5&&vM<12.5){ float ta1=n3(vL*5.)+n3(vL*23.)*.4,ra=rayures(q+a3.xy,e); c*=.94+.14*ta1; c=mix(c,mix(c*1.4,vec3(.4),.4),max(ra*.4,use*.45)); nk=normalize(nk+vec3(n3(vL*4.),n3(vL*4.+7.),n3(vL*4.+3.))*.035+vec3(n3(vL*130.),n3(vL*130.+7.),n3(vL*130.+3.))*.03*smoothstep(.004,.001,e)); br=1.4; du=90.+50.*ta1; met=.10; rug=.18; }
 /* Carbone tissé en sergé : deux brins qui se croisent, visibles de près seulement. */ else if(vM>12.5&&vM<13.5){ vec2 w=q*150.; float d=mod(floor(w.x)+floor(w.y),4.)<2.?1.:0.; float fin=smoothstep(.0052,.0016,e); vec2 b=fract(w)-.5; float br2=d>.5?1.-3.2*b.x*b.x:1.-3.2*b.y*b.y; c*=mix(1.05,(.72+.62*d)*(.55+.6*br2),fin); nk=normalize(nk+fin*.10*vec3(d>.5?b.x:0.,d>.5?0.:b.y,0.)); br=.85; du=70.; met=.16; }
 /* Antenne en maille dorée : fils tendus entre les nervures. Le reflet file le long des fils, et le jour passe au travers. */ else if(vM>10.5){ vec4 k=maille(vL.xy*125.,.22); float fin=smoothstep(.0042,.0016,e); if(fin>.05&&k.w<.45*fin) discard; ta=normalize(vec3(0.,0.,1.)-nk*nk.z+1e-4); tb=cross(nk,ta); nk=normalize(nk+vec3(k.xy*.45*fin,0.)); c*=mix(.80,.72+.45*k.z,fin)*(.90+.25*n3(vL*9.)); br=1.5; du=26.; met=.80; ani=1.; rug=.30; }
 else if(vM>9.5){ nk=normalize(nk-(g-dot(g,nk)*nk)*1.05); vec2 r=vec2(q.x*3.9+.5,q.y*3.05+.08); float cx=joint(r.x,.008),cy=joint(r.y,.007),pt=smoothstep(.0022,.0008,e); vec2 rb=fract(r)-.5,br2=abs(rb); vec2 bom=smoothstep(.36,.5,br2)*sign(rb); vec3 ax=a3.y>.62?vec3(bom.x,0.,bom.y):a3.x>.62?vec3(0.,bom.y,bom.x):vec3(bom,0.); nk=normalize(nk+(ax-dot(ax,nk)*nk)*.42); c*=1.-.15*max(smoothstep(.40,.5,br2.x),smoothstep(.40,.5,br2.y)); float fil=max(step(.462,br2.x)*step(br2.x,.474)*step(.4,fract(q.y*95.)),step(.468,br2.y)*step(br2.y,.478)*step(.4,fract(q.x*95.)))*pt; c*=1.-.34*max(cx,cy)-.13*fil; vec2 w=q*520.; c*=.97+.035*sin(w.x)*sin(w.y)*smoothstep(.0008,.0003,e)+.07*n3(vL*5.); br=.06; du=10.; rug=1.; sale=.38*smoothstep(.12,-.12,vL.y); }
 else if(vM>7.5){ float ta1=n3(vL*19.)+n3(vL*60.)*.5; c*=.82+.5*ta1; c=mix(c,vec3(.10,.098,.094),clamp(ta1+.2+use*.5,0.,1.)*.5); nk=normalize(nk+vec3(n3(vL*83.),n3(vL*83.+7.),n3(vL*83.+3.))*.16); br=.10; du=12.; rug=.9; sale=.26; }
 /* Toile de sortie : grands plis, puis une trame serrée renforcée d'un fil épais tous les huit millimètres. */ else if(vM>6.5){ float h0=pl.w; nk=normalize(nk-(g-dot(g,nk)*nk)*1.25); c*=mix(.58,1.04,smoothstep(-.005,.0095,h0)); /* Le bêta-tissu jaunit par plages, comme les vraies combinaisons rapportées de la Lune. */ c=mix(c,c*vec3(1.,.955,.86),smoothstep(-.12,.36,n3(vL*2.3)+n3(vL*9.)*.45)*.6); float an=atan(vL.x,vL.z)*.095; vec2 w=vec2(length(vL.xz)<.16&&a3.y<.8?an:q.x,q.y)*1.; float f1=smoothstep(.00075,.00030,e),f2=smoothstep(.0026,.0011,e); vec2 t=w*2900.,rs=abs(fract(w*125.)-.5); float ar=max(smoothstep(.40,.47,rs.x),smoothstep(.40,.47,rs.y))*f2; c*=(1.-.12*f1*(.5-.5*sin(t.x)*sin(t.y)))*(1.+.045*ar)*(.93+.18*(n3(vL*4.)+n3(vL*11.)*.6+.2)); nk=normalize(nk+(ta*(sin(t.x)*.16*f1+sin(w.x*785.)*.022*f2)+tb*(sin(t.y)*.16*f1+sin(w.y*785.)*.022*f2))); br=.04; du=8.; rug=1.; sale=.15+.20*smoothstep(.001,-.005,h0)+.34*smoothstep(.20,.02,abs(vH-.50))*smoothstep(1.4,.9,uBas)+.42*smoothstep(.1,-.12,vL.y)*smoothstep(1.62,1.38,vH)*smoothstep(.52,.95,vH); }
 else if(vM>4.5){ br=7.; du=1100.; met=1.; /* Miroir irisé : la couche mince change de teinte quand on la voit de biais. */ if(vM>5.1){ float b=1.-abs(dot(ng,v)); c=mix(c,mix(c.brg,vec3(.30,.95,.86),.35),smoothstep(.12,.85,b)*.75); } }
 /* Peinture satinée. Les raccords de tôle ne se montrent que sur les grands panneaux plats. */ else { float plat=1.-smoothstep(1.2,2.2,cou),g=max(joint(q.x*2.6+.31,.003),joint(q.y*3.3+.17,.0035))*plat; vec2 r=vec2(fract(q.x*2.6+.31)-.5,fract(q.y*3.3+.17)-.5),rv=abs(vec2(fract(q.x*26.)-.5,fract(q.y*26.)-.5))/26.; float riv=max(step(.462,abs(r.x))*step(abs(r.x),.485),step(.455,abs(r.y))*step(abs(r.y),.48))*smoothstep(.0044,.0030,length(rv))*smoothstep(.0035,.0012,e)*plat,ta1=n3(vL*4.)+n3(vL*15.)*.5,ra=rayures(q+a3.xy,e); c*=1.-.24*g; c*=.90+.20*ta1+.06*n3(vL*90.)*smoothstep(.004,.001,e); c=mix(c,c*1.25+.02,riv*.6); c=mix(c,mix(c*1.3,vec3(.42),.45),max(use*.5,ra*.35)); nk=normalize(nk+vec3(n3(vL*33.),n3(vL*33.+7.),n3(vL*33.+3.))*.07+vec3(n3(vL*7.),n3(vL*7.+7.),n3(vL*7.+3.))*.05); br*=.75+.7*ta1; du=20.+16.*ta1; rug=.5; }
 vec3 n=normalize(mat3(uPose)*nk); if(dot(n,v)<.02) n=normalize(n+v*(.04-dot(n,v)));
 if(vM>5.5&&vM<6.5) c=mix(c,uRocheE,(1.-smoothstep(.0,1.3,vH))*.34*(.55+.9*(n3(vL*8.)+.5))+.12*smoothstep(.55,1.,n.y));
 /* Régolithe : il monte du sol en s'éclaircissant, s'accroche par plaques, se pose à plat, et mange l'éclat du métal. */ else { float bas=1.-smoothstep(.05,1.15,vH/uBas),pa=n3(vL*vec3(4.,2.4,4.))*.34+n3(vL*vec3(19.,6.,19.))*.15+n3(vL*83.)*.26*smoothstep(.009,.003,e)+n3(vL*290.)*.38*smoothstep(.0028,.0009,e); float po=clamp(smoothstep(.16,1.02,bas*.95+pa*.95+sale)*.88+smoothstep(.5,1.,ng.y)*(.10+.32*max(pa,0.))+clamp(uAir,0.,1.)*.26*(.55+n3(vL*3.1)),0.,.92); if(vM>4.5&&vM<5.5) po*=.12; po*=1.-.9*ab; c=mix(c,uRocheE*(.80+.40*n3(vL*130.)*smoothstep(.004,.001,e)+.25*pa),po); met*=1.-po; br*=1.-.9*po; rug=mix(rug,1.,po); }
 float nl=dot(n,uSun),ngl=dot(ng,uSun); float o1=ab>.5?0.:vO*soi(vL,normalize(vK)*cote,clamp(ngl,0.,1.))*smoothstep(-.02,.06,ngl); float l=max(nl,0.)*mix(o1,vO,uVoile); l=mix(l,smoothstep(-.5,1.,nl)*.9,uVoile); vec3 h=normalize(v+uSun); float sp=pow(max(dot(n,h),0.),du); if(ani>0.){ vec3 th=vec3(dot(normalize(mat3(uPose)*ta),h),dot(normalize(mat3(uPose)*tb),h),0.); sp=.5*(pow(max(1.-th.x*th.x,0.),du*.7)*pow(max(dot(n,h),0.),3.)+pow(max(1.-th.y*th.y,0.),du*.7)*pow(max(dot(n,h),0.),3.)); l+=max(-nl,0.)*.30*vO; } sp*=br*o1*(1.-uVoile*.8); l*=1.-ab; sp*=1.-ab; o1*=1.-ab;
 vec3 r=reflect(-v,n); float hz=smoothstep(-.05-rug*.55,.05+rug*.55,r.y); vec3 sols=uRocheE*(uJour*max(uSun.y,.15)*.62+uAmb)*(.75+.25*smoothstep(-1.,-.1,r.y));
 // Un miroir montre le paysage : des collines au loin, un sol inégal, et l'ombre de celui qui le porte.
 if(vM>4.5&&vM<5.5){ vec2 az=normalize(r.xz+1e-4); float col=.035+.075*(n3(vec3(az*2.1,3.))+.5)+.03*n3(vec3(az*6.3,8.)); hz=smoothstep(-.012,.012,r.y-col); vec2 pr=r.xz/max(-r.y,.03); sols*=1.+.55*n3(vec3(pr*1.7,1.))*smoothstep(-.02,-.2,r.y)+.35*n3(vec3(pr*5.3,5.))*smoothstep(-.1,-.4,r.y); vec2 so=-normalize(uSun.xz+1e-4); float le=dot(pr,so),la=abs(dot(pr,vec2(-so.y,so.x))); sols*=1.-.72*(1.-uVoile)*smoothstep(.42,.2,la)*smoothstep(-.15,.15,le)*smoothstep(3.4,1.6,le)*smoothstep(0.,-.12,r.y); }
 vec3 env=mix(sols,ciel(normalize(vec3(r.x,max(r.y,.001),r.z))),hz); if(vM>4.5&&vM<5.5) env+=uJour*.35*o1*(1.-uVoile)*pow(max(dot(r,uSun),0.),40.)*vec3(1.,.95,.85)+etoilee(r)*hz*uEtoiles; if(ab>.5) env=mix(vec3(.09,.09,.09),vec3(.40,.37,.32),smoothstep(-.3,.8,r.y)); float ao=mix(.35,1.,max(ab,smoothstep(0.,1.1,vH))); float fr=pow(1.-max(dot(n,v),0.),5.); bool doux=vM>5.5&&vM<21.5; vec3 F=mix(vec3(doux?.015:.045),c*1.15,met); F+=(1.-F)*fr*(doux?.05:.45); float spi=0.; vec3 lum=ab>.5?dedans(pa3,n,v,du,spi):vec3(0.);
 vec3 o=c*(1.-met*.62)*(ab>.5?lum:uJour*l+uAmb*(.45+.55*n.y)*1.2+uRocheE*uJour*uSun.y*(uAir<.2?.44:.6)*(.55-.45*n.y)+uJour*.045*(1.-uVoile)*max(0.,dot(n,normalize(vec3(-uSun.x,.4,-uSun.z)))))*mix(ao,1.,.4)+F*env*ao*(.55+.45*met)+mix(vec3(.2),vM>4.5&&vM<5.5?mix(c,vec3(1.),.72):c,met)*(uJour*sp+vec3(1.,.93,.82)*spi*br*.9)+c*lampe(vD,n)*(1.-met*.4);
 // Une toile blanche en plein Soleil garde ses plis : les tons très clairs se tassent au lieu de saturer.
 if(met<.9){ float mo=max(o.r,max(o.g,o.b)); if(mo>.55) o*=(.55+.5*(1.-exp(-(mo-.55)/.5)))/mo; }
 gl_FragColor=vec4(sortie(o,-v,dist),1.);
#endif
}`;
/** Sous un ciel couvert il n'y a pas d'ombre nette, mais le sol s'assombrit au contact. */
const contactV = `${COMMUN}
uniform mat4 uPose; uniform vec3 uPied,uOu; varying float vR,vK; void main(){ vR=length(position.xy); vec3 c=(uPose*vec4(uPied,1.)).xyz; vK=uOu.z*(1.-smoothstep(uOu.y,uOu.y+uOu.x*1.6,c.y-relief(c.xz,.25))); vec2 p=c.xz+position.xy*uOu.x; vec3 w=vec3(p.x,relief(p,.25)+.014+length(p-uCam.xz)*.0011,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(w-uCam,1.); }`;
const contactF = 'varying float vR,vK; void main(){ float a=smoothstep(1.,.2,vR),b=smoothstep(.62,.10,vR); /* Une ombre large et douce, et un noyau serré là où ça touche. */ gl_FragColor=vec4(0.,0.,0.,min(.92,(a*a*.8+b*b*.55)*vK)); }';
/** Empreintes : semelles et roues, marquées dans la poussière. */
const pasV = `${COMMUN}
attribute vec4 iA; attribute float iT; uniform float uVu; varying vec2 vU; varying float vT; varying vec3 vD; void main(){ vec2 k=iT<.05?vec2(.075,.17):vec2(iT*.5,.32); vU=position.xy*2.; vT=iT; vec2 q=position.xy*2.*k; float c=cos(iA.z),s=sin(iA.z); vec2 p=iA.xy+mat2(c,s,-s,c)*q; vD=vec3(p.x,relief(p,.15)+.012,p.y)-uCam; vD.y+=length(vD.xz)*.0030; gl_Position=iA.w<.5||iA.w>uVu?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vD,1.); }`;
const pasF = `uniform vec3 uRoche; float gr(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(12.98,78.23)),dot(i+vec2(1.,0.),vec2(12.98,78.23)),dot(i+vec2(0.,1.),vec2(12.98,78.23)),dot(i+1.,vec2(12.98,78.23))))*43758.55); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); } varying vec2 vU; varying float vT; varying vec3 vD; void main(){ float a,bo=0.; if(vT<.05){ vec2 p=vU; float w=mix(.62,.92,smoothstep(-.5,.45,p.y))-.14*smoothstep(.05,-.25,abs(p.y+.12)-.1); float d=max(abs(p.x)/w,abs(p.y)); float r=length(vec2(p.x/w,(abs(p.y)-.55)/.45)); float f=abs(p.y)>.55?r:abs(p.x)/w; a=smoothstep(1.,.86,f)*(.42+.4*smoothstep(-.2,.5,sin(p.y*26.))); } else { /* Chevrons imprimés par les barrettes, grain écrasé, et un bourrelet clair repoussé de chaque côté. */ float x=abs(vU.x),g=gr(vU*vec2(9.,13.))*.6+gr(vU*vec2(23.,31.))*.4; float mo=floor(mod(vT*1000.+.5,10.)),ch,y=vU.y;
 /* Le dessin de la roue qui est passée : 0 chevrons rivetés, 1 pavés du buggy, 2 grands V de la mule, 3 barrettes serrées, 4 patins de chenille. */
 if(mo<.5) ch=smoothstep(-.15,.6,sin(y*18.85+x*3.4)); else if(mo<1.5){ float c=step(.30,x),k=sin(y*12.57+(vU.x>0.?3.1416:0.)*c+c*1.6); ch=smoothstep(-.1,.25,k)*smoothstep(.03,.07,abs(x-.30)); } else if(mo<2.5) ch=smoothstep(.05,.40,sin(y*9.42+x*4.6+(vU.x>0.?3.1416:0.)))*smoothstep(.02,.08,x); else if(mo<3.5) ch=smoothstep(-.1,.3,sin(y*25.13+vU.x*1.1))*smoothstep(.03,.07,x); else { float p=fract(y*3.); ch=.35+.95*smoothstep(.10,.03,abs(p-.5))+.45*smoothstep(.06,.02,abs(p-.8))-.35*smoothstep(.05,.01,min(p,1.-p)); } a=smoothstep(.90,.80,x+(g-.5)*.10)*(.24+.44*ch)*(.70+.6*g); bo=smoothstep(.80,.88,x)*smoothstep(1.,.92,x)*(.35+.65*g)*.34; } { float lo=length(vD); float q=(1.-smoothstep(22.,60.,lo))*smoothstep(.030,.075,abs(vD.y)/lo); a*=q*.62; bo*=q; } gl_FragColor=bo>a?vec4(pow(uRoche,vec3(.4545))*1.12,bo):vec4(0.,0.,0.,a); }`;
const cielV = 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }';
const cielF = `${COMMUN}${CIEL}
uniform vec3 uDisque; uniform float uEtoiles,uPix,uT; varying vec3 vD;
/** Plafond de nuages : de grands rouleaux étirés par le vent, plus serrés vers l'horizon. */
float nuees(vec3 d){ vec2 p=d.xz/(max(d.y,0.)+.13)*.62+vec2(uT*.0021,uT*.0007); vec2 w=vec2(bruit(p*.7,170).x,bruit(p*.7+9.,171).x); p+=w*1.5; p.y*=2.1; float s=0.,a=.62; for(int i=0;i<6;i++){ s+=bruit(p,172+i).x*a; p=M*p*2.07+w*.4; a*=.56; } return s; }
uniform sampler2D uCarteCiel; uniform float uCielPret; uniform mat3 uCielMat;
${VOIE}
uniform float uCreux,uTau; uniform vec3 uRoche; ${MASSE}
void main(){ vec3 d=normalize(vD); vec3 c=ciel(d); /* Vu de très haut, l'horizon descend : sous lui la planète, au-dessus une fine tranche d'air, puis le noir. */ if(uCreux>0.){ float a=d.y+uCreux; float s=.5+.5*bruit(vec2(atan(d.z,d.x)*30.,60./max(.02,-a)),160).x; vec3 g=uRoche*(.32+.2*s); vec3 b=uLow*1.25; vec3 h=a<0.?mix(g,b,exp(a*7.)*.85):b*exp(-a*34.); c=mix(c,h,smoothstep(.03,.12,uCreux)); } if(uVoile>.02&&d.y>0.){ float n=nuees(d)*uVoile; c*=1.+n*.62*smoothstep(.015,.22,d.y); c=mix(c,c*vec3(1.05,1.,.92),clamp(n+.3,0.,1.)*.5*uVoile); } if(uEtoiles>0.&&uCielPret>.5){ vec3 g=uCielMat*d; vec2 q=galq(g); vec3 v=voie(uCarteCiel,q,uPix); float gris=pow(dot(v,vec3(.333)),1./2.2); vec3 et=tapis(g,uPix,gris); /* En plein soleil l'œil et l'appareil ferment : la bande pâlit, les étoiles restent des points nets. */ float jour=smoothstep(-.05,.12,uSun.y)*(1.-uEtoiles); c+=(v*.72*(1.-.74*jour)+et*(.14+.6*gris))*(.35+.5*uEtoiles)*smoothstep(0.,.2,uEtoiles)*exp(-uTau*(masse(d.y)-1.)); }
 if(uLarge>0.){ float a=acos(clamp(dot(d,uSun),-1.,1.)); float x=a/uLarge; float m=sqrt(max(0.,1.-min(x*x,1.))); float bord=smoothstep(uLarge+uPix*1.2,uLarge-uPix*.4,a); c=mix(c,uDisque*(.45+.55*m)*3.4,bord); float g=max(a-uLarge,0.); /* Sans air, rien ne diffuse : le halo ne vient que de l'objectif, court et serré. */ float vide=1.-smoothstep(.0,.2,uAir); c+=uSoleil*(exp(-g*42.)*.75+exp(-g*11.)*.12*(1.-.7*vide)+.0011*exp(-g*2.2)/(g+.02)*(1.-.75*vide))*(1.-bord)*(1.-uAir*.35)*clamp(pow(uLarge/.0046,.35),.16,1.6); }
 c=c/(1.+max(max(c.r,c.g),c.b)*.22); gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2))+(gh(gl_FragCoord.xy)-.5)/255.,1.); }`;
const astreV = 'varying vec3 vN,vW; varying vec2 vU; void main(){ vU=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=normalize(w.xyz); vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(w.xyz,1.); gl_Position=p.xyww; }';
const astreF = `${COMMUN}${CIEL}
uniform sampler2D uMap; uniform vec4 uTon; uniform float uCarte,uPetit; uniform vec3 uVers,uA,uB,uBord,uJourA; varying vec3 vN,vW; varying vec2 vU;
void main(){ vec3 n=normalize(vN); float l=dot(n,uVers); float mu=max(dot(n,-vW),0.); vec3 c=uCarte>.5?lisse(texture2D(uMap,vU).rgb):mix(uA,uB,smoothstep(-.25,.25,bruit(vec2(vU.x*3.,vU.y*11.+bruit(vU*vec2(6.,5.),150).x*1.6),151).x)); c=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,uTon.x),0.)*uTon.yzw; float j=max(l,0.)*smoothstep(-.02,.08,l); vec3 o=c*j*uJourA*1.25; o+=uBord*pow(1.-mu,3.)*smoothstep(-.1,.5,l)*.8; vec3 fond=ciel(vW); float a=smoothstep(0.,.16,mu); o*=1.+uPetit; o=uAir>.2?fond+o*(1.-uAir*.45):o; o=mix(fond,o,a); o=o/(1.+max(max(o.r,o.g),o.b)*.22); gl_FragColor=vec4(pow(max(o,0.),vec3(1./2.2)),1.); }`;
/** Panaches à l'horizon : 1 volcan d'Io, 2 geysers de Triton poussés par le vent, 3 rideau de geysers d'Encelade. */
const panV = 'uniform vec4 uPan; varying vec2 vU; void main(){ vU=vec2(position.x*2.,position.y+.5); float a=uPan.y+position.x*uPan.z,e=vU.y*uPan.w-.015; vec3 d=vec3(-sin(a)*cos(e),sin(e),-cos(a)*cos(e))*100.; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(d,1.); gl_Position=p.xyww; }';
const panF = `${COMMUN}
uniform vec4 uPan; uniform float uT; varying vec2 vU;
void main(){ float u=vU.x,v=vU.y,t=uT; vec3 c; float a=0.;
 if(uPan.x<1.5){ float s=v/max(.05,.80*(1.-u*u*1.12)); float q=u/(.22+.78*sqrt(clamp(s,0.,1.))); float n=0.,k=.5; vec2 p=vec2(q*7.,s*2.2-t*.22); for(int i=0;i<5;i++){ n+=k*bruit(p,190+i).x; p=p*vec2(2.1,1.7)+7.; k*=.55; } float r=s+n*.16; float voile=smoothstep(1.06,.93,r); float coque=voile*exp(-pow(max(0.,1.-r)*4.6,1.25)); float dans=voile*.17*(1.-.6*abs(u)); float col=exp(-u*u*190./(1.+v*22.))*smoothstep(.98,.3,s)*.55; a=(coque*.62+dans+col)*(.72+n*1.5)*smoothstep(-.02,.10,v)*smoothstep(1.,.80,abs(u)); c=mix(vec3(.60,.68,.92),vec3(.93,.84,.62),smoothstep(.4,.0,v))*.70; }
 else if(uPan.x<2.5){ for(int i=0;i<3;i++){ float k=float(i),x=u+.72-k*.34,h=.80-k*.17,q=clamp(v/h,0.,1.); float n=bruit(vec2(x*16.-t*.12,v*20.-t*.3+k*7.),192).x; float cq=clamp((v-h+.3)/.3,0.,1.); float cx=.17*(1.-sqrt(1.-cq*cq*.995)); float col=exp(-pow((x-cx+n*.014)/(.011+.02*q+.09*cq*cq),2.))*smoothstep(h+.03,h-.02,v); float w=.026+.075*max(x,0.); float tr=smoothstep(.02,.2,x)*exp(-pow((v-h-.02*x-n*.03)/w,2.))*exp(-x*1.5)*smoothstep(0.,.05,x); a+=(col*.75+tr*.62)*(.8+n*.8)*(1.-k*.18); } a*=smoothstep(1.,.8,abs(u)); c=vec3(.30,.27,.27); }
 else { for(int i=0;i<9;i++){ float k=float(i),x0=-.62+k*.155+.05*sin(k*4.7),sl=.16*sin(k*2.3)+x0*.35; float x=u-x0-sl*v; float w=.010+.085*v; float n=bruit(vec2(x/w*1.6+k*3.,v*5.-t*.45),193+i).x+bruit(vec2(x/w*4.3+k*9.,v*11.-t*.8),203+i).x*.6; a+=exp(-x*x/(w*w))*exp(-v*(2.5+1.1*sin(k*7.1)))*(.85+n*.7)*.46; } a+=exp(-v*5.)*.10*(1.-u*u); a*=smoothstep(1.,.7,abs(u))*smoothstep(1.,.7,v); c=vec3(.80,.88,1.); }
 a=clamp(a,0.,1.); gl_FragColor=vec4(pow(c,vec3(.75)),a); }`;
const lacF = `${COMMUN}${CIEL}${LUMIERE}
uniform float uT; uniform vec3 uEau; varying vec3 vD; varying vec2 vP;
void main(){ float dist=length(vD); vec3 v=-vD/dist; float k=exp(-dist*.004); vec3 a=bruit(vP*.9+uT*vec2(.35,.2),160),b=bruit(M*vP*2.3-uT*vec2(.2,.5),161),c=bruit(vP*.11+uT*.05,162); vec3 n=normalize(vec3(-(a.y*.012+b.y*.010)*k-c.y*.010,1.,-(a.z*.012+b.z*.010)*k-c.z*.010)); float f=.03+.97*pow(1.-max(dot(n,v),0.),5.); vec3 r=reflect(-v,n); r.y=abs(r.y); vec3 o=mix(uEau,ciel(r),f); if(uVoile<.5) o+=uJour*pow(max(dot(r,uSun),0.),420.)*2.2; gl_FragColor=vec4(sortie(o,-v,dist),1.); }`;
const lacV = `${COMMUN}
uniform float uLac; attribute float aR; varying vec3 vD; varying vec2 vP; void main(){ vP=uCam.xz+position.xz; vD=vec3(position.x,uLac-uCam.y-aR*aR/(2.*uR),position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vD,1.); }`;

const poudreV = `${COMMUN}
uniform float uH,uGr,uFrein,uGrainPix,uSoi; uniform highp sampler2D uOmbre; uniform mat4 uOM; attribute vec4 iP,iV; attribute float iS; varying float vA,vJ,vG; varying vec3 vD;
void main(){ float t=uH-iP.w,k=t/iV.w; vec3 p=iP.xyz+(uFrein>.5?iV.xyz*(1.-exp(-t*1.6))/1.6+vec3(t*.25,0.,t*.1):iV.xyz*t-vec3(0.,.5*uGr*t*t,0.)); vD=p-uCam; float d=length(vD); vA=(k<0.||k>1.)?0.:(1.-k)*(uFrein>.5?smoothstep(0.,.12,k):smoothstep(0.,.05,k)); vG=fract(iP.x*7.31+iP.z*3.77+iP.w*1.9)*6.283;
 // La poussière soulevée dans l'ombre de l'engin reste dans l'ombre.
 vJ=1.; if(uSoi>.5){ vec3 c=(uOM*vec4(p,1.)).xyz*.5+.5; if(all(greaterThan(c,vec3(0.)))&&all(lessThan(c,vec3(1.)))){ vec2 T=vec2(textureSize(uOmbre,0)); float s=0.; for(int i=0;i<4;i++) s+=step(c.z-.002,texelFetch(uOmbre,ivec2(clamp(c.xy+(vec2(i&1,i>>1)-.5)*.03,0.,.999)*T),0).r); vJ=s*.25; } }
 gl_Position=vA<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vD,1.); gl_PointSize=clamp(iS*(uFrein>.5?1.+k*2.5:1.+k*.8)*uGrainPix/max(d,.3),1.,220.); }`;
const poudreF = `${COMMUN}${CIEL}${LUMIERE}
uniform vec3 uRoche; uniform float uFrein; varying float vA,vJ,vG; varying vec3 vD;
void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; float a=(1.-r)*(1.-r)*vA*(.62+.38*sin(q.x*4.1+vG)*sin(q.y*3.7+vG*1.7)+.22*sin(q.x*9.3-q.y*7.1+vG*3.)); vec3 c=uRoche*(uJour*vJ*(.55+.3*dot(normalize(vec3(q.x,-q.y,.6)),uSun))+uAmb+lampe(vD,normalize(uLamp.xyz-vD))*.5); float dist=length(vD); gl_FragColor=vec4(sortie(c,vD/dist,dist),max(a,0.)*(uFrein>.5?.17:.3)); }`;
const nappeV = `${COMMUN}
uniform vec3 uFoyer; uniform float uForce; varying vec3 vD; varying vec2 vQ;
void main(){ vec2 p=uFoyer.xz+position.xz; float r=length(position.xz); vQ=position.xz; vD=vec3(p.x,relief(p,max(.5,r*.08))+.25+r*.035,p.y)-uCam; gl_Position=projectionMatrix*viewMatrix*vec4(vD,1.); }`;
const nappeF = `${COMMUN}${CIEL}${LUMIERE}
uniform vec3 uRoche; uniform float uForce,uTs; varying vec3 vD; varying vec2 vQ;
void main(){ float r=length(vQ),a=abs(atan(vQ.y,vQ.x)),l=log(max(r,.5)); vec2 d=vQ/max(r,.01);
 float s=bruit(vec2(a*19.,l*5.-uTs*7.),220).x*.55+bruit(vec2(a*47.,l*9.-uTs*11.),221).x*.45+bruit(vec2(a*110.,l*17.-uTs*16.),223).x*.32+bruit(d*4.+vec2(l*1.4-uTs*2.2),222).x*.6;
 float k=smoothstep(1.5,7.,r)*smoothstep(150.,30.,r); float o=clamp((.42+s*1.15)*uForce*k,0.,.94); float dist=length(vD); vec3 c=uRoche*(uJour*(.40+.22*s)+uAmb); gl_FragColor=vec4(sortie(c,vD/dist,dist),o); }`;
/** Les vrais cratères proches d'un point, dans la même grille que le relief : centre et rayon. */
export function crateres(m: Relief, x: number, z: number, portee: number, L = 410, s = 70) {
  const hh = (a: number, b: number, k: number) => { let h = (Math.imul(a, H1) + Math.imul(b, H2) + Math.imul(k, 2246822519 | 0) + m.graine) | 0; h = Math.imul(h ^ (h >>> 13), H3); h ^= h >>> 16; return (h & 0xffffff) / 16777215; };
  const [c, q] = [Math.cos(s), Math.sin(s)]; const [X, Z] = [c * x - q * z, q * x + c * z]; const n = Math.ceil(portee / L); const [I, J] = [Math.floor(X / L), Math.floor(Z / L)]; const out: { x: number; z: number; r: number; d: number }[] = [];
  for (let i = I - n; i <= I + n; i++) for (let j = J - n; j <= J + n; j++) { if (hh(i, j, s) > m.crat * 0.8) continue; const r = L * (0.06 + 0.14 * hh(i, j, s + 1) ** 1.6); const mm = 0.5 - (2.3 * r) / L; const a = (i + 0.5 + (hh(i, j, s + 2) - 0.5) * 2 * mm) * L; const b = (j + 0.5 + (hh(i, j, s + 3) - 0.5) * 2 * mm) * L; const [px, pz] = [c * a + q * b, -q * a + c * b]; const d = Math.hypot(px - x, pz - z); if (d < portee) out.push({ x: px, z: pz, r, d }); }
  return out.sort((a, b) => a.d - b.d);
}
/* Outils d'`altitude`, appelée des centaines de fois par image : ni fonction ni tableau créés à chaque appel, les pentes passent par N1 et N2. */
let N1 = 0; let N2 = 0;
const hacheA = (g: number, a: number, b: number, s: number) => { let h = (Math.imul(a, H1) + Math.imul(b, H2) + Math.imul(s, 2246822519 | 0) + g) | 0; h = Math.imul(h ^ (h >>> 13), H3); h ^= h >>> 16; return (h & 0xffffff) / 16777215; };
const bruitA = (g0: number, a: number, b: number, s: number) => { const i = Math.floor(a); const j = Math.floor(b); const f = a - i; const g = b - j; const u = f * f * f * (f * (f * 6 - 15) + 10); const v = g * g * g * (g * (g * 6 - 15) + 10); const du = 30 * f * f * (f * (f - 2) + 1); const dv = 30 * g * g * (g * (g - 2) + 1); const A = hacheA(g0, i, j, s); const B = hacheA(g0, i + 1, j, s); const D = hacheA(g0, i, j + 1, s); const E = hacheA(g0, i + 1, j + 1, s); const k = A - B - D + E; N1 = du * (B - A + k * v); N2 = dv * (D - A + k * u); return A + (B - A) * u + (D - A) * v + k * u * v - 0.5; };
const pasA = (a: number, b: number, t: number) => { const q = Math.max(0, Math.min(1, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const cratereA = (g: number, e: number, px: number, pz: number, L: number, s: number, dens: number) => {
  const c = Math.cos(s); const q = Math.sin(s); const X = c * px - q * pz; const Z = q * px + c * pz; const i = Math.floor(X / L); const j = Math.floor(Z / L); if (hacheA(g, i, j, s) > dens) return 0;
  const r = L * (0.06 + 0.14 * hacheA(g, i, j, s + 1) ** 1.6); const mm = 0.5 - (2.3 * r) / L; const ox = X - (i + 0.5 + (hacheA(g, i, j, s + 2) - 0.5) * 2 * mm) * L; const oz = Z - (j + 0.5 + (hacheA(g, i, j, s + 3) - 0.5) * 2 * mm) * L; let d = Math.hypot(ox, oz) / r; if (d > 2.3) return 0;
  const fin = pasA(2.3, 1.55, d); const us = hacheA(g, i, j, s + 4); const a = Math.atan2(oz, ox); const f = hacheA(g, i, j, s + 5) * 6.283; d *= 1 + 0.05 * Math.sin(a * 2 + f) + 0.035 * Math.sin(a * 3 + f * 2) + 0.018 * Math.sin(a * 7 + f * 3); const v = (d - 1) / (0.42 - 0.22 * us);
  return r * (0.3 + 0.7 * us) * pasA(0.8, 2.4, r / e) * (-0.38 * Math.max(0, 1 - (d * d) / 1.1) ** 1.35 + 0.15 * Math.exp(-v * v * (d < 1 ? 1.6 : 0.55)) * fin);
};
/** Le même relief, calculé côté processeur pour savoir où poser les pieds. */
export function altitude(m: Relief, x: number, z: number, e = 0.5): number {
  // Une position illisible ne doit jamais devenir une hauteur illisible : tout ce qui se pose dessus disparaîtrait.
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 0;
  const g = m.graine; let h = 0; let qx = x; let qz = z; let L = 1400; let a = m.amp; let t = 0;
  const vrai = m.reel && mesure(m.reel, x, z); if (vrai) h = vrai[0];
  for (let i = 0; i < 16; i++) { if (L < e) break; if (!vrai || L < vrai[1] * 3.2) h += bruitA(g, qx / L, qz / L, i) * a * Math.min(1, (L - e) / (e * 1.5)) * (vrai ? pasA(vrai[1] * 3.2, vrai[1] * 1.1, L) : 1); t = 0.8 * qx - 0.6 * qz; qz = 0.6 * qx + 0.8 * qz; qx = t; L *= 0.47; a *= m.pers; }
  const haut = m.mont[2];
  if (haut) {
    const m0 = m.mont[0]; const onde = m.mont[3]; const k = pasA(m0, m.mont[1], Math.hypot(x, z) + bruitA(g, x / 1900, z / 1900, 40) * m0 * 1.3) * (1 - 0.86 * pasA(0.78, 0.985, (x * m.col[0] + z * m.col[1]) / Math.max(1, Math.hypot(x, z)))) - 0.001;
    if (k > 0) { let ux = x / onde; let uz = z / onde; let l = onde; let b = 1; let s = 0; let dx = 0; let dz = 0; for (let i = 0; i < 9; i++) { if (l < e) break; const n = bruitA(g, ux, uz, 50 + i); dx += N1; dz += N2; s += (b * (n + 0.5) * Math.min(1, (l - e) / (e * 1.5))) / (1 + (dx * dx + dz * dz) * m.doux); b *= 0.5; t = (0.8 * ux - 0.6 * uz) * 2; uz = (0.6 * ux + 0.8 * uz) * 2; ux = t; l *= 0.5; } h += k * haut * Math.max(0, s - 0.32); }
  }
  if (m.crat) { const D = m.crat; h += cratereA(g, e, x, z, 17, 60, D * 0.55) + cratereA(g, e, x, z, 83, 65, D * 0.7) + (vrai ? 0 : cratereA(g, e, x, z, 410, 70, D * 0.8) + cratereA(g, e, x + 90, z + 90, 2100, 75, D * 0.8) + cratereA(g, e, x + 3900, z + 3900, 11_000, 80, D * 0.8)); }
  if (m.fente) for (let k = 0; k < 3; k++) { const l = k === 0 ? 900 : k === 1 ? 230 : 52; if (l * 0.05 < e * 0.5) break; const w = l * 0.06; const s = 90 + k * 3; const cw = Math.cos(s * 1.7); const sw = Math.sin(s * 1.7); const X = (cw * x - sw * z) / l; const Z = ((sw * x + cw * z) * 0.24) / l; const n = bruitA(g, X, Z, s); const n1 = N1; const n2 = N2; const q = bruitA(g, X * 2.3, Z * 2.3, s + 7); const d = (Math.abs(n + q * 0.3) / Math.max(Math.hypot(n1 + N1 * 0.7, (n2 + N2 * 0.7) * 0.24), 0.25)) * l; h += ((m.fente * l) / 900) * (k === 2 ? 0.3 : 1) * pasA(0.8, 2.2, w / e) * (Math.exp(-(((d - w) / (w * 0.55)) ** 2)) - 0.8 * Math.exp(-((d / (w * 0.45)) ** 2))); }
  if (m.plat) { const p = m.plat; h += (p[3] - h) * pasA(p[2] * 1.75, p[2], Math.hypot(x - p[0], z - p[1])) * 0.965; }
  return h;
}
/** Astre du ciel : direction, rayon apparent (radians), d'où vient sa lumière, et de quoi il a l'air. */
/** Pas et bouts de traces de roues gardés au sol : environ 850 mètres de marche, et 550 de route. */
const PAS_N = 1200; const ROUES_N = 3600;
export interface Traces { pas: Float32Array; roues: Float32Array; large: number }
const D1 = Math.PI / 180; const TINT = new T.Vector3();
/** Clarté du ciel de Mars selon la hauteur du Soleil, en degrés : la poussière en altitude éclaire encore longtemps après le coucher. */
const CLARTE = [[-90, 0.004], [-18, 0.006], [-12, 0.03], [-6, 0.12], [-2, 0.3], [2, 0.52], [8, 0.8], [18, 1], [90, 1.1]];
const clarte = (h: number) => { let i = 1; while (i < CLARTE.length - 1 && h > CLARTE[i][0]) i++; const [[a, x], [b, y]] = [CLARTE[i - 1], CLARTE[i]]; return x + (y - x) * Math.max(0, Math.min(1, (h - a) / (b - a))); };
export interface Astre3 { id: string; nom: string; dir: T.Vector3; r: number; vers: T.Vector3; a: C; b: C; carte?: string; /** Correction de la carte : saturation, puis teinte. */ ton?: [number, number, number, number]; bord?: C; /** Anneaux : 0 vus par la tranche, sinon l'angle d'ouverture (radians). */ anneau?: number; pole?: T.Vector3 }
const lin = (c: C) => new T.Vector3(...(c.map((x) => (x / 255) ** 2.2) as C));
const alea = (g: number) => { let s = g * 9973 + 17; return () => { s = (Math.imul(s, 48271) >>> 0) % 2147483647; return s / 2147483647; }; };

export class Terrain {
  private r: T.WebGLRenderer; private scene = new T.Scene(); private cam = new T.PerspectiveCamera(50, 1, 0.06, 2e5); private u: Record<string, T.IUniform>; private corps = new Map<string, T.Mesh<T.BufferGeometry, T.ShaderMaterial>>(); private bagues = new Map<string, T.Mesh[]>();
  /** Où l'on se tient, à quelle hauteur au-dessus du sol, et vers où l'on regarde. */
  private carteReelle?: T.DataTexture; private voute?: ReturnType<typeof firmament>;
  x = 0; z = 0; haut = 1.7; yaw = 0; pitch = 0.02; penche = 0; fov = 66; /** Largeur du champ choisie en mode photo. */ focale = 1; /** Plan le plus proche, en mètres : on l'éloigne quand on regarde de haut, pour garder de la précision au loin. */ pres = 0.06; sol = 0; mort = false; ratio: number; bas = 0; /** Décale l'image vers la gauche, en points : un panneau couvre la droite. */ decale = 0;
  private sourd: () => void;
  constructor(readonly cv: HTMLCanvasElement, readonly m: Relief, soleil: { dir: T.Vector3; large: number; teinte: C }, private mince: boolean, libre = true, etoile = true, private engins: Machine[] = MACHINES[m.id] ?? []) {
    this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, stencil: true, powerPreference: 'high-performance' }); this.r.outputColorSpace = T.LinearSRGBColorSpace;
    this.ratio = finesse(mince ? 1.25 : 1.5); this.sourd = surQualite(() => { this.ratio = finesse(this.mince ? 1.25 : 1.5); this.net = 0; this.taille(); this.dessine(this.u.uT.value as number); });
    const blanc = lin(soleil.teinte); const air = m.brume > 0 ? m.air : 0; const jour = blanc.clone().lerp(new T.Vector3(1, 1, 1), 0.38).multiplyScalar(m.voile ? 0.55 : 1.75);
    const ambiant = m.voile ? lin(m.low).lerp(new T.Vector3(0.62, 0.56, 0.5), 0.55).multiplyScalar(0.95) : air > 0.2 ? lin(m.low).lerp(lin(m.top), 0.4).multiplyScalar(1.1) : blanc.clone().multiplyScalar(0.075);
    this.u = { uCreux: { value: 0 }, uTau: { value: airDe(m).tau }, uCam: { value: new T.Vector3() }, uSun: { value: soleil.dir }, uG: { value: m.graine }, uAmp: { value: m.amp }, uPers: { value: m.pers }, uR: { value: m.R * 1000 }, uFente: { value: m.fente }, uCrat: { value: m.crat }, uDoux: { value: m.doux }, uMont: { value: new T.Vector4(...m.mont) }, uCol: { value: new T.Vector2(...m.col) }, uTop: { value: lin(m.top) }, uLow: { value: lin(m.low) }, uSoleil: { value: blanc }, uHalo: { value: lin(m.halo ?? soleil.teinte) }, uLarge: { value: m.voile ? 0 : soleil.large }, uAir: { value: air }, uVoile: { value: m.voile ? 1 : 0 }, uJour: { value: jour }, uAmb: { value: ambiant }, uBrume: { value: m.brume }, uRoche: { value: lin(m.rock) }, uSombre: { value: lin(m.dark) }, uTache: { value: lin(m.tache ?? m.rock) }, uTaches: { value: m.tache ? 1 : 0 }, uVeine: { value: lin(m.veine ?? m.dark) }, uLave: { value: m.lave ? 1 : 0 }, uT: { value: 0 }, uSable: { value: m.sable ?? 0 }, uSol: { value: new T.Vector3(Math.min(1, 0.25 + m.pierres[0] * 0.45) * (m.glace ? 0.45 : 1), m.dalles ?? 0, m.glace ?? 0) }, uRond: { value: m.rond ? 0.25 : 1 }, uLac: { value: m.lac ?? -1000 }, uGrain: { value: m.grain ?? 1 }, uNet: { value: 1 }, uVu: { value: 1e9 }, uAbri: { value: new T.Vector4() }, uAbriQ: { value: new T.Vector3() }, uAbriO: { value: null }, uLamp: { value: new T.Vector4() }, uLampD: { value: new T.Vector3(0, 0, -1) }, uLampC: { value: new T.Vector3(0.93, 0.97, 1) }, uDisque: { value: blanc.clone() }, uEtoiles: { value: air > 0.2 ? 0 : soleil.large < 0.004 ? 1 : 0.34 }, uReg: { value: m.crat > 0 ? (air > 0.02 ? 0.35 : 1) : 0 }, uPix: { value: 0.001 }, uEau: { value: lin(m.eau ?? [10, 12, 16]) }, uPlat: { value: new T.Vector4(...(m.plat ?? [0, 0, 0, 0])) } };
    if (m.reel) { const q = planche(m.reel); const t = new T.DataTexture(q.d, q.w, q.h, T.RedFormat, T.FloatType); t.needsUpdate = true; this.carteReelle = t; Object.assign(this.u, { uReel: { value: t }, uGrille: { value: q.ou.map((o) => new T.Vector4(...o)) }, uNord: { value: new T.Vector2(...m.reel.nord) } }); }
    const mat = (v: string, f: string, plus: T.ShaderMaterialParameters = {}, uu: Record<string, T.IUniform> = {}) => new T.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...this.u, ...uu }, ...plus, ...(m.reel ? { defines: { ...plus.defines, REEL: 1 } } : {}) });
    this.mat = mat;
    const voute = etoile && this.u.uEtoiles.value > 0 ? this.etoile() : null;
    const ciel = new T.Mesh(new T.SphereGeometry(1, 48, 32), mat(cielV, cielF, { side: T.BackSide, depthWrite: false }, voute ? { uCarteCiel: voute.uCarteCiel, uCielPret: voute.uCielPret, uCielMat: voute.uCielMat } : { uCarteCiel: { value: null }, uCielPret: { value: 0 }, uCielMat: { value: new T.Matrix3() } })); ciel.renderOrder = -10; ciel.frustumCulled = false; this.scene.add(ciel); this.fondCiel = ciel;
    if (m.panache) { const p = new T.Mesh(new T.PlaneGeometry(1, 1, 40, 24), mat(panV, panF, { transparent: true, depthWrite: false, side: T.DoubleSide }, { uPan: { value: new T.Vector4(...m.panache) } })); p.frustumCulled = false; p.renderOrder = -8; this.scene.add(p); }
    this.garde = this.r.extensions.has('EXT_color_buffer_float'); this.u.uC = { value: this.centre }; this.chrono = this.r.extensions.get('EXT_disjoint_timer_query_webgl2') as typeof this.chrono;
    this.sols(mince);
    if (m.lac !== undefined) { const l = new T.Mesh(this.anneaux(96, 60), mat(lacV, lacF, { side: T.DoubleSide })); l.frustumCulled = false; l.renderOrder = 1; this.scene.add(l); }
    const [dens, gros] = m.pierres; const n = (k: number) => Math.round(k * dens * (mince ? 0.5 : 1));
    if (dens) { this.semer(n(3600), 38, 0.012, 0.2 * gros, 2, mat, 1); this.semer(n(900), 150, 0.09, 0.95 * gros, 3, mat, 2); this.semer(n(420), 1100, 0.6, 4.5 * gros, 3, mat, 3); }
    this.soleil0.copy(soleil.dir); this.place(soleil.dir); if (libre) { this.poser(mat); this.empreintes(mat); }
    suivi(this.r, `sol ${m.id}`, () => ({ 'GPU ms': this.chrono ? (this.cout * this.ratio * this.ratio).toFixed(1) : '?', finesse: this.ratio.toFixed(2), 'pas de calcul': 0, 'relevés en cours': this.tranche >= 0 ? this.tranche : 'aucun' }), (p) => { if (this.mort) return false; this.perf = p; return true; });
  }
  /** Lampe allumée : force, position dans le monde et direction du faisceau. */
  lampe = { force: 0, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: -1, ton: [0.93, 0.97, 1] as C };
  /** Les machines posées ici, avec leur nom. */
  reperes: { x: number; z: number; nom: string }[] = [];
  /** Où attend l'engin que l'on peut conduire, s'il y en a un. */
  gare?: { x: number; z: number; cap: number; repere: { x: number; z: number; nom: string } };
  private fondCiel!: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private etoile() { const v = (this.voute = firmament(pose(this.m.col, this.m.graine), { uSun: this.u.uSun, uEtoiles: this.u.uEtoiles }, this.ratio, () => { if (!this.mort && this.dessinee) this.dessine(this.u.uT.value as number); /* Avant la première image, dessiner figerait la page. */ }, false, airDe(this.m))); (v.o.material as T.ShaderMaterial).uniforms.uT = this.u.uT; this.scene.add(v.o); return v; }
  /** Lumière d'origine du lieu : celle de l'heure à laquelle on se pose. */
  private midi?: { h: number; brume: number; etoiles: number } & Record<'top' | 'low' | 'halo' | 'jour' | 'amb' | 'soleil' | 'disque', T.Vector3>; private ou0 = [0, 0];
  /** Vrai dès que l'heure ou le temps qu'il fait ont changé. */
  get regleLumiere() { return !!this.midi; }
  /**
   * Règle toute la lumière d'après la hauteur du Soleil, que l'on déplace en changeant sa direction, et d'après la tempête (0 à 1).
   * Sans air, le Soleil reste blanc jusqu'au bout puis s'éteint net. Avec la poussière de Mars, il pâlit, le ciel grisonne et bleuit autour de lui, et le crépuscule dure.
   */
  eclaire(tempete = 0) {
    const { u, m } = this; const V = (k: string) => u[k].value as T.Vector3; const s = V('uSun'); const air = (u.uAir.value as number) > 0.2;
    const M = (this.midi ??= { h: Math.asin(this.soleil0.y) / D1, brume: m.brume, etoiles: u.uEtoiles.value as number, top: V('uTop').clone(), low: V('uLow').clone(), halo: V('uHalo').clone(), jour: V('uJour').clone(), amb: V('uAmb').clone(), soleil: V('uSoleil').clone(), disque: V('uDisque').clone() });
    this.ou0 = [this.x, this.z, tempete]; const h = Math.asin(Math.max(-1, Math.min(1, s.y))) / D1; const r = Math.max(0.2, (u.uLarge.value as number) / D1); const S = (x: number, a: number, b: number) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
    // Le relief cache-t-il le Soleil ? Le reflet dans l'objectif disparaît avec lui.
    let crete = -9; const n = Math.hypot(s.x, s.z) || 1; for (const d of [8, 30, 90, 260, 700, 1800, 4500, 11_000, 26_000]) crete = Math.max(crete, Math.atan2(altitude(m, this.x + (s.x / n) * d, this.z + (s.z / n) * d, d / 12) - (d * d) / (2000 * m.R) - this.sol - this.haut, d) / D1); const vu = S(h - crete, -r, r);
    if (!air) {
      const j = S(h, -r, r); const nuit = S(h, 2, -7); V('uTop').copy(M.top).multiplyScalar(j); V('uLow').copy(M.low).multiplyScalar(j); V('uJour').copy(M.jour).multiplyScalar(j); V('uSoleil').copy(M.soleil).multiplyScalar(vu);
      // La nuit, il ne reste que les étoiles et la lumière des mondes voisins ; l'œil s'y habitue.
      V('uAmb').copy(M.amb).multiplyScalar(1 - 0.5 * nuit).multiply(TINT.set(1 - 0.24 * nuit, 1 - 0.1 * nuit, 1 + 0.16 * nuit)); u.uEtoiles.value = M.etoiles + (1 - M.etoiles) * nuit; u.uNet.value = j; return;
    }
    const k = clarte(h) / clarte(M.h); const soir = S(h, 15, 1) * S(h, -17, -3); const t = tempete; const passe = (x: number) => Math.exp(-0.2 / (Math.sin(Math.max(0, x) * D1) + 0.05)); const direct = Math.min(1.2, passe(h) / passe(M.h)) * S(h, -0.6, 0.4) * Math.exp(-6 * t); const sombre = 1 - 0.84 * t ** 0.8;
    const teinte = (v: T.Vector3, b: T.Vector3, g: number) => { const l = b.x * 0.3 + b.y * 0.59 + b.z * 0.11; v.copy(b).lerp(TINT.set(l * 0.98, l, l * 1.1), soir * g).multiplyScalar(k); const q = l * k * 1.05; v.lerp(TINT.set(q * 1.75, q * 0.8, q * 0.3), t * 0.75).multiplyScalar(sombre); };
    teinte(V('uTop'), M.top, 0.6); teinte(V('uLow'), M.low, 0.5); teinte(V('uAmb'), M.amb, 0.5); V('uAmb').multiplyScalar(Math.max(1, k ** -0.25)).add(TINT.set(0.006, 0.007, 0.01)); V('uJour').copy(M.jour).multiplyScalar(direct);
    V('uHalo').copy(M.halo).lerp(TINT.set(0.13, 0.36, 1), soir).multiplyScalar((1 + 0.9 * soir) * Math.min(1, clarte(h) * 1.7) * (1 - t) ** 2);
    const clair = Math.exp(-7 * t); V('uDisque').copy(M.disque).multiply(TINT.set(1 - 0.16 * soir, 1 - 0.06 * soir, 1)).multiplyScalar((1 - 0.45 * soir) * clair); V('uSoleil').copy(M.soleil).multiply(TINT.set(1 - 0.35 * soir, 1 - 0.14 * soir, 1)).multiplyScalar((1 - 0.5 * soir) * (0.3 + 0.7 * vu) * S(h, -3, 0.5) * clair);
    if (t > 0.3) V('uDisque').lerp(V('uLow'), S(t, 0.3, 0.8)); u.uEtoiles.value = 0.9 * S(h, -5, -15) * (1 - t); u.uBrume.value = M.brume * (1 + 38 * t * t); u.uVoile.value = S(t, 0.1, 0.9); u.uNet.value = S(direct, 0, 0.22) * (1 - (u.uVoile.value as number));
    if (!this.voute && (u.uEtoiles.value as number) > 0) { const v = this.etoile(); Object.assign(this.fondCiel.material.uniforms, { uCarteCiel: v.uCarteCiel, uCielPret: v.uCielPret, uCielMat: v.uCielMat }); }
  }
  private soleil0 = new T.Vector3(); private perf: Perf | null = null;
  /** Images calculées par la carte graphique et gardées tant que l'on ne bouge pas. */
  private garde = false; private centre = new T.Vector2(1e9, 0);
  /** Chaque relevé existe en double : l'un est affiché pendant que l'autre se calcule par tranches, sur plusieurs images. Puis on échange. */
  private passes: { cible: T.WebGLRenderTarget; autre: T.WebGLRenderTarget; m: T.ShaderMaterial; lu: T.IUniform; bandes: number }[] = []; private futur = new T.Vector2(); private futurs: T.Vector2[] = []; private tranche = -1; private toile = new T.Mesh<T.BufferGeometry, T.Material>(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); private hier = [0, 0]; private soleilVu = new T.Vector3();
  private passe(w: number, h: number, f: string, u: Record<string, T.IUniform>, defines: Record<string, number> = {}) {
    const neuve = () => new T.WebGLRenderTarget(w, h, { type: T.FloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false }); const cible = neuve(); const lu = { value: cible.texture };
    this.passes.push({ cible, autre: neuve(), lu, bandes: defines.NIV ? 5 : 1, m: new T.ShaderMaterial({ vertexShader: passeV, fragmentShader: f, defines: this.m.reel ? { ...defines, REEL: 1 } : defines, uniforms: { ...this.u, ...u, uC: { value: this.futur }, uS: { value: this.futurs } }, depthTest: false, depthWrite: false }) }); return lu;
  }
  /** Recalcule le relief quand on s'est éloigné d'un pas, ou que le Soleil a tourné. */
  private releve() {
    const s = this.u.uSun.value as T.Vector3; const [ax, az] = this.hier; const pas = Math.hypot(this.x - ax, this.z - az); this.hier[0] = this.x; this.hier[1] = this.z; const loin = Math.hypot(this.centre.x - this.x, this.centre.y - this.z); const ecart = s.distanceToSquared(this.soleilVu); /* Un Soleil qui glisse se suit par tranches, comme la marche ; un saut se refait d'un coup. */ const glisse = ecart > 1e-7 && ecart < 1e-3; const neuf = loin > 9 || ecart >= 1e-3;
    if (this.tranche < 0 || neuf) {
      if (!neuf && !glisse && loin < Math.min(3, 0.6 + pas * 3)) return;
      // On vise un peu en avant : le relevé sera affiché dans quelques images.
      const k = neuf ? 0 : Math.min(3, 0.4 / Math.max(pas, 1e-6)); this.futur.set(this.x + (this.x - ax) * k, this.z + (this.z - az) * k); this.soleilVu.copy(s); this.poseCarres(this.futur, this.futurs); this.tranche = 0; this.toile.frustumCulled = false;
    }
    const total = this.passes.reduce((n, p) => n + p.bandes, 0); const but = neuf || (pas < 1e-5 && !glisse) ? total : this.tranche + 1; let n = 0;
    for (const p of this.passes) for (let b = 0; b < p.bandes; b++, n++) { if (n < this.tranche || n >= but) continue; const h = p.autre.height; const [y0, y1] = [Math.floor((h * b) / p.bandes), Math.floor((h * (b + 1)) / p.bandes)]; p.autre.scissorTest = true; p.autre.scissor.set(0, y0, p.autre.width, y1 - y0); this.toile.material = p.m; this.r.setRenderTarget(p.autre); this.r.render(this.toile, this.cam); }
    this.r.setRenderTarget(null); this.tranche = but; if (but < total) return;
    for (const p of this.passes) { [p.cible, p.autre] = [p.autre, p.cible]; p.lu.value = p.cible.texture; } this.tranche = -1; this.centre.copy(this.futur); this.ancrer();
  }
  private carres: { g: T.BufferGeometry; s: T.Vector2; maille: number }[] = []; private cote = 0;
  /** Jusqu'où le sol peut se voir : l'horizon, montagnes comprises. */
  private get loin() { return Math.min(70_000, Math.sqrt(2 * this.m.R * 1000 * (this.m.mont[2] * 1.2 + 60)) * 1.15); }
  /** Les carrés emboîtés du sol. Ils partagent les mêmes sommets et la même liste de triangles, seule la partie dessinée change. */
  private sols(mince: boolean) {
    // Sans texture flottante, chaque sommet est recalculé à chaque image : on en met moins. Puissances de deux : les sommets communs à deux carrés tombent exactement au même point.
    const N = (this.cote = !this.garde ? 64 : mince ? 96 : 192); const fin = this.cote < 192 ? 1 / 8 : 1 / 16; const niv = Math.max(1, Math.ceil(Math.log2(this.loin / ((N / 2) * fin))) + 1); const W = N + 1;
    const p = new Float32Array(W * W * 3); for (let k = 0; k < W * W; k++) { p[k * 3] = k % W; p[k * 3 + 2] = Math.floor(k / W); }
    // Le premier carré est plein. Les autres ont un trou, décalé d'une maille au plus selon la position du carré plus fin : neuf cas.
    const ix: number[] = []; const maille = (i: number, j: number) => { const o = j * W + i; ix.push(o, o + 1, o + W, o + W, o + 1, o + W + 1); };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) maille(i, j);
    for (let c = 0; c < 9; c++) { const [a, b] = [N / 4 + (c % 3) - 1, N / 4 + Math.floor(c / 3) - 1]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (i < a || i >= a + N / 2 || j < b || j >= b + N / 2) maille(i, j); }
    const [pos, index] = [new T.BufferAttribute(p, 3), new T.BufferAttribute(new Uint16Array(ix), 1)];
    for (let n = 0; n < niv; n++) { const g = new T.BufferGeometry(); g.setAttribute('position', pos); g.setIndex(index); this.carres.push({ g, s: new T.Vector2(), maille: fin * 2 ** n }); this.futurs.push(new T.Vector2()); }
    const defs = { NIV: niv, COTE: N }; this.u.uS = { value: this.carres.map((c) => c.s) }; this.u.uFin = { value: fin }; const cache = this.garde ? this.passe(W, W * niv, passeSol, {}, defs) : null;
    this.carres.forEach(({ g }, n) => { const o = new T.Mesh(g, this.mat(solV, solF, { side: T.DoubleSide, defines: cache ? { ...defs, CACHE: 1 } : defs }, { uCache: cache ?? { value: null }, uN: { value: n } })); o.frustumCulled = false; /* Le sol d'abord : le ciel n'est ensuite calculé que là où il se voit. */ o.renderOrder = -20; this.scene.add(o); });
  }
  /** Recentre les carrés autour du marcheur, par pas de deux mailles. */
  private poseCarres(c: T.Vector2, s: T.Vector2[]) { this.carres.forEach(({ maille }, n) => { const pas = maille * 2; s[n].set(Math.round(c.x / pas) * pas, Math.round(c.y / pas) * pas); }); }
  private ancrer() {
    this.poseCarres(this.centre, this.carres.map((c) => c.s)); const N = this.cote; const plein = N * N * 6; const troue = plein * 0.75;
    this.carres.forEach(({ g, s, maille }, n) => { if (!n) return g.setDrawRange(0, plein); const d = this.carres[n - 1].s; const c = Math.round((d.x - s.x) / maille) + 1 + 3 * (Math.round((d.y - s.y) / maille) + 1); g.setDrawRange(plein + c * troue, troue); });
  }
  /** Cherche où se poser : terrain à peu près plat, au soleil, avec la vue dégagée. */
  private place(s: T.Vector3) {
    const { m } = this; let best = -1e9; const f = (x: number, z: number, e = 2) => altitude(m, x, z, e);
    // Sur un site réel, on reste au vrai point d'atterrissage, à quelques pas près.
    for (let i = 0; i < 70; i++) {
      const r = Math.sqrt(i / 70) * (m.reel ? 45 : m.lac === undefined ? 620 : 1100); const x = Math.cos(i * 2.4) * r; const z = Math.sin(i * 2.4) * r; const h = f(x, z); if (m.lac !== undefined && h < m.lac + 1.2) continue;
      const pente = Math.hypot(f(x + 4, z) - f(x - 4, z), f(x, z + 4) - f(x, z - 4)) / 8; let vue = 0; const creux = m.fente ? Math.max(0, (f(x + 45, z) + f(x - 45, z) + f(x, z + 45) + f(x, z - 45)) / 4 - h) : 0; for (const d of [10, 40, 130, 420]) for (const a of [-0.5, 0, 0.5]) vue += Math.max(-0.22, Math.min(0.12, (h + 2 - f(x + Math.sin(a) * d, z - Math.cos(a) * d, d / 12)) / d));
      let ombre = 0; for (const d of [15, 60, 240, 960, 2400, 5000, 9000]) if (f(x + s.x * d, z + s.z * d, d / 12) > h + 1 + (s.y - 0.05) * d) ombre += 0.5;
      let rive = 0; if (m.lac !== undefined) { for (const d of [35, 70, 140, 260]) for (const a of [-0.35, 0, 0.35]) if (f(x + (m.col[0] * Math.cos(a) - m.col[1] * Math.sin(a)) * d, z + (m.col[0] * Math.sin(a) + m.col[1] * Math.cos(a)) * d) < m.lac) rive += 0.35; }
      const note = rive + vue * 6 - pente * 14 - creux * 0.6 - ombre * 40; if (note > best) { best = note; this.x = x; this.z = z; }
    }
    this.sol = altitude(m, this.x, this.z);
  }
  private machines: { x: number; z: number; r: number }[] = []; private pas?: T.Mesh; private nPas = 0;
  /** Pose les machines humaines devant le visiteur, à plat sur le terrain. */
  private poser(mat: (v: string, f: string, p?: T.ShaderMaterialParameters, u?: Record<string, T.IUniform>) => T.ShaderMaterial) {
    const { m } = this;
    for (const e of this.engins) {
      const [d, ec, tour, r] = e.ou; let best = 1e9; let [X, Z] = [0, 0];
      for (let i = 0; i < 24; i++) { const a = ec + ((i % 6) - 2.5) * 0.05; const q = d * (1 + Math.floor(i / 6) * 0.07); const [x, z] = [this.x - Math.sin(a) * q, this.z - Math.cos(a) * q]; const h = altitude(m, x, z); let s = 0; for (let k = 0; k < 8; k++) s = Math.max(s, Math.abs(altitude(m, x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r) - h)); if (m.lac !== undefined && h < m.lac + 0.5) s += 9; if (s < best) { best = s; [X, Z] = [x, z]; } }
      const f = (x: number, z: number) => altitude(m, X + x, Z + z, 0.8); const n = new T.Vector3(f(-r, 0) - f(r, 0), 2 * r, f(0, -r) - f(0, r)).normalize();
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), tour)); const y = (f(-r, 0) + f(r, 0) + f(0, -r) + f(0, r) + f(0, 0)) / 5; const pose = { value: new T.Matrix4().compose(new T.Vector3(X, y - 0.01, Z), q, new T.Vector3(1, 1, 1)) };
      if (e.mobile) { const repere = { x: X, z: Z, nom: e.nom }; this.gare = { x: X, z: Z, cap: tour, repere }; this.reperes.push(repere); if (e.piste) this.pistes.push([X, Z, tour, ...e.piste]); continue; }
      const g = construis(e, this.ancre(pose.value)); const u = { uPose: pose, uBas: { value: 1 }, uRocheE: this.u.uRoche, ...this.ombrer(g, pose.value) }; const corps = new T.Mesh(g, mat(engV, engF, { side: T.DoubleSide }, u)); corps.frustumCulled = false; corps.renderOrder = -22; this.scene.add(corps);
      if (!m.voile) { const o = new T.Mesh(g, mat(engV, engF, { defines: { OMBRE: 1 }, transparent: true, depthWrite: false, side: T.DoubleSide, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 0, stencilZPass: T.IncrementStencilOp }, u)); o.frustumCulled = false; o.renderOrder = 2; this.scene.add(o); }
      this.contact(pose.value, [0, 0, 0], m.voile ? r * 1.55 : r * 1.15, r, m.voile ? 0.72 : 0.4);
      this.machines.push({ x: X, z: Z, r: r + 0.5 }); this.reperes.push({ x: X, z: Z, nom: e.nom });
      if (e.piste) this.pistes.push([X, Z, tour, ...e.piste]);
    }
  }
  private pistes: number[][] = []; private mat!: (v: string, f: string, p?: T.ShaderMaterialParameters, u?: Record<string, T.IUniform>) => T.ShaderMaterial;
  private soi: { g: T.BufferGeometry; pose: T.Matrix4; u: { uSoi: { value: number }; uOmbre: { value: T.Texture | null }; uOM: { value: T.Matrix4 } }; rt?: T.WebGLRenderTarget; dir: T.Vector3 }[] = []; private chambre?: { scene: T.Scene; m: T.Mesh; cam: T.OrthographicCamera };
  /** Réserve à un engin sa propre carte d'ombre, dessinée depuis le Soleil. */
  private ombrer(g: T.BufferGeometry, pose: T.Matrix4) { const u = { uSoi: { value: 0 }, uOmbre: { value: null as T.Texture | null }, uOM: { value: new T.Matrix4() } }; if (!this.m.voile) this.soi.push({ g, pose, u, dir: new T.Vector3() }); return u; }
  private salle(g: T.BufferGeometry) {
    if (!this.chambre) { const m = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false })); m.frustumCulled = false; const scene = new T.Scene(); scene.add(m); this.chambre = { scene, m, cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 2) }; }
    return this.chambre;
  }
  /** Redessine les cartes d'ombre des engins proches qui ont tourné. */
  private ombresPropres() {
    const s = this.u.uSun.value as T.Vector3; if (s.y < -0.05) return; let faites = 0; const d = new T.Vector3(); const c = new T.Vector3(); const inv = new T.Matrix4();
    for (const o of this.soi) {
      if (!o.g.boundingSphere) o.g.computeBoundingSphere(); const b = o.g.boundingSphere!; c.copy(b.center).applyMatrix4(o.pose); if (Math.hypot(c.x - this.x, c.z - this.z) > 90 + b.radius * 8 || (this.abri && !this.abri.siens.has(o.pose) && o.pose !== this.abri.voisins && this.abri.ou(c.x, c.z))) continue;
      inv.copy(o.pose).invert(); d.copy(s).transformDirection(inv); if (o.rt && o.dir.distanceToSquared(d) < 1e-5) continue; if (o.rt && faites > 1) continue; faites++; o.dir.copy(d);
      if (!o.rt) { const n = (this.mince ? 1024 : b.radius > 3 ? 2048 : 1536) * (b.radius > 20 ? 2 : 1); o.rt = new T.WebGLRenderTarget(n, n, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, stencilBuffer: false }); o.rt.depthTexture = new T.DepthTexture(n, n, T.UnsignedIntType); }
      const { scene, m, cam } = this.salle(o.g); m.geometry = o.g; const R = b.radius * 1.02; cam.left = cam.bottom = -R; cam.right = cam.top = R; cam.near = 0; cam.far = R * 2; cam.up.set(0, Math.abs(d.y) > 0.95 ? 0 : 1, Math.abs(d.y) > 0.95 ? 1 : 0); cam.position.copy(b.center).addScaledVector(d, R); cam.lookAt(b.center); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      this.r.setRenderTarget(o.rt); this.r.clear(); this.r.render(scene, cam); this.r.setRenderTarget(null); o.u.uOmbre.value = o.rt.depthTexture; o.u.uOM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); o.u.uSoi.value = 1;
    }
  }
  private mobiles = new Map<T.Matrix4, T.Mesh>();
  /** Montre ou cache une pièce mobile. Son ombre reste au sol. */
  montre(p: T.Matrix4, vu: boolean) { const o = this.mobiles.get(p); if (o) o.visible = vu; }
  /** Retire une pièce mobile et son ombre, ou les remet. */
  retire(p: T.Matrix4, oui: boolean) { this.scene.traverse((o) => { if (((o as T.Mesh).material as T.ShaderMaterial | undefined)?.uniforms?.uPose?.value === p) o.visible = !oui; }); }
  /** Ajoute un obstacle rond que l'on peut déplacer ensuite. */
  barre(x: number, z: number, r: number) { const k = { x, z, r }; this.machines.push(k); return k; }
  /** Une base où l'on se promène : ses murs arrêtent le marcheur, ses planchers le portent. */ base?: Emprise;
  /** Éclaire l'intérieur d'un dôme centré en ce point. */
  abrite(x: number, y: number, z: number, ombres: T.Texture) { (this.u.uAbri.value as T.Vector4).set(x, y, z, 1); this.u.uAbriO.value = ombres; }
  /** Le dôme où l'on entre. */ abri?: Abri; /** Pierres semées tout près du visiteur, et largeur de leur damier. */ private proches: { tuile: number; l: T.Mesh[] }[] = [];
  /** Cache ce que la vue ne peut pas montrer : dehors, les pierres que le chantier a retirées ; dans le dôme, le terrain et tout l'extérieur si aucune ouverture n'est dans le champ. Rend ce qu'il faudra remettre. */
  private masque(): T.Object3D[] {
    const p = this.m.plat; const { abri } = this; if (!p || !abri) return []; const l: T.Object3D[] = []; const ote = (o: T.Object3D) => { if (o.visible) { o.visible = false; l.push(o); } };
    const d = Math.hypot(this.x - p[0], this.z - p[1]); for (const k of this.proches) if (d + k.tuile * 0.71 < p[2]) k.l.forEach(ote);
    const clos = !!abri.ou(this.x, this.z) && !abri.ouverture(this.cam, this.u.uCam.value as T.Vector3);
    for (const o of this.scene.children) { if (!o.visible || !(o as T.Mesh).isMesh) continue; const pose = ((o as T.Mesh).material as T.ShaderMaterial).uniforms?.uPose?.value as T.Matrix4 | undefined; const auSol = o.renderOrder === 1 || o.renderOrder === 2;
      if (!pose) { if (clos && (auSol || o.renderOrder === -20 || o.renderOrder === -21)) ote(o); continue; } const sien = abri.siens.has(pose); const la = sien || (pose !== abri.voisins && !!abri.ou(pose.elements[12], pose.elements[14]));
      // Une ombre portée sur le terrain ne se voit pas sous un plancher.
      if (auSol ? clos || (la && !sien) : clos && !la) ote(o); }
    return l;
  }
  /** Celui qui marche sous le dôme y fait une ombre douce. */
  sousAbri(x: number, z: number) { const a = this.u.uAbri.value as T.Vector4; (this.u.uAbriQ.value as T.Vector3).set(x - a.x, 0, z - a.z); }
  /** Hauteur où se posent les pieds : le terrain, ou ce qu'on a construit dessus. */
  plancher(x: number, z: number) { return Math.max(altitude(this.m, x, z), this.base?.plancher(x, z) ?? -1e9); }
  /** Nivelle un disque de rayon `r` autour d'un point, comme avant un vrai chantier. À appeler avant la première image. */
  terrasse(x: number, z: number, r: number) {
    let h = 0; for (let i = 0; i < 24; i++) { const a = i * 2.4; const d = Math.sqrt(i / 24) * r; h += altitude(this.m, x + Math.cos(a) * d, z + Math.sin(a) * d, 2) / 24; }
    this.m.plat = [x, z, r, h]; (this.u.uPlat.value as T.Vector4).set(x, z, r, h); this.voisins = undefined; this.sol = altitude(this.m, this.x, this.z); return h;
  }
  /** Change la forme d'une pièce déjà posée. L'ancienne est rendue à la carte graphique. */
  refais(p: T.Matrix4, g: T.BufferGeometry) {
    this.scene.traverse((o) => { const k = o as T.Mesh<T.BufferGeometry, T.ShaderMaterial>; if (k.material?.uniforms?.uPose?.value === p && k.material.vertexShader === engV) { if (k.geometry !== g) k.geometry.dispose(); k.geometry = g; } });
    for (const o of this.soi) if (o.pose === p) { o.g = g; o.dir.set(0, 0, 0); o.rt?.depthTexture?.dispose(); o.rt?.dispose(); o.rt = undefined; }
  }
  /** Sort une pièce de la scène pour de bon, avec son ombre et son contact au sol, et libère sa mémoire. */
  enleve(p: T.Matrix4) {
    const fini: T.Mesh[] = []; this.scene.traverse((o) => { const u = ((o as T.Mesh).material as T.ShaderMaterial | undefined)?.uniforms; if (u?.uPose?.value === p) fini.push(o as T.Mesh); });
    for (const o of fini) { this.scene.remove(o); o.geometry.dispose(); (o.material as T.ShaderMaterial).dispose(); } this.mobiles.delete(p);
    this.soi = this.soi.filter((o) => { if (o.pose !== p) return true; o.rt?.depthTexture?.dispose(); o.rt?.dispose(); return false; });
  }
  /** Vrai si une machine occupe ce point : la caméra ne doit pas s'y trouver. */
  plein(x: number, z: number) { return !!this.base?.plein(x, z) || this.machines.some((k) => Math.hypot(k.x - x, k.z - z) < k.r * 0.9); }
  /** Assise : le sol s'assombrit tout contre ce qui le touche. Suit le point `pied` de la pièce, et s'efface quand il monte à plus de `haut` du sol. */
  contact(pose: T.Matrix4, pied: P3, r: number, haut: number, force: number) {
    const o = new T.Mesh(new T.RingGeometry(0.001, 1, 28, 8), this.mat(contactV, contactF, { transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }, { uPose: { value: pose }, uPied: { value: new T.Vector3(...pied) }, uOu: { value: new T.Vector3(r, haut, force) } })); o.frustumCulled = false; o.renderOrder = 1; this.scene.add(o);
  }
  /** Vrai sous un ciel couvert : aucune ombre nette. */
  get couvert() { return !!this.m.voile; }
  /** Vu de très haut, l'air s'éclaircit et le ciel noircit. `h` : altitude ; `H` : épaisseur de l'air ; `voile` : trouble qui reste, de 0 à 1. */
  altitude(h: number, H: number, voile = 1) {
    this.eclaire(this.ou0[2] || 0); const { u } = this; const k = Math.exp(-h / H); (u.uTop.value as T.Vector3).multiplyScalar(k ** 1.5); (u.uLow.value as T.Vector3).multiplyScalar(0.22 + 0.78 * k); (u.uHalo.value as T.Vector3).multiplyScalar(k); u.uBrume.value = this.m.brume * voile; if (u.uCreux) u.uCreux.value = this.m.voile ? 0 : Math.sin(Math.acos((this.m.R * 1000) / (this.m.R * 1000 + h)));
  }
  /** Gaz brûlant : une enveloppe qui n'ajoute que de la lumière, vive à la base et mourante au bout. */
  lueur(g: T.BufferGeometry, ton: C, /** Une diode : elle luit sans trembler. Un faisceau : il s'éteint doucement vers le bout et sur ses bords. */ fixe: boolean | 'faisceau' = false) {
    const u = { uPoseL: { value: new T.Matrix4() }, uForce: { value: 0 }, uTon: { value: lin(ton) }, uFixe: { value: fixe === 'faisceau' ? 2 : fixe ? 1 : 0 } }; const o = new T.Mesh(g, this.mat('uniform vec3 uCam; uniform mat4 uPoseL; varying vec3 vN,vD; varying vec2 vU; void main(){ vec3 w=(uPoseL*vec4(position,1.)).xyz; vN=mat3(uPoseL)*normal; vD=w-uCam; vU=uv; gl_Position=projectionMatrix*viewMatrix*vec4(vD,1.); }', 'uniform vec3 uTon; uniform float uForce,uT,uFixe; varying vec3 vN,vD; varying vec2 vU; void main(){ float f=abs(dot(normalize(vN),normalize(vD))); float s=.82+.18*sin(vU.y*60.-uT*90.)*sin(vU.x*37.+uT*31.); float a=uFixe>1.5?uForce*f*f*pow(1.-vU.y,1.8)*smoothstep(0.,.04,vU.y):uFixe>.5?uForce*f*f:uForce*pow(1.-vU.y,1.6)*(.25+.75*f)*s; vec3 c=mix(uTon,vec3(1.,.93,.82),clamp(a*.8-.15,0.,1.)); gl_FragColor=vec4(c*a,1.); }', { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }, u)); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; this.scene.add(o);
    return { pose: u.uPoseL.value, ton: (c: C) => { u.uTon.value.set(...c); }, force: (k: number) => { u.uForce.value = k; o.visible = k > 0.004; }, refais: (n: T.BufferGeometry) => { o.geometry.dispose(); o.geometry = n; } };
  }
  /** Ajoute une pièce mobile, avec son ombre. On la déplace en changeant la matrice rendue. */
  piece(g: T.BufferGeometry, ombre = true, corps = true, soi = corps, bas = 1, /** Pièce articulée sur une autre, dessinée dans le même repère : elle reçoit l'ombre de celle-ci. */ sur?: T.Matrix4): T.Matrix4 {
    const pose = { value: new T.Matrix4() }; const u = { uPose: pose, uBas: { value: bas }, uRocheE: this.u.uRoche, ...(sur ? this.soi.find((k) => k.pose === sur)?.u ?? { uSoi: { value: 0 }, uOmbre: { value: null }, uOM: { value: new T.Matrix4() } } : soi ? this.ombrer(g, pose.value) : { uSoi: { value: 0 }, uOmbre: { value: null }, uOM: { value: new T.Matrix4() } }) }; const o = new T.Mesh(g, this.mat(engV, engF, { side: T.DoubleSide }, u)); /* avant le sol : on ne calcule pas le terrain que l'engin cache */ o.frustumCulled = false; o.renderOrder = -22; if (corps) this.scene.add(o); this.mobiles.set(pose.value, o);
    if (ombre && !this.m.voile) { const s = new T.Mesh(g, this.mat(engV, engF, { defines: { OMBRE: 1 }, transparent: true, depthWrite: false, side: T.DoubleSide, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 0, stencilZPass: T.IncrementStencilOp }, u)); s.frustumCulled = false; s.renderOrder = 2; this.scene.add(s); }
    return pose.value;
  }
  /** Le sol vu depuis un objet posé : à quelle hauteur, dans son repère à lui, se trouve le terrain. Sert à planter chaque mât là où il touche vraiment. */
  private ancre(pose: T.Matrix4): Ancre { const p = new T.Vector3(); return (x, z) => { let y = 0; for (let i = 0; i < 4; i++) { p.set(x, y, z).applyMatrix4(pose); y += altitude(this.m, p.x, p.z, 0.25) - p.y; } return y; }; }
  /** Pose un objet à plat sur le terrain, et empêche de lui rentrer dedans. Il reçoit la hauteur du sol autour de lui. */
  objet(faire: (sol: Ancre) => T.BufferGeometry, X: number, Z: number, tour: number, r: number, dur = r) {
    const f = (x: number, z: number) => altitude(this.m, X + x, Z + z, 0.4); const k = Math.max(0.6, r); const n = new T.Vector3(f(-k, 0) - f(k, 0), 2 * k, f(0, -k) - f(0, k)).normalize(); const y = (f(-k, 0) + f(k, 0) + f(0, -k) + f(0, k) + f(0, 0)) / 5;
    const pose = new T.Matrix4().compose(new T.Vector3(X, y, Z), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), tour)), new T.Vector3(1, 1, 1)); this.piece(faire(this.ancre(pose))).copy(pose); if (dur) this.machines.push({ x: X, z: Z, r: dur });
  }
  /** Ce qui barre la route : les machines et les gros rochers autour d'un point. */
  obstacles(x: number, z: number, R: number) { const l = this.machines.filter((k) => Math.hypot(k.x - x, k.z - z) < R + k.r).map((k) => ({ ...k, haut: 9 })); return l.concat(this.base?.obstacles(x, z, R) ?? [], this.rochers(x, z, R)); }
  private semis: { a: Float32Array; b: Float32Array; tuile: number }[] = [];
  /** Pose l'œil à cet endroit du monde. */
  vise(x: number, y: number, z: number) { this.x = x; this.z = z; this.sol = altitude(this.m, x, z); this.haut = y - this.sol; }
  /** Ce qui est sous la caméra : sol, dalle, lac, et les petites pierres comme autant de bosses arrondies. */
  fond(x: number, z: number) { let h = 0; for (const k of this.voisins?.l ?? []) if (k.haut < 1.1 && Math.abs(k.x - x) < 3 && Math.abs(k.z - z) < 3) { const t = Math.max(0, Math.min(1, (k.r + 0.6 - Math.hypot(k.x - x, k.z - z)) / 0.6)); h = Math.max(h, k.haut * t * t * (3 - 2 * t)); } return Math.max(this.plancher(x, z), this.m.lac ?? -1e9) + h; }
  /**
   * Jusqu'où la caméra peut reculer depuis `p` dans la direction `u` : la limite à ne jamais passer, puis celle où elle serait à l'aise.
   * La seconde diminue déjà quand un gros rocher, une machine ou un mur approche de la ligne de vue : la caméra le contourne sans sursaut.
   */
  degageVue(p: [number, number, number], u: [number, number, number], max: number, base = true): [number, number] {
    const plat = Math.hypot(u[0], u[2]); let [dur, doux] = [max, max]; const doucement = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
    const rond = (x: number, z: number, R: number, haut: () => number) => {
      const [a, b] = [p[0] - x, p[2] - z]; const q = (a * u[0] + b * u[2]) / plat; const ecart = Math.sqrt(Math.max(0, a * a + b * b - q * q)); const large = Math.min(1.5, -q); if (q >= 0 || a * a + b * b <= R * R || ecart > R + large) return;
      const demi = Math.sqrt(Math.max(0, R * R - ecart * ecart)); let t = (-q - demi) / plat; const fin = (-q + demi) / plat; if (t >= doux) return; const h = haut(); let dessus = Math.min(p[1] + u[1] * t, p[1] + u[1] * fin) - h; if (dessus < 0 && p[1] + u[1] * t > h) { t = (h - p[1]) / u[1]; dessus = 0; }
      if (ecart < R && dessus <= 0) dur = Math.min(dur, t); const k = 1 - (1 - doucement((ecart - R) / large)) * (1 - doucement(dessus / 0.7)); doux = Math.min(doux, t + (max - t) * k); };
    if (plat > 1e-3) {
      for (const k of this.machines) if (Math.hypot(k.x - p[0], k.z - p[2]) < max + k.r) rond(k.x, k.z, k.r * 0.9 + 0.08, () => altitude(this.m, k.x, k.z) + k.r * 1.6 + 1);
      for (const k of this.rochers(p[0], p[2], Math.max(4, max))) if (k.haut >= 1.1) rond(k.x, k.z, k.r + 0.15, () => altitude(this.m, k.x, k.z) + k.haut + 0.15);
    }
    if (this.base && base) for (const t of [0, 0.12, -0.12, 0.28, -0.28, 0.5, -0.5]) { const [s, c] = [Math.sin(t), Math.cos(t)]; const l = this.base.degage(p[0], p[1], p[2], u[0] * c + u[2] * s, u[1], u[2] * c - u[0] * s, max); if (!t) dur = Math.min(dur, l < max ? l + 0.15 : max); doux = Math.min(doux, l + (max - l) * doucement(Math.abs(t) / 0.6)); }
    return [dur, Math.min(dur, doux)];
  }
  /** Les pierres sont semées en damier : on retrouve celles qui entourent un point, avec leur taille. */
  rochers(x: number, z: number, R: number) {
    // Les pierres des environs sont gardées tant que l'on reste à moins d'un mètre et demi : chaque image n'en regarde que quelques-unes au lieu de 1 300.
    const c = this.voisins; if (!c || R > c.R || Math.abs(x - c.x) > 1.5 || Math.abs(z - c.z) > 1.5) this.voisins = { x, z, R: Math.max(R, 4), l: this.pierres(x, z, Math.max(R, 4) + 2.2) };
    return this.voisins!.l.filter((k) => (k.x - x) ** 2 + (k.z - z) ** 2 < (R + k.r / 0.74) ** 2);
  }
  private voisins?: { x: number; z: number; R: number; l: { x: number; z: number; r: number; haut: number }[] };
  private pierres(x: number, z: number, R: number) {
    const out: { x: number; z: number; r: number; haut: number }[] = [];
    for (const { a, b, tuile } of this.semis) for (let i = 0, j = 0; i < a.length; i += 4, j += 3) { const s = a[i + 2]; if (s < 0.14) continue; let px = a[i] * tuile; px += tuile * Math.floor((x - px) / tuile + 0.5); const dx = px - x; if (dx > R + s || dx < -R - s) continue; let pz = a[i + 1] * tuile; pz += tuile * Math.floor((z - pz) / tuile + 0.5); const dz = pz - z; if (dx * dx + dz * dz < (R + s) ** 2) out.push({ x: px, z: pz, r: s * 0.74, haut: s * b[j] * (0.7 - 0.3 * b[j + 2]) }); }
    return out;
  }
  private roues?: T.Mesh; private nRoues = 0; private largeRoue = 0.3; /** Compte les marques laissées ou effacées : dit s'il y a du neuf à garder. */ marques = 0; /** Moment où se font les marques, pour que le film de la sortie ne montre pas celles à venir. */ instant = 0;
  /** Ne montre que les marques faites avant ce moment. */
  set jusque(t: number) { this.u.uVu.value = 1 + t; }
  /** Les marques au sol, de la plus ancienne à la plus récente : x, z et cap de chacune. */
  traces(): Traces {
    const lis = (o: T.Mesh | undefined, n: number, N: number) => { const a = o?.geometry.attributes.iA; if (!a) return new Float32Array(0); const k = Math.min(n, N); const t = new Float32Array(k * 3); for (let i = 0; i < k; i++) { const j = (n - k + i) % N; t.set([a.getX(j), a.getY(j), a.getZ(j)], i * 3); } return t; };
    return { pas: lis(this.pas, this.nPas, PAS_N), roues: lis(this.roues, this.nRoues, ROUES_N), large: this.largeRoue };
  }
  poseTraces({ pas, roues, large }: Traces) {
    const a = this.pas?.geometry.attributes.iA as T.InstancedBufferAttribute | undefined; if (a) { const n = Math.min(PAS_N, pas.length / 3); for (let i = 0; i < n; i++) a.setXYZW(i, pas[i * 3], pas[i * 3 + 1], pas[i * 3 + 2], 1); this.nPas = n; a.needsUpdate = true; }
    for (let i = 0; i < roues.length / 3 && i < ROUES_N; i++) this.trace(roues[i * 3], roues[i * 3 + 1], -roues[i * 3 + 2], large); this.marques = 0;
  }
  /** Le vent a tout recouvert : il ne reste ni pas ni traces de roues. */
  effaceTraces() { for (const [o, n] of [[this.pas, PAS_N + 400], [this.roues, ROUES_N]] as const) { const a = o?.geometry.attributes.iA as T.InstancedBufferAttribute | undefined; if (!a) continue; for (let i = 0; i < n; i++) a.setW(i, 0); a.clearUpdateRanges(); a.needsUpdate = true; } this.nPas = this.nRoues = 0; this.marques++; }
  /** Imprime un bout de trace de roue, long de 64 centimètres. `large` : la largeur au centimètre, et le motif des crampons dans les millimètres (voir MOTIF dans flotte.ts). */
  trace(x: number, z: number, cap: number, large: number) {
    const N = ROUES_N; if (!this.roues) { const g = new T.InstancedBufferGeometry(); const p = new T.PlaneGeometry(1, 1, 2, 4); g.setAttribute('position', p.attributes.position); g.setIndex(p.index); g.instanceCount = N; g.setAttribute('iA', new T.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('iT', new T.InstancedBufferAttribute(new Float32Array(N).fill((this.largeRoue = large)), 1)); this.roues = new T.Mesh(g, this.mat(pasV, pasF, { transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); this.roues.frustumCulled = false; this.roues.renderOrder = 1; this.scene.add(this.roues); }
    const a = this.roues.geometry.attributes.iA as T.InstancedBufferAttribute; const i = this.nRoues++ % N; this.largeRoue = large; const b = this.roues.geometry.attributes.iT as T.InstancedBufferAttribute; if (b.getX(i) !== Math.fround(large)) { b.setX(i, large); b.addUpdateRange(i, 1); b.needsUpdate = true; } this.marques++; a.setXYZW(i, x, z, -cap, 1 + this.instant); a.addUpdateRange(i * 4, 4); a.needsUpdate = true;
  }
  private poudre?: { o: T.Points; n: number; u: Record<string, T.IUniform> };
  /** Lance un grain de poussière. Sans air il décrit une parabole parfaite ; avec de l'air il traîne. */
  grainDe(t: number, p: [number, number, number], v: [number, number, number], vie: number, taille: number) {
    const N = 1600; if (!this.poudre) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); for (const k of ['iP', 'iV']) g.setAttribute(k, new T.BufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('iS', new T.BufferAttribute(new Float32Array(N), 1).setUsage(T.DynamicDrawUsage)); const u = { uH: { value: 0 }, uGr: { value: this.m.g }, uFrein: { value: this.m.air > 0.05 ? 1 : 0 }, uGrainPix: { value: 1 }, uSoi: { value: 0 }, uOmbre: { value: null }, uOM: { value: new T.Matrix4() } }; const o = new T.Points(g, this.mat(poudreV, poudreF, { transparent: true, depthWrite: false }, u)); o.frustumCulled = false; o.renderOrder = 6; this.scene.add(o); this.poudre = { o, n: 0, u }; }
    const { o } = this.poudre; const i = this.poudre.n++ % N; const g = o.geometry.attributes as Record<string, T.BufferAttribute>; g.iP.setXYZW(i, ...p, t); g.iV.setXYZW(i, ...v, vie); g.iS.setX(i, taille); g.iP.addUpdateRange(i * 4, 4); g.iV.addUpdateRange(i * 4, 4); g.iS.addUpdateRange(i, 1); g.iP.needsUpdate = g.iV.needsUpdate = g.iS.needsUpdate = true;
  }
  private nappe?: { o: T.Mesh; u: Record<string, T.IUniform> };
  /** La nappe de poussière soufflée par un moteur : elle file au ras du sol, dans toutes les directions. */
  souffle(x: number, z: number, t: number, force: number) {
    if (!this.nappe) { const u = { uFoyer: { value: new T.Vector3() }, uForce: { value: 0 }, uTs: { value: 0 } }; const [A, B] = [96, 40]; const p: number[] = []; const ix: number[] = []; for (let k = 0; k <= B; k++) for (let i = 0; i <= A; i++) { const r = 1.5 * 100 ** (k / B); const w = (i / A) * Math.PI * 2; p.push(Math.cos(w) * r, 0, Math.sin(w) * r); if (k < B && i < A) { const o = k * (A + 1) + i; ix.push(o, o + 1, o + A + 1, o + A + 1, o + 1, o + A + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); const o = new T.Mesh(g, this.mat(nappeV, nappeF, { transparent: true, depthWrite: false, side: T.DoubleSide }, u)); o.frustumCulled = false; o.renderOrder = 7; this.scene.add(o); this.nappe = { o, u }; }
    const { o, u } = this.nappe; o.visible = force > 0.01; u.uForce.value = force; u.uTs.value = t; (u.uFoyer.value as T.Vector3).set(x, 0, z);
  }
  /** La dernière heure reçue, pour lancer un grain sans connaître l'horloge de la page. */
  temps = 0;
  /** L'heure de la poussière, en secondes. */
  set heure(t: number) {
    this.temps = t; if (!this.poudre) return; const { u } = this.poudre; u.uH.value = t; u.uGrainPix.value = this.grain * this.ratio;
    // L'engin le plus proche est celui qui la soulève : on lui emprunte sa carte d'ombre.
    let pres: (typeof this.soi)[number] | null = null; let d = 144; for (const o of this.soi) { if (!o.u.uSoi.value) continue; const e = o.pose.elements; const k = (e[12] - this.x) ** 2 + (e[14] - this.z) ** 2; if (k < d) { d = k; pres = o; } }
    u.uSoi.value = pres ? 1 : 0; if (pres) { u.uOmbre.value = pres.u.uOmbre.value; (u.uOM.value as T.Matrix4).copy(pres.pose).invert().premultiply(pres.u.uOM.value); }
  }
  private empreintes(mat: (v: string, f: string, p?: T.ShaderMaterialParameters) => T.ShaderMaterial) {
    const N = PAS_N + 400; const g = new T.InstancedBufferGeometry(); const p = new T.PlaneGeometry(1, 1, 3, 5); g.setAttribute('position', p.attributes.position); g.setIndex(p.index); g.instanceCount = N; const a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); const t = new T.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('iA', a); g.setAttribute('iT', t);
    // Les roues d'un engin ont marqué le sol derrière lui.
    let n = PAS_N; for (const [X, Z, tour, ecart, large] of this.pistes) { let [x, z, w] = [X, Z, tour]; for (let i = 0; i < 95 && n < N - 2; i++) { w += Math.sin(i * 0.05 + tour) * 0.012; x -= Math.sin(w) * 0.62; z -= Math.cos(w) * 0.62; if (i < 1) continue; for (const s of [-1, 1]) { a.setXYZW(n, x + (Math.cos(w) * s * ecart) / 2, z - (Math.sin(w) * s * ecart) / 2, -w, 1); t.setX(n++, large); } } }
    const o = new T.Mesh(g, mat(pasV, pasF, { transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); o.frustumCulled = false; o.renderOrder = 1; this.scene.add(o); this.pas = o;
  }
  /** Les rochers assez hauts pour arrêter quelqu'un dont les pieds sont à `pieds` mètres du sol, élargis de la carrure du marcheur. */
  private bornes(x: number, z: number, pieds: number) { return this.rochers(x, z, 0.25).filter((k) => k.haut > Math.max(0.36, pieds)).map((k) => ({ x: k.x, z: k.z, r: k.r + 0.22 })); }
  /** Vrai si l'on est retombé dans un rocher : il faut en sortir même sans marcher. */
  coince(x: number, z: number, pieds: number) { return this.bornes(x, z, pieds).some((k) => Math.hypot(x - k.x, z - k.z) < k.r - 0.01); }
  /** Avance en contournant les machines et les gros rochers. `pieds` : hauteur des pieds pendant un saut, pour passer au-dessus. */
  marche(x: number, z: number, pieds = 0) {
    // On est repoussé au bord. Après une chute au milieu d'un rocher, on en sort peu à peu plutôt que d'un bond.
    const pousse = Math.hypot(x - this.x, z - this.z) + 0.08; for (const k of this.bornes(x, z, pieds)) { const d = Math.hypot(x - k.x, z - k.z); if (d >= k.r) continue; const p = Math.min(k.r - d, pousse); const [ux, uz] = d > 1e-4 ? [(x - k.x) / d, (z - k.z) / d] : [1, 0]; x += ux * p; z += uz * p; }
    for (const k of this.machines) { const d = Math.hypot(x - k.x, z - k.z); if (d < k.r) { x = k.x + ((x - k.x) / (d || 1)) * k.r; z = k.z + ((z - k.z) / (d || 1)) * k.r; } }
    if (this.base) [x, z] = this.base.marche(this.x, this.z, x, z);
    this.x = x; this.z = z;
  }
  /** Une empreinte de botte là où le talon touche : `cote` vaut 1 à gauche, `devant` dit de combien le pied précède le corps. */
  imprime(x: number, z: number, cap: number, cote: number, devant: number) {
    if (!this.pas || (this.m.lac !== undefined && this.sol < this.m.lac)) return; const [s, c] = [Math.sin(cap), Math.cos(cap)];
    const a = this.pas.geometry.attributes.iA as T.InstancedBufferAttribute; const i = this.nPas++ % PAS_N; this.marques++; a.setXYZW(i, x + s * devant + c * 0.11 * cote, z + c * devant - s * 0.11 * cote, -cap, 1 + this.instant); a.addUpdateRange(i * 4, 4); a.needsUpdate = true;
  }
  /** Couronnes de plus en plus larges, pour le lac : il est plat, elles peuvent suivre le marcheur sans que cela se voie. */
  private anneaux(tours: number, rangs: number) {
    const far = this.loin; const p = new Float32Array((tours + 1) * (rangs + 1) * 3); const d = new Float32Array((tours + 1) * (rangs + 1)); const ix: number[] = [];
    for (let k = 0; k <= rangs; k++) { const r = k ? 0.22 * (far / 0.22) ** (k / rangs) : 0; for (let i = 0; i <= tours; i++) { const o = k * (tours + 1) + i; const a = (i / tours) * Math.PI * 2; p[o * 3] = Math.cos(a) * r; p[o * 3 + 2] = Math.sin(a) * r; d[o] = r; if (k < rangs && i < tours) { const q = o + tours + 1; ix.push(o, o + 1, q, q, o + 1, q + 1); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aR', new T.BufferAttribute(d, 1)); g.setIndex(ix); return g;
  }
  private semer(n: number, tuile: number, mini: number, maxi: number, fin: number, mat: (v: string, f: string, p?: T.ShaderMaterialParameters, u?: Record<string, T.IUniform>) => T.ShaderMaterial, serie: number) {
    const al = alea(this.m.graine + serie * 31); const base = new T.IcosahedronGeometry(1, fin); const p = base.attributes.position as T.BufferAttribute; const v = new T.Vector3(); const plans = Array.from({ length: 11 }, () => ({ d: new T.Vector3(al() - 0.5, al() - 0.5, al() - 0.5).normalize(), h: 0.52 + al() * 0.4 }));
    // Une pierre : une boule taillée par des plans, puis un peu érodée. Les galets de Titan restent ronds.
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let k = 1; if (!this.m.rond) for (const q of plans) { const c = v.dot(q.d); if (c > 0.05) k = Math.min(k, q.h / c); } k *= 1 + Math.sin(v.x * 4 + v.y * 3) * 0.05 + Math.sin(v.z * 9 - v.x * 7) * 0.02 + Math.sin(v.y * 13 + v.z * 11) * 0.014; v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); }
    // Sommets partagés : la pierre est usée, pas facettée, et bien plus légère à dessiner.
    base.deleteAttribute('normal'); base.deleteAttribute('uv'); const nue = mergeVertices(base, 1e-3); nue.computeVertexNormals();
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', nue.attributes.position); g.setAttribute('normal', nue.attributes.normal); g.setIndex(nue.index); g.instanceCount = n; const a = new Float32Array(n * 4); const b = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a.set([al(), al(), mini + (maxi - mini) * al() ** 6, al() * 6.283], i * 4); b.set([0.62 + al() * 0.5, 0.7 + al() * 0.5, al()], i * 3); }
    g.setAttribute('iA', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new T.InstancedBufferAttribute(b, 3));
    if (serie > 1) this.semis.push({ a, b, tuile });
    const large = Math.ceil(n / 64); const plein = new Float32Array(64 * large * 4); plein.set(a); const liste = new T.DataTexture(plein, 64, large, T.RGBAFormat, T.FloatType); liste.needsUpdate = true;
    const cache = this.garde ? this.passe(64, large, passePierre, { uTuile: { value: tuile }, uListe: { value: liste } }) : null; const defines = cache ? { CACHE: 1 } : {};
    const t = { uTuile: { value: tuile }, uEch: { value: maxi * 0.45 }, uCache: cache ?? { value: null } };
    const o = new T.Mesh(g, mat(pierreV, pierreF, { defines: { ...defines, OMBRE: 1 }, transparent: true, depthWrite: false, side: T.DoubleSide, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 0, stencilZPass: T.IncrementStencilOp }, t)); o.frustumCulled = false; o.renderOrder = 2; if (!this.m.voile) this.scene.add(o);
    const s = new T.Mesh(g, mat(pierreV, pierreF, { defines }, t)); s.frustumCulled = false; s.renderOrder = -21; this.scene.add(s);
    const d = new T.InstancedBufferGeometry(); const rond = new T.RingGeometry(0.001, 1, 14, 3); d.setAttribute('position', rond.attributes.position); d.setIndex(rond.index); d.instanceCount = n; d.setAttribute('iA', g.attributes.iA); d.setAttribute('iB', g.attributes.iB);
    const c = new T.Mesh(d, mat(assiseV, assiseF, { defines, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }, { ...t, uForceA: { value: this.m.voile ? 0.62 : 0.46 } })); c.frustumCulled = false; c.renderOrder = 1; this.scene.add(c); if (tuile < 60) this.proches.push({ tuile, l: [o, s, c] });
  }
  /** Place les astres du ciel. */
  astres(list: Astre3[], jour: C) {
    const vus = new Set(list.map((a) => a.id));
    for (const [k, o] of this.corps) o.visible = vus.has(k);
    list.forEach((a, i) => {
      let o = this.corps.get(a.id);
      if (!o) {
        o = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.ShaderMaterial({ vertexShader: astreV, fragmentShader: astreF, transparent: true, depthWrite: false, uniforms: { ...this.u, uMap: { value: null }, uTon: { value: new T.Vector4(...(a.ton ?? [1, 1, 1, 1])) }, uCarte: { value: 0 }, uPetit: { value: 0 }, uVers: { value: new T.Vector3() }, uA: { value: lin(a.a) }, uB: { value: lin(a.b) }, uBord: { value: lin(a.bord ?? [0, 0, 0]) }, uJourA: { value: lin(jour) } } })); o.frustumCulled = false; this.scene.add(o); this.corps.set(a.id, o);
        if (a.carte) new T.TextureLoader().setCrossOrigin('anonymous').load(a.carte, (t) => { if (this.mort) return t.dispose(); t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 16; o!.material.uniforms.uMap.value = t; o!.material.uniforms.uCarte.value = 1; this.dessine(); });
        if (a.anneau !== undefined) { const deux = [-1, 1].map((cote) => { const b = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uCote: { value: cote }, uPlat: { value: a.anneau ? 0 : 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy; vec4 w=modelMatrix*vec4(position,1.); vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(w.xyz,1.); gl_Position=p.xyww; }', fragmentShader: 'uniform float uCote,uPlat; varying vec2 vU; void main(){ if(uPlat<.5&&vU.y*uCote<0.) discard; float x=(uPlat>.5?abs(vU.x):length(vU))*2.27; float a=smoothstep(2.27,2.24,x)*smoothstep(1.24,1.3,x)*(1.-.62*smoothstep(1.53,1.5,x))*(1.-.92*smoothstep(1.945,1.955,x)*smoothstep(2.03,2.02,x)); a*=.86+.14*sin(x*140.)*sin(x*57.); if(uPlat>.5) a=smoothstep(2.27,2.2,x)*(1.-.7*smoothstep(1.94,1.97,x)*smoothstep(2.04,2.01,x))*smoothstep(1.,.2,abs(vU.y)); gl_FragColor=vec4(vec3(.95,.88,.74),a*.92); }' })); b.frustumCulled = false; this.scene.add(b); return b; }); this.bagues.set(a.id, deux); }
      }
      const petit = Math.max(0, 1 - a.r / 0.006); o.material.uniforms.uPetit.value = petit * 2.5; const R = 100 * Math.sin(a.r); o.position.copy(a.dir).multiplyScalar(100); o.scale.setScalar(R); o.renderOrder = -9 + i / 100; const pole = a.pole ?? new T.Vector3(0.18, 0.96, 0.1); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), pole.clone().normalize()); (o.material.uniforms.uVers.value as T.Vector3).copy(a.vers);
      const b = this.bagues.get(a.id); if (b) { const w = a.dir.clone().multiplyScalar(-1); const y = pole.clone().normalize(); const x = y.clone().cross(w).normalize(); o.scale.set(R, R * 0.902, R); b.forEach((q, k) => { q.renderOrder = o!.renderOrder + (k ? 0.005 : -0.005); q.matrixAutoUpdate = false; q.matrix.makeBasis(x.clone().multiplyScalar(R * 2.27), (a.anneau ? y.clone().multiplyScalar(-Math.sin(a.anneau!)).addScaledVector(w, Math.cos(a.anneau!)) : y.clone()).multiplyScalar(a.anneau ? R * 2.27 : R * 0.011), w).setPosition(o!.position); q.matrixWorldNeedsUpdate = true; if (!a.anneau && !k) q.visible = false; }); }
    });
  }
  private W = 0; private H = 0;
  /** Finesse voulue à l'arrêt, et mesures qui la règlent en mouvement. */
  private net = 0; private chrono: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null; private sonde: WebGLQuery | null = null; private cout = 0; private lus = 0; private images = 0; private vuBouge = 0; private change = 0; private periode = 16.7; private lent = 0;
  /**
   * Règle la finesse de l'image. En mouvement, une image doit tenir dans le temps que laisse l'écran : on dessine un peu moins de points. À l'arrêt, tout revient net.
   * `anime` : la scène bouge toute seule, même à l'arrêt. Rend vrai s'il faut redessiner.
   */
  regle(now: number, ecart: number, bouge: boolean, anime = false) {
    this.net ||= this.mince || qualite() === 'leger' ? this.ratio : Math.max(this.ratio, 1.5); if (bouge) this.vuBouge = now; const calme = now - this.vuBouge > 450; if (ecart > 3 && ecart < 60) this.periode += (ecart - this.periode) * (ecart < this.periode ? 0.3 : 0.004);
    let but = this.ratio;
    if (this.chrono) {
      this.sonder(); if (this.lus < 8) return false; const tient = Math.max(8.3, Math.min(12.5, this.periode * 0.8)); but = Math.min(this.net, Math.max(plancher(this.mince ? 0.6 : 0.9), Math.sqrt((calme ? (anime ? tient : 1e9) : tient) / this.cout)));
    } else {
      if (calme && !anime) but = this.net; else { this.lent = ecart > Math.max(22, this.periode * 1.5) && ecart < 200 ? this.lent + 1 : Math.max(0, this.lent - 0.5); if (this.lent > 16) { this.lent = 0; but = Math.max(plancher(0.6), this.ratio * 0.85); } }
    }
    // Pas de va-et-vient : on ne change que si l'écart en vaut la peine, et jamais deux fois de suite.
    if (Math.abs(but / this.ratio - 1) < (but === this.net ? 0.02 : 0.1) || (now - this.change < 1100 && !(calme && but > this.ratio))) return false;
    this.ratio = but; this.change = now; this.taille(); return true;
  }
  private sonder() { const q = this.sonde; if (!q) return; const g = this.r.getContext() as WebGL2RenderingContext; if (!g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE)) return; const t = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; g.deleteQuery(q); this.sonde = null; if (g.getParameter(this.chrono!.GPU_DISJOINT_EXT) || t <= 0) return; const c = Math.min(80, t) / (this.ratioSonde * this.ratioSonde); this.cout = this.lus++ ? this.cout + (c - this.cout) * 0.15 : c; }
  private ratioSonde = 1;
  taille() { const [w, h] = [this.cv.clientWidth, this.cv.clientHeight]; if (!w || !h) return; this.W = w; this.H = h; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.cam.aspect = w / h; }
  /** Position à l'écran d'une direction, ou null si elle est dans le dos. */
  /** Position à l'écran d'un point du monde, ou null s'il est dans le dos. */
  point(x: number, y: number, z: number, out: T.Vector3) { out.set(x - this.x, y - this.sol - this.haut, z - this.z); const f = out.dot(this.devant.set(0, 0, -1).applyQuaternion(this.cam.quaternion)); if (f <= 0.05) return null; out.project(this.cam); out.set((out.x * 0.5 + 0.5) * this.W, (0.5 - out.y * 0.5) * this.H, f); return out; }
  private devant = new T.Vector3();
  ecran(d: T.Vector3): [number, number] | null { const p = d.clone().multiplyScalar(50).project(this.cam); const f = new T.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion); return f.dot(d) <= 0.05 ? null : [(p.x * 0.5 + 0.5) * this.W, (0.5 - p.y * 0.5) * this.H]; }
  /** Pixels par radian au centre de l'image. */
  get grain() { return (this.H || this.cv.clientHeight) / 2 / Math.tan((this.cam.fov * Math.PI) / 360); }
  private dessinee = false; private prets?: Prets; /** Objets arrivés en cours de route qui attendent encore : il faudra redessiner. */ manque = 0;
  /** Lance d'un coup la préparation de tous les programmes du sol. Vrai quand la première image peut se dessiner sans figer la page. */
  pret() {
    const p = (this.prets ??= new Prets(this.r, this.cam)); let ok = true; const voir = (o: T.Object3D) => { if (!p.pret(o)) ok = false; };
    this.scene.traverse(voir); for (const q of this.passes) { this.toile.material = q.m; voir(this.toile); } if (this.soi.length) voir(this.salle(this.soi[0].g).m); return ok;
  }
  /** Prépare tous les programmes en arrière-plan, quelques-uns à la fois, sans rien dessiner. Le navigateur les garde pour la vraie visite. */
  prepare(fini: () => void) {
    const l: T.Object3D[] = this.passes.map((p) => new T.Mesh(this.toile.geometry, p.m)); this.scene.traverse((o) => { if ((o as T.Mesh).material) l.push(o); }); if (this.soi.length) l.push(this.salle(this.soi[0].g).m);
    (this.prets ??= new Prets(this.r, this.cam)).davance([], l, T.UnsignedByteType, () => this.mort, fini);
  }
  dessine(t = 0) {
    // Taille gardée depuis le dernier redimensionnement : la relire ici obligerait le navigateur à recalculer la page à chaque image.
    if (this.mort || !(this.W ||= this.cv.clientWidth)) return; this.H ||= this.cv.clientHeight;
    const { cam } = this; const h = this.H; const a = cam.aspect; const vf = 2 * Math.atan(Math.tan((this.fov * Math.PI) / 360) / Math.max(0.62, Math.min(1.75, a)) ) * (180 / Math.PI); cam.fov = Math.min(this.focale > 1 ? 100 : 80, vf * (a < 0.75 ? 1.25 : 1) * this.focale); 
    cam.rotation.set(this.pitch, this.yaw, this.penche, 'YXZ'); if (this.bas || this.decale) cam.setViewOffset(this.W, h, this.decale, this.bas, this.W, h); else cam.clearViewOffset(); cam.near = this.pres; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    (this.u.uCam.value as T.Vector3).set(this.x, this.sol + this.haut, this.z); { const l = this.lampe; (this.u.uLamp.value as T.Vector4).set(l.x - this.x, l.y - this.sol - this.haut, l.z - this.z, l.force); (this.u.uLampD.value as T.Vector3).set(l.dx, l.dy, l.dz).normalize(); (this.u.uLampC.value as T.Vector3).set(...l.ton); } this.u.uT.value = t; this.u.uPix.value = 1 / this.grain / this.ratio;
    const g = this.r.getContext() as WebGL2RenderingContext; const pese = this.net && this.chrono && !this.sonde && this.images++ % 4 === 0; if (pese) { this.sonde = g.createQuery(); this.ratioSonde = this.ratio; if (this.sonde) g.beginQuery(this.chrono!.TIME_ELAPSED_EXT, this.sonde); }
    if (this.midi && Math.hypot(this.x - this.ou0[0], this.z - this.ou0[1]) > 2) this.eclaire(this.ou0[2]);
    this.perf?.debut(); this.dessinee = true; this.releve(); this.ombresPropres(); const caches = this.masque(); if (this.prets) this.manque = this.prets.rend(this.scene, cam); else this.r.render(this.scene, cam); for (const o of caches) o.visible = true; if (this.tranche >= 0) this.manque = Math.max(1, this.manque); if (pese && this.sonde) g.endQuery(this.chrono!.TIME_ELAPSED_EXT); this.perf?.fin(performance.now()); aFilmer.image?.(this.cv);
  }
  /** Une image de la vue actuelle, recalculée à la largeur demandée. */
  photo(large: number): HTMLCanvasElement {
    const [r0, b0, d0] = [this.ratio, this.bas, this.decale]; this.decale = 0; const [w, h] = [this.cv.clientWidth || 1, this.cv.clientHeight || 1]; const t = this.u.uT.value as number; this.ratio = Math.max(r0, Math.min(large / w, Math.min(8192, this.r.capabilities.maxTextureSize) / Math.max(w, h))); this.bas = 0; this.taille(); this.dessine(t);
    const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height; c.getContext('2d')!.drawImage(this.cv, 0, 0); this.ratio = r0; this.bas = b0; this.decale = d0; this.taille(); this.dessine(t); return c;
  }
  dispose() { this.mort = true; this.perf?.dispose(); this.sourd(); this.carteReelle?.dispose(); (this.u.uAbriO.value as T.Texture | null)?.dispose(); this.voute?.fin(); for (const p of this.passes) { p.cible.dispose(); p.autre.dispose(); (p.m.uniforms.uListe?.value as T.Texture | undefined)?.dispose(); p.m.dispose(); } this.soi.forEach((o) => { o.rt?.depthTexture?.dispose(); o.rt?.dispose(); }); this.toile.geometry.dispose(); this.scene.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); const k = m.material as T.ShaderMaterial | undefined; (k?.uniforms?.uMap?.value as T.Texture | undefined)?.dispose(); k?.dispose(); }); this.r.dispose(); this.r.forceContextLoss(); }
}
