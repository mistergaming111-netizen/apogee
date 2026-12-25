import { Credit, Fiche } from '../components/ui';
import { AL, ASTRE, KINDS } from '../lib/astres';
import { PHOTO, photoUrl } from '../lib/photos';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { AU_KM } from '../lib/orbites';
import { length, num, temp } from '../lib/unites';
import type { Engin } from './engins';
import { TROUS, type Lieu } from './lieux';
import { SURFACES } from './surfaces';
import { estimee, MORTS, soleilVu, SYS, type Planete, type Systeme } from './systemes';

const JOUR = (d: number) => (d < 2 ? L(`${num(d * 24)} heures`, `${num(d * 24)} hours`) : d < 1000 ? L(`${num(d, d < 100 ? 1 : 0)} jours`, `${num(d, d < 100 ? 1 : 0)} days`) : L(`${num(d / 365.25, d < 7000 ? 1 : 0)} ans`, `${num(d / 365.25, d < 7000 ? 1 : 0)} years`));
const fois = (x: number) => (x >= 1.05 ? L(`${num(x, x < 10 ? 1 : 0)} fois celle de la Terre`, `${num(x, x < 10 ? 1 : 0)} times Earth’s`) : x < 0.01 ? L('moins de 1 % de celle de la Terre', 'under 1% of Earth’s') : x > 0.95 ? L('comme la Terre', 'like Earth') : L(`${num(x * 100)} % de celle de la Terre`, `${num(x * 100)}% of Earth’s`));
const ton = (p: Planete) => `radial-gradient(circle at 32% 32%, ${p.tons[p.genre === 'terre' ? 0 : 2]}, ${p.tons[0]} 45%, ${p.tons[1]})`;

/** Les planètes du système, dans l'ordre, avec leur taille relative. On passe de l'une à l'autre sans rouvrir la liste. */
export function Bande({ s, at, over, onAll, onGo }: { s: Systeme; at: string; over: boolean; onAll: () => void; onGo: (id: string) => void }) {
  const p = s.planets.find((x) => x.id === at); const max = Math.max(...s.planets.map((x) => x.r));
  const say = p ? L(`Une année y dure ${JOUR(p.p)}.`, `A year here lasts ${JOUR(p.p)}.`) + (p.zone ? L(' La planète est dans la zone habitable : de l’eau liquide y est possible.', ' The planet is in the habitable zone: liquid water is possible there.') : p.t && p.t > 1000 ? L(` Il y fait environ ${temp(p.t)}.`, ` It is about ${temp(p.t)} there.`) : '') : s.say;
  return (
    <div className="mb-3" data-testid="u-systeme">
      <p className="max-w-2xl text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-lg" data-testid="u-dit">{say}</p>
      {over && s.zone && s.zone[0] < s.far * 6 && <p className="mt-1 flex items-center gap-2 text-base text-papier/80"><span className="h-3 w-6 rounded-sm bg-[#2fae7c]/60" />{L('Zone habitable', 'Habitable zone')}</p>}
      <div className="pointer-events-auto -mx-4 mt-2 flex items-end gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <button onClick={onAll} aria-pressed={over} className={`h-[62px] shrink-0 rounded px-3 text-left text-base font-semibold leading-tight ${over ? 'bg-soleil text-nuit' : 'bg-black/60 hover:bg-tole-2'}`} data-testid="u-tout">{L('Tout le', 'Whole')}<br />{L('système', 'system')}</button>
        {s.planets.map((x) => {
          const d = Math.max(5, 30 * Math.sqrt(x.r / max));
          const short = x.name.startsWith(s.name.split(' ')[0]) || /-?\d.* [a-i]$/.test(x.name) || x.name.startsWith('Proxima ') ? x.name.slice(-1) : x.name.replace(/ \(.*/, '');
          return <button key={x.id} onClick={() => (sfx.click(), onGo(x.id))} aria-pressed={x.id === at} aria-label={x.name} title={x.name} className={`flex h-[62px] min-w-[46px] shrink-0 flex-col items-center justify-end gap-1 rounded px-1.5 pb-1 ${x.id === at ? 'bg-tole-2 outline outline-2 outline-soleil' : 'bg-black/60 hover:bg-tole-2'}`} data-testid="u-planete" data-id={x.id}><span className="flex h-8 items-center"><span className="block rounded-full" style={{ width: d, height: d, background: ton(x) }} /></span><span className={`text-base font-medium leading-none ${x.zone ? 'text-[#7fe0b4]' : ''}`}>{short}</span></button>;
        })}
      </div>
    </div>
  );
}

/** Fiche d'une planète : ce qui est mesuré, et ce qui ne l'est pas. */
export function Monde({ p }: { p: Planete }) {
  const s = SYS[p.sys]; const k = p.r / 6371; const own = ASTRE[p.id]; const sun = soleilVu(s, p); const dead = MORTS.has(s.id);
  const rows: [string, string][] = [
    [L('Année', 'Year'), JOUR(p.p)],
    [L('Distance à son étoile', 'Distance from its star'), p.a / AU_KM < 0.1 ? length(Number((p.a / 1e5).toFixed(0)) * 1e5) : L(`${num(p.a / AU_KM, 2)} fois la distance Terre-Soleil`, `${num(p.a / AU_KM, 2)} times the Earth–Sun distance`)],
    ...(p.e >= 0.15 ? [[L('Écart sur l’orbite', 'Range along the orbit'), L(`de ${num(p.a * (1 - p.e) / AU_KM, 2)} à ${num(p.a * (1 + p.e) / AU_KM, 2)} fois la distance Terre-Soleil`, `from ${num(p.a * (1 - p.e) / AU_KM, 2)} to ${num(p.a * (1 + p.e) / AU_KM, 2)} times the Earth–Sun distance`)] as [string, string]] : []),
    ...(p.flux !== null ? [[L('Lumière reçue', 'Light received'), fois(p.flux)] as [string, string]] : []),
    ...(p.t !== null ? [[L('Température calculée', 'Computed temperature'), temp(p.t)] as [string, string]] : []),
    [L('Découverte', 'Discovered'), String(p.y)],
  ];
  const zone = p.zone ? L('Dans la zone habitable : de l’eau liquide y est possible, si la planète a une atmosphère.', 'In the habitable zone: liquid water is possible, if the planet has an atmosphere.') : !s.zone ? '' : p.a < s.zone[0] ? L('Trop près de son étoile pour garder de l’eau liquide.', 'Too close to its star to keep liquid water.') : L('Trop loin de son étoile : l’eau y serait gelée.', 'Too far from its star: water would be frozen.');
  const [e, r] = k > 1 ? [92 / k, 92] : [92, 92 * k];
  return (
    <div data-testid="u-monde">
      {own ? <Fiche id={p.id} /> : <><h3 className="text-4xl">{p.name}</h3><p className="text-encre-2">{L(`Planète de l’étoile ${s.name}`, `Planet of the star ${s.name}`)}</p></>}
      <div className={`grid gap-6 sm:grid-cols-[230px_1fr] sm:items-center ${own ? 'mt-6 border-t border-encre-3 pt-5' : 'mt-5'}`}>
        <figure><svg viewBox="0 0 230 124" className="w-full max-w-[260px]" role="img" aria-label={L(`${p.name} à côté de la Terre, à la même échelle`, `${p.name} next to Earth, at the same scale`)}>
          <defs><radialGradient id="mo" cx=".33" cy=".33" r=".8"><stop offset="0" stopColor={p.tons[p.genre === 'terre' ? 0 : 2]} /><stop offset=".5" stopColor={p.tons[0]} /><stop offset="1" stopColor={p.tons[1]} /></radialGradient><radialGradient id="mt" cx=".33" cy=".33" r=".8"><stop offset="0" stopColor="#8fc0e6" /><stop offset=".55" stopColor="#2f6ea8" /><stop offset="1" stopColor="#12325a" /></radialGradient></defs>
          <circle cx={56} cy={98 - e / 2} r={e / 2} fill="url(#mt)" /><circle cx={166} cy={98 - r / 2} r={r / 2} fill="url(#mo)" />
          <text x={56} y={119} textAnchor="middle" fontSize="15" fill="currentColor">{L('Terre', 'Earth')}</text><text x={166} y={119} textAnchor="middle" fontSize="15" fill="currentColor">{L(`${num(k, 2)} fois`, `${num(k, 2)} times`)}</text>
        </svg></figure>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-lg leading-snug">{rows.map(([a, b]) => <div key={a} className="contents"><dt className="text-encre-2">{a}</dt><dd className="font-semibold">{b}</dd></div>)}</dl>
      </div>
      {!dead && s.id !== 'hoth' && <p className="mt-4 text-lg leading-snug">{L(`Vu de là-bas, le soleil local paraît ${num(sun, sun < 10 ? 1 : 0)} fois plus large que le nôtre.`, `From there, the local sun looks ${num(sun, sun < 10 ? 1 : 0)} times as wide as ours.`)} {zone}</p>}
      <p className="mt-4 border-t border-encre-3 pt-3 text-base leading-snug text-encre-2">{estimee(p) ? L('L’orbite est mesurée ; la taille est une estimation. ', 'The orbit is measured; the size is an estimate. ') : L('L’orbite et la taille sont mesurées. ', 'The orbit and size are measured. ')}{L('Personne n’a encore vu la surface : la vue 3D montre un aspect plausible, calculé d’après la taille et la température. Source : NASA Exoplanet Archive.', 'Nobody has seen the surface yet: the 3D view shows a plausible look, computed from size and temperature. Source: NASA Exoplanet Archive.')}</p>
    </div>
  );
}

/** Fiche d'un engin, avec sa distance du moment. */
export function Machine({ e, away, light }: { e: Engin; away: string; light: string }) {
  const own = ASTRE[e.id];
  const rows: [string, string][] = [[L('Lancement', 'Launched'), e.year], [L('Taille', 'Size'), e.size], [L('Distance à la Terre', 'Distance from Earth'), away], [L('Un signal radio met', 'A radio signal takes'), light]];
  return (
    <div data-testid="u-machine">
      {own ? <Fiche id={e.id} /> : <h3 className="text-4xl">{L(e.both[0], e.both[1])}</h3>}
      <dl className={`grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-lg leading-snug ${own ? 'mt-6 border-t border-encre-3 pt-5' : 'mt-3'}`}>{rows.map(([a, b]) => <div key={a} className="contents"><dt className="text-encre-2">{a}</dt><dd className="font-semibold">{b}</dd></div>)}</dl>
      {e.facts.map((f) => <p key={f} className="mt-4 text-xl leading-snug">{f}</p>)}
      <p className="mt-4 border-t border-encre-3 pt-3 text-base leading-snug text-encre-2">{!e.mine && !['iss', 'hubble', 'tiangong', 'jwst', 'euclid', 'roman', 'soho'].includes(e.id) ? L('Position et vitesse réelles, d’après le JPL Horizons de la NASA.', 'Real position and speed, from NASA’s JPL Horizons.') : L('L’orbite a la bonne altitude, la bonne inclinaison et la bonne durée ; la position exacte du moment est approchée.', 'The orbit has the right altitude, tilt and period; the exact position right now is approximate.')} {L('La maquette 3D est simplifiée.', 'The 3D model is simplified.')}</p>
    </div>
  );
}

export const genre = (l: Lieu) => (l.kind === 'rest' ? L('Reste de supernova', 'Supernova remnant') : l.kind === 'disc' ? L('Berceau de planètes', 'Planet nursery') : l.pulsar ? L('Étoile à neutrons', 'Neutron star') : l.vol?.sorte === 'champ' ? L('Groupe de galaxies', 'Group of galaxies') : l.kind ? KINDS[l.kind] : ASTRE[l.id] ? KINDS[ASTRE[l.id].kind] : '');
/** D'où vient l'image 3D d'un lieu : ce qui est mesuré et ce qui est déduit. */
export const origine = (l: Lieu) => {
  if (l.forme === 'trou') {
    const [jet, brume, deg] = TROUS[l.id] ?? [0, 0]; const vide = !l.hot?.[0];
    return [L('Dans la vue 3D, le trajet de chaque rayon de lumière est calculé avec les équations de la relativité générale.', 'In the 3D view, the path of every light ray is computed with the equations of general relativity.'),
      vide ? L('Rien ne tombe dedans en ce moment : on ne le devine qu’à la façon dont il déforme le ciel derrière lui.', 'Nothing is falling in at the moment: only the way it bends the sky behind it gives it away.') : brume > 0.6 ? L('Il reçoit si peu de gaz que celui-ci reste diffus, comme sur les images du réseau de télescopes EHT.', 'It gets so little gas that the gas stays diffuse, as in the images from the EHT telescope network.') : L('L’anneau et le dessus du disque sont la même matière, vue par-dessus l’horizon.', 'The ring and the top of the disc are the same matter, seen over the horizon.'),
      jet && l.id === 'ss433' ? L('Les deux colonnes bleues sont des jets de matière lancés à 26 % de la vitesse de la lumière.', 'The two blue columns are jets of matter launched at 26% of the speed of light.') : jet ? L('Les deux colonnes bleues sont des jets de matière lancés presque à la vitesse de la lumière.', 'The two blue columns are jets of matter launched at close to the speed of light.') : '',
      deg ? (deg > 3 ? L('La grande étoile est sa compagne, à sa vraie taille dans le ciel. La petite tache claire près de l’ombre est sa deuxième image, courbée par la gravité.', 'The big star is its companion, at its true size in the sky. The small bright patch near the shadow is its second image, bent by gravity.') : L('Les deux arcs brillants sont une seule et même étoile, qui tourne autour : la gravité dédouble et étire son image.', 'The two bright arcs are one and the same star, which orbits it: gravity doubles and stretches its image.')) : ''].filter(Boolean).join(' ');
  }
  if (l.vol?.sorte === 'champ') return L('Chaque galaxie de la photo est placée à sa propre profondeur pour qu’on puisse voler entre elles. Sa position sur le ciel est réelle, sa profondeur dans le groupe est estimée.', 'Each galaxy in the photo sits at its own depth so you can fly between them. Its place in the sky is real; its depth within the group is estimated.');
  if (l.vol?.sorte === 'disque' && (l.vol.incl ?? 0) > 63) return L('Vu de la Terre, c’est la photo réelle. Mais nous la voyons presque par la tranche : son inclinaison et ses couleurs sont mesurées, le dessin de ses bras vus de face est imaginé.', 'From Earth’s side, this is the real photo. But we see it almost edge-on: its tilt and colours are measured, while the pattern of its arms seen face-on is imagined.');
  if (l.vol?.sorte === 'disque') return L('Vu de la Terre, c’est la photo réelle. L’inclinaison du disque est mesurée, son épaisseur est reconstituée.', 'From Earth’s side, this is the real photo. The tilt of the disc is measured; its thickness is reconstructed.');
  if (l.vol) return L('Vu de la Terre, c’est la photo réelle. De côté, la profondeur du gaz et des étoiles est reconstituée, car personne n’a pu en faire le tour.', 'From Earth’s side, this is the real photo. From other angles, the depth of gas and stars is reconstructed, as nobody has been around it.');
  if (l.pulsar) return L('Les faisceaux et le champ magnétique sont invisibles à l’œil : la vue 3D les montre. La rotation est ralentie pour rester regardable.', 'The beams and magnetic field are invisible to the eye: the 3D view shows them. The spin is slowed down so you can watch it.');
  const q = SURFACES[l.id]; if (q?.comble) return l.id === 'charon' ? L('La carte vient des photos de New Horizons, passée en 2015. Le sud était dans la nuit : cette partie est reconstituée à partir du terrain voisin.', 'The map comes from photos by New Horizons, which flew past in 2015. The south was in darkness: that part is rebuilt from nearby terrain.') : L('Une seule sonde est passée ici : Voyager 2. Elle n’a photographié qu’une partie de la surface, presque tout le sud. Le reste est reconstitué à partir du terrain voisin.', 'Only one probe has been here: Voyager 2. It photographed only part of the surface, mostly the south. The rest is rebuilt from nearby terrain.'); if (q) return q.libre ? L('Il n’existe pas encore de carte complète de sa surface : la forme et la taille viennent des mesures, le détail du sol est illustré.', 'No full map of its surface exists yet: shape and size come from measurements, the ground detail is illustrated.') : L('La surface est une carte assemblée à partir des photos des sondes. L’éclairage et la position sont ceux de la date affichée.', 'The surface is a map assembled from spacecraft photos. Lighting and position match the date shown.');
  if (l.forme === 'etoile') return L('La taille, la couleur et la distance sont mesurées. Le détail de la surface est calculé.', 'Size, colour and distance are measured. The surface detail is computed.');
  return '';
};
/** Fiche d'un lieu propre à la vue 3D. */
export function Endroit({ l, away }: { l: Lieu; away: string }) {
  const p = PHOTO[l.id];
  const rows: [string, string][] = [[L('Diamètre', 'Diameter'), length(l.r * 2)], [L('Distance', 'Distance'), l.sky ? length(l.sky[2] * AL) : away], ...(l.t ? [[L('Température', 'Temperature'), temp(l.t)] as [string, string]] : [])];
  return (
    <div className={p ? 'flex flex-col gap-5 sm:flex-row sm:items-start' : ''} data-testid="u-endroit">
      {p && <div className="w-full shrink-0 sm:w-[46%]"><img src={photoUrl(l.id, 960)} alt={l.name} className="ap-pop max-h-[60vh] w-full rounded bg-black object-contain" /><Credit id={l.id} /></div>}
      <div className="min-w-0 flex-1 text-left">
        <h3 className="text-4xl">{l.name}</h3><p className="text-encre-2">{genre(l)}</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 leading-snug">{rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-encre-2">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
        <p className="mt-3 text-xl leading-snug">{l.fact}</p>
      </div>
    </div>
  );
}
