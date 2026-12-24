/** Programmes graphiques de l'Univers en 3D. Toutes les distances sont divisées par la largeur de vue, donc aucune n'explose. */
const BRUIT = `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}`;
export const etoilesV = `
attribute float aM; attribute vec3 aC; uniform vec3 uOff,uCam; uniform float uK,uPx,uFade,uH; varying vec3 vC; varying float vA;
void main(){ vec3 q=position+uOff; float d=max(length(q-uCam),1e-7);
 float m=aM+5.*log(d/32.6156)/2.302585; float f=pow(10.,-.4*(m-5.6-uH));
 float s=1.25+1.5*log(1.+f*.9); gl_PointSize=min(s,9.)*uPx; vA=clamp(sqrt(f)*.95+.05,0.,1.)*uFade; vC=aC;
 gl_Position=projectionMatrix*viewMatrix*vec4(q*uK,1.); if(uFade<.003)gl_Position=vec4(2.,2.,2.,1.); }`;
export const pointF = `
varying vec3 vC; varying float vA;
void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,r); gl_FragColor=vec4(mix(vC,vec3(1.),smoothstep(.5,0.,r)*.55)*vA*a,1.); }`;
/** Voie lactée : grains et nuages, taille en années-lumière. */
export const lacteeV = `
attribute float aS; attribute vec3 aC; attribute float aL; uniform vec3 uOff,uCam; uniform float uK,uPx,uFade,uH; varying vec3 vC; varying float vA;
void main(){ vec3 q=position+uOff; float d=max(length(q-uCam),1.); float px=aS/d*uH; gl_PointSize=clamp(px,1.,220.)*uPx;
 vA=aL*uFade*min(1.,px*px*.6+.12)*smoothstep(5.,16.,d/aS); vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4(q*uK,1.); }`;
/** Le vrai ciel vu de la Terre : panorama de l'ESO, en coordonnées galactiques. */
export const cielV = `varying vec3 vN; void main(){ vN=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.); gl_Position=p; }`;
export const cielF = `
uniform sampler2D uMap; uniform float uFade; uniform vec3 uA,uB,uC; varying vec3 vN;
void main(){ vec3 n=normalize(vN); vec3 g=vec3(dot(n,uA),dot(n,uB),dot(n,uC)); vec2 q=vec2(.5-atan(g.y,g.x)/6.2831853,.5+asin(clamp(g.z,-1.,1.))/3.14159265); vec3 c=texture2D(uMap,q).rgb; gl_FragColor=vec4(max(c-.035,0.)*uFade,1.); }`;
/** Carte de la Voie lactée vue du dessus, plus discrète quand on la regarde par la tranche. */
export const carteV = `attribute vec2 aU; uniform vec3 uOff; uniform float uK; varying vec2 vQ; varying vec3 vP; void main(){ vQ=aU; vP=(position+uOff)*uK; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const carteF = `
uniform sampler2D uMap; uniform float uFade; uniform vec3 uC; varying vec2 vQ; varying vec3 vP;
void main(){ float k=abs(dot(normalize(cameraPosition-vP),uC)); float r=length(vQ-.5)*2.; vec3 c=texture2D(uMap,vQ).rgb; gl_FragColor=vec4(c*c*1.5*uFade*smoothstep(.04,.5,k)*smoothstep(1.,.72,r),1.); }`;
export const nuageF = `
varying vec3 vC; varying float vA;
void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*vA*exp(-r*r*3.2)*step(r,1.),1.); }`;
export const galaxiesV = `
attribute float aL; attribute vec3 aC; uniform vec3 uOff; uniform float uK,uPx,uFade; varying vec3 vC; varying float vA;
void main(){ gl_PointSize=(1.15+aL*aL*2.6)*uPx; vA=(.26+aL*.6)*uFade; vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4((position+uOff)*uK,1.); }`;
export const traitV = `uniform vec3 uOff; uniform float uK; void main(){ gl_Position=projectionMatrix*viewMatrix*vec4((position+uOff)*uK,1.); }`;
export const traitF = `uniform vec3 uC; uniform float uFade; void main(){ gl_FragColor=vec4(uC*uFade,1.); }`;
export const planeteV = `varying vec2 vU; varying vec3 vN,vP; void main(){ vU=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const planeteF = `
uniform sampler2D uMap,uNight,uCloud; uniform vec3 uSun,uRim,uTint; uniform float uEarth,uReady,uT,uRing,uR; uniform vec3 uC,uPole; varying vec2 vU; varying vec3 vN,vP;
void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vP); float l=dot(n,uSun); float day=smoothstep(-.06,.22,l);
 vec3 c=mix(uTint,texture2D(uMap,vU).rgb,uReady); vec3 o=c*max(l,0.)*1.18;
 if(uEarth>.5){ float k=texture2D(uCloud,vec2(vU.x-uT*.0004,vU.y)).r; vec3 sea=c; float w=smoothstep(.02,.16,c.b-c.r*1.05); vec3 h=normalize(uSun+v); float sp=pow(max(dot(n,h),0.),260.)*w*.42;
  o=mix(sea*1.1,vec3(1.),k*.9)*max(l,0.)*1.15+sp*day*(1.-k); vec3 ni=texture2D(uNight,vU).rgb; o+=ni*ni*vec3(1.5,1.2,.8)*(1.-day)*(1.-k*.7); }
 if(uRing>.5){ float t=-dot((vP-uC),uPole)/dot(uSun,uPole); if(t>0.){ float r=length(vP+uSun*t-uC)/uR; float s=smoothstep(1.24,1.3,r)*smoothstep(2.28,2.24,r)*(1.-.75*smoothstep(1.94,1.96,r)*smoothstep(2.04,2.02,r)); o*=1.-s*.62; } }
 float f=pow(1.-max(dot(n,v),0.),3.2); o+=uRim*f*smoothstep(-.25,.5,l); gl_FragColor=vec4(pow(o,vec3(.88)),1.); }`;
export const airF = `
uniform vec3 uSun,uRim; varying vec3 vN,vP; varying vec2 vU;
void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vP); float g=pow(clamp(dot(-n,v)*3.1,0.,1.),2.4); gl_FragColor=vec4(uRim*g*smoothstep(-.35,.45,dot(n,uSun))*.9,1.); }`;
export const anneauV = `varying vec3 vP; varying vec2 vQ; void main(){ vQ=position.xy; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const anneauF = `
uniform sampler2D uMap; uniform vec3 uSun,uC; uniform float uR,uReady; varying vec3 vP; varying vec2 vQ;
void main(){ float r=length(vQ); vec4 t=texture2D(uMap,vec2(clamp((r-1.239)/(2.27-1.239),0.,1.),.5)); if(r<1.239||r>2.27)discard;
 vec3 d=normalize(vP-cameraPosition); vec3 oc=cameraPosition-uC; float b=dot(oc,d),c=dot(oc,oc)-uR*uR,h=b*b-c; if(h>0.&&(-b-sqrt(h))<length(vP-cameraPosition)&&-b-sqrt(h)>0.)discard;
 vec3 p=vP-uC; float s=dot(p,uSun); float q=length(p-uSun*s); float sh=s<0.?smoothstep(uR*.98,uR*1.02,q):1.; gl_FragColor=vec4(t.rgb*(.12+.95*sh),t.a*uReady); }`;
export const soleilF = `${BRUIT}
uniform vec3 uC; uniform float uT,uCool; varying vec3 vN,vP; varying vec2 vU;
void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vP); float mu=max(dot(n,v),0.); float g=fbm(n*mix(34.,5.,uCool)+vec3(0.,uT*.05,uT*.03)); float s=fbm(n*mix(5.,2.2,uCool)-uT*.012);
 float spot=smoothstep(.34,.2,s); vec3 c=uC*(.62+.75*g)*(1.-spot*.5); c=mix(c,uC*uC*1.1,(1.-mu)*.75); gl_FragColor=vec4(c*(.35+.95*pow(mu,.5)),1.); }`;
export const quadV = `varying vec2 vQ; uniform float uS; void main(){ vQ=position.xy; vec4 c=viewMatrix*vec4(modelMatrix[3].xyz,1.); c.xy+=position.xy*uS; gl_Position=projectionMatrix*c; }`;
export const haloF = `uniform vec3 uC; uniform float uI,uE; varying vec2 vQ; void main(){ float r=length(vQ); float e=max(r-uE,0.)/(1.-uE); float a=pow(max(1.-r,0.),2.)*(.035/(e*e+.035)+.1); gl_FragColor=vec4(uC*a*uI,1.); }`;
export const imageF = `
uniform sampler2D uMap; uniform float uFade; uniform vec2 uAsp; varying vec2 vQ;
void main(){ vec2 q=vQ/uAsp; if(abs(q.x)>1.||abs(q.y)>1.)discard; vec3 c=texture2D(uMap,q*.5+.5).rgb; float m=smoothstep(1.,.55,length(q)*.92)*smoothstep(1.,.8,max(abs(q.x),abs(q.y))); gl_FragColor=vec4(c*m*uFade,1.); }`;
export const disqueF = `
uniform sampler2D uMap; uniform float uFade; uniform vec3 uD; varying vec2 vQ;
void main(){ float r=length(vQ); if(r>1.)discard; vec2 t=vec2(uD.x+vQ.x*uD.z,1.-uD.y+vQ.y*uD.z*uFade); vec3 c=texture2D(uMap,t).rgb; gl_FragColor=vec4(c,smoothstep(1.,.985,r)); }`;
export const fondF = `
uniform sampler2D uMap; uniform float uFade; varying vec3 vN;
void main(){ vec3 n=normalize(vN); float la=asin(clamp(n.y,-1.,1.)),lo=atan(-n.z,n.x); float t=la; for(int i=0;i<4;i++)t-=(2.*t+sin(2.*t)-3.14159265*sin(la))/(2.+2.*cos(2.*t)+1e-4);
 vec2 q=vec2(lo/3.14159265*cos(t),sin(t)); gl_FragColor=vec4(texture2D(uMap,q*vec2(.495,.49)+.5).rgb*uFade,1.); }`;
/** Trou noir : chaque rayon lumineux est suivi dans l'espace courbé de Schwarzschild. */
export const trouV = `varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=vec4(position.xy,0.,1.); }`;
export const trouF = `${BRUIT}
precision highp float; varying vec2 vQ; uniform vec3 uCam,uX,uY,uZ; uniform vec2 uF; uniform float uT,uHot,uBlue,uReal,uFade; uniform samplerCube uSky;
vec3 sky(vec3 d){ if(uReal>.5)return textureCube(uSky,d).rgb; vec3 s=vec3(0.); for(int i=0;i<2;i++){ float z=i==0?58.:120.; vec3 p=d*z,c=floor(p)+.5; float h=hash(c); if(h>.955){ vec3 o=vec3(hash(c+3.),hash(c+5.),hash(c+9.))-.5; float r=length(p-c-o*.7); s+=mix(vec3(1.,.82,.62),vec3(.7,.82,1.),hash(c+1.))*smoothstep(.17,0.,r)*(h-.94)*14.; } } return s; }
vec4 disk(vec3 p,vec3 d){ float r=length(p.xz); if(r<3.||r>13.5)return vec4(0.); float x=(r-3.)/10.5; float w=.7/pow(r,1.5); float a=atan(p.z,p.x)+uT*w*3.;
 float t=fbm(vec3(cos(a)*r*.9,r*3.2,sin(a)*r*.9)); float e=pow(3./r,2.1)*(1.-sqrt(3./(r+.02)))*9.; vec3 dir=normalize(vec3(-p.z,0.,p.x)); float v=sqrt(.5/(r-1.)); float g=sqrt(max(1.-1.5/r,.02))/(1.+v*dot(dir,d));
 float b=e*pow(g,3.)*(.35+1.15*t); float T=clamp(pow(3./r,.75)*g+uBlue*.55,0.,2.); vec3 c=mix(vec3(1.,.33,.08),vec3(1.,.78,.5),smoothstep(.25,.8,T)); c=mix(c,vec3(.82,.9,1.),smoothstep(.8,1.55,T));
 float al=smoothstep(0.,.06,x)*smoothstep(1.,.55,x)*(.45+.55*t); return vec4(c*b*uHot*1.7,clamp(al*1.15,0.,1.)*step(.01,uHot)); }
void main(){ vec3 d=normalize(uX*vQ.x*uF.x+uY*vQ.y*uF.y-uZ); vec3 p=uCam; float R=length(p); if(R>32.){ float b=dot(p,d),q=b*b-R*R+1024.; if(q<0.){ gl_FragColor=vec4(sky(normalize(d-1.*(p-d*b)*2./max(dot(p-d*b,p-d*b),1.)/1.))*uFade,1.); return; } p+=d*(-b-sqrt(q)); }
 vec3 L0=cross(p,d); float h2=dot(L0,L0); vec3 col=vec3(0.); float al=1.; bool fell=false;
 for(int i=0;i<170;i++){ float r=length(p); if(r<1.01){fell=true;break;} if(r>33.&&dot(p,d)>0.)break; float dt=clamp((r-.9)*.16,.03,1.6); if(abs(p.y)<dt*1.5&&r<15.)dt=min(dt,max(.05,abs(p.y)*.6+.05));
  vec3 a=-1.5*h2*p/pow(r,5.); d+=a*dt*.5; vec3 q=p+d*dt; float r2=length(q); d+=-1.5*h2*q/pow(max(r2,.6),5.)*dt*.5;
  if(p.y*q.y<0.){ vec3 m=mix(p,q,p.y/(p.y-q.y)); vec4 k=disk(m,normalize(d)); col+=al*k.rgb*k.a; al*=1.-k.a; if(al<.02)break; } p=q; }
 if(!fell)col+=al*sky(normalize(d)); col=1.-exp(-col*1.25); gl_FragColor=vec4(pow(col,vec3(.86))*uFade,1.); }`;
export const copieF = `uniform sampler2D uMap; varying vec2 vQ; void main(){ gl_FragColor=vec4(texture2D(uMap,vQ*.5+.5).rgb,1.); }`;
