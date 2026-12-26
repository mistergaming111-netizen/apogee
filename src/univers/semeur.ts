import { FAIRE, type Fait, type Quoi } from './semis';

type Attente = { quoi: Quoi; args: unknown; oui: (r: never) => void; non: (e: unknown) => void };
/** Confie le semis à un fil à part, et le rend dès qu'il n'a plus rien à faire. Sans Worker, ou s'il tombe en panne, le même calcul se fait ici, un morceau par tâche. */
export class Semeur {
  private w: Worker | null = null; private panne = typeof Worker === 'undefined'; private n = 0; private attente = new Map<number, Attente>(); private fini = false;
  /** Vrai quand le dernier travail est passé par le fil à part. */ ailleurs = false;
  fais<Q extends Quoi>(quoi: Q, args: Parameters<(typeof FAIRE)[Q]>[0]): Promise<Fait<Q>> {
    return new Promise((oui, non) => {
      if (this.fini) return; const a: Attente = { quoi, args, oui: oui as Attente['oui'], non }; const w = this.fil(); if (!w) { this.ici(a); return; }
      const id = ++this.n; this.attente.set(id, a);
      // Les arguments sont copiés, pas transmis : en cas de panne, il faut pouvoir refaire le calcul ici.
      try { w.postMessage({ id, quoi, args }); } catch { this.attente.delete(id); this.ici(a); }
    });
  }
  private fil() {
    if (this.panne) return null; if (this.w) return this.w;
    try {
      const w = (this.w = new Worker(new URL('./semis.worker.ts', import.meta.url), { type: 'module' }));
      w.onmessage = ({ data }: MessageEvent<{ id: number; r?: never; e?: string }>) => { const a = this.attente.get(data.id); if (!a) return; this.attente.delete(data.id); if (!this.attente.size) this.renvoie(); this.ailleurs = true; if (data.e) a.non(new Error(data.e)); else a.oui(data.r as never); };
      w.onerror = (e) => { e.preventDefault(); this.panne = true; this.renvoie(); const l = [...this.attente.values()]; this.attente.clear(); l.forEach((a) => this.ici(a)); };
      return w;
    } catch { this.panne = true; return null; }
  }
  private ici(a: Attente) { window.setTimeout(async () => { if (this.fini) return; this.ailleurs = false; try { a.oui((await (FAIRE[a.quoi] as (x: unknown) => unknown)(a.args)) as never); } catch (e) { a.non(e); } }, 0); }
  private renvoie() { this.w?.terminate(); this.w = null; }
  fin() { this.fini = true; this.attente.clear(); this.renvoie(); }
}
