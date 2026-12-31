// Noms canoniques de compagnie, de type d'avion et d'immatriculation. Les
// sources ne les écrivent pas de la même façon : "KLM Royal Dutch Airlines"
// (FlightAware) / "KLM" (KML) / "KL" (Notion) ; "Airbus A220-300
// (biréacteur)" / "A220-300" / "BCS3" ; "F-HOZD" / "FHOZD". Sans ce passage,
// les stats compteraient un même avion ou une même compagnie sur plusieurs
// lignes. Tout est calculé à l'affichage : les données importées restent
// telles quelles.

import { normalizeFlightNumber } from './flightNumber.js';

const AIRLINE_NAMES = {
  AF: 'Air France', KL: 'KLM', TO: 'Transavia France', HV: 'Transavia', EK: 'Emirates',
  PG: 'Bangkok Airways', TR: 'Scoot', UO: 'HK Express', VN: 'Vietnam Airlines', WY: 'Oman Air',
  HM: 'Air Seychelles', MK: 'Air Mauritius', U2: 'easyJet', EC: 'easyJet Europe', FR: 'Ryanair',
  VY: 'Vueling', LH: 'Lufthansa', BA: 'British Airways', IB: 'Iberia', LX: 'Swiss',
  AZ: 'ITA Airways', TP: 'TAP Air Portugal', DL: 'Delta Air Lines', UA: 'United Airlines',
  AA: 'American Airlines', QR: 'Qatar Airways', EY: 'Etihad Airways', SQ: 'Singapore Airlines',
  CX: 'Cathay Pacific', TG: 'Thai Airways', AS: 'Alaska Airlines', VS: 'Virgin Atlantic',
  // Compagnies sans code IATA : code OACI (préfixe du numéro de vol).
  IDC: 'Island Development Company',
};
const NAME_TO_CODE = new Map(Object.entries(AIRLINE_NAMES).map(([code, name]) => [simplify(name), code]));

function simplify(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function codeFromFlightNumber(flightNumber) {
  const fn = normalizeFlightNumber(flightNumber);
  return /^([A-Z]{3})\d/.exec(fn)?.[1] || /^([A-Z0-9]{2})\d/.exec(fn)?.[1] || null;
}

// { code, name } ou null. Le code vient du numéro de vol (le plus fiable),
// sinon du nom ; le nom affiché est toujours celui de la table quand on la
// connaît, sinon le nom brut de la source.
export function canonicalAirline(rawName, flightNumber) {
  const raw = String(rawName || '').trim();
  let code = codeFromFlightNumber(flightNumber);
  if (!code || !AIRLINE_NAMES[code]) {
    const s = simplify(raw);
    const byName = NAME_TO_CODE.get(s)
      || [...NAME_TO_CODE].find(([name]) => s.startsWith(name + ' '))?.[1]
      || (AIRLINE_NAMES[raw.toUpperCase()] ? raw.toUpperCase() : null);
    code = byName || code;
  }
  const name = AIRLINE_NAMES[code] || raw;
  return name ? { code: code || null, name } : null;
}

// Types d'avion par code OACI, du plus spécifique au plus général (A320neo
// avant A320, 737 MAX avant 737-800...). `match` couvre les écritures vues
// dans les sources (FlightAware, FR24, Notion).
const AIRCRAFT_TYPES = [
  ['BCS1', 'Airbus A220-100', /\bBCS1\b|A220-?100|CS100/],
  ['BCS3', 'Airbus A220-300', /\bBCS3\b|A220-?300|CS300/],
  ['A19N', 'Airbus A319neo', /\bA19N\b|A319-?1\d\dN|A319\s?neo/],
  ['A20N', 'Airbus A320neo', /\bA20N\b|A320-?2\d\dN|A320\s?neo/],
  ['A21N', 'Airbus A321neo', /\bA21N\b|A321-?2\d\dN[XY]?|A321\s?(neo|XLR|LR)/],
  ['A318', 'Airbus A318', /\bA318\b/],
  ['A319', 'Airbus A319', /\bA319\b/],
  ['A320', 'Airbus A320', /\bA320\b/],
  ['A321', 'Airbus A321', /\bA321\b/],
  ['A332', 'Airbus A330-200', /\bA332\b|A330-?2\d\d/],
  ['A333', 'Airbus A330-300', /\bA333\b|A330-?3\d\d/],
  ['A339', 'Airbus A330-900', /\bA339\b|A330-?9\d\d|A330\s?neo/],
  ['A359', 'Airbus A350-900', /\bA359\b|A350-?9\d\d/],
  ['A35K', 'Airbus A350-1000', /\bA35K\b|A350-?10\d\d/],
  ['A388', 'Airbus A380', /\bA388\b|A380/],
  ['B38M', 'Boeing 737 MAX 8', /\bB38M\b|737\s?MAX\s?8|737-8\b/],
  ['B39M', 'Boeing 737 MAX 9', /\bB39M\b|737\s?MAX\s?9|737-9\b/],
  ['B737', 'Boeing 737-700', /\bB737\b(?!-)|737-?7[0-9A-Z]{2}\b/],
  ['B738', 'Boeing 737-800', /\bB738\b|737-?8[0-9A-Z]{2}\b/],
  ['B739', 'Boeing 737-900', /\bB739\b|737-?9[0-9A-Z]{2}\b/],
  ['B752', 'Boeing 757-200', /\bB752\b|757-?2[0-9A-Z]{2}\b/],
  ['B763', 'Boeing 767-300', /\bB763\b|767-?3[0-9A-Z]{2}/],
  ['B772', 'Boeing 777-200', /\bB77[2L]\b|777-?2[0-9A-Z]{2}/],
  ['B77W', 'Boeing 777-300ER', /\bB77W\b|777-?3[0-9A-Z]{2}/],
  ['B788', 'Boeing 787-8', /\bB788\b|787-?8/],
  ['B789', 'Boeing 787-9', /\bB789\b|787-?9/],
  ['B78X', 'Boeing 787-10', /\bB78X\b|787-?10/],
  ['E170', 'Embraer E170', /\bE170\b|ERJ[\s-]?170-?100/],
  ['E75L', 'Embraer E175', /\bE75[LS]\b|E175|ERJ[\s-]?170-?200/],
  ['E190', 'Embraer E190', /\bE190(?!\d)(?!-?E2)|ERJ-?190-?100/],
  ['E195', 'Embraer E195', /\bE195(?!\d)(?!-?E2)|ERJ-?190-?200/],
  ['E290', 'Embraer E190-E2', /\bE290\b|E190-?E2|ERJ-?190-?300/],
  ['E295', 'Embraer E195-E2', /\bE295\b|E195-?E2|ERJ-?190-?400/],
  ['CRJ2', 'Bombardier CRJ200', /\bCRJ2\b|CRJ-?200/],
  ['CRJ7', 'Bombardier CRJ700', /\bCRJ7\b|CRJ-?700/],
  ['CRJ9', 'Bombardier CRJ900', /\bCRJ9\b|CRJ-?900/],
  ['CRJX', 'Bombardier CRJ1000', /\bCRJX\b|CRJ-?1000/],
  ['AT76', 'ATR 72-600', /\bAT7\d\b|ATR\s?72/],
  ['AT46', 'ATR 42-600', /\bAT4\d\b|ATR\s?42/],
  ['DH8D', 'De Havilland Dash 8-400', /\bDH8D\b|Dash\s?8-?400|Q400/],
  ['DHC6', 'De Havilland Twin Otter', /\bDHC6\b|Twin\s?Otter/],
  ['B190', 'Beechcraft 1900D', /\bB190\b|1900D?\b/],
  ['MD88', 'McDonnell Douglas MD-88', /\bMD88\b|MD-?88/],
  ['MD90', 'McDonnell Douglas MD-90', /\bMD90\b|MD-?90/],
];
const TYPE_BY_CODE = new Map(AIRCRAFT_TYPES.map(([code, name]) => [code, name]));

// { code, name, maker } ou null. `code` = code OACI quand la source le donne
// (FlightAware, FR24), sinon déduit du texte ; un type inconnu de la table
// garde son texte, nettoyé des précisions du type "(biréacteur)".
export function canonicalAircraft(code, text) {
  const upperCode = String(code || '').trim().toUpperCase();
  const clean = String(text || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  let hit = TYPE_BY_CODE.has(upperCode) ? [upperCode, TYPE_BY_CODE.get(upperCode)] : null;
  if (!hit && clean) {
    const t = AIRCRAFT_TYPES.find(([, , match]) => match.test(clean.toUpperCase()) || match.test(clean));
    if (t) hit = [t[0], t[1]];
  }
  if (!hit && upperCode) {
    const t = AIRCRAFT_TYPES.find(([, , match]) => match.test(upperCode));
    if (t) hit = [t[0], t[1]];
  }
  const name = hit ? hit[1] : clean;
  if (!name) return null;
  return { code: hit ? hit[0] : null, name, maker: makerOf(name) };
}

const MAKERS = ['Airbus', 'Boeing', 'Embraer', 'Bombardier', 'ATR', 'De Havilland', 'Beechcraft', 'McDonnell Douglas'];
function makerOf(name) {
  return MAKERS.find((m) => name.toLowerCase().startsWith(m.toLowerCase())) || 'Autre';
}

// Préfixes de nationalité qui s'écrivent avec un tiret (les plus longs
// d'abord) ; N (États-Unis), JA (Japon) et HL (Corée) s'écrivent sans.
const REG_PREFIXES = [
  'A4O', '9H', '9V', '9M', '5Y', '4X', '7T', 'S7', 'A6', 'A7', 'HB', 'HA', 'HS', 'PH', 'PK', 'PR', 'PP',
  'EC', 'EI', 'ES', 'ET', 'EW', 'CS', 'CC', 'CN', 'OO', 'OE', 'OH', 'OK', 'OM', 'OY', 'SE', 'SP', 'SU', 'SX',
  'LN', 'LV', 'LX', 'LY', 'LZ', 'TC', 'TS', 'VH', 'VN', 'VT', 'YL', 'YR', 'YU', 'ZK', 'ZS', 'UR', 'AP',
  'B', 'C', 'D', 'F', 'G', 'I',
];

// Immatriculation au format usuel ("FHOZD" -> "F-HOZD"), ou null.
export function canonicalRegistration(raw) {
  const s = String(raw || '').toUpperCase().replace(/\s+/g, '');
  if (!s) return null;
  if (s.includes('-') || /^(N\d|JA|HL)/.test(s)) return s;
  const prefix = REG_PREFIXES.find((p) => s.startsWith(p) && s.length - p.length >= 2);
  return prefix ? `${prefix}-${s.slice(prefix.length)}` : s;
}
