import { useEffect, useRef, useState } from 'react';

/** Manettes Xbox, PlayStation et compatibles, lues par le navigateur avec leur disposition standard. */
const CRANS = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'select', 'start', 'l3', 'r3', 'haut', 'bas', 'gauche', 'droite'] as const;
export type Bouton = (typeof CRANS)[number];
export interface Lecture { /** Stick gauche : à droite et en avant. */ x: number; y: number; /** Stick droit : à droite et vers le haut. */ rx: number; ry: number; /** Gâchettes, de 0 à 1. */ lt: number; rt: number; tient: (b: Bouton) => boolean; /** Vrai une seule fois par appui. */ presse: (b: Bouton) => boolean }
const active = (): Gamepad | null => { try { return [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected && g.mapping === 'standard') ?? null; } catch { return null; /* lecture interdite dans ce cadre */ } };
/** Le repos d'un stick n'est jamais tout à fait nul : on ignore son centre, puis la course repart de zéro. */
const stick = (x = 0, y = 0): [number, number] => { const n = Math.hypot(x, y); if (n < 0.16) return [0, 0]; const k = Math.min(1, (n - 0.16) / 0.8) / n; return [x * k, y * k]; };
/** Un lecteur par écran de jeu : à appeler une fois par image. Null sans manette. */
export function lecteur() {
  let avant: boolean[] | null = null;
  return (): Lecture | null => {
    const g = active(); if (!g) { avant = null; return null; }
    const la = g.buttons.map((b) => b.pressed || b.value > 0.5); const hier = avant ?? la; avant = la; const [x, y] = stick(g.axes[0], g.axes[1]); const [rx, ry] = stick(g.axes[2], g.axes[3]); const i = (b: Bouton) => CRANS.indexOf(b); const g1 = (b: Bouton) => { const v = g.buttons[i(b)]?.value ?? 0; return v < 0.04 ? 0 : v; };
    return { x, y: -y || 0, rx, ry: -ry || 0, lt: g1('lt'), rt: g1('rt'), tient: (b) => !!la[i(b)], presse: (b) => !!la[i(b)] && !hier[i(b)] };
  };
}
/** Fait vibrer la manette : force de 0 à 1, durée en millisecondes. Ne fait rien si elle ne sait pas. */
export function vibre(force: number, ms: number) {
  const v = active()?.vibrationActuator; if (!v || force <= 0.02) return; const f = Math.min(1, force);
  try { void v.playEffect('dual-rumble', { duration: ms, strongMagnitude: f, weakMagnitude: Math.min(1, f * 0.7) }).catch(() => undefined); } catch { /* moteur absent */ }
}
/** Noms gravés sur les boutons de la manette branchée, ou null s'il n'y en a pas. */
export function useManette(): Record<Bouton, string> | null {
  const lis = () => { const g = active(); return g ? (/054c|playstation|dualsense|dualshock|wireless controller/i.test(g.id) ? 'ps' : 'xbox') : ''; }; const [m, setM] = useState(lis);
  useEffect(() => { const on = () => setM(lis()); window.addEventListener('gamepadconnected', on); window.addEventListener('gamepaddisconnected', on); return () => { window.removeEventListener('gamepadconnected', on); window.removeEventListener('gamepaddisconnected', on); }; }, []);
  const noms = (l: string) => Object.fromEntries(l.split(' ').map((n, i) => [CRANS[i], n])) as Record<Bouton, string>;
  return m ? noms(m === 'ps' ? '✕ ○ □ △ L1 R1 L2 R2 Create Options L3 R3 ↑ ↓ ← →' : 'A B X Y LB RB LT RT View Menu LS RS ↑ ↓ ← →') : null;
}
/** Appelle `fn` à chaque image tant qu'une manette est branchée. */
export function useLecteur(on: boolean, fn: (g: Lecture, dt: number) => void) {
  const f = useRef(fn); f.current = fn; const m = !!useManette();
  useEffect(() => { if (!on || !m) return; const lis = lecteur(); let raf = 0; let last = performance.now(); const tour = (t: number) => { raf = requestAnimationFrame(tour); const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; const g = lis(); if (g) f.current(g, dt); }; raf = requestAnimationFrame(tour); return () => cancelAnimationFrame(raf); }, [on, m]);
}
