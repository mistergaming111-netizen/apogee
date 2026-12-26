import { reel, essaie, fige, regle, type Reglages, type Vue } from './atelier';
import { CAISSES, dispo, ENGIN0, ENGINS, KITS, ORGANES, type Modele, type Monde, type Niveau, type Organe, type ReglageEngin } from './engins';
import { L } from './i18n';
import { eclats, read, spend, write } from './storage';
import { ANTENNES, BANDES, COUPES, DIODES, LUEURS, LUMIERES, MODULES, RUBANS, SACS, TENUE0, TOILES, VISIERES, type Tenue } from './tenues';

/** La boutique du garage : ce qui se vend, ce qui est acquis, ce qui est équipé. Elle ne connaît ni la 3D ni React. La monnaie est celle du jeu : les éclats. */
export type Groupe = 'engins' | 'organes' | 'peintures' | 'combinaison';
export type Statut = /** Trop cher, ou le niveau d'avant manque. */ 'verrouille' | 'achetable' | 'acquis' | 'equipe';
export interface Article {
  /** Unique dans la page. */ id: string; /** Ce qu'on achète : deux articles peuvent partager le même achat, comme une couleur pour la toile et pour le casque. */ cle: string; nom: string; dit?: string; groupe: Groupe; /** Ce que la caméra doit montrer. */ vue: Exclude<Vue, ''>; /** Pastille de couleur. */ c?: string; /** Il faut d'abord posséder ceci. */ avant?: string;
  mets: (r: Reglages) => Partial<Reglages>; porte: (r: Reglages) => boolean; /** Se retire : un module, par exemple. */ ote?: (r: Reglages) => Partial<Reglages>;
}
const un = (l: Record<string, Record<string, number>>) => Object.fromEntries(Object.entries(l).flatMap(([f, o]) => Object.entries(o).map(([k, n]) => [`${f}:${k}`, n])));
/** Prix en éclats. Ce qui n'est pas dans la liste est offert. */
const PRIX: Record<string, number> = {
  ...un({
    coupe: { legere: 120, lourde: 150, exo: 220, vanguard: 250 }, toile: { orange: 30, bleu: 30, gris: 30, kaki: 30, sable: 40, rouge: 40, titane: 50, carbone: 50, violet: 60 }, visiere: { sombre: 40, argent: 50, cuivre: 60, irise: 110, violet: 120 },
    lueur: { chaud: 20, ambre: 25, bleu: 25, vert: 25, violet: 25, rouge: 25, cyan: 40 }, ruban: { bleu: 15, orange: 15, jaune: 15, noir: 15, blanc: 15 }, bande: { double: 25, laterale: 25, chevrons: 40 }, lumiere: { bras: 40, contour: 70, pulse: 90 }, dos: { compact: 60, double: 110 }, antenne: { fouet: 40, parabole: 90 }, module: { jetpack: 150, lampes: 60, balise: 50 },
    peinture: { blanc: 40, orange: 40, bleu: 40, rouge: 40, sable: 40, violet: 60, titane: 70, carbone: 90, or: 120 }, kit: { radiateurs: 110, expedition: 130 },
  }),
  ...Object.fromEntries(ENGINS.map((e) => [`engin:${e.id}`, e.prix])),
};
const NIVEAUX: Record<Organe, [number, number]> = { moteur: [110, 260], boost: [90, 220], pneus: [90, 210], lampes: [60, 150] };
const cleNiveau = (o: Organe, m: Modele, n: number) => `${o}:${m}:${n}`;
export function prix(cle: string): number { const [o, , n] = cle.split(':'); return n && o in NIVEAUX ? (NIVEAUX[o as Organe][Number(n) - 2] ?? 0) : (PRIX[cle] ?? 0); }

/** Tout ce que porte un réglage, sous forme d'achats. */
function portes(r: Reglages): string[] {
  const t = r.tenue; const l = [`coupe:${t.coupe}`, `toile:${t.toile}`, `toile:${t.second}`, `visiere:${t.visiere}`, `lueur:${t.led}`, `ruban:${t.ruban}`, `bande:${t.bande}`, `lumiere:${t.lumiere}`, `dos:${t.dos}`, `antenne:${t.antenne}`, ...MODULES.filter((m) => t[m.id]).map((m) => `module:${m.id}`), `engin:${r.garage.lune}`, `engin:${r.garage.mars}`];
  for (const [m, e] of Object.entries(r.engins) as [Modele, ReglageEngin][]) { l.push(`peinture:${e.caisse}`, `peinture:${e.chassis}`, `lueur:${e.phares}`, `kit:${e.kit}`); for (const { id } of ORGANES) for (let n = 2; n <= e[id]; n++) l.push(cleNiveau(id, m, n)); }
  return [...new Set(l)].filter((k) => prix(k) > 0);
}
const CLE = 'atelier-achats';
/** Avant la boutique, tout était offert : ce que le joueur portait déjà lui reste acquis. */
const achats = new Set<string>(read<string[] | null>(CLE, null) ?? portes(reel()));
const garde = () => { try { write(CLE, [...achats]); } catch { /* mémoire refusée : l'achat vaut pour cette visite */ } };
if (read<string[] | null>(CLE, null) === null) garde();
export const possede = (cle: string) => prix(cle) === 0 || achats.has(cle);

/** Le statut d'un article, au vu des réglages enregistrés et de la bourse. */
export function statut(a: Article, r: Reglages = reel()): Statut { if (possede(a.cle)) return a.porte(r) ? 'equipe' : 'acquis'; return (a.avant && !possede(a.avant)) || eclats() < prix(a.cle) ? 'verrouille' : 'achetable'; }
/** Met un article déjà acquis. */
export function equipe(a: Article) { if (!possede(a.cle)) return false; const r = reel(); fige(); regle(a.ote && a.porte(r) ? a.ote(r) : a.mets(r)); return true; }
/** Achète et met tout de suite. Rend faux si la bourse ne suffit pas ou si un niveau manque. */
export function achete(a: Article): boolean { if (possede(a.cle)) return equipe(a); if ((a.avant && !possede(a.avant)) || !spend(prix(a.cle))) return false; achats.add(a.cle); garde(); fige(); regle(a.mets(reel())); return true; }
/** Montre un article sans l'acheter ni l'enregistrer. */
export const apercu = (a: Article | null) => (a ? essaie(a.mets(reel())) : fige());

const surTenue = (v: Partial<Tenue>) => (r: Reglages): Partial<Reglages> => ({ tenue: { ...r.tenue, ...v } });
const surEngin = (m: Modele, v: Partial<ReglageEngin>) => (r: Reglages): Partial<Reglages> => ({ engins: { ...r.engins, [m]: { ...r.engins[m], ...v } } });
const simple = <K extends keyof Tenue>(champ: K, famille: string, l: { id: string; nom: string; dit?: string; c?: string }[]): Article[] => l.map((n) => ({ id: `${champ}:${n.id}`, cle: `${famille}:${n.id}`, nom: n.nom, dit: n.dit, c: n.c, groupe: 'combinaison', vue: champ === 'dos' || champ === 'antenne' ? 'dos' : 'moi', mets: surTenue({ [champ]: n.id } as Partial<Tenue>), porte: (r) => r.tenue[champ] === n.id }));
export const TENUE: Record<'coupe' | 'toile' | 'second' | 'visiere' | 'led' | 'ruban' | 'bande' | 'lumiere' | 'dos' | 'antenne', Article[]> = {
  coupe: simple('coupe', 'coupe', COUPES), toile: simple('toile', 'toile', TOILES), second: simple('second', 'toile', TOILES), visiere: simple('visiere', 'visiere', VISIERES), led: simple('led', 'lueur', DIODES), ruban: simple('ruban', 'ruban', RUBANS), bande: simple('bande', 'bande', BANDES), lumiere: simple('lumiere', 'lumiere', LUMIERES), dos: simple('dos', 'dos', SACS), antenne: simple('antenne', 'antenne', ANTENNES),
};
export const ACCESSOIRES: Article[] = MODULES.map((m) => ({ id: `module:${m.id}`, cle: `module:${m.id}`, nom: m.nom, groupe: 'combinaison', vue: m.id === 'lampes' ? 'moi' : 'dos', mets: surTenue({ [m.id]: true }), ote: surTenue({ [m.id]: false }), porte: (r) => r.tenue[m.id] }));
export const parc = (monde: Monde): Article[] => dispo(monde).map((e) => ({ id: `engin:${e.id}`, cle: `engin:${e.id}`, nom: e.nom, dit: e.dit, groupe: 'engins', vue: 'engin', mets: (r) => ({ garage: { ...r.garage, [monde]: e.id } }), porte: (r) => r.garage[monde] === e.id }));
const peinture = (m: Modele, champ: 'caisse' | 'chassis'): Article[] => CAISSES.map((n) => ({ id: `${champ}:${n.id}`, cle: `peinture:${n.id}`, nom: n.nom, c: n.c, groupe: 'peintures', vue: 'engin', mets: surEngin(m, { [champ]: n.id }), porte: (r) => r.engins[m][champ] === n.id }));
/** Ce qui s'achète pour un engin précis. */
export const pourEngin = (m: Modele) => ({
  caisse: peinture(m, 'caisse'), chassis: peinture(m, 'chassis'),
  phares: LUEURS.map((n): Article => ({ id: `phares:${n.id}`, cle: `lueur:${n.id}`, nom: n.nom, c: n.c, groupe: 'peintures', vue: 'engin', mets: surEngin(m, { phares: n.id }), porte: (r) => r.engins[m].phares === n.id })),
  kit: KITS.map((n): Article => ({ id: `kit:${n.id}`, cle: `kit:${n.id}`, nom: n.nom, dit: n.dit, groupe: 'organes', vue: 'engin', mets: surEngin(m, { kit: n.id }), porte: (r) => r.engins[m].kit === n.id })),
  organes: ORGANES.map((o) => ({ ...o, niveaux: ([1, 2, 3] as Niveau[]).map((n): Article => ({ id: `${o.id}:${n}`, cle: n > 1 ? cleNiveau(o.id, m, n) : `${o.id}:serie`, avant: n > 2 ? cleNiveau(o.id, m, n - 1) : undefined, nom: `${o.nom}, ${L('niveau', 'level')} ${n}`, dit: o.dit[n - 1], groupe: 'organes', vue: o.id === 'moteur' || o.id === 'boost' ? 'arriere' : 'engin', mets: surEngin(m, { [o.id]: n }), porte: (r) => r.engins[m][o.id] === n })) })),
});
/** Tout ce que la boutique propose : une ligne par achat, sans doublon ni article offert. */
export function rayon(monde: Monde, m: Modele, g: Groupe): Article[] {
  const e = pourEngin(m); const l = g === 'engins' ? parc(monde).filter((a) => a.id !== 'engin:curiosity') : g === 'organes' ? [...e.organes.flatMap((o) => o.niveaux), ...e.kit] : g === 'peintures' ? [...e.caisse, ...e.phares] : [...TENUE.coupe, ...ACCESSOIRES, ...TENUE.visiere, ...TENUE.dos, ...TENUE.antenne, ...TENUE.toile, ...TENUE.lumiere, ...TENUE.bande, ...TENUE.ruban];
  return g === 'engins' ? l : l.filter((a) => prix(a.cle) > 0);
}
/** Une tenue au hasard, parmi ce qui est acquis. */
export function hasard() { const v = {} as Record<string, unknown>; for (const [champ, l] of Object.entries(TENUE)) { const libres = l.filter((a) => possede(a.cle)); v[champ] = libres[Math.floor(Math.random() * libres.length)].id.split(':')[1]; } for (const a of ACCESSOIRES) v[a.id.split(':')[1]] = possede(a.cle) && Math.random() < 0.5; fige(); regle({ tenue: { ...reel().tenue, ...(v as Partial<Tenue>) } }); }
/** Remet les choix de départ. Les achats restent acquis. */
export const zeroTenue = () => { fige(); regle({ tenue: TENUE0 }); };
export const zeroEngin = (m: Modele) => { fige(); regle(surEngin(m, ENGIN0)(reel())); };
