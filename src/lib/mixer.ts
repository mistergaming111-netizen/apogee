import { useEffect, useState } from 'react';

/** Table de mixage : un seul contexte audio, une tranche par famille de sons, un général. */
export type Bus = 'music' | 'air' | 'sfx';
export const BUSES: Bus[] = ['music', 'air', 'sfx'];

const VOLUME_KEY = 'ap:volumes';
const MUTE_KEY = 'ap:muted';
const DEFAULTS: Record<Bus, number> = { music: 0.45, air: 0.55, sfx: 0.7 };
/** Gain de chaque tranche quand son curseur est au maximum. */
const TOP: Record<Bus, number> = { music: 1.9, air: 1.25, sfx: 1.5 };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bout: AudioNode | null = null;
/** Sortie finale, pour mesurer le niveau. */
export const sortie = () => bout;
const nodes = {} as Record<Bus, GainNode>;
/** Part de chaque tranche envoyée dans la grande réverbération. */
const echo: Record<Bus, number> = { music: 0.35, air: 0.6, sfx: 0.16 };
let hall: Record<Bus, GainNode> | null = null;
/** L'ambiance passe par un dernier curseur, qui s'abaisse sous les pas et les moteurs. */
let couvert: GainNode | null = null;
/** La musique et son écho passent par un curseur plus lent : sous une suite de pas elle reste basse, sans pomper. */
let recouvre: [GainNode, GainNode] | null = null;
let muted = localStorage.getItem(MUTE_KEY) === '1';
let volumes = readVolumes();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readVolumes(): Record<Bus, number> {
  try {
    const raw = JSON.parse(localStorage.getItem(VOLUME_KEY) ?? '{}') as Partial<Record<Bus, number>>;
    return Object.fromEntries(BUSES.map((b) => [b, typeof raw[b] === 'number' ? Math.min(1, Math.max(0, raw[b]!)) : DEFAULTS[b]])) as Record<Bus, number>;
  } catch {
    return { ...DEFAULTS };
  }
}
/** L'oreille perçoit le volume de façon logarithmique : la courbe rend le curseur régulier. */
const level = (b: Bus) => volumes[b] ** 1.7 * TOP[b];

let coupole: AudioBuffer | null = null;
/** L'écho de la grande salle. Calculé d'avance quand la page est au repos : le premier son ne fait alors plus sauter d'image. */
function salle(sr: number) {
  if (coupole?.sampleRate === sr) return coupole; const len = Math.floor(sr * 4.6); const buf = new AudioBuffer({ length: len, sampleRate: sr, numberOfChannels: 2 });
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let y = 0; for (let i = 0; i < len; i++) { const s = i / sr; const k = 0.12 + 0.75 * Math.exp(-s * 1.5); y += ((Math.random() * 2 - 1) - y) * k; d[i] = s < 0.022 ? 0 : y * Math.exp(-s * 1.75) * Math.min(1, (s - 0.022) * 22) * (1.25 - k * 0.35) * (1 - i / len); }
    for (const [ms, g] of [[19, 0.5], [31, 0.42], [47, 0.34], [68, 0.27], [97, 0.2]]) { const i = Math.floor(((ms + ch * 4.3) / 1000) * sr); d[i] += g * (ch ? -1 : 1) * 1.6; }
  }
  return (coupole = buf);
}
if (typeof AudioBuffer !== 'undefined') { const tot = () => { if (!ctx) { salle(48000); bruit(48000); } }; if ('requestIdleCallback' in window) window.requestIdleCallback(tot, { timeout: 4000 }); else setTimeout(tot, 1500); }

/** Contexte partagé. Renvoie null sans Web Audio, et tant que personne n'a cliqué ni tapé : le navigateur refuserait le son. */
export function audioCtx(): AudioContext | null {
  if (!ctx) {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    // Un compresseur doux colle les sons entre eux, un limiteur empêche toute saturation quand une explosion couvre la musique.
    const colle = ctx.createDynamicsCompressor(); colle.threshold.value = -20; colle.knee.value = 18; colle.ratio.value = 2.4; colle.attack.value = 0.012; colle.release.value = 0.26;
    const garde = ctx.createDynamicsCompressor(); garde.threshold.value = -3; garde.knee.value = 0; garde.ratio.value = 20; garde.attack.value = 0.002; garde.release.value = 0.12;
    master.connect(colle).connect(garde).connect(ctx.destination); bout = garde;
    for (const b of BUSES) {
      nodes[b] = ctx.createGain();
      nodes[b].gain.value = level(b);
      if (b === 'air') { couvert = ctx.createGain(); nodes[b].connect(couvert).connect(master); } else if (b === 'music') { recouvre = [ctx.createGain(), ctx.createGain()]; nodes[b].connect(recouvre[0]).connect(master); } else nodes[b].connect(master);
    }
    // Réverbération calculée : quelques échos nets, puis une longue traîne qui s'assourdit, comme sous une coupole de pierre.
    const conv = ctx.createConvolver(); conv.buffer = salle(ctx.sampleRate);
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    conv.connect(wet).connect(master);
    hall = {} as Record<Bus, GainNode>;
    for (const b of BUSES) {
      const send = ctx.createGain();
      send.gain.value = echo[b] * level(b);
      if (b === 'music') send.connect(recouvre![1]).connect(conv); else send.connect(conv);
      hall[b] = send;
    }
    // Onglet caché : tout se tait, et reprend au retour.
    document.addEventListener('visibilitychange', () => void (document.hidden || muted ? ctx!.suspend() : ctx!.resume()));
  }
  if (ctx.state === 'suspended' && !document.hidden && !muted) void ctx.resume();
  return ctx;
}

/** Entrée d'une tranche, placée de gauche à droite, avec sa part de réverbération. */
export function piste(b: Bus, pan = 0, envoi = echo[b]): AudioNode {
  const c = audioCtx()!; const e = c.createStereoPanner(); e.pan.value = Math.max(-1, Math.min(1, pan)); const s = scene?.b === b ? scene : null; e.connect(s ? s.sec : nodes[b]);
  if (envoi && hall) { const g = c.createGain(); g.gain.value = envoi / echo[b]; e.connect(g).connect(s ? s.echo : hall[b]); }
  return e;
}
/** Une ambiance, ou un morceau, a sa propre sortie : tout ce qu'elle joue s'éteint avec elle, même les notes déjà lancées. */
export interface Scene { b: Bus; sec: GainNode; echo: GainNode }
let scene: Scene | null = null;
export function nouvelleScene(b: Bus = 'air'): Scene { const c = audioCtx()!; const s = { b, sec: c.createGain(), echo: c.createGain() }; s.sec.gain.value = s.echo.gain.value = 0; s.sec.connect(nodes[b]); s.echo.connect(hall![b]); return s; }
export function avecScene(s: Scene, f: () => void) { const avant = scene; scene = s; try { f(); } finally { scene = avant; } }
/** L'ambiance et la musique s'abaissent à `k` pendant `s` secondes, puis remontent. */
export function voile(k: number, s: number) { if (!ctx || !couvert) return; const [g, t] = [couvert.gain, ctx.currentTime]; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, 0.05); g.setTargetAtTime(1, t + s, 0.5); for (const m of recouvre ?? []) { m.gain.cancelScheduledValues(t); m.gain.setTargetAtTime(k, t, 0.3); m.gain.setTargetAtTime(1, t + s + 0.9, 1.5); } }
/** La musique s'efface un instant derrière un grand bruit. */
export function efface(s: number, k = 0.25) { if (!ctx) return; const g = nodes.music.gain; const t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(level('music') * k, t, 0.04); g.setTargetAtTime(level('music'), t + s, 0.9); }
export function busNode(b: Bus): GainNode {
  audioCtx();
  return nodes[b];
}

/** Pendant qu'une voix parle, la musique et l'ambiance s'effacent. */
export function soutien(on: boolean) { if (ctx) for (const b of ['music', 'air'] as Bus[]) nodes[b].gain.setTargetAtTime(level(b) * (on ? 0.3 : 1), ctx.currentTime, 0.35); }
export const getVolume = (b: Bus) => volumes[b];
export function setVolume(b: Bus, v: number) {
  volumes = { ...volumes, [b]: Math.min(1, Math.max(0, v)) };
  localStorage.setItem(VOLUME_KEY, JSON.stringify(volumes));
  // Une remontée déjà prévue par `efface` ramènerait l'ancien volume : le curseur l'annule.
  if (ctx) { nodes[b].gain.cancelScheduledValues(ctx.currentTime); nodes[b].gain.setTargetAtTime(level(b), ctx.currentTime, 0.03); }
  if (ctx && hall) hall[b].gain.setTargetAtTime(echo[b] * level(b), ctx.currentTime, 0.03);
  emit();
}

export const isMuted = () => muted;
/** Coupe ou rétablit tout : musique, ambiance et effets. */
export function setMuted(m: boolean) {
  muted = m;
  localStorage.setItem(MUTE_KEY, m ? '1' : '0');
  if (ctx && master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.03);
  // Son coupé : après le fondu, le moteur audio s'arrête pour de bon et ne coûte plus rien.
  if (ctx && !m && !document.hidden) void ctx.resume(); if (m) window.setTimeout(() => { if (muted) void ctx?.suspend(); }, 250);
  emit();
}

export function useMixer() {
  const read = () => ({ muted, volumes });
  const [s, set] = useState(read);
  useEffect(() => {
    const on = () => set(read());
    listeners.add(on);
    return () => {
      listeners.delete(on);
    };
  }, []);
  return s;
}

let noise: AudioBuffer | null = null;
/** Cinq secondes de bruit en stéréo, base des souffles, des moteurs et des vents. */
export const noiseBuffer = (c: AudioContext) => bruit(c.sampleRate);
function bruit(sr: number): AudioBuffer {
  if (noise?.sampleRate === sr) return noise;
  noise = new AudioBuffer({ length: sr * 5, sampleRate: sr, numberOfChannels: 2 });
  for (let k = 0; k < 2; k++) { const d = noise.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  return noise;
}

/** Souffle sans fin : deux lectures du même bruit à des allures différentes. Leur mélange ne se répète pas à l'oreille, alors qu'une seule boucle finit par s'entendre. */
export function souffleSansFin(c: AudioContext, vers: AudioNode, allure = 1): AudioBufferSourceNode[] {
  const g = c.createGain(); g.gain.value = Math.SQRT1_2; g.connect(vers);
  return [1, 0.8127].map((k) => { const s = c.createBufferSource(); s.buffer = noiseBuffer(c); s.loop = true; s.playbackRate.value = k * allure; s.connect(g); s.start(0, Math.random() * 4.5); return s; });
}

/** Note simple avec attaque douce et extinction naturelle. */
export function note(b: Bus, freq: number, t: number, dur: number, gain: number, type: OscillatorType = 'sine', slideTo?: number, attack = 0.012, pan = b === 'air' ? (Math.random() - 0.5) * 1.3 : 0) {
  const c = audioCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.value = 0; g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(piste(b, pan));
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** Souffle filtré : moteur, vent, friture radio. */
export function puff(b: Bus, t: number, dur: number, gain: number, from: number, to = from, q = 1, pan = b === 'air' ? (Math.random() - 0.5) * 1.1 : 0) {
  const c = audioCtx();
  if (!c) return;
  const s = c.createBufferSource();
  s.buffer = noiseBuffer(c);
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.value = 0; g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(piste(b, pan));
  s.start(t, Math.random() * 1.5);
  s.stop(t + dur + 0.05);
}
