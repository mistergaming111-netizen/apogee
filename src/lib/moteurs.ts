import { audioCtx, busNode, isMuted, noiseBuffer, souffleSansFin, voile } from './mixer';
import { EFFET, type Modele, type ReglageEngin } from './engins';
import { boucle, type Boucle } from './extraits';

/** Le bruit des engins : un vrai enregistrement par machine, et par-dessus un timbre calculé qui suit le régime, le boost et les pneus montés. Sans l'enregistrement, le timbre calculé suffit. */
interface Timbre {
  /** Note à l'arrêt et à la pointe, en hertz. */ bas: number; haut: number; /** Vitesse de pointe, en m/s. */ pointe: number; /** Harmoniques : rapport et force. */ voix: [number, number][]; onde: OscillatorType;
  /** Ce que le châssis laisse passer. */ filtre: number; ouvre: number; /** Grain des engrenages : part de modulation, et dents par tour. */ grain: number; dents: number; /** Basse ajoutée. */ sub: number; /** Force du roulement au sol. */ sol: number; force: number; /** Pas des maillons, en mètres. */ maillon?: number;
}
const TIMBRES: Record<Modele, Timbre> = {
  lrv: { bas: 54, haut: 330, pointe: 6, voix: [[1, 0.5], [1.007, 0.5], [2.99, 0.3]], onde: 'sawtooth', filtre: 420, ouvre: 1500, grain: 0.18, dents: 0.5, sub: 0.1, sol: 1, force: 1 },
  buggy: { bas: 72, haut: 520, pointe: 12.5, voix: [[1, 0.5], [2.01, 0.42], [3.02, 0.24]], onde: 'sawtooth', filtre: 620, ouvre: 2300, grain: 0.42, dents: 0.25, sub: 0.08, sol: 1.05, force: 0.95 },
  mule: { bas: 29, haut: 98, pointe: 7.6, voix: [[1, 0.8], [1.5, 0.4], [2.005, 0.45], [4.01, 0.16]], onde: 'sawtooth', filtre: 230, ouvre: 420, grain: 0.5, dents: 0.5, sub: 0.75, sol: 1.35, force: 1.3 },
  intercepteur: { bas: 95, haut: 940, pointe: 16.7, voix: [[1, 0.4], [1.004, 0.36], [2, 0.18], [5.01, 0.09]], onde: 'triangle', filtre: 1100, ouvre: 4200, grain: 0.08, dents: 1, sub: 0.12, sol: 0.7, force: 1.15 },
  chenille: { bas: 38, haut: 128, pointe: 3.2, voix: [[1, 0.7], [2.02, 0.42], [3.5, 0.2]], onde: 'square', filtre: 260, ouvre: 560, grain: 0.34, dents: 0.5, sub: 0.45, sol: 0.8, force: 0.8, maillon: 0.16 },
  curiosity: { bas: 60, haut: 210, pointe: 2.52, voix: [[1, 0.5], [1.007, 0.5], [2.99, 0.3]], onde: 'sawtooth', filtre: 420, ouvre: 700, grain: 0.12, dents: 1, sub: 0.05, sol: 1, force: 0.9 },
};
/** L'enregistrement de chaque machine : lequel, à quelle force, et son allure de lecture à l'arrêt et à la pointe. */
const PRISES: Record<Modele, [Boucle, number, number, number]> = { lrv: ['moteur-fin', 0.85, 0.72, 1.3], buggy: ['moteur-vif', 0.85, 0.8, 1.75], mule: ['moteur-lourd', 0.9, 0.62, 1.05], intercepteur: ['moteur-vif', 0.7, 1.1, 2.6], chenille: ['moteur-lourd', 0.6, 0.8, 1.2], curiosity: ['moteur-fin', 0.75, 0.6, 0.95] };
/** Part du timbre calculé qui reste sous l'enregistrement. */
const DESSOUS = 0.32;
export interface SonEngin { /** Vitesse en m/s, effort de 0 à 1,4, part des roues au sol, boost et dérapage. */ set: (v: number, effort: number, sol: number, boost?: number, glisse?: number) => void; stop: () => void }
const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Construit le son vers une sortie donnée. Séparé du jeu pour pouvoir l'écouter hors ligne. */
export function monteMoteur(c: BaseAudioContext, dehors: AudioNode, id: Modele, r: Pick<ReglageEngin, 'moteur' | 'boost' | 'pneus'>, air: boolean): SonEngin {
  const ctx = c as AudioContext; const T = TIMBRES[id]; const [nm, nb, np] = [r.moteur - 1, r.boost - 1, r.pneus - 1]; const pointe = T.pointe * EFFET.pointe[nm]; const osc: OscillatorNode[] = []; const bruits: AudioBufferSourceNode[] = [];
  const gain = (v: number, ...n: AudioNode[]) => { const g = c.createGain(); g.gain.value = v; let a: AudioNode = g; for (const x of n) { a.connect(x as AudioNode); a = x; } return g; };
  const filtre = (type: BiquadFilterType, f: number, q: number, n: AudioNode) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(n); return b; };
  const onde = (type: OscillatorType, f: number, n: AudioNode | AudioParam) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(n as AudioNode); o.start(); osc.push(o); return o; };
  // À l'arrêt, tout l'engin est débranché de la sortie : le navigateur ne calcule plus rien.
  const vers = c.createGain(); vers.connect(dehors); let [branche, calme] = [true, 0];
  const sortie = gain(0, vers); const calcule = gain(1, sortie); const lp = filtre('lowpass', T.filtre, 0.8, calcule);
  const [prise, fort, lent, rapide] = PRISES[id]; const pf = filtre('lowpass', T.filtre * 2, 0.5, sortie); const vrai = boucle(c, prise, pf, () => calcule.gain.setTargetAtTime(DESSOUS, c.currentTime, 0.4)); const train = T.maillon ? boucle(c, 'chenilles', filtre('lowpass', 2600, 0.5, vers)) : null;
  // Le moteur. Au niveau 2, il gagne du corps ; au niveau 3, le grain s'efface et une turbine siffle au-dessus.
  const corps = gain(1, lp); const voix = T.voix.map(([k, g]) => ({ k, o: onde(T.onde, T.bas * k, gain(g * 0.11, corps)) })); if (nm > 0) voix.push({ k: 0.5, o: onde('sawtooth', T.bas / 2, gain(0.05 + 0.02 * nm, corps)) }, { k: 1.498, o: onde('triangle', T.bas * 1.5, gain(0.05, corps)) });
  const sub = onde('sine', T.bas, gain(T.sub * 0.14 * (1 + nm * 0.3), lp)); const grain = gain(T.grain * [1, 0.7, 0.35][nm]); grain.connect(corps.gain); const dents = onde('square', 20, grain);
  const sifflet = nm > 1 ? { g: gain(0, sortie), o: null as OscillatorNode | null } : null; if (sifflet) sifflet.o = onde('sine', T.bas * 7, sifflet.g);
  // Le sol : un frottement sourd, plus gras quand les pneus sont larges. Le sable ne crisse que s'il y a de l'air.
  const roule = gain(0, vers); const rf = filtre('lowpass', 160, 0.5, roule); bruits.push(...souffleSansFin(ctx, rf)); const cahot = c.createBufferSource(); cahot.buffer = noiseBuffer(ctx); cahot.loop = true; cahot.playbackRate.value = 0.004; const relief = gain(0); cahot.connect(relief); relief.connect(roule.gain); cahot.start(0, Math.random() * 4); bruits.push(cahot);
  const sable = gain(0, vers); bruits.push(...souffleSansFin(ctx, filtre('bandpass', 1500 - np * 220, 0.7, sable), 0.93));
  // Les maillons : un claquement par patin qui touche le sol, dont la cadence suit la vitesse.
  const claque = T.maillon ? gain(0, vers) : null; const patins = claque ? [filtre('bandpass', 640 - np * 90, 5, claque), filtre('bandpass', 1750, 7, gain(0.45, claque))].map((n) => onde('sawtooth', 1, gain(0.9, n))) : [];
  // Le boost : un souffle au niveau 1, une poussée plus grave au 2, une turbine qui monte en régime au 3.
  const jet = gain(0, vers); const souffle = gain(1, jet); const flamme = boucle(c, 'pousse', filtre('lowpass', air ? 5200 : 1500, 0.5, vers), () => souffle.gain.setTargetAtTime(0.4, c.currentTime, 0.2)); const jf = filtre('bandpass', 700, [0.9, 0.7, 0.6][nb], souffle); bruits.push(...souffleSansFin(ctx, jf, 1.07)); const grave = nb > 0 ? gain(0, vers) : null; if (grave) bruits.push(...souffleSansFin(ctx, filtre('lowpass', 210, 1.2, grave), 0.7));
  const turbine = nb > 1 ? gain(0, vers) : null; const pales = turbine ? [onde('triangle', 300, gain(0.6, turbine)), onde('sine', 302, gain(0.5, turbine))] : []; let couvre = 0;
  return {
    set(v, effort, sol, boost = 0, glisse = 0) {
      const t = c.currentTime; const m = isMuted() ? 0 : 1; const dort = !m || (v < 0.05 && !effort && !boost); if (!dort) { calme = t; if (!branche) { vers.connect(dehors); branche = true; } } else if (branche && t - calme > 2) { vers.disconnect(); branche = false; }
      const va = (p: AudioParam, x: number, s = 0.1) => p.setTargetAtTime(x, t, s); if (v > 0.3 && t >= couvre) { couvre = t + 0.4; voile(0.6, 0.8); }
      const k = Math.min(1.35, (v / pointe) * (1 + 0.12 * effort)); const f = T.bas + (T.haut - T.bas) * [1, 1.12, 1.3][nm] * k ** 0.85; for (const x of voix) va(x.o.frequency, f * x.k, 0.08); va(sub.frequency, Math.max(26, f * 0.5), 0.1); va(dents.frequency, 7 + f * T.dents * 0.5, 0.08);
      const vif = v < 0.05 && !effort ? 0 : 0.34 + effort * 0.5; va(sortie.gain, m * vif * T.force * [1, 1.08, 1.12][nm], 0.11); va(lp.frequency, T.filtre + T.ouvre * (0.55 * k + 0.4 * effort) * (1 + 0.35 * nm)); if (sifflet) { va(sifflet.o!.frequency, Math.min(5200, f * 5.02), 0.16); va(sifflet.g.gain, 0.016 * borne(k * 1.4, 0, 1) * (0.5 + 0.5 * effort), 0.2); }
      vrai.regle(dort ? 0 : fort, (lent + (rapide - lent) * Math.min(1.2, k)) * [1, 1.05, 1.12][nm]); va(pf.frequency, (air ? 1.5 : 1) * (T.filtre * 2 + T.ouvre * (0.9 * k + 0.6 * effort)) * (1 + 0.25 * nm)); train?.regle(dort ? 0 : m * sol * borne(v * 0.5, 0, 1) * (0.55 + 0.1 * np), 0.55 + 0.6 * Math.min(1.2, k)); flamme.regle(boost > 0.02 ? m * boost * [0.55, 0.65, 0.7][nb] : 0, [1, 0.86, 1.12][nb] * (0.9 + 0.15 * boost), 0.07);
      const n = m * sol * T.sol * (1 + 0.18 * np) * Math.min(0.3, v * 0.055); va(roule.gain, n + glisse * 0.02 * sol * m, 0.08); va(relief.gain, n * 0.35, 0.08); va(rf.frequency, 110 + v * (48 - 7 * np) + glisse * 60); va(sable.gain, m * sol * ((air ? Math.min(0.05, v * 0.012) : 0) + Math.min(0.06, glisse * (air ? 0.028 : 0.012))), 0.07);
      if (claque) { const pas = v / T.maillon!; patins.forEach((o, i) => va(o.frequency, Math.max(0.01, pas * (i ? 1.005 : 1)), 0.05)); va(claque.gain, m * sol * borne(v * 0.9, 0, 1) * (0.26 + 0.05 * np), 0.07); }
      va(jet.gain, m * boost * [0.1, 0.12, 0.13][nb], 0.07); va(jf.frequency, 420 + boost * [1100, 900, 1500][nb], 0.22); if (grave) va(grave.gain, m * boost * 0.2, 0.09); if (turbine) { va(turbine.gain, m * boost * 0.035, 0.18); pales.forEach((o, i) => va(o.frequency, (300 + 1500 * boost) * (i ? 1.006 : 1), 0.45)); }
    },
    stop() { const t = c.currentTime; for (const b of [vrai, train, flamme]) b?.stop(0.5); window.setTimeout(() => vers.disconnect(), 700); for (const g of [sortie, roule, sable, jet, relief, claque, grave, turbine]) g?.gain.setTargetAtTime(0, t, 0.06); [...osc, ...bruits].forEach((n) => n.stop(t + 0.5)); },
  };
}
/** Le même, branché sur le jeu. Sans audio, il ne fait rien. */
export function moteur(id: Modele, r: ReglageEngin, air: boolean): SonEngin { const c = audioCtx(); return c ? monteMoteur(c, busNode('sfx'), id, r, air) : { set: () => {}, stop: () => {} }; }
