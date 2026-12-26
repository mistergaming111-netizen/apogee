/**
 * Les vrais enregistrements : boucles et coups brefs, en MP3 mono servis par le site (domaine public, voir public/audio/CREDITS.md).
 * Un extrait n'est chargé qu'au premier besoin, et sa mémoire est rendue quand plus rien ne le joue. S'il manque, l'appelant garde son son calculé.
 */
export type Boucle = 'traction-douce' | 'traction-vive' | 'machine' | 'moteur-lourd' | 'gravier' | 'piste' | 'chenilles' | 'pousse' | 'vent' | 'tempete' | 'station' | 'espace' | 'vlf' | 'casque' | 'brise' | 'fusee' | 'fusee-loin';
export type Coup = 'pas' | 'choc' | 'verrou' | 'relais' | 'bascule';
/** Période de chaque boucle, en secondes. Le fichier déborde de 0,15 s de part et d'autre : le raccord tombe toujours sur un son identique, quel que soit le retard ajouté par le MP3. */
const PERIODE: Record<Boucle, number> = { 'traction-douce': 12, 'traction-vive': 14, machine: 8, gravier: 14, piste: 14, 'moteur-lourd': 9, chenilles: 9, pousse: 3.8, vent: 22, tempete: 8.6, station: 18, espace: 22, vlf: 22, casque: 13.2, brise: 20, fusee: 12, 'fusee-loin': 14 };
const MARGE = 0.12;
/** Délai avant d'oublier un extrait que plus rien ne joue, en ms : revenir aussitôt sur ses pas ne le recharge pas. */
const OUBLI = 20_000;

interface Fiche { tampon: Promise<AudioBuffer | null>; pret: AudioBuffer | null; pris: number; oubli: number }
const fiches = new Map<string, Fiche>();
function prends(c: BaseAudioContext, id: Boucle | Coup): Fiche {
  let f = fiches.get(id); if (f) window.clearTimeout(f.oubli); else {
    const n: Fiche = { pret: null, pris: 0, oubli: 0, tampon: Promise.resolve(null) }; f = n; fiches.set(id, n);
    n.tampon = fetch(`${import.meta.env.BASE_URL}audio/${id}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((b) => c.decodeAudioData(b)).then((b) => (n.pret = b)).catch(() => null);
  }
  f.pris++; return f;
}
function rends(id: Boucle, f: Fiche) { if (--f.pris > 0) return; window.clearTimeout(f.oubli); f.oubli = window.setTimeout(() => { if (f.pris <= 0 && fiches.get(id) === f) fiches.delete(id); }, OUBLI); }
/** Extraits gardés en mémoire, et boucles qui tournent vraiment : pour vérifier qu'aucune ne s'empile. */
export const bilanSons = () => ({ memoire: [...fiches.keys()], boucles: actives });
let actives = 0;

export interface Lecture { /** Volume visé, et allure de lecture. À zéro pendant plus d'une seconde et demie, la boucle s'arrête vraiment ; elle repart au besoin. */ regle: (volume: number, allure?: number, lissage?: number, inertie?: number) => void; stop: (apres?: number) => void }
/** Une boucle vers une sortie. `pret` est appelé quand le vrai son prend le relais. */
export function boucle(c: BaseAudioContext, id: Boucle, vers: AudioNode, pret?: () => void): Lecture {
  const f = prends(c, id); const g = c.createGain(); g.gain.value = 0; g.connect(vers); let s: AudioBufferSourceNode | null = null; let [mort, muet, vol, vite] = [false, -1, 0, 1];
  const part = () => { if (s || mort || !f.pret || vol <= 0) return; const n = c.createBufferSource(); n.buffer = f.pret; n.loop = true; n.loopStart = MARGE; n.loopEnd = MARGE + PERIODE[id]; n.playbackRate.value = vite; n.connect(g); n.start(0, MARGE + Math.random() * PERIODE[id]); actives++; n.onended = () => { actives--; n.disconnect(); if (mort && !s) g.disconnect(); }; s = n; };
  const halte = (t: number) => { s?.stop(t); s = null; };
  void f.tampon.then((b) => { if (b && !mort) { pret?.(); part(); } });
  return {
    regle(volume, allure = 1, lissage = 0.1, inertie = 0.1) { if (mort) return; const t = c.currentTime; vol = volume; vite = allure; if (volume > 0) { muet = -1; part(); } else if (muet < 0) muet = t; else if (s && t - muet > 1.5) halte(t); g.gain.setTargetAtTime(volume, t, lissage); s?.playbackRate.setTargetAtTime(allure, t, inertie); },
    stop(apres = 0.5) { if (mort) return; mort = true; if (s) halte(c.currentTime + apres); else g.disconnect(); rends(id, f); },
  };
}

/** Un coup bref, déjà chargé, ou null. Ces petits fichiers restent en mémoire. */
export function coup(c: BaseAudioContext, id: Coup): AudioBuffer | null { const f = fiches.get(id); if (f) return f.pret; prends(c, id); return null; }
/** Joue un coup bref vers une sortie : force, allure de lecture, et ce que la matière laisse passer d'aigu. Rend faux s'il n'est pas encore chargé. */
export function frappe(c: AudioContext, id: Coup, vers: AudioNode, force: number, allure = 1, aigu = 0): boolean {
  const b = coup(c, id); if (!b) return false; const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = allure; const g = c.createGain(); g.gain.value = force; const f = aigu ? c.createBiquadFilter() : null; if (f) { f.type = 'lowpass'; f.frequency.value = aigu; s.connect(f).connect(g); } else s.connect(g); g.connect(vers);
  s.onended = () => { s.disconnect(); f?.disconnect(); g.disconnect(); }; s.start(c.currentTime + 0.005); return true;
}
/** Instant où une case du fichier commence vraiment à sonner : le MP3 ajoute un silence dont la longueur dépend du navigateur. */
const attaques = new WeakMap<AudioBuffer, Map<number, number>>();
export function attaque(b: AudioBuffer, de: number, long: number): number {
  let m = attaques.get(b); if (!m) attaques.set(b, (m = new Map())); const vu = m.get(de); if (vu !== undefined) return vu;
  const d = b.getChannelData(0); const [i0, i1] = [Math.floor(de * b.sampleRate), Math.min(d.length, Math.floor((de + long) * b.sampleRate))]; let max = 0; for (let i = i0; i < i1; i++) max = Math.max(max, Math.abs(d[i]));
  let i = i0; while (i < i1 && Math.abs(d[i]) < max * 0.12) i++; const t = Math.max(0, i / b.sampleRate - 0.006); m.set(de, t); return t;
}
