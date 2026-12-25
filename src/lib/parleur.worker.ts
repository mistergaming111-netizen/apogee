/**
 * La voix naturelle, calculée sur l'appareil : modèle ouvert Supertonic 2 (Supertone, licence OpenRAIL-M).
 * Rien de ce qui est lu ne part sur Internet : seul le modèle est téléchargé, une fois, puis gardé par le navigateur.
 */
interface Tenseur { data: Float32Array; dims: number[] }
interface Session { run: (e: Record<string, unknown>) => Promise<Record<string, Tenseur>> }
interface Ort { Tensor: new (type: string, data: Float32Array | BigInt64Array, dims: number[]) => Tenseur; InferenceSession: { create: (b: Uint8Array, o: object) => Promise<Session> }; env: { wasm: { numThreads: number }; logLevel: string } }
const MOTEUR = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/ort.webgpu.bundle.min.mjs';
const BASE = 'https://huggingface.co/Supertone/supertonic-2/resolve/75e6727618a02f323c720cba9478152d4bc16ca4/';
const PARTS = ['onnx/duration_predictor.onnx', 'onnx/text_encoder.onnx', 'onnx/vector_estimator.onnx', 'onnx/vocoder.onnx'];
const TOTAL = 263e6; const CACHE = 'apogee-voix-1';
const port = self as unknown as { postMessage: (m: unknown, t?: Transferable[]) => void; onmessage: ((e: MessageEvent) => void) | null };
let ort: Ort; let S: Session[] = []; let index: number[] = []; let cfg: { ae: { sample_rate: number; base_chunk_size: number }; ttl: { chunk_compress_factor: number; latent_dim: number } }; let recu = 0; let carte = false;
const styles = new Map<string, Promise<{ ttl: Tenseur; dp: Tenseur }>>();
async function prends(nom: string, compte: boolean): Promise<Uint8Array> {
  const url = BASE + nom; const boite = await caches.open(CACHE).catch(() => null); const deja = await boite?.match(url); if (deja) { const b = new Uint8Array(await deja.arrayBuffer()); if (compte) { recu += b.length; port.postMessage({ part: recu / TOTAL }); } return b; }
  const r = await fetch(url, { referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!r.ok || !r.body) throw new Error(`voix ${r.status}`); const bouts: Uint8Array[] = []; let n = 0; const lit = r.body.getReader(); let dit = 0;
  for (;;) { const { done, value } = await lit.read(); if (done) break; bouts.push(value); n += value.length; if (compte) { recu += value.length; if (performance.now() - dit > 150) { dit = performance.now(); port.postMessage({ part: recu / TOTAL }); } } }
  const b = new Uint8Array(n); let k = 0; for (const x of bouts) { b.set(x, k); k += x.length; } await boite?.put(url, new Response(b)).catch(() => undefined); return b;
}
const lis = async (nom: string) => JSON.parse(new TextDecoder().decode(await prends(nom, false)));
async function ouvre() {
  if (S.length) return; recu = 0; ort = (await import(/* @vite-ignore */ MOTEUR)) as Ort; ort.env.logLevel = 'error';
  cfg = await lis('onnx/tts.json'); index = await lis('onnx/unicode_indexer.json'); const octets: Uint8Array[] = []; for (const p of PARTS) octets.push(await prends(p, true)); port.postMessage({ part: 1 });
  const cree = async (ep: string) => { const s: Session[] = []; for (const b of octets) s.push(await ort.InferenceSession.create(b, { executionProviders: [ep], graphOptimizationLevel: 'all' })); return s; };
  const gpu = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu; try { if (!gpu || !(await gpu.requestAdapter())) throw new Error('sans carte'); S = await cree('webgpu'); carte = true; } catch { S = await cree('wasm'); finesse = 5; }
}
const style = (id: string) => { let p = styles.get(id); if (!p) { p = lis(`voice_styles/${id}.json`).then((j) => { const t = (x: { dims: number[]; data: unknown[] }) => new ort.Tensor('float32', new Float32Array((x.data as number[][][]).flat(3) as unknown as number[]), x.dims); return { ttl: t(j.style_ttl), dp: t(j.style_dp) }; }); styles.set(id, p); } return p; };
async function synthese(texte: string, l: string, voix: string, vitesse: number, pas: number) {
  const st = await style(voix); const net = texte.normalize('NFKD').replace(/[–—‑]/g, '-').replace(/[“”«»]/g, '"').replace(/[‘’´`]/g, "'").replace(/[[\]|/#_©\\→←]/g, ' ').replace(/ ([,.!?;:])/g, '$1').replace(/\s+/g, ' ').trim(); const t = `<${l}>${/[.!?;:,'")…]$/.test(net) ? net : `${net}.`}</${l}>`;
  const ids = new BigInt64Array(t.length); for (let i = 0; i < t.length; i++) ids[i] = BigInt(index[t.charCodeAt(i)] ?? -1); const text_ids = new ort.Tensor('int64', ids, [1, t.length]); const text_mask = new ort.Tensor('float32', new Float32Array(t.length).fill(1), [1, 1, t.length]);
  const d = (await S[0].run({ text_ids, style_dp: st.dp, text_mask })).duration.data[0] / vitesse; const { text_emb } = await S[1].run({ text_ids, style_ttl: st.ttl, text_mask });
  const sr = cfg.ae.sample_rate; const long = Math.floor(d * sr); const bloc = cfg.ae.base_chunk_size * cfg.ttl.chunk_compress_factor; const n = Math.max(1, Math.ceil(long / bloc)); const dim = cfg.ttl.latent_dim * cfg.ttl.chunk_compress_factor; let x: Tenseur = new ort.Tensor('float32', Float32Array.from({ length: dim * n }, () => Math.sqrt(-2 * Math.log(Math.max(1e-4, Math.random()))) * Math.cos(2 * Math.PI * Math.random())), [1, dim, n]);
  const latent_mask = new ort.Tensor('float32', new Float32Array(n).fill(1), [1, 1, n]); const total_step = new ort.Tensor('float32', new Float32Array([pas]), [1]);
  for (let i = 0; i < pas; i++) x = (await S[2].run({ noisy_latent: x, text_emb, style_ttl: st.ttl, latent_mask, text_mask, current_step: new ort.Tensor('float32', new Float32Array([i]), [1]), total_step })).denoised_latent;
  const w = (await S[3].run({ latent: x })).wav_tts.data; return { son: new Float32Array(w.subarray(0, Math.min(long, w.length))), sr };
}
let n = 0; let annule = 0; let finesse = 8;
let file: Promise<unknown> = Promise.resolve();
port.onmessage = (e: MessageEvent) => {
  const m = e.data as { ouvre?: boolean; id?: number; texte?: string; l?: string; voix?: string; vitesse?: number; pas?: number; vide?: boolean }; if (m.vide) { annule = m.id ?? 0; return; }
  file = file.then(async () => {
    try { await ouvre(); if (m.ouvre) { port.postMessage({ pret: true, carte }); return; } if ((m.id ?? 0) < annule) return; const t0 = performance.now(); const r = await synthese(m.texte!, m.l!, m.voix!, m.vitesse ?? 1.05, m.pas ?? finesse); const ms = performance.now() - t0;
      // Appareil modeste : moins de passes, pour que la phrase suivante arrive à temps.
      const charge = (ms * r.sr) / 1000 / r.son.length; if (n++ > 0 && charge > 0.7) finesse = Math.max(3, Math.round(finesse * 0.7)); port.postMessage({ id: m.id, son: r.son, sr: r.sr, ms }, [r.son.buffer]); }
    catch (err) { port.postMessage({ id: m.id, rate: String(err) }); }
  });
};
