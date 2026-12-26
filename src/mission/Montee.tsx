import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { engine, quindar, sfx } from '../lib/audio';
import { setPlace } from '../lib/music';
import { L } from '../lib/i18n';
import type { Lanceur } from '../lib/lanceurs';
import type { Mission } from '../lib/missions';
import { num } from '../lib/unites';
import { useHeld, useLoop } from '../lib/useLoop';
import { alt, dropCoiffe, ground, guide, mustSeparate, newVol, orbite, rho, RT, separate, step, type Vol } from '../lib/vol';
import { decor, flamme, fusee, morceau, reste } from './dessin';
import type { Decollage, Vue3 } from './decollage';
import { nuage, pasDeTir } from './nuage';
import { possede } from '../lib/fusee';

export interface Bilan { ok: boolean; note: number; why: string; peri: number; apo: number; t: number }
const FUEL: Record<string, 'kero' | 'h2' | 'ch4'> = { ariane6: 'h2', sls: 'h2', sls2: 'h2', navette: 'h2', starship: 'ch4', newglenn: 'ch4' };
const POUDRE = ['sls', 'sls2', 'ariane6', 'atlasv', 'lvm3', 'navette'];
const VUES: [Vue3, string][] = [['auto', L('Direct', 'Live')], ['sol', L('Du sol', 'From the ground')], ['suivi', L('À côté', 'Alongside')], ['bord', L('À bord', 'On board')]];
const VO = Math.sqrt(3.986004418e14 / (RT + 200_000));
/** Le vol idéal, calculé d'avance : il donne la courbe de référence et le rythme. */
function plan(l: Lanceur, x: Mission) {
  const v = newVol(l, x.kg);
  const pts: [number, number][] = [];
  const sub = x.sort === 'saut';
  for (let i = 0; i < 16_000 && !v.end; i++) {
    v.pitch = guide(v, x.alt, sub);
    step(v, 0.1);
    if (mustSeparate(v)) separate(v);
    if (v.coiffe && alt(v) > 110_000) dropCoiffe(v);
    if (i % 25 === 0) pts.push([v.th * RT, alt(v)]);
    if (sub ? v.vr < 0 && v.t > 30 : orbite(v).peri > x.alt - 15_000) break;
  }
  return { pts, t: v.t, x: v.th * RT, h: Math.max(...pts.map((p) => p[1])) };
}
const hms = (t: number) => `${t < 0 ? '−' : '+'}${String(Math.floor(Math.abs(t) / 60)).padStart(2, '0')}:${String(Math.floor(Math.abs(t) % 60)).padStart(2, '0')}`;

/** Lancement : tu gardes l'assiette, tu largues les étages, tu coupes au bon moment. */
export function Montee({ l, x, manual, school, onDone }: { l: Lanceur; x: Mission; manual: boolean; school?: boolean; onDone: (b: Bilan) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const cv3 = useRef<HTMLCanvasElement>(null);
  const d3 = useRef<Decollage | null>(null);
  /** La scène 3D se prépare, elle est prête, ou cet appareil n'en est pas capable : on garde alors le dessin. */
  const [volume, setVolume] = useState<'attend' | 'oui' | 'non'>('attend');
  const [vue, setVue] = useState<Vue3>('auto');
  const tire = useRef(false);
  const v = useRef<Vol>(newVol(l, x.kg));
  const ref = useMemo(() => plan(l, x), [l, x]);
  const [phase, setPhase] = useState<'pret' | 'compte' | 'vol' | 'fin'>('pret');
  const [count, setCount] = useState(5);
  const [say, setSay] = useState(L('Tous les postes sont au vert. À toi de donner le départ.', 'All stations are go. The launch is yours to call.'));
  const motor = useRef<ReturnType<typeof engine> | null>(null);
  const s = useRef({ zoom: 0, clock: 0, bits: [] as { what: 'boost' | 'coiffe' | number; side: number; t: number; y: number }[], smoke: [] as { x: number; y: number; r: number; a: number; n: number }[], told: {} as Record<string, boolean>, dev: 0, n: 0, hmax: 0, over: 0, relight: 0, shake: 0, warp: 1 });
  const held = useHeld(phase === 'vol' && manual, { ArrowUp: 'up', ArrowLeft: 'up', ArrowDown: 'down', ArrowRight: 'down' });
  const sub = x.sort === 'saut';
  useEffect(() => () => motor.current?.stop(), []);
  // Le vent du pas de tir avant le départ, puis le silence une fois l'air passé.
  const [loin, setLoin] = useState(false); useEffect(() => setPlace(loin ? 'silence' : 'pasdetir'), [loin]); useEffect(() => () => setPlace('controle'), []);
  useEffect(() => {
    let off = false;
    void import('./decollage').then((m) => { if (off || !cv3.current) return; d3.current = new m.Decollage(cv3.current, l, x.id); if (import.meta.env.DEV) (window as unknown as { $dec: unknown }).$dec = d3.current; setVolume('oui'); }).catch(() => !off && setVolume('non'));
    return () => { off = true; d3.current?.fin(); d3.current = null; };
  }, [l, x]);
  useEffect(() => { if (d3.current) { d3.current.vue = vue; d3.current.yaw = d3.current.pitch = 0; d3.current.zoom = 1; } }, [vue]);
  const tell = useCallback((k: string, text: string) => { if (s.current.told[k]) return; s.current.told[k] = true; setSay(text); quindar(0, true, 0.014); }, []);
  useEffect(() => {
    if (phase !== 'compte') return;
    if (count < 0) { setPhase('vol'); return; }
    if (count === 2) { setSay(L('Allumage de la séquence moteurs.', 'Engine ignition sequence start.')); motor.current = engine(300); motor.current.set(0.35, 1); sfx.allumage(); } else if (count) sfx.tick(); else { sfx.allumage(); motor.current?.set(1, 1); }
    const id = window.setTimeout(() => setCount(count - 1), count ? 800 : 350);
    return () => window.clearTimeout(id);
  }, [phase, count]);
  const finish = useCallback((ok: boolean, why: string) => {
    const [q, o] = [s.current, orbite(v.current)];
    if (phase === 'fin') return;
    motor.current?.stop();
    setPhase('fin');
    setSay(why);
    const round = sub ? 1 : Math.max(0, 1 - Math.max(0, (o.apo - o.peri) / 1000 - 40) / 700);
    const hand = manual ? Math.max(0, 1 - q.dev / Math.max(1, q.n) / 0.16) : possede('boucle') ? 0.88 : 0.7;
    const note = ok ? Math.max(0.15, round * 0.6 + hand * 0.4 - (possede('rallumage') ? 0 : q.relight * 0.1)) : 0;
    (ok ? sfx.discover : sfx.boom)();
    window.setTimeout(() => onDone({ ok, why, note, peri: o.peri / 1000, apo: Math.min(o.apo, 1e9) / 1000, t: v.current.t }), ok ? 2200 : 2600);
  }, [manual, onDone, phase, sub]);

  const w = v.current;
  const h = alt(w);
  const o = orbite(w);
  const canCut = !sub && phase === 'vol' && w.vt > VO - 900;
  type Act = { id: string; text: string; run: () => void } | null;
  const act: Act = phase === 'pret' ? { id: 'go', text: L('Lancer le compte à rebours', 'Start the countdown'), run: () => { sfx.click(); setPhase('compte'); } }
    : phase !== 'vol' ? null
      : mustSeparate(w) ? { id: 'sep', text: w.boost && w.bprop <= 0 ? L('Larguer les propulseurs', 'Drop the boosters') : L('Séparer l’étage', 'Separate the stage'), run: () => { const st = w.stage; const what = separate(w); if (!what) return; sfx.stage(); d3.current?.separe(what === 'boost' ? 'boost' : st); s.current.shake = 0.5; if (what === 'boost') for (const k of l.boost!.n > 2 ? [-1, 1, -0.4] : [-1, 1]) s.current.bits.push({ what: 'boost', side: k, t: 0, y: 0 }); else s.current.bits.push({ what: st, side: 0, t: 0, y: 0 }); setSay(what === 'boost' ? L('Propulseurs largués. Le corps central continue seul.', 'Boosters away. The core carries on alone.') : L('Séparation confirmée. Allumage de l’étage suivant.', 'Separation confirmed. Next stage ignition.')); } }
        : w.coiffe && h > 105_000 ? { id: 'coiffe', text: d3.current?.M.coiffes.length === 1 ? L('Larguer la tour de sauvetage', 'Jettison the escape tower') : L('Larguer la coiffe', 'Jettison the fairing'), run: () => { dropCoiffe(w); sfx.stage(); d3.current?.separe('coiffe'); s.current.bits.push({ what: 'coiffe', side: -1, t: 0, y: 1 }, { what: 'coiffe', side: 1, t: 0, y: 1 }); setSay(L('Plus d’air à cette altitude : ce poids était devenu inutile.', 'No air left up here: that weight had become useless.')); } }
          : canCut ? { id: 'cut', text: w.cut ? L('Rallumer', 'Relight') : L('Couper les moteurs', 'Cut the engines'), run: () => { if (w.cut) { w.cut = false; s.current.relight++; sfx.allumage(); motor.current?.set(0.8, 0); return; } w.cut = true; motor.current?.set(0); sfx.click(); const q = orbite(w); if (q.peri > 140_000) finish(true, L(`Orbite atteinte : ${num(q.peri / 1000)} × ${num(q.apo / 1000)} km.`, `Orbit reached: ${num(q.peri / 1000)} × ${num(q.apo / 1000)} km.`)); else setSay(L('Trop tôt. Ton point le plus bas est encore dans l’air : rallume.', 'Too early. Your lowest point is still inside the air: relight.')); } }
            : null;
  const acting = useRef(act);
  acting.current = act;
  useEffect(() => { const on = (e: KeyboardEvent) => { if (e.code !== 'Space' && e.code !== 'Enter') return; if (e.repeat || (e.target as HTMLElement).tagName === 'BUTTON') return; e.preventDefault(); acting.current?.run(); }; window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on); }, []);

  useLoop(true, (dt) => {
    const c = cv.current;
    const q = s.current;
    q.clock += dt;
    if (phase === 'vol') {
      // Le temps s'accélère quand il ne se passe rien, et ralentit pour les gestes importants.
      const left = (VO - w.vt) / Math.max(4, w.acc * 9.8);
      const base = Math.max(3, ref.t / 58);
      let warp = w.t < 14 ? 1.6 : Math.min(base, 1.6 + (w.t - 14) * 0.22);
      if (mustSeparate(w)) warp = 2;
      if (!sub && !school && left < 24) warp = Math.min(warp, Math.max(1.5, left / 5));
      if (w.cut) warp = 4;
      // École de vol : le temps s'arrête à chaque geste à faire.
      if (school && !w.cut && (mustSeparate(w) || (w.coiffe && alt(w) > 105_000) || orbite(w).peri > x.alt - 15_000)) warp = 0;
      const t = dt * warp;
      q.warp = warp;
      const n = Math.ceil(t / 0.05);
      for (let i = 0; i < n && !w.end; i++) {
        const g = guide(w, x.alt, sub);
        if (!manual) w.pitch = g;
        step(w, t / n);
      }
      if (manual && w.t > 6) {
        const r = 0.34 * dt * (w.stage ? 0.9 : 1);
        if (held.current.up) w.pitch = Math.min(1.7, w.pitch + r);
        if (held.current.down) w.pitch = Math.max(-0.6, w.pitch - r);
        q.dev += Math.min(0.6, Math.abs(w.pitch - guide(w, x.alt, sub))) * dt; q.n += dt;
      }
      q.hmax = Math.max(q.hmax, alt(w));
      if (alt(w) > 30_000) setLoin(true);
      motor.current?.set(w.on && !w.cut ? 1 : 0, Math.exp(-alt(w) / 8500));
      const kt = ground(w);
      if (w.t > 7) tell('tour', L('La fusée a dépassé la tour.', 'The rocket has cleared the tower.'));
      if (kt > 340) tell('mach', L('Mur du son franchi.', 'Through the sound barrier.'));
      if (w.q < w.qmax * 0.97 && w.qmax > 9000) tell('maxq', L(`Pression maximale passée : ${num(w.qmax / 1000)} kilopascals.`, `Max Q behind us: ${num(w.qmax / 1000)} kilopascals.`));
      if (alt(w) > 100_000) tell('karman', L('100 km. Tu es officiellement dans l’espace.', '100 km. You are officially in space.'));
      if (!sub && w.vt > VO - 1500) tell('bientot', L('Vitesse orbitale en vue. Prépare la coupure.', 'Orbital speed in sight. Get ready to cut off.'));
      if (w.dry && w.stage === l.stages.length - 1 && !sub && orbite(w).peri < 140_000) finish(false, L('Réservoirs vides avant l’orbite. Tout va retomber.', 'Tanks empty short of orbit. Everything will fall back.'));
      else if (w.end === 'rupture') (d3.current?.explose(), finish)(false, L('Trop de travers dans l’air dense : la fusée s’est brisée.', 'Too far sideways in dense air: the rocket broke up.'));
      else if (w.end === 'crash') finish(sub && q.hmax > 100_000, L('Retour au sol.', 'Back on the ground.'));
      else if (sub && w.vr < 0 && w.t > 60) finish(q.hmax > 100_000, L(`Sommet atteint : ${num(q.hmax / 1000)} km. La capsule redescend sous parachute.`, `Peak reached: ${num(q.hmax / 1000)} km. The capsule comes down by parachute.`));
      else if (!sub && !w.cut && orbite(w).peri > 120_000 && orbite(w).apo > 1_900_000) { w.cut = true; finish(true, L('Coupure tardive : l’orbite est très allongée.', 'Late cut-off: the orbit is very stretched.')); }
    }
    if (d3.current) { d3.current.dessine(w, phase, count, dt, phase === 'vol' ? q.warp : 1); return; }
    if (!c || volume !== 'non') return;
    const g = c.getContext('2d')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const [W, H] = [c.clientWidth, c.clientHeight];
    if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const a = alt(w);
    decor(g, W, H, a, w.th * 400);
    const tall = reste(l, w.stage);
    const want = (H * 0.52) / Math.max(tall, 22);
    q.zoom = q.zoom ? q.zoom + (want - q.zoom) * Math.min(1, dt * 1.6) : want;
    const z = q.zoom;
    q.shake = Math.max(0, q.shake - dt);
    const lit = (phase === 'vol' && w.on && !w.cut) || (phase === 'compte' && count <= 1);
    const jit = (lit ? 0.7 * Math.exp(-a / 25_000) : 0) + q.shake * 6;
    const baseY = H * 0.76;
    // Pas de tir : il s'éloigne vite sous la fusée.
    const gy = baseY + a * z;
    if (gy < H + 400 * z) {
      pasDeTir(g, W, H, gy, z, Math.max(9, l.stages[0].d * 1.6 + (l.boost ? l.boost.d * 1.2 : 0)), l.height, l.id === 'soyouz', lit ? Math.exp(-a / 60) : 0, phase === 'vol');
    }
    // Nuages traversés.
    if (a > 300 && a < 15_000) {
      const fond = Math.min(1, (a - 300) / 900) * Math.min(1, (15_000 - a) / 4000);
      for (let i = 0; i < 8; i++) {
        const k = 0.55 + (i % 4) * 0.42;
        const y = ((a * 0.1 * k + i * 263) % (H * 2.4)) - H * 0.7;
        const cw = W * (0.3 + (i % 4) * 0.17);
        g.globalAlpha = fond * (0.66 + (i % 3) * 0.14);
        g.drawImage(nuage(i % 5), ((i * 0.37 + 0.08) % 1) * W * 1.2 - cw * 0.6, y, cw, cw * 0.46);
      }
      g.globalAlpha = 1;
    }
    // Fumée au sol et traînée.
    if (lit && a < 11_000 && q.smoke.length < 90) q.smoke.push({ x: W / 2 + (Math.random() - 0.5) * 12 * z, y: Math.min(gy, baseY + 26 * z), r: 4 * z, a: 0.4, n: (q.clock * 60) | 0 });
    const lean = Math.PI / 2 - w.pitch;
    for (const p of q.smoke) { p.r += dt * 13 * z; p.a -= dt * 0.2; p.y += a > 20 ? dt * 240 : 0; p.x += a > 20 ? -Math.sin(lean) * dt * 240 : (p.x - W / 2) * dt * 1.7; if (p.a > 0) { const feu = lit && Math.hypot(p.x - W / 2, p.y - baseY) < 13 * z; g.globalAlpha = Math.min(1, p.a * 2.3); g.drawImage(nuage(p.n % 4, true, feu), p.x - p.r * 1.25, p.y - p.r * 1.25, p.r * 2.5, p.r * 2.5); } }
    g.globalAlpha = 1;
    // Les moteurs éclairent la vapeur par en dessous.
    if (lit && a < 400) { const r = 46 * z; const f = g.createRadialGradient(W / 2, gy, 0, W / 2, gy, r); const o = Math.exp(-a / 70); f.addColorStop(0, `rgb(255 214 150 / ${0.8 * o})`); f.addColorStop(0.35, `rgb(255 150 70 / ${0.3 * o})`); f.addColorStop(1, 'rgb(255 120 40 / 0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = f; g.fillRect(W / 2 - r, gy - r, 2 * r, 2 * r); g.globalCompositeOperation = 'source-over'; }
    q.smoke = q.smoke.filter((p) => p.a > 0 && p.y < H + p.r * 2);
    if (w.end !== 'rupture' && w.end !== 'crash') {
      g.save();
      // La fusée pivote autour de son milieu.
      g.translate(W / 2 + (Math.random() - 0.5) * jit, baseY - (tall * z) / 2 + (Math.random() - 0.5) * jit);
      g.rotate(lean);
      g.scale(z, -z);
      g.translate(0, -tall / 2);
      const air = Math.min(1, rho(a) / 1.225);
      if (lit) {
        const st = l.stages[w.stage];
        const f = st.name && w.stage === 0 && FUEL[l.id] !== 'h2' ? FUEL[l.id] ?? 'kero' : FUEL[l.id] ?? (l.id === 'saturnv' && w.stage > 0 ? 'h2' : 'kero');
        flamme(g, st.d, air, w.throttle * (w.stage ? 0.8 : 1), f, q.clock);
        if (w.boost && l.boost && (w.bprop > 0 || phase !== 'vol')) for (const k of [-1, 1]) { g.save(); g.translate(k * (st.d / 2 + l.boost.d / 2 + 0.15), 0); flamme(g, l.boost.d, air, 1, POUDRE.includes(l.id) ? 'poudre' : 'kero', q.clock + k); g.restore(); }
      }
      fusee(g, l, w.stage, w.boost, w.coiffe);
      g.restore();
    } else { const k = Math.min(1, (q.over += dt) * 1.4); for (let i = 0; i < 30; i++) { const an = i * 2.4; const r = k * H * 0.4 * (0.3 + ((i * 37) % 70) / 100); g.globalAlpha = Math.max(0, 1 - k); g.fillStyle = i % 3 ? '#ffb469' : '#fff'; g.beginPath(); g.arc(W / 2 + Math.cos(an) * r, baseY - H * 0.2 + Math.sin(an) * r + k * k * 40, 3 + ((i * 7) % 9), 0, 7); g.fill(); } g.globalAlpha = 1; }
    for (const b of q.bits) {
      b.t += dt;
      if (b.t > 6) continue;
      g.save(); g.globalAlpha = Math.max(0, 1 - b.t / 5);
      g.translate(W / 2, baseY - (tall * z) / 2); g.rotate(lean); g.scale(z, -z);
      g.translate(b.side * (1 + b.t * 7), -tall / 2 + (b.y ? tall * 0.78 : 0) - b.t * b.t * 11 - (typeof b.what === 'number' ? l.stages[b.what].h : 0)); g.rotate(b.side * b.t * -0.32 + (typeof b.what === 'number' ? b.t * 0.05 : 0));
      morceau(g, l, b.what, b.side || 1); g.restore();
    }
    q.bits = q.bits.filter((b) => b.t < 6);
  });

  const coach = !school ? '' : phase === 'pret' ? L('Ton but : placer 84 kg en orbite, comme l’URSS en 1957. Monter ne suffit pas. Il faut filer assez vite sur le côté pour tomber sans cesse à côté de la Terre.', 'Your goal: put 84 kg into orbit, as the USSR did in 1957. Going up is not enough. You must move sideways so fast that you keep falling past the Earth.')
    : phase === 'compte' ? L('Les moteurs s’allument avant le départ. On vérifie leur poussée tant que la fusée est encore tenue au sol.', 'The engines light before lift-off. Their thrust is checked while the rocket is still held down.')
    : phase === 'fin' ? L('Moteurs coupés. Ton satellite tombe vers la Terre et la manque à chaque instant : il est en orbite.', 'Engines off. Your satellite is falling toward Earth and missing it every moment: it is in orbit.')
    : act?.id === 'sep' && w.boost ? L('Les quatre propulseurs sont vides. Du métal vide, c’est du poids pour rien : largue-les. Le temps est arrêté, rien ne presse.', 'The four boosters are empty. Empty metal is dead weight: drop them. Time is stopped, there is no rush.')
    : act?.id === 'sep' ? L('Cet étage est vide. Largue-le : le suivant n’aura plus à le porter, et la fusée accélérera bien plus fort.', 'This stage is empty. Drop it: the next one won’t have to carry it, and the rocket will speed up much faster.')
    : act?.id === 'coiffe' ? L('Il n’y a plus d’air ici. La coiffe protégeait le satellite du vent : elle ne sert plus, largue-la.', 'There is no air left here. The fairing shielded the satellite from the wind: it has done its job, drop it.')
    : act?.id === 'cut' && o.peri > x.alt - 15_000 ? L('Le point le plus bas de ta trajectoire est maintenant au-dessus de l’air. Coupe les moteurs : tu es en orbite.', 'The lowest point of your path is now above the air. Cut the engines: you are in orbit.')
    : w.t < 25 ? L('Elle monte tout droit, pour sortir au plus vite de l’air épais.', 'It goes straight up, to leave the thick air as fast as it can.')
    : h < 60_000 ? L('Elle se penche peu à peu. Presque tout le carburant sert à prendre de la vitesse sur le côté, pas à monter.', 'It tips over little by little. Almost all the fuel goes into sideways speed, not height.')
    : w.vt < VO - 1500 ? L('Regarde le point bas de l’orbite. Tant qu’il est sous terre, la fusée retomberait si les moteurs s’arrêtaient.', 'Watch the lowest point of the orbit. While it is underground, the rocket would fall back if the engines stopped.')
    : L('Presque. À 28 000 km/h, la chute suit exactement la courbure de la Terre. C’est ça, une orbite.', 'Almost there. At 28,000 km/h the fall follows the curve of the Earth exactly. That is what an orbit is.');
  const haut = school ? 'h-[46vh] min-h-[280px]' : 'h-[62vh] min-h-[400px]';
  const deg = (r: number) => (r * 180) / Math.PI;
  const target = guide(w, x.alt, sub);
  const [mw, mh] = [168, 74];
  const [px, py] = [(d: number) => 6 + (d / Math.max(ref.x, w.th * RT, 1)) * (mw - 12), (a: number) => mh - 5 - (a / Math.max(ref.h * 1.12, h)) * (mh - 12)];
  const st = l.stages[w.stage];
  const speed = ground(w) * 3.6;
  const tone = o.peri > 140_000 ? 'text-canard' : '';
  const Hold = ({ k, text }: { k: 'up' | 'down'; text: string }) => <button className="ap-ghost h-14 flex-1 select-none [touch-action:none]" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); held.current[k] = true; }} onPointerUp={() => (held.current[k] = false)} onPointerCancel={() => (held.current[k] = false)} onContextMenu={(e) => e.preventDefault()}>{text}</button>;
  const bouton = <button className={`ap-btn h-14 flex-1 ${act && act.id !== 'go' ? 'ap-beat' : ''}`} style={{ animationDuration: '1s' }} disabled={!act} onPointerDown={(e) => { e.preventDefault(); act?.run(); }} onClick={(e) => e.detail === 0 && act?.run()} data-testid="act">{act?.text ?? (phase === 'vol' ? (manual ? L('Suis l’assiette conseillée', 'Follow the suggested attitude') : L('Pilote automatique en route', 'Autopilot running')) : phase === 'compte' ? L('Compte à rebours', 'Countdown') : L('Moteurs coupés', 'Engines off'))}</button>;
  return (
    <div className="overflow-hidden rounded bg-nuit text-papier" data-testid="montee" data-phase={phase} data-act={act?.id ?? ''}>
      <div className="relative">
        {volume === 'non' ? <canvas ref={cv} className={`block w-full ${haut}`} /> : <canvas ref={cv3} className={`block w-full cursor-grab touch-pan-y transition-opacity duration-700 active:cursor-grabbing ${haut} ${volume === 'oui' ? '' : 'opacity-0'}`} role="img" aria-label={L(`${l.name} au décollage`, `${l.name} at lift-off`)} data-testid="scene3d" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); tire.current = true; }} onPointerMove={(e) => { const d = d3.current; if (!d || !tire.current) return; d.yaw += e.movementX * 0.006; d.pitch = Math.max(-0.4, Math.min(1.1, d.pitch + e.movementY * 0.004)); }} onPointerUp={() => (tire.current = false)} onPointerCancel={() => (tire.current = false)} onDoubleClick={() => { const d = d3.current; if (d) d.zoom = d.zoom < 1 ? 1 : 0.55; }} />}
        {volume === 'oui' && phase !== 'compte' && <div className="absolute left-3 top-14 flex gap-1" role="radiogroup" aria-label={L('Caméra', 'Camera')}>{VUES.map(([k, t]) => <button key={k} role="radio" aria-checked={vue === k} onClick={() => (sfx.tick(), setVue(k))} className={`rounded px-2.5 py-1 text-base font-semibold ${vue === k ? 'bg-papier text-nuit' : 'bg-black/50 text-papier hover:bg-black/75'}`} data-testid={`vue-${k}`}>{t}</button>)}</div>}
        <p className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 to-transparent px-4 pb-8 pt-3 text-center text-lg font-semibold [text-shadow:0_1px_3px_#000]" aria-live="polite">{say}</p>
        {phase === 'compte' && <span className="absolute inset-0 flex items-center justify-center text-[7rem] font-bold [text-shadow:0_2px_18px_#0009]">{Math.max(0, count)}</span>}
        {manual && phase === 'vol' && w.t > 6 && (
          <svg viewBox="-60 -60 120 120" className="absolute bottom-3 right-3 h-32 w-32" aria-hidden>
            <circle r="54" fill="#05070bcc" stroke="#ffffff30" /><path d="M-48 0h96" stroke="#ffffff30" />
            <g transform={`rotate(${-deg(target)})`}><path d="M6 0h40" stroke="rgb(var(--canard))" strokeWidth="12" opacity=".4" strokeLinecap="round" /></g>
            <g transform={`rotate(${-deg(w.pitch)})`}><path d="M0 0h46m-8-5 8 5-8 5" stroke={Math.abs(target - w.pitch) < 0.09 ? 'rgb(var(--canard))' : 'rgb(var(--soleil))'} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>
            <text y="34" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="600">{num(deg(w.pitch))}°</text>
          </svg>
        )}
        <svg viewBox={`0 0 ${mw} ${mh}`} className="absolute bottom-3 left-3 hidden w-44 sm:block" aria-hidden><rect width={mw} height={mh} rx="4" fill="#05070bcc" /><path d={ref.pts.map((p, i) => `${i ? 'L' : 'M'}${px(p[0]).toFixed(1)} ${py(p[1]).toFixed(1)}`).join('')} fill="none" stroke="#ffffff55" strokeWidth="1.500" strokeDasharray="3 3" /><circle cx={px(w.th * RT)} cy={py(h)} r="3.500" fill="rgb(var(--soleil))" /></svg>
      </div>
      {school && <div className="flex min-h-[172px] flex-col justify-center gap-3 border-b border-encre-3 bg-tole px-4 py-4 sm:min-h-[104px] sm:flex-row sm:items-center sm:gap-6 sm:px-6"><p className="flex-[2] text-lg leading-snug sm:text-xl" aria-live="polite" data-testid="coach">{coach}</p>{act && (act.id !== 'cut' || o.peri > x.alt - 15_000) ? <div className="flex flex-1">{bouton}</div> : phase === 'vol' && w.t > 14 && <p className="flex flex-1 justify-between gap-4 text-base sm:flex-col sm:gap-0"><span>{L('Vitesse', 'Speed')} <b className="tabular-nums">{num(speed)} km/h</b></span><span>{L('Point bas', 'Lowest point')} <b className="tabular-nums">{o.peri < 0 ? L('sous terre', 'underground') : `${num(o.peri / 1000)} km`}</b></span></p>}</div>}
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 px-4 py-4 sm:grid-cols-[1fr_1fr_1fr_1.5fr] sm:px-6">
        <p><span className="block text-base text-encre-2">{L('Vitesse', 'Speed')}</span><b className="text-2xl sm:text-3xl" data-testid="speed">{num(speed)}</b> km/h</p>
        <p><span className="block text-base text-encre-2">{L('Altitude', 'Altitude')}</span><b className="text-2xl sm:text-3xl" data-testid="height">{num(h / 1000, h < 10_000 ? 1 : 0)}</b> km</p>
        <p><span className="block text-base text-encre-2">{L('Temps de vol', 'Mission time')}</span><b className="text-2xl sm:text-3xl">{phase === 'vol' || phase === 'fin' ? hms(w.t) : hms(-(phase === 'compte' ? Math.max(0, count) : 5))}</b></p>
        {sub ? <p><span className="block text-base text-encre-2">{L('Accélération', 'Acceleration')}</span><b className="text-2xl sm:text-3xl">{num(w.acc, 1)}</b> g</p>
          : <p className={tone}><span className="block text-base text-encre-2">{L('Point bas et point haut de l’orbite', 'Lowest and highest points of the orbit')}</span><b className="text-2xl sm:text-3xl" data-testid="orbit" data-peri={o.peri / 1000} data-apo={o.apo / 1000}>{o.peri < -999_000 ? L('sous terre', 'underground') : num(o.peri / 1000)} / {o.apo > 9e7 ? '∞' : num(Math.max(h, o.apo) / 1000)}</b> km</p>}
        <div className="col-span-2 sm:col-span-4">
          <p className="flex justify-between text-base"><span className="text-encre-2">{w.boost && w.bprop > 0 ? L('Propulseurs, puis premier étage', 'Boosters, then first stage') : L(`Carburant, ${st.name}`, `Fuel, ${st.name}`)}</span><span>{num((w.prop / st.prop) * 100)} %</span></p>
          <div className="mt-1 flex gap-1">{w.boost && l.boost && <span className="h-1.5 flex-1 overflow-hidden bg-encre-3"><span className="block h-full bg-rose" style={{ width: `${(w.bprop / l.boost.prop) * 100}%` }} /></span>}<span className="h-1.5 flex-[2] overflow-hidden bg-encre-3"><span className="block h-full bg-soleil" style={{ width: `${(w.prop / st.prop) * 100}%` }} /></span></div>
        </div>
      </div>
      <div className={`flex-wrap items-center gap-3 px-4 pb-4 sm:px-6 ${school ? 'hidden' : 'flex min-h-[84px]'}`}>
        {manual && phase === 'vol' && <div className="flex w-full gap-3 sm:w-auto sm:min-w-[300px]"><Hold k="up" text={L('Cabrer', 'Nose up')} /><Hold k="down" text={L('Piquer', 'Nose down')} /></div>}
        {!school && bouton}
      </div>
    </div>
  );
}
