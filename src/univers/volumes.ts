import * as T from 'three';
import { PHOTO } from '../lib/photos';
import { AL } from '../lib/astres';
import { cotes, pixels } from './images';
import type { Lieu } from './lieux';

/**
 * Nébuleuses, amas et galaxies en vrai volume : on peut en faire le tour et voler dedans.
 * La photo sert de projecteur. Vue de la Terre, l'image est exacte ; ailleurs, sa lumière est répartie en profondeur.
 * Les étoiles de la photo sont repérées une à une et placées dans l'espace.
 */
type V = [number, number, number];
/** gaz : nuage. bulle : coquille soufflée par une étoile mourante. disque : galaxie. amas et boule : étoiles seules. ellip : galaxie ronde. champ : un groupe de galaxies, chacune à sa profondeur. */
export type Volume = { sorte: 'gaz' | 'bulle' | 'disque' | 'amas' | 'boule' | 'ellip' | 'champ'; /** Disque : inclinaison, angle du grand axe sur la photo, en degrés. */ incl?: number; angle?: number; /** Rayon du disque, en demi-largeurs de photo. */ bord?: number; bulbe?: number; coeur?: [number, number]; /** Galaxie ronde : aplatissement de 0 à 7, et 1 pour une naine sans cœur brillant. */ plat?: number; doux?: number };
const E = 2.16;
const D2 = Math.PI / 180;

export const volV = `varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=vec4(position.xy,0.,1.); }`;
export const volF = `
precision highp float; precision highp sampler3D;
uniform sampler2D uMap; uniform sampler3D uBruit; uniform vec3 uCam,uX,uY,uZ,uBg,uAxe,uTon; uniform vec2 uF,uAsp,uCoeur; uniform float uPas,uDans,uMode,uAplat,uDoux,uTaille,uGraine,uFade,uT,uBord,uBulbe,uEpais,uGain; varying vec2 vQ;
uniform vec3 uProj,uRev; uniform vec2 uTourne,uNet;
vec2 uvDe(vec3 p){ return (uProj.xy+(p.xy-uProj.xy)*uProj.z/max(uProj.z-p.z,.05))/uAsp; }
/* Galaxie penchée vue d'ailleurs que de la Terre : les étoiles de premier plan de la photo, étalées sur le disque, y feraient de longues traînées. On les ramène à leur entourage. */
float traine=0.;
vec3 photo(vec2 q,float lod){ vec3 c=max(textureLod(uMap,clamp(q,-.985,.985)*.5+.5,lod).rgb-uBg,0.)/(1.-uBg); float l=dot(c,vec3(.3,.5,.2)); vec2 e=smoothstep(vec2(1.05),vec2(.84),abs(q)); if(uMode>1.5&&uMode<2.5)e=vec2(smoothstep(1.03,.8,pow(dot(q*q*q,q*q*q),1./6.)),1.); float vif=1.14; if(uMode<2.5){ float b=dot(max(textureLod(uMap,clamp(q,-.985,.985)*.5+.5,max(lod,log2(uTaille)-4.6)).rgb-uBg,0.),vec3(.3,.5,.2)); float f=uMode>1.5?.8*smoothstep(.38,.95,b):smoothstep(.3,.85,b); c*=mix(uMode>1.5?pow(clamp(l/max(b,.05),.35,2.4),.55):1.,.62*pow(clamp(l/max(b,.05),.2,1.6),.8),f); l=dot(c,vec3(.3,.5,.2)); float hc=max(c.r,max(c.g,c.b)); vif=(uMode>1.5?mix(1.36,.86,smoothstep(.35,.8,(hc-min(c.r,min(c.g,c.b)))/max(hc,.02))):1.14)+f*1.; if(traine>.01){ vec3 a=max(textureLod(uMap,clamp(q,-.985,.985)*.5+.5,max(lod,log2(uTaille)-5.6)).rgb-uBg,0.); float ma=dot(a,vec3(.3,.5,.2)); c*=mix(1.,min(1.,(ma*1.08+.006)/max(dot(c,vec3(.3,.5,.2)),.004)),traine); l=dot(c,vec3(.3,.5,.2)); } if(uNet.y>0.)c*=smoothstep(uNet.y*.4,uNet.y*2.2,b); e*=mix(1.,smoothstep(1.04,.74,length(q)),uNet.x); } { vec2 k=abs(vec2(q.x*uTourne.x+q.y*uTourne.y,q.y*uTourne.x-q.x*uTourne.y)); k*=k; e*=smoothstep(1.03,.74,sqrt(sqrt(dot(k,k)))); } return max(mix(vec3(l),c,vif),0.)*uGain*mix(1.,e.x*e.y,step(uMode,2.5)); }
const mat3 TR=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
/* Deux fois TR font un demi-tour : la grille du bruit redevenait parallèle à l'écran et traçait des bandes verticales. TS casse cet alignement. */
const mat3 TS=mat3(.667,-.667,.333,.667,.333,-.667,.333,.667,.667);
float bruit(vec3 p){ return texture(uBruit,p).r; }
void main(){
 vec3 d=normalize(uX*vQ.x*uF.x+uY*vQ.y*uF.y-uZ); vec3 o=uCam; float t0,t1; vec3 col=vec3(0.); float T=1.;
 vec3 B=vec3(uAsp*1.12,uMode>1.5?uBord:.82); if(uRev.z>0.&&uMode<1.5){ float g=max(uAsp.x,.82)*1.12; B=vec3(max(uAsp.x*1.12,abs(uRev.x)*1.2),uAsp.y*1.12,mix(.82,g,1.-smoothstep(.915,.975,normalize(uCam).z))); }
 { vec3 iv=1./d; vec3 a=(-B-o)*iv,b=(B-o)*iv; vec3 mi=min(a,b),ma=max(a,b); t0=max(max(mi.x,mi.y),max(mi.z,0.)); t1=min(ma.x,min(ma.y,ma.z)); }
 float H=uEpais; float dn=dot(d,uAxe),on=dot(o,uAxe);
 if(uMode>2.5)t1=-1.; else if(uMode>1.5){ float h=H*2.6; if(abs(dn)>1e-4){ float a=(-h-on)/dn,b=(h-on)/dn; t0=max(t0,min(a,b)); t1=min(t1,max(a,b)); } else if(abs(on)>h) t1=-1.; }
 // Photo prise presque de profil : vue d'ailleurs, la lumière suit le profil du grand axe, et la photo ne donne plus que les détails.
 float cote=uMode>1.5&&uMode<2.5?smoothstep(.5,.3,abs(uAxe.z))*smoothstep(.985,.86,abs(dot(normalize(uCam),vec3(0.,0.,1.)))):0.;
 float biais=1.-smoothstep(.8,.97,abs(normalize(uCam).z)); traine=uMode>1.5&&uMode<2.5?smoothstep(.72,.5,abs(uAxe.z))*max(smoothstep(.99,.93,abs(normalize(uCam).z)),smoothstep(4.2,2.6,length(uCam)/uBord)):0.;
 // Nébuleuse vue de côté : la photo tourne autour de l'axe du nuage. La matière proche du plan qui fait face à l'œil porte l'image.
 vec3 nc=normalize(uCam); vec2 ax=uRev.z>.2?normalize(vec2(-nc.y,nc.x)+1e-5):uRev.xy,pe=vec2(ax.y,-ax.x); vec2 o2=vec2(dot(o.xy,pe),o.z),d2=vec2(dot(d.xy,pe),d.z); float dl=max(length(d2),1e-3),tc=-dot(o2,d2)/(dl*dl); float face=smoothstep(.45,.9,length(vec2(dot(nc.xy,pe),nc.z))); float rev=uMode<1.5&&uRev.z>0.?(1.-smoothstep(.915,.975,nc.z))*(1.-smoothstep(.1,.7,uDans)):0.;
 float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 if(t1>t0){
  // De côté, toute la matière utile tient dans une tranche : on n'y met que les pas nécessaires.
  float large=mix(3.,.5,face)/dl; int M0=int(float(PAS)*(uPas>0.?uPas:1.)+.5),M=M0; if(rev>.985){ t0=max(t0,tc-large); t1=min(t1,tc+large); M=int(float(M0)*mix(1.,.62,face)); }
  const int N=PAS; float dt=max(t1-t0,0.)/float(M);
  // Vue de loin et de face, les couleurs se lisent dans le plan du disque : l'image reste nette sous tous les angles.
  float tp=abs(dn)>1e-3?-on/dn:-1.; vec3 plan=o+d*max(tp,0.); float net=uMode>1.5&&tp>0.?.86*smoothstep(.1,.36,abs(dn)):0.;
  vec2 ua=uvDe(o+d*t0),ub=uvDe(o+d*t1); float glisse=length((ub-ua)*vec2(uTaille,uTaille))*.5*(1.-net);
  // Dedans, le long de la ligne qui va vers la Terre, la photo ne défile plus : sans ce plancher, on y verrait un rond net au milieu du flou.
  glisse=length(vec2(glisse,170.*smoothstep(.68,1.,uDans)*step(uMode,1.5)));
  // De près, la photo n'a plus assez de points : poussière et trouées sont ajoutées à chaque échelle, dans le plan du disque.
  vec3 fin=vec3(1.); if(net>.05){ float pas=tp*uF.y*.0022/max(abs(dn),.2),tx=2.2/uTaille; float g=clamp(log2(tx/max(pas,1e-6))*.42+.35,0.,1.)*net*smoothstep(.02,.42,tp); if(g>.01){ vec3 z=TR*plan; vec3 zw=z+(vec3(bruit(z*5.1+.3),bruit(z.zxy*5.7+.6),bruit(z.yzx*6.3+.1))-.5)*.16; float s0=0.,am=.5,k=7.; for(int j=0;j<5;j++){ float w=smoothstep(.9,.25,pas*k*7.); float nb=bruit(zw*k+uGraine*float(j+1)); s0+=am*w*mix(1.6*(nb-.5),1.-abs(2.*nb-1.)-.62,.42); am*=.72; k*=2.13; } fin=mix(vec3(1.),clamp(vec3(1.02,.98,.95)-vec3(.95,1.22,1.42)*s0*1.35,.14,1.9),g); } }
  float lod=clamp(log2(max(glisse*(uMode>1.5?.1:.26),.001)/7.),0.,uMode>1.5?4.:5.2);
  for(int i=0;i<N;i++){ if(i>=M||dt<=0.)break; float t=t0+dt*(float(i)+grain); vec3 p=o+d*t; if(p.z>uProj.z-.1)continue; vec2 q=uvDe(net>0.?mix(p,plan,net):p); if(abs(q.x)>1.35||abs(q.y)>1.35)continue; float de=0.; float proche=smoothstep(1.1,.05,t);
   if(uMode>1.5){ float h=abs(dot(p,uAxe)); vec2 c2=uCoeur*uAsp; vec3 k=p-vec3(c2,0.); k-=uAxe*dot(k,uAxe); float r=length(k)/uBord; if(r>1.15)continue; vec3 pr=TR*p; float n=bruit(pr*2.3+uGraine); pr+=(vec3(n,bruit(pr.zxy*1.13+.37),bruit(pr.yzx*1.71+.71))-.5)*vec3(.42,.5,.46); n=n*.6+.4*bruit(pr*3.7-uGraine); float m=bruit(TR*pr*9.7+uGraine*2.)*.62+bruit(pr*21.3-uGraine)*.38;
    float ep=H*(.55+.9*n); float g=exp(-pow(h/ep,2.)); de=g*smoothstep(1.14,.78,r+(n-.5)*.34)/ep*.565; de*=mix(1.,.35+1.5*smoothstep(.3,.75,m),.08+.62*proche+.3*biais*(1.-proche));
    float pous=exp(-pow(h/(ep*.32),2.))*smoothstep(.45,.7,n)*smoothstep(.12,.3,r)+exp(-pow(h/(ep*.2),2.))*.55*smoothstep(1.02,.7,r)*smoothstep(.1,.24,r)*(.6+.8*m); if(de<.004&&pous<.01)continue; vec3 c=photo(q,lod);
    if(uBulbe>0.&&length(uAxe.xy)>.2){ float rk=length(k),pd=length(k.xy); float w=max(smoothstep(uBulbe*1.7,uBulbe*.8,pd)*smoothstep(uBulbe*.9,uBulbe*1.8,rk),cote); if(w>.01){ vec2 mj=normalize(vec2(-uAxe.y,uAxe.x))*rk; float lb=log2(uTaille)-5.; vec3 pf=.5*(photo((c2+mj)/uAsp,max(lod,lb-1.))+photo((c2-mj)/uAsp,max(lod,lb-1.))); float dt2=clamp(dot(c,vec3(.33))/max(dot(photo(q,lb),vec3(.33)),.02),.3,1.9); vec3 br=vec3(1.); if(cote>.01&&uBulbe<.25){ vec3 ma=vec3(normalize(vec2(-uAxe.y,uAxe.x)),0.); float th=atan(dot(k,cross(uAxe,ma)),dot(k,ma)); float lr=log(max(r,.05)),a1=.5+.5*cos(2.*th-10.5*lr+(n-.5)*4.6+(m-.5)*2.); float t1=th-7.*lr+(n-.5)*1.5+(m-.5)*.9; vec2 e1=vec2(cos(t1),sin(t1)); float f1=bruit(vec3(e1*.55,lr*1.1)+uGraine),f2=bruit(vec3(e1.yx*1.3,lr*2.9)-uGraine),f3=bruit(vec3(e1*2.9,lr*7.)+uGraine*2.); float v=.72+.34*a1+1.1*(f1-.5)+1.1*(f2-.5)+.55*(f3-.5)+.7*(m-.5); v*=1.-.5*smoothstep(.56,.72,f2*.6+f3*.4)*(1.-a1); br=mix(vec3(1.),max(v,.16)*mix(vec3(1.09,.97,.84),vec3(.93,1.,1.08),clamp(a1*.7+f1*.5,0.,1.)),smoothstep(.12,.38,r)*cote); } c=mix(c,pf*mix(1.,dt2,smoothstep(0.,.25,r))*br,w); } }
    col+=T*c*fin*de*dt*max(abs(dn),.055)*1.5; T*=exp(-dt*pous*(3.5+5.*proche)*(1.-abs(dn))); }
   else { float el=length(p/vec3(uAsp*1.06,.8)); if(el>1.46)continue; vec3 w=p*vec3(1.,1.,1.05)+vec3(0.,0.,uT*.0012); float n0=bruit(TS*w*.55+uGraine),n1=bruit(TR*w*1.7+uGraine*1.7),n2=bruit(TS*(TR*w)*5.3-uGraine); float n3=proche>.01?bruit(TR*w*15.+uGraine*.3):.5;
    // Floue, la photo n'a plus que quelques points : chaque pas la lit un peu à côté, sinon leurs bords dessinent des lignes droites dans le gaz.
    vec2 jj=fract(vec2(grain,grain*1.618)+float(i)*vec2(.7548777,.5698403))-.5;
    if(rev>.01){ float s=mix(1.5,.13+.13*n0,face),off=(t-tc)*dl; float g=exp(-off*off/(s*s))*max(dl/(s*1.772),.7); if(g>.01){ vec2 k=vec2(dot(p.xy,pe),p.z); float r=mix(length(k),abs(k.x),smoothstep(.45,.95,abs(nc.z))); vec2 wa=(vec2(n1,n0)-.5)*uRev.z+(n2-.5)*.035; vec2 a=ax*(dot(p.xy,ax)+wa.y),b=pe*max(r+wa.x,0.); float m=.5+.5*k.x/max(length(k),1e-3); m=smoothstep(.12,.88,m+(n0-.5)*.5); vec3 c=vec3(0.); if(m>.01)c+=m*photo((a+b)/uAsp,0.); if(m<.99)c+=(1.-m)*photo((a-b)/uAsp,0.); g*=rev*(.62+.76*smoothstep(.25,.75,n1*.5+n2*.5))*smoothstep(1.16,.66,length(vec3(p.xy/uAsp,p.z/max(uAsp.x,.8)))+(n1-.5)*.62); col+=T*c*g*dt*1.5; T*=exp(-g*dt*.3*(1.-dot(c,vec3(.33)))); } if(rev>.985)continue; }
    float env=smoothstep(1.16,.62,el+(n1-.5)*.6)*(1.-rev); if(env<.004)continue;
    if(uMode<.5){ vec3 f=photo(q*.93+jj*72./uTaille,5.2); float l=clamp(dot(f,vec3(.5)),0.,1.); float z0=(bruit(TS*vec3(p.xy*.42,uGraine))-.5)*1.25+(l-.35)*.35; float s=.24+.2*n0; de=exp(-pow((p.z-z0)/s,2.))/(s*1.772); }
    else { float sh=length(p/vec3(uAsp*uBord,uBord*max(uAsp.x,uAsp.y))); de=(exp(-pow((sh-.72)/.26,2.))+.28*smoothstep(.8,.1,sh))*.95; }
    float e=n1*.55+n2*.33+n3*.12*(1.+proche); float er=smoothstep(.34,.66,e); de*=env*mix(.74+.52*er,er*er*2.6,.45+.55*max(proche,smoothstep(1.,3.2,lod)));
    float hors=smoothstep(.8,2.8,lod); if(hors>.01&&de>.004){ vec3 wf=w+(vec3(n1,n2,n0)-.5)*.62; float a=1.-abs(2.*bruit(TR*wf*2.7+.2)-1.),b=1.-abs(2.*bruit(TS*(TR*wf)*6.7+.6)-1.); a*=a; b*=b; float fi=a*a*(.55+.9*b)+b*b*.3; de*=mix(1.,.22+2.1*fi,hors); } if(de<.004)continue; q+=(vec2(n1,n2)-.5)*vec2(.62,.5)*smoothstep(.6,3.4,lod)+jj*exp2(lod)*2.2/uTaille*smoothstep(.8,2.,lod); vec3 c=photo(q,lod); col+=T*c*de*dt*mix(1.5,1.05,uDans); T*=exp(-de*dt*.3*(1.-dot(c,vec3(.33)))); }
   if(T<.02)break; }
 }
 if(uMode>1.5&&uMode<2.5)col*=mix(.3,1.,smoothstep(.1,1.6,length(o)/uBord));
 else if(uMode<1.5&&uDans>0.){ float l=dot(col,vec3(.3,.5,.2)); float l2=pow(l,1.45); /* dedans : les creux restent sombres, seuls les amas de gaz brillent, sans voile laiteux */ col=mix(col,mix(vec3(l),col,1.38)*(.07+1.12*l2/(l2+.5)),uDans*.88); }
 if(uBulbe>0.){ vec3 c=vec3(uCoeur*uAsp,0.)-o; float b=dot(c,d); vec3 m=c-d*max(b,0.); float an=dot(m,uAxe); float r2=(dot(m,m)+an*an*uAplat)/(uBulbe*uBulbe); col+=uTon*(b>0.?1.:exp(-dot(c,c)/(uBulbe*uBulbe)))*(uDoux<0.?.62*exp(-r2*2.2)+.95*exp(-r2*22.):mix(1.1/(1.+r2*240.)+.8/(1.+r2*30.)*smoothstep(4.6,1.,r2)+.2*exp(-r2*1.3),.46*exp(-r2*2.4)+.14/(1.+r2*60.),uDoux))*(uMode<2.5?mix(.24,1.,smoothstep(.15,1.7,length(o)/uBord)):1.); }
 { float m=max(col.r,max(col.g,col.b))+1e-4; float k=(1.-exp(-m*1.5))/m; col*=k; col=mix(col,vec3(dot(col,vec3(.33))),smoothstep(3.,9.,m)*.3); }
 col+=(grain-.5)/255.; gl_FragColor=vec4(max(col,0.)*uFade,1.); }`;
/** Étoiles : leur taille dépend de la distance, avec un cœur net et une légère lueur. */
const grainV = `
attribute vec3 aC; attribute float aS; uniform mat3 uBase; uniform vec3 uOff; uniform float uK,uPx,uFade,uG; uniform vec3 uProj; varying vec3 vC; varying float vA;
void main(){ vec3 q=uProj.z>0.?vec3(position.xy+(uProj.xy-position.xy)*position.z/uProj.z,position.z):position; vec3 w=uBase*q*uK+uOff; vec4 v=viewMatrix*vec4(w,1.); float dist=length(v.xyz)/uK; float px=aS*uG/max(dist,.004); float dedans=smoothstep(1.3,.25,length(uOff-cameraPosition)/uK); px*=1.-.34*dedans; float s=clamp(px,1.1,30.); vA=uFade*min(1.,px*px/(1.1*1.1))*smoothstep(.012,.075,dist)*(1.-.42*dedans); vC=aC; gl_PointSize=s*uPx; gl_Position=projectionMatrix*v; }`;
const grainF = `
varying vec3 vC; varying float vA;
void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.)discard; float a=exp(-r*r*5.5)*.9+smoothstep(.34,.0,r)*.7+exp(-r*r*70.)*1.1; gl_FragColor=vec4(mix(vC,vec3(1.),smoothstep(.35,0.,r)*.75)*a*vA,1.); }`;

/**
 * Champ de galaxies : chacune est un corps en trois dimensions, posé à sa propre distance.
 * Sa taille, sa couleur, son allongement et son orientation sont mesurés sur la photo. Chaque rayon de l'œil traverse un ellipsoïde :
 * presque sphérique pour une galaxie elliptique, très aplati pour une spirale. On peut donc en faire le tour, la voir de face puis par la tranche.
 */
const champV = `
attribute vec4 aP,aN,aC; attribute vec4 aQ; uniform mat3 uBase; uniform vec3 uOff; uniform float uK,uFade,uG,uPx; varying vec3 vO,vD; flat varying vec4 vN,vC; flat varying vec4 vQ; flat varying float vPix,vB;
void main(){ vec3 c=uBase*aP.xyz*uK+uOff-cameraPosition; float d=length(c)/uK,R=aP.w,k=d/R;
 // On ne traverse pas une galaxie comme une image : elle s'efface avant de remplir l'écran, et bien avant le plan de coupe.
 float vis=uFade*smoothstep(1.05,2.6,k); float px=965.*uG*uPx/max(k,.01); float s=max(1.,1.6/px); vN=aN; vC=vec4(aC.rgb*vis/(s*s),aC.a); vQ=aQ; vPix=px;
 if(vis<.003){ gl_Position=vec4(2.,2.,2.,1.); vO=vD=vec3(1.); vB=0.; return; }
 mat3 inv=transpose(uBase); vec3 L=inv*c/(uK*R*s); float large=k/sqrt(max(k*k-1.,.3)); vec3 dr=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),ha=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 // Le carré est posé face à l'œil, pas face à l'écran : la forme reste exacte jusque dans les coins.
 vec3 w=normalize(c); dr=normalize(dr-w*dot(dr,w)); ha=normalize(ha-w*dot(ha,w)-dr*dot(ha,dr)); vec3 q=(dr*position.x+ha*position.y)*large;
 vO=-L; vD=L+inv*q; float qq=1./(aN.w*aN.w)-1.; vec3 l=normalize(L); vB=clamp(sqrt((1.+aN.z*aN.z*qq)/(1.+pow(dot(l,aN.xyz),2.)*qq)),.55,1.9);
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+c+q*uK*R*s,1.); }`;
const champF = `
precision highp float; precision highp sampler3D;
uniform sampler2D uMap; uniform sampler3D uBruit; uniform vec3 uBg; varying vec3 vO,vD; flat varying vec4 vN,vC; flat varying vec4 vQ; flat varying float vPix,vB;
void main(){ vec3 d=normalize(vD),n=vN.xyz; float a=1./vN.w-1.; vec3 o=vO+n*dot(vO,n)*a,e=d+n*dot(d,n)*a; vec3 p=o-e*dot(o,e)/dot(e,e); float m=length(p); if(m>1.)discard;
 float h=dot(p,n); vec3 q=p-n*h; float r=length(q),bord=smoothstep(1.,.55,m),spir=vC.a; float pres=smoothstep(7.,34.,vPix);
 vec3 rond=vC.rgb*(exp(-3.9*pow(m+.004,.6))*1.32+.55*exp(-m*m*300.)); vec3 c=rond;
 if(spir>.01){ vec3 u=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),w=cross(n,u); vec2 g=vec2(dot(q,u),dot(q,w)); float l=log(max(r,.03)),an=atan(g.y,g.x),z=vQ.w;
  float n1=texture(uBruit,vec3(g*1.7,z)).r,n2=texture(uBruit,vec3(g*5.3,z*3.1)).r,n3=texture(uBruit,vec3(g*13.,z*7.7)).r; float bras=.5+.5*cos(2.*an+(z>.5?1.:-1.)*7.2*l+z*40.+(n1-.5)*5.);
  float tis=mix(1.,(.38+1.15*bras*bras)*(.55+.55*n2+.35*n3),smoothstep(.09,.3,r)*pres); float dq=exp(-r*3.3)*.8*tis,bu=exp(-pow(m*7.5,1.1))*.75; vec3 cb=vC.rgb*vec3(1.08,.96,.82),cd=vC.rgb*mix(vec3(1.),vec3(.86,.98,1.16),bras*pres); vec3 mo=cb*bu+cd*dq;
  // Assez grande sur la photo et vue d'assez haut : le disque reprend ses propres détails, couchés dans son plan.
  if(vQ.z>0.){ vec2 v=vQ.xy+(q+n*h*vN.w).xy*abs(vQ.z)*UVE; vec3 f=max(textureLod(uMap,v,max(0.,log2(abs(vQ.z)*4./max(vPix,1.)))).rgb-uBg-.015,0.); vec2 b=smoothstep(vec2(0.),vec2(.02),v)*smoothstep(vec2(1.),vec2(.98),v); float fl=dot(vC.rgb,vec3(1.)); mo=mix(mo,f*min(fl*1.1,1.05),.72*b.x*b.y*smoothstep(.95,.5,m)); }
  c=mix(rond,mo,spir); }
 c*=bord*vB; float x=max(c.r,max(c.g,c.b)); c/=1.+x*.28; gl_FragColor=vec4(c,1.); }`;

let NOISE: T.Data3DTexture | null = null;
/** Bruit en trois dimensions qui se répète sans raccord, calculé une fois. */
export function bruit3D() {
  if (NOISE) return NOISE;
  const S = 64; const out = new Uint8Array(S * S * S); let q = 91; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
  const oct = [4, 8, 16, 32].map((n) => ({ n, v: Float32Array.from({ length: n * n * n }, rnd) }));
  const f = new Float32Array(S * S * S);
  oct.forEach(({ n, v }, o) => {
    const amp = 0.5 ** (o + 1); const k = n / S; const at = (x: number, y: number, z: number) => v[((z % n) * n + (y % n)) * n + (x % n)];
    for (let z = 0; z < S; z++) { const z0 = Math.floor(z * k); let c = z * k - z0; c = c * c * (3 - 2 * c);
      for (let y = 0; y < S; y++) { const y0 = Math.floor(y * k); let b = y * k - y0; b = b * b * (3 - 2 * b);
        for (let x = 0; x < S; x++) { const x0 = Math.floor(x * k); let a = x * k - x0; a = a * a * (3 - 2 * a);
          const l = (p: number, r: number, t: number) => p + (r - p) * t;
          f[(z * S + y) * S + x] += amp * l(l(l(at(x0, y0, z0), at(x0 + 1, y0, z0), a), l(at(x0, y0 + 1, z0), at(x0 + 1, y0 + 1, z0), a), b), l(l(at(x0, y0, z0 + 1), at(x0 + 1, y0, z0 + 1), a), l(at(x0, y0 + 1, z0 + 1), at(x0 + 1, y0 + 1, z0 + 1), a), b), c); } } }
  });
  for (let i = 0; i < f.length; i++) out[i] = Math.max(0, Math.min(255, ((f[i] / 0.9375 - 0.5) * 1.75 + 0.5) * 255));
  const t = new T.Data3DTexture(out, S, S, S); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  return (NOISE = t);
}
const PLAN = new T.PlaneGeometry(2, 2);

/** Photos prises de travers : angle du carré, en degrés. On fond ses bords pour ne plus voir les coins. */
const CARRE: Record<string, number> = { cassiopeea: 30 };
/** Galaxies qui débordent de leur photo : bord fondu en rond, et seuil sous lequel le fond de ciel est retiré. */
const NET: Record<string, [number, number]> = { fantome: [1, 0], artifice: [1, 0], m61: [1, 0], tetard: [0, 0.07], souris: [0, 0.05], rose: [0, 0.05], condor: [0, 0.05], ngc1097: [0, 0.03] };
/** Nébuleuses soufflées par une étoile : direction de leur axe sur la photo, en degrés depuis la verticale, dans le sens inverse des aiguilles. */
const AXE: Record<string, number> = { papillon: -35, crabe: -50, fourmi: 90, sablier: 0, ngc2440: 90, ngc6537: 42, ngc2818: 100, ngc5189: 55, boomerang: 45, oeufpourri: 65, oeuf: 48, fleming1: 75, rectangle: 90, saturneneb: 78, lyre: 98, sn1987: 90, ngc6826: 90, ngc40: 0, ngc7027: 0, n49: 0, wr124: 0, sn1006: 0 };
/** Champs profonds : des galaxies à toutes les distances, sans amas qui les rassemble. */
const FONDS = new Set(['xdf', 'earendel', 'gnz11', 'jades', 'croixeinstein', 'fercheval', 'hanny']);
export const carre = (l: Lieu) => { const a = CARRE[l.id]; if (a === undefined) return new T.Vector2(); const [c, s] = [Math.cos(a * D2), Math.sin(a * D2)]; return new T.Vector2(c * (c + s), s * (c + s)); };

/** Une galaxie qui n'occupe qu'un petit bout de sa photo est agrandie pour retrouver sa vraie taille. */
export const loupe = (l: Lieu) => (l.vol?.sorte === 'disque' && l.vol.bord! < 0.6 ? 0.68 / l.vol.bord! : 1);

export class Nuage {
  /** Unité locale : demi-hauteur de la photo, en km. */
  readonly u: number; readonly base = new T.Matrix3(); readonly scene = new T.Scene();
  points?: T.Object3D & { geometry: T.BufferGeometry; material: T.ShaderMaterial }; mat: T.ShaderMaterial; vu = 0;
  /** Les étoiles s'allument en douceur quand elles sont prêtes. */
  eclos = 0;
  lumen = 0; private inv = new T.Matrix3(); private n: V = [0, 0, 1];
  constructor(readonly l: Lieu, readonly vol: Volume, tex: T.Texture, asp: T.Vector2, bg: T.Vector3, toSun: T.Vector3, private mince: boolean) {
    this.u = l.r * 1.15 * 1.25 * loupe(l); const a = asp.clone().divideScalar(1.25);
    const z = toSun.clone().normalize(); const x = new T.Vector3(0, 1, 0).cross(z).normalize(); const y = new T.Vector3().crossVectors(z, x);
    this.base.set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z); this.inv.copy(this.base).transpose();
    const f = (vol.angle ?? 0) * D2; const i = (vol.incl ?? 0) * D2;
    if (vol.sorte === 'disque') this.n = [-Math.sin(f) * Math.sin(i), Math.cos(f) * Math.sin(i), Math.cos(i)];
    const bord = vol.bord ?? 1; const c = vol.coeur ?? [0, 0]; this.mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, defines: { PAS: mince ? 26 : vol.sorte === 'disque' ? 36 : 44 }, vertexShader: volV, fragmentShader: volF, uniforms: {
      uMap: { value: tex }, uTourne: { value: carre(l) }, uNet: { value: new T.Vector2(...(NET[l.id] ?? [0, 0])) }, uBruit: { value: bruit3D() }, uCam: { value: new T.Vector3() }, uX: { value: new T.Vector3() }, uY: { value: new T.Vector3() }, uZ: { value: new T.Vector3() }, uBg: { value: bg }, uAxe: { value: new T.Vector3(...this.n) }, uTon: { value: new T.Vector3(1, 0.86, 0.66) }, uAplat: { value: 1.4 }, uRev: { value: new T.Vector3(-Math.sin((AXE[l.id] ?? 0) * D2), Math.cos((AXE[l.id] ?? 0) * D2), vol.sorte === 'bulle' || AXE[l.id] !== undefined ? 0.1 : 0.34) }, uDoux: { value: -1 },
      uF: { value: new T.Vector2() }, uAsp: { value: a }, uCoeur: { value: new T.Vector2(...c) }, uMode: { value: vol.sorte === 'boule' || vol.sorte === 'ellip' ? 3 : vol.sorte === 'disque' ? 2 : vol.sorte === 'bulle' ? 1 : 0 }, uTaille: { value: Math.max(...cotes(tex)) }, uGraine: { value: ((l.id.charCodeAt(0) * 7 + l.id.charCodeAt(1) * 3 + l.id.length) % 41) / 41 }, uFade: { value: 1 }, uPas: { value: 1 }, uProj: { value: new T.Vector3(0, 0, E) }, uGain: { value: 1 }, uDans: { value: 0 }, uT: { value: 0 }, uBord: { value: bord }, uBulbe: { value: vol.bulbe ?? 0 }, uEpais: { value: 0.022 * bord },
    } });
    if (vol.sorte === 'boule') { this.mat.uniforms.uTon.value.set(0.34, 0.27, 0.2); this.mat.uniforms.uBulbe.value = 0.42; }
    if (vol.sorte === 'ellip') { const d = vol.doux ?? 0; const q = 1 - (vol.plat ?? 1) / 10; this.mat.uniforms.uTon.value.set(1 - 0.12 * d, 0.83, 0.62 + 0.16 * d); this.mat.uniforms.uBulbe.value = 0.55; this.mat.uniforms.uDoux.value = d; this.mat.uniforms.uAplat.value = 1 / (q * q) - 1; this.n = [-Math.sin(f), Math.cos(f), 0]; this.mat.uniforms.uAxe.value.set(...this.n); }
    const M = vol.sorte === 'champ' ? 640 : mince ? 700 : 960; const [W, H] = [Math.round(M * Math.min(1, a.x)), Math.round(M * Math.min(1, a.y))]; void pixels(tex, W, H).then((q) => { this.px = q ?? new Uint8ClampedArray(vol.sorte === 'champ' ? W * H * 4 : 0); });
    if (vol.sorte === 'champ') { this.chantier = this.champ(a, bg, tex); return; }
    if (vol.sorte !== 'amas') { const q = new T.Mesh(PLAN, this.mat); q.frustumCulled = false; this.scene.add(q); }
    this.chantier = this.astres(a, bg.toArray() as V);
  }
  /** Le tri des étoiles de la photo est long : on le fait par petits bouts, sans jamais bloquer l'image. */
  private chantier?: Generator<void, void>; private px: Uint8ClampedArray | null = null;
  /** Avance le travail pendant quelques millisecondes. Rend vrai quand les étoiles viennent d'être prêtes. */
  avance(ms: number) { if (!this.chantier || !this.px) return false; const t = performance.now(); do { if (this.chantier.next().done) { this.chantier = undefined; this.px = null; return !!this.points; } } while (performance.now() - t < ms); return false; }
  /** Impose l'orientation : droite, haut et face de la photo. */
  oriente(x: V, y: V, z: V) { this.base.set(x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]); this.inv.copy(this.base).transpose(); }
  set photo(t: T.Texture) { if (this.vol.sorte === 'champ' && this.points) this.points.material.uniforms.uMap.value = t; this.mat.uniforms.uMap.value = t; this.mat.uniforms.uTaille.value = Math.max(...cotes(t)); }
  /** Vu de la Terre, une galaxie ronde ou un groupe reprend sa photo exacte. */
  devant(cam: T.Vector3) { const { sorte } = this.vol; if (['m32', 'ngc147', 'ngc185', 'ngc4697'].includes(this.l.id) || sorte !== 'champ' && sorte !== 'ellip' && sorte !== 'amas') return 0; const c = cam.clone().divideScalar(this.u).applyMatrix3(this.inv); const d = c.length(); const s = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; return s(0.93, 0.99, c.z / Math.max(d, 1e-6)) * s(1.1, 1.7, d); }
  private *champ(a: T.Vector2, bg: T.Vector3, tex: T.Texture): Generator<void, void> {
    const M = 640; const W = Math.round(M * Math.min(1, a.x)); const H = Math.round(M * Math.min(1, a.y)); const px = this.px!;
    const b0 = (bg.x + bg.y + bg.z) / 3; const lum = new Float32Array(W * H); for (let i = 0; i < W * H; i++) lum[i] = Math.max(0, (px[i * 4] * 0.33 + px[i * 4 + 1] * 0.4 + px[i * 4 + 2] * 0.27) / 255 - b0);
    const flou = new Float32Array(W * H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += lum[(y + j) * W + x + i]; flou[y * W + x] = s / 9; }
    const pics: [number, number, number, number][] = []; yield;
    for (let y = 2; y < H - 2; y++) { if (y % 40 === 0) yield; for (let x = 2; x < W - 2; x++) { const i = y * W + x; const v = flou[i]; if (v < 0.07 || v < flou[i - 1] || v <= flou[i + 1] || v < flou[i - W] || v <= flou[i + W] || v < flou[i - W - 1] || v < flou[i + W + 1] || v < flou[i - W + 1] || v < flou[i + W - 1]) continue;
      // Rayon : jusqu'où la lumière reste au-dessus d'un neuvième du centre, en moyenne sur seize directions. On s'arrête dès qu'elle remonte : c'est la voisine.
      let r = 2; let avant = 9; for (; r < M * 0.1; r += Math.max(1, r * 0.12)) { let s = 0; for (let k = 0; k < 16; k++) { const X = Math.round(x + r * Math.cos(k * 0.3927)); const Y = Math.round(y + r * Math.sin(k * 0.3927)); if (X >= 0 && Y >= 0 && X < W && Y < H) s += flou[Y * W + X]; } if (s / 16 < Math.max(0.018, v * 0.11) || (r > 4 && s > avant * 1.03)) break; avant = s; } pics.push([x, y, v, r * 1.5]); } }
    yield;
    pics.sort((p, q) => q[2] * q[3] ** 2 - p[2] * p[3] ** 2); const pris: typeof pics = []; const max = this.mince ? 260 : 800;
    for (const p of pics) { let r = p[3]; let ok = true; for (const q of pris) { const e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e < q[3] * 0.62) { ok = false; break; } r = Math.min(r, Math.max(3, e * 0.75)); } if (ok) { pris.push([p[0], p[1], p[2], r]); if (pris.length >= max) break; } }
    let q = 29; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; const n = pris.length; const [P, Q, A, C] = [0, 0, 0, 0].map(() => new Float32Array(n * 4)); const m = M / 2; const loin = FONDS.has(this.l.id);
    for (const [i, [x, y, v, r]] of pris.entries()) {
      if (i % 60 === 0) yield;
      // Allongement et orientation : la répartition de la lumière autour du centre, sous une fenêtre ronde dont on retire ensuite l'effet.
      const g2 = (r * 0.42) ** 2; const R = Math.ceil(r); let [s, xx, yy, xy] = [0, 0, 0, 0]; const t = [0, 0, 0]; let coeur = 0;
      for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) { const [X, Y] = [x + k, y + j]; const d2 = k * k + j * j; if (d2 > R * R || X < 0 || Y < 0 || X >= W || Y >= H) continue; const o = Y * W + X; const f = Math.max(0, lum[o] - 0.012) * Math.exp(-d2 / (2 * g2)); s += f; xx += f * k * k; yy += f * j * j; xy -= f * k * j; if (d2 < R * R * 0.04) coeur += f; if (d2 > R * R * 0.03) for (let b = 0; b < 3; b++) t[b] += Math.max(0, px[o * 4 + b] / 255 - bg.getComponent(b)) * f; }
      s ||= 1; xx /= s; yy /= s; xy /= s; const [mo, di] = [(xx + yy) / 2, Math.hypot((xx - yy) / 2, xy)]; const vrai = (u: number) => 1 / Math.max(1 / (g2 * 5), 1 / Math.max(0.2, u) - 1 / g2); const al = Math.max(0.12, Math.min(1, Math.sqrt(vrai(mo - di) / vrai(mo + di)))); const phi = 0.5 * Math.atan2(2 * xy, xx - yy);
      const net = r > 7; const h = Math.max(...t, 1e-6); let co = t.map((u) => u / h); const moy = (co[0] + co[1] + co[2]) / 3; co = co.map((u) => Math.max(0.12, moy + (u - moy) * 0.95)); const chaud = co[0] - co[2];
      // Bleue, très allongée ou peu concentrée : une spirale. Rousse et ronde : une elliptique.
      const spir = net ? (al < 0.42 || chaud < 0.06 || coeur / s < 0.1 ? 1 : 0) : chaud < 0.12 || rnd() < 0.25 ? 1 : 0;
      // Les palettes des photos varient d'un télescope à l'autre : une elliptique retrouve en partie la teinte de ses vieilles étoiles, une spirale celle des siennes.
      co = co.map((u, b) => u + ((spir ? [0.86, 0.93, 1] : [1, 0.83, 0.62])[b] - u) * (spir ? 0.25 : 0.55)); const mince = spir ? 0.13 : 0.55 + 0.4 * Math.max(0, Math.min(1, (al - 0.4) / 0.6)); const vu = net ? al : 0.25 + rnd() * 0.7;
      // Une découpe qui contient d'autres galaxies ou des étoiles ne peut pas servir de disque : on les y verrait étirées en traits.
      const seule = r > 13 && pics.reduce((a, p) => a + (Math.hypot(p[0] - x, p[1] - y) < r * 0.85 && p[2] > v * 0.22 ? 1 : 0), 0) < (this.l.r > 5e5 * AL ? 3 : 14);
      const ci = spir ? Math.sqrt(Math.max(0.0025, (vu * vu - mince * mince) / (1 - mince * mince))) : (rnd() - 0.5) * 0.8; const si = Math.sqrt(1 - ci * ci); const f = net ? phi : rnd() * Math.PI; const cote = rnd() < 0.5 ? -1 : 1;
      // Dans un amas, les galaxies se serrent vers le centre dans les trois dimensions (profil de King). Dans un champ profond, elles s'étalent en profondeur.
      const [ux, uy] = [(x + 0.5 - W / 2) / m, -(y + 0.5 - H / 2) / m]; const w = rnd() * 1.9 - 0.95; const z = loin ? Math.max(-1.7, Math.min(1.35, Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd()) * 0.62)) : Math.max(-1.5, Math.min(1.25, (Math.sqrt(0.09 + (ux * ux + uy * uy) * 0.8) * w) / Math.sqrt(1 - w * w))); const k = (E - z) / E;
      P.set([ux * k, uy * k, z, (r / m) * k], i * 4); Q.set([(x + 0.5) / W, 1 - (y + 0.5) / H, spir && net && seule && al > 0.36 && coeur / s > 0.13 ? r : -r, rnd()], i * 4); A.set([-Math.sin(f) * si * cote, Math.cos(f) * si * cote, ci, mince], i * 4); const force = Math.min(1.25, 0.26 + v * 1.3); C.set([...co.map((u) => u * force), spir], i * 4);
    }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', PLAN.attributes.position); g.setIndex(PLAN.index); for (const [k, t] of [['aP', P], ['aQ', Q], ['aN', A], ['aC', C]] as const) g.setAttribute(k, new T.InstancedBufferAttribute(t, 4)); g.instanceCount = n;
    const o = new T.Mesh(g, new T.ShaderMaterial({ blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, defines: { UVE: `vec2(${(1 / W).toFixed(7)},${(1 / H).toFixed(7)})` }, vertexShader: champV, fragmentShader: champF, uniforms: { uMap: { value: tex }, uBruit: { value: bruit3D() }, uBg: { value: bg }, uBase: { value: this.base }, uOff: { value: new T.Vector3() }, uK: { value: 1 }, uPx: { value: 1 }, uFade: { value: 0 }, uG: { value: 1 }, uProj: { value: new T.Vector3() } } })); if (this.mat.uniforms.uMap.value !== tex) o.material.uniforms.uMap.value = this.mat.uniforms.uMap.value;
    o.frustumCulled = false; o.renderOrder = 7; this.points = o;
  }
  /** Chaque point brillant de la photo devient une étoile, placée sur la ligne qui va de la Terre à son image. */
  private *astres(a: T.Vector2, bg: V): Generator<void, void> {
    const { vol } = this; const M = this.mince ? 700 : 960; const W = Math.round(M * Math.min(1, a.x)); const H = Math.round(M * Math.min(1, a.y));
    const px = this.px!; if (px.length < W * H * 4) return;
    let q = 13; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
    const lum = new Float32Array(W * H); const cases = new Uint32Array(1025); for (let i = 0; i < W * H; i++) { if (i % 150_000 === 0) yield; lum[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.5 + px[i * 4 + 2] * 0.2) / 255; cases[Math.round(lum[i] * 1024)]++; }
    yield;
    const disque = vol.sorte === 'disque';
    // Les photos très lumineuses sont assombries, les plus sourdes un peu poussées : toutes gardent leurs détails.
    { let s = 0; const b0 = (bg[0] + bg[1] + bg[2]) / 3; for (let i = 0; i < lum.length; i++) s += Math.max(0, lum[i] - b0); this.lumen = s / lum.length; let rang = 0; let cumul = 0; while (rang < 1024 && (cumul += cases[rang]) <= lum.length * 0.94) rang++; const p94 = Math.max(0.05, rang / 1024 - b0); this.mat.uniforms.uGain.value = Math.max(0.3, Math.min(1.2, (disque ? 0.6 : 0.52) / p94, ((disque ? 0.17 : 0.135) / Math.max(0.02, this.lumen)) ** 0.85)); if (this.l.id === 'solitaire') this.mat.uniforms.uGain.value = 0.55; }
    const ell = vol.sorte === 'ellip'; const seul = vol.sorte === 'amas' || vol.sorte === 'boule' || ell;
    const list: [number, number, number][] = []; const R = 3; const seuil = seul ? 0.05 : disque ? 0.13 : 0.15;
    yield;
    for (let y = R; y < H - R; y++) { if (y % 60 === 0) yield; for (let x = R; x < W - R; x++) {
      const i = y * W + x; const v = lum[i]; if (v < 0.2) continue;
      if (v < lum[i - 1] || v <= lum[i + 1] || v < lum[i - W] || v <= lum[i + W] || v < lum[i - W - 1] || v < lum[i + W + 1] || v < lum[i - W + 1] || v < lum[i + W - 1]) continue;
      const m = (lum[i - R] + lum[i + R] + lum[i - R * W] + lum[i + R * W] + lum[i - R * W - R] + lum[i + R * W + R] + lum[i - R * W + R] + lum[i + R * W - R]) / 8; if (v - m > seuil) list.push([x, y, v - m]);
    } }
    yield;
    list.sort((p, r) => r[2] - p[2]); const max = this.mince ? 5000 : seul ? 26_000 : 9000; list.length = Math.min(ell ? 0 : max, list.length);
    const plus = disque ? (this.mince ? 16_000 : 60_000) : vol.sorte === 'boule' || ell ? (this.mince ? 9000 : 32_000) : seul ? 500 : this.mince ? 900 : 2600;
    const N = list.length + plus; const p = new Float32Array(N * 3); const c = new Float32Array(N * 3); const s = new Float32Array(N); let n = 0;
    // Dans un amas, on mesure la largeur de chaque étoile sur la photo : les plus brillantes y sont saturées et larges. Leur couleur se lit dans leur halo.
    const large = new Map<number, [number, V]>();
    if (vol.sorte === 'amas') {
      const b0 = (bg[0] + bg[1] + bg[2]) / 3; const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : lum[y * W + x]); const pris = new Uint8Array(W * H);
      const mesure = ([x1, y1, v]: [number, number, number]) => { let [x, y] = [x1, y1]; for (let t = 0; t < 3; t++) { const s1 = b0 + (at(x, y) - b0) * 0.6; let [gx, gy] = [0, 0]; for (let k = 0; k < 12; k++) { const c = Math.cos(k * 0.5236); const e = Math.sin(k * 0.5236); let d = 1; while (d < 60 && at(Math.round(x + c * d), Math.round(y + e * d)) > s1) d++; gx += (c * d) / 6; gy += (e * d) / 6; } x = Math.max(0, Math.min(W - 1, Math.round(x + gx))); y = Math.max(0, Math.min(H - 1, Math.round(y + gy))); if (Math.abs(gx) + Math.abs(gy) < 1) break; } if (at(x, y) < lum[y1 * W + x1] * 0.8) [x, y] = [x1, y1]; const i = y * W + x; const s0 = b0 + (lum[i] - b0) * 0.45; const o = [0, 0, 0]; let r = 0; for (let k = 0; k < 12; k++) { const c = Math.cos(k * 0.5236); const e = Math.sin(k * 0.5236); let d = 1; while (d < 60 && at(Math.round(x + c * d), Math.round(y + e * d)) > s0) d++; r += d / 12; const X = Math.round(x + c * (d + 1)); const Y = Math.round(y + e * (d + 1)); if (X >= 0 && Y >= 0 && X < W && Y < H) for (let q0 = 0; q0 < 3; q0++) o[q0] += Math.max(0, px[(Y * W + X) * 4 + q0] / 255 - bg[q0]); } const M0 = Math.max(...o, 0.02); return { x, y, v, r, c: o.map((k) => 0.1 + 0.9 * (k / M0) ** 1.6) as V }; }; const m: ReturnType<typeof mesure>[] = []; for (const e of list) { m.push(mesure(e)); if (m.length % 300 === 0) yield; } m.sort((p, q0) => q0.r * q0.r * q0.v - p.r * p.r * p.v);
      list.length = 0; const top = m.slice(4, 16).reduce((s, e) => s + e.r / 12, 0) || 1; const ech = Math.max(1, Math.min(2.6, 5 / top));
      let fait = 0; for (const e of m) { if (++fait % 400 === 0) yield; if (pris[e.y * W + e.x]) continue; const R0 = Math.ceil(e.r * 1.7 + 1); for (let j = -R0; j <= R0; j++) for (let k = -R0; k <= R0; k++) { const X = e.x + k; const Y = e.y + j; if (k * k + j * j <= R0 * R0 && X >= 0 && Y >= 0 && X < W && Y < H) pris[Y * W + X] = 1; } large.set(e.y * W + e.x, [e.r * ech, e.c]); list.push([e.x, e.y, e.v]); }
    }
    const [cx, cy] = vol.coeur ?? [0, 0]; const bord = vol.bord ?? 1; const tr = carre(this.l); const K = this.n; const gaz = !seul && !disque;
    const put = (x: number, y: number, z: number, col: V, size: number) => { p[n * 3] = x; p[n * 3 + 1] = y; p[n * 3 + 2] = z; c[n * 3] = col[0]; c[n * 3 + 1] = col[1]; c[n * 3 + 2] = col[2]; s[n++] = size; };
    /** Profondeur d'un point vu en (x, y) sur la photo. */
    const prof = (x: number, y: number, h: number) => { if (disque) return (h - (x - cx * a.x) * K[0] - (y - cy * a.y) * K[1]) / Math.max(0.05, K[2] - (x * K[0] + y * K[1]) / E); const r = Math.hypot(x - cx * a.x, y - cy * a.y); if (vol.sorte === 'boule') { const e = Math.max(0.02, r); return (rnd() < 0.5 ? -1 : 1) * e * Math.tan(rnd() * 1.25) * 0.8; } if (seul) return gauss() * 0.3; return gauss() * 0.36; };
    const teint = (i: number): V => { const v = [0, 1, 2].map((k) => Math.max(0, px[i * 4 + k] / 255 - bg[k])) as V; const m = Math.max(...v, 0.05); return v.map((x) => 0.25 + 0.75 * (x / m) ** 1.5) as V; };
    yield; let vus = 0;
    for (const [x0, y0, v] of list) { if (++vus % 1500 === 0) yield; const gros = large.get(y0 * W + x0); const u = ((x0 + 0.5) / W * 2 - 1) * a.x; const w = (1 - (y0 + 0.5) / H * 2) * a.y; { const e = Math.hypot(u / a.x, w / a.y); if (e > 0.78 + rnd() * 0.3) continue; if (tr.x && Math.hypot(((u * tr.x) / a.x + (w * tr.y) / a.y) ** 2, ((w * tr.x) / a.y - (u * tr.y) / a.x) ** 2) ** 0.5 > 0.86) continue; } const z = Math.max(-1.6, Math.min(1.3, prof(u, w, gauss() * 0.02 * bord))); const k = gaz ? 1 : (E - z) / E; const col = gros?.[1] ?? teint(y0 * W + x0); if (disque && Math.hypot(u * k - cx * a.x, w * k - cy * a.y, z) > bord * 0.92) continue; const b = gros ? 0.3 + Math.min(1, v * 1.2) * Math.min(1, 0.35 + gros[0] * 0.16) : 0.35 + Math.min(1, v * 1.5); put(u * k, w * k, z, col.map((x) => x * b) as V, gros ? 1.8 + gros[0] * 6.4 : (disque ? 1 : 2.2) + v * (disque ? 2.6 : 6.5)); }
    if (disque) {
      // Poussière d'étoiles : tirée au sort selon la lumière de la galaxie, dans l'épaisseur du disque.
      for (let t = 0; t < plus * 14 && n < N; t++) { if (t % 6000 === 0) yield; const i = Math.floor(rnd() * W * H); const v = lum[i] - (bg[0] + bg[1] + bg[2]) / 3; if (v < 0.03 || rnd() > v ** 0.8 * 1.15) continue; const u = (((i % W) + rnd()) / W * 2 - 1) * a.x; const w = (1 - (Math.floor(i / W) + rnd()) / H * 2) * a.y; const z = prof(u, w, gauss() * 0.02 * bord); if (Math.abs(z) > 1.5) continue; const k = (E - z) / E; const P: V = [u * k, w * k, z]; if (Math.hypot(P[0] - cx * a.x, P[1] - cy * a.y, P[2]) > bord * 1.05) continue; put(P[0], P[1], P[2], teint(i).map((x) => x * (0.16 + v * 0.4)) as V, 0.5 + rnd() * 0.75); }
    } else if (ell) {
      const q1 = (vol.plat ?? 1) / 10; const dx = vol.doux ?? 0;
      for (let i = 0; i < plus; i++) { if (i % 4000 === 0) yield; const r = Math.min(1.4, (0.3 + 0.08 * dx) * Math.sqrt(1 / Math.max(1e-4, rnd() ** (-2 / 3) - 1))); const b = rnd() * 2 - 1; const f = rnd() * 6.2832; const k = Math.sqrt(1 - b * b); const w: V = [r * k * Math.cos(f), r * k * Math.sin(f), r * b]; const s1 = (w[0] * K[0] + w[1] * K[1]) * q1; put(w[0] - K[0] * s1, w[1] - K[1] * s1, w[2], [1, 0.84 + 0.06 * dx, 0.62 + 0.24 * dx].map((x) => x * (0.14 + rnd() * 0.2)) as V, 0.5 + rnd() ** 4 * 1.6); }
    } else if (vol.sorte === 'boule') {
      // Amas globulaire : la densité suit le profil mesuré, très serrée au centre.
      for (let i = 0; i < plus; i++) { if (i % 4000 === 0) yield; const r = Math.min(1.25, 0.16 * Math.sqrt(1 / Math.max(1e-4, rnd() ** (-2 / 3) - 1)) * 1.0); const b = rnd() * 2 - 1; const f = rnd() * 6.2832; const k = Math.sqrt(1 - b * b); const h = rnd(); put(cx * a.x + r * k * Math.cos(f), cy * a.y + r * k * Math.sin(f), r * b, (h > 0.93 ? [1, 0.62, 0.36] : h > 0.86 ? [0.62, 0.76, 1] : [1, 0.89, 0.72]).map((x) => x * (0.55 + rnd() * 0.5)) as V, 1.25 + rnd() ** 5 * 4.4); }
    } else for (let i = 0; i < plus; i++) { const h = rnd(); put(gauss() * 0.5, gauss() * 0.5, gauss() * 0.5, (h > 0.8 ? [1, 0.8, 0.6] : [0.78, 0.87, 1]).map((x) => x * (0.3 + rnd() * 0.5)) as V, 0.7 + rnd() ** 6 * 2.6); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aC', new T.BufferAttribute(c, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 1)); g.setDrawRange(0, n);
    this.points = new T.Points(g, new T.ShaderMaterial({ blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, vertexShader: grainV, fragmentShader: grainF, uniforms: { uBase: { value: this.base }, uOff: { value: new T.Vector3() }, uK: { value: 1 }, uPx: { value: 1 }, uFade: { value: 0 }, uG: { value: 1 }, uProj: { value: new T.Vector3() } } }));
    this.points.frustumCulled = false; this.points.renderOrder = 7;
  }
  /** Pas de calcul par rayon en ce moment. */
  get pas() { return Math.round((this.mat.defines.PAS as number) * (this.mat.uniforms.uPas.value as number)); }
  get plein() { return this.vol.sorte !== 'amas' && this.vol.sorte !== 'champ'; }
  /** Place la caméra dans le repère du nuage. `cam` : position en km par rapport au centre. */
  regle(cam: T.Vector3, m: T.Matrix4, tan: number, aspect: number, clock: number, fade: number) {
    const u = this.mat.uniforms; const e = m.elements; const v = (x: number, y: number, z: number, to: T.Vector3) => to.set(x, y, z).applyMatrix3(this.inv);
    v(cam.x / this.u, cam.y / this.u, cam.z / this.u, u.uCam.value); v(e[0], e[1], e[2], u.uX.value); v(e[4], e[5], e[6], u.uY.value); v(e[8], e[9], e[10], u.uZ.value); if (this.vol.sorte === 'gaz' || this.vol.sorte === 'bulle') {
      // Le projecteur suit l'œil dans un petit cône autour de la direction de la Terre : la photo y reste parfaitement nette.
      const c = u.uCam.value as T.Vector3; const d = c.length(); const a = Math.acos(Math.max(-1, Math.min(1, c.z / Math.max(d, 1e-6)))); const b = Math.min(a, 0.3) * (a > 1.9 ? Math.max(0, (Math.PI - a) / (Math.PI - 1.9)) : 1) * Math.min(1, d / 1.4); const h = Math.hypot(c.x, c.y) || 1; const R = Math.max(1.9, d);
      u.uProj.value.set((c.x / h) * Math.sin(b) * R, (c.y / h) * Math.sin(b) * R, Math.cos(b) * R); this.points?.material.uniforms.uProj.value.copy(u.uProj.value); u.uDans.value = Math.max(0, Math.min(1, (1.5 - d) / 1.1));
    } u.uF.value.set(tan * aspect, tan); u.uT.value = clock; u.uFade.value = fade;
  }
  dispose() { PLAN.dispose(); this.mat.dispose(); this.points?.geometry.dispose(); this.points?.material.dispose(); }
}
/** Une photo est-elle disponible pour en faire un volume ? */
export const possible = (l: Lieu) => l.forme === 'image' && !!PHOTO[l.id];
/** Un exemplaire de chaque programme de volume, à préparer d'avance. */
/** Les deux textures sont déclarées, même vides : sans elles, l'image et le volume se partagent la même unité et WebGL refuse le dessin d'essai. */
const vides = () => ({ uMap: { value: null }, uBruit: { value: null } });
export const programmes = (mince: boolean) => [
  ...(mince ? [26] : [36, 44]).map((PAS) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, defines: { PAS }, uniforms: vides(), vertexShader: volV, fragmentShader: volF })),
  new T.ShaderMaterial({ blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, uniforms: vides(), vertexShader: grainV, fragmentShader: grainF }),
];
