import { ASTRES, ZONES, zoneOf, type Astre } from './astres';
import { gen, power } from './fusee';
import { levels, recordResult, unlock, write } from './storage';

export const zoneOpen = (z: number) => gen() > 0 || power() >= ZONES[z].need;
export const zoneDone = (z: number) => { const l = levels(); return zoneOf(z).filter((a) => l[a.id]).length; };
export const found = () => Object.keys(levels()).length;
export const farthest = () => ZONES.reduce((m, _, i) => (zoneOpen(i) ? i : m), 0);
/** Enregistre une escale : `ok` si au moins deux bonnes réponses sur trois. */
export function settle(a: Astre, level: number, right: number): { ok: boolean; points: number } {
  const ok = right >= 2;
  const points = ok ? 10 + level * 10 + (right === 3 ? 10 : 0) : 2;
  if (ok) {
    const l = { ...levels(), [a.id]: Math.max(level, levels()[a.id] ?? 0) };
    write('levels', l);
    const n = Object.keys(l).length;
    const gold = Object.values(l).filter((x) => x >= 3).length;
    unlock('trip1');
    if (n >= 25) unlock('trip25');
    if (n >= 64) unlock('trip64');
    if (n >= ASTRES.length) unlock('tripall');
    if (gold >= 10) unlock('gold10');
    if (gold >= 64) unlock('gold64');
    if (gold >= ASTRES.length) unlock('goldall');
    const full = ZONES.filter((_, z) => zoneOf(z).every((x) => l[x.id])).length;
    if (full >= 1) unlock('zone1');
    if (full >= 9) unlock('zone9');
    if (ASTRES.filter((x) => x.kind === 'planet').every((x) => l[x.id])) unlock('system');
    if (a.id === 'ton618') unlock('ton');
    if (a.id === 'fond') unlock('light');
  }
  recordResult({ mode: 'galaxie', daily: false, won: ok, points, found: ok ? [a.id] : [], mark: Object.keys(levels()).length });
  return { ok, points };
}
