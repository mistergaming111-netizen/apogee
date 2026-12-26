/**
 * Arriver sur un monde qui a une atmosphère. Curiosity (6 août 2012) et Huygens (14 janvier 2005), avec leurs masses, leurs parachutes et l'air de chaque monde.
 * Le calcul suit l'altitude, la vitesse et l'angle de chute ; le joueur choisit les moments.
 */
export type Quoi = 'curiosity' | 'huygens';
export type Geste = 'parachute' | 'bouclier' | 'moteurs' | 'grue' | 'cables' | 'petit';
export type Echec = 'dechire' | 'tard' | 'essence' | 'ecrase' | 'pile';
const RT = 3.3895e6;
/** Masse volumique de l'air de Mars, en kg/m³. */
export const airMars = (h: number) => 0.0158 * Math.exp(-h / (h > 40_000 ? 9000 : 10_200));
export const airTitan = (h: number) => 5.4 * Math.exp(-h / 20_600);
export class Descente {
  h: number; v: number; /** Angle sous l'horizontale, en radians. */ pente: number; t = 0; g = 0; chaleur = 0; fait = new Set<Geste>(); quand: Partial<Record<Geste, number>> = {}; carburant = 1; pousse = 0; fini = false; /** Écrasé. */ mort = false; echec?: Echec; /** Longueur des câbles de la grue, en mètres. */ cable = 0; contact = 0; ventes = 0;
  constructor(readonly quoi: Quoi, public auto: boolean) { if (quoi === 'curiosity') [this.h, this.v, this.pente] = [125_000, 5845, 0.27]; else [this.h, this.v, this.pente] = [157_000, 385, 1.05]; }
  /** Ce que l'équipage du calcul attend maintenant. */
  get attendu(): Geste | null { const f = this.fait; if (this.fini || this.echec) return null; if (this.quoi === 'huygens') return !f.has('parachute') ? 'parachute' : !f.has('bouclier') ? 'bouclier' : !f.has('petit') ? 'petit' : null; return !f.has('parachute') ? 'parachute' : !f.has('bouclier') ? 'bouclier' : !f.has('moteurs') ? 'moteurs' : !f.has('grue') ? 'grue' : this.contact && !f.has('cables') ? 'cables' : null; }
  /** 0 : trop tôt. 1 : c'est le moment. 2 : cela devient trop tard. */
  get moment(): 0 | 1 | 2 {
    const { h, v } = this; const depuis = (g: Geste) => this.t - (this.quand[g] ?? this.t);
    switch (this.attendu) {
      case 'parachute': return this.quoi === 'huygens' ? (this.t < 2.5 ? 0 : 1) : v > 520 ? 0 : h < 7500 ? 2 : 1;
      case 'bouclier': return depuis('parachute') < (this.quoi === 'huygens' ? 30 : 12) ? 0 : this.quoi === 'curiosity' && h < 3500 ? 2 : 1;
      case 'petit': return depuis('parachute') < 600 ? 0 : depuis('parachute') > 1500 ? 2 : 1;
      case 'moteurs': return h > 2300 ? 0 : h < 1100 ? 2 : 1;
      case 'grue': return h > 28 ? 0 : 1;
      case 'cables': return 1;
      default: return 0;
    }
  }
  /** Le bouton du joueur. Rend faux si la machine refuse. */
  agis(): boolean {
    const g = this.attendu; if (!g) return false; const m = this.moment;
    if (m === 0) { if (g === 'parachute' && this.quoi === 'curiosity') { if (this.v > 900) return false; this.echec = 'dechire'; } else if (g !== 'moteurs' || this.h > 6000) return false; }
    this.fait.add(g); this.quand[g] = this.t; return true;
  }
  /** Le vrai déroulé, pour regarder ou pour aider. */
  private seul() { const { h, v, t } = this; const g = this.attendu; const d = t - (this.quand.parachute ?? t); if ((g === 'parachute' && (this.quoi === 'huygens' ? t > 3 : v < 410)) || (g === 'bouclier' && d > (this.quoi === 'huygens' ? 33 : 20)) || (g === 'petit' && d > 900) || (g === 'moteurs' && h < 1600) || (g === 'grue' && h < 20.5) || (g === 'cables' && t - this.contact > 1.2)) this.agis(); }
  /** Accélération du temps qui garde le spectacle lisible. */
  get allure() { const { h, fait: f } = this; if (this.quoi === 'curiosity') return !f.has('parachute') ? (h > 60_000 ? 7 : this.v < 900 ? 2 : 4.5) : f.has('moteurs') ? (h > 60 ? 1.4 : 1) : this.t - this.quand.parachute! < 9 ? 1 : h < 2600 ? 1.6 : 3; if (!f.has('parachute')) return 1; const d = this.t - this.quand.parachute!; if (d < 12) return 1; if (!f.has('bouclier')) return 4; const b = this.t - this.quand.bouclier!; if (b < 10) return 1; if (f.has('petit') && this.t - this.quand.petit! < 10) return 1; const k = Math.max(0, Math.min(1, (h - 60) / 4000)); return 1 + 84 * k ** 0.75; }
  pas(dt: number) {
    if (this.fini || this.mort) return; if (this.auto) this.seul(); this.t += dt; const mars = this.quoi === 'curiosity'; const f = this.fait; const rho = mars ? airMars(this.h) : airTitan(this.h); const g0 = mars ? 3.71 * (RT / (RT + this.h)) ** 2 : 1.35 * (2575e3 / (2575e3 + this.h)) ** 2; const R = (mars ? RT : 2575e3) + this.h; const { v, pente: p } = this;
    const ouvre = (g: Geste, s: number) => (f.has(g) ? Math.min(1, (this.t - this.quand[g]!) / s) : 0);
    if (mars && f.has('moteurs')) {
      // Huit moteurs : plein régime pour casser la chute, puis une descente à vitesse tenue.
      const m = 2400; const h = this.h; const vz = v * Math.sin(p); const but = h > 26 ? Math.max(0.75, Math.sqrt(2 * 4.6 * (h - 26)) * 0.96) : 0.75; const but2 = this.contact ? 0 : !f.has('grue') && h < 20 ? Math.max(0, (h - 14) * 0.12) : but; const max = this.carburant > 0 ? 24_800 : 0; const T = Math.max(0, Math.min(max, m * (g0 + (vz - but2) * 1.6))); this.pousse = T / 24_800; this.carburant = Math.max(0, this.carburant - (T / 2150 / 387) * dt);
      const a = g0 - T / m; const w = Math.max(this.contact ? 0 : -2, vz + a * dt); this.g = T / m / 9.81; const vx = v * Math.cos(p) * Math.exp(-dt * 0.35); this.v = Math.hypot(w, vx); this.pente = Math.atan2(w, vx); this.h -= w * dt; if (f.has('grue')) this.cable = Math.min(7.5, this.cable + 1.15 * dt);
      const bas = this.h - this.cable; if (bas <= 0 && !this.contact) { if (w > 2.5) { this.echec ??= this.carburant ? 'ecrase' : 'essence'; this.mort = true; this.h = this.cable; return; } this.contact = this.t; } if (this.contact) { this.h = this.cable; this.v = 0; if (f.has('cables') && this.t - this.quand.cables! > 5) this.fini = true; } return;
    }
    // Aire de traînée : la capsule seule, puis les parachutes qui se gonflent.
    let S = mars ? (f.has('bouclier') ? 15 : 24.5) : 5.2; let m = mars ? (f.has('bouclier') ? 2920 : 3300) : f.has('bouclier') ? 202 : 320; const d = ouvre('parachute', mars ? 1.6 : 2.2); if (this.echec !== 'dechire') S += d * d * (mars ? 205 : 27); if (!mars && f.has('petit')) S = 5.2 * 0.4 + 27 * (1 - ouvre('petit', 1)) + 2.5 * ouvre('petit', 2);
    const D = (0.5 * rho * v * v * S) / m; const L = mars && !f.has('parachute') ? D * 0.24 * (v > 2600 ? 0.6 : 1.25) : 0; this.g = Math.hypot(D, L) / 9.81; this.chaleur = mars && !f.has('parachute') ? Math.min(1, (Math.sqrt(rho) * (v / 1000) ** 3) / 5.6) : 0; if (mars && !f.has('parachute')) m = 3300;
    this.v = Math.max(0.1, v + (g0 * Math.sin(p) - D) * dt); this.pente = Math.max(-0.1, Math.min(Math.PI / 2, p + ((g0 / v - v / R) * Math.cos(p) - L / v) * dt)); this.h -= this.v * Math.sin(this.pente) * dt;
    if (!mars && this.t > 219 * 60) { this.echec = 'pile'; this.fini = true; }
    if (this.h <= 0) { this.h = 0; if (!mars && f.has('petit')) { this.contact = this.t; this.fini = true; } else if (!mars && f.has('parachute')) { this.contact = this.t; this.fini = true; } else { this.echec ??= 'ecrase'; this.mort = true; } }
  }
}
