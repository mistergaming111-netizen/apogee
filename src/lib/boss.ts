import { MODE, type Group } from '../data/modes';
import { givePack } from './album';
import { on } from './equipage';
import { givePieces } from './fusee';
import { L } from './i18n';
import { addEclats, onResult, read, unlock, write } from './storage';

/** Le monstre de la semaine : toutes les parties l'affaiblissent, une famille de jeux deux fois plus. */
export const FOES: { astre: string; name: string; threat: string; weak: Group }[] = [
  { astre: 'ton618', name: 'TON 618', threat: L('Des dizaines de milliards de masses solaires, et un disque plus brillant que cent mille milliards de soleils.', 'Tens of billions of solar masses, and a disc brighter than a hundred trillion suns.'), weak: 'grandeurs' },
  { astre: 'magnetar', name: 'SGR 1806−20', threat: L('Un magnétar capable d’effacer ta carte bancaire à mi-chemin de la Lune.', 'A magnetar that could wipe your bank card from halfway to the Moon.'), weak: 'arcade' },
  { astre: 'apophis', name: 'Apophis', threat: L('340 mètres de roche qui frôleront vraiment la Terre le 13 avril 2029.', '340 metres of rock that really will skim past Earth on 13 April 2029.'), weak: 'adresse' },
  { astre: 'glouton', name: 'WASP-12 b', threat: L('Une planète que son étoile dévore. Il lui reste environ trois millions d’années.', 'A planet being eaten by its star. It has about three million years left.'), weak: 'astres' },
  { astre: 'boat', name: 'GRB 221009A', threat: L('Le flash le plus violent jamais mesuré. Il a secoué la haute atmosphère à deux milliards d’années-lumière.', 'The brightest flash ever recorded. It shook our upper atmosphere from two billion light-years away.'), weak: 'histoire' },
  { astre: 'etacarinae', name: L('Êta Carinae', 'Eta Carinae'), threat: L('Une étoile qui a déjà failli exploser au 19e siècle. Elle finira en supernova.', 'A star that nearly blew itself apart in the 19th century. It will end as a supernova.'), weak: 'arcade' },
  { astre: 'poltergeist', name: 'Poltergeist', threat: L('Un monde mort qui tourne autour d’un cadavre d’étoile, sous une pluie de radiations.', 'A dead world circling the corpse of a star, in a rain of radiation.'), weak: 'histoire' },
  { astre: 'soleil', name: L('Tempête solaire', 'Solar storm'), threat: L('En 1859, une tempête comme celle-ci a mis le feu au papier des bureaux de télégraphe.', 'In 1859 a storm like this one set the paper on fire in telegraph offices.'), weak: 'grandeurs' },
];
const monday = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const weekNo = () => { const m = monday(); return Math.round(Date.UTC(m.getFullYear(), m.getMonth(), m.getDate()) / 604_800_000); };
export const foe = () => FOES[weekNo() % FOES.length];
export const bossEnds = () => { const m = monday(); m.setDate(m.getDate() + 7); return Math.max(1, Math.ceil((m.getTime() - Date.now()) / 86_400_000)); };
/** Il devient plus coriace à chaque monstre déjà vaincu. */
export const beaten = () => read('beaten', 0);
interface Fight { hit: number; hp: number; half: boolean; done: boolean }
const key = () => `boss:${weekNo()}`;
export const fight = (): Fight => read(key(), { hit: 0, hp: Math.min(3000, 900 + beaten() * 250), half: false, done: false });
export let lastHit = { n: 0, weak: false };
onResult((r) => {
  const f = fight();
  lastHit = { n: 0, weak: false };
  if (f.done || f.hit >= f.hp) return;
  const weak = MODE[r.mode].group === foe().weak;
  const n = Math.round((r.points + (r.won ? 25 : 5)) * (weak ? 2 : 1) * (on('oppy') ? 1.25 : 1));
  lastHit = { n, weak };
  write(key(), { ...f, hit: Math.min(f.hp, f.hit + n) });
});
export const bossReady = () => { const f = fight(); return (f.hit >= f.hp && !f.done) || (f.hit >= f.hp / 2 && !f.half); };
/** Butin à mi-parcours, puis à la victoire. */
export function takeBoss(): string | null {
  const f = fight();
  if (!f.half && f.hit >= f.hp / 2) { write(key(), { ...f, half: true }); addEclats(120); givePack(); return L('120 éclats et un paquet de vignettes', '120 sparks and a sticker pack'); }
  if (!f.done && f.hit >= f.hp) {
    write(key(), { ...f, done: true });
    write('beaten', beaten() + 1);
    addEclats(400);
    givePieces(5);
    givePack(2);
    unlock('boss1');
    if (beaten() >= 4) unlock('boss4');
    return L('400 éclats, 5 pièces et 2 paquets de vignettes', '400 sparks, 5 parts and 2 sticker packs');
  }
  return null;
}
