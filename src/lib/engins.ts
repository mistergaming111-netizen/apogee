import type { Fiche } from './conduite';
import { L } from './i18n';
import type { Nuance, Option } from './tenues';

/** Le parc d'engins : noms, caractères et réglages. Des données seulement, sans 3D ni interface. */
export type Monde = 'lune' | 'mars';
export type Modele = 'lrv' | 'buggy' | 'mule' | 'intercepteur' | 'chenille' | 'curiosity';
export type Niveau = 1 | 2 | 3;
export type Organe = 'moteur' | 'boost' | 'pneus' | 'lampes';
export type Kit = 'serie' | 'expedition' | 'radiateurs';
export interface EnginDit { id: Modele; nom: string; /** Au milieu d'une phrase : « rappeler la jeep ». */ le: string; dit: string; prix: number; /** De 0 à 10, pour comparer d'un coup d'œil. */ notes: { vitesse: number; reprise: number; prise: number; confort: number } }
/** Les cinq engins du garage. */
export const ENGINS: EnginDit[] = [
  { id: 'lrv', nom: L('Rover LRV', 'LRV rover'), le: L('la jeep', 'the rover'), dit: L('La jeep d’Apollo 17, roues en maille d’acier. Équilibrée, elle passe partout sans surprise.', 'The Apollo 17 rover, with woven steel wheels. Balanced and predictable everywhere.'), prix: 0, notes: { vitesse: 5, reprise: 5, prise: 6, confort: 6 } },
  { id: 'buggy', nom: L('Buggy Dune', 'Dune buggy'), le: L('le buggy', 'the buggy'), dit: L('Cage de tubes et longs amortisseurs. Vif, il glisse et se rattrape. Les très gros chocs le déséquilibrent.', 'Tube cage and long shock absorbers. Lively, it slides and recovers. Very big hits upset it.'), prix: 260, notes: { vitesse: 8, reprise: 8, prise: 5, confort: 5 } },
  { id: 'mule', nom: L('Mule Cargo 6x6', 'Cargo Mule 6x6'), le: L('la mule', 'the mule'), dit: L('Six roues motrices et un plateau chargé. Lourde, haute sur pattes, elle grimpe là où les autres calent.', 'Six driven wheels and a loaded bed. Heavy and tall, it climbs where the others stall.'), prix: 340, notes: { vitesse: 5, reprise: 4, prise: 8, confort: 8 } },
  { id: 'intercepteur', nom: L('Intercepteur Éclaireur', 'Scout Interceptor'), le: L('l’intercepteur', 'the interceptor'), dit: L('Bas, large et léger, coque en carbone. Le plus rapide, avec les phares les plus puissants.', 'Low, wide and light, with a carbon shell. The fastest, with the strongest headlights.'), prix: 480, notes: { vitesse: 10, reprise: 10, prise: 7, confort: 4 } },
  { id: 'chenille', nom: L('Foreuse à chenilles', 'Tracked drill'), le: L('la foreuse', 'the drill'), dit: L('Deux chenilles et un mât de forage. Très lente, elle ne lâche jamais le régolithe, même en forte pente.', 'Two tracks and a drill mast. Very slow, it never lets go of the regolith, even on steep slopes.'), prix: 420, notes: { vitesse: 2, reprise: 3, prise: 10, confort: 10 } },
];
/** Sur Mars, le rover de la vraie mission reste disponible, en plus du garage. */
export const CURIOSITY: EnginDit = { id: 'curiosity', nom: 'Curiosity', le: 'Curiosity', dit: L('Le rover de la vraie mission, sur Mars depuis 2012. Le temps y passe soixante fois plus vite.', 'The rover from the real mission, on Mars since 2012. Time runs sixty times faster.'), prix: 0, notes: { vitesse: 2, reprise: 2, prise: 7, confort: 7 } };
export const DEPART: Record<Monde, Modele> = { lune: 'lrv', mars: 'curiosity' };
export const dispo = (m: Monde) => (m === 'mars' ? [CURIOSITY, ...ENGINS] : ENGINS);
export const enginDit = (id: Modele) => ENGINS.find((e) => e.id === id) ?? CURIOSITY;
/** De combien le temps est accéléré : le vrai Curiosity roule à 4,2 cm/s. */
export const accelere = (id: Modele) => (id === 'curiosity' ? 60 : 1);

/** « origine » garde les couleurs de l'engin. */
export const CAISSES: Nuance[] = [
  { id: 'origine', nom: L('Couleurs d’origine', 'Original colours'), c: '' }, { id: 'blanc', nom: L('Blanc thermique', 'Thermal white'), c: '#e4e5e3', m: 0 }, { id: 'or', nom: L('Or Kapton', 'Kapton gold'), c: '#d9a441', m: 1 }, { id: 'orange', nom: L('Orange sécurité', 'Safety orange'), c: '#cf5a1c', m: 0 },
  { id: 'titane', nom: L('Titane brossé', 'Brushed titanium'), c: '#7b8189', m: 3 }, { id: 'carbone', nom: L('Carbone mat', 'Matte carbon'), c: '#2a2d32', m: 13 }, { id: 'violet', nom: L('Violet', 'Violet'), c: '#6a4fbd', m: 0 }, { id: 'bleu', nom: L('Bleu mission', 'Mission blue'), c: '#27518f', m: 0 }, { id: 'rouge', nom: L('Rouge secours', 'Rescue red'), c: '#a9252a', m: 0 }, { id: 'sable', nom: L('Sable martien', 'Martian sand'), c: '#b98a5e', m: 0 },
];
export const KITS: Option<Kit>[] = [
  { id: 'serie', nom: L('De série', 'Standard') }, { id: 'expedition', nom: L('Expédition', 'Expedition'), dit: L('Galerie, caisses de matériel et réserves d’eau.', 'Rack, equipment cases and water tanks.') }, { id: 'radiateurs', nom: L('Radiateurs', 'Radiators'), dit: L('Panneaux qui évacuent la chaleur : sans air, elle ne part que par rayonnement.', 'Panels that shed heat: without air, it can only leave by radiation.') },
];
export const ORGANES: { id: Organe; nom: string; dit: [string, string, string] }[] = [
  { id: 'moteur', nom: L('Moteur', 'Motor'), dit: [L('Bloc d’origine', 'Stock block'), L('Double bobinage, échappées de chaleur', 'Twin windings, heat vents'), L('Turbine en carbone, collecteurs dorés', 'Carbon turbine, golden manifolds')] },
  { id: 'boost', nom: L('Boost', 'Boost'), dit: [L('Deux petites tuyères', 'Two small nozzles'), L('Tuyères larges et réservoirs', 'Wide nozzles and tanks'), L('Quatre tuyères cerclées de LED', 'Four nozzles ringed with LEDs')] },
  { id: 'pneus', nom: L('Roues et suspension', 'Wheels and suspension'), dit: [L('Monte d’origine', 'Stock fit'), L('Plus larges, crampons hauts', 'Wider, with taller lugs'), L('Très larges, crampons en titane, châssis relevé', 'Extra wide, titanium lugs, raised chassis')] },
  { id: 'lampes', nom: L('Phares', 'Headlights'), dit: [L('Un projecteur', 'One light'), L('Deux projecteurs', 'Two lights'), L('Rampe à LED et deux projecteurs', 'LED bar and two lights')] },
];
export interface ReglageEngin extends Record<Organe, Niveau> { caisse: string; chassis: string; /** Couleur des lampes. */ phares: string; kit: Kit }
export const ENGIN0: ReglageEngin = { caisse: 'origine', chassis: 'origine', phares: 'blanc', kit: 'serie', moteur: 1, boost: 1, pneus: 1, lampes: 1 };
/** Ce que change chaque niveau. */
export const EFFET = { moteur: [1, 1.35, 1.75], pointe: [1, 1.18, 1.38], prise: [1, 1.14, 1.28], portee: [1, 1.7, 2.7], /** Secondes de poussée. */ boost: [3, 4.5, 6.5], /** Force de la poussée. */ pousse: [1, 1.3, 1.6] };
/** La fiche d'un engin une fois ses niveaux appliqués. */
export function accorde(f: Fiche, r: ReglageEngin): Fiche {
  const [m, p] = [r.moteur - 1, r.pneus - 1]; const q = EFFET.prise[p];
  return { ...f, puissance: f.puissance * EFFET.moteur[m], pointe: f.pointe * EFFET.pointe[m], max: f.max && f.max * EFFET.pointe[m], mu: f.mu * q, traction: f.traction * q, franchit: f.franchit + 0.04 * p, rayon: f.rayon + GARDE[p].rayon, souple: f.souple * (1 + 0.06 * p), amorti: f.amorti * (1 + 0.12 * p) };
}
/** Ce que les roues et la suspension ajoutent, en mètres : rayon, et garde au sol en plus du rayon. */
export const GARDE = [{ rayon: 0, leve: 0, large: 1 }, { rayon: 0.02, leve: 0.03, large: 1.16 }, { rayon: 0.045, leve: 0.07, large: 1.34 }];
