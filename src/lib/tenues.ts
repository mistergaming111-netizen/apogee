import { L } from './i18n';

/** La garde-robe : ce qu'on peut choisir pour le scaphandre. Que des données : ni 3D, ni sauvegarde. */
export interface Nuance { id: string; nom: string; c: string; /** Matière du rendu : 0 peinture, 1 feuille métallisée, 3 métal, 5 miroir, 5,25 miroir irisé. Sans elle, la pièce garde la sienne. */ m?: number }
export interface Option<K extends string = string> { id: K; nom: string; dit?: string }

export type Coupe = 'apollo' | 'lourde' | 'legere' | 'exo' | 'vanguard';
export const COUPES: Option<Coupe>[] = [
  { id: 'apollo', nom: L('Apollo classique', 'Classic Apollo'), dit: L('Toile gonflée, col rond, comme en 1972.', 'Inflated fabric and a round collar, as in 1972.') },
  { id: 'lourde', nom: L('EVA lourde', 'Heavy EVA'), dit: L('Plastron, jambières et grand pare-soleil.', 'Chest plate, shin guards and a large sunshade.') },
  { id: 'legere', nom: L('Recon légère', 'Light recon'), dit: L('Silhouette fine, col bas, guêtres courtes.', 'Slim build, low collar, short gaiters.') },
  { id: 'exo', nom: L('Exo industriel', 'Industrial exo'), dit: L('Trapu, avec arceaux et articulations motorisées.', 'Stocky, with hoops and powered joints.') },
  { id: 'vanguard', nom: L('Vanguard', 'Vanguard'), dit: L('Plaques à arêtes vives, visière enveloppante.', 'Sharp-edged plates and a wraparound visor.') },
];
/** Le blanc garde les teintes d'origine de chaque pièce. */
export const TOILES: Nuance[] = [
  { id: 'blanc', nom: L('Blanc Apollo', 'Apollo white'), c: '' }, { id: 'orange', nom: L('Orange EVA', 'EVA orange'), c: '#cc5a20' }, { id: 'carbone', nom: L('Noir carbone', 'Carbon black'), c: '#2b2d31' }, { id: 'titane', nom: L('Titane sombre', 'Dark titanium'), c: '#626871' }, { id: 'bleu', nom: L('Bleu mission', 'Mission blue'), c: '#2d4c8a' },
  { id: 'violet', nom: L('Violet néon', 'Neon violet'), c: '#7a45d6' }, { id: 'sable', nom: L('Sable martien', 'Martian sand'), c: '#b98a5e' }, { id: 'kaki', nom: L('Vert kaki', 'Khaki green'), c: '#6a7148' }, { id: 'rouge', nom: L('Rouge secours', 'Rescue red'), c: '#b3262a' }, { id: 'gris', nom: L('Gris lunatique', 'Moon grey'), c: '#9a9b9c' },
];
/** Toutes opaques : on ne voit jamais à travers. */
export const VISIERES: Nuance[] = [
  { id: 'or', nom: L('Or NASA', 'NASA gold'), c: '#f0bb45', m: 5 }, { id: 'argent', nom: L('Argent miroir', 'Mirror silver'), c: '#d4d8de', m: 5 }, { id: 'irise', nom: L('Bleu irisé', 'Iridescent blue'), c: '#4f86f0', m: 5.25 }, { id: 'sombre', nom: L('Noir fumé', 'Smoked black'), c: '#343943', m: 5 }, { id: 'cuivre', nom: L('Cuivre martien', 'Martian copper'), c: '#d9793f', m: 5 }, { id: 'violet', nom: L('Violet chromé', 'Chrome violet'), c: '#9a62ee', m: 5.25 },
];
export const LUEURS: Nuance[] = [
  { id: 'blanc', nom: L('Blanc froid', 'Cool white'), c: '#f2f6ff' }, { id: 'chaud', nom: L('Blanc chaud', 'Warm white'), c: '#ffdcaa' }, { id: 'ambre', nom: L('Ambre', 'Amber'), c: '#ffb24d' }, { id: 'bleu', nom: L('Bleu', 'Blue'), c: '#86b7ff' }, { id: 'vert', nom: L('Vert', 'Green'), c: '#8dffb4' }, { id: 'violet', nom: L('Violet', 'Violet'), c: '#b894ff' }, { id: 'rouge', nom: L('Rouge', 'Red'), c: '#ff7a6b' }, { id: 'cyan', nom: L('Cyan', 'Cyan'), c: '#74f2ff' },
];
/** La diode du scaphandre peut suivre la couleur des phares. */
export const DIODES: Nuance[] = [...LUEURS, { id: 'phares', nom: L('Comme l’engin', 'Match the vehicle'), c: '' }];
export const RUBANS: Nuance[] = [
  { id: 'rouge', nom: L('Rouge', 'Red'), c: '' }, { id: 'bleu', nom: L('Bleu', 'Blue'), c: '#2b56a8' }, { id: 'orange', nom: L('Orange', 'Orange'), c: '#d9661f' }, { id: 'jaune', nom: L('Jaune', 'Yellow'), c: '#dcae2c' }, { id: 'noir', nom: L('Noir', 'Black'), c: '#24262a' }, { id: 'blanc', nom: L('Blanc', 'White'), c: '#e6e7e8' },
];
export type Bande = 'commandant' | 'aucune' | 'double' | 'laterale' | 'chevrons';
export const BANDES: Option<Bande>[] = [{ id: 'commandant', nom: L('Commandant', 'Commander') }, { id: 'aucune', nom: L('Sans bande', 'No stripes') }, { id: 'double', nom: L('Double filet', 'Double stripe') }, { id: 'laterale', nom: L('Latérale', 'Side stripe') }, { id: 'chevrons', nom: L('Chevrons', 'Chevrons') }];
export type Lumiere = 'aucun' | 'bras' | 'contour' | 'pulse';
export const LUMIERES: Option<Lumiere>[] = [{ id: 'aucun', nom: L('Sans LED', 'No LEDs') }, { id: 'bras', nom: L('Bandeaux de bras', 'Arm bands') }, { id: 'contour', nom: L('Bras et ceinture', 'Arms and belt') }, { id: 'pulse', nom: L('Pulsation', 'Pulse') }];
export type Dos = 'compact' | 'plss' | 'double';
export const SACS: Option<Dos>[] = [{ id: 'plss', nom: L('PLSS classique', 'Classic PLSS') }, { id: 'compact', nom: L('Module compact', 'Compact unit') }, { id: 'double', nom: L('Double pack', 'Double pack') }];
export type Fouet = 'aucune' | 'fouet' | 'parabole';
export const ANTENNES: Option<Fouet>[] = [{ id: 'aucune', nom: L('Sans antenne', 'No antenna') }, { id: 'fouet', nom: L('Antenne fouet', 'Whip antenna') }, { id: 'parabole', nom: L('Parabole compacte', 'Compact dish') }];
export type Module = 'jetpack' | 'lampes' | 'balise';
export const MODULES: Option<Module>[] = [{ id: 'jetpack', nom: L('Mini-jetpack EVA', 'EVA mini jetpack') }, { id: 'lampes', nom: L('Lampes de casque', 'Helmet lamps') }, { id: 'balise', nom: L('Balise stroboscopique', 'Strobe beacon') }];

export interface Tenue extends Record<Module, boolean> { coupe: Coupe; toile: string; second: string; visiere: string; led: string; bande: Bande; ruban: string; lumiere: Lumiere; dos: Dos; antenne: Fouet }
export const TENUE0: Tenue = { coupe: 'apollo', toile: 'blanc', second: 'blanc', visiere: 'or', led: 'phares', bande: 'commandant', ruban: 'rouge', lumiere: 'aucun', dos: 'plss', antenne: 'aucune', jetpack: false, lampes: false, balise: false };
const dans = <K extends string>(l: { id: K }[], id: unknown, d: K): K => (l.some((n) => n.id === id) ? (id as K) : d);
/** Relit une tenue enregistrée, y compris celles d'avant les coupes : l'ancien sac, l'ancienne antenne et les anciens bandeaux y étaient des cases à cocher, et la visière transparente n'existe plus. */
export function lisTenue(v: unknown): Tenue {
  const t = (v ?? {}) as Record<string, unknown>; const oui = (k: string) => t[k] === true;
  return {
    coupe: dans(COUPES, t.coupe, TENUE0.coupe), toile: dans(TOILES, t.toile, TENUE0.toile), second: dans(TOILES, t.second, TENUE0.second), visiere: dans(VISIERES, t.visiere, TENUE0.visiere), led: dans(DIODES, t.led, TENUE0.led), bande: dans(BANDES, t.bande, TENUE0.bande), ruban: dans(RUBANS, t.ruban, TENUE0.ruban),
    lumiere: dans(LUMIERES, t.lumiere, oui('bandeau') ? 'bras' : TENUE0.lumiere), dos: dans(SACS, t.dos, t.plss === false ? 'compact' : TENUE0.dos), antenne: dans(ANTENNES, t.antenne, oui('antenne') ? 'fouet' : TENUE0.antenne), jetpack: oui('jetpack'), lampes: oui('lampes') || oui('lumieres'), balise: oui('balise') || oui('lumieres'),
  };
}
