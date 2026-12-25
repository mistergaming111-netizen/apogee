/** La Voie lactée en couleurs, étoile par étoile : quatrième catalogue du satellite Gaia (ESA/Gaia/DPAC, CC BY-SA 3.0 IGO), en coordonnées galactiques. */
const NOM = 'The_Milky_Way_in_full_colour_from_Gaia%E2%80%99s_Data_Release_4_ESA402784_-_8000x4000.png';
export const GAIA = (w: 1280 | 1920 | 3840) => `https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/${NOM}/${w}px-${NOM}`;
/**
 * Lecture de la carte dans un nuanceur, en lumière linéaire. `px` : la taille d'un pixel de l'écran, en radians.
 * Agrandie, elle est lissée par une courbe douce ; le fond du ciel descend vers le noir sans bord visible.
 */
export const VOIE = `
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float grain33(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec4 a=vec4(h33(i).x,h33(i+vec3(1.,0.,0.)).x,h33(i+vec3(0.,1.,0.)).x,h33(i+vec3(1.,1.,0.)).x),b=vec4(h33(i+vec3(0.,0.,1.)).x,h33(i+vec3(1.,0.,1.)).x,h33(i+vec3(0.,1.,1.)).x,h33(i+vec3(1.,1.,1.)).x); a=mix(a,b,f.z); vec2 d=mix(a.xz,a.yw,f.x); return mix(d.x,d.y,f.y)-.5; }
/** Couleur d'une étoile selon sa température, des naines orangées aux géantes bleues. */
vec3 chaud(float t){ vec3 c=mix(vec3(1.,.50,.24),vec3(1.,.80,.58),smoothstep(0.,.3,t)); c=mix(c,vec3(1.,.96,.92),smoothstep(.3,.62,t)); return mix(c,vec3(.58,.74,1.),smoothstep(.62,1.,t)); }
/** Une étoile au plus par case, sur les six faces d'un cube : ni pôle, ni rangée, ni anneau. Sa taille est celle d'un pixel, elle reste nette à toute loupe. */
vec3 couche(vec3 g,float L,float s,float px,float dens){ float vu=smoothstep(2.,4.2,L/px); if(vu<=0.) return vec3(0.); vec3 a=abs(g); float f; vec2 u; if(a.z>=a.x&&a.z>=a.y){ u=g.xy/a.z; f=g.z>0.?1.:2.; } else if(a.y>=a.x){ u=g.xz/a.y; f=g.y>0.?3.:4.; } else { u=g.yz/a.x; f=g.x>0.?5.:6.; }
 vec2 i=floor(u/L); vec3 h=h33(vec3(i,f*17.+s)); if(h.z>dens) return vec3(0.); vec3 k=h33(vec3(i+91.7,f*31.+s)); vec2 w=(i+.22+.56*h.xy)*L; vec3 e=f<2.5?vec3(w,sign(g.z)):f<4.5?vec3(w.x,sign(g.y),w.y):vec3(sign(g.x),w); e=g-normalize(e); float m=pow(k.x,7.),r=px*(.60+.55*m); return chaud(k.y)*(.09+.91*m)*exp(-dot(e,e)/(r*r))*vu; }
/** Tapis d'étoiles trop faibles pour la carte : serré là où la Voie lactée brille, rare derrière les poussières. gris : éclat de la carte, de 0 à 1. */
vec3 tapis(vec3 g,float px,float gris){ float d=clamp(gris*1.7-.06,.05,.95); return couche(g,.0024,11.,px,d)*.55+couche(g.zxy,.0043,23.,px,d*.9)*.75+couche(g.yzx,.0091,37.,px,.12+.7*d)+couche(g,.021,53.,px,.35+.35*d)*1.5; }
float gh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec3 doux(sampler2D m,vec2 uv,float lod){ vec2 T=vec2(textureSize(m,0))/exp2(lod),p=uv*T-.5,i=floor(p),f=p-i; vec2 f2=f*f,f3=f2*f; vec2 a=1./6.*(1.-3.*f+3.*f2-f3),b=1./6.*(4.-6.*f2+3.*f3),c=1./6.*(1.+3.*f+3.*f2-3.*f3),d=1./6.*f3; vec2 s0=a+b,s1=c+d,o0=(i-.5+b/s0)/T,o1=(i+1.5+d/s1)/T;
 return (textureLod(m,vec2(o0.x,o0.y),lod).rgb*s0.x+textureLod(m,vec2(o1.x,o0.y),lod).rgb*s1.x)*s0.y+(textureLod(m,vec2(o0.x,o1.y),lod).rgb*s0.x+textureLod(m,vec2(o1.x,o1.y),lod).rgb*s1.x)*s1.y; }
vec2 galq(vec3 g){ return vec2(.5-atan(g.y,g.x)/6.2831853,.5+asin(clamp(g.z,-1.,1.))/3.14159265); }
vec3 voie(sampler2D m,vec2 q,float px){ float t=float(textureSize(m,0).x)/6.2831853; float lod=max(0.,log2(max(px*t,1e-4))); vec3 s=doux(m,q,lod),n=doux(m,q,max(lod,1.5)),l=doux(m,q,max(lod,2.4)),g=doux(m,q,max(lod,4.6)); float yl=dot(l,vec3(.333)),st=smoothstep(.015,.10,abs(yl-dot(g,vec3(.333)))/(yl+.05))*smoothstep(.16,.36,yl); float ys=dot(s,vec3(.333)); vec3 c=mix(n,s*clamp(1.+(ys-yl)/(ys+.03)*.95,.4,1.7),st);
 // La carte est agrandie à l'écran : un détail fin prolonge ses filaments, seulement là où elle en a.
 float yg=dot(g,vec3(.333)),yn=dot(n,vec3(.333)); { float lo=(q.x-.5)*6.2831853,la=(q.y-.5)*3.14159265; vec3 d=vec3(cos(la)*cos(lo),cos(la)*sin(lo),sin(la)); float f=0.,k=.5,z=95.; for(int i=0;i<4;i++){ float w=smoothstep(.55,.22,px*z); if(w<=0.) break; { float a=grain33(d*z+f*1.7); f+=(i<2?a*.8:.17-abs(a))*k*w; } z*=2.17; k*=.62; } c*=1.+f*1.25*smoothstep(.12,.34,yn)*(.35+.65*st); }
 // Poussière plus sombre, bulbe plus lumineux : l'écart à la clarté voisine est creusé.
 c*=pow(clamp((yn+.02)/(yg+.02),.5,1.5),.55*smoothstep(.10,.30,yg));
 c=pow(max(c,0.),vec3(2.2)); float y=dot(c,vec3(.25,.5,.25)); c=mix(vec3(y),c,1.14); c.g=min(c.g,mix(max(c.r,c.b),min(c.r,c.b),.35)); /* aucune étoile n'est verte */ return max(c,0.)*(y/(y+.14))*1.4; }`;
/** La même courbe, pour les images calculées par le processeur : valeurs de 0 à 255. */
export function ton(d: Uint8ClampedArray) {
  const lin = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
  for (let i = 0; i < d.length; i += 4) { const [r, g, b] = [lin[d[i]], lin[d[i + 1]], lin[d[i + 2]]]; const y = 0.25 * r + 0.5 * g + 0.25 * b; const k = (y / (y + 0.14)) * 1.4; for (const [n, v] of [[0, r], [1, g], [2, b]] as const) d[i + n] = 255 * Math.max(0, (y + (v - y) * 1.12) * k) ** (1 / 2.2); }
  return d;
}
