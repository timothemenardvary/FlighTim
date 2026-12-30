// Parse le JSON d'un vol Flightradar24 (réponse de l'API "flight playback" :
// result.response.data.flight). Il donne une trace plus dense que les autres
// sources (position, altitude, vitesse et cap pour chaque relevé), l'avion,
// la compagnie et les aéroports avec leur fuseau, mais aucun horaire de
// porte ni horaire programmé : décollage et atterrissage sont déduits de la
// trace, les horaires manquants pouvant venir d'une source moins
// prioritaire du même vol (cf. fusion dans app.js).

import { pathDistanceKm, decimate } from './kmlParser.js';

// Renvoie le vol, ou `null` si le texte n'est pas un JSON Flightradar24 (on
// laisse alors le parseur FlightAware traiter le fichier).
export function parseFR24JSON(text, filename) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const flight = data?.result?.response?.data?.flight;
  if (!flight) return null;

  const rawPoints = (flight.track || [])
    .filter((p) => p.latitude != null && p.longitude != null)
    .map((p) => ({
      lat: p.latitude,
      lon: p.longitude,
      alt: p.altitude?.feet ?? null,
      t: p.timestamp != null ? p.timestamp * 1000 : null,
      speed: p.speed?.kts ?? null,
      heading: p.heading ?? null,
    }));
  if (rawPoints.length < 2) {
    throw new Error(`Aucune trace exploitable dans ${filename}`);
  }

  // Décollage / atterrissage : premier et dernier relevé en vol. Pour
  // l'atterrissage, l'horaire annoncé par FR24 ("Landed 19:40") prime.
  const airborne = rawPoints.filter((p) => p.alt > 0 && p.t != null);
  const takeoffAt = airborne[0]?.t ?? null;
  const status = flight.status?.generic;
  const landedAt = status?.status?.type === 'arrival' && status.eventTime?.utc
    ? status.eventTime.utc * 1000
    : airborne[airborne.length - 1]?.t ?? null;

  const firstT = rawPoints[0].t, lastT = rawPoints[rawPoints.length - 1].t;
  const startTime = firstT != null ? new Date(firstT).toISOString() : null;
  const endTime = lastT != null ? new Date(lastT).toISOString() : null;
  const date = new Date(takeoffAt ?? firstT).toISOString().slice(0, 10);

  const origin = flight.airport?.origin || {};
  const destination = flight.airport?.destination || {};
  // Petits vols (ex : Island Development Company) : FR24 n'a ni numéro ni
  // indicatif, on reprend alors le numéro du nom de fichier
  // ("IDC1_19112026.txt" -> "IDC1"), seul moyen de rapprocher le vol de Notion.
  const flightNumber = (flight.identification?.number?.default || '').toUpperCase()
    || filename.split(/[_\s.]/)[0].toUpperCase();

  const maxAltitude = rawPoints.reduce((m, p) => (p.alt != null && p.alt > m ? p.alt : m), 0);
  const maxSpeed = rawPoints.reduce((m, p) => (p.speed != null && p.speed > m ? p.speed : m), 0);
  const photo = flight.aircraftImages?.thumbnails?.[0];

  return {
    id: filename,
    flightNumber,
    callsign: flight.identification?.callsign || null,
    airline: flight.airline?.name || null,
    aircraftType: flight.aircraft?.model?.text || flight.aircraft?.model?.code || null,
    aircraftCode: flight.aircraft?.model?.code || null, // code OACI ("A20N"), cf fleet.js
    registration: flight.aircraft?.identification?.registration || null,
    depIata: origin.code?.iata || null,
    depIcao: origin.code?.icao || null,
    depName: origin.position?.region?.city || null,
    arrIata: destination.code?.iata || null,
    arrIcao: destination.code?.icao || null,
    arrName: destination.position?.region?.city || null,
    date,
    startTime,
    endTime,
    depGateSchedAt: null,
    depGateActualAt: null,
    depTakeoffSchedAt: null,
    depTakeoffActualAt: takeoffAt,
    arrGateSchedAt: null,
    arrGateActualAt: null,
    arrLandingSchedAt: null,
    arrLandingActualAt: landedAt,
    depTz: origin.timezone?.name || null,
    arrTz: destination.timezone?.name || null,
    depGate: null,
    arrGate: null,
    depTerminal: null,
    arrTerminal: null,
    depRunway: null,
    arrRunway: null,
    distanceKm: Math.round(pathDistanceKm(rawPoints)),
    maxAltitude: Math.round(maxAltitude),
    maxSpeed: maxSpeed ? Math.round(maxSpeed) : null,
    fuelBurnGallons: null,
    fuelBurnLbs: null,
    // Vignette Jetphotos (URL externe, chargée à l'affichage seulement).
    photoUrl: photo?.src || null,
    photoCredit: photo ? [photo.source || 'Jetphotos', photo.copyright].filter(Boolean).join(' · ') : null,
    source: 'fr24-json',
    sourceFile: filename,
    points: decimate(rawPoints),
  };
}
