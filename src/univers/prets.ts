import * as T from 'three';

type Dessinable = T.Object3D & { material: T.Material };
/**
 * Un programme graphique peut demander deux secondes de préparation. Le dessiner avant la fin fige toute la page.
 * Ici, on lance la préparation, on demande à chaque image si c'est fini, et l'objet n'apparaît qu'une fois prêt.
 */
export class Prets {
  private ok = new WeakSet<T.Material>(); private caches: T.Object3D[] = [];
  constructor(private r: T.WebGLRenderer, private cam: T.Camera) { r.debug.checkShaderErrors = import.meta.env.DEV; }
  /** Lance la préparation si besoin. Vrai quand l'objet peut être dessiné sans attendre. */
  pret(o: T.Object3D): boolean {
    const m = (o as Dessinable).material; if (!m || this.ok.has(m)) return true;
    const p = this.r.properties.get(m) as { programs?: Map<string, { isReady(): boolean }> }; if (!p.programs) this.r.compile(o, this.cam);
    for (const q of p.programs?.values() ?? []) if (!q.isReady()) return false;
    this.ok.add(m); return true;
  }
  /** Dessine ce qui est prêt. Renvoie le nombre d'objets qui attendent encore. */
  rend(scene: T.Object3D, cam: T.Camera) {
    const { caches } = this; scene.traverseVisible((o) => { if (!this.pret(o)) { o.visible = false; caches.push(o); } });
    this.r.render(scene, cam); const n = caches.length; for (const o of caches) o.visible = true; caches.length = 0; return n;
  }
  /**
   * Prépare le reste d'avance, sans prendre toute la carte graphique : quelques programmes à la fois.
   * `essais` : ceux qui dessinent une fois dans une image minuscule dès qu'ils sont prêts, pour finir leur préparation.
   */
  davance(essais: T.Object3D[], reste: T.Object3D[], type: T.TextureDataType, fini: () => boolean, apres?: () => void) {
    const file = [...essais, ...reste]; const aEssayer = new Set(essais); const large = Math.max(2, Math.floor((navigator.hardwareConcurrency || 4) / 4)); let encours: T.Object3D[] = [];
    const rt = new T.WebGLRenderTarget(4, 4, { depthBuffer: false, type });
    const pas = () => {
      if (fini()) return; const t = performance.now(); let dessin = false;
      encours = encours.filter((o) => { if (dessin || !this.pret(o)) return true; if (aEssayer.has(o)) { dessin = true; const old = this.r.getRenderTarget(); this.r.setRenderTarget(rt); this.r.render(o, this.cam); this.r.setRenderTarget(old); } return false; });
      while (encours.length < large && file.length && performance.now() - t < 4) { const o = file.shift()!; if (aEssayer.has(o) || !this.pret(o)) encours.push(o); }
      if (file.length || encours.length) window.setTimeout(pas, 24); else { rt.dispose(); apres?.(); }
    };
    pas();
  }
}
