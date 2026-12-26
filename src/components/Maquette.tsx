import { useEffect, useState } from 'react';
import type { Modele } from '../univers/engins';
import type { Pose } from '../univers/studio';

const pret: Record<string, string> = {};
/** Le portrait d'une vraie maquette 3D, calculé à la demande. Vide tant qu'il n'est pas prêt. */
export function useMaquette(m: Modele, pose: Pose = {}) {
  const cle = m + JSON.stringify(pose);
  const [url, setUrl] = useState(pret[cle] ?? '');
  useEffect(() => { let off = false; if (pret[cle]) return setUrl(pret[cle]); void Promise.all([import('../univers/studio'), import('../univers/sondes').then((s) => s.vraie(m))]).then(([s, g]) => { pret[cle] = s.portrait(m, pose, g); if (!off) setUrl(pret[cle]); }).catch(() => undefined); return () => { off = true; }; }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  return url;
}
export function Maquette({ m, pose, className = '', alt = '' }: { m: Modele; pose?: Pose; className?: string; alt?: string }) {
  const url = useMaquette(m, pose);
  return url ? <img src={url} alt={alt} className={`ap-fade object-contain ${className}`} draggable={false} /> : <span className={`block ${className}`} />;
}
