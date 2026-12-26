import { buffers, FAIRE, type Quoi, type Semis } from './semis';

/** Le semis du ciel, dans un fil à part : la page ne s'arrête jamais pour compter les étoiles. */
const port = self as unknown as { postMessage: (m: unknown, t?: Transferable[]) => void; onmessage: ((e: MessageEvent<{ id: number; quoi: Quoi; args: unknown }>) => void) | null };
port.onmessage = async ({ data: { id, quoi, args } }) => {
  try { const r = await (FAIRE[quoi] as (a: unknown) => Semis | Semis[] | Promise<Semis>)(args); port.postMessage({ id, r }, buffers(r)); } catch (e) { port.postMessage({ id, e: String(e) }); }
};
