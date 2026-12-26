import { explosion } from './effets';
import { coup, frappe } from './extraits';
import { allumage, decollage, propulsion, separation } from './propulsion';
import { audioCtx, busNode, efface, isMuted, note, piste, souffleSansFin, voile } from './mixer';
import { choeur, cordes, cuivre, frotte, harpe, hz, joue, orgue, peau, vibra } from './orchestre';

export { isMuted } from './mixer';

/*
 * Palette sonore de l'âge spatial : les vrais « bips » radio d'Apollo (2 525 et 2 475 Hz),
 * un vibraphone, une harpe, des cuivres, des cordes et des moteurs. Ni cristal, ni bois, ni tampon.
 */
const now = () => (isMuted() ? null : audioCtx());
function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.08, slide?: number, attack?: number) {
  const c = now();
  if (c) note('sfx', freq, c.currentTime + start, dur, gain, type, slide, attack);
}
/** Lame de vibraphone : la note, son quatrième partiel, et un léger tremblement. */
export function vibe(freq: number, start = 0, dur = 1.1, gain = 0.07) {
  tone(freq, start, dur, 'sine', gain, undefined, 0.003);
  tone(freq * 1.003, start, dur * 0.9, 'sine', gain * 0.5, undefined, 0.003);
  tone(freq * 4, start, dur * 0.18, 'sine', gain * 0.35, undefined, 0.002);
}
/** Bip radio d'Apollo, aux vraies fréquences : montant pour parler, descendant pour finir. Très bas dans le mixage : on le devine, il ne perce jamais. */
export const quindar = (start = 0, up = true, gain = 0.009) => tone(up ? 2525 : 2475, start, 0.18, 'sine', Math.min(0.009, gain * 0.6), undefined, 0.02);
/** Thérémine : une voix qui glisse et qui vibre. */
export function theremin(from: number, to: number, start: number, dur: number, gain = 0.05) {
  const c = now();
  if (!c) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const v = c.createOscillator();
  const d = c.createGain();
  const g = c.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.8);
  v.frequency.value = 6.2;
  d.gain.value = Math.min(from, to) * 0.022;
  v.connect(d).connect(o.frequency);
  g.gain.value = 0; g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.07);
  g.gain.setValueAtTime(gain, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(busNode('sfx'));
  o.start(t);
  v.start(t);
  o.stop(t + dur + 0.05);
  v.stop(t + dur + 0.05);
}
/** Un vrai petit mécanisme : relais, interrupteur ou verrou. Jamais deux fois tout à fait pareil, et les aigus restent feutrés. */
const touche = (id: 'relais' | 'bascule' | 'verrou', force: number, allure = 1, aigu = 3000, retard = 0) => {
  const c = now(); if (!c) return; const va = () => frappe(c, id, piste('sfx', Math.random() * 0.24 - 0.12), force * (0.88 + Math.random() * 0.24), allure * (0.94 + Math.random() * 0.12), aigu);
  if (retard) { coup(c, id); window.setTimeout(va, retard); } else if (!va()) window.setTimeout(va, 110);
};
/** Charge d'avance les bruits d'interface, au premier geste : le premier clic sonne déjà juste. */
export const prepareTouches = () => { const c = now(); if (c) (['relais', 'bascule', 'verrou', 'choc'] as const).forEach((id) => coup(c, id)); };
let tour = Math.floor(Math.random() * 8);

/** Joue maintenant, sauf si le son est coupé. */
const son = (f: (t: number) => void) => { const c = now(); if (c) f(c.currentTime + 0.015); };

/** Petite vibration sur téléphone, coupée avec le son. */
const buzz = (p: number | number[]) => {
  if (!isMuted() && 'vibrate' in navigator && window.matchMedia('(pointer: coarse)').matches) navigator.vibrate(p);
};

export const sfx = {
  /** Interrupteur à bascule. */
  click: () => touche('bascule', 0.2),
  tick: () => touche('relais', 0.1, 1, 2400),
  /** Une pièce, une peinture ou un engin change : le verrou se referme. */
  equipe: () => { touche('verrou', 0.26, 0.86, 2400); touche('relais', 0.08, 0.9, 1800, 170); },
  /** On monte à bord : le verrou, puis deux bips montants. */
  monte: () => { touche('verrou', 0.3, 0.8, 2200); quindar(0.24); },
  /** On descend : les deux mêmes bips, à l'envers. */
  descend: () => { touche('verrou', 0.26, 0.92, 2200); quindar(0.2, false); },
  /** Mesure en cours : trois tops brefs et graves. */
  scan: () => { [0, 0.16, 0.32].forEach((t, i) => tone(620 + i * 90, t, 0.09, 'sine', 0.014, undefined, 0.015)); },
  /** Bonne réponse : « bip » de Houston et deux lames de vibraphone. */
  correct() { buzz(18); quindar(0, true, 0.016); son((t) => { const [a, b, d] = [[79, 86, 0], [76, 83, 88], [81, 85, 0], [78, 81, 86], [74, 81, 85], [79, 83, 0]][tour++ % 6]; vibra(a, t + 0.05, 1.1, 0.075, 'sfx'); vibra(b, t + 0.14, 1.6, 0.075, 'sfx'); if (d) vibra(d, t + 0.23, 1.7, 0.055, 'sfx'); }); },
  /** Mauvaise réponse : le thérémine s'effondre. */
  wrong() { buzz([30, 40, 30]); quindar(0, false, 0.016); son((t) => { [[43, 49, 50], [41, 47, 48], [44, 50, 51]][tour++ % 3].forEach((m, i) => joue({ f: hz(m), t: t + 0.05 + i * 0.012, d: 0.7, g: 0.07, onde: 'piano', pan: i * 0.3 - 0.3, a: 0.004, r: 0.3, filtre: [900, 700, 120], echo: 0.3, bus: 'sfx' })); }); },
  /** Générique de film spatial : cuivres, vibraphone, thérémine. */
  victory() { buzz([20, 50, 20, 50, 60]); son((t) => { efface(2.6, 0.2); [[50, 57, 62], [55, 62, 67], [57, 64, 69], [50, 57, 62, 66, 69, 74]].forEach((c, i) => { const q = t + [0, 0.2, 0.4, 0.62][i]; const d = i === 3 ? 2 : 0.17; c.forEach((m, n) => { cuivre(m, q, d, i === 3 ? 0.03 : 0.034, (n - 1.5) * 0.3); if (i === 3) cordes(m + 12, q, 2.4, 0.016, (1.5 - n) * 0.3); }); peau(q, 50, i === 3 ? 0.5 : 0.24, i === 3 ? 1.1 : 0.3, 2, 0, 'sfx', 0.5); }); frotte(t + 0.62, 2.4, 0.07, 'highpass', 5200, 0.5, 0, 'sfx', 7600, 0.6, 0.004); [81, 86, 90, 93].forEach((m, i) => harpe(m, t + 0.75 + i * 0.07, 1.8, 0.035)); }); },
  defeat() { son((t) => { efface(2.6, 0.25); [[62, 65, 69], [60, 63, 67], [57, 60, 63], [50, 53, 57]].forEach((c, i) => c.forEach((m, n) => cordes(m, t + i * 0.42, i === 3 ? 2.2 : 0.5, 0.026, (n - 1) * 0.5))); peau(t + 1.26, 41, 0.5, 1.4, 1.8, 0, 'sfx', 0.6); }); quindar(2.1, false, 0.016); },
  /** Décollage : le moteur s'allume, gronde, puis s'éloigne. */
  launch: () => decollage(),
  allumage: () => allumage(),
  /** Séparation d'étage : un boulon explosif, un souffle. */
stage: () => separation(),
  boom: () => explosion(0.12),
  warp() { touche('verrou', 0.2, 0.68, 1300); son((t) => { frotte(t + 0.03, 1.1, 0.075, 'lowpass', 130, 0.5, -0.3, 'sfx', 430, 0.25, 0.45); frotte(t + 0.08, 1.2, 0.06, 'lowpass', 110, 0.5, 0.3, 'sfx', 360, 0.25, 0.5); }); },
  /** Nouvel astre découvert. */
  discover() { son((t) => { const [k, l] = [[0, [62, 66, 69, 74, 78, 81]], [0, [62, 69, 73, 76, 81, 86]], [-2, [64, 67, 71, 76, 79, 83]], [3, [59, 66, 71, 73, 78, 83]]][tour++ % 4] as [number, number[]]; l.forEach((m, i) => harpe(m + k, t + i * 0.075, 2.2, 0.085)); choeur(69 + k, t + 0.35, 1.5, 0.045); cordes(50 + k, t + 0.2, 1.9, 0.02); }); quindar(1.9, true, 0.012); },
  /** Étoile touchée : la note monte avec l'éclat. */
  star: (i = 0) => son((t) => vibra([72, 74, 76, 79, 81, 84, 86, 88, 91, 93][i % 10], t, 1.8, 0.07, 'sfx')),
  cash() { touche('verrou', 0.28, 0.9, 2600); son((t) => [74, 79].forEach((m, i) => vibra(m, t + 0.12 + i * 0.08, 0.7, 0.03, 'sfx'))); },
  legend() { son((t) => { efface(3, 0.2); [50, 57, 62, 66, 69, 74, 78, 81, 86].forEach((m, i) => harpe(m, t + i * 0.06, 2.6, 0.05)); choeur(66, t + 0.5, 2.6, 0.032, -0.3); choeur(74, t + 0.6, 2.6, 0.026, 0.3); [50, 57, 62].forEach((m, i) => cuivre(m, t + 0.55, 2.2, 0.024, i * 0.3 - 0.3)); peau(t + 0.55, 44, 0.5, 1.4, 2, 0, 'sfx', 0.6); }); },
  toast() { son((t) => [[69, 74, 78], [67, 71, 78], [66, 73, 76]][tour++ % 3].forEach((m, i) => vibra(m, t + i * 0.09, 0.9 + i * 0.35, 0.034, 'sfx'))); },
  build() { touche('verrou', 0.3, 0.72, 2000); touche('relais', 0.14, 0.8, 2000, 190); touche('verrou', 0.24, 0.95, 2400, 330); },
  /** Écho de sonar. Plus il est aigu, plus on est près. */
  ping(k: number) { const f = 260 * 2 ** (k * 2.6); tone(f, 0, 0.5, 'sine', 0.13, f * 0.985, 0.004); tone(f, 0.28, 0.45, 'sine', 0.035, f * 0.98, 0.004); },
  pad: (i: number, dur = 0.34) => son((t) => { const m = [60, 64, 67, 72, 76, 79][i]; orgue(m, t, dur, 0.045); vibra(m + 12, t, dur + 0.4, 0.05, 'sfx'); }),
};

/** Moteur en continu, pour les jeux d'adresse. `set(0..1)` règle la poussée. */
export const engine = (color = 240) => propulsion(color);

/** Les pales d'Ingenuity : deux rotors à 2 537 tours par minute font un bourdon à 84 hertz. C'est la note que le micro de Perseverance a vraiment enregistrée, étouffée par l'air trop fin. */
export function pales() {
  const c = audioCtx(); if (!c) return { set: () => {}, stop: () => {} };
  const out = c.createGain(); out.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.connect(out); out.connect(busNode('sfx'));
  const o = ([[1, 0.3], [2, 0.14], [3, 0.06], [1.006, 0.2]] as const).map(([k, v], i) => { const n = c.createOscillator(); n.type = i ? 'triangle' : 'sine'; n.frequency.value = 84 * k; const g = c.createGain(); g.gain.value = v; n.connect(g).connect(lp); n.start(); return { n, k }; });
  const g = c.createGain(); g.gain.value = 0.12; g.connect(lp); const bruits = souffleSansFin(c, g); let couvre = 0;
  return {
    /** Part du régime et effort demandé, de 0 à 1 ; distance de l'oreille, en mètres. */
    set: (k: number, effort: number, loin: number) => { const t = c.currentTime; if (k > 0.2 && t > couvre) { couvre = t + 0.4; voile(0.45, 0.8); } o.forEach(({ n, k: q }) => n.frequency.setTargetAtTime(Math.max(6, 84 * k) * q, t, 0.05)); lp.frequency.setTargetAtTime(240 + 260 * effort + 160 * k, t, 0.1); out.gain.setTargetAtTime(isMuted() || k < 0.02 ? 0 : (k * k * (0.3 + 0.16 * effort)) / (1 + loin / 14), t, 0.08); },
    stop: () => { const t = c.currentTime; out.gain.setTargetAtTime(0, t, 0.06); o.forEach(({ n }) => n.stop(t + 0.5)); bruits.forEach((n) => n.stop(t + 0.5)); },
  };
}
