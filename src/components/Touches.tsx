/** Rappel des commandes au clavier, toujours visible. Rien sur un écran tactile, où les boutons sont à l'écran. */
export function Touches({ list, className = '' }: { list: readonly (readonly [string[], string])[]; className?: string }) {
  return (
    <ul className={`hidden flex-wrap gap-x-5 gap-y-2 text-base [text-shadow:0_1px_4px_#000] [@media(pointer:fine)]:flex ${className}`} data-testid="touches">
      {list.map(([k, dit]) => <li key={dit} className="flex items-center gap-2"><span className="flex gap-1">{k.map((x) => <kbd key={x} className="grid h-7 min-w-7 place-items-center rounded border border-papier/50 bg-black/60 px-1.5 font-sans text-sm font-semibold leading-none">{x}</kbd>)}</span>{dit}</li>)}
    </ul>
  );
}
