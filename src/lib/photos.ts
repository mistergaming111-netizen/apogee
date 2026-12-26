import raw from '../data/photos.txt?raw';
import { L } from './i18n';

/** De vraies images, servies par Wikimedia Commons. Aucune copie dans le projet : seulement l'adresse, l'auteur et la licence. */
export interface Photo { id: string; path: string; w: number; h: number; who: string; lic: string; kind: 'r' | 'a' }
export const PHOTO: Record<string, Photo> = Object.fromEntries(raw.trim().split(/\r?\n/).map((l) => {
  const [id, path, w, h, who, lic, kind] = l.split('|');
  return [id, { id, path, w: +w, h: +h, who, lic, kind: kind as Photo['kind'] }];
}));
const BASE = 'https://upload.wikimedia.org/wikipedia/commons/';
/** Wikimedia ne sert que quelques largeurs toutes prêtes. */
export type Size = 250 | 330 | 500 | 960 | 1280 | 1920 | 3840;
export function photoUrl(id: string, size: Size = 500) {
  const p = PHOTO[id];
  const file = encodeURIComponent(p.path.slice(5)).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');
  const dir = p.path.slice(0, 5);
  const tif = /\.tiff?$/i.test(p.path);
  if (p.w <= size && !tif) return `${BASE}${dir}${file}`;
  return `${BASE}thumb/${dir}${file}/${tif ? 'lossy-page1-' : ''}${size}px-${file}${tif ? '.jpg' : ''}`;
}
export const pageOf = (p: Photo) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.path.slice(5))}`;
export const nature = (id: string) => (!PHOTO[id] ? L('Image calculée d’après les mesures', 'Image computed from measurements') : PHOTO[id].kind === 'a' ? L('Vue d’artiste', 'Artist’s impression') : L('Photo réelle', 'Real photograph'));

/** Centre et rayon du disque dans l'image, en fractions : tous les mondes ont ainsi le même cadrage. */
export const DISC: Record<string, [number, number, number]> = {
  terre: [0.498, 0.498, 0.441], lune: [0.498, 0.508, 0.414], soleil: [0.502, 0.503, 0.42], mercure: [0.497, 0.498, 0.455], venus: [0.488, 0.495, 0.42], mars: [0.502, 0.492, 0.42], ceres: [0.5, 0.497, 0.425], jupiter: [0.5, 0.498, 0.427], io: [0.498, 0.498, 0.435], europe: [0.504, 0.495, 0.456], ganymede: [0.505, 0.495, 0.441], callisto: [0.5, 0.498, 0.45], titan: [0.498, 0.498, 0.43], encelade: [0.51, 0.495, 0.416], mimas: [0.498, 0.505, 0.365], japet: [0.512, 0.497, 0.415], uranus: [0.498, 0.489, 0.42], miranda: [0.48, 0.514, 0.43], neptune: [0.495, 0.503, 0.424], pluton: [0.5, 0.491, 0.43], charon: [0.505, 0.471, 0.4], trappist: [0.491, 0.502, 0.33], psyche: [0.502, 0.488, 0.175], betelgeuse: [0.482, 0.505, 0.26], antares: [0.492, 0.486, 0.325], m87: [0.488, 0.482, 0.33], sgra: [0.485, 0.48, 0.4],
};
/** Images calculées une fois pour toutes par tools/rendu.ts, et rangées dans public/rendu. */
export const RENDER = new Set('aldebaran algol alphacen altair anneaux apophis arcturus barnard bouvier coton cygnus diamant eris gaia grandhuit haumea laniakea lgm luhman makemake mathusalem mira muraille noire oj287 onde oort polaris proxima rigel sedna sirius siriusb stephenson tabby ton618 toupie vega verre wise spica regulus deneb pollux fomalhaut achernar tauceti wolf359 kapteyn cepheide rrlyrae grenat vycma uyscuti smss0313 hvs1 capella procyon wuma tcrb vanmaanen stein2051 lgm1 u1820 j1023 hercx1 velax1 yr4 kleopatra phaethon icare cruithne hektor nereide varuna chariklo gj1214-b hd209458-b wasp43-b wasp69-b wasp17-b wasp96-b wasp193-b gj436-b betapic-b eri51-b kepler78-b k2141-b gj367-b kepler62-f kepler442-b kepler1649-c teegarden-b ltt9779-b hatp7-b toi2109-b hd110067-d poltergeist-d grs1915 a0620 m31trou omegatrou s50014 j0529 cygx3 vfts243 c48 txs0506 bllac mrk421 pks2155 swiftj1644 j0740 j0952 scox1 j0901 j1745 sgr0526 gleamx j1719 psrj0437 circx1 j0337 xte1810 j2144 gw170817 gj504-b ulasj1120'.split(' '));
