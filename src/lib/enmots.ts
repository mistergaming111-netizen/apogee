/** Écrit les nombres et les unités en toutes lettres : une voix de synthèse lit bien les mots, mal les chiffres. */
type Lg = 'fr' | 'en';
const U = { fr: 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf'.split(' '), en: 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ') };
const D = { fr: ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'], en: ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'] };
function cent(n: number, l: Lg, fin: boolean): string {
  const [c, r] = [Math.floor(n / 100), n % 100]; let s = '';
  if (l === 'en') { if (c) s = `${U.en[c]} hundred`; if (r) s += `${c ? ' and ' : ''}${r < 20 ? U.en[r] : D.en[Math.floor(r / 10)] + (r % 10 ? `-${U.en[r % 10]}` : '')}`; return s; }
  if (c) s = c > 1 ? `${U.fr[c]} cent${!r && fin ? 's' : ''}` : 'cent'; if (!r) return s;
  const d = Math.floor(r / 10); const x = d === 7 || d === 9 ? r - (d - 1) * 10 : r % 10; const t = r < 20 ? U.fr[r] : D.fr[d] + (x === 0 ? (d === 8 && fin ? 's' : '') : (x === 1 || x === 11) && d < 8 ? ` et ${U.fr[x]}` : `-${U.fr[x]}`);
  return `${s}${c ? ' ' : ''}${t}`;
}
export function entier(n: number, l: Lg): string {
  if (n < 0) return `${l === 'fr' ? 'moins' : 'minus'} ${entier(-n, l)}`; if (n === 0) return U[l][0]; if (n >= 1e15) return String(n);
  const out: string[] = []; const noms = l === 'fr' ? ['', 'mille', 'million', 'milliard', 'billion'] : ['', 'thousand', 'million', 'billion', 'trillion'];
  for (let i = 4; i >= 0; i--) { const q = Math.floor(n / 1000 ** i) % 1000; if (!q) continue; const nom = noms[i]; if (l === 'fr' && i === 1) out.push(q === 1 ? 'mille' : `${cent(q, l, false)} mille`); else out.push(`${cent(q, l, i !== 1)}${nom ? ` ${nom}${l === 'fr' && q > 1 ? 's' : ''}` : ''}`); }
  return out.join(' ');
}
const UNITES: Record<Lg, [RegExp, string][]> = {
  fr: [[/km\/h/g, 'kilomètres à l’heure'], [/km\/s/g, 'kilomètres par seconde'], [/m\/s²/g, 'mètres par seconde carrée'], [/m\/s/g, 'mètres par seconde'], [/km²/g, 'kilomètres carrés'], [/km\b/g, 'kilomètres'], [/kg\b/g, 'kilos'], [/cm\b/g, 'centimètres'], [/mm\b/g, 'millimètres'], [/m\b/g, 'mètres'], [/°\s?C/g, 'degrés'], [/°/g, 'degrés'], [/%/g, 'pour cent'], [/h\b/g, 'heures'], [/min\b/g, 'minutes'], [/s\b/g, 'secondes'], [/t\b/g, 'tonnes'], [/g\b/g, 'g']],
  en: [[/km\/h/g, 'kilometres per hour'], [/km\/s/g, 'kilometres per second'], [/m\/s²/g, 'metres per second squared'], [/m\/s/g, 'metres per second'], [/km²/g, 'square kilometres'], [/km\b/g, 'kilometres'], [/kg\b/g, 'kilograms'], [/cm\b/g, 'centimetres'], [/mm\b/g, 'millimetres'], [/m\b/g, 'metres'], [/°\s?C/g, 'degrees Celsius'], [/°/g, 'degrees'], [/%/g, 'percent'], [/h\b/g, 'hours'], [/min\b/g, 'minutes'], [/s\b/g, 'seconds'], [/t\b/g, 'tonnes'], [/g\b/g, 'g']],
};
/** Une année anglaise se lit par deux chiffres : nineteen sixty-nine. */
const annee = (n: number) => { const [a, b] = [Math.floor(n / 100), n % 100]; return b === 0 ? `${entier(a, 'en')} hundred` : `${entier(a, 'en')} ${b < 10 ? `oh ${entier(b, 'en')}` : entier(b, 'en')}`; };
export function enMots(texte: string, l: Lg): string {
  let s = texte.replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/−/g, '-');
  s = l === 'fr' ? s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1') : s.replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
  // Les noms de catalogue s'épellent : J1407b, TRAPPIST-1e.
  s = s.replace(/([A-Za-zÀ-ÿ])-?(\d+)([a-z])\b/g, '$1 $2 $3').replace(/([A-Za-zÀ-ÿ])-?(\d)/g, '$1 $2');
  if (l === 'fr') s = s.replace(/\b1er\b/g, 'premier').replace(/\b1re\b/g, 'première').replace(/\b(\d+)e\b/g, (_, n: string) => ({ 4: 'quatrième', 5: 'cinquième', 9: 'neuvième', 19: 'dix-neuvième', 21: 'vingt et unième' } as Record<string, string>)[n] ?? `${entier(+n, 'fr').replace(/e$/, '')}ième`);
  for (const [r, m] of UNITES[l]) s = s.replace(new RegExp(`(\\d) ?(?:${r.source})`, 'g'), `$1 ${m}`);
  return s.replace(/(^|[\s(])-(\d)/g, l === 'fr' ? '$1moins $2' : '$1minus $2').replace(/\d+(?:[.,]\d+)?/g, (x) => {
    const [a, b] = x.split(/[.,]/); if (b !== undefined && ((l === 'fr') === x.includes(','))) return `${entier(+a, l)} ${l === 'fr' ? 'virgule' : 'point'} ${l === 'fr' ? `${b.match(/^0*/)![0].split('').map(() => 'zéro ').join('')}${+b ? entier(+b, l) : ''}`.trim() : b.split('').map((k) => U.en[+k]).join(' ')}`;
    if (b !== undefined) return `${entier(+a, l)} ${entier(+b, l)}`; if (l === 'en' && a.length === 4 && +a >= 1100 && +a < 2000) return annee(+a); return a.length > 1 && a[0] === '0' ? a.split('').map((k) => U[l][+k]).join(' ') : entier(+a, l);
  }).replace(/\s+/g, ' ').trim();
}
