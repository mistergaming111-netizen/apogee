import { ASTRE, ASTRES, ZONES, zoneOf, type Astre } from './astres';
import { givePieces } from './fusee';
import { L } from './i18n';
import { todayKey } from './random';
import { addEclats, read, spend, unlock, write } from './storage';

/** L'album : une vignette par astre, quatre raretés, et une version dorée de chacune. */
export type Rare = 0 | 1 | 2 | 3;
export const RARES: { name: string; many: string; color: string; ink: string; dust: number; craft: number; odds: number }[] = [
  { name: L('Commune', 'Common'), many: L('communes', 'common'), color: '#9fb8b4', ink: '#0a0e15', dust: 5, craft: 40, odds: 0.62 },
  { name: L('Rare', 'Rare'), many: L('rares', 'rare'), color: '#2f8fc4', ink: '#e9eef5', dust: 12, craft: 100, odds: 0.26 },
  { name: L('Épique', 'Epic'), many: L('épiques', 'epic'), color: '#a4479c', ink: '#e9eef5', dust: 30, craft: 240, odds: 0.095 },
  { name: L('Légendaire', 'Legendary'), many: L('légendaires', 'legendary'), color: '#ffb454', ink: '#0a0e15', dust: 90, craft: 600, odds: 0.025 },
];
const TOP = 'terre soleil saturne voyager betelgeuse diamant piliers ton618 fond laniakea andromede oumuamua'.split(' ');
const EPIC = 'lune mars jupiter titan pluton halley sirius stephenson tabby tatooine hoth trappist orion cheval helice sgra m87 cygnus magnetar boat onde hoag roue earendel jades iss halebopp borissov eros rdor s2 tcrb gaiabh3 gw170817 crabepulsar scox1 holm15 m16 tarentule tycho rhooph kepler22-b toi700-d wasp121-b lhs1140-b centaurusa antennes quintette momz14 croixeinstein'.split(' ');
const RARE = 'apophis venus io europe encelade neptune triton arrokoth eris oort proxima vega polaris antares etacarinae algol pegase verre fer glouton anneaux coton noire crabe chat boomerang rhum pleiades papillon omega phoenix gaia lgm vela toupie quasar sn1987 tourbillon sombrero voielactee bouvier attracteur gnz11 muraille psyche ceres kamooalewa yr4 itokawa ryugu didymos kleopatra phaethon hektor pan phoebe methone ariel quaoar gonggong chariklo atlas3i neowise2020 bernardinelli canopus capella spica deneb achernar vycma uyscuti wohg64 r136a1 wr104 wr140 hvs1 rrlyrae cepheide lagune trifide lyre halteres barnard68 falaises v838 coalsack hltau twhya cassiopeea keplersn sn1006 agcar maindieu hercule toucan westerlund1 terzan5 v404 grs1915 a0620 cygneatrou omegatrou j0529 uhz1 txs0506 bllac swiftj1644 geminga doublepulsar lgm1 veuvenoire j0901 sgr0526 gleamx phare circx1 j0337 xte1810 triangle petitnuage moulinet m83 oeilnoir souris tetard artifice condor perseamas boulet xdf df2 hanny malin1 herculea hd209458-b wasp39-b wasp17-b wasp193-b kepler78-b k2141-b gj367-b kepler37-b kepler62-f teegarden-b barnard-b wd1856-b ltt9779-b hr8799-e betapic-b eri51-b poltergeist-d'.split(' ');
export const rarity = (id: string): Rare => (TOP.includes(id) ? 3 : EPIC.includes(id) ? 2 : RARE.includes(id) ? 1 : 0);
export interface Owned { n: number; gold: boolean }
export const album = (): Record<string, Owned> => read('album', {});
export const dust = () => read('dust', 0);
export const packs = () => read('packs', 2);
export const givePack = (n = 1) => write('packs', packs() + n);
export const freePack = () => read('packday', '') !== todayKey();
export const PACK_PRICE = 90;
export const haveN = () => Object.keys(album()).length;
export const pageDone = (z: number) => { const a = album(); return zoneOf(z).filter((x) => a[x.id]).length; };
export function takeFree() { if (freePack()) { write('packday', todayKey()); givePack(); } }
export const buyPack = () => spend(PACK_PRICE) && (givePack(), true);
export interface Drawn { a: Astre; rare: Rare; gold: boolean; fresh: boolean; dust: number }
const draw = (floor: Rare): Rare => {
  let x = Math.random();
  for (let r = 3; r > floor; r--) if ((x -= RARES[r].odds) < 0) return r as Rare;
  return floor;
};
function check() {
  const a = album();
  const n = Object.keys(a).length;
  if (n >= 40) unlock('album40');
  if (n >= 96) unlock('album96');
  if (n >= ASTRES.length) unlock('albumall');
  if (Object.values(a).some((x) => x.gold)) unlock('gold1');
}
function own(a: Astre, gold: boolean): Drawn {
  const all = album();
  const old = all[a.id];
  const rare = rarity(a.id);
  const got = old && !(gold && !old.gold) ? RARES[rare].dust * (gold ? 3 : 1) : 0;
  write('album', { ...all, [a.id]: { n: (old?.n ?? 0) + 1, gold: gold || !!old?.gold } });
  if (got) write('dust', dust() + got);
  return { a, rare, gold, fresh: !old, dust: got };
}
/** Quatre vignettes, dont au moins une rare. Une épique ou mieux est garantie tous les huit paquets. */
export function openPack(): Drawn[] | null {
  if (packs() < 1) return null;
  write('packs', packs() - 1);
  const wait = read('pity', 0) + 1;
  const floors: Rare[] = [0, 0, 0, wait >= 8 ? 2 : 1];
  const out = floors.map((f) => {
    const r = draw(f);
    const list = ASTRES.filter((a) => rarity(a.id) === r);
    // Un petit coup de pouce : sur deux tirages, celui qui manque l'emporte.
    const [x, y] = [0, 1].map(() => list[Math.floor(Math.random() * list.length)]);
    return own(album()[x.id] ? y : x, Math.random() < 0.05);
  });
  write('pity', out.some((d) => d.rare >= 2) ? 0 : wait);
  if (out.some((d) => d.rare === 3)) unlock('leg1');
  check();
  return out.sort((a, b) => a.rare - b.rare);
}
export function craft(id: string): boolean {
  const c = RARES[rarity(id)].craft;
  if (album()[id] || dust() < c) return false;
  write('dust', dust() - c);
  own(ASTRE[id], false);
  check();
  return true;
}
/** Page complète : un cadeau à prendre, une seule fois. */
export const pagesTaken = (): number[] => read('pages', []);
export const pageReady = (z: number) => pageDone(z) >= zoneOf(z).length && !pagesTaken().includes(z);
export function takePage(z: number): string | null {
  if (!pageReady(z)) return null;
  write('pages', [...pagesTaken(), z]);
  addEclats(200 + z * 50);
  givePieces(4);
  return L(`${200 + z * 50} éclats et 4 pièces`, `${200 + z * 50} sparks and 4 parts`);
}
export const albumNews = () => packs() + Number(freePack()) + ZONES.filter((_, z) => pageReady(z)).length;
