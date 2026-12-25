import { useEffect, useRef, useState } from 'react';

/** Boucle d'animation. `fn` reçoit la durée écoulée en secondes, plafonnée si l'onglet dormait. */
export function useLoop(on: boolean, fn: (dt: number) => void) {
  const f = useRef(fn);
  f.current = fn;
  const [, draw] = useState(0);
  useEffect(() => {
    if (!on) return;
    let id = 0;
    let last = performance.now();
    const loop = (t: number) => {
      // Écran très rapide : une image sur deux suffit, et le reste de la page respire.
      if (t - last < 5.5 && t > last) { id = requestAnimationFrame(loop); return; }
      f.current(Math.min(0.05, Math.max(0, (t - last) / 1000)));
      last = t;
      draw((n) => n + 1);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [on]);
}
/** Touches maintenues : flèches du clavier et boutons à l'écran partagent le même registre. */
export function useHeld(on: boolean, map: Record<string, string>) {
  const held = useRef<Record<string, boolean>>({});
  const m = useRef(map);
  m.current = map;
  useEffect(() => {
    if (!on) return;
    const set = (v: boolean) => (e: KeyboardEvent) => { const k = m.current[e.code]; if (!k) return; e.preventDefault(); held.current[k] = v; };
    const [d, u, clear] = [set(true), set(false), () => (held.current = {})];
    window.addEventListener('keydown', d);
    window.addEventListener('keyup', u);
    window.addEventListener('blur', clear);
    return () => { window.removeEventListener('keydown', d); window.removeEventListener('keyup', u); window.removeEventListener('blur', clear); clear(); };
  }, [on]);
  return held;
}
