import * as T from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { firmament, pose } from './firmament';
import { construis, MACHINES } from './poses';
import type { C, Relief } from './terrains';

/** Le sol d'un autre monde, en vraie 3D : un relief calculé sans fin autour de soi, sa lumière, ses pierres et son ciel. Une unité vaut un mètre. */
const H1 = 374761393; const H2 = 668265263; const H3 = 1274126177;
const COMMUN = `
precision highp float; precision highp int;
uniform vec3 uCam,uSun; uniform float uG,uAmp,uPers,uR,uFente,uCrat,uDoux; uniform vec4 uMont; uniform vec2 uCol;
float hh(ivec2 p,int s){ uint h=uint(p.x)*${H1}u+uint(p.y)*${H2}u+uint(s)*2246822519u+uint(uG); h=(h^(h>>13))*${H3}u; h^=h>>16; return float(h&0xffffffu)/16777215.; }
vec3 bruit(vec2 x,int s){ vec2 i=floor(x),f=x-i; ivec2 c=ivec2(i); vec2 u=f*f*f*(f*(f*6.-15.)+10.),du=30.*f*f*(f*(f-2.)+1.); float a=hh(c,s),b=hh(c+ivec2(1,0),s),d=hh(c+ivec2(0,1),s),e=hh(c+ivec2(1,1),s); float k=a-b-d+e; return vec3(a+(b-a)*u.x+(d-a)*u.y+k*u.x*u.y-.5,du*(vec2(b-a,d-a)+k*u.yx)); }
const mat2 M=mat2(.8,.6,-.6,.8);
float cratere(vec2 p,float L,int s,float dens,float e){ if(L*.2<e*.8) return 0.; p=mat2(cos(float(s)),sin(float(s)),-sin(float(s)),cos(float(s)))*p; vec2 i=floor(p/L); ivec2 c=ivec2(i); if(hh(c,s)>dens) return 0.; float r=L*(.06+.14*pow(hh(c,s+1),1.6)); float m=.5-2.3*r/L; vec2 o=(i+.5+vec2(hh(c,s+2)-.5,hh(c,s+3)-.5)*2.*m)*L; float d=length(p-o)/r; if(d>2.3) return 0.; float us=.35+.65*hh(c,s+4); return r*us*smoothstep(.8,2.4,r/e)*(d<1.?-.36*(1.-d*d)+.13*d*d*d*d:.13*pow(d,-3.)*smoothstep(2.3,1.3,d)); }
/** Distance à la fissure la plus proche, en mètres, pour une maille donnée. */
float fente(vec2 p,float L,int s){ float w=float(s)*1.7; p=mat2(cos(w),sin(w),-sin(w),cos(w))*p; p.y*=.24; vec3 n=bruit(p/L,s); vec3 q=bruit(p/L*2.3,s+7); vec2 g=(n.yz+q.yz*.7)*vec2(1.,.24); return abs(n.x+q.x*.3)/max(length(g),.25)*L; }
float relief(vec2 p,float e){ float h=0.; vec2 q=p; float L=1400.,a=uAmp;
 for(int i=0;i<16;i++){ if(L<e) break; h+=bruit(q/L,i).x*a*min(1.,(L-e)/(e*1.5)); q=M*q; L*=.47; a*=uPers; }
 if(uMont.z>0.){ float m=smoothstep(uMont.x,uMont.y,length(p)+bruit(p/1900.,40).x*uMont.x*1.3)*(1.-.86*smoothstep(.78,.985,dot(p,uCol)/max(length(p),1.))); if(m>.001){ q=p/uMont.w; L=uMont.w; float b=1.,s=0.; vec2 d=vec2(0.); for(int i=0;i<9;i++){ if(L<e) break; vec3 n=bruit(q,50+i); d+=n.yz; s+=b*(n.x+.5)/(1.+dot(d,d)*uDoux)*min(1.,(L-e)/(e*1.5)); b*=.5; q=M*q*2.; L*=.5; } h+=m*uMont.z*max(0.,s-.32); } }
 if(uCrat>0.){ float D=uCrat; if(e<6.) h+=cratere(p,17.,60,D*.55,e); if(e<30.) h+=cratere(p,83.,65,D*.7,e); if(e<140.) h+=cratere(p,410.,70,D*.8,e); if(e<700.) h+=cratere(p+90.,2100.,75,D*.8,e); h+=cratere(p+3900.,11000.,80,D*.8,e); }
 if(uFente>0.){ for(int k=0;k<3;k++){ float l=k==0?900.:k==1?230.:52.; if(l*.05<e*.5) break; float w=l*.06,d=fente(p,l,90+k*3); float r=(d-w)/(w*.55),t=d/(w*.45); h+=uFente*l/900.*(k==2?.3:1.)*smoothstep(.8,2.2,w/e)*(exp(-r*r)-.8*exp(-t*t)); } }
 return h; }
vec3 lisse(vec3 c){ return pow(max(c,0.),vec3(2.2)); }
`;
const CIEL = `
uniform vec3 uTop,uLow,uSoleil,uHalo; uniform float uLarge,uAir,uVoile;
vec3 ciel(vec3 d){ float y=max(d.y,0.); vec3 c=mix(uLow,uTop,uAir>.2?pow(y,.62):smoothstep(0.,.22,y)); float a=acos(clamp(dot(d,uSun),-1.,1.)); if(uVoile<.5){ c+=uHalo*(uAir*(exp(-a*5.)*.45+exp(-a*16.)*.5)); } else c*=1.+.35*exp(-a*1.6); return c; }
`;
/** Lumière : le Soleil, l'ombre du relief, le ciel ou le clair de planète. */
const LUMIERE = `
uniform vec3 uJour,uAmb; uniform float uBrume;
vec3 sortie(vec3 c,vec3 d,float dist){ float k=uBrume>0.?1.-exp(-pow(dist*uBrume,1.15)):0.; c=mix(c,ciel(normalize(vec3(d.x,max(d.y,.004),d.z))),k); c=c/(1.+max(max(c.r,c.g),c.b)*.22); return pow(max(c,0.),vec3(1./2.2)); }
`;
/** Hauteur, ombre portée et lumière du ciel en un point du sol. */
const POSE = `vec3 pose(vec2 p,float aR){ float e=max(.12,aR*.075); float h=relief(p,e);
 float o=1.,t=max(.5,aR*.05),pen=uFente>0.?.17:.05; for(int i=0;i<17;i++){ float d=h+.05*aR+e*.4+uSun.y*t-t*t/(2.*uR)*0.-relief(p+uSun.xz*t,max(e,t*.2)); o=min(o,.5+d/(t*pen*2.)); if(o<=0.) break; t*=1.62; }
 float a=0.,r=max(1.5,aR*.09); for(int i=0;i<6;i++){ float w=float(i)*1.0472; vec2 u=vec2(cos(w),sin(w)); a+=clamp((relief(p+u*r,max(e,r*.5))-h)/r,0.,1.)+clamp((relief(p+u*r*5.,max(e,r*2.))-h)/(r*5.),0.,1.); } return vec3(h,clamp(o,0.,1.),clamp(1.-a/6.5,.25,1.)); }
`;
/** Le relief ne change que si l'on marche : la carte graphique le calcule une fois et le garde dans une image, un point par sommet. */
const passeV = 'void main(){ gl_Position=vec4(position.xy,0.,1.); }';
const passeSol = `${COMMUN}${POSE}
uniform vec2 uC,uMaille; uniform float uFar;
void main(){ vec2 k=floor(gl_FragCoord.xy); float r=k.y>.5?.22*pow(uFar/.22,k.y/uMaille.y):0.,a=k.x/uMaille.x*6.283185307; gl_FragColor=vec4(pose(uC+vec2(cos(a),sin(a))*r,r),1.); }`;
const PIERRE = `vec4 pierre(vec4 A,vec2 C,float T){ vec2 c=A.xy*T; c+=T*floor((C-c)/T+.5); float g=relief(c,max(.25,min(A.z,2.))); float o=1.,t=max(A.z*2.5,1.5); for(int i=0;i<8;i++){ float k=g+A.z*.4+uSun.y*t-relief(c+uSun.xz*t,max(1.5,t*.3)); o=min(o,.5+k/(t*.1)); if(o<=0.) break; t*=2.6; } return vec4(c,g,clamp(o,0.,1.)); }
`;
const passePierre = `${COMMUN}${PIERRE}
uniform vec2 uC; uniform float uTuile; uniform highp sampler2D uListe;
void main(){ gl_FragColor=pierre(texelFetch(uListe,ivec2(gl_FragCoord.xy),0),uC,uTuile); }`;
const solV = `${COMMUN}${POSE}
uniform highp sampler2D uCache; uniform vec2 uC; uniform int uTours;
attribute float aR; varying vec2 vP; varying float vO,vA,vH; varying vec3 vD;
void main(){
#ifdef CACHE
 vec2 p=uC+position.xz; vec3 q=texelFetch(uCache,ivec2(gl_VertexID%uTours,gl_VertexID/uTours),0).xyz;
#else
 vec2 p=uCam.xz+position.xz; vec3 q=pose(p,aR);
#endif
 vH=q.x; vO=q.y; vA=q.z; vP=p; vec3 w=vec3(p.x-uCam.x,vH-uCam.y-aR*aR/(2.*uR),p.y-uCam.z); vD=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const solF = `${COMMUN}${CIEL}${LUMIERE}
uniform vec3 uRoche,uSombre,uTache,uVeine,uSol; uniform float uTaches,uLave,uT,uSable,uLac,uGrain,uRond;
/** Un gravier au plus par maille : sa pente et sa hauteur au point donné. */
vec3 gravier(vec2 p,float L,int s,float dens){ float w=float(s)*1.3; mat2 R=mat2(cos(w),sin(w),-sin(w),cos(w)); p=R*p; vec2 i=floor(p/L); ivec2 c=ivec2(i); if(hh(c,s)>dens) return vec3(0.); float r=L*(.09+.17*pow(hh(c,s+1),2.2)); float m=.5-1.32*r/L; vec2 d=(p-(i+.5+vec2(hh(c,s+2)-.5,hh(c,s+3)-.5)*2.*m)*L)/r; float a=atan(d.y,d.x)+hh(c,s+4)*6.283; float q=length(d)/(1.+uRond*(.15*sin(a*2.)+.09*sin(a*3.+1.)+.05*sin(a*5.+2.))); if(q>1.) return vec3(0.); float z=sqrt(1.-q*q); vec2 g=normalize(d+1e-4)*q/(z+.3); if(uRond>.5){ float f=floor(a*.8+hh(c,s+6)*3.)*1.25; g=mix(g,vec2(cos(f),sin(f))*(.25+.9*step(.45,q)),.6); } return vec3(g*R,min(1.,z*1.5)); }
/** Dalles : distance au joint le plus proche (en part de dalle), numéro et bascule de la dalle. */
vec4 dalle(vec2 p,float L,int s){ p=p/L*mat2(.94,.34,-.34,.94); p.y*=1.35; p+=vec2(bruit(p*2.1,s).x,bruit(p*2.1,s+1).x)*.16+vec2(bruit(p*9.,s+7).x,bruit(p*9.,s+8).x)*.05; vec2 i=floor(p); float a=9.,b=9.; ivec2 k=ivec2(0); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ ivec2 c=ivec2(i)+ivec2(x,y); vec2 d=vec2(c)+.12+.76*vec2(hh(c,s+2),hh(c,s+3))-p; float q=dot(d,d); if(q<a){ b=a; a=q; k=c; } else b=min(b,q); } return vec4(sqrt(b)-sqrt(a),hh(k,s+4),hh(k,s+5)-.5,hh(k,s+6)-.5); }
varying vec2 vP; varying float vO,vA,vH; varying vec3 vD;
void main(){ float dist=length(vD); vec3 v=-vD/dist; vec2 fx=dFdx(vP),fy=dFdy(vP); float px=max(length(fx),length(fy)); float pm=min(length(fx),length(fy)); float e=max(.018,sqrt(px*pm)*1.6); float s=max(e*.6,.006);
 float h=relief(vP,e),hx=relief(vP+vec2(s,0.),e),hz=relief(vP+vec2(0.,s),e); vec3 n=normalize(vec3(h-hx,s,h-hz));
 // Cailloutis : trop petit pour être modelé, il accroche la lumière.
 float pr=smoothstep(.09,.012,e); if(pr>0.){ vec3 g=bruit(vP*34.,120)*1.+bruit(M*vP*71.,121)*.7; n=normalize(n-vec3(g.y,0.,g.z)*.055*uGrain*pr); }
 if(uSable>0.){ float z=smoothstep(.06,.28,bruit(vP/23.,113).x+bruit(vP/7.,114).x*.4)*uSable*(1.-smoothstep(.04,.16,1.-n.y)); vec2 w=vP+vec2(bruit(vP/2.3,115).x,bruit(vP/2.9,116).x)*1.3; float ph=dot(w,vec2(.83,.56))*17.; vec2 g=vec2(.83,.56)*cos(ph)+vec2(.2,-.1)*cos(ph*.31+1.); n=normalize(n-vec3(g.x,0.,g.y)*.17*z*smoothstep(.16,.03,e)); }
 vec3 nu=n;
 float pente=1.-n.y; float t=.5+bruit(vP/210.,100).x*.8+bruit(vP/37.,101).x*.55*step(e,30.)+bruit(vP/5.3,102).x*.5*step(e,5.)+bruit(vP/.7,103).x*.45*step(e,.6);
 vec3 c=mix(uSombre,uRoche,clamp(t*.62+.42-smoothstep(.12,.5,pente)*.38,0.,1.)); c*=.9+.34*bruit(vP*19.,104).x*pr+(bruit(M*vP*4.1,105).x*.22*step(e,.2)+bruit(M*M*vP*47.,109).x*.3)*pr;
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
 if(uSol.x>0.){ vec2 vers=normalize(uSun.xz+1e-4)*min(1.7,length(uSun.xz)/max(uSun.y,.05)*.62); float D=uSol.x; vec3 g=vec3(0.); float o=0.,teint=0.;
  for(int i=0;i<4;i++){ float L=i==0?.42:i==1?.21:i==2?.098:.046; float k=smoothstep(L*.11,L*.035,e); if(k<=0.) continue; int s=151+i*7; float d=D*(i==0?.26:i==1?.36:i==2?.5:.6); vec3 a=gravier(vP,L,s,d); if(a.z>0.&&k>.02){ g=mix(g,a,k); teint=hh(ivec2(floor(vP/L*.7)),s+5); o=0.; } else { float z=max(gravier(vP+vers*L*.05,L,s,d).z,gravier(vP+vers*L*.11,L,s,d).z*.8); o=max(o,smoothstep(0.,.35,z)*k); } }
  if(g.z>0.){ n=normalize(nu*.55+vec3(g.x,.75,g.y)+vec3(bruit(vP*55.,176).y,0.,bruit(vP*55.,177).z)*.08); c=mix(c,mix(uSombre,uRoche,.25+.6*teint)*(.9+.3*bruit(vP*60.,176).x),.75); } omb=1.-o*(1.-uVoile*.55)*.86; }
 float rive=uLac>-900.?smoothstep(1.6,.05,vH-uLac):0.; c*=1.-.5*rive;
 float nl=dot(n,uSun); float l=max(nl,0.); if(uAir<.2) l=mix(l,l/(l+max(dot(n,v),.02)+.0001)*1.25*smoothstep(0.,.12,nl),.45); l*=mix(vO,1.,uVoile)*omb;
 vec3 am=uAmb*(uAir>.2?(.55+.45*n.y):1.)*vA*mix(1.,omb,.45); vec3 o=c*(uJour*l+am); o+=c*uJour*max(0.,dot(n,normalize(vec3(-uSun.x,.25,-uSun.z))))*.03*vA;
 o+=uJour*eclat*2.4*vO*omb;
 o+=vec3(3.2,.62,.07)*feu*feu*1.6+vec3(.7,.1,.01)*feu*.6; gl_FragColor=vec4(sortie(o,-v,dist),1.); }`;
const pierreV = `${COMMUN}${PIERRE}
uniform highp sampler2D uCache; attribute vec4 iA; attribute vec3 iB; uniform float uTuile,uOmbreP; varying vec3 vN,vQ,vD; varying float vO,vF; varying vec2 vP;
void main(){
#ifdef CACHE
 vec4 pp=texelFetch(uCache,ivec2(gl_InstanceID%64,gl_InstanceID/64),0);
#else
 vec4 pp=pierre(iA,uCam.xz,uTuile);
#endif
 vec2 c=pp.xy; float d=length(c-uCam.xz); float s=iA.z*smoothstep(uTuile*.49,uTuile*.4,d); float e=max(.25,min(iA.z,2.)); float g=pp.z; vO=pp.w;
 // Dans le dos, ou trop petite pour être vue : on ne calcule rien.
 vec3 av=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]); if(s<.004||dot(vec3(c.x-uCam.x,g-uCam.y,c.y-uCam.z),av)<-iA.z*(uOmbreP>.5?14.:3.)||(uOmbreP>.5&&vO<.02)){ vN=vec3(0.,1.,0.); vQ=vD=vec3(0.); vF=0.; vP=c; gl_Position=vec4(2.,2.,2.,1.); return; }
 vec3 q=position; q.y*=iB.x; q.x*=iB.y; float ca=cos(iA.w),sa=sin(iA.w); q.xz=mat2(ca,sa,-sa,ca)*q.xz; vec3 n=normal; n.y/=iB.x; n.x/=iB.y; n.xz=mat2(ca,sa,-sa,ca)*n.xz; vN=normalize(n);
 vec3 w=vec3(c.x,g-(.05+.3*iB.z)*iA.z*iB.x,c.y)+q*s; vQ=q*s+iA.xyz*37.; vF=dot(vN,uSun);
 if(uOmbreP>.5){ float z=max(0.,w.y-g); vec2 f=w.xz-uSun.xz*z/max(uSun.y,.12); w=vec3(f.x,relief(f,e*.6)+.012+d*.0006,f.y); }
 w-=vec3(uCam.x,uCam.y,uCam.z); w.y-=d*d/(2.*uR); vD=w; vP=w.xz+uCam.xz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const pierreF = `${COMMUN}${CIEL}${LUMIERE}
uniform vec3 uRoche,uSombre; uniform float uOmbreP,uGrain,uEch; varying vec3 vN,vQ,vD; varying float vO,vF; varying vec2 vP;
float n3(vec3 x){ vec3 i=floor(x),f=x-i; f=f*f*(3.-2.*f); ivec3 c=ivec3(i); vec4 a=vec4(hh(c.xy,c.z),hh(c.xy+ivec2(1,0),c.z),hh(c.xy+ivec2(0,1),c.z),hh(c.xy+ivec2(1,1),c.z)),b=vec4(hh(c.xy,c.z+1),hh(c.xy+ivec2(1,0),c.z+1),hh(c.xy+ivec2(0,1),c.z+1),hh(c.xy+ivec2(1,1),c.z+1)); a=mix(a,b,f.z); vec2 d=mix(a.xz,a.yw,f.x); return mix(d.x,d.y,f.y)-.5; }
float h3(vec3 p){ return n3(p)+n3(p.yzx*2.3+5.)*.55+n3(p.zxy*5.1+9.)*.3; }
void main(){ if(uOmbreP>.5){ if(vF<0.) discard; gl_FragColor=vec4(0.,0.,0.,.82*vO); return; }
 float dist=length(vD); vec3 v=-vD/dist; vec3 n=normalize(vN); float f=dist*.0016; float k=smoothstep(.05,.008,f); vec3 q=vQ*3.2/uEch; float a=h3(q); n=normalize(n-(vec3(h3(q+vec3(.15,0.,0.)),h3(q+vec3(0.,.15,0.)),h3(q+vec3(0.,0.,.15)))-a)*1.5*uGrain*k);
 vec3 c=mix(uSombre,uRoche,clamp(.42+a*.5+n.y*.24,0.,1.))*(.86+.1*a); float nl=dot(n,uSun); float l=max(nl,0.)*vO; l=mix(l,smoothstep(-.4,1.,nl),uVoile); float sol=smoothstep(-.7,.6,n.y);
 vec3 o=c*(uJour*l+uAmb*(.3+.7*sol)); gl_FragColor=vec4(sortie(o,-v,dist),1.); }`;
/** Machines posées : le même Soleil, le même ciel, et une ombre projetée sur le relief. */
const engV = `${COMMUN}
attribute vec4 aC; attribute float aM; uniform mat4 uPose; uniform float uOmbreP; varying vec3 vN,vD,vL,vC; varying float vM,vS,vH,vO;
void main(){ vec3 w=(uPose*vec4(position,1.)).xyz; vN=normalize(mat3(uPose)*normal); vL=position; vC=lisse(aC.rgb); vS=aC.a; vM=aM; float g=relief(w.xz,.5); vH=w.y-g;
 float o=1.,t=12.; for(int i=0;i<7;i++){ float k=w.y+uSun.y*t-relief(w.xz+uSun.xz*t,t*.3); o=min(o,.5+k/(t*.1)); if(o<=0.) break; t*=2.6; } vO=clamp(o,0.,1.);
 if(uOmbreP>.5){ float z=max(0.,w.y-g); vec2 f=w.xz-uSun.xz*z/max(uSun.y,.12); w=vec3(f.x,relief(f,.3)+.02,f.y); } vD=w-uCam; gl_Position=projectionMatrix*viewMatrix*vec4(vD,1.); }`;
const engF = `${COMMUN}${CIEL}${LUMIERE}
uniform float uOmbreP; varying vec3 vN,vD,vL,vC; varying float vM,vS,vH,vO;
void main(){ if(uOmbreP>.5){ gl_FragColor=vec4(0.,0.,0.,.82*vO); return; }
 float dist=length(vD); vec3 v=-vD/dist; vec3 n=normalize(vN); if(dot(n,v)<0.) n=-n; vec3 c=vC; float br=.25+.5*vS,du=26.;
 if(vM>.5&&vM<1.5){ vec3 q=vL*7.; vec3 k=vec3(bruit(q.xy+q.z,170).x,bruit(q.yz+q.x*1.3,171).x,bruit(q.zx+q.y*.7,172).x)+vec3(bruit(q.xy*2.7,173).x,bruit(q.yz*2.7,174).x,bruit(q.zx*2.7,175).x)*.6; n=normalize(n+k*.75); br=1.5; du=38.; }
 else if(vM>2.5&&vM<3.5){ br=.9; du=44.; } else if(vM>4.5){ br=1.8; du=90.; }
 c*=.88+.24*(bruit(vL.xy*3.1+vL.z,180).x+.5)*(bruit(vL.zy*9.+vL.x*3.,181).x+.8); c=mix(c,uRocheE,(1.-smoothstep(.0,1.3,vH))*.38+.10*smoothstep(.4,1.,n.y));
 float nl=dot(n,uSun); float l=max(nl,0.)*vO; l=mix(l,smoothstep(-.5,1.,nl)*.9,uVoile); vec3 h=normalize(v+uSun); float sp=pow(max(dot(n,h),0.),du)*br*vO*step(0.,nl)*(1.-uVoile*.8);
 vec3 r=reflect(-v,n); vec3 env=r.y>0.?ciel(r):uRocheE*(uJour*max(uSun.y,.15)*.5+uAmb); float ao=mix(.35,1.,smoothstep(0.,1.1,vH));
 vec3 o=c*(uJour*l+uAmb*(.45+.55*n.y)*1.2+uRocheE*uJour*uSun.y*.32*(.5-.5*n.y))*mix(ao,1.,.4)+(vM>.5?c:vec3(.2))*(env*(.16+.4*step(.5,vM))*ao+uJour*sp);
 gl_FragColor=vec4(sortie(o,-v,dist),1.); }`.replace('uniform float uOmbreP;','uniform float uOmbreP; uniform vec3 uRocheE;');
/** Empreintes : semelles et roues, marquées dans la poussière. */
const pasV = `${COMMUN}
attribute vec4 iA; attribute float iT; varying vec2 vU; varying float vT; varying vec3 vD; void main(){ vec2 k=iT<.5?vec2(.075,.17):vec2(iT*.5,.32); vU=position.xy*2.; vT=iT; vec2 q=position.xy*2.*k; float c=cos(iA.z),s=sin(iA.z); vec2 p=iA.xy+mat2(c,s,-s,c)*q; vD=vec3(p.x,relief(p,.15)+.012,p.y)-uCam; vD.y+=length(vD.xz)*.0022; gl_Position=iA.w<.5?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vD,1.); }`;
const pasF = `varying vec2 vU; varying float vT; varying vec3 vD; void main(){ float a; if(vT<.5){ vec2 p=vU; float w=mix(.62,.92,smoothstep(-.5,.45,p.y))-.14*smoothstep(.05,-.25,abs(p.y+.12)-.1); float d=max(abs(p.x)/w,abs(p.y)); float r=length(vec2(p.x/w,(abs(p.y)-.55)/.45)); float f=abs(p.y)>.55?r:abs(p.x)/w; a=smoothstep(1.,.86,f)*(.42+.4*smoothstep(-.2,.5,sin(p.y*26.))); } else { a=smoothstep(1.,.93,abs(vU.x))*(.30+.38*smoothstep(-.1,.6,sin(vU.y*18.85))); } a*=1.-smoothstep(25.,70.,length(vD)); gl_FragColor=vec4(0.,0.,0.,a*.62); }`;
const cielV = 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }';
const cielF = `${COMMUN}${CIEL}
uniform vec3 uDisque; uniform float uEtoiles,uPix; varying vec3 vD;
uniform sampler2D uCarteCiel; uniform float uCielPret; uniform mat3 uCielMat;
void main(){ vec3 d=normalize(vD); vec3 c=ciel(d); if(uEtoiles>0.&&uCielPret>.5){ vec3 g=uCielMat*d; vec2 q=vec2(.5-atan(g.y,g.x)/6.2831853,.5+asin(clamp(g.z,-1.,1.))/3.14159265); vec3 f=textureLod(uCarteCiel,q,3.).rgb; float gris=dot(f,vec3(.333)); f=mix(vec3(gris)*vec3(.94,.98,1.08),f,smoothstep(.06,.2,gris)); vec3 v=pow(mix(f,textureLod(uCarteCiel,q,0.).rgb,clamp((dot(f,vec3(.333))-.1)*5.,0.,1.)),vec3(2.2)); c+=max(v-.0026,0.)*(.35+.5*uEtoiles); }
 if(uLarge>0.){ float a=acos(clamp(dot(d,uSun),-1.,1.)); float x=a/uLarge; float m=sqrt(max(0.,1.-min(x*x,1.))); float bord=smoothstep(uLarge+uPix*1.2,uLarge-uPix*.4,a); c=mix(c,uDisque*(.45+.55*m)*3.4,bord); float g=max(a-uLarge,0.); c+=uSoleil*(exp(-g*42.)*.75+exp(-g*11.)*.12+.0011*exp(-g*2.2)/(g+.02))*(1.-bord)*(1.-uAir*.35)*clamp(pow(uLarge/.0046,.35),.16,1.6); }
 c=c/(1.+max(max(c.r,c.g),c.b)*.22); gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.); }`;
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

/** Le même relief, calculé côté processeur pour savoir où poser les pieds. */
export function altitude(m: Relief, x: number, z: number, e = 0.5): number {
  const hh = (a: number, b: number, s: number) => { let h = (Math.imul(a, H1) + Math.imul(b, H2) + Math.imul(s, 2246822519 | 0) + m.graine) | 0; h = Math.imul(h ^ (h >>> 13), H3); h ^= h >>> 16; return (h & 0xffffff) / 16777215; };
  const bruit = (a: number, b: number, s: number): [number, number, number] => { const i = Math.floor(a); const j = Math.floor(b); const f = a - i; const g = b - j; const u = f * f * f * (f * (f * 6 - 15) + 10); const v = g * g * g * (g * (g * 6 - 15) + 10); const du = 30 * f * f * (f * (f - 2) + 1); const dv = 30 * g * g * (g * (g - 2) + 1); const A = hh(i, j, s); const B = hh(i + 1, j, s); const D = hh(i, j + 1, s); const E = hh(i + 1, j + 1, s); const k = A - B - D + E; return [A + (B - A) * u + (D - A) * v + k * u * v - 0.5, du * (B - A + k * v), dv * (D - A + k * u)]; };
  const pas = (a: number, b: number, t: number) => { const q = Math.max(0, Math.min(1, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
  const cratere = (px: number, pz: number, L: number, s: number, dens: number) => { const [c, q] = [Math.cos(s), Math.sin(s)]; const X = c * px - q * pz; const Z = q * px + c * pz; const i = Math.floor(X / L); const j = Math.floor(Z / L); if (hh(i, j, s) > dens) return 0; const r = L * (0.06 + 0.14 * hh(i, j, s + 1) ** 1.6); const mm = 0.5 - (2.3 * r) / L; const d = Math.hypot(X - (i + 0.5 + (hh(i, j, s + 2) - 0.5) * 2 * mm) * L, Z - (j + 0.5 + (hh(i, j, s + 3) - 0.5) * 2 * mm) * L) / r; if (d > 2.3) return 0; return r * (0.35 + 0.65 * hh(i, j, s + 4)) * pas(0.8, 2.4, r / e) * (d < 1 ? -0.36 * (1 - d * d) + 0.13 * d ** 4 : 0.13 * d ** -3 * pas(2.3, 1.3, d)); };
  let h = 0; let [qx, qz, L, a] = [x, z, 1400, m.amp];
  for (let i = 0; i < 16; i++) { if (L < e) break; h += bruit(qx / L, qz / L, i)[0] * a * Math.min(1, (L - e) / (e * 1.5)); [qx, qz] = [0.8 * qx - 0.6 * qz, 0.6 * qx + 0.8 * qz]; L *= 0.47; a *= m.pers; }
  const [m0, m1, haut, onde] = m.mont;
  if (haut) { const k = pas(m0, m1, Math.hypot(x, z) + bruit(x / 1900, z / 1900, 40)[0] * m0 * 1.3) * (1 - 0.86 * pas(0.78, 0.985, (x * m.col[0] + z * m.col[1]) / Math.max(1, Math.hypot(x, z)))); if (k > 0.001) { let [ux, uz, l, b, s, dx, dz] = [x / onde, z / onde, onde, 1, 0, 0, 0]; for (let i = 0; i < 9; i++) { if (l < e) break; const n = bruit(ux, uz, 50 + i); dx += n[1]; dz += n[2]; s += (b * (n[0] + 0.5) * Math.min(1, (l - e) / (e * 1.5))) / (1 + (dx * dx + dz * dz) * m.doux); b *= 0.5; [ux, uz] = [(0.8 * ux - 0.6 * uz) * 2, (0.6 * ux + 0.8 * uz) * 2]; l *= 0.5; } h += k * haut * Math.max(0, s - 0.32); } }
  if (m.crat) { const D = m.crat; h += cratere(x, z, 17, 60, D * 0.55) + cratere(x, z, 83, 65, D * 0.7) + cratere(x, z, 410, 70, D * 0.8) + cratere(x + 90, z + 90, 2100, 75, D * 0.8) + cratere(x + 3900, z + 3900, 11_000, 80, D * 0.8); }
  if (m.fente) for (let k = 0; k < 3; k++) { const l = [900, 230, 52][k]; if (l * 0.05 < e * 0.5) break; const w = l * 0.06; const s = 90 + k * 3; const [cw, sw] = [Math.cos(s * 1.7), Math.sin(s * 1.7)]; const X = (cw * x - sw * z) / l; const Z = ((sw * x + cw * z) * 0.24) / l; const n = bruit(X, Z, s); const q = bruit(X * 2.3, Z * 2.3, s + 7); const d = (Math.abs(n[0] + q[0] * 0.3) / Math.max(Math.hypot(n[1] + q[1] * 0.7, (n[2] + q[2] * 0.7) * 0.24), 0.25)) * l; h += ((m.fente * l) / 900) * (k === 2 ? 0.3 : 1) * pas(0.8, 2.2, w / e) * (Math.exp(-(((d - w) / (w * 0.55)) ** 2)) - 0.8 * Math.exp(-((d / (w * 0.45)) ** 2))); }
  return h;
}
/** Astre du ciel : direction, rayon apparent (radians), d'où vient sa lumière, et de quoi il a l'air. */
export interface Astre3 { id: string; nom: string; dir: T.Vector3; r: number; vers: T.Vector3; a: C; b: C; carte?: string; /** Correction de la carte : saturation, puis teinte. */ ton?: [number, number, number, number]; bord?: C; /** Anneaux : 0 vus par la tranche, sinon l'angle d'ouverture (radians). */ anneau?: number; pole?: T.Vector3 }
const lin = (c: C) => new T.Vector3(...(c.map((x) => (x / 255) ** 2.2) as C));
const alea = (g: number) => { let s = g * 9973 + 17; return () => { s = (Math.imul(s, 48271) >>> 0) % 2147483647; return s / 2147483647; }; };

export class Terrain {
  private r: T.WebGLRenderer; private scene = new T.Scene(); private cam = new T.PerspectiveCamera(50, 1, 0.06, 2e5); private u: Record<string, T.IUniform>; private corps = new Map<string, T.Mesh<T.BufferGeometry, T.ShaderMaterial>>(); private bagues = new Map<string, T.Mesh[]>();
  /** Où l'on se tient, à quelle hauteur au-dessus du sol, et vers où l'on regarde. */
  private voute?: ReturnType<typeof firmament>;
  x = 0; z = 0; haut = 1.7; yaw = 0; pitch = 0.02; fov = 66; sol = 0; mort = false; ratio: number; bas = 0;
  constructor(readonly cv: HTMLCanvasElement, readonly m: Relief, soleil: { dir: T.Vector3; large: number; teinte: C }, mince: boolean, libre = true, etoile = true) {
    this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, stencil: true, powerPreference: 'high-performance' }); this.r.outputColorSpace = T.LinearSRGBColorSpace;
    this.ratio = Math.min(window.devicePixelRatio || 1, mince ? 1.25 : 1.5);
    const blanc = lin(soleil.teinte); const air = m.brume > 0 ? m.air : 0; const jour = blanc.clone().lerp(new T.Vector3(1, 1, 1), 0.38).multiplyScalar(m.voile ? 0.55 : 1.75);
    const ambiant = m.voile ? lin(m.low).lerp(new T.Vector3(0.62, 0.56, 0.5), 0.55).multiplyScalar(0.95) : air > 0.2 ? lin(m.low).lerp(lin(m.top), 0.4).multiplyScalar(1.1) : blanc.clone().multiplyScalar(0.075);
    this.u = { uCam: { value: new T.Vector3() }, uSun: { value: soleil.dir }, uG: { value: m.graine }, uAmp: { value: m.amp }, uPers: { value: m.pers }, uR: { value: m.R * 1000 }, uFente: { value: m.fente }, uCrat: { value: m.crat }, uDoux: { value: m.doux }, uMont: { value: new T.Vector4(...m.mont) }, uCol: { value: new T.Vector2(...m.col) }, uTop: { value: lin(m.top) }, uLow: { value: lin(m.low) }, uSoleil: { value: blanc }, uHalo: { value: lin(m.halo ?? soleil.teinte) }, uLarge: { value: m.voile ? 0 : soleil.large }, uAir: { value: air }, uVoile: { value: m.voile ? 1 : 0 }, uJour: { value: jour }, uAmb: { value: ambiant }, uBrume: { value: m.brume }, uRoche: { value: lin(m.rock) }, uSombre: { value: lin(m.dark) }, uTache: { value: lin(m.tache ?? m.rock) }, uTaches: { value: m.tache ? 1 : 0 }, uVeine: { value: lin(m.veine ?? m.dark) }, uLave: { value: m.lave ? 1 : 0 }, uT: { value: 0 }, uSable: { value: m.sable ?? 0 }, uSol: { value: new T.Vector3(Math.min(1, 0.25 + m.pierres[0] * 0.45) * (m.glace ? 0.45 : 1), m.dalles ?? 0, m.glace ?? 0) }, uRond: { value: m.rond ? 0.25 : 1 }, uLac: { value: m.lac ?? -1000 }, uGrain: { value: m.grain ?? 1 }, uDisque: { value: blanc }, uEtoiles: { value: air > 0.2 ? 0 : soleil.large < 0.004 ? 1 : 0.34 }, uPix: { value: 0.001 }, uEau: { value: lin(m.eau ?? [10, 12, 16]) } };
    const mat = (v: string, f: string, plus: T.ShaderMaterialParameters = {}, uu: Record<string, T.IUniform> = {}) => new T.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...this.u, ...uu }, ...plus });
    const voute = etoile && this.u.uEtoiles.value > 0 ? (this.voute = firmament(pose(m.col, m.graine), { uSun: this.u.uSun, uEtoiles: this.u.uEtoiles }, this.ratio, () => { if (!this.mort) this.dessine(this.u.uT.value); })) : null; if (voute) this.scene.add(voute.o);
    const ciel = new T.Mesh(new T.SphereGeometry(1, 48, 32), mat(cielV, cielF, { side: T.BackSide, depthTest: false, depthWrite: false }, voute ? { uCarteCiel: voute.uCarteCiel, uCielPret: voute.uCielPret, uCielMat: voute.uCielMat } : { uCarteCiel: { value: null }, uCielPret: { value: 0 }, uCielMat: { value: new T.Matrix3() } })); ciel.renderOrder = -10; ciel.frustumCulled = false; this.scene.add(ciel);
    if (m.panache) { const p = new T.Mesh(new T.PlaneGeometry(1, 1, 40, 24), mat(panV, panF, { transparent: true, depthWrite: false, side: T.DoubleSide }, { uPan: { value: new T.Vector4(...m.panache) } })); p.frustumCulled = false; p.renderOrder = -8; this.scene.add(p); }
    this.garde = this.r.extensions.has('EXT_color_buffer_float'); this.u.uC = { value: this.centre };
    const [tours, rangs] = [mince ? 300 : 720, mince ? 170 : 330]; const g = this.anneaux(tours, rangs); const cache = this.garde ? this.passe(tours + 1, rangs + 1, passeSol, { uMaille: { value: new T.Vector2(tours, rangs) }, uFar: { value: this.loin } }) : null;
    const sol = new T.Mesh(g, mat(solV, solF, { side: T.DoubleSide, defines: cache ? { CACHE: 1 } : {} }, { uCache: { value: cache }, uTours: { value: tours + 1 } })); sol.frustumCulled = false; this.scene.add(sol);
    if (m.lac !== undefined) { const l = new T.Mesh(this.anneaux(96, 60), mat(lacV, lacF, { side: T.DoubleSide })); l.frustumCulled = false; l.renderOrder = 1; this.scene.add(l); }
    const [dens, gros] = m.pierres; const n = (k: number) => Math.round(k * dens * (mince ? 0.5 : 1));
    if (dens) { this.semer(n(3600), 38, 0.012, 0.2 * gros, 2, mat, 1); this.semer(n(900), 150, 0.09, 0.95 * gros, 3, mat, 2); this.semer(n(420), 1100, 0.6, 4.5 * gros, 3, mat, 3); }
    this.place(soleil.dir); if (libre) { this.poser(mat); this.empreintes(mat); }
  }
  /** Images calculées par la carte graphique et gardées tant que l'on ne bouge pas. */
  private garde = false; private centre = new T.Vector2(1e9, 0); private passes: { cible: T.WebGLRenderTarget; m: T.ShaderMaterial }[] = []; private toile = new T.Mesh<T.BufferGeometry, T.Material>(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); private loin = 0; private hier = [0, 0]; private soleilVu = new T.Vector3();
  private passe(w: number, h: number, f: string, u: Record<string, T.IUniform>) {
    const cible = new T.WebGLRenderTarget(w, h, { type: T.FloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false });
    this.passes.push({ cible, m: new T.ShaderMaterial({ vertexShader: passeV, fragmentShader: f, uniforms: { ...this.u, ...u }, depthTest: false, depthWrite: false }) }); return cible.texture;
  }
  /** Recalcule le relief quand on s'est éloigné d'un pas, ou que le Soleil a tourné. */
  private releve() {
    const s = this.u.uSun.value as T.Vector3; const pas = Math.hypot(this.x - this.hier[0], this.z - this.hier[1]); this.hier = [this.x, this.z]; if (!this.garde || (Math.hypot(this.centre.x - this.x, this.centre.y - this.z) < Math.min(3, 0.3 + pas * 2.4) && s.distanceToSquared(this.soleilVu) < 1e-7)) return;
    this.centre.set(this.x, this.z); this.soleilVu.copy(s); this.toile.frustumCulled = false; for (const p of this.passes) { this.toile.material = p.m; this.r.setRenderTarget(p.cible); this.r.render(this.toile, this.cam); } this.r.setRenderTarget(null);
  }
  /** Cherche où se poser : terrain à peu près plat, au soleil, avec la vue dégagée. */
  private place(s: T.Vector3) {
    const { m } = this; let best = -1e9; const f = (x: number, z: number, e = 2) => altitude(m, x, z, e);
    for (let i = 0; i < 70; i++) {
      const r = Math.sqrt(i / 70) * (m.lac === undefined ? 620 : 1100); const x = Math.cos(i * 2.4) * r; const z = Math.sin(i * 2.4) * r; const h = f(x, z); if (m.lac !== undefined && h < m.lac + 1.2) continue;
      const pente = Math.hypot(f(x + 4, z) - f(x - 4, z), f(x, z + 4) - f(x, z - 4)) / 8; let vue = 0; const creux = m.fente ? Math.max(0, (f(x + 45, z) + f(x - 45, z) + f(x, z + 45) + f(x, z - 45)) / 4 - h) : 0; for (const d of [10, 40, 130, 420]) for (const a of [-0.5, 0, 0.5]) vue += Math.max(-0.22, Math.min(0.12, (h + 2 - f(x + Math.sin(a) * d, z - Math.cos(a) * d, d / 12)) / d));
      let ombre = 0; for (const d of [15, 60, 240, 960, 2400, 5000, 9000]) if (f(x + s.x * d, z + s.z * d, d / 12) > h + 1 + (s.y - 0.05) * d) ombre += 0.5;
      let rive = 0; if (m.lac !== undefined) { for (const d of [35, 70, 140, 260]) for (const a of [-0.35, 0, 0.35]) if (f(x + (m.col[0] * Math.cos(a) - m.col[1] * Math.sin(a)) * d, z + (m.col[0] * Math.sin(a) + m.col[1] * Math.cos(a)) * d) < m.lac) rive += 0.35; }
      const note = rive + vue * 6 - pente * 14 - creux * 0.6 - ombre * 40; if (note > best) { best = note; this.x = x; this.z = z; }
    }
    this.sol = altitude(m, this.x, this.z);
  }
  private machines: { x: number; z: number; r: number }[] = []; private pas?: T.Mesh; private nPas = 0; private gauche = 1; private dernier = [0, 0];
  /** Pose les machines humaines devant le visiteur, à plat sur le terrain. */
  private poser(mat: (v: string, f: string, p?: T.ShaderMaterialParameters, u?: Record<string, T.IUniform>) => T.ShaderMaterial) {
    const { m } = this;
    for (const e of MACHINES[m.id] ?? []) {
      const [d, ec, tour, r] = e.ou; let best = 1e9; let [X, Z] = [0, 0];
      for (let i = 0; i < 24; i++) { const a = ec + ((i % 6) - 2.5) * 0.05; const q = d * (1 + Math.floor(i / 6) * 0.07); const [x, z] = [this.x - Math.sin(a) * q, this.z - Math.cos(a) * q]; const h = altitude(m, x, z); let s = 0; for (let k = 0; k < 8; k++) s = Math.max(s, Math.abs(altitude(m, x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r) - h)); if (m.lac !== undefined && h < m.lac + 0.5) s += 9; if (s < best) { best = s; [X, Z] = [x, z]; } }
      const f = (x: number, z: number) => altitude(m, X + x, Z + z, 0.8); const n = new T.Vector3(f(-r, 0) - f(r, 0), 2 * r, f(0, -r) - f(0, r)).normalize();
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), n).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), tour)); const y = (f(-r, 0) + f(r, 0) + f(0, -r) + f(0, r) + f(0, 0)) / 5; const pose = { value: new T.Matrix4().compose(new T.Vector3(X, y - 0.01, Z), q, new T.Vector3(1, 1, 1)) };
      const g = construis(e); const u = { uPose: pose, uRocheE: this.u.uRoche }; const corps = new T.Mesh(g, mat(engV, engF, { side: T.DoubleSide }, { ...u, uOmbreP: { value: 0 } })); corps.frustumCulled = false; corps.renderOrder = 5; this.scene.add(corps);
      if (!m.voile) { const o = new T.Mesh(g, mat(engV, engF, { transparent: true, depthWrite: false, side: T.DoubleSide, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 0, stencilZPass: T.IncrementStencilOp }, { ...u, uOmbreP: { value: 1 } })); o.frustumCulled = false; o.renderOrder = 2; this.scene.add(o); }
      this.machines.push({ x: X, z: Z, r: r + 0.5 });
      if (e.piste) this.pistes.push([X, Z, tour, ...e.piste]);
    }
  }
  private pistes: number[][] = [];
  private empreintes(mat: (v: string, f: string, p?: T.ShaderMaterialParameters) => T.ShaderMaterial) {
    const N = 700; const g = new T.InstancedBufferGeometry(); const p = new T.PlaneGeometry(1, 1, 3, 5); g.setAttribute('position', p.attributes.position); g.setIndex(p.index); g.instanceCount = N; const a = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4); const t = new T.InstancedBufferAttribute(new Float32Array(N), 1); g.setAttribute('iA', a); g.setAttribute('iT', t);
    // Les roues d'un engin ont marqué le sol derrière lui.
    let n = 300; for (const [X, Z, tour, ecart, large] of this.pistes) { let [x, z, w] = [X, Z, tour]; for (let i = 0; i < 95 && n < N - 2; i++) { w += Math.sin(i * 0.05 + tour) * 0.012; x -= Math.sin(w) * 0.62; z -= Math.cos(w) * 0.62; if (i < 1) continue; for (const s of [-1, 1]) { a.setXYZW(n, x + (Math.cos(w) * s * ecart) / 2, z - (Math.sin(w) * s * ecart) / 2, -w, 1); t.setX(n++, large); } } }
    const o = new T.Mesh(g, mat(pasV, pasF, { transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })); o.frustumCulled = false; o.renderOrder = 1; this.scene.add(o); this.pas = o; this.dernier = [this.x, this.z];
  }
  /** Avance en contournant les machines, et laisse une empreinte à chaque pas. */
  marche(x: number, z: number, enLair: boolean) {
    for (const k of this.machines) { const d = Math.hypot(x - k.x, z - k.z); if (d < k.r) { x = k.x + ((x - k.x) / (d || 1)) * k.r; z = k.z + ((z - k.z) / (d || 1)) * k.r; } }
    this.x = x; this.z = z; const [dx, dz] = [x - this.dernier[0], z - this.dernier[1]]; const d = Math.hypot(dx, dz); if (enLair || d > 3) { this.dernier = [x, z]; return; } if (d < 0.72 || !this.pas || (this.m.lac !== undefined && this.sol < this.m.lac)) return;
    const a = this.pas.geometry.attributes.iA as T.InstancedBufferAttribute; const i = this.nPas++ % 300; this.gauche *= -1; a.setXYZW(i, x + (dz / d) * 0.13 * this.gauche, z - (dx / d) * 0.13 * this.gauche, -Math.atan2(dx, dz), 1); a.needsUpdate = true; this.dernier = [x, z];
  }
  /** Couronnes de plus en plus larges : fin sous les pieds, large à l'horizon. */
  private anneaux(tours: number, rangs: number) {
    const far = Math.min(70_000, Math.sqrt(2 * this.m.R * 1000 * (this.m.mont[2] * 1.2 + 60)) * 1.15); if (!this.loin) this.loin = far; const p = new Float32Array((tours + 1) * (rangs + 1) * 3); const d = new Float32Array((tours + 1) * (rangs + 1)); const ix: number[] = [];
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
    const large = Math.ceil(n / 64); const plein = new Float32Array(64 * large * 4); plein.set(a); const liste = new T.DataTexture(plein, 64, large, T.RGBAFormat, T.FloatType); liste.needsUpdate = true;
    const cache = this.garde ? this.passe(64, large, passePierre, { uTuile: { value: tuile }, uListe: { value: liste } }) : null; const defines = cache ? { CACHE: 1 } : {};
    const t = { uTuile: { value: tuile }, uEch: { value: maxi * 0.45 }, uCache: { value: cache } };
    const o = new T.Mesh(g, mat(pierreV, pierreF, { defines, transparent: true, depthWrite: false, side: T.DoubleSide, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 0, stencilZPass: T.IncrementStencilOp }, { ...t, uOmbreP: { value: 1 } })); o.frustumCulled = false; o.renderOrder = 2; if (!this.m.voile) this.scene.add(o);
    const s = new T.Mesh(g, mat(pierreV, pierreF, { defines }, { ...t, uOmbreP: { value: 0 } })); s.frustumCulled = false; s.renderOrder = 3; this.scene.add(s);
  }
  /** Place les astres du ciel. */
  astres(list: Astre3[], jour: C) {
    const vus = new Set(list.map((a) => a.id));
    for (const [k, o] of this.corps) o.visible = vus.has(k);
    list.forEach((a, i) => {
      let o = this.corps.get(a.id);
      if (!o) {
        o = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.ShaderMaterial({ vertexShader: astreV, fragmentShader: astreF, transparent: true, depthWrite: false, uniforms: { ...this.u, uMap: { value: null }, uTon: { value: new T.Vector4(...(a.ton ?? [1, 1, 1, 1])) }, uCarte: { value: 0 }, uPetit: { value: 0 }, uVers: { value: new T.Vector3() }, uA: { value: lin(a.a) }, uB: { value: lin(a.b) }, uBord: { value: lin(a.bord ?? [0, 0, 0]) }, uJourA: { value: lin(jour) } } })); o.frustumCulled = false; this.scene.add(o); this.corps.set(a.id, o);
        if (a.carte) new T.TextureLoader().setCrossOrigin('anonymous').load(a.carte, (t) => { if (this.mort) return t.dispose(); t.colorSpace = T.NoColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; o!.material.uniforms.uMap.value = t; o!.material.uniforms.uCarte.value = 1; this.dessine(); });
        if (a.anneau !== undefined) { const deux = [-1, 1].map((cote) => { const b = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uCote: { value: cote }, uPlat: { value: a.anneau ? 0 : 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy; vec4 w=modelMatrix*vec4(position,1.); vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(w.xyz,1.); gl_Position=p.xyww; }', fragmentShader: 'uniform float uCote,uPlat; varying vec2 vU; void main(){ if(uPlat<.5&&vU.y*uCote<0.) discard; float x=(uPlat>.5?abs(vU.x):length(vU))*2.27; float a=smoothstep(2.27,2.24,x)*smoothstep(1.24,1.3,x)*(1.-.62*smoothstep(1.53,1.5,x))*(1.-.92*smoothstep(1.945,1.955,x)*smoothstep(2.03,2.02,x)); a*=.86+.14*sin(x*140.)*sin(x*57.); if(uPlat>.5) a=smoothstep(2.27,2.2,x)*(1.-.7*smoothstep(1.94,1.97,x)*smoothstep(2.04,2.01,x))*smoothstep(1.,.2,abs(vU.y)); gl_FragColor=vec4(vec3(.95,.88,.74),a*.92); }' })); b.frustumCulled = false; this.scene.add(b); return b; }); this.bagues.set(a.id, deux); }
      }
      const petit = Math.max(0, 1 - a.r / 0.006); o.material.uniforms.uPetit.value = petit * 2.5; const R = 100 * Math.sin(a.r); o.position.copy(a.dir).multiplyScalar(100); o.scale.setScalar(R); o.renderOrder = -9 + i / 100; const pole = a.pole ?? new T.Vector3(0.18, 0.96, 0.1); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), pole.clone().normalize()); (o.material.uniforms.uVers.value as T.Vector3).copy(a.vers);
      const b = this.bagues.get(a.id); if (b) { const w = a.dir.clone().multiplyScalar(-1); const y = pole.clone().normalize(); const x = y.clone().cross(w).normalize(); o.scale.set(R, R * 0.902, R); b.forEach((q, k) => { q.renderOrder = o!.renderOrder + (k ? 0.005 : -0.005); q.matrixAutoUpdate = false; q.matrix.makeBasis(x.clone().multiplyScalar(R * 2.27), (a.anneau ? y.clone().multiplyScalar(-Math.sin(a.anneau!)).addScaledVector(w, Math.cos(a.anneau!)) : y.clone()).multiplyScalar(a.anneau ? R * 2.27 : R * 0.011), w).setPosition(o!.position); q.matrixWorldNeedsUpdate = true; if (!a.anneau && !k) q.visible = false; }); }
    });
  }
  taille() { const [w, h] = [this.cv.clientWidth, this.cv.clientHeight]; if (!w || !h) return; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.cam.aspect = w / h; }
  /** Position à l'écran d'une direction, ou null si elle est dans le dos. */
  ecran(d: T.Vector3): [number, number] | null { const p = d.clone().multiplyScalar(50).project(this.cam); const f = new T.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion); return f.dot(d) <= 0.05 ? null : [(p.x * 0.5 + 0.5) * this.cv.clientWidth, (0.5 - p.y * 0.5) * this.cv.clientHeight]; }
  /** Pixels par radian au centre de l'image. */
  get grain() { return this.cv.clientHeight / 2 / Math.tan((this.cam.fov * Math.PI) / 360); }
  dessine(t = 0) {
    if (this.mort || !this.cv.clientWidth) return;
    const { cam } = this; const h = this.cv.clientHeight; const a = cam.aspect; const vf = 2 * Math.atan(Math.tan((this.fov * Math.PI) / 360) / Math.max(0.62, Math.min(1.75, a)) ) * (180 / Math.PI); cam.fov = Math.min(80, vf * (a < 0.75 ? 1.25 : 1)); 
    cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); if (this.bas) cam.setViewOffset(this.cv.clientWidth, h, 0, this.bas, this.cv.clientWidth, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    (this.u.uCam.value as T.Vector3).set(this.x, this.sol + this.haut, this.z); this.u.uT.value = t; this.u.uPix.value = 1 / this.grain / this.ratio;
    this.releve(); this.r.render(this.scene, cam);
  }
  dispose() { this.mort = true; this.voute?.fin(); for (const p of this.passes) { p.cible.dispose(); (p.m.uniforms.uListe?.value as T.Texture | undefined)?.dispose(); p.m.dispose(); } this.toile.geometry.dispose(); this.scene.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); const k = m.material as T.ShaderMaterial | undefined; (k?.uniforms?.uMap?.value as T.Texture | undefined)?.dispose(); k?.dispose(); }); this.r.dispose(); this.r.forceContextLoss(); }
}
