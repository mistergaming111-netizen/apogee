import { decollage, explosion } from './effets';
import { audioCtx, busNode, efface, isMuted, note, noiseBuffer, piste, puff, souffleSansFin, voile } from './mixer';
import { choeur, cordes, cuivre, frotte, harpe, hz, joue, nappe, orgue, peau, vibra } from './orchestre';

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
function air(start: number, dur: number, gain: number, from: number, to?: number, q?: number) {
  const c = now();
  if (c) puff('sfx', c.currentTime + start, dur, gain, from, to, q);
}
/** Lame de vibraphone : la note, son quatrième partiel, et un léger tremblement. */
export function vibe(freq: number, start = 0, dur = 1.1, gain = 0.07) {
  tone(freq, start, dur, 'sine', gain, undefined, 0.003);
  tone(freq * 1.003, start, dur * 0.9, 'sine', gain * 0.5, undefined, 0.003);
  tone(freq * 4, start, dur * 0.18, 'sine', gain * 0.35, undefined, 0.002);
}
/** Bip radio d'Apollo : montant pour parler, descendant pour finir. */
export const quindar = (start = 0, up = true, gain = 0.028) => tone(up ? 2525 : 2475, start, 0.2, 'sine', gain, undefined, 0.004);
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
/** Interrupteur de tableau de bord : la même touche ne sonne jamais deux fois pareil. */
const switchOn = (start: number, gain = 0.12) => {
  const k = 0.88 + Math.random() * 0.26; const c = now(); if (!c) return; const t = c.currentTime + start; const p = Math.random() * 0.3 - 0.15;
  puff('sfx', t, 0.014, gain, 2300 * k, 1400 * k, 2, p); note('sfx', 320 * k, t, 0.03, gain * 0.45, 'triangle', 205 * k, 0.002, p); puff('sfx', t + 0.038 + Math.random() * 0.014, 0.01, gain * 0.42, 3100 * k, 2100 * k, 3, p);
};
let tour = Math.floor(Math.random() * 8);

/** Joue maintenant, sauf si le son est coupé. */
const son = (f: (t: number) => void) => { const c = now(); if (c) f(c.currentTime + 0.015); };

/** Petite vibration sur téléphone, coupée avec le son. */
const buzz = (p: number | number[]) => {
  if (!isMuted() && 'vibrate' in navigator && window.matchMedia('(pointer: coarse)').matches) navigator.vibrate(p);
};

export const sfx = {
  /** Interrupteur à bascule. */
  click: () => switchOn(0),
  tick: () => switchOn(0, 0.045),
  /** On monte à bord : le verrou, puis deux bips montants. */
  monte: () => { switchOn(0); quindar(0.09, false, 0.014); quindar(0.31, true, 0.018); },
  /** On descend : les deux mêmes bips, à l'envers. */
  descend: () => { switchOn(0); quindar(0.09, true, 0.014); quindar(0.31, false, 0.018); },
  /** Mesure en cours : trois tops brefs. */
  scan: () => { [0, 0.13, 0.26].forEach((t, i) => tone(1480 + i * 220, t, 0.07, 'sine', 0.02, undefined, 0.004)); },
  /** Bonne réponse : « bip » de Houston et deux lames de vibraphone. */
  correct() { buzz(18); quindar(0, true, 0.016); son((t) => { const [a, b, d] = [[79, 86, 0], [76, 83, 88], [81, 85, 0], [78, 81, 86], [74, 81, 85], [79, 83, 0]][tour++ % 6]; vibra(a, t + 0.05, 1.1, 0.075, 'sfx'); vibra(b, t + 0.14, 1.6, 0.075, 'sfx'); if (d) vibra(d, t + 0.23, 1.7, 0.055, 'sfx'); }); },
  /** Mauvaise réponse : le thérémine s'effondre. */
  wrong() { buzz([30, 40, 30]); quindar(0, false, 0.016); son((t) => { [[43, 49, 50], [41, 47, 48], [44, 50, 51]][tour++ % 3].forEach((m, i) => joue({ f: hz(m), t: t + 0.05 + i * 0.012, d: 0.7, g: 0.07, onde: 'piano', pan: i * 0.3 - 0.3, a: 0.004, r: 0.3, filtre: [900, 700, 120], echo: 0.3, bus: 'sfx' })); }); },
  /** Générique de film spatial : cuivres, vibraphone, thérémine. */
  victory() { buzz([20, 50, 20, 50, 60]); son((t) => { efface(2.6, 0.2); [[50, 57, 62], [55, 62, 67], [57, 64, 69], [50, 57, 62, 66, 69, 74]].forEach((c, i) => { const q = t + [0, 0.2, 0.4, 0.62][i]; const d = i === 3 ? 2 : 0.17; c.forEach((m, n) => { cuivre(m, q, d, i === 3 ? 0.03 : 0.034, (n - 1.5) * 0.3); if (i === 3) cordes(m + 12, q, 2.4, 0.016, (1.5 - n) * 0.3); }); peau(q, 50, i === 3 ? 0.5 : 0.24, i === 3 ? 1.1 : 0.3, 2, 0, 'sfx', 0.5); }); frotte(t + 0.62, 2.4, 0.07, 'highpass', 5200, 0.5, 0, 'sfx', 7600, 0.6, 0.004); [81, 86, 90, 93].forEach((m, i) => harpe(m, t + 0.75 + i * 0.07, 1.8, 0.035)); }); },
  defeat() { son((t) => { efface(2.6, 0.25); [[62, 65, 69], [60, 63, 67], [57, 60, 63], [50, 53, 57]].forEach((c, i) => c.forEach((m, n) => cordes(m, t + i * 0.42, i === 3 ? 2.2 : 0.5, 0.026, (n - 1) * 0.5))); peau(t + 1.26, 41, 0.5, 1.4, 1.8, 0, 'sfx', 0.6); }); quindar(2.1, false, 0.016); },
  /** Décollage : le moteur s'allume, gronde, puis s'éloigne. */
  launch: () => decollage(),
  /** Séparation d'étage : un boulon explosif, un souffle. */
  stage() { air(0, 0.09, 0.6, 900, 200, 0.8); tone(98, 0, 0.3, 'square', 0.09, 42, 0.002); air(0.07, 0.6, 0.2, 700, 240); },
  boom: () => explosion(0.12),
  warp() { son((t) => { frotte(t, 1.3, 0.2, 'bandpass', 220, 1.1, -0.6, 'sfx', 4800, 0.6, 0.7); frotte(t + 0.05, 1.3, 0.2, 'bandpass', 260, 1.1, 0.6, 'sfx', 5600, 0.6, 0.75); nappe(50, t, 1.6, 0.022); nappe(62, t + 0.2, 1.6, 0.018); peau(t + 1, 44, 0.4, 0.9, 2, 0, 'sfx', 0.6); }); },
  /** Nouvel astre découvert. */
  discover() { son((t) => { const [k, l] = [[0, [62, 66, 69, 74, 78, 81]], [0, [62, 69, 73, 76, 81, 86]], [-2, [64, 67, 71, 76, 79, 83]], [3, [59, 66, 71, 73, 78, 83]]][tour++ % 4] as [number, number[]]; l.forEach((m, i) => harpe(m + k, t + i * 0.075, 2.2, 0.085)); choeur(69 + k, t + 0.35, 1.5, 0.045); cordes(50 + k, t + 0.2, 1.9, 0.02); }); quindar(1.9, true, 0.012); },
  /** Étoile touchée : la note monte avec l'éclat. */
  star: (i = 0) => son((t) => vibra([72, 74, 76, 79, 81, 84, 86, 88, 91, 93][i % 10], t, 1.8, 0.07, 'sfx')),
  cash() { son((t) => [91, 95, 100].forEach((m, i) => vibra(m, t + i * 0.055, 0.7, 0.045, 'sfx'))); },
  legend() { son((t) => { efface(3, 0.2); [50, 57, 62, 66, 69, 74, 78, 81, 86].forEach((m, i) => harpe(m, t + i * 0.06, 2.6, 0.05)); choeur(66, t + 0.5, 2.6, 0.032, -0.3); choeur(74, t + 0.6, 2.6, 0.026, 0.3); [50, 57, 62].forEach((m, i) => cuivre(m, t + 0.55, 2.2, 0.024, i * 0.3 - 0.3)); peau(t + 0.55, 44, 0.5, 1.4, 2, 0, 'sfx', 0.6); }); },
  toast() { son((t) => [[81, 86, 90], [79, 83, 90], [78, 85, 88]][tour++ % 3].forEach((m, i) => vibra(m, t + i * 0.09, 0.9 + i * 0.35, 0.042, 'sfx'))); },
  build() { son((t) => { [0, 0.11, 0.21].forEach((d, i) => { frotte(t + d, 0.05, 0.2, 'bandpass', 1300 + i * 260, 2, i * 0.4 - 0.4, 'sfx', 500, 0.15); peau(t + d, 96 + i * 14, 0.14, 0.1, 1.5, 0, 'sfx', 0.1); }); vibra(81, t + 0.34, 1.2, 0.05, 'sfx'); }); },
  /** Écho de sonar. Plus il est aigu, plus on est près. */
  ping(k: number) { const f = 260 * 2 ** (k * 2.6); tone(f, 0, 0.5, 'sine', 0.13, f * 0.985, 0.004); tone(f, 0.28, 0.45, 'sine', 0.035, f * 0.98, 0.004); },
  pad: (i: number, dur = 0.34) => son((t) => { const m = [60, 64, 67, 72, 76, 79][i]; orgue(m, t, dur, 0.045); vibra(m + 12, t, dur + 0.4, 0.05, 'sfx'); }),
};

/** Moteur en continu, pour les jeux d'adresse. `set(0..1)` règle la poussée. */
export function engine(color = 240) {
  const c = audioCtx();
  if (!c) return { set: () => {}, stop: () => {} };
  const out = c.createGain(); out.gain.value = 0; out.connect(piste('sfx', 0, 0.12));
  const s = c.createBufferSource(); s.buffer = noiseBuffer(c); s.loop = true;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = color; f.Q.value = 0.5;
  const chair = c.createGain(); chair.gain.value = 1; s.connect(f).connect(chair).connect(out);
  // La chambre de combustion crépite : le souffle est modulé par un bruit lent.
  const b = c.createBufferSource(); b.buffer = noiseBuffer(c); b.loop = true; b.playbackRate.value = 0.02; const bg = c.createGain(); bg.gain.value = 0.55; b.connect(bg).connect(chair.gain);
  const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 34; const og = c.createGain(); og.gain.value = 0.34; o.connect(og).connect(out);
  const h = c.createBiquadFilter(); h.type = 'bandpass'; h.frequency.value = color * 5; h.Q.value = 0.6; const hg = c.createGain(); hg.gain.value = 0.1; s.connect(h).connect(hg).connect(out);
  s.start(); b.start(); o.start();
  return {
    set: (k: number) => { const t = c.currentTime; out.gain.setTargetAtTime(isMuted() ? 0 : k * 0.36, t, 0.05); f.frequency.setTargetAtTime(color * (1 + k * 1.8), t, 0.08); o.frequency.setTargetAtTime(30 + k * 16, t, 0.1); hg.gain.setTargetAtTime(k * 0.16, t, 0.1); },
    stop: () => { const t = c.currentTime; out.gain.setTargetAtTime(0, t, 0.05); [s, b, o].forEach((n) => n.stop(t + 0.5)); },
  };
}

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

/** Moteurs électriques d'un rover : un sifflement qui monte avec la vitesse, et les roues dans la poussière. Avec de l'air, on entend aussi crisser le sable ; sans air, seul le châssis transmet un bruit sourd. */
export function roulement(air = false) {
  const c = audioCtx();
  if (!c) return { set: () => {}, stop: () => {} };
  const out = c.createGain(); out.gain.value = 0; out.connect(busNode('sfx'));
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(out);
  const o = [1, 1.007, 2.99].map((k, i) => { const n = c.createOscillator(); n.type = i < 2 ? 'sawtooth' : 'triangle'; n.frequency.value = 60 * k; const g = c.createGain(); g.gain.value = [0.05, 0.05, 0.03][i]; n.connect(g).connect(lp); n.start(); return { n, k }; });
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; const g = c.createGain(); g.gain.value = 0; f.connect(g).connect(busNode('sfx')); const bruits = souffleSansFin(c, f);
  // Le sol n'est jamais régulier : un bruit très lent fait varier la force du frottement, et des grains roulent par bouffées.
  const cahot = c.createBufferSource(); cahot.buffer = noiseBuffer(c); cahot.loop = true; cahot.playbackRate.value = 0.004; const cf = c.createGain(); cf.gain.value = 0.35; cahot.connect(cf); cahot.start(0, Math.random() * 4); bruits.push(cahot);
  const sable = c.createBiquadFilter(); sable.type = 'bandpass'; sable.frequency.value = 1500; sable.Q.value = 0.7; const grain = c.createGain(); grain.gain.value = 0.65; const crisse = c.createGain(); crisse.gain.value = 0; if (air) { bruits.push(...souffleSansFin(c, sable, 0.93)); cf.connect(grain.gain); sable.connect(grain).connect(crisse).connect(busNode('sfx')); }
  const relief = c.createGain(); relief.gain.value = 0; cf.connect(relief).connect(g.gain);
  let couvre = 0;
  return {
    /** Vitesse en m/s, effort de 0 à 1, part des roues au sol. */
    set: (v: number, effort: number, sol: number) => { const t = c.currentTime; const m = isMuted() ? 0 : 1; if (v > 0.3 && t > couvre) { couvre = t + 0.4; voile(0.6, 0.8); } o.forEach(({ n, k }) => n.frequency.setTargetAtTime((52 + v * 62) * k, t, 0.09)); out.gain.setTargetAtTime(m * (v < 0.05 && !effort ? 0 : 0.32 + effort * 0.5), t, 0.12); lp.frequency.setTargetAtTime(420 + v * 260 + effort * 300, t, 0.1); { const n = m * sol * Math.min(0.3, v * 0.075); g.gain.setTargetAtTime(n, t, 0.08); relief.gain.setTargetAtTime(n * 0.9, t, 0.08); crisse.gain.setTargetAtTime(m * sol * Math.min(0.05, v * 0.02), t, 0.08); } f.frequency.setTargetAtTime(110 + v * 55, t, 0.1); },
    stop: () => { out.gain.setTargetAtTime(0, c.currentTime, 0.06); for (const x of [g, relief, crisse]) x.gain.setTargetAtTime(0, c.currentTime, 0.06); o.forEach(({ n }) => n.stop(c.currentTime + 0.5)); bruits.forEach((n) => n.stop(c.currentTime + 0.5)); },
  };
}
