import { useEffect, useRef, useState } from 'react';
import * as T from 'three';

/** Socle commun des petites scènes en 3D : la toile, l'image qui tourne, la souris, les doigts et la netteté qui s'adapte. */
export abstract class Scene3 {
  readonly r: T.WebGLRenderer; readonly scene = new T.Scene(); readonly cam = new T.PerspectiveCamera(42, 1, 0.01, 4000);
  ratio = Math.min(window.devicePixelRatio || 1, 1.75); mort = false; /** Une main guide la caméra. */ tenu = false;
  constructor(readonly cv: HTMLCanvasElement) { this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); this.r.outputColorSpace = T.LinearSRGBColorSpace; this.r.setClearColor(0); this.r.autoClear = false; }
  taille() { const [w, h] = [this.cv.clientWidth || 1, this.cv.clientHeight || 1]; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  abstract avance(dt: number): void;
  dessine() { this.r.clear(); this.r.render(this.scene, this.cam); }
  tourne(_dx: number, _dy: number) { /* chaque scène choisit */ }
  zoom(_k: number) { /* chaque scène choisit */ }
  photo(large: number) { const r0 = this.ratio; this.ratio = Math.max(r0, Math.min(large / (this.cv.clientWidth || 1), 8192 / Math.max(this.cv.clientWidth, this.cv.clientHeight))); this.taille(); this.dessine(); const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height; c.getContext('2d')!.drawImage(this.cv, 0, 0); this.ratio = r0; this.taille(); this.dessine(); return c; }
  /** Place d'un point de la scène sur la toile, en pixels, ou rien s'il est derrière. */
  private pt = new T.Vector3(); ecran(v: T.Vector3): [number, number] | null { const p = this.pt.copy(v).project(this.cam); return p.z > 1 || p.z < -1 ? null : [(p.x * 0.5 + 0.5) * this.cv.clientWidth, (0.5 - p.y * 0.5) * this.cv.clientHeight]; }
  dispose() { this.mort = true; this.scene.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const x of m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []) x.dispose(); }); this.r.dispose(); this.r.forceContextLoss(); }
}
export function useScene<M extends Scene3>(fait: (c: HTMLCanvasElement) => M, image: (g: M, dt: number) => void, fige: () => boolean = () => false) {
  const hote = useRef<HTMLDivElement>(null); const moteur = useRef<M | null>(null); const [fail, setFail] = useState(false); const garde = useRef({ image, fige }); garde.current = { image, fige };
  useEffect(() => {
    const c = document.createElement('canvas'); c.className = 'block h-full w-full cursor-grab touch-none active:cursor-grabbing'; hote.current!.replaceChildren(c); let g: M; try { g = fait(c); } catch (e) { if (import.meta.env.DEV) console.error(e); setFail(true); return; } moteur.current = g; g.taille(); if (import.meta.env.DEV) Object.assign(window, { $s3: g });
    let raf = 0; let last = 0; let lent = 0; const T0 = performance.now();
    const loop = (now: number) => { raf = requestAnimationFrame(loop); if (last && now - last < 5.5) return; const vrai = last ? now - last : 16; last = now; if (garde.current.fige()) return; const dt = Math.min(0.05, vrai / 1000); g.avance(dt); garde.current.image(g, dt); g.dessine(); if (document.hasFocus() && vrai > 42 && now - T0 > 5000) { if (++lent > 25 && g.ratio > 0.7) { g.ratio *= 0.8; lent = 0; g.taille(); } } else lent = Math.max(0, lent - 1); };
    raf = requestAnimationFrame(loop); const ro = new ResizeObserver(() => g.taille()); ro.observe(c); const pts = new Map<number, [number, number]>(); let gap = 0;
    const down = (v: PointerEvent) => { c.setPointerCapture(v.pointerId); pts.set(v.pointerId, [v.clientX, v.clientY]); gap = 0; g.tenu = true; };
    const move = (v: PointerEvent) => { const p = pts.get(v.pointerId); if (!p) return; if (pts.size === 1) g.tourne(v.clientX - p[0], v.clientY - p[1]); p[0] = v.clientX; p[1] = v.clientY; if (pts.size === 2) { const [a, z] = [...pts.values()]; const d = Math.hypot(a[0] - z[0], a[1] - z[1]); if (gap && d) g.zoom(gap / d); gap = d; } };
    const up = (v: PointerEvent) => { pts.delete(v.pointerId); gap = 0; g.tenu = pts.size > 0; }; const roue = (v: WheelEvent) => { v.preventDefault(); g.zoom(Math.exp(Math.max(-200, Math.min(200, v.deltaY)) * 0.0014)); };
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', roue, { passive: false });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); moteur.current = null; g.dispose(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { hote, moteur, fail };
}
