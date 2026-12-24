import { MODE } from '../data/modes';
import { freePack, packs } from './album';
import { ZONES, zoneOf } from './astres';
import { bossReady, fight, foe } from './boss';
import { cost, gen, lv, MAX, PARTS, pieces, power } from './fusee';
import { L } from './i18n';
import { CONTEST, MEDALS, medal } from './medailles';
import { probesReady } from './sondes';
import { eclats, rank, read, statOf, todayTasks } from './storage';
import { num } from './unites';
import { zoneDone, zoneOpen } from './voyage';

export interface Goal { text: string; ratio: number; to: string }
/** Ce qui est tout proche, du plus avancé au moins avancé. */
export function goals(): Goal[] {
  const out: Goal[] = [];
  const add = (text: string, ratio: number, to: string) => ratio < 1 && out.push({ text, ratio: Math.max(0.04, ratio), to });
  const [l, p, w] = [lv(), pieces(), power()];
  const near = PARTS.map((x, i) => ({ x, i, c: cost(l[i]) })).filter((q) => l[q.i] < MAX).map((q) => ({ ...q, k: (Math.min(1, p[q.i] / q.c.parts) + Math.min(1, eclats() / q.c.eclats)) / 2 })).sort((a, b) => b.k - a.k)[0];
  if (near) { const miss = near.c.parts - p[near.i]; const low = near.c.eclats - eclats(); if (miss > 0) add(L(`Encore ${miss} ${miss > 1 ? 'pièces' : 'pièce'} pour améliorer : ${near.x.name.toLowerCase()}`, `${miss} more ${miss > 1 ? 'parts' : 'part'} to upgrade: ${near.x.name.toLowerCase()}`), near.k, 'fusee'); else if (low > 0) add(L(`Encore ${low} éclats pour améliorer : ${near.x.name.toLowerCase()}`, `${low} more sparks to upgrade: ${near.x.name.toLowerCase()}`), near.k, 'fusee'); else out.push({ text: L(`Une amélioration t’attend : ${near.x.name.toLowerCase()}`, `An upgrade is waiting: ${near.x.name.toLowerCase()}`), ratio: 1, to: 'fusee' }); }
  const z = ZONES.findIndex((q) => q.need > w);
  if (z > 0 && !gen()) { const from = ZONES[z - 1].need; add(L(`Encore ${ZONES[z].need - w} de puissance pour ouvrir « ${ZONES[z].name} »`, `${ZONES[z].need - w} more power to open “${ZONES[z].name}”`), (w - from) / (ZONES[z].need - from), 'fusee'); }
  const region = ZONES.map((q, i) => ({ q, n: zoneDone(i), t: zoneOf(i).length, i })).filter((q) => zoneOpen(q.i) && q.n < q.t).sort((a, b) => b.n / b.t - a.n / a.t)[0];
  if (region) { const n = region.t - region.n; add(L(`Encore ${n} ${n > 1 ? 'astres' : 'astre'} dans « ${region.q.name} »`, `${n} more ${n > 1 ? 'objects' : 'object'} in “${region.q.name}”`), region.n / region.t, 'voyage'); }
  const con = Object.keys(read<Record<string, number>>('con', {})).length;
  const mark = [1, 5, 13, 25, 44, 60, 88].find((x) => x > con);
  if (mark) add(L(`Encore ${mark - con} ${mark - con > 1 ? 'constellations' : 'constellation'} pour arriver à ${mark}`, `${mark - con} more ${mark - con > 1 ? 'constellations' : 'constellation'} to reach ${mark}`), con / mark, 'constellations');
  const due = todayTasks().filter((t) => !t.paid && t.got >= t.goal);
  const sum = due.reduce((n, t) => n + t.pay, 0);
  if (due.length) out.push({ text: due.length > 1 ? L(`${due.length} missions finies, ${sum} éclats à prendre`, `${due.length} missions done, ${sum} sparks to collect`) : L(`Mission finie, ${sum} éclats à prendre`, `Mission done, ${sum} sparks to collect`), ratio: 1, to: 'controle' });
  for (const t of todayTasks()) if (!t.paid && t.got < t.goal) { if (t.got) add(`${t.text} (${t.got}/${t.goal})`, t.got / t.goal, 'controle'); }
  const f = fight();
  if (bossReady()) out.push({ text: L('Campagne d’observation : ta récompense est prête', 'Observing campaign: your reward is ready'), ratio: 1, to: '' });
  else if (!f.done && f.hit > f.hp * 0.3) add(L(`Encore ${num(f.hp - f.hit)} relevés sur ${foe().name}`, `${num(f.hp - f.hit)} more readings on ${foe().name}`), f.hit / f.hp, '');
  if (freePack() || packs()) out.push({ text: packs() + Number(freePack()) > 1 ? L(`${packs() + Number(freePack())} paquets de vignettes à ouvrir`, `${packs() + Number(freePack())} sticker packs to open`) : L('Un paquet de vignettes à ouvrir', 'A sticker pack to open'), ratio: 1, to: 'album' });
  if (probesReady()) out.push({ text: L('Une sonde est rentrée', 'A probe is home'), ratio: 1, to: 'sondes' });
  const m = CONTEST.map((k) => ({ k, w: statOf(k).won, next: MEDALS[medal(k)] })).filter((q) => q.next && q.w).sort((a, b) => b.w / b.next.at - a.w / a.next.at)[0];
  if (m) { const n = m.next.at - m.w; add(L(`Encore ${n} ${n > 1 ? 'victoires' : 'victoire'} pour ${m.next.fr} : ${MODE[m.k].name}`, `${n} more ${n > 1 ? 'wins' : 'win'} for a ${m.next.name} medal: ${MODE[m.k].name}`), m.w / m.next.at, MODE[m.k].route); }
  const r = rank();
  if (r.to) add(L(`Encore ${r.to - r.score} points avant le rang suivant`, `${r.to - r.score} points to the next rank`), (r.score - r.from) / (r.to - r.from), 'succes');
  return out.sort((a, b) => b.ratio - a.ratio);
}
/** Cadeaux de la série de jours. */
export const GIFTS: Record<number, { name: string; eclats: number; parts: number }> = {
  3: { name: L('80 éclats et 3 pièces', '80 sparks and 3 parts'), eclats: 80, parts: 3 },
  7: { name: L('200 éclats et 6 pièces', '200 sparks and 6 parts'), eclats: 200, parts: 6 },
  30: { name: L('1 000 éclats et 15 pièces', '1,000 sparks and 15 parts'), eclats: 1000, parts: 15 },
};
