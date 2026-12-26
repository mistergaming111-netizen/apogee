import { station } from '../lib/iss';
import { Globe } from './globe';

/** Ouvre la scène près de la Station, au vrai endroit de son orbite, et choisit une heure où le Soleil vient de se lever devant elle. */
export async function orbite(hote: HTMLElement, vivant: () => boolean) {
  const { e } = await station(); if (!vivant()) return null; const c = document.createElement('canvas'); c.className = 'block h-full w-full cursor-grab touch-none active:cursor-grabbing'; hote.replaceChildren(c); const g = new Globe(c, e); g.bord = true;
  const V = { lat: 0, lon: 0 }; let t = Date.now(); let avant = true; for (let i = 0; i < 200; i++, t += 30_000) { g.regle(t, V, false); const jour = g.auJour; if (jour && !avant) break; avant = jour; } t += 7 * 60_000; g.taille(); return { g, c, t, V };
}
