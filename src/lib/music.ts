import { useEffect, useState } from 'react';
import { L } from './i18n';
import { audioCtx, busNode, isMuted, note, noiseBuffer, puff } from './mixer';

/** Musiques originales, jouées note à note par le navigateur. */
interface Track { id: string; name: string; note: string; step: number; play: (i: number, t: number, s: number) => void }
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const vib = (m: number, t: number, d: number, g: number) => { note('music', hz(m), t, d, g, 'sine', undefined, 0.004); note('music', hz(m) * 4, t, d * 0.15, g * 0.25, 'sine', undefined, 0.003); };
const bass = (m: number, t: number, d: number, g: number) => note('music', hz(m), t, d, g, 'triangle', undefined, 0.008);
const pad = (m: number, t: number, d: number, g: number) => { note('music', hz(m) * 0.998, t, d, g, 'sawtooth', undefined, d * 0.35); note('music', hz(m) * 1.003, t, d, g, 'triangle', undefined, d * 0.35); };
const voice = (m: number, from: number, t: number, d: number, g: number) => note('music', hz(from), t, d, g, 'triangle', hz(m), 0.08);

const LOUNGE = [[41, 60, 64, 67, 71], [41, 60, 64, 67, 71], [46, 61, 65, 68, 72], [46, 61, 65, 68, 72], [43, 59, 62, 65, 69], [48, 58, 62, 64, 67], [41, 60, 64, 67, 71], [48, 58, 61, 64, 69]];
const LOUNGE_AIR = [79, 0, 0, 76, 0, 0, 72, 0, 71, 0, 72, 0, 76, 0, 0, 0, 77, 0, 0, 73, 0, 0, 72, 0, 68, 0, 0, 0, 0, 0, 0, 0, 74, 0, 0, 77, 0, 0, 81, 0, 79, 0, 0, 77, 0, 0, 76, 0, 72, 0, 0, 0, 0, 0, 76, 0, 77, 0, 76, 0, 73, 0, 0, 0];
const CRUISE = [33, 33, 45, 33, 40, 33, 43, 45];
const CRUISE_KEY = [0, 0, -4, -2];
const CRUISE_AIR = [69, 72, 76, 74, 72, 71, 67, 69];
const CLAIR = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [55, 59, 62, 66, 71], [57, 61, 64, 69, 73]];
const CLAIR_AIR = [78, 0, 0, 76, 74, 0, 0, 0, 73, 0, 74, 0, 69, 0, 0, 0, 71, 0, 0, 74, 78, 0, 0, 0, 76, 0, 0, 0, 0, 0, 73, 0];
const DEEP = [[29, 41, 48], [27, 39, 46], [32, 44, 51], [25, 37, 44]];

export const TRACKS: Track[] = [
  {
    id: 'salon', name: L('Salon lunaire', 'Lunar lounge'), note: L('Bossa, vibraphone et thérémine', 'Bossa, vibraphone and theremin'), step: 0.19,
    play: (i, t) => {
      const c = LOUNGE[Math.floor(i / 8) % 8];
      const k = i % 16;
      if ([0, 6, 8, 14].includes(k)) bass(c[0] + (k % 8 === 6 ? 7 : 0), t, 0.5, 0.13);
      if ([0, 3, 6, 10, 12].includes(k)) c.slice(1).forEach((m, n) => note('music', hz(m), t + n * 0.007, 0.32, 0.028, 'triangle', undefined, 0.005));
      puff('music', t, 0.05, i % 4 === 2 ? 0.022 : 0.009, 6400, 5200, 0.8);
      const a = LOUNGE_AIR[i % 64];
      const turn = Math.floor(i / 64) % 3;
      if (a && turn === 0) vib(a, t, 1.1, 0.07);
      if (a && turn === 1) voice(a, a - 2, t, 0.6, 0.045);
    },
  },
  {
    id: 'croisiere', name: L('Vitesse de croisière', 'Cruising speed'), note: L('Synthé et batterie têtue', 'Synth and a stubborn drum'), step: 0.125,
    play: (i, t) => {
      const bar = Math.floor(i / 32);
      const key = CRUISE_KEY[Math.floor(bar / 2) % 4];
      const open = 260 + 700 * (0.5 + 0.5 * Math.sin(i / 90));
      note('music', hz(CRUISE[i % 8] + key), t, 0.16, 0.055, 'sawtooth', undefined, 0.004);
      note('music', hz(CRUISE[(i * 3) % 8] + key + 24), t, 0.1, 0.012 + open / 60000, 'square', undefined, 0.004);
      if (i % 4 === 0) note('music', 120, t, 0.13, 0.16, 'sine', 45, 0.003);
      if (i % 8 === 4) puff('music', t, 0.11, 0.05, 1900, 1200, 0.7);
      if (i % 2) puff('music', t, 0.03, 0.012, 8000, 7000, 1);
      if (i % 64 === 0) [57, 64, 69].forEach((m) => pad(m + key, t, 7.6, 0.013));
      if (bar % 4 > 1 && i % 8 === 0) vib(CRUISE_AIR[(i / 8) % 8] + key, t, 1.4, 0.05);
    },
  },
  {
    id: 'clair', name: L('Clair de Terre', 'Earthlight'), note: L('Lent, pour lire les étoiles', 'Slow, for reading the stars'), step: 0.36,
    play: (i, t, s) => {
      const c = CLAIR[Math.floor(i / 8) % 4];
      if (i % 8 === 0) { bass(c[0] - 12, t, s * 8, 0.09); c.slice(1, 4).forEach((m) => pad(m, t, s * 8.6, 0.011)); }
      vib(c[[1, 2, 3, 4, 3, 2, 4, 3][i % 8]], t, 1.7, 0.032);
      const a = CLAIR_AIR[i % 32];
      if (a && Math.floor(i / 32) % 2) vib(a, t, 2.6, 0.062);
    },
  },
  {
    id: 'abysse', name: L('Horizon des événements', 'Event horizon'), note: L('Grave et immobile', 'Low and motionless'), step: 0.6,
    play: (i, t, s) => {
      const c = DEEP[Math.floor(i / 16) % 4];
      if (i % 16 === 0) c.forEach((m, n) => pad(m, t, s * 17, n ? 0.022 : 0.05));
      if (i % 16 === 6) voice(c[2] + 24, c[2] + 19, t, s * 5, 0.026);
      if ((i * 7) % 11 === 0) vib(c[1] + 36 + [0, 3, 7, 10][i % 4], t, 3.4, 0.022);
      if (i % 8 === 0) note('music', 52, t, 0.5, 0.12, 'sine', 34, 0.01);
    },
  },
];

const [ON, TRACK, AIR] = ['ap:music', 'ap:track', 'ap:air'];
let timer = 0;
let current = TRACKS.find((t) => t.id === localStorage.getItem(TRACK)) ?? TRACKS[0];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export const musicWanted = () => localStorage.getItem(ON) === '1';
export function startMusic() {
  localStorage.setItem(ON, '1');
  const c = audioCtx();
  if (!c || timer) return emit();
  let i = 0;
  let at = c.currentTime + 0.1;
  timer = window.setInterval(() => {
    if (c.state !== 'running' || isMuted()) return void (at = c.currentTime + 0.1);
    if (at < c.currentTime) at = c.currentTime + 0.05;
    while (at < c.currentTime + 0.6) {
      current.play(i++, at, current.step);
      at += current.step;
    }
  }, 150);
  emit();
}
export function stopMusic() {
  localStorage.setItem(ON, '0');
  window.clearInterval(timer);
  timer = 0;
  emit();
}
export function setTrack(id: string) {
  current = TRACKS.find((t) => t.id === id) ?? TRACKS[0];
  localStorage.setItem(TRACK, current.id);
  emit();
}
export function useMusic() {
  const get = () => ({ on: timer !== 0, track: current.id });
  const [s, set] = useState(get);
  useEffect(() => {
    const f = () => set(get());
    subs.add(f);
    return () => void subs.delete(f);
  }, []);
  return s;
}

/* ---------- Ambiances : chaque lieu a la sienne ---------- */
export type Place = 'controle' | 'vide' | 'mars' | 'nuit' | 'abime' | 'capsule';
let wanted: Place = 'controle';
let live: { place: Place; stop: () => void } | null = null;
export const airWanted = () => localStorage.getItem(AIR) !== '0';

function build(place: Place): () => void {
  const c = audioCtx()!;
  const out = c.createGain();
  out.gain.value = 0;
  out.gain.setTargetAtTime(1, c.currentTime, 1.2);
  out.connect(busNode('air'));
  const nodes: AudioScheduledSourceNode[] = [];
  const timers: number[] = [];
  /** Bruit continu passé dans un filtre qui respire. */
  const wind = (f: number, q: number, g: number, lfo: number, depth: number, type: BiquadFilterType = 'bandpass') => {
    const s = c.createBufferSource();
    s.buffer = noiseBuffer(c);
    s.loop = true;
    const b = c.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    const a = c.createGain();
    a.gain.value = g;
    const o = c.createOscillator();
    o.frequency.value = lfo;
    const d = c.createGain();
    d.gain.value = depth;
    o.connect(d).connect(b.frequency);
    s.connect(b).connect(a).connect(out);
    s.start();
    o.start();
    nodes.push(s, o);
  };
  const hum = (f: number, g: number, type: OscillatorType = 'sine', wob = 0.07) => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const a = c.createGain();
    a.gain.value = g;
    const l = c.createOscillator();
    l.frequency.value = wob;
    const d = c.createGain();
    d.gain.value = g * 0.45;
    l.connect(d).connect(a.gain);
    o.connect(a).connect(out);
    o.start();
    l.start();
    nodes.push(o, l);
  };
  const often = (ms: number, chance: number, f: (t: number) => void) => timers.push(window.setInterval(() => c.state === 'running' && !isMuted() && Math.random() < chance && f(c.currentTime + 0.02), ms));
  const r = Math.random;
  if (place === 'controle') {
    // Salle de contrôle : ventilation, télex et voix radio incompréhensibles.
    wind(210, 0.5, 0.09, 0.05, 40, 'lowpass');
    hum(100, 0.01, 'triangle');
    often(5200, 0.55, (t) => {
      note('air', 2525, t, 0.2, 0.011);
      const n = 4 + Math.floor(r() * 7);
      for (let k = 0; k < n; k++) puff('air', t + 0.3 + k * (0.13 + r() * 0.05), 0.1, 0.05, 600 + r() * 900, 500 + r() * 900, 5);
      note('air', 2475, t + 0.5 + n * 0.16, 0.2, 0.011);
    });
    often(3100, 0.4, (t) => { for (let k = 0; k < 6; k++) if (r() < 0.8) puff('air', t + k * 0.07, 0.02, 0.05, 3000, 2400, 2); });
  } else if (place === 'vide') {
    // Grand vide : un accord sans fin et des appels lointains.
    hum(55, 0.07); hum(82.5, 0.035, 'sine', 0.05); hum(110.6, 0.018, 'triangle', 0.03);
    wind(420, 1.5, 0.03, 0.03, 260);
    often(7000, 0.6, (t) => { const f = [220, 246.94, 329.63, 369.99][Math.floor(r() * 4)]; note('air', f, t, 5, 0.03, 'sine', f * (r() < 0.5 ? 1.5 : 0.75), 1.6); });
    often(4300, 0.35, (t) => note('air', 1318 + r() * 900, t, 1.8, 0.008, 'sine', undefined, 0.02));
  } else if (place === 'mars') {
    // Vent martien : léger, sifflant, avec des grains de sable.
    wind(330, 1.1, 0.2, 0.07, 190); wind(1250, 4, 0.035, 0.11, 500);
    hum(48, 0.03);
    often(900, 0.4, (t) => puff('air', t, 0.05, 0.015, 5000, 3800, 3));
    often(9000, 0.4, (t) => { [0, 0.22].forEach((d) => note('air', 659.25, t + d, 0.12, 0.012, 'square', undefined, 0.01)); });
  } else if (place === 'nuit') {
    // Nuit d'été : grillons, et parfois une étoile filante.
    wind(300, 0.6, 0.035, 0.05, 90, 'lowpass');
    often(720, 0.75, (t) => { const f = 4300 + r() * 250; for (let k = 0; k < 4; k++) note('air', f, t + k * 0.045, 0.035, 0.006, 'triangle', undefined, 0.008); });
    often(11000, 0.5, (t) => note('air', 3400, t, 1.3, 0.014, 'sine', 900, 0.15));
    often(9000, 0.3, (t) => { note('air', 420, t, 0.25, 0.025, 'sine', 380, 0.06); note('air', 415, t + 0.4, 0.55, 0.025, 'sine', 350, 0.06); });
  } else if (place === 'abime') {
    // Autour d'un trou noir : l'infra-grave, et l'espace qui gazouille.
    hum(36.7, 0.13); hum(37.4, 0.1); hum(73, 0.03, 'sawtooth', 0.04);
    wind(140, 2, 0.13, 0.04, 70);
    often(8000, 0.55, (t) => note('air', 42, t, 1.5, 0.08, 'sine', 320, 1.1));
  } else {
    // Capsule : l'air qui circule, le cœur, quelques instruments.
    wind(520, 0.7, 0.07, 0.09, 80);
    hum(60, 0.02, 'triangle');
    timers.push(window.setInterval(() => { if (c.state !== 'running') return; const t = c.currentTime + 0.02; note('air', 52, t, 0.13, 0.05, 'sine', 38, 0.01); note('air', 48, t + 0.2, 0.12, 0.035, 'sine', 36, 0.01); }, 1050));
    often(3600, 0.5, (t) => note('air', 1760, t, 0.07, 0.011, 'sine', undefined, 0.005));
  }
  return () => {
    timers.forEach((x) => window.clearInterval(x));
    out.gain.setTargetAtTime(0, c.currentTime, 0.5);
    nodes.forEach((n) => n.stop(c.currentTime + 2.5));
  };
}
export function setPlace(p: Place) {
  wanted = p;
  if (live && live.place !== p) (live.stop(), (live = { place: p, stop: build(p) }));
}
export function startAir() {
  localStorage.setItem(AIR, '1');
  if (!audioCtx() || live) return;
  live = { place: wanted, stop: build(wanted) };
}
export function stopAir() {
  localStorage.setItem(AIR, '0');
  live?.stop();
  live = null;
}
