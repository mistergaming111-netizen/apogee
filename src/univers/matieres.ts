/**
 * Finitions partagées par les deux nuanceurs d'engins : au sol (terrain.ts) et dans l'espace (nuanceurs.ts).
 * Tout se calcule dans le repère de la pièce : rien ne glisse quand la caméra ou l'engin bouge. `e` est la taille d'un pixel, pour effacer un détail avant qu'il ne scintille.
 */
export const FINITION = `
float ha(vec2 p){ vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float b2(vec2 x){ vec2 i=floor(x),f=x-i; f=f*f*(3.-2.*f); return mix(mix(ha(i),ha(i+vec2(1.,0.)),f.x),mix(ha(i+vec2(0.,1.)),ha(i+vec2(1.,1.)),f.x),f.y); }
/** Feuille froissée : des facettes planes à trois tailles, séparées par des plis vifs. Rend la pente (xy) et le pli (z). L : taille des grandes facettes. */
vec3 feuille(vec2 p,float L,float e){ vec2 t=vec2(0.); float ar=0.,A=.50; for(int i=0;i<3;i++){ float k=smoothstep(L*.45,L*.12,e); if(k<=0.) break; vec2 x=p/L+float(i)*7.7; x+=.35*vec2(b2(x*1.7),b2(x*1.7+9.)); vec2 n=floor(x),f=x-n,id=vec2(0.); float d1=9.,d2=9.; for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){ vec2 g=vec2(float(a),float(b)),r=g+vec2(ha(n+g),ha(n+g+31.7))-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; id=n+g; } else if(d<d2) d2=d; } t+=(vec2(ha(id+3.1),ha(id+9.4))-.5)*2.*A*k; ar+=(1.-smoothstep(0.,.09,sqrt(d2)-sqrt(d1)))*k*(i==0?.6:.35); p=mat2(.8,.6,-.6,.8)*p; L*=.40; A*=.74; } return vec3(t,min(ar,1.)); }
/** Toile de fils croisés, un dessus un dessous. p en mailles, w : demi-épaisseur du fil. Rend la pente (xy), la hauteur, puis la part couverte. */
vec4 maille(vec2 p,float w){ vec2 a=fwidth(p)*.75,c=floor(p),f=p-c-.5; float s=mod(c.x+c.y,2.)<.5?1.:-1.; vec2 k=1.-smoothstep(vec2(w)-a,vec2(w)+a,abs(f)); vec2 h=vec2(s,-s)*cos(f.yx*3.14159)*.5+.5; bool x=k.x*(.2+h.x)>k.y*(.2+h.y); return vec4(x?vec2(f.x/w,0.):vec2(0.,f.y/w),x?h.x:h.y,max(k.x,k.y)); }
/** Rayures d'usage : des traits fins dans trois sens, groupés par plaques. u : longueur d'unité de la pièce, en mètres. */
float rayures(vec2 q,float e){ float s=0.,k=smoothstep(.0045,.0012,e); if(k<=0.) return 0.; for(int i=0;i<3;i++){ q=mat2(.36,.933,-.933,.36)*q; s+=smoothstep(.80,.97,b2(vec2(q.x*620.,q.y*(9.+float(i)*6.))+float(i)*17.))*smoothstep(.45,.75,b2(q*11.+float(i)*5.)); } return min(s,1.)*k; }
/** Courbure de la forme, en 1/m : forte sur les arêtes arrondies, nulle à plat. */
float courbure(vec3 n,vec3 p){ return length(fwidth(n))/max(length(fwidth(p)),1e-5); }
`;
