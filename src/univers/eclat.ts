import * as T from 'three';
import type { Prets } from './prets';

/**
 * Dernière étape de l'image : la scène est calculée en haute dynamique, puis les zones très lumineuses débordent
 * doucement autour d'elles, comme dans l'œil ou dans un télescope.
 */
const V = 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const SEUIL = `varying vec2 vU; uniform sampler2D uMap; uniform vec2 uP; void main(){ vec3 s=vec3(0.); float w=0.; for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){ vec3 c=min(texture2D(uMap,vU+vec2(float(x),float(y))*uP).rgb,vec3(4.5)); float k=1./(1.+dot(c,vec3(.3))); s+=c*k; w+=k; } s/=w; float m=max(s.r,max(s.g,s.b)); float q=clamp(m-.72,0.,.5); q=q*q; gl_FragColor=vec4(s*max(q,m-.97)/max(m,1e-4),1.); }`;
const BAS = `varying vec2 vU; uniform sampler2D uMap; uniform vec2 uP; vec3 t(float x,float y){ return texture2D(uMap,vU+vec2(x,y)*uP).rgb; }
void main(){ vec3 c=t(0.,0.)*.125; c+=(t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.))*.125; c+=(t(-2.,0.)+t(2.,0.)+t(0.,-2.)+t(0.,2.))*.0625; c+=(t(-2.,-2.)+t(2.,-2.)+t(-2.,2.)+t(2.,2.))*.03125; gl_FragColor=vec4(c,1.); }`;
const HAUT = `varying vec2 vU; uniform sampler2D uMap,uPrec; uniform vec2 uP; uniform float uK; vec3 t(float x,float y){ return texture2D(uMap,vU+vec2(x,y)*uP).rgb; }
void main(){ vec3 c=t(0.,0.)*4.+(t(-1.,0.)+t(1.,0.)+t(0.,-1.)+t(0.,1.))*2.+t(-1.,-1.)+t(1.,-1.)+t(-1.,1.)+t(1.,1.); gl_FragColor=vec4(c/16.*uK+texture2D(uPrec,vU).rgb,1.); }`;
const FIN = `varying vec2 vU; uniform sampler2D uMap,uHalo; uniform float uForce,uFile; float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec3 c=max(texture2D(uMap,vU).rgb,0.);
 // Transit rapide : la pose s'allonge, les étoiles filent depuis le point visé, et l'exposition baisse pour rester lisible.
 if(uFile>0.){ vec2 w=vU-.5; float g=h(gl_FragCoord.xy); vec3 s=c; float n=1.; for(int i=0;i<10;i++){ float k=(float(i)+g)/10.; vec3 t=min(max(texture2D(uMap,.5+w*(1.-.15*uFile*k)).rgb,0.),vec3(2.)); float p=1.-k*.75; s+=t*p*1.5; n+=p; } c=mix(c,s/n,min(1.,uFile*1.6))*(1.-.38*uFile); }
 c+=texture2D(uHalo,vU).rgb*uForce*(1.-.5*uFile); 
 // Contraste léger dans les tons moyens, puis une épaule sur le canal le plus fort : une étoile très vive garde sa couleur au lieu de virer au blanc.
 vec3 b=min(c,vec3(1.)); c+=(b*b*(3.-2.*b)-b)*.22; vec3 e=.8+.2*(1.-exp(-(c-.8)/.42)); e=mix(c,e,step(.8,c)); float m=max(c.r,max(c.g,c.b)); c=m>.8?mix(e,c*((.8+.2*(1.-exp(-(m-.8)/.42)))/m),.2):c; float v=length(vU-.5); c*=1.-.2*smoothstep(.45,.85,v); /* Bruit triangulaire d'un niveau : les dégradés sombres du ciel ne font plus de marches, et le grain garde la même force partout. */ float g0=h(gl_FragCoord.xy)-.5; g0=sign(g0)*(1.-sqrt(max(0.,1.-2.*abs(g0)))); gl_FragColor=vec4(c+g0/255.,1.); }`;
const PLAN = new T.PlaneGeometry(2, 2);
const NB = 6;
export class Eclat {
  readonly scene: T.WebGLRenderTarget; private bas: T.WebGLRenderTarget[] = []; private haut: T.WebGLRenderTarget[] = [];
  private s = new T.Scene(); private q: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>; private cam = new T.Camera(); private m: Record<'seuil' | 'bas' | 'haut' | 'fin', T.ShaderMaterial>;
  /** Mouvement réduit : le transit ne garde que la baisse d'exposition et un filé très court. */
  private calme = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Force du débord, en multiple du réglage normal. */ set force(k: number) { this.m.fin.uniforms.uForce.value = 0.5 * k; }
  static possible(r: T.WebGLRenderer) { return !!r.getContext().getExtension('EXT_color_buffer_float') || !!r.getContext().getExtension('EXT_color_buffer_half_float'); }
  constructor(private r: T.WebGLRenderer, lisse: number) {
    const o = { type: T.HalfFloatType, depthBuffer: false } as const;
    this.scene = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, depthBuffer: true, samples: lisse });
    for (let i = 0; i < NB; i++) { this.bas.push(new T.WebGLRenderTarget(8, 8, o)); this.haut.push(new T.WebGLRenderTarget(8, 8, o)); }
    const mat = (f: string, u: Record<string, T.IUniform>) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: V, fragmentShader: f, uniforms: { uMap: { value: null }, uP: { value: new T.Vector2() }, ...u } });
    this.m = { seuil: mat(SEUIL, {}), bas: mat(BAS, {}), haut: mat(HAUT, { uPrec: { value: null }, uK: { value: 1 } }), fin: mat(FIN, { uHalo: { value: null }, uForce: { value: 0.5 }, uFile: { value: 0 } }) };
    this.q = new T.Mesh(PLAN, this.m.fin); this.q.frustumCulled = false; this.s.add(this.q);
  }
  /** Les quatre étapes sont-elles prêtes ? Sinon, leur préparation est lancée. */
  prete(p: Prets) { let ok = true; for (const m of Object.values(this.m)) { this.q.material = m; if (!p.pret(this.q)) ok = false; } return ok; }
  taille(w: number, h: number) { this.scene.setSize(w, h); for (let i = 0; i < NB; i++) { const k = 2 ** (i + 1); const [a, b] = [Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))]; this.bas[i].setSize(a, b); this.haut[i].setSize(a, b); } }
  private passe(m: T.ShaderMaterial, src: T.WebGLRenderTarget, to: T.WebGLRenderTarget | null) { this.q.material = m; m.uniforms.uMap.value = src.texture; m.uniforms.uP.value.set(1 / src.width, 1 / src.height); this.r.setRenderTarget(to); this.r.render(this.s, this.cam); }
  /** À appeler une fois la scène dessinée dans `scene`. */
  rend(file = 0) {
    const { m } = this; m.fin.uniforms.uFile.value = this.calme ? file * 0.25 : file; this.passe(m.seuil, this.scene, this.bas[0]);
    for (let i = 1; i < NB; i++) this.passe(m.bas, this.bas[i - 1], this.bas[i]);
    let src = this.bas[NB - 1]; for (let i = NB - 2; i >= 0; i--) { m.haut.uniforms.uPrec.value = this.bas[i].texture; m.haut.uniforms.uK.value = 0.6; this.passe(m.haut, src, this.haut[i]); src = this.haut[i]; }
    m.fin.uniforms.uHalo.value = src.texture; this.passe(m.fin, this.scene, null);
  }
  /** La surface partagée est libérée aussi : sinon elle garderait en mémoire tout l'ancien moteur, et la page avec lui. Elle se recrée seule au prochain dessin. */
  dispose() { PLAN.dispose(); this.scene.dispose(); [...this.bas, ...this.haut].forEach((t) => t.dispose()); Object.values(this.m).forEach((x) => x.dispose()); }
}
