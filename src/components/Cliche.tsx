import { useState } from 'react';
import { L } from '../lib/i18n';
import { nature, pageOf, PHOTO, photoUrl, type Size } from '../lib/photos';
import { srcOf } from './Astro';
import { AT } from './Portrait';

/** Une vraie photo, en pleine page, avec son auteur et sa licence. */
export function Cliche({ id, size = 960, className = '', credit = true, alt = '', fit = 'cover', eager }: { id: string; size?: Size; className?: string; credit?: boolean; alt?: string; fit?: 'cover' | 'contain'; eager?: boolean }) {
  const [seen, setSeen] = useState(false);
  const p = PHOTO[id];
  return (
    <figure className={`${/(^| )absolute( |$)/.test(className) ? '' : 'relative '}overflow-hidden bg-black ${className}`}>
      <img src={srcOf(id, size)} alt={alt} loading={eager ? undefined : 'lazy'} decoding="async" style={fit === 'cover' ? { objectPosition: AT[id] ?? (p && p.h > p.w * 1.1 ? '50% 26%' : undefined) } : undefined} onLoad={() => setSeen(true)} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} className={`h-full w-full transition-opacity duration-300 ${fit === 'cover' ? 'object-cover' : 'object-contain'} ${seen ? '' : 'opacity-0'}`} />
      {credit && <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-1.5 pt-6 text-right text-sm leading-tight text-papier/85">{nature(id)}{p && <>, <a href={pageOf(p)} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">{p.who}</a> ({p.lic === 'Public domain' ? L('domaine public', 'public domain') : p.lic})</>}</figcaption>}
    </figure>
  );
}
export { photoUrl };
