/** La Voie lactée en couleurs, étoile par étoile : quatrième catalogue du satellite Gaia (ESA/Gaia/DPAC, CC BY-SA 3.0 IGO), en coordonnées galactiques. */
const NOM = 'The_Milky_Way_in_full_colour_from_Gaia%E2%80%99s_Data_Release_4_ESA402784_-_8000x4000.png';
export const GAIA = (w: 1280 | 1920 | 3840) => `https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/${NOM}/${w}px-${NOM}`;
/**
 * Lecture de la carte dans un nuanceur, en lumière linéaire. `px` : la taille d'un pixel de l'écran, en radians.
 * Agrandie, elle est lissée par une courbe douce ; le fond du ciel descend vers le noir sans bord visible.
 */
export const VOIE = `
float gh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec3 doux(sampler2D m,vec2 uv,float lod){ vec2 T=vec2(textureSize(m,0))/exp2(lod),p=uv*T-.5,i=floor(p),f=p-i; vec2 f2=f*f,f3=f2*f; vec2 a=1./6.*(1.-3.*f+3.*f2-f3),b=1./6.*(4.-6.*f2+3.*f3),c=1./6.*(1.+3.*f+3.*f2-3.*f3),d=1./6.*f3; vec2 s0=a+b,s1=c+d,o0=(i-.5+b/s0)/T,o1=(i+1.5+d/s1)/T;
 return (textureLod(m,vec2(o0.x,o0.y),lod).rgb*s0.x+textureLod(m,vec2(o1.x,o0.y),lod).rgb*s1.x)*s0.y+(textureLod(m,vec2(o0.x,o1.y),lod).rgb*s0.x+textureLod(m,vec2(o1.x,o1.y),lod).rgb*s1.x)*s1.y; }
vec2 galq(vec3 g){ return vec2(.5-atan(g.y,g.x)/6.2831853,.5+asin(clamp(g.z,-1.,1.))/3.14159265); }
vec3 voie(sampler2D m,vec2 q,float px){ float t=float(textureSize(m,0).x)/6.2831853; float lod=max(0.,log2(max(px*t,1e-4))); vec3 s=doux(m,q,lod),n=doux(m,q,max(lod,1.5)),l=doux(m,q,max(lod,2.4)),g=doux(m,q,max(lod,4.6)); float yl=dot(l,vec3(.333)),st=smoothstep(.015,.10,abs(yl-dot(g,vec3(.333)))/(yl+.05))*smoothstep(.16,.36,yl); vec3 c=mix(n,max(s+(s-l)*.4,0.),st); c=pow(c,vec3(2.2)); float y=dot(c,vec3(.25,.5,.25)); c=mix(vec3(y),c,1.12); return max(c,0.)*(y/(y+.14))*1.4; }`;
/** La même courbe, pour les images calculées par le processeur : valeurs de 0 à 255. */
export function ton(d: Uint8ClampedArray) {
  const lin = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
  for (let i = 0; i < d.length; i += 4) { const [r, g, b] = [lin[d[i]], lin[d[i + 1]], lin[d[i + 2]]]; const y = 0.25 * r + 0.5 * g + 0.25 * b; const k = (y / (y + 0.14)) * 1.4; for (const [n, v] of [[0, r], [1, g], [2, b]] as const) d[i + n] = 255 * Math.max(0, (y + (v - y) * 1.12) * k) ** (1 / 2.2); }
  return d;
}
