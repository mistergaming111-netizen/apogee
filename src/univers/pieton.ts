import { allure, APPEL, type Astronaute } from './astronaute';
import { altitude, type Terrain } from './terrain';

/** Quelqu'un qui marche, saute et regarde autour de lui : la version courte de la marche au sol, pour descendre d'un engin en cours de route. */
const cale = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export class Pieton {
  x = 0; z = 0; sol = 0; /** Hauteur des pieds. */ h = 0; cap = 0; pas = 0; v = 0; air = 0; yaw = 0; pitch = -0.08; loin = 5; private vx = 0; private vz = 0; private vy = 0; private saute = false; /** Temps qui reste avant que les pieds quittent le sol. */ private appel = 0; private elan = 0;
  constructor(private e: Terrain, private moi: Astronaute, private pose: (cote: number, court: number) => void, private choc: (v: number) => void) {}
  arrive(x: number, z: number, cap: number, yaw: number) { Object.assign(this, { x, z, cap, yaw, pitch: -0.08, h: 0, vx: 0, vz: 0, vy: 0, v: 0, air: 0, pas: 0, saute: false, appel: 0 }); this.sol = altitude(this.e.m, x, z); this.e.x = x; this.e.z = z; this.e.sol = this.sol; }
  bondit(elan = 2.7) { if (this.saute || this.appel > 0) return; this.appel = APPEL; this.elan = elan; }
  avance(dt: number, av: number, co: number, court: boolean) {
    if (this.appel > 0) { this.appel -= dt; if (this.appel <= 0) { this.saute = true; this.vy = this.elan; } }
    const { e } = this; const n = Math.hypot(av, co) || 1; const v = (court ? 16 : 5.5) * Math.min(1, Math.hypot(av, co)); const [sy, cy] = [Math.sin(this.yaw), Math.cos(this.yaw)]; const k = 1 - Math.exp(-dt * (this.saute ? 0.6 : 11)); this.vx += (((-sy * av + cy * co) / n) * v - this.vx) * k; this.vz += (((-cy * av - sy * co) / n) * v - this.vz) * k; this.v = Math.hypot(this.vx, this.vz);
    this.air += ((this.saute ? 1 : 0) - this.air) * Math.min(1, dt * 7); if ((av || co) && this.v > 0.4) this.cap += cale(Math.atan2(this.vx, this.vz) - this.cap) * (1 - Math.exp(-dt * 11));
    if (this.v > 0.05 || e.coince(this.x, this.z, this.h)) {
      const avant = this.sol; e.sol = this.sol; e.x = this.x; e.z = this.z; e.marche(this.x + this.vx * dt, this.z + this.vz * dt, this.h); this.x = e.x; this.z = e.z; const s = altitude(e.m, this.x, this.z);
      if (this.saute) { this.h -= s - avant; this.sol = s; } else { this.sol = Math.max(s - 0.05, this.sol + (s - this.sol) * Math.min(1, dt * 14)); const p0 = this.pas; const al = allure(this.v, e.m.g); this.pas += (this.v * dt * Math.PI) / al.enjambee; const c = Math.floor(this.pas / Math.PI + 0.5); if (Math.floor(p0 / Math.PI + 0.5) !== c) e.imprime(this.x, this.z, this.cap, c % 2 ? 1 : -1, al.portee * 0.45); if (Math.floor(p0 / Math.PI + 0.5) !== c && this.v > 1.2) this.pose(c % 2 ? 1 : -1, Math.max(0, Math.min(1, (this.v - 5) / 9))); }
    } else { this.vx = this.vz = 0; if (!this.saute) this.pas = 0; }
    if (this.saute) { this.h += this.vy * dt - 0.5 * e.m.g * dt * dt; this.vy -= e.m.g * dt; if (this.h <= 0) { this.h = 0; this.saute = false; this.choc(Math.abs(this.vy)); } }
  }
  /** Caméra derrière l'épaule : elle se rapproche quand le terrain ou une machine la gêne. */
  camera() {
    const { e } = this; const [sy, cy, sp, cp] = [Math.sin(this.yaw), Math.cos(this.yaw), Math.sin(this.pitch), Math.cos(this.pitch)]; const oeil = this.sol + this.h + 1.7; let [x, y, z, g] = [this.x, oeil, this.z, this.sol];
    for (let r = this.loin; r > 1.6; r *= 0.82) { x = this.x + sy * cp * r; z = this.z + cy * cp * r; y = oeil + 0.34 - sp * r; g = altitude(e.m, x, z); const monte = g + 0.42 - y; if (monte > 0) y = g + 0.42; if (monte < Math.max(2.2, r * 0.45) && !e.plein(x, z)) break; }
    e.x = x; e.z = z; e.sol = g; e.haut = y - g; e.yaw = this.yaw; e.pitch = this.pitch; e.penche = 0;
    this.moi.place({ x: this.x, y: this.sol + this.h, z: this.z, cap: this.cap, pas: this.pas, v: this.v, air: this.air, vu: true, appel: this.appel > 0 ? Math.sin(((APPEL - this.appel) / APPEL) * Math.PI * 0.6) : 0 });
  }
}
