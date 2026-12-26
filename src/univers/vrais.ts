import { L } from '../lib/i18n';

/** Un endroit d'un site réel, en mètres vers l'est et vers le nord depuis le point d'atterrissage. `regard` : ce qu'on vise en arrivant, en degrés depuis le nord, vers l'est. */
export interface Endroit { nom: string; e: number; n: number; regard: number; dit: string }
/** Les sites dont le relief vient des mesures des sondes. */
export interface Vrai { id: string; monde: string; nom: string; court: string; /** Machines du monde présentes ici. */ machines: number[]; dit: string; source: string; lieux: Endroit[] }
export const VRAIS: Vrai[] = [
  { id: 'jezero', monde: 'mars', nom: L('Cratère Jezero', 'Jezero crater'), court: 'Perseverance', machines: [], source: L('Relief : Mars Reconnaissance Orbiter, NASA et USGS, un point tous les 20 mètres.', 'Relief: Mars Reconnaissance Orbiter, NASA and USGS, one point every 20 metres.'),
    dit: L('Un lac remplissait ce cratère il y a plus de 3,5 milliards d’années. Une rivière y a construit un delta, et Perseverance y cherche des traces de vie depuis février 2021.', 'A lake filled this crater more than 3.5 billion years ago. A river built a delta here, and Perseverance has been looking for traces of life since February 2021.'),
    lieux: [
      { nom: L('Atterrissage Octavia-Butler', 'Octavia E. Butler Landing'), e: 0, n: 0, regard: 300, dit: L('Perseverance s’est posé ici le 18 février 2021. La NASA a donné au lieu le nom d’une romancière de science-fiction.', 'Perseverance landed here on 18 February 2021. NASA named the spot after a science-fiction novelist.') },
      { nom: L('Front du delta', 'Delta front'), e: -1240, n: 1130, regard: 315, dit: L('Cette pente de 80 mètres est le bord de l’ancien delta : du sable et de la boue déposés par une rivière dans un lac.', 'This 80-metre slope is the edge of the ancient delta: sand and mud laid down by a river in a lake.') },
      { nom: 'Kodiak', e: -2010, n: -260, regard: 268, dit: L('Une butte isolée, dernier morceau d’un delta que le vent a rongé. Ses couches inclinées ont prouvé qu’il y avait bien un lac.', 'A lone butte, the last piece of a delta worn away by the wind. Its tilted layers proved there really was a lake.') },
    ] },
  { id: 'gale', monde: 'mars', nom: L('Cratère Gale', 'Gale crater'), court: 'Curiosity', machines: [0], source: L('Relief : Mars Reconnaissance Orbiter, NASA et USGS, un point tous les 16 mètres.', 'Relief: Mars Reconnaissance Orbiter, NASA and USGS, one point every 16 metres.'),
    dit: L('Curiosity s’est posé dans ce cratère de 154 km le 6 août 2012. Au sud, le mont Sharp s’élève à plus de cinq kilomètres : chaque couche raconte une époque de Mars.', 'Curiosity landed in this 154 km crater on 6 August 2012. To the south, Mount Sharp rises more than five kilometres: every layer tells of an age of Mars.'),
    lieux: [
      { nom: L('Atterrissage Bradbury', 'Bradbury Landing'), e: 0, n: 0, regard: 150, dit: L('Curiosity est arrivé ici suspendu à des câbles, sous une grue volante. Il a roulé plus de 35 kilomètres depuis.', 'Curiosity arrived here hanging from cables beneath a flying crane. It has driven more than 35 kilometres since.') },
      { nom: L('Baie de Yellowknife', 'Yellowknife Bay'), e: 440, n: 20, regard: 90, dit: L('Le premier trou foré sur une autre planète, en février 2013, dans la boue d’un ancien lac.', 'The first hole ever drilled on another planet, in February 2013, in the mud of an ancient lake.') },
    ] },
  { id: 'taurus', monde: 'lune', nom: L('Vallée de Taurus-Littrow', 'Taurus-Littrow valley'), court: 'Apollo 17', machines: [0, 1], source: L('Relief : caméra et altimètre de LRO, NASA, un point tous les 15 mètres dans la vallée, tous les 118 mètres au-delà.', 'Relief: LRO camera and altimeter, NASA, one point every 15 metres in the valley, every 118 metres beyond.'),
    dit: L('Le vrai fond de vallée où Eugene Cernan et Harrison Schmitt ont passé trois jours en décembre 1972. Le massif Nord et le massif Sud dépassent la vallée de plus de deux kilomètres : elle est plus profonde que le Grand Canyon.', 'The real valley floor where Eugene Cernan and Harrison Schmitt spent three days in December 1972. The North and South Massifs rise more than two kilometres above it: the valley is deeper than the Grand Canyon.'),
    lieux: [
      { nom: L('Module d’Apollo 17', 'Apollo 17 lander'), e: 0, n: 0, regard: 235, dit: L('Le module Challenger s’est posé ici le 11 décembre 1972. C’est la dernière fois que des humains ont marché sur la Lune.', 'The lander Challenger touched down here on 11 December 1972. It is the last time humans walked on the Moon.') },
    ] },
];
export const VRAI: Record<string, Vrai> = Object.fromEntries(VRAIS.map((v) => [v.id, v]));
