import { audioCtx, isMuted, piste, voile } from './mixer';
import { boucle, coup, frappe } from './extraits';

export interface Propulsion { /** Poussée de 0 à 1, et densité de l'air autour : 1 au sol, 0 dans le vide. */ set: (k: number, air?: number) => void; stop: () => void }
/**
 * Un moteur-fusée fait de vrais enregistrements de décollage : le corps du jet, son crépitement, le grondement lointain et la structure qui vibre.
 * L'air se raréfie : les aigus partent d'abord, puis tout le reste, et il ne demeure que ce que la coque transmet.
 * `ton` règle la taille du moteur : 120 pour un monstre, 300 pour un étage, au-delà de 450 un simple jet de gaz froid.
 */
export function propulsion(ton = 240): Propulsion {
  let vrai: Propulsion | null = null; let fini = false; const prends = () => { if (vrai || fini) return vrai; const c = audioCtx(); return (vrai = c ? monte(c, ton) : null); }; prends();
  return { set: (k, air) => prends()?.set(k, air), stop() { fini = true; vrai?.stop(); vrai = null; } };
}
function monte(c: AudioContext, ton: number): Propulsion {
  const froid = ton >= 450; const taille = Math.min(1.25, Math.max(0.7, ton / 260)); const out = c.createGain(); out.connect(piste('sfx', 0, 0.06));
  const filtre = (type: BiquadFilterType, f: number, vers: AudioNode, q = 0.4) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(vers); return n; };
  const dehors = filtre('lowpass', 400, out); const haut = filtre('highpass', 1500, dehors); const coque = filtre('lowpass', 95, out);
  const jet = boucle(c, 'fusee', dehors); const crepite = froid ? null : boucle(c, 'fusee', haut); const loin = froid ? null : boucle(c, 'fusee-loin', dehors); const vibre = boucle(c, 'fusee-loin', coque); coup(c, 'choc');
  // La flamme n'est jamais égale : le crépitement est secoué au hasard, plusieurs fois par seconde.
  let [vif, couvre, fini] = [1, 0, false];
  return {
    set(k, air = 0.3) {
      if (fini) return; const t = c.currentTime; const p = isMuted() ? 0 : Math.min(1, Math.max(0, k)); const a = Math.min(1, Math.max(0, air)); const porte = 0.1 + 0.9 * a ** 0.6;
      if (p > 0.05 && t >= couvre) { couvre = t + 0.4; voile(0.5, 0.8); }
      dehors.frequency.setTargetAtTime(froid ? 300 + ton * p : 90 + 260 * p + 5200 * a ** 0.8 * (0.35 + 0.65 * p), t, 0.3);
      // La poussée s'établit en une demi-seconde et retombe un peu plus vite.
      const s = p > 0.02 ? 0.32 : 0.16; const vite = taille * (0.8 + 0.22 * p);
      jet.regle(p * (froid ? 0.5 : 0.85) * (froid ? 1 : porte), vite, s, 0.6); vif += (0.55 + Math.random() * 0.9 - vif) * 0.35;
      crepite?.regle(p ** 1.6 * a * 1.5 * vif, vite * 1.12, 0.06, 0.6); loin?.regle(p * 0.55 * porte, taille * (0.78 + 0.16 * p), s * 1.5, 0.8); vibre.regle(p * (froid ? 0.25 : 0.16 + 0.18 * a), taille * 0.66, s, 0.8);
    },
    stop() { if (fini) return; fini = true; for (const b of [jet, crepite, loin, vibre]) { b?.regle(0, 0.7, 0.22); b?.stop(1.4); } window.setTimeout(() => [out, dehors, haut, coque].forEach((n) => n.disconnect()), 1700); },
  };
}
/** L'allumage : le coup sourd des vannes et des tuyères, puis la poussée qui prend. */
export function allumage(force = 1) {
  const c = isMuted() ? null : audioCtx(); if (!c) return; const n = piste('sfx', 0, 0.12); if (!coup(c, 'choc')) return void window.setTimeout(() => frappe(c, 'choc', n, 0.6 * force, 0.5, 420), 250);
  frappe(c, 'choc', n, 0.7 * force, 0.46, 420); window.setTimeout(() => frappe(c, 'choc', n, 0.4 * force, 0.62, 900), 140);
}
let derniere = 0;
/** Un décollage entendu du sol, en six secondes : l'allumage, la montée en poussée, puis l'éloignement qui l'assourdit. */
export function decollage() {
  if (isMuted() || !audioCtx()) return; const ici = ++derniere; allumage(0.8); const m = propulsion(200); const t0 = performance.now();
  const id = window.setInterval(() => { const t = (performance.now() - t0) / 1000; if (t > 6 || ici !== derniere) { window.clearInterval(id); m.stop(); return; } m.set(Math.min(1, t / 0.9) * Math.min(1, Math.max(0, (6 - t) / 3.4)) ** 1.3, Math.max(0.02, 1 - Math.max(0, t - 1.2) / 4)); }, 60);
}
/** Séparation d'étage : les boulons claquent dans la structure, puis un souffle bref. */
export function separation() {
  const c = isMuted() ? null : audioCtx(); if (!c) return; const n = piste('sfx', 0, 0.05); if (!frappe(c, 'choc', n, 0.55, 0.85, 1600)) window.setTimeout(() => frappe(c, 'choc', n, 0.5, 0.85, 1600), 200);
  const m = propulsion(520); m.set(0.55, 0.2); window.setTimeout(() => m.stop(), 260);
}
