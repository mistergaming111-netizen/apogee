import { useId } from 'react';

/** Module lunaire, dessiné autour de (0, 0), pieds à y = 26. */
export function Lem({ fire }: { fire?: boolean }) {
  const u = useId().replace(/:/g, '');
  return (
    <g>
      <defs>
        <linearGradient id={`${u}o`}><stop offset="0" stopColor="#ffe3a0" /><stop offset=".35" stopColor="#c98a2c" /><stop offset=".6" stopColor="#f0bf62" /><stop offset="1" stopColor="#5d3a10" /></linearGradient>
        <linearGradient id={`${u}g`}><stop offset="0" stopColor="#f2f2f0" /><stop offset=".5" stopColor="#a5a7aa" /><stop offset="1" stopColor="#3b3d42" /></linearGradient>
        <linearGradient id={`${u}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".35" stopColor="#ffd9a0" stopOpacity=".6" /><stop offset="1" stopColor="#ff9a4a" stopOpacity="0" /></linearGradient>
        <filter id={`${u}b`} x="-60%" y="-10%" width="220%" height="130%"><feGaussianBlur stdDeviation="2" /></filter>
      </defs>
      {fire && <g className="ap-fire" style={{ transformOrigin: '0 14px' }}><path d="M-5 14h10l9 52H-14z" fill={`url(#${u}f)`} filter={`url(#${u}b)`} /></g>}
      <path d="M-16 8-29 25M16 8l13 17M-18-2-27 22M18-2l9 24" stroke="#c9a24e" strokeWidth="1.600" /><path d="M-34 25.500h11M23 25.500h11" stroke="#d8c48e" strokeWidth="2.400" strokeLinecap="round" />
      <path d="M-5 10h10l3 7H-8z" fill="#2b2725" />
      <path d="M-20 10-18-4h36l2 14z" fill={`url(#${u}o)`} /><path d="M-9 10-8-4M8-4l1 14M-19 3h38" stroke="#5d3a10" strokeWidth=".6" opacity=".8" />
      <path d="M-14-4-15-14-9-23H8l7 8 0 11z" fill={`url(#${u}g)`} /><path d="M-9-23-6-13H5L8-23M-6-13-8-4M5-13 7-4" stroke="#45484e" strokeWidth=".7" fill="none" />
      <path d="m-12.500-14 5 1.500-1.500-6zM11.500-14 6-12.500 7.500-18.500z" fill="#0b0d12" /><path d="M-3-4v-6h6v6z" fill="#33363c" />
      <path d="M3-23v-7M-1-30q4 5 8 0" stroke="#d5d7da" strokeWidth="1.200" fill="none" /><path d="M-19-12h4v4h-4zM15-12h4v4h-4z" fill="#8b8e94" />
    </g>
  );
}
/** Face avant de la station, avec son port d'amarrage. Rayon du port : 142. */
export function Port() {
  const u = useId().replace(/:/g, '');
  const wing = (x: number) => <g key={x}>{[-104, 12].map((y) => <g key={y}><path d={`M${x} ${y}h330v92h-330z`} fill={`url(#${u}p)`} />{Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${x + i * 33} ${y}v92`} stroke="#1b1006" strokeWidth={i % 5 ? 1.5 : 4} />)}<path d={`M${x} ${y + 31}h330M${x} ${y + 61}h330`} stroke="#1b1006" strokeWidth="1.500" /></g>)}<path d={`M${x} -5h330v10h-330z`} fill="#8d8f94" /></g>;
  return (
    <g>
      <defs>
        <linearGradient id={`${u}p`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a5a28" /><stop offset=".5" stopColor="#4c2c12" /><stop offset="1" stopColor="#a87434" /></linearGradient>
        <linearGradient id={`${u}t`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e4e5e8" /><stop offset=".4" stopColor="#a3a6ac" /><stop offset="1" stopColor="#2c2f35" /></linearGradient>
        <radialGradient id={`${u}m`} cx=".36" cy=".3" r=".85"><stop offset="0" stopColor="#fbfaf6" /><stop offset=".5" stopColor="#b9babd" /><stop offset="1" stopColor="#34373d" /></radialGradient>
        <radialGradient id={`${u}h`} cx=".62" cy=".66" r=".8"><stop offset="0" stopColor="#5b5f68" /><stop offset="1" stopColor="#0b0d11" /></radialGradient>
      </defs>
      {wing(-560)}{wing(230)}
      <path d="M-230-38h460v76h-460z" fill={`url(#${u}t)`} /><path d="M-200-38v76M-170-38v76M170-38v76M200-38v76" stroke="#4d5057" strokeWidth="2" />
      <circle r="168" fill={`url(#${u}t)`} /><circle r="168" fill="none" stroke="#22252b" strokeWidth="2" />{Array.from({ length: 24 }, (_, i) => <path key={i} transform={`rotate(${i * 15})`} d="M0-164v10" stroke="#3d4148" strokeWidth="3" />)}
      <circle r="142" fill={`url(#${u}m)`} /><circle r="120" fill="#1d2026" /><circle r="114" fill={`url(#${u}m)`} />
      {[0, 120, 240].map((a) => <path key={a} transform={`rotate(${a})`} d="M-26-118h52l-12 34h-28z" fill="#d6d8dc" stroke="#43474e" strokeWidth="2" />)}
      <circle r="82" fill={`url(#${u}h)`} /><circle r="82" fill="none" stroke="#8f939a" strokeWidth="4" />
      <circle r="42" fill="#0b0d11" stroke="#e9eaec" strokeWidth="2" /><path d="M-34 0h68M0-34v68" stroke="#fff" strokeWidth="6" /><path d="M-60 0h14M46 0h14M0-60v14M0 46v14" stroke="#fff" strokeWidth="4" />
      {[45, 135, 225, 315].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 131} cy={Math.sin((a * Math.PI) / 180) * 131} r="5" fill="#ffd27a" />)}
    </g>
  );
}
