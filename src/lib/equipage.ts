import { gen, power } from './fusee';
import { L } from './i18n';
import { read, spend, unlock, write } from './storage';

/** L'équipage : des pionniers qui ont tous vraiment volé. Chacun apporte un petit pouvoir. */
export type CrewId = 'mouches' | 'laika' | 'arabella' | 'ham' | 'felicette' | 'tortues' | 'belka' | 'cimon' | 'tardigrade' | 'oppy';
export const CREW: { id: CrewId; name: string; job: string; price: number; tale: string }[] = [
  { id: 'mouches', name: L('Les mouches de 1947', 'The flies of 1947'), job: L('+10 % d’éclats à chaque victoire', '+10% sparks on every win'), price: 100, tale: L('Des mouches des fruits, parties à bord d’une V2 en février 1947. Premiers animaux dans l’espace, et revenues vivantes en parachute.', 'Fruit flies that left on a V2 in February 1947. The first animals in space, and they came back alive by parachute.') },
  { id: 'laika', name: L('Laïka', 'Laika'), job: L('+25 éclats à la première victoire du jour, +1 pièce', '+25 sparks on the first win of the day, +1 part'), price: 220, tale: L('Une chienne errante de Moscou. En novembre 1957, elle est la première à faire le tour de la Terre. Son vaisseau n’était pas prévu pour revenir.', 'A stray from Moscow. In November 1957 she was the first to circle the Earth. Her craft was never meant to come back.') },
  { id: 'arabella', name: 'Arabella', job: L('un paquet de vignettes toutes les 4 victoires au lieu de 6', 'a sticker pack every 4 wins instead of 6'), price: 320, tale: L('Une araignée installée sur la station Skylab en 1973, sur une idée de lycéenne. Il lui a fallu quelques jours pour réussir une toile sans gravité.', 'A spider who lived on Skylab in 1973, a high-school student’s idea. It took her a few days to weave a proper web without gravity.') },
  { id: 'ham', name: 'Ham', job: L('+40 % d’éclats aux jeux d’adresse et d’arcade', '+40% sparks in skill and arcade games'), price: 380, tale: L('Un chimpanzé qui actionnait des leviers en plein vol, en janvier 1961, dix semaines avant Gagarine. À l’arrivée, on lui a offert une pomme.', 'A chimpanzee who worked levers in flight in January 1961, ten weeks before Gagarin. His reward on landing was an apple.') },
  { id: 'felicette', name: 'Félicette', job: L('les comètes dorées passent deux fois plus souvent', 'golden comets come by twice as often'), price: 450, tale: L('Une chatte de Paris, lancée depuis le Sahara en octobre 1963. Elle reste à ce jour le seul chat revenu de l’espace.', 'A Paris street cat launched from the Sahara in October 1963. To this day she is the only cat to have come back from space.') },
  { id: 'tortues', name: L('Les tortues de Zond 5', 'The Zond 5 tortoises'), job: L('les sondes rentrent 25 % plus vite', 'probes come home 25% sooner'), price: 520, tale: L('Deux tortues ont contourné la Lune en septembre 1968, trois mois avant les hommes d’Apollo 8. Elles sont rentrées affamées, mais en forme.', 'Two tortoises flew around the Moon in September 1968, three months before the crew of Apollo 8. They came back hungry but healthy.') },
  { id: 'belka', name: L('Belka et Strelka', 'Belka and Strelka'), job: L('+20 éclats par défi du jour gagné', '+20 sparks per daily challenge won'), price: 600, tale: L('Premières chiennes à revenir d’orbite, en août 1960. Un chiot de Strelka, Pouchinka, a été offert à la fille du président Kennedy.', 'The first dogs to return from orbit, in August 1960. One of Strelka’s puppies, Pushinka, was given to President Kennedy’s daughter.') },
  { id: 'cimon', name: 'CIMON', job: L('+30 % d’éclats aux quiz et aux devinettes', '+30% sparks in quizzes and guessing games'), price: 700, tale: L('Un robot de la taille d’un ballon, qui flotte et qui parle. Il a rejoint la Station spatiale en 2018 pour tenir compagnie à l’équipage.', 'A talking, floating robot the size of a ball. It joined the Space Station in 2018 to keep the crew company.') },
  { id: 'tardigrade', name: L('Le tardigrade', 'The tardigrade'), job: L('une défaite par jour ne casse pas ta série de victoires', 'one loss a day does not break your winning streak'), price: 900, tale: L('Un animal d’un demi-millimètre. En 2007, certains ont passé dix jours dans le vide, sans combinaison, et s’en sont remis.', 'An animal half a millimetre long. In 2007 some spent ten days in the vacuum without a suit, and recovered.') },
  { id: 'oppy', name: 'Opportunity', job: L('+25 % de dégâts contre le monstre de la semaine', '+25% damage against the monster of the week'), price: 1100, tale: L('Un robot martien prévu pour 90 jours. Il a roulé pendant presque quinze ans, et parcouru plus d’un marathon.', 'A Mars rover built to last 90 days. It drove for almost fifteen years and covered more than a marathon.') },
];
export const hired = (): CrewId[] => read<CrewId[]>('crew', []);
export const seats = () => 1 + Number(gen() > 0 || power() >= 12) + Number(gen() > 0 || power() >= 26);
/** À bord : les derniers choisis, dans la limite des sièges. */
export const aboard = (): CrewId[] => read<CrewId[]>('aboard', []).slice(-seats());
export const on = (id: CrewId) => aboard().includes(id);
export function toggle(id: CrewId) {
  const l = aboard();
  write('aboard', l.includes(id) ? l.filter((x) => x !== id) : [...l, id].slice(-seats()));
}
export function hire(id: CrewId): boolean {
  if (hired().includes(id) || !spend(CREW.find((c) => c.id === id)!.price)) return false;
  write('crew', [...hired(), id]);
  if (aboard().length < seats()) toggle(id);
  unlock('crew1');
  if (hired().length >= CREW.length) unlock('crewall');
  return true;
}
