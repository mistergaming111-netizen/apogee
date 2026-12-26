import { FINITION } from './matieres';
import { VOIE } from '../lib/gaia';
/** Programmes graphiques de l'Univers en 3D. Toutes les distances sont divisées par la largeur de vue, donc aucune n'explose. */
const BRUIT = `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}`;
/** Outils communs aux surfaces : cratères, nuages, granules, détail à toutes les échelles. */
const RELIEF = `
vec3 grain(vec3 q){ float a=noise(q); return vec3(noise(q+vec3(.08,0.,0.))-a,noise(q+vec3(0.,.08,0.))-a,noise(q+vec3(0.,0.,.08))-a)*12.; }
vec3 tir(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
/** Pente d'un bruit doux, calculée d'un coup. */
vec3 pente(vec3 x){ vec3 i=floor(x),f=fract(x),u=f*f*(3.-2.*f),du=6.*f*(1.-f); float a=hash(i),b=hash(i+vec3(1,0,0)),c=hash(i+vec3(0,1,0)),d=hash(i+vec3(1,1,0)),e=hash(i+vec3(0,0,1)),g=hash(i+vec3(1,0,1)),h=hash(i+vec3(0,1,1)),k=hash(i+vec3(1,1,1)); return du*vec3(mix(mix(b-a,d-c,u.y),mix(g-e,k-h,u.y),u.z),mix(mix(c-a,d-b,u.x),mix(h-e,k-g,u.x),u.z),mix(mix(e-a,g-b,u.x),mix(h-c,k-d,u.x),u.y)); }
vec4 trou(vec3 q){ vec3 i=floor(q-.5); vec4 s=vec4(0.); for(int k=0;k<8;k++){ vec3 c=i+vec3(float(k&1),float((k>>1)&1),float((k>>2)&1)),t=tir(c); vec3 d=q-c-.5-(t-.5)*.5; float w=fract(t.x*7.3+t.y*3.1); w*=w; float r=.11+.33*w*w,l2=dot(d,d); if(l2>r*r*2.72)continue; float m=sqrt(l2)/r; if(m<1.65){ vec3 u=d/(m*r+1e-5); s.xyz+=u*(m<1.?-1.5*m*smoothstep(1.,.84,m):.62*smoothstep(1.65,1.02,m)); s.w+=m<1.?1.-m*m:-.35*smoothstep(1.35,1.,m); } } return s; }
// Nuages vus de près : des moutons en cellules, étirés et tordus par le vent. Chaque échelle n'apparaît que si l'écran peut la montrer.
vec3 vent(vec3 q){ return vec3(noise(q*52.)*.66+noise(q*141.)*.34,noise(q*52.+17.)*.66+noise(q*141.+17.)*.34,noise(q*52.+41.)*.66+noise(q*141.+41.)*.34)-.5; }
float mouton(vec3 q,vec3 w,float px,int nb){ q+=w*.030; float s=0.,a=.5,f=150.; for(int i=0;i<nb;i++){ float vu=smoothstep(.9,.3,px*f); if(vu<=0.)break; float m=noise(q*f+w*float(i)*1.7); s+=a*vu*(abs(m*2.-1.)-.42); f*=2.37; a*=.58; } return s; }
// Granules : des bulles de gaz chaud au cœur clair, séparées par des lignes sombres. Leur taille suit le zoom, donc il y a toujours du détail.
float granule(vec3 p){ p-=.5; vec3 i=floor(p),f=p-i; float a=9.,b=9.; for(int k=0;k<8;k++){ vec3 g=vec3(float(k&1),float((k>>1)&1),float((k>>2)&1)); vec3 c=i+g; float h1=hash(c),h2=hash(c+31.7),h3=hash(c+67.1); vec3 r=g-f+(vec3(h1,h2,h3)-.5)*.8; float d=dot(r,r)*(.8+.4*h2); if(d<a){b=a;a=d;}else if(d<b)b=d; } a=sqrt(a);b=sqrt(b); return smoothstep(-.12,.55,b-a)*(1.12-.62*a); }
float fbm2(vec3 p){ return noise(p)*.56+noise(p*2.03+7.1)*.31+.065; }
/** Du détail de plus en plus fin, tant que l'écran peut le montrer. */
float fin(vec3 q,float f,float px){ float s=0.,a=1.; for(int i=0;i<9;i++){ float vu=smoothstep(.75,.25,px*f); if(vu<=0.)break; s+=a*vu*(noise(q*f+float(i)*3.7)-.5); f*=2.13; a*=.66; } return s; }
/** Pareil, en crêtes et en filaments. */
float cretes(vec3 q,float f,float px){ float s=0.,a=1.; for(int i=0;i<7;i++){ float vu=smoothstep(.75,.25,px*f); if(vu<=0.)break; s+=a*vu*(.5-abs(noise(q*f+float(i)*5.1)*2.-1.)); f*=2.17; a*=.62; } return s; }`;
export const etoilesV = `
attribute float aM; attribute vec3 aC; uniform vec3 uOff,uCam; uniform float uK,uPx,uFade,uH; varying vec3 vC; varying float vA;
void main(){ vec3 q=position+uOff; float d=max(length(q-uCam),1e-7);
 float m=aM+5.*log(d/32.6156)/2.302585; float f=pow(10.,-.4*(m-5.6-uH));
 float s=1.25+1.5*log(1.+f*.9); gl_PointSize=max(1.,min(s,9.)*uPx); vA=clamp(sqrt(f)*.95+.05*min(1.,f*60.),0.,1.)*uFade; vC=aC;
 gl_Position=projectionMatrix*viewMatrix*vec4(q*uK,1.); /* Trop faible pour l'œil : pas un pixel de dépensé, et des milliers d'étoiles éteintes ne font pas un voile. */ if(vA<.012)gl_Position=vec4(2.,2.,2.,1.); }`;
export const pointF = `
varying vec3 vC; varying float vA;
void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,r); gl_FragColor=vec4(mix(vC,vec3(1.),smoothstep(.5,0.,r)*.55)*vA*a,1.); }`;
/** Voie lactée : grains et nuages, taille en années-lumière. */
export const lacteeV = `
attribute float aS; attribute vec3 aC; attribute float aL; uniform vec3 uOff,uCam; uniform float uK,uPx,uFade,uH; varying vec3 vC; varying float vA;
void main(){ vec3 q=position+uOff; float d=max(length(q-uCam),1.); float px=aS/d*uH; gl_PointSize=clamp(px,1.,220.)*uPx;
 vA=aL*uFade*min(1.,px*px*.6+.12)*smoothstep(5.,16.,d/aS); vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4(q*uK,1.); }`;
/** Cœur d'une galaxie : des étoiles à toutes les échelles autour du trou noir géant. */
export const noyauV = `
attribute float aS; attribute vec3 aC; uniform vec3 uOff; uniform float uK,uPx,uFade; varying vec3 vC; varying float vA;
void main(){ vec3 q=(position+uOff)*uK; float r=length(position)*uK; vec4 v=viewMatrix*vec4(q,1.); float d=length(v.xyz); float px=aS*3.4/max(d,.05); gl_PointSize=clamp(px,1.1,7.)*uPx; float loin=smoothstep(900.,60.,r)*.75+.25;
 vA=uFade*clamp(px*.62,.22,1.)*loin*smoothstep(.02,.2,d)*mix(.1,1.,smoothstep(.0,.07,r)); vC=aC; gl_Position=projectionMatrix*vec4(d>400.?v.xyz*(400./d):v.xyz,1.); }`;
/** Étoiles lointaines tout autour, quand on est dans la galaxie mais loin du Soleil. */
export const lointainV = `
attribute float aM; attribute vec3 aC; uniform float uPx,uFade; varying vec3 vC; varying float vA;
void main(){ float f=pow(10.,-.4*(aM-5.6)); gl_PointSize=min(1.25+1.5*log(1.+f*.9),7.)*uPx; vA=clamp(sqrt(f)*.95+.05,0.,1.)*uFade; vC=aC; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.); }`;
/**
 * Les étoiles trop faibles pour le catalogue, à l'infini, dans le repère de la carte de Gaia : elles tournent avec elle.
 * Le rang de chacune est comparé à la clarté de la carte à cet endroit : la bande se remplit, les nuages de poussière restent vides.
 */
export const fondsV = `
attribute vec4 aD,aC; uniform sampler2D uMap; uniform vec3 uA,uB,uC; uniform float uPx,uFade,uDense; varying vec3 vC; varying float vA;
void main(){ vec3 g=normalize(aD.xyz); vec2 q=vec2(.5-atan(g.y,g.x)/6.2831853,.5+asin(clamp(g.z,-1.,1.))/3.14159265); float b=dot(textureLod(uMap,q,3.5).rgb,vec3(.333)); float la=smoothstep(.05,.42,b);
 float m=8.+5.5*aC.a,f=pow(10.,-.4*(m-5.6)); gl_PointSize=max(1.,(1.25+1.5*log(1.+f*.9))*uPx); vA=(sqrt(f)*.95+.05)*uFade; vC=aC.rgb;
 gl_Position=aD.w*uDense>mix(.10,uDense,la)?vec4(2.,2.,2.,1.):projectionMatrix*vec4(mat3(viewMatrix)*(uA*g.x+uB*g.y+uC*g.z)*50.,1.); }`;
/** Champ profond : entre les galaxies, chaque petite tache du ciel est une autre galaxie, avec sa forme et son inclinaison. */
export const profondV = `
attribute float aM; attribute vec3 aC; attribute vec4 aF; uniform float uPx,uFade; varying vec3 vC; varying vec4 vF; varying float vA;
void main(){ float s=3.4+30.*pow(aM,9.); gl_PointSize=s*uPx; vA=uFade*(.2+.55*pow(aM,2.2)); vC=aC; vF=vec4(aF.xyz,smoothstep(9.,16.,s)*aF.w); gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.); }`;
export const profondF = `
varying vec3 vC; varying vec4 vF; varying float vA;
void main(){ vec2 p=(gl_PointCoord-.5)*2.; vec2 q=vec2(p.x*vF.x+p.y*vF.y,(p.y*vF.x-p.x*vF.y)/vF.z); float r=length(q); if(r>1.)discard; float a=(exp(-r*4.4)-.012)*1.5; float c=exp(-dot(p,p)*46.); float b=1.+vF.w*.75*sin(2.*atan(q.y,q.x)+7.5*log(r+.06)); a*=mix(1.,b,smoothstep(.12,.35,r)); gl_FragColor=vec4((mix(vC,vec3(1.,.86,.66),exp(-r*5.)*.7)*a+vec3(1.,.88,.72)*c*.55)*vA,1.); }`;
/** Nuage de poussière : il ne brille pas, il cache ce qui est derrière, avec un liseré brun là où il s'amincit. */
export const sombreF = `
precision highp sampler3D; uniform sampler3D uBruit; uniform vec3 uX,uY,uZ,uForme; uniform float uFade,uGraine; varying vec2 vQ;
void main(){ float r2=dot(vQ,vQ); if(r2>1.)discard; float h=sqrt(1.-r2); float a=0.; for(int i=0;i<12;i++){ float z=mix(-h,h,(float(i)+.5)/12.); vec3 p=uX*vQ.x+uY*vQ.y+uZ*z; vec3 w=p+(vec3(texture(uBruit,p*.55+uGraine).r,texture(uBruit,p.zxy*.6-uGraine).r,texture(uBruit,p.yzx*.5+.4).r)-.5)*.75; float n=texture(uBruit,w*.8+uGraine).r*.6+texture(uBruit,w*2.1).r*.28+texture(uBruit,w*5.3).r*.12; a+=smoothstep(.86,.34,length(p/uForme)+(.5-n)*1.25)*h; }
 float t=1.-exp(-a*.62); float b=t*(1.-t); gl_FragColor=vec4(vec3(.30,.17,.09)*b*.55*uFade,t*.985*uFade); }`;
/** Le vrai ciel vu de la Terre : la carte de Gaia, en coordonnées galactiques. */
export const cielV = `varying vec3 vN; void main(){ vN=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.); gl_Position=p; }`;
export const cielF = `
uniform sampler2D uMap; uniform float uFade; uniform vec3 uA,uB,uC; varying vec3 vN; ${VOIE}
void main(){ vec3 n=normalize(vN); vec3 g=vec3(dot(n,uA),dot(n,uB),dot(n,uC)); float px=length(dFdx(n)); vec3 c=voie(uMap,galq(g),px)*.62; float gris=pow(dot(c,vec3(.333)),1./2.2); c+=tapis(g,px,gris)*(.17+.95*gris); gl_FragColor=vec4((pow(c,vec3(1./2.2))+(gh(gl_FragCoord.xy)-.5)/255.)*uFade,1.); }`;
/** Carte de la Voie lactée vue du dessus, plus discrète quand on la regarde par la tranche. */
export const carteV = `attribute vec2 aU; uniform vec3 uOff; uniform float uK; varying vec2 vQ; varying vec3 vP; void main(){ vQ=aU; vP=(position+uOff)*uK; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const carteF = `
uniform sampler2D uMap; uniform float uFade; uniform vec3 uC; varying vec2 vQ; varying vec3 vP;
void main(){ float k=abs(dot(normalize(cameraPosition-vP),uC)); float r=length(vQ-.5)*2.; vec3 c=texture2D(uMap,vQ).rgb; gl_FragColor=vec4(c*c*1.5*uFade*smoothstep(.04,.5,k)*smoothstep(1.,.72,r),1.); }`;
export const nuageF = `
varying vec3 vC; varying float vA;
void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*vA*exp(-r*r*3.2)*step(r,1.),1.); }`;
/** Orbites : une traînée lumineuse derrière l'astre, qui s'efface en remontant le temps. */
export const traitV = `attribute float aI; uniform vec3 uOff; uniform float uK; varying float vI; void main(){ vI=aI; gl_Position=projectionMatrix*viewMatrix*vec4((position+uOff)*uK,1.); }`;
export const traitF = `uniform vec3 uC; uniform float uFade,uTete; varying float vI; void main(){ float t=fract(vI-uTete); float a=uTete<0.?.55:.13+1.05*pow(t,2.4); gl_FragColor=vec4(uC*uFade*a,1.); }`;
export const planeteV = `varying vec2 vU; varying vec3 vN,vP,vO,vX,vY; void main(){ vU=uv; vO=position; vX=normalize(modelMatrix[0].xyz); vY=normalize(modelMatrix[1].xyz); vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const planeteF = `${BRUIT}${RELIEF}
uniform sampler2D uMap,uNight,uCloud; uniform vec3 uSun,uRim,uTint,uTon,uC,uPole; uniform float uEarth,uReady,uT,uRing,uR,uRel,uSat,uGain,uDec,uFill,uTex,uRoc,uNb,uSA; uniform vec4 uOcc[4]; uniform vec3 uBra; varying vec2 vU; varying vec3 vN,vP;
uniform vec4 uRo; varying vec3 vO,vX,vY;
// Roche calculée des petits corps : pente des cratères (xyz) et profondeur (w), puis pente des blocs et ombre à leur pied.
vec4 bloc(vec3 q){ vec3 i=floor(q-.5); vec4 s=vec4(0.); for(int k=0;k<8;k++){ vec3 c=i+vec3(float(k&1),float((k>>1)&1),float((k>>2)&1)); vec3 t=tir(c+11.3); if(t.x+t.y<.75)continue; vec3 d=q-c-.5-(t-.5)*.55; float r=.1+.26*t.z*t.z; if(dot(d,d)>r*r*2.6)continue; d+=.13*r*sin(d.yzx/r*3.1+t*40.)+.07*r*sin(d.zxy/r*6.7+t*70.); float m=length(d)/r; if(m<1.45){ vec3 u=d/(m*r+1e-5); if(m<1.)s.xyz+=u*2.1*m*m; s.w+=m<1.?-.25*(1.-m):smoothstep(1.45,1.,m); } } return s; }
vec3 roche(vec3 n,inout vec3 g){ float px=length(fwidth(vO)); vec3 sd=vec3(uRo.x,uRo.x*1.7,uRo.x*.6),sl=vec3(0.); float cr=0.,f=2.9,k=1.; for(int i=0;i<9;i++){ float vu=smoothstep(.42,.12,px*f); if(vu<=0.)break; vec3 q=vO*f+sd+float(i)*3.7; vec4 a=trou(q); sl+=a.xyz*vu*uRo.y*k; cr+=a.w*vu*uRo.y*k; if(uRo.z>.03&&i>0){ vec4 b=bloc(q*1.31+5.); sl+=b.xyz*vu*uRo.z*.8; cr+=b.w*vu*uRo.z*.55; } sl+=pente(q*1.9)*vu*-.12; f*=2.2; k*=.93; }
 vec3 Z=cross(vX,vY),no=vec3(dot(n,vX),dot(n,vY),dot(n,Z)); sl-=no*dot(sl,no); g=normalize(n+(vX*sl.x+vY*sl.y+Z*sl.z)*.72);
 float ta=noise(vO*1.7+sd)*.6+noise(vO*4.1+sd+3.)*.4,pe=min(length(sl),1.2); float al=.80+.42*(ta-.5); { float fq=7.,am=.34; for(int i=0;i<4;i++){ al+=am*smoothstep(.75,.25,px*fq)*(noise(vO*fq+sd+float(i)*3.7)-.5); fq*=3.1; am*=.72; } } al*=1.-.17*clamp(cr,-.6,1.6); al+=.10*pe; vec3 c=uTon*(.17+.105*uGain)*al; return mix(c,c*vec3(1.08,.98,.88),smoothstep(.42,.68,noise(vO*2.6+sd+11.))*.55); }
// Éclipses : part du Soleil cachée par les corps voisins, et profondeur dans leur ombre. L'ombre et la pénombre ont leur vraie taille.
vec2 cache(vec3 P){ vec2 c=vec2(0.); for(int i=0;i<4;i++){ if(float(i)>=uNb)break; vec3 k=uOcc[i].xyz-P; float t=dot(k,uSun); if(t<=0.)continue; float d=length(k-uSun*t),r=uOcc[i].w,s=t*uSA; float x=clamp((d-abs(r-s))/(r+s-abs(r-s)),0.,1.),m=min(1.,r*r/(s*s))*(acos(x)-x*sqrt(1.-x*x))*.63662; if(m>c.x)c=vec2(m,clamp(d/max(r-s,1e-6),0.,1.)); } return c; }
// Les mosaïques en haute définition : le détail vient de la tuile, la couleur d'ensemble de la carte de base.
uniform sampler2D uDa,uDb,uAa,uAb; uniform vec4 uBa,uBb; uniform vec3 uKa,uKb; uniform float uTxM,uNu,uTrou,uVif; float gOn=0.,gM=0.,gB=0.; vec2 gX,gY;
vec2 dans(vec4 b,vec2 u){ return vec2(fract(u.x-b.x)*b.z,(1.-u.y-b.y)*b.w); }
float bord(vec2 p){ vec2 e=smoothstep(vec2(0.),vec2(.05),p)*smoothstep(vec2(1.),vec2(.95),p); return e.x*e.y; }
vec3 napper(sampler2D t,sampler2D a,vec4 b,vec3 k,vec2 u,vec3 c){ vec2 p=dans(b,u); float m=k.x*(b.y<=0.&&p.y<.5||b.y+1./b.w>=1.&&p.y>.5?smoothstep(0.,.05,p.x)*smoothstep(1.,.95,p.x):bord(p)); if(k.x<=0.||m<=0.)return c; m*=smoothstep(.5,1.,textureLod(a,p,0.).r); vec2 s=vec2(b.z,-b.w); vec4 q=textureGrad(t,p,gX*s,gY*s),L=textureLod(t,p,k.y); q.rgb/=max(q.a,.02); m*=q.a; if(uTrou>.5)m*=smoothstep(.2,.55,dot(q.rgb,vec3(1.))/(dot(L.rgb,vec3(1.))/max(L.a,.02)+.01)); vec3 l=L.rgb/max(L.a,.02); q.rgb=max(l+(q.rgb-l)*uVif,l*.12); vec3 B=textureLod(uMap,vec2(u.x+uDec,u.y),k.z).rgb; gM=max(gM,m); return mix(c,q.rgb*clamp((B+.03)/(l+.03),.25,3.5),m); }
vec2 creuse(sampler2D t,vec4 b,vec2 u,vec2 fw){ vec2 p=dans(b,u),e=max(1.3/vec2(textureSize(t,0)),fw*b.zw*.8); return vec2(dot(texture2D(t,p+vec2(e.x,0.)).rgb-texture2D(t,p-vec2(e.x,0.)).rgb,vec3(.33)),dot(texture2D(t,p-vec2(0.,e.y)).rgb-texture2D(t,p+vec2(0.,e.y)).rgb,vec3(.33))); }
vec3 carte(vec2 u,vec3 n){ vec2 u0=u; u.x+=uDec; vec3 c=textureGrad(uMap,u,gX,gY).rgb; if(gOn>.5){ c=napper(uDa,uAa,uBa,uKa,u0,c); c=napper(uDb,uAb,uBb,uKb,u0,c); }
 if(uFill>.5){ float l=dot(c,vec3(.33)); float k=gB; vec3 mo=textureLod(uMap,vec2(u.x,.3),7.).rgb; float pr=dot(textureLod(uMap,u,4.).rgb,vec3(.33))/(dot(mo,vec3(.33))+.01); c=mix(c,mo*(.66+.52*k),max(smoothstep(.075,.02,l),smoothstep(.66,.3,pr))); } float l=dot(c,vec3(.3,.5,.2)); return mix(vec3(l),c,uSat)*uTon*uGain; }
void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vP); float l0=dot(n,uSun); vec3 c=uTint; vec3 g=n; float bosse=0.,creux=0.,terrain=0.;
 if(uProc>.5)c=roche(n,g); else if(uReady>.01){ gX=dFdx(vU); gY=dFdy(vU); gOn=step(.0005,max(uKa.x,uKb.x)); vec2 fw=fwidth(vU); float e=clamp(max(uTex,sqrt(fw.x*fw.y*2.)*.8),.00012,.005); vec4 H=vec4(0.); /* Relief inventé des zones sans carte : il ne dépend que du point, un seul calcul suffit. */ if(uFill>.5){ vec3 q=n*3.; gB=fbm(q)+.45*fbm(q*4.3+3.); } /* La couleur au centre, puis la hauteur de chaque côté. */ for(int i=0;i<5;i++){ if(i>0&&uRel<=0.)break; vec3 k=carte(vU+(i==1?vec2(e,0.):i==2?vec2(-e,0.):i==3?vec2(0.,e*2.):i==4?vec2(0.,-e*2.):vec2(0.)),n); if(i==0){ c=mix(uTint,k,uReady); gOn=0.; } else H+=dot(k,vec3(.33))*vec4(i==1,i==2,i==3,i==4); } c=mix(pow(max(c,0.),vec3(.78))*1.12,c,uNu); { float y=dot(c,vec3(.33)),q=max(y-.55,0.); c*=mix(1.,(min(y,.55)+q/(1.+1.6*q))/max(y,1e-4),gM); } if(uRel>0.){ float tx=gM>.5?uTxM:uTex,fo=abs(gM*2.-1.); float pres=uRoc>.01?smoothstep(1.6,9.,tx/max(min(fw.x,fw.y*2.),1e-8))*fo:0.; vec3 E=normalize(cross(uPole,n)+1e-5),N=cross(n,E); float dx=H.x-H.y,dy=H.z-H.w; float lisere=smoothstep(.002,.02,min(vU.y,1.-vU.y)); vec2 dt=vec2(0.); if(gM>.01)dt=uKb.x>.01&&bord(dans(uBb,vU))>.01?creuse(uDb,uBb,vU,fw):creuse(uDa,uBa,vU,fw); dt/=1.+length(dt)*3.2; g=normalize(n-((E*dx+N*dy)*2.6*(1.-.62*pres)*(1.-.8*smoothstep(5.,16.,uTex/max(min(fw.x,fw.y*2.),1e-8)))*(1.-gM)+(E*dt.x+N*dt.y)*1.5*gM*smoothstep(.02,.16,min(vU.y,1.-vU.y)))*uRel*uReady*lisere);
  if(pres>.01){ float lo=vU.x*6.2831853,la=(1.-vU.y)*3.14159265; vec3 q=vec3(-cos(lo)*sin(la),cos(la),sin(lo)*sin(la)),Eo=normalize(vec3(q.z,0.,-q.x)+1e-6),No=cross(q,Eo); float fr=.12/tx; float loin=min(fw.x,fw.y*2.)*6.28*fr; vec3 gr=trou(q*fr).xyz*uRoc*.62-pente(q*fr*.7)*.17; float v2=smoothstep(.12,.03,loin),v3=smoothstep(.035,.008,loin); if(v2>0.)gr+=(trou(q*fr*3.7+9.).xyz*uRoc*.62-pente(q*fr*3.+5.)*.2)*v2; if(v3>0.)gr+=(trou(q*fr*13.+4.).xyz*uRoc*.55-pente(q*fr*11.)*.22)*v3; g=normalize(g+(E*dot(gr,Eo)+N*dot(gr,No))*pres*.34); c*=1.+(noise(q*fr*2.3)-.5)*.16*pres; } } }
 float l=max(dot(g,uSun),0.)*smoothstep(-.02,.06,l0); float day=smoothstep(-.06,.2,l0); vec3 o=c*l*1.25; if(uProc>.5&&uRo.w>0.){ vec3 h=normalize(uSun+v); o+=vec3(1.,.93,.82)*(pow(max(dot(g,h),0.),9.)*.34+pow(max(dot(g,h),0.),60.)*.4)*uRo.w*l; } vec2 oc=uNb>.5?cache(vP):vec2(0.);
 if(uEarth<.5&&oc.x>0.)o*=1.-oc.x*.985; if(uBra.x>0.)o+=c*uBra*l*oc.x*oc.x*(.4+1.5*oc.y*oc.y);
 if(uEarth>.5){ vec2 cu=vec2(vU.x-uT*.00012,vU.y); float k=texture2D(uCloud,cu).r*uNu; { vec2 fw=fwidth(vU); float pc=smoothstep(1.2,8.,uTex/max(min(fw.x,fw.y*2.),1e-8)); if(pc>.01){ float lo=vU.x*6.2831853,la=(1.-vU.y)*3.14159265; vec3 q=vec3(-cos(lo)*sin(la),cos(la),sin(lo)*sin(la)); float pxl=max(fw.x*sin(la),fw.y*.5)*6.2831853; vec3 E1=normalize(vec3(q.z,0.,-q.x)+1e-6),N1=cross(q,E1); vec3 Es=normalize(cross(uPole,n)+1e-5); vec3 sq=E1*dot(uSun,Es)+N1*dot(uSun,cross(n,Es)); float lim=smoothstep(.02,.3,k); vec3 vt=vent(q); float m0=lim>0.?mouton(q,vt,pxl,5):0.,m1=lim>0.?mouton(q+sq*max(.0016,pxl*2.5),vt,pxl,3):0.; if(lim>0.)m1+=m0-mouton(q,vt,pxl,3); bosse=(m1-m0)*pc*lim; creux=max(m0+.12,0.)*pc*lim; if(k<.97){ vec3 qt=q*260.; vec3 tw=vec3(noise(qt*.3),noise(qt*.3+9.),noise(qt*.3+21.))*2.2; float t1=smoothstep(.9,.3,pxl*260.),t2=smoothstep(.9,.3,pxl*900.),t3=smoothstep(.9,.3,pxl*3100.); terrain=pc*((abs(noise(qt+tw)*2.-1.)-.4)*.55*t1+(abs(noise(qt*3.4+tw*2.)*2.-1.)-.4)*.42*t2+(noise(qt*12.+tw)-.5)*.4*t3); } k=mix(k,clamp(smoothstep(.12,.9,k*1.12-m0*1.15*(1.-.55*k)),0.,1.),pc*lim); } } vec3 E=normalize(cross(uPole,n)+1e-5),N=cross(n,E); vec2 so=vec2(dot(uSun,E),dot(uSun,N)); float ks=texture2D(uCloud,cu+so*.0022).r*uNu; float kb=texture2D(uCloud,cu+so*.0009).r*uNu;
  float mer=smoothstep(.02,.14,c.b-c.r*1.08); vec3 sol=pow(c,vec3(1.5,1.55,1.75))*.86; sol*=1.+terrain*.62; float fond=clamp(c.g*2.2,0.,1.); vec3 eau=mix(vec3(.010,.032,.085),vec3(.03,.16,.24),fond*fond); vec3 b=mix(sol,eau,mer);
  vec3 h=normalize(uSun+v); float pr2=smoothstep(.9,.12,length(cameraPosition-vP)/uR); vec3 rv=vec3(noise(n*900.),noise(n*900.+7.),noise(n*900.+19.))-.5; vec3 gm=normalize(n+rv*.012); float hd=max(dot(gm,h),0.); float sp=(pow(hd,90.)*.32+pow(hd,900.)*.7)*(1.-pr2)+pr2*(pow(hd,60.)*.16+pow(hd,320.)*.2); float dif=max(mix(l,max(l0,0.),mer),0.);
  o=b*dif*1.3*(1.-.5*ks*(1.-k)); o+=vec3(1.,.93,.82)*sp*mer*day*(1.-k)*(1.-ks*.6); float ec=max(l0,0.)*(1.+1.3*(k-kb))*clamp(1.-creux*.95+bosse*1.1,.42,1.12); o=mix(o,mix(vec3(.90,.94,1.),vec3(1.,.99,.97),clamp(ec,0.,1.))*ec*1.06,clamp(k*1.12,0.,1.)*.96); o*=1.-oc.x*.985;
  o+=vec3(1.,.36,.12)*exp(-pow((l0-.05)*13.,2.))*.09*(.25+k); vec3 ni=texture2D(uNight,vU).rgb; o+=ni*ni*vec3(3.1,2.2,1.3)*(1.-day)*(1.-k*.75); }
 if(uRing>.5){ float t=-dot((vP-uC),uPole)/dot(uSun,uPole); if(t>0.){ float r=length(vP+uSun*t-uC)/uR; float s=smoothstep(1.24,1.3,r)*smoothstep(2.28,2.24,r)*(1.-.75*smoothstep(1.94,1.96,r)*smoothstep(2.04,2.02,r)); s*=.75+.25*noise(vec3(r*60.,0.,0.)); o*=1.-s*.78; } }
 float mu=max(dot(n,v),0.); float f=pow(1.-mu,3.4); o+=(uRim*1.15*smoothstep(-.12,.45,l0)+dot(uRim,vec3(.33))*vec3(1.,.38,.12)*exp(-pow((l0-.04)*8.,2.))*.4)*f; gl_FragColor=vec4(pow(max(o,0.),vec3(.86)),1.); }`;
/** Atmosphère vue par la tranche : densité qui décroît avec l'altitude, bleu au jour, orange au crépuscule, et halo à contre-jour. */
export const airF = `
uniform vec3 uSun,uRim,uC; uniform float uR,uTop; varying vec3 vN,vP; varying vec2 vU;
void main(){ vec3 d=normalize(vP-cameraPosition); vec3 m=uC-cameraPosition; float t=dot(m,d); vec3 p=cameraPosition+d*max(t,0.)-uC; float b=length(p); float a=(b/uR-1.)/(uTop-1.); if(a>1.)discard; a=max(a,0.); float k=exp(-a*4.6)*smoothstep(1.,.55,a);
 float l=dot(p/b,uSun); float jour=smoothstep(-.32,.3,l); float s=max(dot(d,uSun),0.); vec3 c=mix(vec3(1.,.36,.12)*dot(uRim,vec3(.33)),uRim,smoothstep(-.14,.16,l)); gl_FragColor=vec4(c*k*jour*(1.25+2.6*pow(s,10.)+16.*pow(s,6.)*(1.-smoothstep(.26,.5,uRim.r+uRim.b))),1.); }`;
export const anneauV = `varying vec3 vP; varying vec2 vQ; void main(){ vQ=position.xy; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const anneauF = `
uniform sampler2D uMap; uniform vec2 uB; uniform vec3 uSun,uC,uPole; uniform float uR,uReady; varying vec3 vP; varying vec2 vQ;
void main(){ float r=length(vQ); vec4 t=texture2D(uMap,vec2(clamp((r-uB.x)/(uB.y-uB.x),0.,1.),.5)); if(r<uB.x||r>uB.y)discard;
 vec3 d=normalize(vP-cameraPosition); vec3 oc=cameraPosition-uC; float b=dot(oc,d),c=dot(oc,oc)-uR*uR,h=b*b-c; if(h>0.&&(-b-sqrt(h))<length(vP-cameraPosition)&&-b-sqrt(h)>0.)discard;
 vec3 p=vP-uC; float s=dot(p,uSun); float q=length(p-uSun*s); float sh=s<0.?smoothstep(uR*.98,uR*1.02,q):1.;
  // Du côté sans Soleil, la lumière traverse : les zones denses s'assombrissent, les zones claires s'allument, surtout face au Soleil.
  float dos=smoothstep(.004,-.004,dot(uSun,uPole)*dot(cameraPosition-uC,uPole)/max(length(cameraPosition-uC),1e-9)); float av=pow(max(dot(d,uSun),0.),6.); float passe=4.*t.a*(1.-.86*t.a)*(.34+1.15*av);
  gl_FragColor=vec4(mix(t.rgb*(.12+.95*sh),mix(t.rgb,vec3(.86,.76,.6),.55)*(.03+passe*sh),dos),t.a*uReady); }`;
/** Une étoile qui tourne vite est aplatie : la normale tient compte de l'écrasement. vA : distance à l'équateur, de 0 à 1. */
export const soleilV = `varying vec2 vU; varying vec3 vN,vP; varying float vA; void main(){ vU=uv; vA=abs(normal.y); vN=normalize(transpose(inverse(mat3(modelMatrix)))*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const soleilF = `${BRUIT}${RELIEF}
uniform float uPlat; varying float vA; uniform sampler2D uMap; uniform float uCarte,uJaune,uChaud; uniform vec3 uC; uniform float uT,uCool,uLisse,uNaine; varying vec3 vN,vP; varying vec2 vU;
void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vP); float mu=max(dot(n,v),0.); vec3 q=n*mix(26.,4.2,uCool); vec3 w=vec3(fbm2(q*.6+uT*.03),fbm2(q*.6+5.-uT*.025),fbm2(q*.6+9.))-.5; float g=fbm(q+w*2.4+vec3(0.,uT*.06,0.)); float g2=fbm(q*3.7+w*3.+uT*.09); float s=fbm(n*mix(4.6,1.8,uCool)-uT*.01+w*.5);
 float a=g*.62+g2*.42; if(uCarte>.01){ vec3 d=vec3(noise(n*42.+uT*.12),noise(n*42.+7.-uT*.1),0.)-.5; float m=dot(texture2D(uMap,vU+d.xy*.0035).rgb,vec3(.42,.45,.13)); a=mix(a,.12+m*1.05+(g2-.5)*.16,uCarte); }
 if(uNaine<.5){ float px=max(length(dFdx(n)),length(dFdy(n))*.7); float vf=clamp(1./(px*mix(15.,54.,uCool)),2.,mix(1500.,140.,uCool)); if(vf>mix(12.,3.,uCool)){ float e=log2(vf),e0=floor(e),k=smoothstep(.3,.7,e-e0); float fw=mix(9.,3.,uCool); vec3 nw=n+(vec3(noise(n*fw+uT*.02),noise(n*fw+7.),noise(n*fw+13.-uT*.02))-.5)*mix(.05,.1,uCool); nw+=vec3(sin(uT*.05),cos(uT*.043),sin(uT*.037))/vf*.6; float gr=0.; if(k<.99)gr+=(1.-k)*granule(nw*exp2(e0)); if(k>.01)gr+=k*granule(nw*exp2(e0+1.)); a+=(gr-.5)*smoothstep(mix(12.,3.,uCool),mix(80.,9.,uCool),vf)*mix(.46,.3,uCool)*(1.-.6*uChaud)*(.35+.65*mu); } }
 a=mix(a,.70+(a-.55)*.35,max(uChaud,uLisse*.93)); if(uNaine>.5){ vec3 b=vec3(n.x*1.4,n.y*9.,n.z*1.4); a=.12+1.15*smoothstep(.25,.8,fbm(b+(fbm(n*4.+uT*.02)-.5)*2.2)); } a=min(a,.74+max(a-.74,0.)*.42); float tache=smoothstep(.31,.2,s)*(1.-uCarte)*(1.-uLisse)*(1.-uNaine)*(1.-min(1.,uChaud*3.)); float fac=smoothstep(.56,.75,s)*pow(1.-mu,.8); vec3 c=uC*(.42+1.05*a)*(1.-tache*.72)+uC*fac*.35; c=mix(c,uC*uC*uC*(.7+.5*a),pow(1.-mu,1.6)*.8); float q2=clamp((a-.28)*1.35,0.,1.25); vec3 j=mix(mix(vec3(.62,.13,.012),vec3(1.05,.44,.055),smoothstep(0.,.42,q2)),vec3(1.5,1.14,.56),smoothstep(.36,1.02,q2)); j=mix(j,j*vec3(.95,.42,.2),pow(1.-mu,1.9)*.75); c=mix(pow(c*(.42+.62*pow(mu,.5)),vec3(1.25)),j*1.32,uJaune);
 // Une étoile chaude éblouit : son centre tire vers le blanc et son bord reste vif.
 c=mix(c,c*1.18+vec3(.30,.31,.30)*pow(mu,2.)*(.55+.6*a)+uC*.10*pow(1.-mu,2.),min(1.,uChaud*1.4));
 // L'équateur, plus loin du centre, est moins chaud que les pôles : la teinte y passe du bleu au blanc doré.
 if(uPlat>0.){ float eq=1.-smoothstep(.05,.95,vA),k=min(1.,uPlat*2.6); float L=dot(c,vec3(.3,.45,.25)); c=mix(c*(1.+uPlat*.5),mix(c,vec3(1.12,1.03,.90)*L,k*.85),eq); }
 gl_FragColor=vec4(c*mix(.66,.92,uCool),1.); }`;
/** Étoile à neutrons : deux faisceaux et les lignes du champ magnétique. */
export const phareV = `attribute float aF; varying float vF; varying vec3 vP,vN; void main(){ vF=aF; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
export const phareF = `uniform vec3 uC; uniform float uFade; varying float vF; varying vec3 vP,vN; void main(){ float k=abs(dot(normalize(vN),normalize(cameraPosition-vP))); gl_FragColor=vec4(uC*uFade*pow(1.-vF,2.2)*pow(k,1.6)*.5,1.); }`;
export const champF = `uniform vec3 uC; uniform float uFade; varying float vF; void main(){ gl_FragColor=vec4(uC*uFade*vF*.42,1.); }`;
/** Trou noir dans la ligne de comparaison : l'ombre, l'anneau de lumière et un voile de matière. Le bord noir est l'horizon. */
export const ombreF = `uniform float uT; varying vec2 vQ; ${''}
float h(float n){ return fract(sin(n)*43758.5453); } float b(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h(i),h(i+1.),f); }
void main(){ vec2 q=vQ*3.4; float r=length(q); float a=atan(q.y,q.x); if(r<1.)gl_FragColor=vec4(0.,0.,0.,1.); else { float d=.78+.42*cos(a+.5); float f=.7+.3*b(r*9.)+.25*b(r*23.+3.); float an=exp(-pow((r-1.16)/.05,2.))*1.7+exp(-pow((r-1.55)/.42,2.))*.95*f+exp(-max(r-1.2,0.)*1.7)*.3; vec3 c=mix(vec3(1.,.33,.06),vec3(1.,.82,.55),clamp(an*d*.62,0.,1.)); float m=smoothstep(3.4,2.2,r); gl_FragColor=vec4(c*an*d*m,smoothstep(1.02,1.,r)); } }`;
/** Queue de comète : un jet de gaz bleu, droit, à l'opposé du Soleil, et une traîne de poussière qui se courbe derrière elle. */
export const cometeV = `attribute vec4 aP; attribute float aK; uniform vec3 uO,uAnti,uBack; uniform float uL,uT,uPx,uF; varying vec3 vC; varying float vA;
void main(){ float t=fract(aP.x+uT*(aK>.5?.012:.035)); vec3 u=normalize(cross(uAnti,vec3(.2,.9,.3))),v=cross(uAnti,u); float a=aP.y*6.2831853; vec3 s=u*cos(a)+v*sin(a); vec3 q; float al,sz;
 if(aK>1.5){ t=pow(aP.x,2.2); q=(s*sin(aP.w*3.14159)+uAnti*cos(aP.w*3.14159))*t*uL*.028+uAnti*uL*.006; vC=vec3(.55,.95,.78); al=.034*(1.-t); sz=.013; }
 else if(aK>.5){ q=uAnti*t*uL*(.6+.12*aP.w)+uBack*t*t*uL*(.34+.26*aP.w)+s*aP.z*uL*(.005+.04*t); vC=vec3(1.,.84,.6); al=pow(1.-t,1.5)*smoothstep(0.,.03,t)*.055; sz=.011+.042*t; }
 else { float w=sin(t*19.+uT*.5+aP.w*2.)*.006*t; q=uAnti*t*uL+s*(aP.z*(.005+.024*t)+w)*uL; vC=vec3(.34,.6,1.); al=pow(1.-t,1.35)*.06*(.6+.8*fract(aP.w*7.)); sz=.007+.018*t; }
 vA=al*uF; gl_Position=projectionMatrix*viewMatrix*vec4(uO+q,1.); gl_PointSize=clamp(sz*uL*uPx/gl_Position.w,1.5,150.*uPx/900.); }`;
export const cometeF = `varying vec3 vC; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*3.2)*smoothstep(1.,.7,r); gl_FragColor=vec4(vC*vA*a,1.); }`;
export const quadV = `varying vec2 vQ; uniform float uS; void main(){ vQ=position.xy; vec4 c=viewMatrix*vec4(modelMatrix[3].xyz,1.); c.xy+=position.xy*uS; gl_Position=projectionMatrix*c; }`;
/** Lueur autour d'une étoile. De près : une couronne en longs rayons et des protubérances, accrochées à l'étoile et non à l'écran. */
export const haloF = `${BRUIT}
uniform vec3 uC,uX,uY; uniform vec4 uPl; uniform float uI,uE,uCour,uT; varying vec2 vQ; void main(){ vec2 q0=vQ; if(uPl.w<1.){ vec2 a=vec2(dot(uPl.xyz,uX),dot(uPl.xyz,uY)); float s2=dot(a,a); if(s2>1e-4){ vec2 k=a/sqrt(s2); float b=sqrt(uPl.w*uPl.w*s2+1.-s2); q0+=k*dot(q0,k)*(1./b-1.)*(1.-smoothstep(uE,1.,length(vQ))); } } float r=length(q0); float e=max(r-uE,0.)/(1.-uE); float a=pow(max(1.-r,0.),2.4)*(.016/(e*e+.016)+.035); vec3 o=uC*a*uI; float h=r/uE-1.; if(uCour>.01&&h>-.02&&h<2.6){ h=max(h,0.); vec3 d=normalize(uX*q0.x+uY*q0.y); float st=noise(d*3.1+uT*.01)*.62+noise(d*8.3+vec3(0.,h*.35,uT*.015))*.3+noise(d*23.+h*.5)*.16; float ray=pow(smoothstep(.28,.86,st),1.6); float co=exp(-h*mix(4.2,1.25,ray))*(.16+1.05*ray)*smoothstep(2.6,1.2,h); o+=(uC*.75+.25*dot(uC,vec3(.33)))*co*.42*uCour;
  float lieu=smoothstep(.5,.74,noise(d*4.3+11.)); if(h<.4&&lieu>0.){ vec3 w=d*15.+vec3(noise(d*7.+h*3.),noise(d*7.+5.-h*4.),noise(d*7.+9.))*3.4; float ri=1.-abs(noise(w+vec3(h*13.,-h*11.,uT*.05))*2.-1.); float ri2=1.-abs(noise(w*2.3-vec3(h*9.,uT*.06,h*17.))*2.-1.); float pr=pow(ri,5.)*.8+pow(ri2,7.)*.5; pr*=lieu*exp(-h*12.)*smoothstep(.4,.2,h); o+=pow(uC,vec3(.9,1.9,2.6))*pr*2.1*uCour; } }
 gl_FragColor=vec4(o,1.); }`;
/**
 * Nébuleuses et galaxies : la vraie photo, mise en relief.
 * Le gaz brillant avance, le gaz sombre recule, et des voiles de la même couleur flottent devant et derrière : le bord de la photo disparaît.
 * Les galaxies sont des disques : la photo s'incline avec le point de vue.
 */
export const imageF = `${BRUIT}
precision highp float; uniform sampler2D uMap; uniform float uFade,uLod,uSeed,uGaz,uRelief,uPlat,uT,uRond; uniform vec2 uAsp,uVue,uTourne; uniform vec3 uBg; varying vec2 vQ;
vec3 pic(vec2 q){ return max(texture2D(uMap,clamp(q,-1.,1.)*.5+.5).rgb-uBg,0.)/(1.-uBg); }
vec3 flou(vec2 q,float k){ return max(textureLod(uMap,clamp(q,-.96,.96)*.5+.5,uLod+k).rgb-uBg,0.)/(1.-uBg); }
float haut(vec2 q){ vec3 c=flou(q,0.); return clamp(dot(c,vec3(.4))*1.5,0.,1.)-.45+(noise(vec3(q*1.7+uSeed,uSeed))-.5)*.9; }
float etoile(vec2 p,float z){ p*=z; vec2 c=floor(p); vec3 h=vec3(c,uSeed+z); float k=hash(h); if(k<.955)return 0.; vec2 o=vec2(hash(h+3.),hash(h+7.))*.6+.2; float r=length(p-c-o); return smoothstep(.055,0.,r)*(k-.95)*20.; }
void main(){ vec2 w=vQ*1.7; vec2 t=uVue; float s=min(length(t),1.); vec2 u=w;
 if(uPlat>.01&&s>.001){ vec2 a=t/s; float c=sqrt(1.-s*s*uPlat*uPlat); u+=a*dot(w,a)*(1./c-1.); }
 vec2 q=u/uAsp; vec2 b=q; for(int i=0;i<4;i++)q=b+t*uRelief*haut(q);
 float e=min(1.-abs(q.x),1.-abs(q.y)); float n=noise(vec3(q*2.3+uSeed*1.3,2.))*.6+noise(vec3(q*6.+uSeed,5.))*.4; float rd=length(q);
 float m=smoothstep(.0,mix(.34,.5,uGaz),e+(n-.5)*.42*smoothstep(0.,.25,e))*smoothstep(1.28,.72,rd+(n-.5)*.3);
 vec3 c=pic(q); float l=dot(c,vec3(.3,.5,.2)); c=mix(vec3(l),c,1.12); c*=1.06+.25*l; { vec2 k=abs(vec2(q.x*uTourne.x+q.y*uTourne.y,q.y*uTourne.x-q.x*uTourne.y)); k*=k; m*=smoothstep(1.03,.74,sqrt(sqrt(dot(k,k)))); } c*=m;
 // Un amas vu de loin : la photo s'éteint du centre vers le bord, comme la densité de ses galaxies. Son cadre ne se devine plus.
 c*=mix(1.,exp(-rd*rd*2.4)*smoothstep(1.05,.55,rd+(n-.5)*.5),uRond);
 if(uGaz>.01){ float bord=smoothstep(1.62,.55,length(b)); for(int j=0;j<3;j++){ float z=j==0?-1.2:j==1?.75:1.5; vec2 p=b+t*uRelief*z*1.3; vec3 g=flou(p*.82,1.2+float(j)*.5); float f=fbm(vec3(p*(1.9+float(j)*.8)+uSeed*float(j+1),uT*.012+float(j)*7.)); c+=g*smoothstep(.36,.74,f)*bord*uGaz*(j==0?.42:.3)*(1.-.55*m); }
  float st=etoile(b+t*.75+3.1,11.)+etoile(b-t*.6+7.7,17.)*.8; c+=vec3(.85,.92,1.)*st*bord*.8; }
 gl_FragColor=vec4(c*uFade,1.); }`;
export const disqueF = `
uniform sampler2D uMap; uniform float uFade,uCut; uniform vec3 uD; varying vec2 vQ;
void main(){ float r=length(vQ); if(r>1.&&uCut<.5)discard; vec2 t=vec2(uD.x+vQ.x*uD.z,1.-uD.y+vQ.y*uD.z*uFade); vec3 c=texture2D(uMap,t).rgb; if(uCut>.5){ if(t.x<0.||t.x>1.||t.y<0.||t.y>1.)discard; gl_FragColor=vec4(c,smoothstep(.035,.085,max(c.r,max(c.g,c.b)))); return; } gl_FragColor=vec4(c,smoothstep(1.,.985,r)); }`;
export const fondF = `
uniform sampler2D uMap; uniform float uFade; varying vec3 vN;
void main(){ vec3 n=normalize(vN); float la=asin(clamp(n.y,-1.,1.)),lo=atan(-n.z,n.x); float t=la; for(int i=0;i<4;i++)t-=(2.*t+sin(2.*t)-3.14159265*sin(la))/(2.+2.*cos(2.*t)+1e-4);
 vec2 q=vec2(lo/3.14159265*cos(t),sin(t)); vec3 c=textureLod(uMap,q*vec2(.4775,.4745)+.5,0.).rgb; gl_FragColor=vec4(pow(c,vec3(1.25))*uFade,1.); }`;
/** Trou noir : chaque rayon lumineux est suivi dans l'espace courbé de Schwarzschild. */
export const trouV = `varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=vec4(position.xy,0.,1.); }`;
export const trouF = `${BRUIT}
precision highp float; varying vec2 vQ; uniform vec3 uCam,uX,uY,uZ,uPole; uniform vec2 uF; uniform float uT,uHot,uBlue,uReal,uFade,uDense,uPx,uJet,uBrume; uniform vec4 uAstre; uniform vec3 uTeinte; uniform samplerCube uSky;
/** Ce qui fait l'image : courbure de la lumière, effet de la vitesse du gaz, et rotation du trou noir (0 à 0,5, dans l'unité du rayon de Schwarzschild). */
uniform float uCourbe,uDop,uSpin,uIn,uHor,uNoeud; /** Part des pas de calcul gardée : 1 au complet, 0,5 en mouvement ou de loin. Sans réglage, tout est gardé. */ uniform float uPas; float part(){ return uPas>0.?uPas:1.; }
/** L'étoile compagne, à sa vraie taille apparente : elle passe derrière le trou noir et sa lumière se courbe comme le reste. */
vec3 astre(vec3 d){ if(uAstre.w<=0.)return vec3(0.); float s=acos(clamp(dot(d,uAstre.xyz),-1.,1.))/uAstre.w; float pt=smoothstep(.02,.1,uAstre.w); if(s<1.){ float mu=sqrt(1.-s*s); float g=.74+.34*fbm(d*(3.2/uAstre.w))+.26*fbm(d*(13./uAstre.w)+uT*.01); return mix(uTeinte*4.,pow(uTeinte,vec3(1.5))*(.40+.60*pow(mu,.5))*g*.92,pt); } float h=s-1.; return uTeinte*(exp(-h*mix(.7,9.,pt))*mix(1.5,.5,pt)+.05*exp(-h*1.3)*pt); }
/** Étoiles nettes quelle que soit la loupe : leur taille suit celle d'un pixel. */
vec3 grille(vec3 d,float z,float seuil,float pas){ vec3 p=d*z,c=floor(p)+.5; float h=hash(c); if(h<seuil)return vec3(0.); vec3 o=vec3(hash(c+3.),hash(c+5.),hash(c+9.))-.5; vec3 s=normalize(c+o*.6); float r=length(d-s); float k=pow((h-seuil)/(1.-seuil),3.); float t=max(pas*.62,.00042); return mix(vec3(1.,.8,.58),vec3(.74,.85,1.),hash(c+1.))*exp(-r*r/(t*t))*(.12+1.6*k); }
vec3 sky(vec3 d,float pas){ vec3 et=astre(d); if(uAstre.w>0.&&dot(d,uAstre.xyz)>cos(uAstre.w))return et; if(uReal>.5)return textureLod(uSky,d,0.).rgb+et;
 vec3 s=grille(d,34.,.9-uDense*.2,pas)*1.2+grille(d,71.,.88-uDense*.3,pas)*.8+grille(d,133.,.9-uDense*.4,pas)*.5; float h=dot(d,uPole); float n=fbm(d*3.1+2.),f=fbm(d*9.+n*2.);
 float bande=exp(-h*h*mix(30.,9.,uDense)); float sombre=smoothstep(.42,.62,f)*exp(-h*h*120.); vec3 g=mix(vec3(.10,.085,.075),vec3(.24,.17,.10),uDense*uDense)*bande*(.35+1.1*n)*(1.-.45*sombre)*mix(.5,1.,step(.9,uDense)); return s*(1.-.4*sombre)+g+et; }
/** Le gaz tourne plus vite au centre. Deux textures se relaient pour que les filaments ne s'enroulent jamais à l'infini. */
float filet(float r,float a){ vec3 q=vec3(cos(a)*2.4,r*2.1,sin(a)*2.4); float n=fbm(q); float m=fbm(vec3(cos(a)*7.,r*6.5+n*2.,sin(a)*7.)); float z=noise(vec3(cos(a)*9.,r*23.+n*5.,sin(a)*9.))-.5; float z2=noise(vec3(cos(a)*15.,r*61.+m*6.,sin(a)*15.))-.5; return n*.68+m*.47+z*.11+z2*.05; }
vec4 disk(vec3 p,vec3 d,float Ly){ float r=length(p.xz); if(r<uIn||r>14.)return vec4(0.); float x=(r-uIn)/(14.-uIn); float w=2.1/(pow(r,1.5)+uSpin*.7071); float a=atan(p.z,p.x);
 float f=uT/34.; float f1=fract(f),f2=fract(f+.5); float k=abs(2.*f1-1.); float t=0.; for(int i=0;i<2;i++){ float o=float(i); t+=filet(r+3.7*o,a+w*(mix(f1,f2,o)-.5)*34.)*mix(1.-k,k,o); } t=smoothstep(.22,.86,t)*1.25;
 float rk=r*3./uIn; float e=pow(3./rk,2.1)*(1.-sqrt(3./(rk+.02)))*9.*pow(3./uIn,1.25); /* Décalage exact d'un gaz en orbite circulaire autour d'un trou noir qui tourne. */ float q3=.7071/pow(r,1.5),Om=.7071/(pow(r,1.5)+uSpin*.7071); float g=mix(1.,sqrt(max(1.-1.5/r+2.*uSpin*q3,.02))/((1.+uSpin*q3)*max(1.-Om*Ly,.22)),uDop);
 float b=e*pow(g,3.7)*(.10+1.75*t*t+.12*t); float T=clamp(pow(3./rk,.75)*pow(3./uIn,.45)*g+uBlue*.55,0.,2.); vec3 c=mix(vec3(1.,.3,.07),vec3(1.,.76,.46),smoothstep(.25,.8,T)); c=mix(c,vec3(.84,.92,1.),smoothstep(.8,1.55,T));
 float al=smoothstep(0.,.05,x)*smoothstep(1.,.5,x)*(.3+.75*t); float mince=1.-uBrume; /* Un nœud de gaz plus chaud, comme ceux qu'on a vus tourner autour de Sagittarius A*. */ float hr=uIn*1.55,dh=(r-hr)/(uIn*.16); b*=1.+2.2*exp((cos(a+uNoeud)-1.)*28.-dh*dh); return vec4(c*b*uHot*1.9,clamp(al*1.15,0.,1.)*step(.01,uHot)*mince*mince); }
/** Trou noir peu nourri : le gaz, trop chaud et trop rare pour s'aplatir, forme un nuage épais et transparent. C'est lui qu'on voit sur les images de l'EHT. */
vec3 brume(vec3 p,vec3 d,float r,float br){ float h=p.y/(.42*br+.15); float k=exp(-h*h)*smoothstep(uHor*1.25,uIn*.9,r)*smoothstep(15.,6.,r); if(k<.004)return vec3(0.); float w=1.7/pow(max(br,1.6),1.5),a=atan(p.z,p.x),f=uT/26.,f1=fract(f),f2=fract(f+.5); float a1=a+w*(f1-.5)*26.,a2=a+w*(f2-.5)*26.; float n=0.,km=abs(2.*f1-1.); for(int i=0;i<2;i++){ float o=float(i),an=mix(a1,a2,o); n+=noise(vec3(cos(an)*3.1+5.*o,br*1.15+p.y*.7,sin(an)*3.1))*mix(1.-km,km,o); } float v=sqrt(.5/max(br-1.,.55)); float g=mix(1.,sqrt(max(1.-1.2/r,.04))/(1.+min(v,.72)*dot(vec3(-p.z,0.,p.x)/max(br,.01),d)),uDop); float T=clamp(pow(3./r,.6)*g,0.,1.6); return mix(mix(vec3(.75,.13,.02),vec3(1.,.45,.12),smoothstep(.2,.75,T)),vec3(1.,.84,.58),smoothstep(.75,1.45,T))*k*pow(3./r,2.2)*pow(g,2.3)*(.05+2.5*n*n*n+.30*smoothstep(.55,.8,n))*.78; }
/** Jet : gaz lancé le long de l'axe presque à la vitesse de la lumière. Celui qui vient vers nous paraît plus brillant. */
vec3 jet(vec3 p,vec3 d,float r,float br){ float y=abs(p.y),rj=.30+.40*sqrt(y),s=br/rj; if(s>2.3||y<.5)return vec3(0.); float sg=p.y<0.?-1.:1.,a=atan(p.z,p.x)+y*.42-uT*.5*sg; float n=noise(vec3(cos(a)*1.9,y*.75-uT*1.7,sin(a)*1.9)); float dop=1./(1.+.80*sg*d.y); float e=exp(-s*s*9.)*.75+exp(-s*s*2.1)*.22+exp(-pow((s-.8)/.24,2.))*(.05+1.9*n*n*n); float nd=1.+1.1*exp(-pow((fract(y*.085-uT*.09)-.5)*6.,2.)); return mix(vec3(.72,.82,1.),vec3(.26,.50,1.),smoothstep(0.,1.1,s))*e*nd*dop*dop*pow(y+.6,-.42)*smoothstep(.5,2.2,y)*smoothstep(31.,15.,r); }
/** Un rayon de lumière, courbé par le trou noir : ce qu'il ramasse en route, et la direction où il finit. */
vec4 rayon(vec3 d,out vec3 fin,out bool loin){ vec3 p=uCam; float R=length(p); loin=false; if(R>32.){ float b=dot(p,d),q=b*b-R*R+1024.; if(q<0.){ loin=true; vec3 m=p-d*b; float i2=dot(m,m); d=normalize(d-m*2.*uCourbe/i2); } else p+=d*(-b-sqrt(q)); }
 vec3 col=vec3(0.),lueur=vec3(0.); float al=1.; bool fell=false;
 if(!loin){ vec3 L0=cross(p,d); float h2=dot(L0,L0),Ly=L0.y,a2=uSpin*uSpin; /* La rotation du trou noir attire moins la lumière qui tourne avec lui, et davantage celle qui va contre : l'ombre s'aplatit d'un côté. */ float hk=-1.5*max(h2-2.*uSpin*Ly+a2,0.)*uCourbe,ka=a2*uCourbe;
 float qp=part(),fin0=230.*qp,kp=.13/qp,mp=.014/qp; for(int i=0;i<230;i++){ if(float(i)>=fin0)break; float r=length(p); if(r<uHor){fell=true;break;} if(r>33.&&dot(p,d)>0.)break; float dt=clamp((r-uHor+.085)*kp,mp,1.5); if(abs(p.y)<dt*1.5&&r<15.)dt=min(dt,max(.05,abs(p.y)*.6+.05));
  float br=length(p.xz); if(uJet>0.){ float rj=.30+.40*sqrt(abs(p.y)); dt=min(dt,max(rj*.34,(br-rj*1.6)*.7)); } if(uBrume>0.&&r<15.)dt=min(dt,max(.16,r*.085)); 
  float u2=1./(r*r); d+=p*(u2*u2*(hk/r-ka))*dt*.5; vec3 q=p+d*dt; float r2=length(q); r2=max(r2,.55); u2=1./(r2*r2); d+=q*(u2*u2*(hk/r2-ka))*dt*.5;
  if(uJet>0.)col+=al*jet(p,normalize(d),r,br)*dt*.72*uJet; if(uBrume>0.&&r<15.)col+=al*brume(p,normalize(d),r,br)*dt*.36*uBrume*(.55+.6*uHot); lueur+=(1.-uBrume)*al*vec3(1.,.55,.25)*exp(-abs(p.y)*1.7)*smoothstep(uIn*.8,uIn*1.2,br)*exp(-(br-uIn)*.42)*dt*.028;
  if(p.y*q.y<0.){ vec3 m=mix(p,q,p.y/(p.y-q.y)); vec4 k=disk(m,normalize(d),Ly); col+=al*k.rgb*k.a; al*=1.-k.a; if(al<.015)break; } p=q; } }
 fin=normalize(d); return vec4(col+lueur*mix(vec3(1.),vec3(.7,.95,1.5),uBlue)*uHot,fell?0.:al); }
vec3 vers(vec2 q){ return normalize(uX*q.x*uF.x+uY*q.y*uF.y-uZ); }
/** Exposition : la teinte du gaz tient dans les hautes lumières, et le ciel s'efface derrière un gaz brillant au lieu de faire un voile. */
vec3 pose1(vec4 k,vec3 d,float pas){ float m0=max(k.r,max(k.g,k.b)); vec3 c=(k.rgb+k.a*sky(d,pas)/(1.+m0*2.2))*1.2; float m=max(c.r,max(c.g,c.b))+1e-5; return mix(1.-exp(-c),c*(1.-exp(-m))/m,.55); }
/** Les anneaux de lumière sont plus fins qu'un pixel : plusieurs rayons par pixel, juste à cet endroit. Le calcul du rayon et du ciel n'est écrit qu'une fois : la carte graphique prépare ce programme trois fois plus vite. */
float L_signe(vec3 d){ vec3 l=cross(uCam,d); return l.y/max(length(l),1e-4); }
void main(){ vec3 d0=vers(vQ),E[9]; vec4 K[9]; bool loin=false; float b0=length(cross(uCam,d0)),pb=length(uCam)*uPx; float ls=L_signe(d0),bk=2.6-ls*uSpin*(ls>0.?1.9:1.75); int nb=b0>bk-.05-pb*2.&&b0<bk+.45+pb*2.?(b0<bk+.13+pb*2.&&part()>.85?9:4):1;
 for(int i=0;i<9;i++){ if(i>=nb)break; float u=fract(float(i)*.7548777),w=fract(float(i)*.5698403); vec3 e; bool l2; vec4 m=rayon(i==0?d0:vers(vQ+(vec2(u,w)-.5)*uPx*1.5/uF),e,l2); K[i]=m; E[i]=e; if(i==0)loin=l2; }
 float pas=uPx*(loin?1.:clamp(length(fwidth(E[0]))/(uPx*1.7),.8,2.)); vec3 col=vec3(0.); for(int i=0;i<9;i++){ if(i>=nb)break; col+=pose1(K[i],E[i],pas); } col/=float(nb);
 col+=(hash(vec3(vQ*913.,1.))-.5)/255.; gl_FragColor=vec4(pow(max(col,0.),vec3(1.02))*uFade,1.); }`;
/** La même, avec un léger flou qui efface la trame du calcul de volume. */
export const voileF = `uniform sampler2D uMap; uniform vec2 uPas; uniform float uFlou; varying vec2 vQ; void main(){ vec2 q=vQ*.5+.5; vec3 c=texture2D(uMap,q).rgb; if(uFlou>.01){ vec2 a=uPas*1.25,b=vec2(a.x,-a.y); vec3 m=(texture2D(uMap,q+a).rgb+texture2D(uMap,q-a).rgb+texture2D(uMap,q+b).rgb+texture2D(uMap,q-b).rgb)*.25; vec2 e=vec2(uPas.x*2.3,0.),f=vec2(0.,uPas.y*2.3); vec3 l=(texture2D(uMap,q+e).rgb+texture2D(uMap,q-e).rgb+texture2D(uMap,q+f).rgb+texture2D(uMap,q-f).rgb)*.25; c=mix(c,c*.16+m*.46+l*.38,uFlou); } gl_FragColor=vec4(c,1.); }`;
export const copieF = `uniform sampler2D uMap; varying vec2 vQ; void main(){ gl_FragColor=vec4(texture2D(uMap,vQ*.5+.5).rgb,1.); }`;

/** Exoplanètes : surface imaginée d'après la taille et la température. L'axe x local pointe vers l'étoile, l'axe y est celui de l'orbite. */
export const mondeV = `varying vec3 vL,vN,vP; void main(){ vL=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
/** `uKind` est une constante écrite à la création : chaque sorte de monde a son programme, bien plus court que tous réunis. */
export const mondeF = `${BRUIT}${RELIEF}
uniform mat4 modelMatrix; uniform float uSeed,uHot,uIce,uT,uW2; uniform vec3 uA,uB,uD,uSun,uS2,uLight,uRim; varying vec3 vL,vN,vP;
const mat3 M=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
float cr(vec3 q,out float rim){ vec3 i=floor(q); float m=9.,s=1.; for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){ vec3 g=i+vec3(float(x),float(y),float(z)); vec3 o=vec3(hash(g+3.1),hash(g+7.7),hash(g+1.3)); float r=.16+.3*pow(hash(g+9.9),2.); float d=length(q-g-o)/r; if(d<m){m=d;s=d;} } rim=smoothstep(.72,.95,s)*smoothstep(1.35,1.,s); return smoothstep(.95,.5,s); }
/** Pente du terrain : des cratères et des bosses, de la taille d'un continent à celle d'une colline. */
vec3 pente(vec3 q,float px,float cx){ vec3 g=vec3(0.); float f=3.4; for(int i=0;i<7;i++){ float vu=smoothstep(.34,.08,px*f)*smoothstep(.0012,.004,px*f); if(vu>.01){ if(cx>.01) g+=trou(q*f+float(i)*4.3).xyz*vu*cx*.75; g+=grain(q*f*1.7+float(i)*9.1)*vu*.24; } f*=2.9; } return g; }
vec3 braise(float x){ x=clamp(x,0.,1.3); return vec3(1.35*pow(smoothstep(.0,.8,x),1.35),.92*pow(max(x-.10,0.)*1.05,1.75),.42*pow(max(x-.36,0.)*1.3,2.)); }
void main(){ vec3 p=normalize(vL),n=normalize(vN),v=normalize(cameraPosition-vP); float d1=dot(n,uSun); float px=max(length(dFdx(p)),length(dFdy(p))); vec3 nn=n;
 vec3 q=M*p+vec3(uSeed+3.3,uSeed*1.7+17.1,uSeed*.6+41.7); vec3 c,em=vec3(0.),gr=vec3(0.); float sp=0.,om=1.;
 if(uKind<.5){ float a=fbm(q*2.6),b=fbm(q*8.),z=fin(q,24.,px); float k=a*.6+b*.5+z*.1; c=mix(uB,uA,smoothstep(.3,.66,k)); c=mix(c,uD,smoothstep(.62,.8,b+z*.12)*.6); float r1,r2; float e1=cr(q*3.2,r1),e2=cr(q*8.5,r2); c*=1.-e1*.28-e2*.2; c+=uD*(r1*.12+r2*.09); c*=1.+z*.42; gr=pente(q,px,1.); }
 else if(uKind<1.5){ vec3 w=q+vec3(fbm(q*3.),fbm(q*3.+9.),0.)*.35; float z=fin(q,16.,px); float h=fbm(w*1.7)*.72+fbm(w*7.)*.28+z*.045; float land=smoothstep(.503,.512,h); float haut=smoothstep(.51,.66,h+z*.05); vec3 mer=uA*(.42+.6*smoothstep(.3,.5,h)); mer=mix(mer,mer*1.7+vec3(.0,.03,.03),smoothstep(.485,.505,h)); vec3 sol=mix(uB*.62,uB*1.45,fbm(q*12.)); sol=mix(sol,uB*vec3(.62,.8,.5),smoothstep(.05,-.18,z)*.6); sol=mix(sol,vec3(.55,.5,.46),haut*.5)*(1.+z*.5); c=mix(mer,sol,land);
  float cold=1.-p.x+(fbm(q*5.)-.5)*.55+z*.10; float ice=smoothstep(uIce-.035,uIce+.035,cold); float fl=cretes(q,22.,px); float fend=smoothstep(.34,.62,fl)*(1.-land); c=mix(c,mix(uD*(.9+z*.16),mix(uA,uD,.45),fend*.5),ice*.95); vec3 hv=normalize(uSun+v); sp=(pow(max(dot(n,hv),0.),180.)*.55+pow(max(dot(n,hv),0.),1400.)*.8)*(1.-land)*(1.-ice);
  gr=pente(q,px,0.)*(land*1.1+ice*.35);
  /** Nuages : des dépressions qui s'enroulent, des traînées couchées par les vents, et une masse épaisse face à l'étoile. */
  vec3 pc=p; float tour=0.; for(int i=0;i<6;i++){ float s1=hash(vec3(uSeed,float(i),2.9)),s2=hash(vec3(uSeed,float(i),6.3)),s3=hash(vec3(uSeed,float(i),9.7)); float la=(s2>.5?1.:-1.)*(.32+.62*s3),lo=s1*6.2831+uT*.0012; vec3 o=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo)); float R=.17+.15*hash(vec3(s1,s2,s3)),r=length(p-o)/R; if(r<2.6){ float a=(la>0.?1.:-1.)*3.6*exp(-r*r*.8)/(.45+r*.6),ca=cos(a),sa=sin(a); pc=pc*ca+cross(o,pc)*sa+o*dot(o,pc)*(1.-ca); vec3 e=normalize(vec3(-o.z,0.,o.x)); float an=atan(dot(p-o,cross(e,o)),dot(p-o,e)); tour+=exp(-r*r*.75)*(.10+.12*cos(an*2.-(la>0.?1.:-1.)*log(r+.12)*4.2))*smoothstep(.02,.16,r); } }
  vec3 sc=vec3(pc.x,pc.y*2.1,pc.z)+vec3(uSeed*2.3+uT*.0022,uSeed,uSeed*3.1); float g1=fbm(sc*2.3),g2=fbm(sc*6.1+g1*1.8),g3=1.-abs(noise(sc*vec3(11.,17.,11.)+g2*4.)*2.-1.); float cov=g1*.55+g2*.45+(g3-.5)*.10+tour+.05*cos(p.y*9.)-.02+.10*smoothstep(.45,.98,p.x);
  float voile=smoothstep(.44,.70,cov); c=mix(c,vec3(.86,.90,.95),voile*.34); sp*=1.-voile*.6; float cl=smoothstep(.52,.76,cov); if(cl>.005){ vec3 wq=q+vec3(noise(q*7.+3.),noise(q*7.+13.),noise(q*7.+29.))*.09; float m0=fin(wq,19.,px),m1=mouton(q*.5,vec3(0.),px*.5,4); cl=clamp(smoothstep(.10,.95,cl*1.08+m0*.6*(1.-.45*cl)-m1*.3),0.,1.); om=mix(1.,clamp(.92+m0*.55-max(m1,0.)*.5,.5,1.1),cl); } gr*=1.-cl; c=mix(c,vec3(.95,.96,.98),cl*.92); sp*=1.-cl; }
 else if(uKind<2.5){ float y0=p.y; vec3 tq=vec3(q.x,q.y*2.6,q.z); vec3 tb=vec3(noise(tq*5.),noise(tq*5.+11.),noise(tq*5.+23.))-.5; vec3 tc=vec3(noise(tq*14.+tb*4.),noise(tq*14.+31.+tb*4.),noise(tq*14.+47.))-.5; float y=y0+(fbm(vec3(q.x*2.4,q.y*7.,q.z*2.4))-.5)*.13+tc.x*.012; float a=noise(vec3(y*7.+uSeed,.5,1.)),b=noise(vec3(y*19.+uSeed,3.5,2.)); float bd=abs(a-noise(vec3((y+.02)*7.+uSeed,.5,1.)))*9.;
  vec3 sq=vec3(q.x,q.y*3.4+tb.y*.1,q.z)+tb*.12+tc*.035; float t=fbm(vec3(q.x*3.+a*2.,y*24.,q.z*3.)); float f1=cretes(sq,9.,px*3.4),f2=fin(sq+tc*.05,30.,px*3.4); c=mix(uB,uA,smoothstep(.25,.7,a+f1*.05)); c=mix(c,uD,smoothstep(.45,.85,b+f1*.07)*.6);
  /** Tempêtes ovales, comme la Grande Tache rouge. */
  for(int i=0;i<5;i++){ float s1=hash(vec3(uSeed,float(i),1.7)),s2=hash(vec3(uSeed,float(i),5.1)),s3=hash(vec3(uSeed,float(i),8.3)); float la=(s2-.5)*1.5,lo=s1*6.2831; vec3 o=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo)); vec3 e=normalize(vec3(-o.z,0.,o.x)),nd=cross(e,o); vec2 u=vec2(dot(p-o,e),dot(p-o,nd)*1.9)/(.05+.13*s3*s3); float r=length(u); if(r<1.6&&dot(p,o)>0.){ float an=atan(u.y,u.x)+r*3.4; float sw=noise(vec3(cos(an)*1.6,sin(an)*1.6,r*5.+s1*9.)); c=mix(c,mix(uD*1.08,uB*.9,s1>.5?.7:.1)*(.8+.45*sw),smoothstep(1.,.72,r+(sw-.5)*.12)*.8); c*=1.-.22*smoothstep(.22,.0,abs(r-1.06)); } }
  c*=.76+.42*t+f1*(.24+.3*bd)+f2*.18; em=vec3(1.3,.44,.13)*uHot*pow(clamp(p.x*.7+.36,0.,1.),2.2)*(.55+.75*t+f1*.5); em+=vec3(.5,.07,.02)*uHot*.22*(.4+t+f1*.3); }
 else if(uKind<3.5){ float y=p.y+(fbm(q*2.)-.5)*.1; float a=noise(vec3(y*4.5+uSeed,.5,1.)); vec3 sq=vec3(q.x,q.y*4.2,q.z)+(vec3(noise(q*6.),noise(q*6.+9.),noise(q*6.+5.))-.5)*.14; float f1=cretes(sq,6.,px*4.2),f2=fin(sq,17.,px*4.2); c=mix(mix(uB,uA,.35+.65*a),uD,.25+.25*fbm(vec3(q.x*2.,y*9.,q.z*2.))); float na=.55*smoothstep(.55,.85,noise(vec3(q.x*2.2,y*11.,q.z*2.2)))*smoothstep(-.1,.5,f1); c=c*(1.+f1*.10+f2*.07)+vec3(.9,.95,1.)*na*.13; }
 else if(uKind<4.5){ float a=fbm(q*3.),b=fbm(q*9.+a*2.),z=fin(q,20.,px); c=mix(uB,uA,b+z*.3)*(1.+z*.5); float sea=smoothstep(.05,.62,p.x+(a-.5)*.75+z*.05); vec3 w=q+(vec3(noise(q*5.),noise(q*5.+3.),noise(q*5.+8.))-.5)*.2+(vec3(noise(q*17.),noise(q*17.+3.),noise(q*17.+8.))-.5)*.05+(vec3(noise(q*53.),noise(q*53.+3.),noise(q*53.+8.))-.5)*.016;
  /** Croûte refroidie en plaques, lave entre elles : on redescend d'échelle en s'approchant. */
  float vf=clamp(1./(px*70.),4.,900.),e=log2(vf),e0=floor(e),k=smoothstep(.3,.7,e-e0); float pl=0.; if(k<.99)pl+=(1.-k)*granule(w*exp2(e0)); if(k>.01)pl+=k*granule(w*exp2(e0+1.)); float gros=granule(w*5.); float joint=1.-smoothstep(.12,.55,pl),jg=(1.-smoothstep(.1,.42,gros))*smoothstep(.3,.62,noise(q*7.+4.));
  float br=b+z*.5; float ch=sea*(.10+.30*a+.42*br*br)+sea*joint*(.10+.16*a)+jg*(.14+.30*smoothstep(-.7,.6,p.x))*(1.-sea*.5)+joint*jg*.12-(1.-sea)*.06; em=braise(ch*(1.+z*.7))*mix(vec3(1.),uD*1.25,.2)*mix(.45+.55*smoothstep(.3,.7,b+z*.4),1.,max(joint*.7,1.-sea)); c*=1.-.85*sea; gr=pente(q,px,.3)*(1.-sea*.8); }
 else { float a=fbm(q*2.8),b=fbm(q*10.),z=fin(q,30.,px); c=mix(uB,uA,smoothstep(.25,.62,a*.7+b*.35+z*.1)); c=mix(c,uD,smoothstep(.5,.75,b+z*.15)*.7)*(1.+z*.22); float f=abs(noise(q*4.+a*1.5)-.5)*2.,g=abs(noise(q*9.+b)-.5)*2.; float li=smoothstep(.07,.0,f)+smoothstep(.06,.0,g)*.6; float fq=31.; for(int i=0;i<4;i++){ float vu=smoothstep(.2,.04,px*fq); if(vu<=0.)break; li+=smoothstep(.07,0.,abs(noise(q*fq+a*3.+float(i)*7.)-.5)*2.)*vu*.55; fq*=2.7; } c=mix(c,vec3(.52,.4,.36),min(li,1.)*.45); gr=pente(q,px,.18)*.8; }
 if(dot(gr,gr)>1e-8){ vec3 gl=transpose(M)*gr; gl-=p*dot(gl,p); nn=normalize(n+mat3(modelMatrix)*gl/length(modelMatrix[0].xyz)*.42); }
 float l=max(dot(nn,uSun),0.)*smoothstep(-.03,.07,d1)*om; float l2=uW2*max(dot(nn,uS2),0.);
 float fr=pow(1.-max(dot(n,v),0.),3.); vec3 o=c*uLight*(l*1.22+l2)+uLight*sp+em+uRim*fr*smoothstep(-.25,.5,d1); gl_FragColor=vec4(pow(max(o,0.),vec3(.86)),1.); }`;
/** Engins : peinture, métal et feuilles dorées, éclairés par le Soleil et par la planète voisine. */
/** Engins : isolant doré froissé, cellules solaires, métal, miroirs. Le Soleil projette de vraies ombres. */
export const enginV = `attribute vec4 aC; attribute float aM; varying vec4 vC; varying float vM; varying vec3 vN,vP,vL,vK; void main(){ vC=aC; vM=aM; vL=position; vK=normal; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const enginF = `${BRUIT}${FINITION}
precision highp float; uniform vec3 uSun,uDown,uGlow,uSl,uLd; uniform vec4 uLp; uniform float uBi; uniform float uLit,uAmb,uOk; uniform sampler2D uOmbre; uniform mat4 uOM,uMo; varying vec4 vC; varying float vM; varying vec3 vN,vP,vL,vK;
float jour(vec3 q,float ndl){ if(uOk<.5)return 1.; vec4 s=uOM*vec4(q,1.); vec3 c=s.xyz*.5+.5; if(c.x<0.||c.y<0.||c.x>1.||c.y>1.)return 1.; float b=mix(.0045,.0012,clamp(ndl,0.,1.))*(uBi>0.?uBi:1.),o=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)o+=step(c.z-b,textureLod(uOmbre,c.xy+vec2(x,y)/1400.,0.).r); return o/9.; }
float trait(float x,float w){ float f=abs(fract(x)-.5); float a=fwidth(x); return smoothstep(.5-w-a,.5-w+a,f)*clamp(1.4-a*2.2,0.,1.); }
vec3 ciel(vec3 r,float rug){ float s=max(dot(r,uSun),0.); vec3 c=vec3(.035,.04,.055)+vec3(.62,.68,.8)*uAmb*(.55+.45*r.y+.8*pow(1.-abs(r.y+.25*r.x),5.)); c+=vec3(1.,.95,.86)*(pow(s,mix(900.,26.,rug))*mix(16.,1.6,rug)+pow(s,6.)*.16)*uLit; c+=uGlow*smoothstep(-.15,.75,dot(r,uDown))*1.5; return c; }
void main(){ vec3 v=normalize(cameraPosition-vP); vec3 no=vK; vec3 col=pow(vC.rgb,vec3(1.35)); float rug=.6,met=.15,sp=vC.a;
 float e=max(length(fwidth(vL)),1e-5),cou=courbure(vK,vL),use=smoothstep(14.,60.,cou)*smoothstep(.02,.004,e); vec3 a3=abs(vK); vec2 q=a3.y>.62?vL.xz:a3.x>.62?vL.zy:vL.xy; vec3 ta=normalize(a3.x>.62?vec3(0.,1.,0.)-no*no.y:vec3(1.,0.,0.)-no*no.x),tb=cross(no,ta); vec3 gr=vec3(noise(vL*29.),noise(vL*29.+4.),noise(vL*29.+8.))-.5;
 /* Isolant métallisé : facettes froissées à la main, coutures et bandes adhésives. */
 if(vM>.5&&vM<1.5){ vec2 qf=a3.y>.62?vL.zx:a3.x>.62?vL.yz:vL.xy; vec3 fe=feuille(qf,.085,e); no=normalize(no+(ta*fe.x+tb*fe.y)*.95+(vec3(noise(vL*7.),noise(vL*7.+3.),noise(vL*7.+7.))-.5)*.45); float bande=trait(q.x*3.1+.2,.02)*smoothstep(.02,.006,e); col*=.80+.25*fe.z+.25*noise(vL*9.); col=mix(col,col*1.25+.02,bande*.5); met=.94; rug=.16; }
 /* Cellules solaires : chaque cellule a sa nuance et son léger voile d'inclinaison, entre des grilles d'argent très fines. */
 else if(vM>1.5&&vM<2.5){ vec2 k=q*30.,c=floor(k),f=fract(k); float gx=trait(k.x+.5,.028),gy=trait(k.y+.5,.028),bus=trait(k.x*3.+.5,.05)*.5,fin=trait(k.y*14.,.10)*.22; vec2 co=min(f,1.-f); float coin=smoothstep(.10,.13,co.x+co.y); float h=ha(c); col*=.62+.62*h; col=mix(col,col.bgr*vec3(.6,.8,1.),.12*ha(c+7.)); col=mix(col*.35+vec3(.02),col,coin); col=mix(col,vec3(.42,.44,.48),clamp(max(gx,gy)*.55+bus+fin,0.,1.)*.75); no=normalize(no+(ta*(ha(c+3.)-.5)+tb*(ha(c+5.)-.5))*.045); met=.55; rug=.10; sp=max(sp,.8); }
 else if(vM>2.5&&vM<3.5){ float ox=noise(vL*9.)*.65+noise(vL*37.)*.35,ra=rayures(q,e*.5); col*=.62+.42*ox+.12*noise(vL*vec3(90.,11.,90.)); col=mix(col,col*1.5+.05,max(use*.45,ra*.4)); no=normalize(no+gr*.12); met=.82; rug=.26+.30*ox; }
 /* Antenne : réflecteur en panneaux, à peine ondulé, taché par le vide et les ultraviolets. */
 else if(vM>3.5&&vM<4.5){ float r=length(vL.xy),an=atan(vL.y,vL.x); float t=max(trait(r*5.,.007),trait(an*12./6.2831853,.004*step(.12,r))); float ox=noise(vL*5.)*.6+noise(vL*23.)*.4; col*=(.80+.26*ox)*(1.-.30*t); vec2 w=vec2(r,an*r)*210.; col*=1.-.10*smoothstep(.006,.0015,e)*(.5+.5*sin(w.x)*sin(w.y)); no=normalize(no+gr*.05+(vec3(noise(vL*6.),noise(vL*6.+4.),noise(vL*6.+8.))-.5)*.05); met=.12; rug=.55; }
 else if(vM>4.5&&vM<5.5){ no=normalize(no+(vec3(noise(vL*3.),noise(vL*3.+4.),noise(vL*3.+8.))-.5)*.012); met=1.; rug=.05; }
 /* Maille : à jour de près, à demi pleine de loin. */
 else if(vM>10.5&&vM<11.5){ vec4 k=maille(vL.xy*110.,.22); float fin=smoothstep(.0048,.0018,e); if(fin>.05&&k.w<.45*fin) discard; no=normalize(no+vec3(k.xy*.45*fin,0.)); col*=mix(.80,.72+.45*k.z,fin); met=.85; rug=.30; }
 else if(vM>13.5&&vM<14.95){ float vv=(vM-14.)/.9; vec4 k=maille(vec2(vC.a+vv*22.,vC.a-vv*22.),.17); float fin=smoothstep(.0085,.0035,e); if(fin>.02&&k.w<.5*fin) discard; col*=mix(.5,.62+.55*k.z,fin); met=.75; rug=.4; sp=.4; }
 else if(vM>14.95&&vM<15.5||vM>16.5&&vM<17.5){ float ox=noise(vL*7.)*.65+noise(vL*29.)*.35,ra=rayures(q,e); col*=.62+.60*ox; col=mix(col,col*1.5+.05,max(use*.45,ra*.5)); no=normalize(no+gr*.14); met=.7; rug=.30+.3*ox; }
 else if(vM>15.5&&vM<16.5){ col*=.78+.40*noise(vL*11.); no=normalize(no+gr*.12); met=0.; rug=.85; sp*=.4; }
 else if(vM>11.5&&vM<13.5){ col*=.94+.1*noise(vL*5.); met=.12; rug=.22; }
 else if(vM>8.5&&vM<9.5){ float w=noise(vL*vec3(2.1,1.,7.)),w2=noise(vL*vec3(6.,1.,17.)+3.),w3=noise(vL*vec3(19.,1.,41.)+5.); no=normalize(no+vec3(w-.5+.4*(w3-.5),0.,w2-.5+.5*(w3-.5))*vec3(.16,0.,.24)); float j=max(trait(vL.x*5.+.5,.005),trait(vL.z*9.+.5,.004)*.6); col*=(.90+.16*w)*(1.-.22*j); met=.88; rug=.24; }
 /* Toile et housse cousue : plis francs, trame, coutures. */
 else if(vM>6.5){ float j=max(trait(q.x*6.+.3,.010),trait(q.y*5.+.1,.010))*step(9.5,vM); vec2 w=q*300.; col*=(.80+.30*noise(vL*13.))*(1.-.25*j)*(1.+.06*sin(w.x)*sin(w.y)*smoothstep(.003,.001,e)); no=normalize(no+(vec3(noise(vL*9.),noise(vL*9.+4.),noise(vL*9.+8.))-.5)*.5+gr*.22); met=0.; rug=.95; sp=0.; }
 /* Peinture : raccords de tôle et rivets sur les panneaux plats seulement, éclats sur les arêtes. */
 else { float plat=1.-smoothstep(5.,9.,cou); float t=max(trait(q.x*7.+.2,.005),trait(q.y*8.3+.4,.005))*plat; vec2 k=vec2(fract(q.x*7.+.2)-.5,fract(q.y*8.3+.4)-.5),b=(fract(q*62.)-.5)/62.; float riv=max(step(.455,abs(k.x))*step(abs(k.x),.482),step(.45,abs(k.y))*step(abs(k.y),.478))*smoothstep(.0024,.0014,length(b))*smoothstep(.0022,.0007,e)*plat; float ox=noise(vL*6.)*.6+noise(vL*31.)*.4,ra=rayures(q,e); col*=(.78+.36*ox)*(1.-.24*t)*mix(1.,.95+.1*noise(floor(vec3(q*vec2(7.,8.3)+vec2(.7,.9),a3.y))*5.1),plat); col=mix(col,col*1.3+.02,riv*.8); col=mix(col,mix(col*1.4,vec3(.35),.4),max(use*.4,ra*.3)); no=normalize(no+gr*.10); rug=.42+.3*ox; }
 vec3 n=normalize(mat3(uMo)*no); if(!gl_FrontFacing)n=-n; vec3 ng=normalize(vN); if(!gl_FrontFacing)ng=-ng;
 float ndl=dot(n,uSun); float o=jour(vL+(gl_FrontFacing?vK:-vK)*.004,abs(dot(ng,uSun))); float l=max(ndl,0.)*smoothstep(-.05,.08,dot(ng,uSun))*uLit*o;
 vec3 r=reflect(-v,n); float fr=pow(1.-max(dot(n,v),0.),5.); vec3 F=mix(vec3(.04),col*1.1,met); F+=(1.-F)*fr*(1.-rug*.7);
 vec3 en=ciel(r,rug); float cs=max(dot(r,uSun),0.); en=mix(en,en*mix(.22,1.,o),smoothstep(.2,.8,cs));
 vec3 d=col*(1.-met*.72); vec3 c=d*(uAmb*(.55+.3*n.y+.75*max(dot(n,v),0.))+l*.98+uGlow*max(dot(n,uDown)*.7+.3,0.)); c+=en*F*(.55+sp*.9); if(uLp.w>0.){ vec3 q=vP-uLp.xyz; float r2=dot(q,q); vec3 w=q/sqrt(r2); float k=smoothstep(.78,.97,dot(w,uLd))*uLp.w*1.5/(1.+r2*.16); c+=col*k*max(dot(n,-w),0.)*vec3(1.,.97,.9)+F*k*.25; } gl_FragColor=vec4(pow(max(c,0.),vec3(.9)),1.); }`;
/** Profondeur vue du Soleil, pour les ombres des engins. */
export const ombreV = `varying float vZ; void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); vZ=gl_Position.z/gl_Position.w*.5+.5; }`;
export const profF = `varying float vZ; void main(){ gl_FragColor=vec4(vZ,0.,0.,1.); }`;
/** Zone habitable : un anneau de lumière douce dans le plan des orbites. */
export const zoneF = `uniform float uIn,uFade; varying vec2 vQ; varying vec3 vP; void main(){ float r=length(vQ); float k=(r-uIn)/(1.-uIn); if(k<0.||k>1.)discard; float e=smoothstep(0.,.12,k)*smoothstep(1.,.75,k); float b=smoothstep(.03,.0,k)+smoothstep(.98,1.,k); gl_FragColor=vec4(vec3(.16,.72,.5)*(e*.2+b*.28)*uFade,1.); }`;
