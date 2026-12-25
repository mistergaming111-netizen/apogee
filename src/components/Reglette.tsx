/** Un curseur avec son nom à gauche et sa valeur à droite. `k` va de 0 à 1. */
export function Reglette({ nom, dit, k, on, id, pas = 0.001 }: { nom: string; dit: string; k: number; on: (k: number) => void; id: string; pas?: number }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3 text-base"><span className="text-papier/80">{nom}</span><b className="whitespace-nowrap tabular-nums">{dit}</b></span>
      <input type="range" min={0} max={1} step={pas} value={k} onChange={(e) => on(Number(e.target.value))} className="ap-range w-full" style={{ '--v': `${k * 100}%` } as React.CSSProperties} aria-label={nom} aria-valuetext={dit} data-testid={id} />
    </label>
  );
}
/** Choix unique, en boutons accolés. */
export function Choix<K extends string>({ nom, list, v, on, id }: { nom: string; list: readonly (readonly [K, string])[]; v: K; on: (k: K) => void; id: string }) {
  return <div className="flex overflow-hidden rounded border border-papier/35" role="radiogroup" aria-label={nom}>{list.map(([k, n]) => <button key={k} role="radio" aria-checked={k === v} onClick={() => on(k)} className={`min-w-0 flex-1 px-2 py-2 text-base font-semibold leading-tight ${k === v ? 'bg-papier text-nuit' : 'hover:bg-papier/15'}`} data-testid={`${id}-${k}`}>{n}</button>)}</div>;
}
