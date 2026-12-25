import { useSyncExternalStore } from 'react';
import { enMots } from './enmots';
import { getLang, L } from './i18n';
import { audioCtx, isMuted, piste, soutien } from './mixer';

/** Lecture à voix haute : une voix naturelle calculée sur l'appareil, ou la voix du système en attendant. */
const [CLE, QUI] = ['ap:voix', 'ap:voix:qui'];
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
const naturelle = typeof Worker !== 'undefined' && typeof caches !== 'undefined';
export const voixDispo = !!synth || naturelle;
/** Les voix naturelles, de la plus enjouée à la plus posée, puis celle de l'appareil. */
export const VOIX = [
  { id: 'F2', nom: L('Enjouée', 'Cheerful') }, { id: 'F1', nom: L('Claire', 'Clear') }, { id: 'M1', nom: L('Énergique', 'Lively') }, { id: 'M2', nom: L('Posée', 'Calm') },
  { id: 'systeme', nom: L('De l’appareil', 'Device voice') },
];
export const POIDS = 265;
let qui = localStorage.getItem(QUI) ?? ''; let on = voixDispo && !!qui && localStorage.getItem(CLE) === '1';
let part = -1; let pret = false; let panne = false;
const amis = new Set<() => void>(); let photo = { on, qui, part, pret, panne }; const dis = () => { photo = { on, qui, part, pret, panne }; amis.forEach((f) => f()); };
let tour = 0; let joue: AudioBufferSourceNode | null = null;

/* ---------- La voix naturelle ---------- */
let ouvrier: Worker | null = null; let id = 0; const attend = new Map<number, (r: { son: Float32Array; sr: number } | null) => void>(); let promis: Promise<boolean> | null = null;
/** Télécharge le modèle s'il le faut, puis réveille la voix. */
export function reveille(): Promise<boolean> {
  if (promis) return promis; panne = false; part = 0; dis();
  promis = new Promise((ok) => {
    const rate = () => { ouvrier?.terminate(); ouvrier = null; promis = null; panne = true; part = -1; pret = false; attend.forEach((f) => f(null)); attend.clear(); dis(); ok(false); };
    try { ouvrier = new Worker(new URL('./parleur.worker.ts', import.meta.url), { type: 'module' }); } catch { rate(); return; }
    ouvrier.onerror = rate; ouvrier.onmessage = (e: MessageEvent) => { const m = e.data as { part?: number; pret?: boolean; id?: number; son?: Float32Array; sr?: number; rate?: string; ms?: number }; if (m.part !== undefined) { part = Math.min(1, m.part); dis(); } else if (m.pret) { pret = true; part = -1; dis(); ok(true); } else if (m.id !== undefined) { attend.get(m.id)?.(m.son ? { son: m.son, sr: m.sr! } : null); attend.delete(m.id); } else if (m.rate) rate(); };
    ouvrier.postMessage({ ouvre: true });
  }); return promis;
}
const fabrique = (texte: string, v = qui) => new Promise<{ son: Float32Array; sr: number } | null>((ok) => { const l = getLang() === 'fr' ? 'fr' : 'en'; const n = ++id; attend.set(n, ok); ouvrier!.postMessage({ id: n, texte: enMots(texte, l), l, voix: v, vitesse: 1.08 }); });
function lance(r: { son: Float32Array; sr: number }, fin: () => void) {
  const c = audioCtx(); if (!c) return fin(); let haut = 0; for (let i = 0; i < r.son.length; i++) haut = Math.max(haut, Math.abs(r.son[i])); const b = c.createBuffer(1, r.son.length, r.sr); b.copyToChannel(r.son, 0); const s = c.createBufferSource(); s.buffer = b; const g = c.createGain(); g.gain.value = 0.62 / Math.max(0.15, haut); s.connect(g).connect(piste('sfx', 0, 0.015)); s.onended = () => { if (joue === s) joue = null; fin(); }; joue = s; s.start();
}

/* ---------- La voix du système ---------- */
function choisir() {
  const l = getLang() === 'fr' ? 'fr' : 'en'; const pays = l === 'fr' ? 'fr-fr' : 'en-gb';
  const note = (v: SpeechSynthesisVoice) => (/natural|neural|premium|enhanced/i.test(v.name) ? 8 : 0) + (/google|siri/i.test(v.name) ? 4 : 0) + (v.lang.replace('_', '-').toLowerCase() === pays ? 2 : 0) + (v.localService ? 1 : 0);
  return (synth?.getVoices() ?? []).filter((v) => v.lang.toLowerCase().startsWith(l)).sort((a, b) => note(b) - note(a))[0];
}
synth?.getVoices();
function parle(phrase: string, fin: () => void) {
  if (!synth) return fin(); const v = choisir(); const u = new SpeechSynthesisUtterance(phrase); u.lang = v?.lang ?? (getLang() === 'fr' ? 'fr-FR' : 'en-GB'); if (v) u.voice = v; u.rate = 1; u.pitch = 1.05;
  let passe = false; const apres = () => { if (passe) return; passe = true; window.clearTimeout(garde); fin(); };
  // Si la voix ne répond pas, on n'attend pas pour toujours.
  const garde = window.setTimeout(apres, 5000 + u.text.length * 130); u.onend = apres; u.onerror = apres; synth.speak(u);
}

export function taire() { tour++; synth?.cancel(); try { joue?.stop(); } catch { /* déjà fini */ } joue = null; ouvrier?.postMessage({ vide: true, id: id + 1 }); attend.forEach((f) => f(null)); attend.clear(); soutien(false); }
/** Dit un texte, phrase par phrase. La phrase suivante se prépare pendant que l'on écoute. */
export function dire(texte: string, fini: () => void, essai?: string) {
  taire(); if (!voixDispo || (!on && !essai)) return; const moi = tour; const v = essai ?? qui;
  // Son coupé : rien à dire, mais la visite continue à son rythme.
  if (isMuted()) { window.setTimeout(() => moi === tour && fini(), 4000 + texte.length * 45); return; }
  const phrases = texte.replace(/\s+/g, ' ').match(/[^.!?…]+(?:\.(?=\d)[^.!?…]+)*[.!?…]*/g)?.map((x) => x.trim()).filter(Boolean) ?? [];
  const systeme = (i: number) => { if (moi !== tour) return; if (i >= phrases.length) { soutien(false); fini(); return; } soutien(true); parle(phrases[i], () => window.setTimeout(() => systeme(i + 1), 130)); };
  if (v === 'systeme' || !v || !naturelle) { window.setTimeout(() => systeme(0), 60); return; }
  // Les phrases très courtes se lisent mieux collées à la suivante.
  const blocs: string[] = []; for (const p of phrases) { const d = blocs[blocs.length - 1]; if (d !== undefined && (d.length < 28 || d.length + p.length < 90)) blocs[blocs.length - 1] = `${d} ${p}`; else blocs.push(p); }
  void reveille().then((ok) => {
    if (moi !== tour) return; if (!ok) return systeme(0); let vient = fabrique(blocs[0], v);
    const suite = async (i: number) => { const r = await vient; if (moi !== tour) return; if (!r) { if (i + 1 < blocs.length) { vient = fabrique(blocs[i + 1], v); return void suite(i + 1); } soutien(false); fini(); return; } if (i + 1 < blocs.length) vient = fabrique(blocs[i + 1], v); soutien(true); lance(r, () => { if (moi !== tour) return; if (i + 1 >= blocs.length) { soutien(false); fini(); } else window.setTimeout(() => void suite(i + 1), 170); }); };
    void suite(0);
  });
}
export function setVoix(v: boolean) { on = v && voixDispo; localStorage.setItem(CLE, on ? '1' : '0'); if (!on) taire(); dis(); }
/** Choisit la voix. Choisir une voix naturelle accepte son téléchargement. */
export function setQui(v: string) { qui = v; localStorage.setItem(QUI, v); if (v !== 'systeme') void reveille(); dis(); }
export const useVoix = () => useSyncExternalStore((f) => { amis.add(f); return () => void amis.delete(f); }, () => on);
export const useParleur = () => useSyncExternalStore((f) => { amis.add(f); return () => void amis.delete(f); }, () => photo);
export const naturelleDispo = naturelle;
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => synth?.cancel());
if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { $voix: { reveille, fabrique } });
