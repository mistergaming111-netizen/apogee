import { audioCtx, busNode, isMuted, voile } from './mixer';
import { EFFET, type Modele, type ReglageEngin } from './engins';
import { boucle, coup, type Boucle, type Lecture } from './extraits';

/**
 * Le bruit des engins, fait seulement de vrais enregistrements : deux couches de moteur, deux couches de roulement, la poussée du boost.
 * Aucune onde calculée : c'est elle qui donnait le côté « tondeuse ». Tout passe par des lissages longs, comme une machine lourde qui prend son élan.
 */
interface Timbre {
  /** Vitesse de pointe, en m/s. */ pointe: number;
  /** Le moteur au ralenti, puis en charge : enregistrement, force, allure à l'arrêt et à la pointe. */ calme: Couche; charge: Couche;
  /** Ce que la caisse laisse passer, à l'arrêt et en pleine charge, en hertz. */ filtre: [number, number];
  /** Roulement : force du grondement sourd et des graviers. */ piste: number; gravier: number;
  /** Temps de réponse du moteur, en secondes. */ inertie: number;
}
type Couche = [Boucle, number, number, number];
const TIMBRES: Record<Modele, Timbre> = {
  lrv: { pointe: 6, calme: ['traction-douce', 0.62, 0.8, 1.12], charge: ['traction-vive', 0.42, 0.78, 1.08], filtre: [420, 1300], piste: 0.62, gravier: 0.5, inertie: 0.24 },
  buggy: { pointe: 12.5, calme: ['traction-douce', 0.5, 0.95, 1.3], charge: ['traction-vive', 0.95, 0.86, 1.38], filtre: [520, 2100], piste: 0.72, gravier: 0.72, inertie: 0.17 },
  mule: { pointe: 7.6, calme: ['moteur-lourd', 0.85, 0.6, 0.86], charge: ['traction-vive', 0.72, 0.6, 0.92], filtre: [300, 1050], piste: 1, gravier: 0.62, inertie: 0.38 },
  intercepteur: { pointe: 16.7, calme: ['traction-vive', 0.5, 0.92, 1.18], charge: ['traction-vive', 0.98, 1.06, 1.62], filtre: [600, 2700], piste: 0.55, gravier: 0.6, inertie: 0.14 },
  chenille: { pointe: 3.2, calme: ['machine', 0.8, 0.62, 0.86], charge: ['moteur-lourd', 0.8, 0.72, 1], filtre: [320, 1150], piste: 0.9, gravier: 0.45, inertie: 0.42 },
  curiosity: { pointe: 2.52, calme: ['traction-douce', 0.52, 0.66, 0.84], charge: ['machine', 0.3, 0.55, 0.7], filtre: [360, 900], piste: 0.5, gravier: 0.42, inertie: 0.3 },
};

export interface SonEngin { /** Vitesse en m/s, effort de 0 à 1,4, part des roues au sol, boost et dérapage. */ set: (v: number, effort: number, sol: number, boost?: number, glisse?: number) => void; stop: () => void }
const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Construit le son vers une sortie donnée. Séparé du jeu pour pouvoir l'écouter hors ligne. */
export function monteMoteur(c: BaseAudioContext, dehors: AudioNode, id: Modele, r: Pick<ReglageEngin, 'moteur' | 'boost' | 'pneus'>, air: boolean): SonEngin {
  const T = TIMBRES[id]; const [nm, nb, np] = [r.moteur - 1, r.boost - 1, r.pneus - 1]; const pointe = T.pointe * EFFET.pointe[nm]; const noeuds: AudioNode[] = [];
  const bas = (f: number, vers: AudioNode) => { const n = c.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = f; n.Q.value = 0.3; n.connect(vers); noeuds.push(n); return n; };
  // À l'arrêt, tout l'engin est débranché de la sortie : le navigateur ne calcule plus rien.
  const vers = c.createGain(); vers.connect(dehors); let [branche, repos, couvre] = [true, 0, 0];
  // Sans air, le son n'arrive que par la caisse et le siège : les aigus se perdent en route.
  const caisse = bas(T.filtre[0], vers); const calme = boucle(c, T.calme[0], caisse); const charge = boucle(c, T.charge[0], caisse);
  const corps = c.createBiquadFilter(); corps.type = 'lowshelf'; corps.frequency.value = 160; corps.gain.value = nm * 2; caisse.disconnect(); caisse.connect(corps).connect(vers); noeuds.push(corps);
  const terre = bas(700, vers); const piste = boucle(c, 'piste', vers); 
  // Les graviers passent à gauche et à droite, chaque côté à son propre instant du même enregistrement : l'engin prend sa largeur.
  const graviers = [-0.55, 0.55].map((x) => { const n = c.createStereoPanner(); n.pan.value = x; n.connect(terre); noeuds.push(n); return boucle(c, 'gravier', n); });
  const maillons = id === 'chenille' ? boucle(c, 'chenilles', bas(air ? 2200 : 1300, vers)) : null;
  const jet = bas(300, vers); const pousse = boucle(c, 'pousse', jet); const toutes: (Lecture | null)[] = [calme, charge, piste, ...graviers, maillons, pousse]; coup(c, 'choc');
  return {
    set(v, effort, sol, boost = 0, glisse = 0) {
      const t = c.currentTime; const m = isMuted() ? 0 : 1; const dort = !m || (v < 0.05 && !effort && !boost); if (!dort) { repos = t; if (!branche) { vers.connect(dehors); branche = true; } } else if (branche && t - repos > 2) { vers.disconnect(); branche = false; }
      const va = (p: AudioParam, x: number, s: number) => p.setTargetAtTime(x, t, s); if (v > 0.3 && t >= couvre) { couvre = t + 0.4; voile(0.6, 0.8); }
      // Le régime suit la vitesse, un peu l'effort ; la courbe s'aplatit en haut pour ne jamais grimper dans l'aigu.
      const k = borne(v / pointe, 0, 1.4); const regime = 1 - Math.exp(-1.9 * (k + 0.1 * effort + 0.12 * boost)); const e = Math.min(1, effort); const I = T.inertie;
      const joue = (l: Lecture, [, force, lent, vif]: Couche, g: number) => l.regle(dort ? 0 : force * g, lent + (vif - lent) * regime, I, I * 1.4);
      joue(calme, T.calme, 0.55 + 0.25 * e - 0.25 * regime); joue(charge, T.charge, regime * (0.35 + 0.65 * e) + 0.12 * boost);
      va(caisse.frequency, (T.filtre[0] + (T.filtre[1] - T.filtre[0]) * borne(0.55 * regime + 0.45 * e * regime + 0.15 * boost, 0, 1)) * (air ? 1.25 : 1), I);
      // Les roues : coupées net dès qu'elles quittent le sol, revenues aussi vite au contact.
      const touche = sol <= 0 ? 0 : 0.4 + 0.6 * sol; const roule = m * touche * borne(v / 7, 0, 1) ** 0.75; const s = sol <= 0 ? 0.018 : 0.07; const large = 1 + 0.1 * np;
      piste.regle(roule * T.piste * large, 0.72 + 0.4 * Math.min(1.2, v / 9), s, 0.25); graviers.forEach((g, i) => g.regle(0.8 * (roule * T.gravier * (air ? 1 : 0.8) + m * touche * Math.min(0.35, glisse * 0.09)), (0.62 + 0.42 * Math.min(1.3, v / 9)) * (1 + i * 0.03), s, 0.2));
      va(terre.frequency, (air ? 1500 : 620) + (air ? 260 : 130) * Math.min(14, v) + glisse * 120, 0.12); maillons?.regle(m * touche * borne(v * 0.5, 0, 1) * (0.5 + 0.08 * np), 0.55 + 0.45 * Math.min(1.2, k), s, 0.25);
      // Le boost monte en un quart de seconde et retombe plus lentement, toujours dans le grave.
      pousse.regle(boost > 0.02 ? m * boost * [0.5, 0.58, 0.64][nb] : 0, [0.8, 0.72, 0.66][nb] + 0.12 * boost, boost > 0.02 ? 0.22 : 0.4, 0.4); va(jet.frequency, 260 + boost * (air ? 1900 : 1000), 0.3);
    },
    stop() { for (const b of toutes) { b?.regle(0, 1, 0.12); b?.stop(0.7); } window.setTimeout(() => { vers.disconnect(); noeuds.forEach((n) => n.disconnect()); }, 900); },
  };
}
/** Le même, branché sur le jeu. */
export function moteur(id: Modele, r: ReglageEngin, air: boolean): SonEngin {
  // Créé avant le premier geste, le moteur attend que le son soit permis.
  let vrai: SonEngin | null = null; let fini = false; const prends = () => { if (vrai || fini) return vrai; const c = audioCtx(); return (vrai = c ? monteMoteur(c, busNode('sfx'), id, r, air) : null); }; prends();
  return { set: (...a) => prends()?.set(...a), stop() { fini = true; vrai?.stop(); vrai = null; } };
}
