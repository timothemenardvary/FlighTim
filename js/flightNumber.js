// Clé de rapprochement "NUMERO|YYYY-MM-DD" partagée par toutes les sources
// (traces KML/FlightAware, CSV et pages HTML Notion). Les sources n'écrivent
// pas le numéro de vol de la même façon : forme IATA ("AF1141"), forme ICAO
// ("AFR1141", saisie à la main dans Notion ou ident FlightAware), voire titre
// de page Notion suffixé de la date ("AFR1141 - 20261004"). Sans
// normalisation, un même vol apparaît en double dans la liste.

const ICAO_TO_IATA = {
  AFR: 'AF', KLM: 'KL', TVF: 'TO', TRA: 'HV', UAE: 'EK', BKP: 'PG',
  TGW: 'TR', HKE: 'UO', HVN: 'VN', OMA: 'WY', SEH: 'GQ', EZY: 'U2',
  EJU: 'EC', RYR: 'FR', VLG: 'VY', DLH: 'LH', BAW: 'BA', IBE: 'IB',
  SWR: 'LX', AZA: 'AZ', ITY: 'AZ', TAP: 'TP', DAL: 'DL', UAL: 'UA',
  AAL: 'AA', QTR: 'QR', ETD: 'EY', SIA: 'SQ', CPA: 'CX', THA: 'TG',
  SEY: 'HM',
};

export function normalizeFlightNumber(raw) {
  const token = (raw || '').trim().toUpperCase().split(/\s+/)[0] || '';
  const m = /^([A-Z]{3})(\d{1,4}[A-Z]?)$/.exec(token);
  if (m && ICAO_TO_IATA[m[1]]) return ICAO_TO_IATA[m[1]] + m[2];
  return token;
}

export function flightKey(flightNumber, date) {
  return `${normalizeFlightNumber(flightNumber)}|${date || ''}`;
}
