import { useEffect, useRef, useSyncExternalStore } from 'react';
import { L } from './i18n';
import { done as vols } from './missions';
import { addEclats, read, recordDay, unlock, write } from './storage';

/** La première partie guidée : un vrai vol, un tour dans l'espace, une marche et un rover. Cinq minutes, et rien n'est bloqué : on peut partir quand on veut. */
export interface Pas { id: 'vol' | 'voir' | 'marche' | 'roule'; route: string; titre: string; court: string; aide: string; fait: string; /** Ce qu'il faut atteindre, et son unité. */ but: number; unite: string }
const main = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
export const PAS: Pas[] = [
  { id: 'vol', route: 'fusee?ecole', titre: L('Mets un satellite en orbite', 'Put a satellite into orbit'), court: L('Mise en orbite', 'Reach orbit'), aide: L('Suis les consignes affichées pendant le vol.', 'Follow the instructions shown during the flight.'), fait: L('Ton satellite tourne autour de la Terre. En 1957, le monde entier l’écoutait à la radio.', 'Your satellite is circling Earth. In 1957 the whole world listened to it on the radio.'), but: 1, unite: '' },
  { id: 'voir', route: 'univers?vers=lune', titre: L('Fais le tour de la Lune', 'Circle the Moon'), court: L('Tour de la Lune', 'Around the Moon'), aide: main ? L('Glisse le doigt pour tourner autour, écarte deux doigts pour t’approcher.', 'Drag to orbit, pinch out to move closer.') : L('Glisse avec la souris pour tourner autour, la molette pour t’approcher.', 'Drag with the mouse to orbit, scroll to move closer.'), fait: L('Tout ce que tu vois ici est à sa vraie place et à sa vraie taille. Il y a plus de mille endroits à visiter.', 'Everything you see here is in its true place, at its true size. There are over a thousand places to visit.'), but: 900, unite: '' },
  { id: 'marche', route: 'univers?vers=mars&sol&site=gale', titre: L('Marche sur Mars', 'Walk on Mars'), court: L('Marche sur Mars', 'Walk on Mars'), aide: main ? L('Avance avec la manette de gauche, saute avec la flèche de droite.', 'Move with the left stick, jump with the right arrow.') : L('Avance avec les flèches ou ZQSD, saute avec Espace.', 'Move with the arrows or WASD, jump with Space.'), fait: L('Ce relief est le vrai : une sonde l’a mesuré depuis l’orbite. Tu étais là où Curiosity s’est posé.', 'This terrain is real: a probe measured it from orbit. You were standing where Curiosity landed.'), but: 40, unite: 'm' },
  { id: 'roule', route: 'rover?monde=lune', titre: L('Conduis la jeep d’Apollo 17', 'Drive the Apollo 17 rover'), court: L('Jeep lunaire', 'Lunar rover'), aide: main ? L('Appuie sur les pédales et les flèches à l’écran.', 'Press the pedals and arrows on screen.') : L('Accélère avec la flèche du haut, freine avec Espace.', 'Accelerate with the up arrow, brake with Space.'), fait: L('Sur la Lune, tout pèse six fois moins : la jeep rebondit et freine mal. Les astronautes attachaient leur ceinture.', 'On the Moon everything weighs six times less: the rover bounces and brakes poorly. The astronauts wore seat belts.'), but: 150, unite: 'm' },
];
/** Étape en cours, ou -1 sans visite guidée. `bravo` : elle vient d'être réussie. */
interface Etat { k: number; bravo: boolean; n: number; repart: number }
let etat: Etat = { k: read<number>('guide', -1), bravo: false, n: 0, repart: 0 }; const suivent = new Set<() => void>(); const pose = (e: Partial<Etat>) => { etat = { ...etat, ...e }; suivent.forEach((f) => f()); };
export const useGuide = () => useSyncExternalStore((f) => (suivent.add(f), () => suivent.delete(f)), () => etat);
export const guidee = () => etat.k >= 0;
const va = (k: number) => { write('guide', k); pose({ k, bravo: false, n: 0, repart: vols() }); if (k >= 0 && k < PAS.length) window.location.hash = `/${PAS[k].route}`; };
export const commence = () => va(0); export const suivante = () => va(etat.k + 1);
export function quitte(fini = false) { if (fini) { unlock('guidee'); if (!read('guideFini', false)) { write('guideFini', true); addEclats(100); recordDay('fusee'); } } write('guide', -1); pose({ k: -1, bravo: false, n: 0 }); }
/** Compte ce que fait le joueur ; l'étape est réussie une fois le but atteint. */
export function avance(id: Pas['id'], n: number) { const p = PAS[etat.k]; if (!p || p.id !== id || etat.bravo) return; const v = Math.min(p.but, etat.n + n); if (v >= p.but) pose({ n: v, bravo: true }); else if (Math.floor(v) !== Math.floor(etat.n) || v - etat.n > 5) pose({ n: v }); else etat.n = v; }
export const vole = () => vols() > etat.repart;
/** Mesure le chemin parcouru dans une scène, tant que la visite guidée le demande. */
export function useChemin(id: 'marche' | 'roule', ou: () => { x: number; z: number } | null | undefined) {
  const lit = useRef(ou); lit.current = ou; const { k } = useGuide(); const actif = PAS[k]?.id === id;
  useEffect(() => { if (!actif) return; let av: { x: number; z: number } | null = null; const t = window.setInterval(() => { const p = lit.current(); if (p && av) { const d = Math.hypot(p.x - av.x, p.z - av.z); if (d < 40) avance(id, d); } av = p ? { x: p.x, z: p.z } : null; }, 400); return () => window.clearInterval(t); }, [actif, id]);
}
