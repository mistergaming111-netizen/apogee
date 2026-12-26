import { useEffect, useState } from 'react';
import { boucle, type Boucle, type Lecture } from './extraits';
import { L } from './i18n';
import { audioCtx, avecScene, isMuted, note, noiseBuffer, nouvelleScene, puff, souffleSansFin, type Scene } from './mixer';
import { balai, basse, choeur, cordes, cuivre, cymbale, frotte, harpe, hz, joue, nappe, orgue, peau, piano, vibra, voile } from './orchestre';

/** Musiques originales, jouées note à note par le navigateur. `i` compte les pas, `t` est l'instant, `s` la durée d'un pas. */
interface Track { id: string; name: string; note: string; step: number; play: (i: number, t: number, s: number) => void }
const h = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };

const LOUNGE = [[41, 60, 64, 67, 71], [41, 60, 64, 67, 71], [46, 61, 65, 68, 72], [46, 61, 65, 68, 72], [43, 59, 62, 65, 69], [48, 58, 62, 64, 67], [41, 60, 64, 67, 71], [48, 58, 61, 64, 69]];
const LOUNGE_AIR = [79, 0, 0, 76, 0, 0, 72, 0, 71, 0, 72, 0, 76, 0, 0, 0, 77, 0, 0, 73, 0, 0, 72, 0, 68, 0, 0, 0, 0, 0, 0, 0, 74, 0, 0, 77, 0, 0, 81, 0, 79, 0, 0, 77, 0, 0, 76, 0, 72, 0, 0, 0, 0, 0, 76, 0, 77, 0, 76, 0, 73, 0, 0, 0];
const CRUISE = [33, 33, 45, 33, 40, 33, 43, 45];
const CRUISE_KEY = [0, 0, -4, -2];
const CRUISE_AIR = [69, 72, 76, 74, 72, 71, 67, 69];
const CLAIR = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [55, 59, 62, 66, 71], [57, 61, 64, 69, 73]];
const CLAIR_AIR = [78, 0, 0, 76, 74, 0, 0, 0, 73, 0, 74, 0, 69, 0, 0, 0, 71, 0, 0, 74, 78, 0, 0, 0, 76, 0, 0, 0, 0, 0, 73, 0];
const DEEP = [[29, 41, 48], [27, 39, 46], [32, 44, 51], [25, 37, 44]];
const PAS = [[45, 60, 64, 71], [41, 60, 64, 69], [48, 60, 64, 67], [43, 59, 62, 69], [45, 60, 64, 72], [38, 60, 65, 69], [41, 57, 64, 67], [40, 59, 64, 68]];
const PAS_AIR = [76, 0, 0, 74, 72, 0, 71, 0, 0, 72, 0, 0, 69, 0, 0, 0, 0, 0, 67, 0, 69, 72, 0, 0, 74, 0, 0, 71, 0, 0, 0, 0, 0, 67, 0, 0, 76, 0, 77, 76, 0, 72, 77, 0, 0, 74, 0, 69, 72, 0, 0, 71, 0, 67, 68, 0, 0, 0, 0, 0];
const GAMME = [50, 57, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83];
const GEANTES = [[38, 50, 57, 62, 65], [34, 46, 58, 62, 65], [43, 55, 58, 62, 67], [45, 52, 57, 61, 64]];
const VALSE = [[43, 59, 62, 67], [47, 59, 62, 66], [40, 59, 64, 67], [48, 60, 64, 67], [45, 60, 64, 69], [50, 60, 66, 69], [43, 59, 62, 67], [38, 57, 60, 66]];
const VALSE_AIR = [74, 0, 78, 79, 0, 0, 78, 0, 74, 71, 0, 0, 76, 0, 79, 83, 0, 81, 79, 0, 0, 0, 0, 0, 81, 0, 79, 76, 0, 0, 78, 0, 81, 74, 0, 0, 71, 0, 74, 67, 0, 0, 69, 0, 0, 0, 0, 0];
const GLACE = [[41, 60, 64, 67, 71], [43, 62, 67, 71, 74], [40, 59, 64, 67, 71], [45, 60, 64, 69, 71]];
const MARIMBA = [62, 69, 74, 69, 76, 74, 69, 77, 74, 69, 81, 76]; const MARIMBA_TON = [0, 0, -4, -4, 3, 3, -2, -2];
const SIGNAL = [57, 64, 69, 71, 64, 76, 69, 72]; const SIGNAL_TON = [0, -4, -7, -2];
/** « SPUTNIK » en morse, un pas par point. */
const MORSE = '10101000101110111010001010111000111000111010001010001110101110000000';
const COMPTE = [[33, 0], [33, 0], [36, 3], [31, -2]];

const morceaux: Track[] = [
  {
    id: 'pas', name: L('Premier pas', 'First step'), note: L('Piano seul, puis les cordes', 'Solo piano, then strings'), step: 0.36,
    play: (i, t, s) => {
      const c = PAS[Math.floor(i / 6) % 8]; const k = i % 6; const tour = Math.floor(i / 48) % 4; const doux = 0.85 + h(i) * 0.3; const la = t + h(i + 9) * 0.014;
      if (k === 0) piano(c[0], la, 3.4, 0.06 * doux); if (k === 0 && tour) piano(c[0] - 12, la, 3.4, 0.035); if ([2, 3, 4].includes(k)) piano(c[k - 1], la, 1.8, 0.03 * doux); if (k === 5 && i % 12 === 5) piano(c[2] + 12, la, 1.4, 0.018);
      const a = PAS_AIR[i % 60]; if (a && tour !== 3) { piano(a, la, 2.6, 0.058 * doux, 0.15); if (tour === 2) cordes(a, t, s * 3, 0.011, 0.3); } if (k === 0 && tour > 1) c.slice(1).forEach((m, n) => cordes(m, t, s * 6.2, 0.012, (n - 1) * 0.5));
    },
  },
  {
    id: 'nebuleuse', name: L('Nébuleuse', 'Nebula'), note: L('Jamais deux fois la même : harpe et voix au hasard', 'Never the same twice: harp and voices at random'), step: 0.42,
    play: (i, t, s) => {
      const ton = [0, -2, 5, 3][Math.floor(i / 48) % 4]; if (i % 24 === 0) { nappe(38 + ton, t, s * 26, 0.017); nappe(57 + ton, t, s * 26, 0.009); basse(26 + ton, t, s * 16, 0.045); }
      if (Math.random() < 0.42) harpe(GAMME[Math.floor(Math.random() * 12)] + ton, t + Math.random() * 0.1, 2.6, 0.02 + Math.random() * 0.022, Math.random() * 1.6 - 0.8); if (i % 16 === 8 && Math.random() < 0.8) choeur(GAMME[4 + Math.floor(Math.random() * 5)] + ton, t, s * 13, 0.017, Math.random() - 0.5); if (Math.random() < 0.05) vibra(GAMME[8 + Math.floor(Math.random() * 4)] + ton + 12, t, 3, 0.017);
    },
  },
  {
    id: 'compte', name: L('Compte à rebours', 'Countdown'), note: L('Cordes nerveuses et tambours', 'Tense strings and drums'), step: 0.15,
    play: (i, t, s) => {
      const [r, d] = COMPTE[Math.floor(i / 32) % 4]; const tour = Math.floor(i / 128) % 4; const k = i % 16; const f = [0.5, 0.8, 1, 0.65][tour];
      joue({ f: hz(r + 12 + [0, 0, 12, 0, 7, 0, 12, 3][i % 8]), t, d: s * 0.6, g: (k % 4 ? 0.026 : 0.045) * f + 0.008, onde: 'corde', pan: i % 2 ? 0.3 : -0.3, a: 0.008, r: 0.07, filtre: [600, 1500 + 900 * f, 500], voix: [-6, 6], large: 0.25, echo: 0.3 }); frotte(t, 0.018, k % 4 ? 0.008 : 0.02, 'bandpass', 3600, 4, i % 4 < 2 ? -0.5 : 0.5);
      if (k === 0) basse(r, t, s * 14, 0.08 * f + 0.03); if (tour && (k === 0 || k === 6 || (tour === 2 && k === 10))) peau(t, 52, 0.2 * f, 0.4, 2, 0, 'music', 0.35); if (tour === 2 && k > 11) peau(t, 92 - k * 2, 0.07, 0.2, 1.5, (k - 13) * 0.4, 'music', 0.4); if (tour > 1 && k === 0) { cuivre(r + 24, t, s * 9, 0.024); cuivre(r + 31 + (d === 3 ? -1 : 0), t, s * 9, 0.018, -0.3); } if (i % 32 === 0 && tour) nappe(r + 24, t, s * 30, 0.012);
    },
  },
  {
    id: 'salon', name: L('Salon lunaire', 'Lunar lounge'), note: L('Bossa, vibraphone et piano', 'Bossa, vibraphone and piano'), step: 0.19,
    play: (i, t, s) => {
      const c = LOUNGE[Math.floor(i / 8) % 8]; const k = i % 16; const sw = t + (i % 2 ? 0.012 : 0); if ([0, 6, 8, 14].includes(k)) basse(c[0] + (k % 8 === 6 ? 7 : 0) - 12, sw, 0.42, 0.11);
      if ([0, 3, 6, 10, 12].includes(k)) c.slice(1).forEach((m, n) => piano(m, sw + n * 0.008, 0.42, 0.019, -0.25 + n * 0.1)); if (i % 4 === 2) balai(sw, 0.03); cymbale(sw, i % 4 ? 0.006 : 0.011, 0.04); if (k === 0 || k === 7) peau(sw, 54, 0.07, 0.16); if ([3, 6, 10].includes(k)) frotte(sw, 0.02, 0.026, 'bandpass', 1700, 7, 0.4);
      const a = LOUNGE_AIR[i % 64]; const tour = Math.floor(i / 64) % 4; if (a && tour < 2) vibra(a, sw, 1.5, tour ? 0.045 : 0.055); if (a && tour === 2) { piano(a, sw, 1.1, 0.045, 0.2); if (i % 8 === 0) cordes(a - 12, t, s * 8, 0.012); } if (tour === 3 && i % 3 === 0) vibra(c[1 + (i % 4)] + 12, sw, 1.2, 0.026);
    },
  },
  {
    id: 'croisiere', name: L('Vitesse de croisière', 'Cruising speed'), note: L('Synthé et batterie têtue', 'Synth and a stubborn drum'), step: 0.125,
    play: (i, t, s) => {
      const bar = Math.floor(i / 32); const key = CRUISE_KEY[Math.floor(bar / 2) % 4]; const tour = Math.floor(bar / 4) % 4; const ouvre = 420 + 1700 * (0.5 + 0.5 * Math.sin(i / 90)); const creux = tour === 3;
      joue({ f: hz(CRUISE[i % 8] + key), t, d: s, g: 0.075, onde: 'sawtooth', a: 0.004, r: 0.05, filtre: [ouvre, ouvre * 1.2, 200], voix: [-7, 7], echo: 0.06 }); if (!creux || i % 2 === 0) joue({ f: hz(CRUISE[(i * 3) % 8] + key + 24), t, d: 0.09, g: 0.02, onde: 'square', pan: i % 4 < 2 ? -0.55 : 0.55, a: 0.003, r: 0.09, filtre: [ouvre * 1.6, ouvre * 1.6, 500], echo: 0.5 });
      if (i % 4 === 0 && !creux) peau(t, 47, 0.24, 0.22, 3.2); if (i % 8 === 4) balai(t, 0.055, 0); if (i % 2) cymbale(t, 0.012, i % 8 === 7 ? 0.14 : 0.035, 0.3); if (i % 64 === 0) [57, 64, 69].forEach((m) => nappe(m + key, t, 7.8, 0.009)); if (tour > 1 && i % 8 === 0) vibra(CRUISE_AIR[(i / 8) % 8] + key + (creux ? 12 : 0), t, 1.8, 0.04); if (tour === 2 && i % 32 === 0) choeur(69 + key, t, 3.9, 0.014);
    },
  },
  {
    id: 'clair', name: L('Clair de Terre', 'Earthlight'), note: L('Lent, pour lire les étoiles', 'Slow, for reading the stars'), step: 0.36,
    play: (i, t, s) => {
      const c = CLAIR[Math.floor(i / 8) % 4]; if (i % 8 === 0) { basse(c[0] - 12, t, s * 7, 0.07); c.slice(1, 4).forEach((m, n) => cordes(m, t, s * 8.4, 0.011, (n - 1) * 0.5)); } harpe(c[[1, 2, 3, 4, 3, 2, 4, 3][i % 8]], t, 2, 0.03); const a = CLAIR_AIR[i % 32]; const tour = Math.floor(i / 32) % 4; if (a && tour % 2) (tour === 1 ? vibra : piano)(a, t, 2.8, 0.05); if (tour === 3 && i % 16 === 0) choeur(c[3], t, s * 15, 0.014);
    },
  },
  {
    id: 'abysse', name: L('Horizon des événements', 'Event horizon'), note: L('Grave et immobile', 'Low and motionless'), step: 0.6,
    play: (i, t, s) => {
      const c = DEEP[Math.floor(i / 16) % 4]; if (i % 16 === 0) { c.forEach((m, n) => nappe(m, t, s * 17, n ? 0.013 : 0.03)); choeur(c[1] + 12, t + s * 4, s * 11, 0.02); } if (i % 16 === 6) cordes(c[2] + 24, t, s * 7, 0.013, 0.4); if ((i * 7) % 11 === 0) vibra(c[1] + 36 + [0, 3, 7, 10][i % 4], t, 3.6, 0.018); if (i % 8 === 0) peau(t, 36, 0.16, 1.5, 1.5, 0, 'music', 0.7); if (i % 32 === 20) frotte(t, 5, 0.03, 'bandpass', 180, 1.4, 0, 'music', 1500, 0.9, 2.5);
    },
  },
  {
    id: 'geantes', name: L('Les géantes', 'The giants'), note: L('Mesure à cinq temps, cuivres et timbales', 'Five-beat bars, brass and timpani'), step: 0.2,
    play: (i, t, s) => {
      const c = GEANTES[Math.floor(i / 20) % 4]; const k = i % 10; const tour = Math.floor(i / 80) % 4; const f = [0.5, 0.75, 1, 0.6][tour];
      joue({ f: hz(c[[1, 2, 3, 2, 4, 3, 2, 3, 2, 3][k]]), t, d: s * 0.85, g: 0.03 * f + (k === 0 || k === 6 ? 0.018 : 0), onde: 'corde', pan: k % 2 ? 0.4 : -0.4, a: 0.02, r: 0.12, filtre: [500, 1300 + 900 * f, 500], voix: [-7, 0, 7], large: 0.4, echo: 0.6 });
      if (k === 0) basse(c[0] - 12, t, s * 9, 0.09 * f + 0.02); if (tour && (k === 0 || k === 6)) peau(t, k ? 65 : 49, 0.2 * f, 0.9, 1.5, k ? 0.3 : -0.3, 'music', 0.6);
      if (tour === 2 && i % 20 === 0) { cuivre(c[2], t, s * 13, 0.03, -0.4); cuivre(c[3], t + s * 0.1, s * 13, 0.026, 0.4); cuivre(c[4] + 12, t + s * 10, s * 7, 0.018, 0); } if (tour === 1 && i % 20 === 10) cuivre(c[3], t, s * 8, 0.022, 0.3); if (tour === 3 && i % 20 === 0) choeur(c[4], t, s * 17, 0.018); if (tour === 2 && k === 9) cymbale(t, 0.012, 0.5);
    },
  },
  {
    id: 'valse', name: L('Sortie dans l’espace', 'Spacewalk'), note: L('Une valse en apesanteur', 'A weightless waltz'), step: 0.29,
    play: (i, t, s) => {
      const b = Math.floor(i / 6) % 8; const c = VALSE[b]; const k = i % 6; const tour = Math.floor(i / 48) % 4; const q = t + (k ? 0.012 : 0);
      if (k === 0) basse(c[0], t, s * 5, 0.075); if (k === 2 || k === 4) c.slice(1).forEach((m, n) => (tour === 3 ? harpe(m, q + n * 0.02, 1.1, 0.02) : piano(m, q + n * 0.006, 0.7, 0.02, n * 0.2 - 0.2)));
      const a = VALSE_AIR[i % 48]; if (a) { if (tour === 0) piano(a, q, 2, 0.05, 0.15); if (tour === 1) { cordes(a, t, s * 2.6, 0.022, -0.2); vibra(a, q, 1.6, 0.022); } if (tour === 2) { cordes(a, t, s * 2.6, 0.02, -0.3); cordes(a - 5, t, s * 2.6, 0.012, 0.4); harpe(a + 12, q, 1.4, 0.02); } if (tour === 3) vibra(a, q, 2.4, 0.045); }
      if (tour === 2 && k === 0) nappe(c[1], t, s * 6, 0.008); if (tour > 0 && i % 48 === 0) choeur(67, t, s * 11, 0.012);
    },
  },
  {
    id: 'glace', name: L('Océan sous la glace', 'Ocean under the ice'), note: L('Cloches de verre et voix lointaines', 'Glass bells and distant voices'), step: 0.44,
    play: (i, t, s) => {
      const c = GLACE[Math.floor(i / 16) % 4]; const k = i % 16; if (!k) { nappe(c[0], t, s * 18, 0.018); nappe(c[2], t, s * 18, 0.008); basse(c[0] - 12, t, s * 12, 0.035); }
      const p = h(i * 3 + 5); if (p > 0.45) { const m = c[1 + Math.floor(h(i) * 4)] + (p > 0.8 ? 24 : 12); joue({ f: hz(m), t: t + p * 0.05, d: 3.2, g: 0.024, onde: 'sine', pan: h(i + 3) * 1.6 - 0.8, a: 0.002, r: 0.8, voix: [-4, 4], large: 0.3, echo: 0.95 }); joue({ f: hz(m) * 2.76, t: t + p * 0.05, d: 0.9, g: 0.008, onde: 'sine', pan: h(i + 3) * 1.6 - 0.8, a: 0.002, r: 0.3, echo: 0.95 }); }
      if (k === 8 && Math.floor(i / 16) % 2) choeur(c[4], t, s * 9, 0.018, h(i) - 0.5); if (k === 12) cordes(c[3] + 12, t, s * 6, 0.008, 0.5);
    },
  },
  {
    id: 'methane', name: L('Pluie de méthane', 'Methane rain'), note: L('Deux marimbas qui se décalent peu à peu', 'Two marimbas drifting out of step'), step: 0.16,
    play: (i, t, s) => {
      const ton = MARIMBA_TON[Math.floor(i / 48) % 8]; const lame = (m: number, pan: number, g: number) => { joue({ f: hz(m), t, d: 0.34, g, onde: 'sine', pan, a: 0.002, r: 0.16, echo: 0.35 }); joue({ f: hz(m) * 3.93, t, d: 0.05, g: g * 0.3, onde: 'sine', pan, a: 0.001, r: 0.03, echo: 0.3 }); frotte(t, 0.012, g * 0.3, 'bandpass', 1500, 1.5, pan); };
      lame(MARIMBA[i % 12] - 12 + ton, -0.55, 0.055 + (i % 3 ? 0 : 0.016)); const de = Math.floor(i / 96); if (i >= 48 && i % 2 === 0) lame(MARIMBA[(i / 2 + de) % 12] + ton, 0.55, 0.034);
      if (i % 48 === 0) { basse(38 + ton, t, s * 40, 0.05); [50, 57, 65].forEach((m, n) => nappe(m + ton, t, s * 50, 0.007 - n * 0.001)); } if (i % 48 === 24 && de % 2) vibra(MARIMBA[(i / 24) % 12] + ton + 12, t, 2.6, 0.03); if (de % 3 === 2 && i % 24 === 0) cordes(69 + ton, t, s * 22, 0.012);
    },
  },
  {
    id: 'signal', name: L('Signal', 'Signal'), note: L('Synthé calme, avec « Spoutnik » en morse', 'Calm synth, with “Sputnik” in Morse code'), step: 0.115,
    play: (i, t, s) => {
      const bar = Math.floor(i / 64); const ton = SIGNAL_TON[bar % 4]; const tour = Math.floor(bar / 4) % 4; const ouvre = 700 + 1500 * (0.5 - 0.5 * Math.cos(i / 128)); const k = i % 8;
      if (!(k === 3 && i % 16 > 8)) joue({ f: hz(SIGNAL[k] + ton), t, d: s * 1.4, g: 0.026 + (k ? 0 : 0.01), onde: 'triangle', pan: Math.sin(i * 0.4) * 0.6, a: 0.004, r: 0.14, filtre: [ouvre, ouvre * 1.5, 380], voix: [-5, 5], large: 0.3, echo: 0.65 });
      if (i % 64 === 0) { basse(33 + ton, t, s * 56, 0.05); [57, 60, 64, 71].forEach((m) => nappe(m + ton, t, s * 68, 0.0065)); } if (tour && i % 8 === 0) peau(t, 45, 0.15, 0.24, 2.4, 0, 'music', 0.08); if (tour > 1 && i % 8 === 4) cymbale(t, 0.009, 0.05, -0.3); if (tour > 1 && i % 2) cymbale(t, 0.004, 0.025, 0.5);
      if (tour === 1 || tour === 3) { const n = i % 256; if (n < MORSE.length * 2 && n % 2 === 0 && MORSE[n / 2] === '1') joue({ f: 880, t, d: s * 1.95, g: 0.008, onde: 'sine', pan: 0.5, a: 0.004, r: 0.01, tenu: true, echo: 0.6 }); }
    },
  },
  {
    id: 'fournaise', name: L('Fournaise', 'Furnace'), note: L('Tambours et orgue grave, pour les mondes brûlants', 'Drums and low organ, for scorching worlds'), step: 0.24,
    play: (i, t, s) => {
      const r = [33, 34, 33, 31][Math.floor(i / 28) % 4]; const k = i % 14; const tour = Math.floor(i / 112) % 3; if (i % 28 === 0) { orgue(r + 12, t, s * 26, 0.03, -0.2); orgue(r + 19, t, s * 26, 0.018, 0.2); nappe(r, t, s * 28, 0.02); }
      if ([0, 3, 7, 10].includes(k)) peau(t, k ? 74 : 44, k ? 0.13 : 0.24, 0.5, 1.8, k > 5 ? 0.45 : -0.45, 'music', 0.5); if (tour && [5, 12, 13].includes(k)) peau(t, 118, 0.06, 0.16, 1.5, 0.6, 'music', 0.4); if (k === 9) frotte(t, 1.4, 0.02, 'bandpass', 2600, 2, 0.4, 'music', 900, 0.8, 0.4);
      if (tour && i % 28 === 14) cordes([70, 69, 65, 67][Math.floor(i / 28) % 4], t, s * 12, 0.02, 0.3); if (tour === 2 && k === 0) cuivre(r + 24, t, s * 9, 0.024, -0.3);
    },
  },
];
/* ---------- La musique de fond : une nappe qui dérive, sans rythme ni mélodie ---------- */
/** Accords : la basse, puis quatre notes tenues. Beaucoup de notes communes, pour passer de l'un à l'autre sans heurt. */
const CLAIRS = [[38, 57, 62, 64, 69], [43, 55, 59, 62, 69], [35, 54, 57, 62, 69], [40, 55, 59, 62, 66], [45, 52, 57, 59, 64]];
const SOMBRES = [[38, 57, 60, 62, 65], [34, 53, 57, 60, 62], [41, 53, 57, 60, 67], [43, 53, 58, 62, 69], [36, 52, 55, 62, 67]];
const VIDES = [[38, 50, 57, 62, 64], [45, 52, 57, 59, 64], [43, 50, 57, 62, 69], [40, 52, 57, 59, 66]];
const NEUTRE = [38, 50, 57, 62, 69];
/** Couleur de la nappe selon le lieu : ses accords, la clarté du filtre en Hz, et la part de musique qui reste quand l'ambiance du lieu est à pleine force. */
const COULEUR: Record<Place, [number[][], number, number]> = {
  controle: [CLAIRS, 720, 0.9], nuit: [CLAIRS, 640, 0.85], station: [CLAIRS, 720, 0.75], orbiteterre: [CLAIRS, 820, 0.75], amas: [CLAIRS, 860, 0.6], nebuleuse: [CLAIRS, 760, 0.6],
  vide: [VIDES, 640, 0.9], cosmos: [VIDES, 560, 0.8], planete: [VIDES, 660, 0.7], glace: [VIDES, 820, 0.6], saturne: [VIDES, 700, 0.65], scaphandre: [VIDES, 620, 0.6],
  pasdetir: [SOMBRES, 600, 0.5], silence: [SOMBRES, 340, 0.35], mars: [SOMBRES, 600, 0.65], tempete: [SOMBRES, 340, 0.35], abime: [SOMBRES, 380, 0.5], capsule: [SOMBRES, 560, 0.7], etoile: [SOMBRES, 520, 0.6], venus: [SOMBRES, 440, 0.55], titan: [SOMBRES, 560, 0.6], volcan: [SOMBRES, 440, 0.55], jupiter: [SOMBRES, 540, 0.65], pulsar: [VIDES, 480, 0.5],
  geante: [SOMBRES, 460, 0.6], bleue: [VIDES, 780, 0.6], nainerouge: [SOMBRES, 500, 0.65], naine: [VIDES, 860, 0.6], variable: [CLAIRS, 620, 0.55], binaire: [CLAIRS, 600, 0.6], quasar: [SOMBRES, 420, 0.45], remanent: [SOMBRES, 560, 0.55],
  planetaire: [CLAIRS, 860, 0.55], globulaire: [CLAIRS, 900, 0.55], galaxie: [VIDES, 620, 0.7], comete: [VIDES, 800, 0.65], asteroide: [VIDES, 560, 0.75], sonde: [VIDES, 700, 0.7],
};
const nappes = { suite: 0, rare: 0, accords: CLAIRS, dernier: -1, genre: 0 };
/** Un accord met une dizaine de secondes à naître et se fond dans le suivant. Toutes les 30 à 60 s, une lueur, un souffle ou deux notes lointaines. */
function derive(i: number, t: number) {
  const n = nappes; const r = Math.random; const [accords, clair] = COULEUR[wanted]; if (i === 0) { n.suite = 0; n.rare = t + 25 + r() * 15; }
  if (t >= n.suite) {
    // Nouveau lieu, nouvelle couleur : un accord neutre fait le lien.
    let c = NEUTRE; if (n.accords === accords) { let k = Math.floor(r() * accords.length); if (k === n.dernier) k = (k + 1) % accords.length; n.dernier = k; c = accords[k]; } else { n.accords = accords; n.dernier = -1; }
    const pas = 15 + r() * 7; const d = i === 0 ? pas * 1.6 : pas * 1.9; n.suite = t + pas;
    voile(c[0], t, d, 0.05, clair * 0.8); voile(c[0] + 12, t + 0.6, d, 0.032, clair * 1.1);
    c.slice(1).forEach((m, k) => voile(m, t + k * (0.5 + r() * 1.3), d * (0.9 + r() * 0.15), (0.05 - k * 0.005) * (0.8 + r() * 0.35), clair * (1.3 + r() * 0.5), (k - 1.5) * 0.34));
  }
  if (t >= n.rare) {
    n.rare = t + 30 + r() * 30; n.genre = (n.genre + 1 + Math.floor(r() * 2)) % 3; const c = n.dernier < 0 ? NEUTRE : n.accords[n.dernier]; const p = r() * 1.2 - 0.6; const haut = c[2 + Math.floor(r() * 3)] + 12;
    if (n.genre === 0) voile(haut, t, 13, 0.015, clair * 2.4, p); else if (n.genre === 1) frotte(t, 14, 0.012, 'bandpass', 320, 0.7, p, 'music', 640, 0.9, 6); else { voile(haut, t, 9, 0.011, clair * 1.8, p); voile(c[1] + 12, t + 4.5, 11, 0.01, clair * 1.6, -p); }
  }
}
export const TRACKS: Track[] = [{ id: 'lieu', name: L('Dérive', 'Drift'), note: L('Une nappe lente et douce, dont la couleur change avec l’endroit', 'A slow, soft pad whose colour changes with where you are'), step: 1, play: derive }, ...morceaux];

let wanted: Place = 'controle';
const [ON, TRACK, AIR] = ['ap:music', 'ap:track', 'ap:air'];
let timer = 0;
let current = TRACKS.find((t) => t.id === localStorage.getItem(TRACK)) ?? TRACKS[0];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export const musicWanted = () => localStorage.getItem(ON) === '1';
/** Sortie du morceau en cours. */
let fond: Scene | null = null;
function ferme() { if (!fond) return; const [s, t] = [fond, audioCtx()!.currentTime]; fond = null; for (const g of [s.sec.gain, s.echo.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.5); } window.setTimeout(() => { s.sec.disconnect(); s.echo.disconnect(); }, 4000); }
function ouvre() { ferme(); fond = nouvelleScene('music'); recule(0.15); }
/** Près d'un astre, ou à pied, la musique laisse la place aux sons du lieu. */
function recule(k = 1.4) { if (!fond) return; const t = audioCtx()!.currentTime; const v = live ? 1 - (1 - COULEUR[wanted][2]) * force : 1; for (const g of [fond.sec.gain, fond.echo.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(v, t, k); } }
export function startMusic() {
  localStorage.setItem(ON, '1');
  const c = audioCtx();
  if (!c || timer) return emit();
  let i = 0; let joueur = current; ouvre();
  let at = c.currentTime + 0.1;
  timer = window.setInterval(() => {
    if (c.state !== 'running' || isMuted()) return void (at = c.currentTime + 0.1);
    if (at < c.currentTime) at = c.currentTime + 0.05;
    while (at < c.currentTime + 0.6) {
      // Un autre morceau est choisi : l'ancien s'éteint en fondu, notes longues comprises.
      if (current !== joueur) { joueur = current; i = 0; at += 0.4; ouvre(); }
      avecScene(fond!, () => joueur.play(i++, at, joueur.step));
      at += joueur.step;
    }
  }, 150);
  emit();
}
export function stopMusic() {
  localStorage.setItem(ON, '0');
  window.clearInterval(timer);
  timer = 0;
  ferme();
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
export type Place = 'controle' | 'vide' | 'mars' | 'tempete' | 'nuit' | 'abime' | 'capsule' | 'scaphandre' | 'station' | 'etoile' | 'venus' | 'titan' | 'glace' | 'volcan' | 'jupiter' | 'saturne' | 'orbiteterre' | 'pulsar' | 'cosmos' | 'nebuleuse' | 'amas' | 'planete' | 'pasdetir' | 'silence'
  | 'geante' | 'bleue' | 'nainerouge' | 'naine' | 'variable' | 'binaire' | 'quasar' | 'remanent' | 'planetaire' | 'globulaire' | 'galaxie' | 'comete' | 'asteroide' | 'sonde';
/** L'ambiance en cours, et celles qui s'éteignent. */
let live: { place: Place; graine: number; sc: Scene; stop: (vite?: boolean) => void } | null = null; let mourante: ((vite: boolean) => void) | null = null;
let [graine, force, attente] = [0, 1, 0];
/** Force de la respiration dans le casque, de 0 à 1, réglable à part. */
const SOUFFLE = 'ap:respiration'; let respire = Math.min(1, Math.max(0, Number(localStorage.getItem(SOUFFLE) ?? 0.5) || 0)); const casques = new Set<() => void>();
export const respiration = () => respire;
export function setRespiration(v: number) { respire = Math.min(1, Math.max(0, v)); localStorage.setItem(SOUFFLE, String(respire)); casques.forEach((f) => f()); }
export const airWanted = () => localStorage.getItem(AIR) !== '0';

function build(place: Place, graine: number, sc: Scene): (vite?: boolean) => void {
  const c = audioCtx()!;
  const out = sc.sec; for (const g of [sc.sec.gain, sc.echo.gain]) g.setTargetAtTime(niveau(), c.currentTime + 0.25, 0.8);
  const nodes: AudioScheduledSourceNode[] = [];
  const timers: number[] = [];
  /** Les couches calculées passent par `couche` : quand un vrai enregistrement prend le relais, elles se font discrètes. */
  const couche = c.createGain(); couche.connect(out); const vrais: Lecture[] = [];
  /** Un enregistrement en fond : sa force, ce qu'il laisse aux couches calculées, et les aigus qu'il garde. */
  const fond = (id: Boucle, g: number, reste = 0.3, coupe = 0) => { let vers: AudioNode = out; if (coupe) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = coupe; f.Q.value = 0.3; f.connect(out); vers = f; } const b = boucle(c, id, vers, () => { couche.gain.setTargetAtTime(reste, c.currentTime, 1.2); }); b.regle(g, 1, 1.2); vrais.push(b); return b; };
  /** Bruit continu passé dans un filtre qui respire. */
  const wind = (f: number, q: number, g: number, lfo: number, depth: number, type: BiquadFilterType = 'bandpass') => {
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
    b.connect(a).connect(couche);
    o.start();
    nodes.push(...souffleSansFin(c, b), o);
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
    o.connect(a).connect(couche);
    o.start();
    l.start();
    nodes.push(o, l);
  };
  const toutes = (f: () => void, ms: number) => window.setInterval(() => avecScene(sc, f), ms);
  const often = (ms: number, chance: number, f: (t: number) => void) => timers.push(toutes(() => { if (c.state === 'running' && !isMuted() && Math.random() < chance) f(c.currentTime + 0.02); }, ms));
  const r = Math.random;
  /** Rafales : le vent enfle, passe d'une oreille à l'autre et retombe. */
  const rafale = (ms: number, f: number, g: number) => often(ms, 0.55, (t) => { const d = 2.5 + r() * 4; const p = c.createStereoPanner(); const cote = r() < 0.5 ? -1 : 1; p.pan.setValueAtTime(-0.8 * cote, t); p.pan.linearRampToValueAtTime(0.8 * cote, t + d); p.connect(out); const s = c.createBufferSource(); s.buffer = noiseBuffer(c); s.loop = true; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 1.3; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(f * (1.6 + r()), t + d * 0.45); b.frequency.linearRampToValueAtTime(f * 0.8, t + d); const a = c.createGain(); a.gain.value = 0; a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g * (0.5 + r()), t + d * 0.45); a.gain.linearRampToValueAtTime(0.0001, t + d); s.connect(b).connect(a).connect(p); s.start(t, r() * 4); s.stop(t + d + 0.1); });
  /** Échange radio : le bip, puis des syllabes étouffées qu'on ne comprend pas. */
  const radio = (t: number, g = 0.05) => { note('air', 2525, t, 0.18, g * 0.09, 'sine', undefined, 0.02); const n = 5 + Math.floor(r() * 8); let q = t + 0.3; const voix = 105 + r() * 60; const p = (r() - 0.5) * 1.2; for (let k = 0; k < n; k++) { const d = 0.07 + r() * 0.12; const f = [430, 560, 700, 850][Math.floor(r() * 4)]; note('air', voix * (1.1 - k / n / 4) * 3, q, d, g * 0.22, 'sawtooth', undefined, 0.015, p); puff('air', q, d, g * 0.9, f, f * (0.8 + r() * 0.5), 6, p); puff('air', q, d, g * 0.5, 1300 + r() * 900, 1500, 7, p); q += d + 0.02 + (r() < 0.2 ? 0.18 : 0); } note('air', 2475, q + 0.12, 0.2, g * 0.2); };
  /** Dans le casque : une vraie respiration sous masque, à peine audible, et le ventilateur du sac à dos étouffé par la combinaison. */
  let regleCasque = () => {};
  const casque = (k = 1) => { const b = fond('casque', 0, 0.3, 1500); fond('machine', 0.035 * k, 0.3, 340); regleCasque = () => b.regle(0.26 * k * respire, 0.94, 0.4); regleCasque(); casques.add(regleCasque); };
  /** Une onde qui glisse d'une note à l'autre, comme les plasmas captés par les sondes. */
  const glisse = (t: number, de: number, vers: number, d: number, g: number, q = 14) => { const p = r() * 1.6 - 0.8; puff('air', t, d, g * 5, de, vers, q, p); note('air', de, t, d, g * 0.35, 'sine', vers, d * 0.3, p); };
  if (place === 'venus') {
    // Sol de Vénus : l'air, cinquante fois plus dense que le nôtre, coule comme un liquide. La coque craque, l'orage gronde.
    wind(120, 0.8, 0.34, 0.05, 50, 'lowpass'); wind(260, 2, 0.09, 0.08, 90); hum(43, 0.05, 'sine', 0.06); rafale(5200, 170, 0.2);
    often(8200, 0.5, (t) => { const f = 90 + r() * 60; for (let k = 0; k < 5; k++) puff('air', t + k * (0.05 + r() * 0.06), 0.09, 0.09, f * (3 + r()), f * 2, 9); note('air', f, t, 0.9, 0.03, 'triangle', f * 0.93, 0.05); });
    often(12000, 0.5, (t) => { const n = 4 + Math.floor(r() * 4); for (let k = 0; k < n; k++) puff('air', t + k * 0.35 + r() * 0.2, 1.6, 0.17 * (1 - k / n), 170, 50, 0.7); });
  } else if (place === 'titan') {
    // Titan : de grosses gouttes de méthane qui tombent au ralenti, une berge, et un vent épais.
    wind(240, 0.7, 0.13, 0.06, 90, 'lowpass'); rafale(6100, 300, 0.09); hum(58, 0.02);
    often(170, 0.72, (t) => { const f = 420 + r() * 900; const g = 0.012 + r() * 0.02; note('air', f * 1.5, t, 0.07 + r() * 0.05, g, 'sine', f, 0.003); puff('air', t, 0.03, g, 1600, 700, 1.4); });
    often(3900, 0.8, (t) => { const p = r() - 0.5; puff('air', t, 2.2, 0.09, 260, 620, 0.8, p); puff('air', t + 1.6, 2, 0.06, 900, 280, 0.9, -p); });
  } else if (place === 'glace') {
    // Monde de glace sans air : rien ne s'entend, sauf la glace qui travaille et remonte par les bottes.
    casque(0.8); hum(47, 0.022);
    often(4300, 0.6, (t) => { const f = 1500 + r() * 1600; glisse(t, f, 190 + r() * 90, 0.5 + r() * 0.5, 0.02, 9); note('air', 74, t, 0.7, 0.05, 'sine', 46, 0.01); });
    often(1300, 0.45, (t) => { for (let k = 0; k < 3; k++) puff('air', t + r() * 0.25, 0.012, 0.04, 2600 + r() * 2000, 1500, 5); }); often(15000, 0.5, (t) => note('air', 62, t, 4.5, 0.06, 'sine', 41, 1.4));
  } else if (place === 'volcan') {
    // Io : le sol tremble sans arrêt, et l'éruption se sent dans les jambes.
    casque(0.8); wind(62, 0.9, 0.42, 0.21, 22, 'lowpass'); hum(33, 0.08, 'sine', 0.13);
    often(2300, 0.6, (t) => puff('air', t, 1.6 + r(), 0.22, 110 + r() * 60, 44, 0.8)); often(5200, 0.5, (t) => { note('air', 58, t, 0.9, 0.12, 'sine', 30, 0.01); for (let k = 0; k < 6; k++) puff('air', t + 0.1 + r() * 1.2, 0.05, 0.05, 520, 180, 2); });
  } else if (place === 'jupiter') {
    // D'après les ondes radio de Jupiter : des salves serrées, comme des vagues sur une plage, et le chant de sa magnétosphère.
    hum(49, 0.06); hum(73.6, 0.026, 'sine', 0.05); wind(900, 1.1, 0.02, 0.09, 420);
    often(2600, 0.6, (t) => { const p = r() * 1.4 - 0.7; const n = 9 + Math.floor(r() * 16); for (let k = 0; k < n; k++) puff('air', t + k * 0.065 + r() * 0.03, 0.05, 0.045 * Math.sin((Math.PI * (k + 0.5)) / n), 1900 - k * 34, 900, 2.6, p); });
    often(5600, 0.55, (t) => { for (let k = 0; k < 5; k++) glisse(t + k * 0.17, 620 + r() * 160, 1250 + r() * 200, 0.24, 0.011); });
  } else if (place === 'saturne') {
    // D'après les ondes radio captées par Cassini : des sifflements qui montent et descendent lentement.
    hum(55, 0.045); hum(82.6, 0.02, 'sine', 0.04); wind(520, 3, 0.02, 0.05, 240);
    often(2400, 0.7, (t) => { const f = 320 + r() * 620; glisse(t, f, f * (r() < 0.5 ? 2.1 : 0.45), 2.6 + r() * 2.6, 0.014, 18); }); often(5100, 0.5, (t) => { const f = 900 + r() * 500; glisse(t, f, f * 1.5, 1.4, 0.009, 22); glisse(t + 1.3, f * 1.5, f * 0.8, 1.8, 0.009, 22); });
  } else if (place === 'orbiteterre') {
    // Autour de la Terre : les « siffleurs », ondes nées des éclairs, et le trafic radio des équipages.
    // Le fond est un vrai enregistrement de ces ondes, capté au sol en très basse fréquence.
    fond('vlf', 0.2, 0.7); hum(62, 0.035); hum(93, 0.014, 'sine', 0.05); wind(700, 0.8, 0.014, 0.05, 260);
    often(3400, 0.6, (t) => glisse(t, 3600 + r() * 900, 520 + r() * 160, 1.1 + r() * 0.8, 0.012, 20)); often(700, 0.35, (t) => puff('air', t, 0.014, 0.02, 3800, 2200, 4)); often(12000, 0.55, (t) => radio(t, 0.035));
  } else if (place === 'pulsar') {
    // Un pulsar : un tic parfaitement régulier, au rythme de sa vraie rotation, transposé d'octave en octave s'il est trop rapide ou trop lent pour l'oreille.
    hum(55, 0.014); wind(300, 1.4, 0.016, 0.05, 160); const tour = 1 / (graine || 2); let q = c.currentTime + 0.3; timers.push(toutes(() => { if (c.state !== 'running' || isMuted()) return void (q = c.currentTime + 0.1); if (q < c.currentTime) q += Math.ceil((c.currentTime + 0.02 - q) / tour) * tour; while (q < c.currentTime + 0.5) { puff('air', q, 0.032, 0.26, 1500, 820, 1.1, 0); note('air', 190, q, 0.05, 0.075, 'sine', 120, 0.006, 0); q += tour; } }, 200));
  } else if (place === 'cosmos') {
    // Entre les galaxies : le souffle fossile du Big Bang, très bas, et des accords qui mettent dix secondes à naître.
    fond('espace', 0.26, 0.5); wind(1800, 0.4, 0.012, 0.02, 500); hum(36.7, 0.05); hum(55, 0.03, 'sine', 0.03); hum(110.4, 0.012, 'sine', 0.02);
    often(5200, 0.7, (t) => { const f = [146.83, 164.81, 220, 246.94, 293.66][Math.floor(r() * 5)]; note('air', f, t, 9, 0.022, 'sine', undefined, 4); note('air', f * 1.503, t + 1, 8, 0.012, 'sine', undefined, 3.5); });
  } else if (place === 'nebuleuse' || place === 'amas') {
    // Dans une nébuleuse ou un amas : un souffle filtré, et une nappe d'harmoniques naturelles qui apparaissent et s'effacent une à une.
    const amas = place === 'amas'; const f0 = 55 * 2 ** (Math.floor(graine * 7) / 12); hum(f0, 0.04, 'sine', 0.03); hum(f0 * 1.5, 0.022, 'sine', 0.041); hum(f0 * 2.005, 0.014, 'triangle', 0.023);
    wind(amas ? 1500 : 620, 0.6, amas ? 0.009 : 0.022, 0.031, amas ? 500 : 260); wind(210, 0.7, 0.035, 0.019, 80, 'lowpass');
    often(3800, 0.75, (t) => { const n = (amas ? [4, 5, 6, 8, 9, 10] : [3, 4, 5, 6, 7.5])[Math.floor(r() * (amas ? 6 : 5))]; const p = r() * 1.4 - 0.7; note('air', f0 * n, t, 8, amas ? 0.011 : 0.017, 'sine', undefined, 3.4, p); note('air', f0 * n * 1.003, t + 0.2, 7.5, 0.008, 'sine', undefined, 3.4, -p); });
  } else if (place === 'planete') {
    // Une planète : le plasma qui l'entoure, transposé pour l'oreille. Un souffle, des siffleurs, et le « chœur » de petites montées qu'enregistrent les sondes.
    const b = 0.75 + graine * 0.6; hum(58 * b, 0.034); hum(87 * b, 0.013, 'sine', 0.05); wind(640 * b, 1.6, 0.016, 0.043, 300 * b); wind(170, 0.8, 0.04, 0.03, 60, 'lowpass');
    often(4700, 0.55, (t) => { const f = (900 + r() * 700) * b; glisse(t, f, f * (r() < 0.6 ? 0.42 : 1.7), 2 + r() * 2.2, 0.009, 18); }); often(6900, 0.45, (t) => { const n = 3 + Math.floor(r() * 4); for (let k = 0; k < n; k++) glisse(t + k * 0.24 + r() * 0.08, (520 + r() * 140) * b, (980 + r() * 220) * b, 0.3, 0.006, 16); });
  } else if (place === 'controle') {
    // Salle de contrôle : ventilation, télex et voix radio incompréhensibles.
    wind(210, 0.5, 0.09, 0.05, 40, 'lowpass');
    hum(100, 0.01, 'triangle');
    often(6400, 0.55, (t) => radio(t));
    often(3100, 0.4, (t) => { for (let k = 0; k < 6; k++) if (r() < 0.8) puff('air', t + k * 0.07, 0.02, 0.05, 3000, 2400, 2); });
  } else if (place === 'vide') {
    // Grand vide : presque rien. Un grondement lointain, et de rares notes qui mettent des secondes à naître.
    fond('espace', 0.2, 0.4, 900); hum(55, 0.03); hum(82.5, 0.014, 'sine', 0.05);
    often(11000, 0.5, (t) => { const f = [110, 146.83, 164.81, 220][Math.floor(r() * 4)]; note('air', f, t, 8, 0.014, 'sine', undefined, 3.2); });
  } else if (place === 'mars') {
    // Vent martien : un vrai vent, tenu et froid. L'air, cent fois plus mince que le nôtre, ne porte presque pas les aigus.
    fond('vent', 0.34, 0, 620); fond('brise', 0.1, 0, 380); rafale(6400, 300, 0.05);
  } else if (place === 'tempete') {
    // Tempête de poussière : l'air mince porte mal les aigus, le vent gronde bas et la poussière crépite sur la visière.
    fond('tempete', 0.8, 0.45); wind(170, 0.8, 0.34, 0.09, 90); wind(420, 1.4, 0.2, 0.17, 230); 
    hum(38, 0.05); rafale(2600, 300, 0.2); rafale(4700, 520, 0.07);
    often(260, 0.6, (t) => puff('air', t, 0.03, 0.012, 6200, 4200, 2));
  } else if (place === 'nuit') {
    // Nuit d'été : grillons, et parfois une étoile filante.
    wind(300, 0.6, 0.035, 0.05, 90, 'lowpass'); rafale(8000, 620, 0.03);
    often(720, 0.75, (t) => { const f = 4300 + r() * 250; for (let k = 0; k < 4; k++) note('air', f, t + k * 0.045, 0.035, 0.006, 'triangle', undefined, 0.008); });
    often(11000, 0.5, (t) => note('air', 3400, t, 1.3, 0.014, 'sine', 900, 0.15));
    often(9000, 0.3, (t) => { note('air', 420, t, 0.25, 0.025, 'sine', 380, 0.06); note('air', 415, t + 0.4, 0.55, 0.025, 'sine', 350, 0.06); });
  } else if (place === 'abime') {
    // Autour d'un trou noir : l'infra-grave, et l'espace qui gazouille.
    // Deux graves presque égaux battent lentement ; leurs harmoniques restent audibles sur de petits haut-parleurs.
    hum(36.7, 0.075); hum(37.1, 0.065, 'sine', 0.05); hum(73.4, 0.05, 'triangle', 0.09); hum(110.3, 0.02, 'triangle', 0.06);
    wind(140, 1.6, 0.12, 0.04, 70, 'lowpass'); wind(420, 3.5, 0.014, 0.023, 260);
    // Le « gazouillis » d'une fusion : la fréquence grimpe, puis plus rien.
    often(9000, 0.5, (t) => { const p = r() - 0.5; note('air', 44, t, 2.2, 0.05, 'sine', 210, 1.7, p); puff('air', t, 2.2, 0.03, 90, 380, 4, p); });
  } else if (place === 'scaphandre') {
    // Sur un monde sans air : pas un bruit dehors. Il ne reste que le casque, et de loin en loin la radio.
    casque(); often(21000, 0.4, (t) => radio(t, 0.022));
  } else if (place === 'silence') {
    // En orbite, moteurs coupés : la cabine qui ronronne très bas, et rien d'autre.
    fond('station', 0.07, 0, 420); fond('espace', 0.05, 0, 260);
  } else if (place === 'pasdetir') {
    // Le pas de tir avant le départ : un vent doux dans les herbes, à ciel ouvert.
    fond('brise', 0.42, 0, 2200);
  } else if (place === 'station') {
    // À bord de la Station : des dizaines de ventilateurs, des pompes, un outil qui cogne, et Houston.
    fond('station', 0.4); wind(620, 0.5, 0.075, 0.03, 60); wind(1900, 1.2, 0.02, 0.05, 200); hum(118, 0.016, 'triangle', 0.11); hum(119.4, 0.012, 'triangle', 0.17); hum(236, 0.005, 'sine', 0.23);
    often(5200, 0.45, (t) => { for (let k = 0; k < 9; k++) note('air', 74, t + k * 0.11, 0.09, 0.03, 'triangle', 66, 0.02, -0.5); }); often(6100, 0.35, (t) => { puff('air', t, 0.03, 0.09, 1500, 700, 3); puff('air', t + 0.16, 0.03, 0.05, 1300, 600, 3); }); often(11000, 0.5, (t) => radio(t, 0.045)); often(8700, 0.3, (t) => { note('air', 1046.5, t, 0.09, 0.01, 'sine', undefined, 0.005); note('air', 1318.5, t + 0.13, 0.12, 0.01, 'sine', undefined, 0.005); });
  } else if (place === 'etoile') {
    // Près d'une étoile : le bouillonnement de la surface, ralenti et transposé pour l'oreille.
    const b = 0.7 + graine * 0.6; wind(95 * b, 0.7, 0.32, 0.13, 45, 'lowpass'); wind(240 * b, 1.2, 0.07, 0.07, 120); hum(41 * b, 0.05, 'sine', 0.05); hum(82 * b, 0.022, 'sine', 0.083); often(1700, 0.5, (t) => puff('air', t, 0.9 + r(), 0.05, 260 + r() * 500, 120, 1.2)); often(5200, 0.4, (t) => { for (let k = 0; k < 7; k++) puff('air', t + r() * 0.8, 0.02, 0.035, 2400 + r() * 1800, 1600, 4); });
  } else if (place === 'geante') {
    // Géante ou supergéante froide : d'énormes bulles de gaz qui mettent des mois à monter. Tout est lent et grave.
    const b = 0.75 + graine; hum(46 * b, 0.075, 'sine', 0.031); hum(69 * b, 0.03, 'sine', 0.043); hum(92.4 * b, 0.018, 'triangle', 0.027); wind(75, 0.7, 0.34, 0.05, 32, 'lowpass');
    often(4200, 0.75, (t) => { const p = r() * 1.2 - 0.6; puff('air', t, 4 + r() * 3, 0.13, 70 + r() * 50, 190 + r() * 90, 1, p); note('air', 58 * b, t, 5, 0.04, 'sine', 74 * b, 2.4, p); });
  } else if (place === 'bleue') {
    // Étoile chaude et massive : un vent de particules à deux mille kilomètres par seconde, qui souffle sans relâche.
    const b = 0.8 + graine * 0.8; wind(1150 * b, 0.6, 0.045, 0.09, 420); wind(420 * b, 0.9, 0.08, 0.05, 170); hum(98 * b, 0.028, 'sine', 0.06); hum(147 * b, 0.014, 'sine', 0.09); rafale(3600, 760 * b, 0.05);
    often(5200, 0.5, (t) => { const f = 392 * b * [1, 1.25, 1.5][Math.floor(r() * 3)]; note('air', f, t, 5, 0.011, 'sine', f * 1.01, 1.8); });
  } else if (place === 'nainerouge') {
    // Naine rouge : un petit bourdonnement régulier, puis une éruption qui crépite et s'éteint.
    const b = 0.7 + graine * 0.7; hum(73 * b, 0.05, 'sine', 0.07); hum(110 * b, 0.02, 'triangle', 0.11); wind(170, 0.8, 0.12, 0.08, 60, 'lowpass');
    often(6400, 0.55, (t) => { const p = r() * 1.4 - 0.7; puff('air', t, 2.6, 0.05, 420, 1500, 1.4, p); for (let k = 0; k < 14; k++) puff('air', t + 0.2 + r() * r() * 3, 0.02, 0.03, 1900 + r() * 1700, 1300, 4, p); });
  } else if (place === 'naine') {
    // Naine blanche : un cœur d'étoile qui cristallise. Quelques notes de verre, très pures, sur presque rien.
    const f0 = 440 * 2 ** (Math.floor(graine * 5) / 12); hum(f0 / 4, 0.026, 'sine', 0.037); hum(f0 / 2 * 1.002, 0.011, 'sine', 0.053); wind(2600, 0.8, 0.005, 0.04, 700); wind(140, 0.7, 0.05, 0.03, 50, 'lowpass');
    often(2900, 0.65, (t) => { const n = [1, 1.5, 2, 2.25, 3][Math.floor(r() * 5)]; const p = r() * 1.6 - 0.8; note('air', f0 * n, t, 4.5, 0.012, 'sine', undefined, 0.02, p); note('air', f0 * n * 2.76, t, 1.6, 0.003, 'sine', undefined, 0.01, p); });
  } else if (place === 'variable') {
    // Étoile qui se gonfle et se dégonfle : sa vraie période, ramenée à quelques secondes, fait respirer tout le reste.
    const T = graine || 5; hum(55, 0.045, 'sine', 1 / T); hum(82.5, 0.024, 'sine', 1 / T); wind(105, 0.7, 0.2, 1 / T, 60, 'lowpass');
    let q = c.currentTime + 0.4; const vague = () => { if (c.state !== 'running' || isMuted()) return void (q = c.currentTime + 0.2); if (q < c.currentTime) q += Math.ceil((c.currentTime + 0.05 - q) / T) * T; while (q < c.currentTime + 0.6) { note('air', 164.8, q, T * 0.95, 0.03, 'sine', 196, T * 0.36, -0.2); note('air', 247, q + T * 0.05, T * 0.85, 0.014, 'sine', 293.7, T * 0.34, 0.25); puff('air', q, T * 0.95, 0.045, 260, 620, 0.9, 0); q += T; } }; vague(); timers.push(toutes(vague, 250));
  } else if (place === 'binaire') {
    // Deux étoiles qui tournent l'une autour de l'autre : deux notes voisines qui se croisent d'une oreille à l'autre.
    const T = (graine || 5) * 2; wind(120, 0.7, 0.15, 0.06, 50, 'lowpass'); hum(41, 0.03, 'sine', 0.05);
    [[82.4, 1], [123.5, -1]].forEach(([f, s]) => { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const a = c.createGain(); a.gain.value = 0.03; const p = c.createStereoPanner(); const l = c.createOscillator(); l.frequency.value = 1 / T; const d = c.createGain(); d.gain.value = 0.75 * s; l.connect(d).connect(p.pan); o.connect(a).connect(p).connect(out); o.start(); l.start(); nodes.push(o, l); });
    often(T * 500, 0.8, (t) => { const s = r() < 0.5 ? -1 : 1; note('air', 247, t, 3.6, 0.012, 'sine', 246, 1.2, -0.6 * s); note('air', 329.6, t + 0.5, 3.6, 0.01, 'sine', 330.5, 1.2, 0.6 * s); });
  } else if (place === 'quasar') {
    // Trou noir qui dévore son disque et crache deux jets : un grondement tendu et un souffle qui ne faiblit pas.
    const b = 0.85 + graine * 0.3; hum(36.7 * b, 0.075, 'sine', 0.09); hum(55.3 * b, 0.045, 'triangle', 0.13); hum(110.9 * b, 0.014, 'triangle', 0.21); wind(130, 1.1, 0.2, 0.11, 70, 'lowpass'); wind(880 * b, 1.5, 0.028, 0.07, 380);
    often(3400, 0.55, (t) => { const p = r() < 0.5 ? -0.7 : 0.7; puff('air', t, 2.8, 0.06, 240, 1700, 1.6, p); }); often(7600, 0.5, (t) => note('air', 73.4 * b, t, 5, 0.04, 'sine', 55 * b, 1.8));
  } else if (place === 'remanent') {
    // Reste de supernova : l'onde de choc rattrape le gaz. Un grondement lointain, et la grêle des particules accélérées.
    const b = 0.85 + graine * 0.3; hum(49 * b, 0.045, 'sine', 0.04); hum(58.3 * b, 0.025, 'sine', 0.057); wind(190, 0.8, 0.15, 0.05, 90, 'lowpass'); wind(1500, 1.2, 0.012, 0.06, 600);
    often(420, 0.55, (t) => puff('air', t, 0.014 + r() * 0.02, 0.022, 2400 + r() * 2400, 1500, 4)); often(6800, 0.55, (t) => { puff('air', t, 5, 0.13, 60, 210, 0.9); note('air', 116.5 * b, t + 0.6, 6, 0.018, 'sine', 110 * b, 2.5); });
  } else if (place === 'planetaire') {
    // Nébuleuse planétaire : les couches d'une étoile qui s'éteint, comme des coques emboîtées. Trois cloches lentes, une par coque.
    const f0 = 110 * 2 ** (Math.floor(graine * 7) / 12); hum(f0 / 2, 0.035, 'sine', 0.029); hum(f0 * 0.751, 0.016, 'sine', 0.043); wind(760, 0.7, 0.012, 0.03, 300);
    often(5400, 0.8, (t) => { const p = r() * 0.8 - 0.4; [2, 3, 4.5].forEach((n, k) => { note('air', f0 * n, t + k * 0.9, 5.5, 0.016 - k * 0.003, 'sine', undefined, 0.05, p * (1 - k)); note('air', f0 * n * 2.01, t + k * 0.9, 2.4, 0.004, 'sine', undefined, 0.03, p); }); });
  } else if (place === 'globulaire') {
    // Amas globulaire : des centaines de milliers de vieilles étoiles serrées. Une foule de scintillements sur un fond chaud.
    const f0 = 98 * 2 ** (Math.floor(graine * 7) / 12); hum(f0 / 2, 0.038, 'sine', 0.03); hum(f0, 0.018, 'sine', 0.047); wind(230, 0.7, 0.05, 0.03, 80, 'lowpass');
    often(230, 0.6, (t) => { const n = [6, 8, 9, 10, 12, 13.5, 16][Math.floor(r() * 7)]; note('air', f0 * n, t + r() * 0.15, 1.6 + r(), 0.0055, 'sine', undefined, 0.02, r() * 1.8 - 0.9); });
  } else if (place === 'galaxie') {
    // Une galaxie entière : un accord très large qui tourne lentement, et le souffle de l'hydrogène.
    const f0 = 65.4 * 2 ** (Math.floor(graine * 7) / 12); hum(f0 / 2, 0.05, 'sine', 0.021); hum(f0 * 0.75, 0.024, 'sine', 0.033); hum(f0 * 1.003, 0.018, 'triangle', 0.027); wind(1420, 0.5, 0.012, 0.025, 420);
    often(4600, 0.75, (t) => { const n = [2, 2.25, 3, 3.75, 4.5][Math.floor(r() * 5)]; const p = r() * 1.6 - 0.8; note('air', f0 * n, t, 9, 0.016, 'sine', undefined, 4, p); note('air', f0 * n * 1.004, t + 0.8, 8, 0.009, 'sine', undefined, 3.6, -p); });
  } else if (place === 'comete') {
    // Comète : la glace passe directement en gaz. Un chuintement fin, des jets qui s'ouvrent et se referment, des grains.
    const b = 0.85 + graine * 0.3; wind(2300 * b, 0.7, 0.022, 0.07, 800); wind(330, 0.8, 0.06, 0.05, 130, 'lowpass'); hum(65 * b, 0.026, 'sine', 0.05);
    often(3100, 0.7, (t) => puff('air', t, 2.2 + r() * 1.6, 0.05, 900 * b, 3100 * b, 1.3)); often(520, 0.45, (t) => puff('air', t, 0.02, 0.026, 3200 + r() * 1800, 2100, 5));
  } else if (place === 'asteroide') {
    // Astéroïde : rien ne sonne ici, sauf l'écho radar que l'on envoie pour en mesurer la forme.
    const b = 0.9 + graine * 0.25; hum(49 * b, 0.035, 'sine', 0.04); hum(73.7 * b, 0.014, 'sine', 0.06); wind(150, 0.8, 0.06, 0.03, 50, 'lowpass');
    often(5600, 0.8, (t) => { const f = 740 * b; note('air', f, t, 0.5, 0.012, 'sine', undefined, 0.01, -0.3); note('air', f * 0.997, t + 0.85, 1.3, 0.005, 'sine', undefined, 0.02, 0.5); });
  } else if (place === 'sonde') {
    // Sonde spatiale : sa porteuse radio, très faible, des rafales de données et une roue à réaction qui tourne.
    hum(120, 0.011, 'triangle', 0.09); hum(60, 0.03, 'sine', 0.05); wind(900, 0.8, 0.014, 0.05, 260); hum(523 + graine * 90, 0.0022, 'sine', 0.13);
    often(5200, 0.6, (t) => { const n = 8 + Math.floor(r() * 10); const p = r() - 0.5; for (let k = 0; k < n; k++) note('air', r() < 0.5 ? 1180 : 1390, t + k * 0.075, 0.06, 0.0055, 'sine', undefined, 0.008, p); });
  } else {
    // Capsule : l'air qui circule, le cœur, quelques instruments.
    fond('station', 0.28); wind(520, 0.7, 0.07, 0.09, 80);
    hum(60, 0.02, 'triangle');
    timers.push(toutes(() => { if (c.state !== 'running') return; const t = c.currentTime + 0.02; note('air', 52, t, 0.13, 0.05, 'sine', 38, 0.01); note('air', 48, t + 0.2, 0.12, 0.035, 'sine', 36, 0.01); }, 1050));
    often(3600, 0.5, (t) => note('air', 1760, t, 0.07, 0.011, 'sine', undefined, 0.005));
  }
  let fini = false;
  return (vite = false) => {
    timers.forEach((x) => window.clearInterval(x)); const [t, k] = [c.currentTime, vite ? 0.09 : 0.75];
    for (const g of [sc.sec.gain, sc.echo.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(0, t, k); }
    if (fini) return; fini = true; nodes.forEach((n) => n.stop(t + 5)); casques.delete(regleCasque); vrais.forEach((b) => b.stop(vite ? 0.6 : 5)); window.setTimeout(() => { sc.sec.disconnect(); sc.echo.disconnect(); }, 5500);
  };
}
/** Plus on est loin de l'astre, plus son ambiance est discrète. */
const niveau = () => 0.3 + 0.7 * force;
function lance() { const sc = nouvelleScene(); const [place, g] = [wanted, graine]; let stop: (vite?: boolean) => void = () => undefined; avecScene(sc, () => { stop = build(place, g, sc); }); live = { place, graine: g, sc, stop }; branche(); }
/** L'oreille : un seul petit analyseur, branché sur l'ambiance de l'astre regardé et sur elle seule, tant que quelqu'un l'affiche. */
let oreille: AnalyserNode | null = null; let ecoutee: Scene | null = null;
function branche() { if (ecoutee && oreille) { try { ecoutee.sec.disconnect(oreille); } catch { /* déjà débranchée avec sa scène */ } } ecoutee = null; if (oreille && live) { live.sc.sec.connect(oreille); ecoutee = live.sc; } }
export function ecoute(): { lis: (d: Uint8Array) => boolean; fin: () => void } {
  let [mien, fini] = [null as AnalyserNode | null, false];
  return {
    lis(d) { if (fini || !live || isMuted()) return false; if (!oreille) { oreille = audioCtx()!.createAnalyser(); oreille.fftSize = 256; oreille.smoothingTimeConstant = 0.82; oreille.minDecibels = -92; oreille.maxDecibels = -30; mien = oreille; branche(); } oreille.getByteFrequencyData(d); return true; },
    fin() { fini = true; if (mien && mien === oreille) { if (ecoutee) try { ecoutee.sec.disconnect(mien); } catch { /* idem */ } ecoutee = null; oreille = null; } },
  };
}
/** Fondu d'une ambiance à l'autre. Jamais plus de deux à la fois : celle qui s'éteignait encore est coupée court. */
function change() { if (!live || (live.place === wanted && live.graine === graine)) return; mourante?.(true); live.stop(); mourante = live.stop; lance(); }
export function setPlace(p: Place, g = 0, f = 1) {
  if (force !== f) { force = f; recule(); if (live && live.place === p && live.graine === g) { const t = audioCtx()!.currentTime; for (const x of [live.sc.sec.gain, live.sc.echo.gain]) { x.cancelScheduledValues(t); x.setTargetAtTime(niveau(), t, 0.6); } } }
  if (p === wanted && g === graine) return; wanted = p; graine = g; recule();
  // On ne fait que passer devant un astre : inutile de lancer son ambiance.
  window.clearTimeout(attente); attente = window.setTimeout(change, 300);
}
export function startAir() {
  localStorage.setItem(AIR, '1');
  if (!audioCtx() || live) return;
  lance(); recule();
}
export function stopAir() {
  localStorage.setItem(AIR, '0');
  live?.stop();
  live = null; branche(); recule();
}
