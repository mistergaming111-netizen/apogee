/**
 * Le vrai relief d'un site, mesuré depuis l'orbite : trois grilles emboîtées, de la plus fine à la plus large, posées autour du point d'atterrissage.
 * Le nord est vers -y de la grille. Le détail que les sondes ne voient pas (cailloux, rides) reste calculé.
 */
export interface Grille { n: number; pas: number; h: Float32Array }
export interface Reel { id: string; /** Cosinus et sinus de l'angle de la caméra quand elle vise le nord. */ nord: [number, number]; g: Grille[]; /** Altitude du point de départ, au-dessus du niveau de référence du monde. */ base: number }
const prets = new Map<string, Promise<Reel>>();
async function lis(id: string): Promise<Reel> {
  const r = await fetch(`${import.meta.env.BASE_URL}relief/${id}.bin`); if (!r.ok || !r.body) throw new Error(`relief ${r.status}`);
  const b = await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); const v = new DataView(b); const nb = v.getUint32(0, true); let o = 8; const base = v.getFloat32(4, true); const g: Grille[] = [];
  for (let k = 0; k < nb; k++) {
    const n = v.getUint32(o, true); const pas = v.getFloat32(o + 4, true); const q = v.getFloat32(o + 8, true); o += 12; const N = n * n; const bas = new Uint8Array(b, o, N); const haut = new Uint8Array(b, o + N, N); o += 2 * N; const e = new Int32Array(N); const h = new Float32Array(N);
    // Chaque point est gardé comme l'écart à ce que ses voisins annoncent.
    for (let i = 0; i < N; i++) { const x = i % n; const d = ((bas[i] | (haut[i] << 8)) << 16) >> 16; const w = x ? e[i - 1] : 0; const u = i >= n ? e[i - n] : 0; const c = x && i >= n ? e[i - n - 1] : 0; e[i] = d + w + u - c; h[i] = e[i] * q; }
    g.push({ n, pas, h });
  }
  return { id, nord: [1, 0], g, base };
}
export const charge = (id: string): Promise<Reel> => { let p = prets.get(id); if (!p) { p = lis(id); prets.set(id, p); p.catch(() => prets.delete(id)); } return p; };
const S = (a: number, b: number, t: number) => { const q = Math.max(0, Math.min(1, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
/** Une surface lisse passe entre les points mesurés, sans facettes. */
function lit(g: Grille, x: number, y: number) {
  const n = g.n; const i = Math.floor(x); const j = Math.floor(y); const p = (f: number) => { const t = 1 - f; return [(t * t * t) / 6, (3 * f * f * f - 6 * f * f + 4) / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (f * f * f) / 6]; }; const a = p(x - i); const b = p(y - j); let s = 0; const c = (k: number) => (k < 0 ? 0 : k > n - 1 ? n - 1 : k);
  for (let v = 0; v < 4; v++) { const l = c(j + v - 1) * n; s += b[v] * (a[0] * g.h[l + c(i - 1)] + a[1] * g.h[l + c(i)] + a[2] * g.h[l + c(i + 1)] + a[3] * g.h[l + c(i + 2)]); } return s;
}
const bord = (g: Grille) => ((g.n - 1) / 2) * g.pas;
/** Hauteur mesurée en un point, et finesse de la mesure à cet endroit, en mètres. */
export function mesure(r: Reel, x: number, z: number): [number, number] {
  const [c, s] = r.nord; const e = x * c - z * s; const n = -(x * s) - z * c; const m = Math.max(Math.abs(e), Math.abs(n)); let [h, w, reste] = [0, 0, 1];
  for (let k = 0; k < r.g.length; k++) { const g = r.g[k]; const a = k === r.g.length - 1 ? reste : reste * (1 - S(0.84, 0.97, m / bord(g))); if (a > 0) { const o = (g.n - 1) / 2; h += a * lit(g, e / g.pas + o, -n / g.pas + o); w += a * g.pas; reste -= a; } if (reste <= 0) break; }
  return [h, w];
}
/** Les trois grilles l'une sous l'autre dans une seule image. */
export function planche(r: Reel) { const w = Math.max(...r.g.map((g) => g.n)); const h = r.g.reduce((s, g) => s + g.n, 0); const d = new Float32Array(w * h); let y = 0; const ou = r.g.map((g) => { for (let j = 0; j < g.n; j++) d.set(g.h.subarray(j * g.n, (j + 1) * g.n), (y + j) * w); const o = y; y += g.n; return [o, g.n, g.pas, bord(g)] as [number, number, number, number]; }); return { d, w, h, ou }; }
export const GLSL_REEL = `
#ifdef REEL
uniform highp sampler2D uReel; uniform vec4 uGrille[3]; uniform vec2 uNord;
vec4 poids(float f){ float t=1.-f; return vec4(t*t*t,3.*f*f*f-6.*f*f+4.,3.*t*t*t-6.*t*t+4.,f*f*f)/6.; }
float litReel(vec2 g,vec4 q){ vec2 i=floor(g); vec4 a=poids(g.x-i.x),b=poids(g.y-i.y); ivec2 c=ivec2(i); int n=int(q.y)-1,o=int(q.x); float s=0.; for(int v=0;v<4;v++){ int y=clamp(c.y+v-1,0,n)+o; s+=b[v]*dot(a,vec4(texelFetch(uReel,ivec2(clamp(c.x-1,0,n),y),0).r,texelFetch(uReel,ivec2(clamp(c.x,0,n),y),0).r,texelFetch(uReel,ivec2(clamp(c.x+1,0,n),y),0).r,texelFetch(uReel,ivec2(clamp(c.x+2,0,n),y),0).r)); } return s; }
vec2 mesure(vec2 p){ vec2 q=vec2(p.x*uNord.x-p.y*uNord.y,p.x*uNord.y+p.y*uNord.x); float m=max(abs(q.x),abs(q.y)),r=1.; vec2 o=vec2(0.); for(int k=0;k<3;k++){ vec4 g=uGrille[k]; float a=k==2?r:r*(1.-smoothstep(.84,.97,m/g.w)); if(a>0.){ o+=a*vec2(litReel(q/g.z+(g.y-1.)*.5,g),g.z); r-=a; } if(r<=0.) break; } return o; }
#endif`;
