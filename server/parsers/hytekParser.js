/**
 * Parser especializado para PDFs exportados por HY-TEK's MEET MANAGER (Resultados).
 * Extrae eventos individuales y de relevo, récords, tiempos, parciales, DQ, no puntuables (x) y puntos.
 */

const HEADER_IGNORE_PATTERNS = [
  /^Club\s+/i,
  /HY-TEK'?s\s+MEET\s+MANAGER/i,
  /^GRAND\s+PRIX/i,
  /^Resultados$/i,
  /^Nombre\s+Edad\s+Equipo/i,
  /^Página\s+\d+/i,
];

const EVENT_REGEX = /^\(?Evento\s+(\d+)\s+(Hombres|Mujeres|Mixto)\s+(\d+-\d+)\s+(.+?)\)?$/i;
const RECORD_REGEX = /^RECORD:\s+([\d:.]+)\s*R(?:\s+(.*))?$/i;
const SPLITS_REGEX = /^(?:(?:\d+:)?\d{1,2}\.\d{2})(?:\s+(?:\d+:)?\d{1,2}\.\d{2})*$/;

// Individual: puesto, nombre, edad (2 dígitos), club, sembrado, final, puntos opcionales
const INDIVIDUAL_REGEX =
  /^(\*?\d+|---)\s+(.+?)\s+(\d{2})\s+(.+?)\s+(NT|(?:\d+:)?\d{1,2}\.\d{2})\s+([xXJ]*(?:(?:\d+:)?\d{1,2}\.\d{2})\s*R?|DQ|NS|DNS|DNF)(?:\s+(\d+(?:\s*\.\s*\d+)?))?$/;

// Relevo: puesto, club, letra equipo (A/B/C...), sembrado, final, puntos opcionales
const RELAY_REGEX =
  /^(\*?\d+|---)\s+(.+?)\s+([A-Z])\s+(NT|(?:\d+:)?\d{1,2}\.\d{2})\s+([xXJ]*(?:(?:\d+:)?\d{1,2}\.\d{2})\s*R?|DQ|NS|DNS|DNF)(?:\s+(\d+(?:\s*\.\s*\d+)?))?$/;

function cleanLine(line) {
  return line.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
}

function isIgnoredHeader(line) {
  if (!line) return true;
  return HEADER_IGNORE_PATTERNS.some((re) => re.test(line));
}

function parseTimeToken(rawToken) {
  const token = rawToken.replace(/\s+/g, '');
  const upper = token.toUpperCase();

  if (upper === 'DQ' || upper === 'NS' || upper === 'DNS' || upper === 'DNF') {
    return {
      raw: token,
      display: upper,
      isDQ: upper === 'DQ',
      isNS: upper === 'NS' || upper === 'DNS',
      isRecord: false,
      isExhibition: false,
      hasJ: false,
    };
  }

  const isExhibition = /^[xX]/.test(token);
  const isRecord = /R$/i.test(token);
  const hasJ = /^[xX]?J/i.test(token);
  const display = token.replace(/^[xX]?J?/i, '').replace(/R$/i, '');

  return {
    raw: token,
    display,
    isDQ: false,
    isNS: false,
    isRecord,
    isExhibition,
    hasJ,
  };
}

function parsePoints(rawPoints) {
  if (!rawPoints) return null;
  const cleaned = rawPoints.replace(/\s+/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseRelaySwimmers(line) {
  // Ej: "1) Opitz, Dylan M18 2) Lopez, Damian M26 3) Baez, Rodrigo M30 4) Bustamante, Juan Cruz M25"
  // A veces el PDF pega la edad al siguiente número: "M254) Cesar, Juan Cruz M23"
  const normalized = line.replace(/([MW]\d{2})(\d\))/g, '$1 $2');
  const matches = [...normalized.matchAll(/(\d)\)\s*([^)]+?)(?=\s+\d\)|$)/g)];
  if (!matches.length) return [];
  return matches.map((m) => m[2].trim());
}

function extractMeetMetadata(lines) {
  let meetTitle = '';
  let meetDate = '';
  for (const raw of lines.slice(0, 15)) {
    const line = cleanLine(raw);
    const titleMatch = line.match(/^(GRAND\s+PRIX.+?)(?:\s*-\s*(\d{1,2}\/\d{1,2}\/\d{4}))?$/i);
    if (titleMatch) {
      meetTitle = titleMatch[1].trim();
      if (titleMatch[2]) meetDate = titleMatch[2].trim();
      break;
    }
  }
  return { meetTitle, meetDate };
}

function parseHytekResults(text) {
  const rawLines = text.split(/\r?\n/);
  const { meetTitle, meetDate } = extractMeetMetadata(rawLines);

  const eventsMap = new Map();
  const eventsOrder = [];
  let currentEvent = null;
  let lastEntry = null;

  for (const raw of rawLines) {
    const line = cleanLine(raw);
    if (!line || isIgnoredHeader(line)) continue;

    // 1. Encabezado de evento (nuevo o continuación)
    const eventMatch = line.match(EVENT_REGEX);
    if (eventMatch) {
      const eventNumber = Number(eventMatch[1]);
      const gender = eventMatch[2];
      const ageGroup = eventMatch[3];
      const discipline = eventMatch[4].trim();
      const isRelay = /relevo/i.test(discipline);
      const key = `${eventNumber}-${gender.toLowerCase()}-${ageGroup}`;

      if (eventsMap.has(key)) {
        currentEvent = eventsMap.get(key);
      } else {
        currentEvent = {
          id: key,
          eventNumber,
          gender,
          ageGroup,
          discipline,
          isRelay,
          record: null,
          entries: [],
        };
        eventsMap.set(key, currentEvent);
        eventsOrder.push(currentEvent);
      }
      lastEntry = null;
      continue;
    }

    if (!currentEvent) continue;

    // 2. Línea de RECORD
    const recMatch = line.match(RECORD_REGEX);
    if (recMatch) {
      currentEvent.record = {
        time: recMatch[1],
        holder: recMatch[2] ? recMatch[2].trim() : '',
      };
      continue;
    }

    // 3. Parciales (splits) pertenecientes al último resultado
    if (lastEntry && SPLITS_REGEX.test(line)) {
      const splits = line.split(/\s+/);
      lastEntry.splits.push(...splits);
      continue;
    }

    // 4. Integrantes de relevo: "1) ... 2) ..."
    if (currentEvent.isRelay && lastEntry && /^\d\)\s*/.test(line)) {
      const swimmers = parseRelaySwimmers(line);
      if (swimmers.length) {
        lastEntry.swimmers.push(...swimmers);
        continue;
      }
    }

    // 5. Resultado de Relevo
    if (currentEvent.isRelay) {
      const relayMatch = line.match(RELAY_REGEX);
      if (relayMatch) {
        const rawPlace = relayMatch[1];
        const club = relayMatch[2].trim();
        const teamLetter = relayMatch[3];
        const seedTime = relayMatch[4];
        const timeInfo = parseTimeToken(relayMatch[5]);
        const points = parsePoints(relayMatch[6]);

        const entry = {
          place: rawPlace === '---' ? null : rawPlace.replace('*', ''),
          isTie: rawPlace.startsWith('*'),
          name: `${club} (${teamLetter})`,
          club,
          teamLetter,
          age: null,
          seedTime,
          finalTime: timeInfo.display,
          rawFinalTime: timeInfo.raw,
          isRecord: timeInfo.isRecord,
          isExhibition: timeInfo.isExhibition,
          isDQ: timeInfo.isDQ,
          dqReason: '',
          points,
          swimmers: [],
          splits: [],
        };

        currentEvent.entries.push(entry);
        lastEntry = entry;
        continue;
      }
    } else {
      // 6. Resultado Individual
      const indMatch = line.match(INDIVIDUAL_REGEX);
      if (indMatch) {
        const rawPlace = indMatch[1];
        const name = indMatch[2].trim();
        const age = Number(indMatch[3]);
        const club = indMatch[4].trim();
        const seedTime = indMatch[5];
        const timeInfo = parseTimeToken(indMatch[6]);
        const points = parsePoints(indMatch[7]);

        const entry = {
          place: rawPlace === '---' ? null : rawPlace.replace('*', ''),
          isTie: rawPlace.startsWith('*'),
          name,
          age,
          club,
          seedTime,
          finalTime: timeInfo.display,
          rawFinalTime: timeInfo.raw,
          isRecord: timeInfo.isRecord,
          isExhibition: timeInfo.isExhibition,
          isDQ: timeInfo.isDQ,
          dqReason: '',
          points,
          splits: [],
        };

        currentEvent.entries.push(entry);
        lastEntry = entry;
        continue;
      }
    }

    // 7. Motivo de DQ (ej. "Non-continuous turning action", "Early take-off swimmer #2")
    if (lastEntry && lastEntry.isDQ && !lastEntry.dqReason && line.length < 100) {
      lastEntry.dqReason = line;
    }
  }

  // Estadísticas resumidas
  let totalEntries = 0;
  let totalRecords = 0;
  const clubsSet = new Set();

  for (const ev of eventsOrder) {
    totalEntries += ev.entries.length;
    for (const entry of ev.entries) {
      if (entry.isRecord) totalRecords += 1;
      if (entry.club) clubsSet.add(entry.club);
    }
  }

  return {
    meetTitle,
    meetDate,
    stats: {
      eventsCount: eventsOrder.length,
      entriesCount: totalEntries,
      recordsCount: totalRecords,
      clubsCount: clubsSet.size,
    },
    clubs: Array.from(clubsSet).sort(),
    events: eventsOrder,
  };
}

module.exports = { parseHytekResults };
