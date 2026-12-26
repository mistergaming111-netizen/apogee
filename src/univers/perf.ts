import type * as T from 'three';

/** Ce que chaque moteur ajoute aux mesures communes : une ligne par entrée. */
export type Releve = () => Record<string, string | number>;
/**
 * Télémétrie, seulement avec `?perf=1` dans l'adresse. Sans elle, ce fichier n'est même pas téléchargé.
 * Une image peut demander vingt rendus : les compteurs de three sont remis à zéro ici, une fois par image, et non à chaque rendu.
 */
export class Perf {
  private e = document.createElement('pre'); private t0 = 0; private ms = 16; private pire = 0; private n = 0; private dit = 0; private cumul = 0; private fps = 0;
  constructor(private r: T.WebGLRenderer, private nom: string, private plus: Releve) {
    r.info.autoReset = false; this.e.className = 'perf-apogee'; this.e.setAttribute('aria-hidden', 'true'); this.e.dataset.testid = 'perf';
    this.e.style.cssText = 'position:fixed;left:8px;top:64px;z-index:9999;margin:0;padding:8px 10px;font:12px/1.45 ui-monospace,Consolas,monospace;color:#cfe3ff;background:rgba(4,8,16,.82);border:1px solid rgba(140,180,255,.25);border-radius:6px;pointer-events:none;white-space:pre';
    document.body.append(this.e);
  }
  /** Juste avant de dessiner une image. */
  debut() { this.r.info.reset(); }
  /** Juste après. `now` : l'heure de l'image. */
  fin(now: number) {
    const d = now - this.t0; this.t0 = now; if (d > 0 && d < 500) { this.ms += (d - this.ms) * 0.1; this.pire = Math.max(this.pire, d); this.n++; this.cumul += d; }
    if (now - this.dit < 400) return; this.dit = now; if (this.cumul) this.fps = (1000 * this.n) / this.cumul;
    const { render: q, memory: m, programs: p } = this.r.info; const f = (x: number) => x.toLocaleString('fr-FR');
    const l: Record<string, string | number> = { fps: this.fps.toFixed(0), 'frameTime ms': `${this.ms.toFixed(1)}  (pire ${this.pire.toFixed(0)})`, drawCalls: q.calls, triangles: f(q.triangles), points: f(q.points), ...this.plus(), 'textures / formes': `${m.textures} / ${m.geometries}`, programmes: p?.length ?? 0 };
    this.e.textContent = `${this.nom}\n${Object.entries(l).map(([k, v]) => `${k.padEnd(18)}${v}`).join('\n')}`; this.pire = this.n = this.cumul = 0;
  }
  dispose() { this.e.remove(); this.r.info.autoReset = true; }
}
