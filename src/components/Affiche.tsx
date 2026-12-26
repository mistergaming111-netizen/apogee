import { memo } from 'react';
import type { ModeKey } from '../lib/storage';
import { srcOf } from './Astro';
import type { Size } from '../lib/photos';

/** La photo de chaque jeu, et le point de l'image à garder quand elle est recadrée. */
const SHOT: Record<ModeKey, [string, string?]> = {
  galaxie: ['carene'], expedition: ['newhorizons', '60% 50%'], fusee: ['vab', '50% 40%'], base: ['rover', '55% 60%'], constellations: ['neowise', '50% 60%'],
  mystere: ['helice'], grosplan: ['europe', '30% 40%'], hublot: ['leverterre'], indices: ['vlt', '50% 70%'], sonar: ['arecibo'], figures: ['pleiades'], quelciel: ['gale'], intrus: ['io', '30% 50%'], paires: ['antennes'],
  vraifou: ['neptune', '20% 50%'], frise: ['apollo11'], quisuisje: ['gagarine', '50% 20%'], annee: ['sts1'], ombres: ['soyouz2'], avant: ['skylab'],
  fusion: ['sdo'], comete: ['tchouri'], debris: ['terre', '20% 40%'], etages: ['saturnv', '50% 30%'], mot: ['disque'], bouclier: ['dart'],
  alunissage: ['lem'], asteroides: ['bennu'], orbite: ['cassini'], amarrage: ['dragon'], horizon: ['gaia'], houston: ['controle'], meteores: ['perseides'],
  plusgrand: ['jupiter', '50% 70%'], rangement: ['andromede'], louche: ['hudf'], balance: ['apollo17'], trajets: ['pluton', '30% 60%'], bataille: ['etacarinae'], course: ['falcon9'], vertige: ['webbdeep'], rover: ['jeep'], helico: ['ingenuity'], descente: ['gale'], sortie: ['iss', '50% 40%'], cockpit: ['armstrong', '50% 25%'], impact: ['mimas'], froles: ['bennu'], enquete: ['gale'], eclipse: ['soleil'], andromede: ['andromede'], gravite: ['souris'], etoile: ['wr124'], soir: ['voielactee'], station: ['iss'],
} as Record<ModeKey, [string, string?]>;
export const shotOf = (k: ModeKey) => SHOT[k]?.[0] ?? 'carene';
export const Scene = memo(function Scene({ k, className = '', size = 500 }: { k: ModeKey; className?: string; size?: Size }) {
  const [id, at] = SHOT[k] ?? ['carene'];
  return <img src={srcOf(id, size)} alt="" loading="lazy" decoding="async" className={`bg-tole-2 object-cover ${className}`} style={{ objectPosition: at }} onError={(e) => { e.currentTarget.style.opacity = '0'; }} />;
});
