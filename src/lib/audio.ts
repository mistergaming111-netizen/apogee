import { audioCtx, busNode, isMuted, note, noiseBuffer, puff } from './mixer';

export { isMuted } from './mixer';

/*
 * Palette sonore de l'âge spatial : les vrais « bips » radio d'Apollo (2 525 et 2 475 Hz),
 * un vibraphone de salon, un thérémine et des moteurs. Ni cristal, ni bois, ni tampon.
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
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.07);
  g.gain.setValueAtTime(gain, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(busNode('sfx'));
  o.start(t);
  v.start(t);
  o.stop(t + dur + 0.05);
  v.stop(t + dur + 0.05);
}
const switchOn = (start: number, gain = 0.12) => {
  air(start, 0.016, gain, 2100, 1400, 2);
  tone(320, start, 0.03, 'triangle', gain * 0.5, 210, 0.002);
};

/** Petite vibration sur téléphone, coupée avec le son. */
const buzz = (p: number | number[]) => {
  if (!isMuted() && 'vibrate' in navigator && window.matchMedia('(pointer: coarse)').matches) navigator.vibrate(p);
};

export const sfx = {
  /** Interrupteur à bascule. */
  click: () => switchOn(0),
  tick: () => switchOn(0, 0.045),
  /** Bonne réponse : « bip » de Houston et deux lames de vibraphone. */
  correct() { buzz(18); quindar(0); vibe(783.99, 0.07, 0.8); vibe(1174.66, 0.16, 1.2); },
  /** Mauvaise réponse : le thérémine s'effondre. */
  wrong() { buzz([30, 40, 30]); quindar(0, false); theremin(392, 185, 0.06, 0.5, 0.075); },
  /** Générique de film spatial : cuivres, vibraphone, thérémine. */
  victory() {
    buzz([20, 50, 20, 50, 60]);
    ([[392, 0], [523.25, 0.16], [587.33, 0.32], [783.99, 0.48]] as const).forEach(([f, t], i) => { tone(f, t, i === 3 ? 0.9 : 0.17, 'sawtooth', 0.032, undefined, 0.02); tone(f * 1.5, t, i === 3 ? 0.9 : 0.15, 'triangle', 0.045, undefined, 0.02); });
    [1174.66, 1396.91, 1567.98, 2093].forEach((f, i) => vibe(f, 0.6 + i * 0.09, 1.2, 0.045));
    theremin(783.99, 1567.98, 0.62, 1.1, 0.035);
  },
  defeat() { theremin(523.25, 311.13, 0, 0.6, 0.06); theremin(311.13, 146.83, 0.5, 1, 0.07); tone(73.42, 0.6, 1.1, 'triangle', 0.13, 55, 0.05); quindar(1.5, false); },
  /** Décollage : le moteur s'allume, gronde, puis s'éloigne. */
  launch() { air(0, 0.5, 0.3, 90, 320, 0.7); air(0.25, 3.4, 0.55, 180, 900, 0.6); tone(46, 0.1, 3.2, 'sawtooth', 0.11, 96, 0.5); air(1.8, 2.6, 0.2, 1500, 300, 0.8); },
  /** Séparation d'étage : un boulon explosif, un souffle. */
  stage() { air(0, 0.09, 0.6, 900, 200, 0.8); tone(98, 0, 0.3, 'square', 0.09, 42, 0.002); air(0.07, 0.6, 0.2, 700, 240); },
  boom() { air(0, 1.1, 0.7, 420, 50, 0.5); tone(74, 0, 1, 'sawtooth', 0.15, 28, 0.003); },
  warp() { theremin(130.81, 1046.5, 0, 0.9, 0.05); air(0, 1.1, 0.14, 300, 5200, 1.2); vibe(1567.98, 0.85, 1.2, 0.05); },
  /** Nouvel astre découvert. */
  discover() { [523.25, 659.25, 830.61, 987.77, 1318.51].forEach((f, i) => vibe(f, i * 0.085, 1.6, 0.055)); theremin(659.25, 1318.51, 0.42, 1.3, 0.035); quindar(1.7); },
  /** Étoile touchée : la note monte avec l'éclat. */
  star: (i = 0) => vibe([523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760][i % 10], 0, 1.4, 0.06),
  cash() { [1567.98, 1975.53, 2637.02].forEach((f, i) => vibe(f, i * 0.055, 0.5, 0.045)); },
  legend() { [392, 493.88, 587.33, 739.99, 987.77, 1174.66, 1479.98].forEach((f, i) => vibe(f, i * 0.07, 1.8, 0.05)); theremin(587.33, 1174.66, 0.5, 1.7, 0.045); tone(98, 0.5, 1.8, 'triangle', 0.09, undefined, 0.2); },
  toast() { quindar(0, true, 0.02); vibe(1046.5, 0.18, 0.7, 0.04); },
  build() { [0, 0.1, 0.19].forEach((t, i) => { air(t, 0.05, 0.22, 1200 + i * 300, 500, 2); tone(196 + i * 49, t, 0.09, 'square', 0.03, undefined, 0.002); }); vibe(880, 0.32, 0.9, 0.05); },
  /** Écho de sonar. Plus il est aigu, plus on est près. */
  ping(k: number) { const f = 260 * 2 ** (k * 2.6); tone(f, 0, 0.5, 'sine', 0.13, f * 0.985, 0.004); tone(f, 0.28, 0.45, 'sine', 0.035, f * 0.98, 0.004); },
  pad: (i: number, dur = 0.34) => { const f = [261.63, 329.63, 392, 523.25, 659.25, 783.99][i]; tone(f, 0, dur, 'square', 0.035, undefined, 0.01); vibe(f * 2, 0, dur + 0.3, 0.05); },
};

/** Moteur en continu, pour les jeux d'adresse. `set(0..1)` règle la poussée. */
export function engine(color = 240) {
  const c = audioCtx();
  if (!c) return { set: () => {}, stop: () => {} };
  const s = c.createBufferSource();
  s.buffer = noiseBuffer(c);
  s.loop = true;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = color;
  const g = c.createGain();
  g.gain.value = 0;
  s.connect(f).connect(g).connect(busNode('sfx'));
  s.start();
  return {
    set: (k: number) => { g.gain.setTargetAtTime(isMuted() ? 0 : k * 0.3, c.currentTime, 0.05); f.frequency.setTargetAtTime(color * (1 + k * 1.6), c.currentTime, 0.08); },
    stop: () => { g.gain.setTargetAtTime(0, c.currentTime, 0.05); s.stop(c.currentTime + 0.4); },
  };
}
