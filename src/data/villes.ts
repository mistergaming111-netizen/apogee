import { L } from '../lib/i18n';

/** Villes à choisir dans une liste : le jeu ne demande jamais où tu es. */
export interface Ville { id: string; nom: string; lat: number; lon: number; /** Fuseau horaire. */ tz: string }
const brut = `paris|Paris|Paris|48.857|2.352|Europe/Paris
marseille|Marseille|Marseille|43.296|5.370|Europe/Paris
lyon|Lyon|Lyon|45.764|4.836|Europe/Paris
toulouse|Toulouse|Toulouse|43.605|1.444|Europe/Paris
bordeaux|Bordeaux|Bordeaux|44.838|-0.579|Europe/Paris
lille|Lille|Lille|50.629|3.057|Europe/Paris
nantes|Nantes|Nantes|47.218|-1.554|Europe/Paris
strasbourg|Strasbourg|Strasbourg|48.573|7.752|Europe/Paris
rennes|Rennes|Rennes|48.117|-1.678|Europe/Paris
nice|Nice|Nice|43.710|7.262|Europe/Paris
bruxelles|Bruxelles|Brussels|50.850|4.352|Europe/Brussels
geneve|Genève|Geneva|46.204|6.143|Europe/Zurich
montreal|Montréal|Montreal|45.502|-73.567|America/Toronto
londres|Londres|London|51.507|-0.128|Europe/London
madrid|Madrid|Madrid|40.417|-3.703|Europe/Madrid
lisbonne|Lisbonne|Lisbon|38.722|-9.139|Europe/Lisbon
rome|Rome|Rome|41.903|12.496|Europe/Rome
berlin|Berlin|Berlin|52.520|13.405|Europe/Berlin
amsterdam|Amsterdam|Amsterdam|52.368|4.904|Europe/Amsterdam
stockholm|Stockholm|Stockholm|59.329|18.069|Europe/Stockholm
reykjavik|Reykjavik|Reykjavik|64.147|-21.943|Atlantic/Reykjavik
athenes|Athènes|Athens|37.984|23.728|Europe/Athens
varsovie|Varsovie|Warsaw|52.230|21.012|Europe/Warsaw
moscou|Moscou|Moscow|55.756|37.617|Europe/Moscow
istanbul|Istanbul|Istanbul|41.008|28.978|Europe/Istanbul
alger|Alger|Algiers|36.754|3.059|Africa/Algiers
casablanca|Casablanca|Casablanca|33.573|-7.590|Africa/Casablanca
tunis|Tunis|Tunis|36.806|10.182|Africa/Tunis
lecaire|Le Caire|Cairo|30.044|31.236|Africa/Cairo
dakar|Dakar|Dakar|14.717|-17.467|Africa/Dakar
abidjan|Abidjan|Abidjan|5.360|-4.008|Africa/Abidjan
lagos|Lagos|Lagos|6.524|3.379|Africa/Lagos
kinshasa|Kinshasa|Kinshasa|-4.442|15.266|Africa/Kinshasa
nairobi|Nairobi|Nairobi|-1.292|36.822|Africa/Nairobi
lecap|Le Cap|Cape Town|-33.925|18.424|Africa/Johannesburg
antananarivo|Antananarivo|Antananarivo|-18.879|47.508|Indian/Antananarivo
saintdenis|Saint-Denis de La Réunion|Saint-Denis, Réunion|-20.882|55.451|Indian/Reunion
dubai|Dubaï|Dubai|25.205|55.271|Asia/Dubai
mumbai|Mumbai|Mumbai|19.076|72.878|Asia/Kolkata
delhi|Delhi|Delhi|28.614|77.209|Asia/Kolkata
bangkok|Bangkok|Bangkok|13.756|100.502|Asia/Bangkok
singapour|Singapour|Singapore|1.352|103.820|Asia/Singapore
pekin|Pékin|Beijing|39.904|116.407|Asia/Shanghai
shanghai|Shanghai|Shanghai|31.230|121.474|Asia/Shanghai
seoul|Séoul|Seoul|37.567|126.978|Asia/Seoul
tokyo|Tokyo|Tokyo|35.677|139.650|Asia/Tokyo
sydney|Sydney|Sydney|-33.869|151.209|Australia/Sydney
auckland|Auckland|Auckland|-36.849|174.763|Pacific/Auckland
noumea|Nouméa|Nouméa|-22.276|166.457|Pacific/Noumea
papeete|Papeete|Papeete|-17.535|-149.570|Pacific/Tahiti
honolulu|Honolulu|Honolulu|21.307|-157.858|Pacific/Honolulu
losangeles|Los Angeles|Los Angeles|34.052|-118.244|America/Los_Angeles
sanfrancisco|San Francisco|San Francisco|37.775|-122.419|America/Los_Angeles
vancouver|Vancouver|Vancouver|49.283|-123.121|America/Vancouver
chicago|Chicago|Chicago|41.878|-87.630|America/Chicago
houston|Houston|Houston|29.760|-95.370|America/Chicago
newyork|New York|New York|40.713|-74.006|America/New_York
miami|Miami|Miami|25.762|-80.192|America/New_York
mexico|Mexico|Mexico City|19.433|-99.133|America/Mexico_City
fortdefrance|Fort-de-France|Fort-de-France|14.604|-61.067|America/Martinique
cayenne|Cayenne|Cayenne|4.922|-52.313|America/Cayenne
bogota|Bogota|Bogotá|4.711|-74.072|America/Bogota
lima|Lima|Lima|-12.046|-77.043|America/Lima
rio|Rio de Janeiro|Rio de Janeiro|-22.907|-43.173|America/Sao_Paulo
buenosaires|Buenos Aires|Buenos Aires|-34.604|-58.382|America/Argentina/Buenos_Aires
santiago|Santiago du Chili|Santiago, Chile|-33.449|-70.669|America/Santiago`;
export const VILLES: Ville[] = brut.split('\n').map((l) => { const [id, fr, en, lat, lon, tz] = l.split('|'); return { id, nom: L(fr, en), lat: +lat, lon: +lon, tz }; });
export const VILLE: Record<string, Ville> = Object.fromEntries(VILLES.map((v) => [v.id, v]));
/** La liste rangée par ordre alphabétique, pour les menus. */
export const VILLES_AZ = [...VILLES].sort((a, b) => a.nom.localeCompare(b.nom));
/** Distance au sol entre deux points, en kilomètres. */
export function ecart(a: { lat: number; lon: number }, b: { lat: number; lon: number }) { const D = Math.PI / 180; const h = Math.sin(((b.lat - a.lat) * D) / 2) ** 2 + Math.cos(a.lat * D) * Math.cos(b.lat * D) * Math.sin(((b.lon - a.lon) * D) / 2) ** 2; return 12_742 * Math.asin(Math.sqrt(h)); }
