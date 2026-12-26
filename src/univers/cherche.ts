import { fold } from '../lib/astres';
import { COMETES, type Lieu } from './lieux';

/** Ce que l'on peut aussi taper pour trouver un lieu : sa famille, en français et en anglais. */
const GENRES: Record<string, string> = { galaxies: 'galaxies galaxy amas de galaxies', nebuleuses: 'nébuleuses nebulae amas d’étoiles star clusters', engins: 'sondes spatiales satellites probes spacecraft télescopes', exo: 'exoplanètes exoplanets', etoiles: 'étoiles stars' };
const plis = new Map<string, string>();
/** Texte sans accents, gardé en mémoire : la recherche relit les mêmes noms à chaque lettre. */
export const pli = (s: string) => { let v = plis.get(s); if (v === undefined) plis.set(s, (v = fold(s))); return v; };
export const mots = (x: Lieu) => (x.forme === 'trou' ? 'trous noirs trou noir black holes' : x.pulsar ? 'pulsars étoiles à neutrons neutron stars' : COMETES[x.id] ? 'comètes comets' : GENRES[x.rayon] ?? '');

/** Numéros de catalogue et autres noms d'usage, pour les lieux dont le nom affiché ne les dit pas. */
const AUTRES: Record<string, string> = Object.fromEntries(`andromede:M31,NGC 224|triangle:M33,NGC 598|sombrero:M104,NGC 4594|tourbillon:M51,NGC 5194,Whirlpool|roue:ESO 350-40,Cartwheel|antennes:NGC 4038,NGC 4039|cigare:M82,NGC 3034|centaurusa:NGC 5128,Cen A|moulinet:M101,NGC 5457|tournesol:M63,NGC 5055|oeilnoir:M64,NGC 4826|sculpteur:NGC 253|fantome:M74,NGC 628|m77:NGC 1068|m81:NGC 3031,Bode|m83:NGC 5236|m106:NGC 4258|tetard:Arp 188|souris:NGC 4676|aiguille:NGC 4565|baleine:NGC 4631|artifice:NGC 6946|quintette:HCG 92|fuseau:M102,NGC 5866|magellan:LMC,Grand Nuage|petitnuage:SMC,NGC 292|barnardgal:NGC 6822|m87g:M87,NGC 4486|voielactee:Milky Way,Galaxie|sgra:Sagittarius A*,Sgr A*|m87:M87*,Virgo A,Pōwehi|cygnus:Cyg X-1,HDE 226868|quasar:3C 273|phoenix:Phoenix A*|holm15:Holm 15A,Abell 85|crabepulsar:PSR B0531+21|vela:PSR B0833-45|magnetar:SGR 1806-20|lgm:PSR B1919+21|lgm1:PSR B1919+21|toupie:PSR J1748-2446ad|doublepulsar:PSR J0737-3039|veuvenoire:PSR B1957+20|orion:M42,NGC 1976|piliers:M16,Pillars|m16:NGC 6611,Aigle,Eagle|carene:NGC 3372,Carina|cheval:Barnard 33,IC 434|helice:NGC 7293|crabe:M1,NGC 1952|chat:NGC 6543|papillon:NGC 6302|rosette:NGC 2237|halteres:M27,NGC 6853|lyre:M57,NGC 6720|hibou:M97,NGC 3587|lagune:M8,NGC 6523|trifide:M20,NGC 6514|cygneomega:M17,NGC 6618|dentelles:NGC 6960,Veil|amerique:NGC 7000|californie:NGC 1499|bulle:NGC 7635|coeur:IC 1805|tarentule:30 Doradus,NGC 2070|meduse:IC 443|lion:NGC 2392|croissant:NGC 6888|saturneneb:NGC 7009|fourmi:Menzel 3|iris:NGC 7023|flamme:NGC 2024|sorciere:IC 2118|cassiopeea:Cas A|tycho:SN 1572|keplersn:SN 1604|hercule:M13,NGC 6205|ruche:M44,Praesepe,Beehive|hyades:Melotte 25|persee:NGC 869,NGC 884|ptolemee:M7,NGC 6475|canard:M11,NGC 6705|ecrin:NGC 4755|omega:NGC 5139|toucan:47 Tuc,NGC 104|pleiades:M45|proximab:Proxima Centauri b|cancri:55 Cnc e,Janssen|verre:HD 189733 b|pegase:51 Peg b,Dimidium|sirius:Alpha Canis Majoris|vega:Alpha Lyrae|betelgeuse:Alpha Orionis|rigel:Beta Orionis|antares:Alpha Scorpii|aldebaran:Alpha Tauri|polaris:Alpha Ursae Minoris|alphacen:Rigil Kentaurus|stephenson:RSGC2-18|oumuamua:1I|borissov:2I|atlas3i:3I|tchouri:67P|halley:1P|encke:2P|kamooalewa:2016 HO3|yr4:2024 YR4|fond:CMB,fond diffus|xdf:HUDF|soleil:Sol|lune:Selene`.split('|').map((x) => { const i = x.indexOf(':'); return [x.slice(0, i), x.slice(i + 1)]; }));
export const autres = (id: string) => (AUTRES[id] ? AUTRES[id].split(',') : []);

const serre = new Map<string, string>();
/** « NGC 224 », « ngc224 » et « Ngc-224 » se valent. */
const colle = (s: string) => { let v = serre.get(s); if (v === undefined) serre.set(s, (v = pli(s).replace(/[^a-z0-9]/g, ''))); return v; };
/** À quel point un nom répond à ce qui est tapé : 0 pour exact, 9 pour rien. */
export function note(noms: readonly string[], q: string): number {
  const f = fold(q).trim(); const c = f.replace(/[^a-z0-9]/g, ''); let n = 9; if (!f) return n;
  for (const nom of noms) {
    const p = pli(nom); const s = colle(nom);
    const v = p === f || (c.length > 1 && s === c) ? 0 : p.startsWith(f) || (c.length > 2 && s.startsWith(c)) ? 1 + p.length / 500 : p.includes(` ${f}`) || p.includes(`’${f}`) || p.includes(`-${f}`) ? 2 : f.length > 2 && (p.includes(f) || (c.length > 3 && s.includes(c))) ? 3 : 9;
    if (v < n) n = v;
  }
  return n;
}
