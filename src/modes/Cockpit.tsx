import { ChevronsDown, ChevronsUp, Footprints, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as T from 'three';
import type { Mode } from '../data/modes';
import { engine, quindar, sfx } from '../lib/audio';
import { alarme, jet, pose as touche } from '../lib/effets';
import { allege } from '../lib/confort';
import { L } from '../lib/i18n';
import { lecteur, useLecteur, useManette, vibre } from '../lib/manette';
import { recordResult, unlock } from '../lib/storage';
import { num } from '../lib/unites';
import { useHeld } from '../lib/useLoop';
import { decor, voisine } from '../univers/Sol';
import { sens } from '../lib/regard';
import { construis, MACHINES } from '../univers/poses';
import { eboulis } from '../univers/rovers';
import { altitude, crateres, Terrain } from '../univers/terrain';

/** Module lunaire en fin de descente : masse, poussée et consommation d'Apollo 11. */
const G = 1.62; const SECHE = 6830; const ISP = 3050; const RESERVE = 640; const POUSSEE = 27_000; const D = Math.PI / 180;
const TOUCHES = { ArrowUp: 'av', ArrowDown: 'ar', ArrowLeft: 'g', ArrowRight: 'd', KeyW: 'haut', KeyZ: 'haut', KeyS: 'bas', Space: 'f' };
type Held = React.MutableRefObject<Record<string, boolean>>;
const Tenir = ({ k, held, label, nom, touche, children, className = '', vise, actif }: { k: string; held: Held; label: string; /** Ce que fait le bouton, écrit dessus. */ nom: string; touche: string; children?: ReactNode; className?: string; /** Le guide le montre. */ vise?: boolean; actif?: boolean }) => { const off = () => (held.current[k] = false); return <button className={`flex h-14 min-w-0 select-none flex-col items-center justify-center rounded border px-1 text-sm font-semibold leading-tight [touch-action:none] active:bg-soleil active:text-nuit sm:text-base [&>span>svg]:shrink-0 ${actif ? 'border-papier bg-papier text-nuit' : vise ? 'border-soleil bg-soleil/20 text-papier shadow-[0_0_0_2px_#ffb454,0_0_18px_rgba(255,180,84,.45)]' : 'border-papier/30 bg-[#23262b] text-papier hover:border-papier/70'} ${className}`} onPointerDown={(e) => { e.preventDefault(); (e.target as Element).setPointerCapture?.(e.pointerId); held.current[k] = true; }} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off} onContextMenu={(e) => e.preventDefault()} aria-label={label} data-testid={`ck-${k}`} data-vise={vise || undefined} aria-pressed={actif}><span className="flex items-center gap-1.5">{children}<span className="whitespace-nowrap">{nom}</span></span><span className={`hidden text-[13px] font-medium [@media(pointer:fine)]:block ${actif ? 'text-nuit/70' : 'text-papier/65'}`}>{touche}</span></button>; };
const Chiffre = ({ nom, v, u, sous, rouge }: { nom: string; v: string; u: string; sous?: string; rouge?: boolean }) => <div className="min-w-0 rounded bg-black px-1.5 py-1.5 sm:px-3"><p className="truncate text-[13px] text-papier/70 sm:text-sm">{nom}</p><p className={`whitespace-nowrap leading-tight tabular-nums ${rouge ? 'text-[#ff8a6b]' : ''}`}><b className="text-xl sm:text-3xl">{v}</b> <span className="text-sm">{u}</span></p>{sous && <p className="hidden truncate text-sm tabular-nums text-papier/60 sm:block">{sous}</p>}</div>;
interface Tableau { h: number; vs: number; va: number; vl: number; sec: number; k: number; tan: number; rou: number; cons: number; poussee: number; /** Freinage automatique en cours. */ auto: boolean; /** Quoi faire maintenant, et avec quel bouton. */ guide: string; vise: string; sous: string; sur: boolean }
interface Bilan { ok: boolean; titre: string; dit: string; v: number; reste: number }
const DEPART: Tableau = { h: 230, vs: -5, va: 24, vl: 0, sec: 150, k: 1, tan: 10, rou: 0, cons: -5, poussee: 0.4, auto: false, guide: '', vise: '', sous: '', sur: true };

export function Cockpit({ meta }: { meta: Mode }) {
  const [partie, setPartie] = useState(0);
  return <Descente key={partie} meta={meta} encore={() => setPartie((n) => n + 1)} auto={partie > 0} />;
}
function Descente({ meta, encore, auto }: { meta: Mode; encore: () => void; auto: boolean }) {
  const cv = useRef<HTMLDivElement>(null); const held = useHeld(true, TOUCHES); const [ready, setReady] = useState(false); const [fail, setFail] = useState(false);
  const [vol, setVol] = useState(auto); const enVol = useRef(auto); enVol.current = vol; const [b, setB] = useState<Tableau>(DEPART); const [mots, setMots] = useState<string[]>([]); const [bilan, setBilan] = useState<Bilan | null>(null);
  useEffect(() => {
    const c = document.createElement('canvas'); c.className = 'block h-full w-full cursor-grab touch-none active:cursor-grabbing'; cv.current!.replaceChildren(c); const lieu = decor('lune'); const { m, sun, wide, S } = lieu; const mince = allege();
    let e: Terrain; try { e = new Terrain(c, m, { dir: S, large: (wide / 2) * D, teinte: sun }, mince, false, true, []); } catch { setFail(true); return; }
    const astres = voisine('lune', lieu); const cap = Math.atan2(m.col[0], m.col[1]); const [fx, fz] = [Math.sin(cap), Math.cos(cap)]; const [dx, dz] = [-fz, fx]; // avant, et droite
    // L'ordinateur vise un cratère, comme le vrai 20 juillet 1969.
    const trous = crateres(m, e.x, e.z, 1500).filter((q) => q.r > 34 && q.r < 90).sort((p, q) => Math.abs(p.r - 55) + p.d / 40 - Math.abs(q.r - 55) - q.d / 40); const trou = trous[0] ?? { x: e.x, z: e.z, r: 50, d: 0 };
    const champ = eboulis(m, trou, mince ? 42 : 70); e.piece(champ.geo).makeTranslation(trou.x, champ.y0, trou.z);
    const sol = (x: number, z: number) => altitude(m, x, z, 0.8); const ici = sol(trou.x - fx * trou.r * 1.3, trou.z - fz * trou.r * 1.3);
    const p = { x: trou.x - fx * 640, z: trou.z - fz * 640, y: ici + DEPART.h, vx: fx * 24, vz: fz * 24, vy: -5, tan: 10 * D, rou: 0, cons: -5, fuel: RESERVE, a: 0.4, auto: false }; let [oy, op] = [0, 0];
    const ombre = e.piece(construis(MACHINES.lune[0]), true, false); const q = new T.Quaternion(); const un = new T.Vector3(1, 1, 1);
    let [raf, last, t, bord] = [0, 0, 0, 0]; let fini = false; let dead = false; let [avA, avR, sonne] = [0, 0, 0]; let motor: ReturnType<typeof engine> | null = null; const dits = new Set<string>(); let pose = 0;
    const dit = (cle: string, s: string) => { if (dits.has(cle)) return; dits.add(cle); quindar(0); setMots((l) => [...l.slice(-2), s]); };
    const image = () => {
      const h = p.y - sol(p.x, p.z); e.x = p.x; e.z = p.z; e.sol = altitude(m, p.x, p.z); e.haut = Math.max(1.2, p.y + 4.9 - e.sol); e.yaw = cap + Math.PI + oy; e.pitch = -26 * D + p.tan + op; e.penche = -p.rou; q.setFromAxisAngle(new T.Vector3(0, 1, 0), cap); ombre.compose(new T.Vector3(p.x, p.y, p.z), q, un);
      const f = fini ? Math.max(0, 1 - (t - pose) * 1.6) : 1; e.souffle(p.x, p.z, t, f * p.a * 3.6 * Math.max(0, 1 - Math.max(0, h) / 36) ** 1.3); e.astres(astres, sun); e.dessine(t);
    };
    const lis = lecteur(); let secoue = 0;
    const avance = (dt: number) => {
      t += dt; if (fini || !enVol.current) return; const g = lis(); const k: Record<string, boolean> = g ? { ...held.current } : held.current;
      if (g) { const s = 0.4; k.av ||= g.y > s || g.tient('haut'); k.ar ||= g.y < -s || g.tient('bas'); k.g ||= g.x < -s || g.tient('gauche'); k.d ||= g.x > s || g.tient('droite'); k.haut ||= g.rt > 0.3; k.bas ||= g.lt > 0.3; k.f ||= g.tient('a'); if (g.rx || g.ry) { oy = Math.max(-1.2, Math.min(1.2, oy - g.rx * dt * 1.4)); op = Math.max(-0.75, Math.min(0.6, op + g.ry * dt)); } if ((secoue -= dt) < 0) { secoue = 0.12; vibre(p.a * 0.12, 130); } } const va = p.vx * fx + p.vz * fz; const vl = p.vx * dx + p.vz * dz; const h = p.y - sol(p.x, p.z);
      // On penche tant que la touche est tenue, puis le module se redresse seul. Le freinage automatique reste enclenché jusqu'à la prochaine direction.
      const vers = (a: number, b2: number) => a + Math.max(-10 * D * dt, Math.min(10 * D * dt, b2 - a));
      const [a, r] = [(k.ar ? 1 : 0) - (k.av ? 1 : 0), (k.d ? 1 : 0) - (k.g ? 1 : 0)]; if (a !== avA || r !== avR) { if (a !== avA) jet(0); if (r !== avR) jet(r || -avR); [avA, avR] = [a, r]; } if (a || r) p.auto = false; else if (k.f) p.auto = true;
      if (p.auto) { p.tan = vers(p.tan, Math.max(-20, Math.min(22, va * 5)) * D); p.rou = vers(p.rou, Math.max(-20, Math.min(20, -vl * 5)) * D); } else { p.tan = vers(p.tan, a * 22 * D); p.rou = vers(p.rou, r * 22 * D); }
      p.cons = Math.max(-12, Math.min(3, p.cons + ((k.haut ? 1 : 0) - (k.bas ? 1 : 0)) * 2.2 * dt));
      const masse = SECHE + p.fuel; const co = Math.cos(p.tan) * Math.cos(p.rou); const F = p.fuel > 0 ? Math.max(4700, Math.min(POUSSEE, (masse * (G + (p.cons - p.vy) * 0.9)) / co)) : 0; p.a += (F / POUSSEE - p.a) * Math.min(1, dt * 6); const acc = (p.a * POUSSEE) / masse; if (p.fuel > 0) p.fuel = Math.max(0, p.fuel - (F / ISP) * dt); else p.a = 0;
      const aa = -acc * Math.sin(p.tan); const al = acc * Math.sin(p.rou); p.vx += (aa * fx + al * dx) * dt; p.vz += (aa * fz + al * dz) * dt; p.vy += (acc * co - G) * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; motor?.set(0.25 + p.a * 0.75);
      const sec = (p.fuel * ISP) / (masse * G); const vh = Math.hypot(va, vl); if ((sec < 60 || (h < 60 && p.vy < -5)) && t - sonne > (sec < 20 ? 1.2 : 4)) { sonne = t; alarme(); } const cale = (n: number) => `${num(n)} m, ${L('descente', 'down')} ${num(Math.max(0, -p.vy), 1)}, ${va >= 0 ? L('avant', 'forward') : L('arrière', 'back')} ${num(Math.abs(va), 1)}.`;
      dit('go', L('Houston : Eagle, vous pouvez vous poser.', 'Houston: Eagle, you are go for landing.')); if (h < 180) dit('roc', L('Armstrong : Un champ de rochers, droit devant.', 'Armstrong: Pretty rocky area, dead ahead.')); for (const n of [150, 100, 60, 30, 15]) if (h < n) dit(`h${n}`, `Aldrin : ${cale(n)}`); if (h < 22) dit('dust', L('Aldrin : On soulève de la poussière.', 'Aldrin: Picking up some dust.')); if (sec < 60) dit('s60', L('Houston : 60 secondes.', 'Houston: 60 seconds.')); if (sec < 30) dit('s30', L('Houston : 30 secondes.', 'Houston: 30 seconds.')); if (p.fuel <= 0) dit('sec', L('Aldrin : Réservoirs vides.', 'Aldrin: Tanks are dry.'));
      // Contact : les tiges sous les pieds touchent à 1,70 m, puis le sol.
      if (h < 1.7 && h > 0) dit('contact', L('Aldrin : Contact.', 'Aldrin: Contact light.'));
      const relief = [[4.3, 0], [-4.3, 0], [0, 4.3], [0, -4.3]].map(([a, r]) => sol(p.x + fx * a + dx * r, p.z + fz * a + dz * r)); const bas = Math.max(...relief) - 0.15; if (p.y > bas) return;
      fini = true; pose = t; vibre(0.35 - p.vy * 0.2, 320); motor?.stop(); p.y = bas; const pente = Math.atan(Math.max(Math.abs(relief[0] - relief[1]), Math.abs(relief[2] - relief[3])) / 8.6) / D; const roc = [...e.rochers(p.x, p.z, 3.6), ...champ.blocs.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 3.8)].reduce((a, r) => Math.max(a, r.haut), 0); const v = -p.vy;
      const [ok, titre, texte] = v > 3 ? [false, L('Trop vite', 'Too fast'), L(`Le module touche à ${num(v, 1)} m/s. Ses jambes étaient prévues pour encaisser 3 m/s.`, `The module hit at ${num(v, 1)} m/s. Its legs were built to take 3 m/s.`)] : vh > 1.3 ? [false, L('Il bascule', 'It tips over'), L(`Encore ${num(vh, 1)} m/s de vitesse horizontale : un pied accroche, le module se renverse. La limite était de 1,2 m/s.`, `Still ${num(vh, 1)} m/s of sideways speed: a foot catches and the module goes over. The limit was 1.2 m/s.`)] : pente > 12 ? [false, L('Trop en pente', 'Too steep'), L(`Le sol penche de ${num(pente)}°. Au-delà de 12°, l’étage de remontée ne pouvait plus décoller à coup sûr.`, `The ground slopes ${num(pente)}°. Beyond 12°, the ascent stage could not be sure of lifting off.`)] : roc > 0.75 ? [false, L('Un rocher sous le module', 'A boulder under the module'), L(`Il mesure ${num(roc, 1)} m et a crevé la tuyère. C’est ce qu’Armstrong voulait éviter en continuant plus loin.`, `It is ${num(roc, 1)} m tall and has crushed the engine bell. This is what Armstrong avoided by flying on.`)] : [true, L('L’Aigle s’est posé', 'The Eagle has landed'), L(`Contact à ${num(v, 1)} m/s, avec ${num(sec)} secondes de carburant. Armstrong en avait environ 45 d’après l’analyse faite après le vol, alors que Houston en annonçait moins de 30.`, `Touchdown at ${num(v, 1)} m/s, with ${num(sec)} seconds of fuel. Armstrong had about 45 according to the post-flight analysis, while Houston was calling less than 30.`)];
      if (ok) { touche(v); quindar(0.6); sfx.victory(); unlock('aigle'); if (v < 0.6) unlock('sangfroid'); } else { sfx.boom(); if (navigator.vibrate) navigator.vibrate(200); }
      recordResult({ mode: 'cockpit', daily: false, won: ok, points: ok ? Math.round(50 + sec * 0.6 + (3 - v) * 10) : 5, mark: ok ? Math.round(sec) : 0 }); setBilan({ ok, titre, dit: texte, v, reste: sec }); setVol(false);
    };
    const net = (x: number) => (Math.abs(x) < 0.05 ? 0 : x); /** Ce qu'il y a sous le module, puis la prochaine chose à faire. */
    const conseil = () => {
      const h = p.y - sol(p.x, p.z); const va = p.vx * fx + p.vz * fz; const vl = p.vx * dx + p.vz * dz; const vh = Math.hypot(va, vl); const f = (a: number, r: number) => sol(p.x + fx * a + dx * r, p.z + fz * a + dz * r); const pente = Math.atan(Math.max(Math.abs(f(4.3, 0) - f(-4.3, 0)), Math.abs(f(0, 4.3) - f(0, -4.3))) / 8.6) / D; const roc = [...e.rochers(p.x, p.z, 4), ...champ.blocs.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 4.2)].some((r) => r.haut > 0.7); const sur = pente < 11 && !roc;
      const sous = roc ? L('un rocher', 'a boulder') : pente >= 11 ? L(`une pente de ${num(pente)}°`, `a ${num(pente)}° slope`) : L('sol plat, tu peux te poser', 'flat ground, safe to land');
      const reste = trou.r * 1.9 - ((p.x - trou.x) * fx + (p.z - trou.z) * fz); const arret = (va * va) / 1.34 + va * 1.5; const bas = -p.cons; const dire = (guide: string, vise: string) => ({ guide, vise, sous, sur });
      if (h < 45 && -p.vy > 3.2) return dire(L('Trop vite. Appuie sur Monter pour ralentir la descente.', 'Too fast. Press Climb to slow your descent.'), 'haut'); if (h < 45 && vh > 2 && !p.auto) return dire(L('Tu glisses encore. Freine avant de toucher.', 'Still drifting. Brake before you touch down.'), 'f');
      if (reste > (vh < 4 ? 20 : 12)) {
        if (p.auto && vh > 3) return dire(bas > 3 ? L('Freinage en cours. Appuie aussi sur Monter pour descendre moins vite.', 'Braking. Press Climb too, to descend slower.') : L('Freinage en cours, garde ta hauteur.', 'Braking. Hold your height.'), bas > 3 ? 'haut' : '');
        const veut = Math.max(0.5, Math.min(5, (h - 60) / Math.max(8, reste / (va / 2 + 3)))); if (bas > veut + 1.4) return dire(L('Tu descends trop tôt : appuie sur Monter pour ralentir.', 'You are going down too early: press Climb to slow.'), 'haut');
        if (reste > arret + 8) return dire(va < 14 ? L(`Avance : la zone dégagée est à ${num(Math.round(reste / 10) * 10)} m, après le cratère.`, `Fly forward: the clear area is ${num(Math.round(reste / 10) * 10)} m away, past the crater.`) : L(`Laisse filer. Freine dans ${num(Math.max(10, Math.round((reste - arret) / 10) * 10))} m.`, `Let it glide. Brake in ${num(Math.max(10, Math.round((reste - arret) / 10) * 10))} m.`), va < 14 ? 'av' : ''); if (!p.auto && vh > 1) return dire(L('Freine maintenant, tu t’arrêteras juste après le cratère.', 'Brake now and you will stop just past the crater.'), 'f'); if (vh <= 3) return dire(L(`Encore ${num(Math.max(10, Math.round(reste / 10) * 10))} m vers l’avant pour sortir du cratère.`, `Another ${num(Math.max(10, Math.round(reste / 10) * 10))} m forward to clear the crater.`), 'av');
      }
      if (vh > 1 && !p.auto) return dire(L('Freine pour t’arrêter au-dessus du sol plat.', 'Brake to stop above the flat ground.'), 'f'); if (vh > 2) return dire(L('Freinage en cours, garde ta hauteur.', 'Braking. Hold your height.'), bas > 2.5 ? 'haut' : ''); if (!sur && h < 60) return dire(L(`Il y a ${sous} dessous. Décale-toi un peu, puis freine.`, `There is ${sous} below. Move a little, then brake.`), 'av');
      const veut = h > 70 ? 4 : h > 25 ? 2.5 : 1.5; if (bas < veut - 0.8) return dire(L('Zone dégagée : tu peux descendre.', 'Clear ground: you can go down.'), 'bas'); if (bas > veut + 1.2) return dire(L('Le sol approche : appuie sur Monter pour ralentir.', 'The ground is close: press Climb to slow.'), 'haut'); return dire(h < 25 ? L('Parfait. Ne touche plus à rien.', 'Perfect. Hands off.') : L('Très bien, continue comme ça.', 'Very good, keep going like this.'), '');
    };
    const etat = (): Tableau => { const masse = SECHE + p.fuel; return { ...conseil(), auto: p.auto, h: Math.max(0, p.y - sol(p.x, p.z)), vs: p.vy, va: net(p.vx * fx + p.vz * fz), vl: net(p.vx * dx + p.vz * dz), sec: (p.fuel * ISP) / (masse * G), k: p.fuel / RESERVE, tan: Math.abs(p.tan) < 0.5 * D ? 0 : p.tan / D, rou: p.rou / D, cons: net(p.cons), poussee: p.a }; };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); if (last && now - last < 5.5) return; const vrai = last ? now - last : 16; last = now; const dt = Math.min(0.05, vrai / 1000); if (!motor && enVol.current && !fini) motor = engine(150); avance(dt); image(); if (now - bord > 90 && !fini) { bord = now; setB(etat()); }
      e.regle(now, vrai, true);
    };
    if (import.meta.env.DEV) Object.assign(window, { $sol: e, $ck: p, $trou: trou, $h: () => p.y - sol(p.x, p.z), $pas: (n: number, k: Record<string, boolean> = {}) => { Object.assign(held.current, k); for (let i = 0; i < n; i++) avance(1 / 60); image(); setB(etat()); return etat(); } });
    let work = window.setTimeout(function debut() { if (dead) return; if (!e.pret()) { work = window.setTimeout(debut, 30); return; } e.taille(); image(); setReady(true); raf = requestAnimationFrame(loop); }, 40); const ro = new ResizeObserver(() => { if (!e.mort) e.taille(); }); ro.observe(c);
    let tir: [number, number] | null = null; const down = (v: PointerEvent) => { c.setPointerCapture(v.pointerId); tir = [v.clientX, v.clientY]; }; const move = (v: PointerEvent) => { if (!tir) return; oy = Math.max(-1.2, Math.min(1.2, oy + ((v.clientX - tir[0]) * sens(v)) / e.grain)); op = Math.max(-0.75, Math.min(0.6, op + ((v.clientY - tir[1]) * sens(v)) / e.grain)); tir = [v.clientX, v.clientY]; }; const up = () => (tir = null);
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    return () => { dead = true; window.clearTimeout(work); cancelAnimationFrame(raf); ro.disconnect(); motor?.stop(); e.dispose(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const mt = useManette(); const arme = useRef(0); useLecteur(!vol, (g) => { if (!arme.current) arme.current = performance.now(); if (g.presse('a') && ready && performance.now() - arme.current > 700) { arme.current = 0; sfx.click(); if (bilan) encore(); else setVol(true); } });
  const alerte = b.sec < 60; const V = (k: string) => ({ k, held, vise: vol && b.vise === k });
  return (
    <div className="relative h-[calc(100dvh-65px)] min-h-[520px] w-full select-none overflow-hidden bg-black text-papier" data-testid="cockpit" data-ready={ready || fail} data-fin={bilan ? (bilan.ok ? 'ok' : 'non') : ''}>
      <div className={`absolute inset-x-0 top-0 h-[74%] transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}><div ref={cv} className="h-full w-full" /></div>
      {/* La cabine, percée du hublot triangulaire du commandant et de sa graduation de visée. */}
      <svg viewBox="0 0 1000 700" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        <defs><linearGradient id="ck-paroi" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1c1e22" /><stop offset=".68" stopColor="#2b2e33" /><stop offset="1" stopColor="#15171a" /></linearGradient><linearGradient id="ck-verre" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#dfeaff" stopOpacity=".13" /><stop offset=".2" stopColor="#dfeaff" stopOpacity=".03" /><stop offset=".34" stopColor="#dfeaff" stopOpacity="0" /><stop offset=".86" stopColor="#ffe9c8" stopOpacity="0" /><stop offset="1" stopColor="#ffe9c8" stopOpacity=".07" /></linearGradient></defs>
        {/* Le verre : un reflet qui reste sur les bords, le centre est parfaitement clair. */}
        <path fill="url(#ck-verre)" d="M52 24Q22 26 34 66L176 452Q186 482 224 482H776Q814 482 824 452L966 66Q978 26 948 24Z" />
        <path fillRule="evenodd" fill="url(#ck-paroi)" d="M0 0H1000V700H0ZM52 24Q22 26 34 66L176 452Q186 482 224 482H776Q814 482 824 452L966 66Q978 26 948 24Z" />
        <path d="M52 24Q22 26 34 66L176 452Q186 482 224 482H776Q814 482 824 452L966 66Q978 26 948 24Z" fill="none" stroke="#060708" strokeWidth="9" vectorEffect="non-scaling-stroke" /><path d="M44 16Q8 20 24 70L167 457Q179 492 222 492H778Q821 492 833 457L976 70Q992 20 956 16Z" fill="none" stroke="#4b4f56" strokeWidth="2" vectorEffect="non-scaling-stroke" /><path d="M57 31Q33 32 42 66L182 448Q191 474 226 474H774Q809 474 818 448L958 66Q967 32 943 31Z" fill="none" stroke="#cfe0ff" strokeOpacity=".16" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <g stroke="#e9eef5" strokeOpacity=".5" strokeWidth="1.5"><path d="M500 60V452" vectorEffect="non-scaling-stroke" />{[...Array(8)].map((_, i) => <path key={i} d={`M${i % 2 ? 492 : 484} ${84 + i * 50}H${i % 2 ? 508 : 516}`} vectorEffect="non-scaling-stroke" />)}</g>
      </svg>
      {!ready && !fail && <p className="absolute inset-x-0 top-[30%] text-center text-xl" role="status">{L('Approche de la mer de la Tranquillité…', 'Approaching the Sea of Tranquility…')}</p>}
      {fail && <p className="absolute inset-0 z-10 grid place-items-center bg-black p-6 text-center text-xl">{L('Ce navigateur ne sait pas afficher la 3D. Essaie avec Chrome, Edge ou Firefox à jour.', 'This browser cannot display 3D. Try an up-to-date Chrome, Edge or Firefox.')}</p>}
      <div className="pointer-events-none absolute inset-x-0 top-[5%] mx-auto flex max-w-md flex-col items-center gap-1 px-10 text-center text-base leading-snug [text-shadow:0_0_4px_#000,0_0_9px_#000] sm:text-lg" aria-live="polite" data-testid="ck-mots">{vol && mots.map((s, i) => <p key={s} className={i === mots.length - 1 ? 'font-semibold' : 'opacity-55'}>{s}</p>)}</div>
      {(!vol || bilan) && ready && <div className="absolute inset-x-0 top-0 z-10 grid h-[69%] place-items-center p-4"><div className="max-w-xl rounded bg-black/80 p-5 text-center sm:p-7" data-testid="ck-carte">
        <h1 className="text-3xl sm:text-4xl">{bilan ? bilan.titre : meta.name}</h1>
        <p className="mt-3 text-base leading-snug sm:text-lg">{bilan ? bilan.dit : L('20 juillet 1969. À 230 mètres d’altitude, l’ordinateur emmène le module dans un cratère plein de rochers. Neil Armstrong prend les commandes et continue plus loin.', '20 July 1969. At 230 metres up, the computer is taking the module into a crater full of boulders. Neil Armstrong takes over and flies on.')}</p>
        {!bilan && <><ol className="mx-auto mt-4 max-w-md space-y-1.5 text-left text-base leading-snug sm:text-lg">{[L('Avance jusqu’à dépasser le cratère.', 'Fly forward until you are past the crater.'), L('Freine pour t’arrêter au-dessus du sol plat.', 'Brake to stop above flat ground.'), L('Descends, et touche le sol à moins de 3 m/s.', 'Go down, and touch the ground at under 3 m/s.')].map((s, i) => <li key={s} className="flex gap-3"><b className="text-soleil">{i + 1}</b><span>{s}</span></li>)}</ol><p className="mt-3 text-base leading-snug text-papier/80">{L('Le bouton à utiliser s’allume en orange au bon moment.', 'The button to use lights up in orange at the right time.')}{mt && ` ${L(`Manette : stick gauche pour te déplacer, ${mt.a} pour freiner, ${mt.rt} pour monter, ${mt.lt} pour descendre. ${mt.a} pour commencer.`, `Controller: left stick to move, ${mt.a} to brake, ${mt.rt} to climb, ${mt.lt} to go down. ${mt.a} to start.`)}`}</p></>}
        <div className="mt-5 flex flex-wrap justify-center gap-3">{bilan ? <><button className="ap-btn" onClick={() => (sfx.click(), encore())} data-testid="ck-encore"><RotateCcw className="h-5 w-5" /> {L('Refaire la descente', 'Fly it again')}</button>{bilan.ok && <button className="ap-ghost" onClick={() => { sfx.warp(); window.location.hash = '/univers?vers=lune&sol'; }}><Footprints className="h-5 w-5" /> {L('Sortir marcher', 'Go for a walk')}</button>}</> : <button className="ap-btn" onClick={() => (sfx.click(), setVol(true))} data-testid="ck-go">{L('Prendre les commandes', 'Take the controls')}</button>}</div>
      </div></div>}
      {vol && !bilan && b.guide && <div className="pointer-events-none absolute inset-x-0 bottom-[262px] flex flex-col items-center gap-1 px-4 text-center sm:bottom-[calc(max(30%,216px)+22px)]" data-testid="ck-guide"><p className="rounded bg-black/80 px-4 py-2 text-lg font-semibold leading-snug sm:text-xl">{b.guide}</p>{b.h < 90 && <p className={`rounded bg-black/70 px-3 py-0.5 text-base ${b.sur ? 'text-[#9be7a8]' : 'text-[#ff9d7d]'}`}>{L('Sous toi : ', 'Below you: ')}{b.sous}</p>}</div>}
      <div className="absolute inset-x-0 bottom-0 flex h-[250px] flex-col justify-center gap-2.5 px-3 pb-3 sm:h-[30%] sm:min-h-[216px] sm:px-6">
        <div className="mx-auto grid w-full max-w-4xl grid-cols-4 gap-2 sm:gap-3">
          <Chiffre nom={L('Altitude', 'Altitude')} v={num(b.h, b.h < 20 ? 1 : 0)} u="m" sous={L('au-dessus du sol', 'above the ground')} />
          <Chiffre nom={L('Descente', 'Descent')} v={num(-b.vs, 1)} u="m/s" sous={L('moins de 3 pour se poser', 'under 3 to land')} rouge={b.h < 30 && -b.vs > 3} />
          <Chiffre nom={Math.abs(b.vl) > Math.abs(b.va) ? L('Glisse de côté', 'Sideways') : b.va < 0 ? L('Recule', 'Backward') : L('Avance', 'Forward')} v={num(Math.hypot(b.va, b.vl), 1)} u="m/s" sous={L('presque 0 pour se poser', 'close to 0 to land')} rouge={b.h < 15 && Math.hypot(b.va, b.vl) > 1.3} />
          <Chiffre nom={L('Carburant', 'Fuel')} v={num(b.sec)} u="s" rouge={alerte} sous={L('avant la panne sèche', 'until empty')} />
        </div>
        <div className="mx-auto grid w-full max-w-4xl grid-cols-12 gap-2 sm:flex sm:gap-2.5" data-testid="ck-boutons">
          <Tenir {...V('g')} className="col-span-3 sm:flex-1" nom={L('Gauche', 'Left')} touche="←" label={L('Partir à gauche', 'Move left')} />
          <Tenir {...V('av')} className="col-span-3 sm:flex-1" nom={L('Avancer', 'Forward')} touche="↑" label={L('Avancer', 'Move forward')} />
          <Tenir {...V('ar')} className="col-span-3 sm:flex-1" nom={L('Reculer', 'Back')} touche="↓" label={L('Reculer', 'Move back')} />
          <Tenir {...V('d')} className="col-span-3 sm:flex-1" nom={L('Droite', 'Right')} touche="→" label={L('Partir à droite', 'Move right')} />
          <Tenir {...V('f')} actif={vol && b.auto} className="col-span-4 sm:flex-[1.3]" nom={b.auto ? L('Freine…', 'Braking…') : L('Freiner', 'Brake')} touche={L('Espace', 'Space')} label={L('Freiner jusqu’à l’arrêt', 'Brake to a stop')} />
          <Tenir {...V('bas')} className="col-span-4 sm:flex-[1.3]" nom={L('Descendre', 'Go down')} touche="S" label={L('Descendre plus vite', 'Descend faster')}><ChevronsDown className="hidden h-5 w-5 sm:block" /></Tenir>
          <Tenir {...V('haut')} className="col-span-4 sm:flex-[1.3]" nom={L('Monter', 'Climb')} touche={L('Z', 'W')} label={L('Descendre moins vite, ou remonter', 'Descend slower, or climb')}><ChevronsUp className="hidden h-5 w-5 sm:block" /></Tenir>
        </div>
      </div>
    </div>
  );
}
