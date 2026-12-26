import { allure, APPEL, effort, lance, vitesse, type Astronaute } from './astronaute';
import { longe, part, ressort, Suivi } from './suivi';
import { altitude, type Terrain } from './terrain';

/** Quelqu'un qui marche, saute et regarde autour de lui : la version courte de la marche au sol, pour descendre d'un engin en cours de route. */
const cale = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export class Pieton {
  x = 0; z = 0; sol = 0; /** Hauteur des pieds. */ h = 0; cap = 0; pas = 0; v = 0; air = 0; yaw = 0; pitch = -0.08; loin = 5; private suivi = new Suivi(); private vCap = 0; private vx = 0; private vz = 0; private vy = 0; private saute = false; /** Temps qui reste avant que les pieds quittent le sol. */ private appel = 0; private elan = 0; /** Grandes foulées : on file jusqu'au prochain arrêt. */ file = false;
  constructor(private e: Terrain, private moi: Astronaute, private pose: (cote: number, court: number) => void, private choc: (v: number) => void) {}
  arrive(x: number, z: number, cap: number, yaw: number) { Object.assign(this, { x, z, cap, yaw, pitch: -0.08, h: 0, vx: 0, vz: 0, vy: 0, v: 0, air: 0, pas: 0, saute: false, appel: 0 }); this.suivi.recadre(); this.vCap = 0; this.sol = altitude(this.e.m, x, z); this.e.x = x; this.e.z = z; this.e.sol = this.sol; }
  bondit(elan = 2.7) { if (this.saute || this.appel > 0) return; this.appel = APPEL; this.elan = elan; }
  avance(dt: number, av: number, co: number, court: boolean) {
    if (this.appel > 0) { this.appel -= dt; if (this.appel <= 0) { this.saute = true; this.vy = this.elan; } }
    const { e } = this; const n = Math.hypot(av, co) || 1; const va = Math.min(1, Math.hypot(av, co)); if (!va && this.v < 0.3) this.file = false; const v = vitesse(this.file ? 'file' : court ? 'course' : 'marche', e.m.g) * va; const [sy, cy] = [Math.sin(this.yaw), Math.cos(this.yaw)]; [this.vx, this.vz] = lance(this.vx, this.vz, ((-sy * av + cy * co) / n) * v, ((-cy * av - sy * co) / n) * v, e.m.g, dt, this.saute); this.v = Math.hypot(this.vx, this.vz);
    this.air += ((this.saute ? 1 : 0) - this.air) * part(dt, 7); if ((av || co) && this.v > 0.1) [this.cap, this.vCap] = ressort(this.cap, this.vCap, this.cap + cale(Math.atan2(this.vx, this.vz) - this.cap), 12, dt); else this.vCap = 0;
    if (this.v > 0.05 || va || e.coince(this.x, this.z, this.h)) {
      const avant = this.sol; const [x0, z0] = [this.x, this.z]; e.sol = this.sol; e.x = this.x; e.z = this.z; e.marche(this.x + this.vx * dt, this.z + this.vz * dt, this.h); this.x = e.x; this.z = e.z; if (!this.saute) { [this.vx, this.vz] = longe(this.vx, this.vz, (this.x - x0) / dt, (this.z - z0) / dt, dt); this.v = Math.hypot(this.vx, this.vz); } const s = altitude(e.m, this.x, this.z);
      if (this.saute) { this.h -= s - avant; this.sol = s; } else { this.sol = Math.max(s - 0.05, this.sol + (s - this.sol) * part(dt, 14)); const p0 = this.pas; const al = allure(this.v, e.m.g); this.pas += (this.v * dt * Math.PI) / al.enjambee; const c = Math.floor(this.pas / Math.PI + 0.5); if (Math.floor(p0 / Math.PI + 0.5) !== c) e.imprime(this.x, this.z, this.cap, c % 2 ? 1 : -1, al.avant); if (Math.floor(p0 / Math.PI + 0.5) !== c && this.v > 0.3) this.pose(c % 2 ? 1 : -1, effort(this.v)); }
    } else { this.vx = this.vz = 0; this.v = 0; if (!this.saute) this.pas = Math.round(this.pas / Math.PI) * Math.PI; }
    if (this.saute) { this.h += this.vy * dt - 0.5 * e.m.g * dt * dt; this.vy -= e.m.g * dt; if (this.h <= 0) { this.h = 0; this.saute = false; this.choc(Math.abs(this.vy)); } }
  }
  /** Caméra derrière l'épaule : elle se rapproche quand le terrain ou une machine la gêne. */
  camera(dt: number) {
    const { e } = this; const dedans = this.suivi.pied(e, this.x, this.sol + this.h + 1.7, this.z, this.yaw, this.pitch, this.loin, dt); e.yaw = this.yaw; e.pitch = this.pitch; e.penche = 0;
    this.moi.place({ x: this.x, y: this.sol + this.h, z: this.z, cap: this.cap, pas: this.pas, v: this.v, air: this.air, vu: !dedans, appel: this.appel > 0 ? Math.sin(((APPEL - this.appel) / APPEL) * Math.PI * 0.6) : 0 });
  }
}
