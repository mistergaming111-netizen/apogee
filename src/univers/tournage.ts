import { audioCtx, sortie } from '../lib/mixer';
import { L } from '../lib/i18n';
import { aFilmer } from './terrain';

/** Enregistre le film d'une sortie dans un fichier vidéo, image par image, avec le son du jeu. Tout se passe sur l'appareil. */
const SORTES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const sorte = () => (typeof MediaRecorder === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype) ? '' : (SORTES.find((s) => MediaRecorder.isTypeSupported(s)) ?? ''));
export class Tournage {
  private rec: MediaRecorder; private bouts: Blob[] = []; private son: MediaStreamAudioDestinationNode | null = null; private flux: MediaStream; private debut = 0; private vu = 0; private coupe = false;
  /** `fini` reçoit le film, ou rien si l'enregistrement a échoué. */
  constructor(source: HTMLCanvasElement, private titre: string, fini: (film: Blob | null, ext: string) => void) {
    // Le fichier garde une taille fixe, même si la netteté de la scène change en route.
    const [w, h] = [source.clientWidth || 16, source.clientHeight || 9]; const k = Math.min(1920 / Math.max(w, h), Math.max(1280 / Math.max(w, h), source.width / w)); const c = document.createElement('canvas'); c.width = Math.round((w * k) / 2) * 2; c.height = Math.round((h * k) / 2) * 2; const g = c.getContext('2d', { alpha: false })!; const police = getComputedStyle(document.body).fontFamily;
    this.flux = c.captureStream(30); const a = audioCtx(); const s = sortie(); if (a && s) { this.son = a.createMediaStreamDestination(); s.connect(this.son); this.son.stream.getAudioTracks().forEach((t) => this.flux.addTrack(t)); }
    const type = sorte(); const ext = type.includes('mp4') ? 'mp4' : 'webm'; this.rec = new MediaRecorder(this.flux, { mimeType: type, videoBitsPerSecond: Math.min(16e6, c.width * c.height * 6.5), audioBitsPerSecond: 160_000 });
    this.rec.ondataavailable = (e) => { if (e.data.size) this.bouts.push(e.data); }; this.rec.onerror = () => { this.coupe = true; fini(null, ext); this.libere(); };
    this.rec.onstop = () => { const b = this.bouts; this.bouts = []; this.libere(); if (!this.coupe) fini(b.length ? new Blob(b, { type: type.split(';')[0] }) : null, ext); };
    aFilmer.image = (cv) => {
      if (cv !== source) return; const t = performance.now(); if (t - this.vu < 30) return; this.vu = t; if (!this.debut) this.debut = t; const q = (t - this.debut) / 1000; g.drawImage(cv, 0, 0, c.width, c.height);
      // Le lieu s'affiche au début, puis s'efface.
      const o = Math.min(1, q / 0.6) * Math.max(0, Math.min(1, (4.2 - q) / 0.9)); if (q < 4.3) { const u = Math.min(c.width, c.height) / 100; g.globalAlpha = o; g.fillStyle = '#fff'; g.shadowColor = 'rgb(0 0 0 / .8)'; g.shadowBlur = u * 2; g.font = `700 ${u * 6}px ${police}`; g.fillText(this.titre, u * 5, c.height - u * 11); g.font = `400 ${u * 3}px ${police}`; g.fillText(L('Filmé dans Apogée', 'Filmed in Apogée'), u * 5, c.height - u * 6); g.globalAlpha = 1; g.shadowBlur = 0; }
    };
    this.rec.start(1000);
  }
  arrete() { if (this.rec.state !== 'inactive') this.rec.stop(); }
  abandonne() { this.coupe = true; this.arrete(); this.libere(); }
  private libere() { aFilmer.image = null; if (this.son) { try { sortie()?.disconnect(this.son); } catch { /* déjà débranché */ } this.son = null; } this.flux.getTracks().forEach((t) => t.stop()); }
}
