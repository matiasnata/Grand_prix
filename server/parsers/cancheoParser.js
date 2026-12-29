/**
 * Parser especializado para PDFs de Cancheo / Programa de Competencias (HY-TEK's MEET MANAGER).
 * Estructura de salida:
 *   events -> [{ eventNumber, title, isRelay, heats: [{ heatNumber, totalHeats, startTime, entries: [{ lane, name, age, club, seedTime }] }] }]
 * Incluye fallback genérico si el PDF tiene otro formato.
 */

const IGNORE_PATTERNS = [
  /^Club\s+CIDENA/i,
  /HY-TEK'?s\s+MEET\s+MANAGER/i,
  /^Página\s+\d+/i,
  /^Carril\s+Nombre\s+Edad/i,
  /^Programa\s+de\s+Competencias/i,
  /^RECORD:/i,
];

// Líneas de récord previas a la tabla de carriles (ej: "7-8 CIDENA: 51.32 CRISTALDO CIRO", "19&O CIDENA: 1:04.19 FONT LUCAS")
const RECORD_LINE_REGEX = /^(?:\d+(?:-\d+)?|\d+&O)\s+[A-ZÁÉÍÓÚÑ0-9]+:\s+[\d:.]+/i;

// Encabezado de evento: "Evento 84 Niños 7-9 50 CC Metro Estilo de Pecho"
const EVENT_REGEX = /^Evento\s+(\d+)\s+(.+)$/i;

// Encabezado de serie:
// "Serie 1 of 2 Finales Contra Tiempo Inicia a las 05:00 PM"
// "Serie 3 Finales Contra Tiempo Inicia a las 05:16 PM... (Evento 86 Niños 12 & Mayores 100 CC Metro Estilo de Espalda)"
const HEAT_REGEX =
  /^Serie\s+(\d+)(?:\s+(?:of|de)\s+(\d+))?(?:.*?Inicia\s+a\s+las\s+([\d:]+(?:\s*(?:AM|PM))?))?(?:.*?\(Evento\s+(\d+)\s+(.+?)\))?/i;

// Fila individual: "1 Ledesma, Gustavo 8 Quilmes Atletico Club NT"
// También soporta nombres que terminan en un dígito antes de la edad: "3 Vogel, Julian 5 15 Academia Natacion Buenos Aires 1:45.00"
// Usamos greedy (.+?) combinado con edad (\d{1,2}) seguida del nombre de club (que empieza con letra) y tiempo final.
const INDIVIDUAL_LANE_REGEX =
  /^(\d{1,2})\s+(.+?)\s+(\d{1,2})\s+([A-Za-zÁÉÍÓÚÑáéíóúñ].+?)\s+(NT|[xX]?(?:\d+:)?\d{1,2}\.\d{2}[SLY]?)$/;

// Fila de relevo: "1 Club Aleman DE Quilmes A NT" o "2 Sol DE Mayo A 2:15.00"
const RELAY_LANE_REGEX =
  /^(\d{1,2})\s+(.+?)\s+([A-Z])\s+(NT|[xX]?(?:\d+:)?\d{1,2}\.\d{2}[SLY]?)$/;

function cleanLine(raw) {
  return raw.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractMetadata(rawLines) {
  let meetTitle = '';
  let meetDate = '';
  let subtitle = '';

  for (const raw of rawLines.slice(0, 10)) {
    const line = cleanLine(raw);
    if (!line || /HY-TEK|Página/i.test(line)) continue;

    if (/^Programa\s+de\s+Competencias/i.test(line)) {
      subtitle = line;
      continue;
    }

    if (!meetTitle && !/^Evento\s+\d+/i.test(line) && !/^Club\s+CIDENA/i.test(line)) {
      const m = line.match(/^(.+?)\s*-\s*(\d{1,2}\/\d{1,2}\/\d{4}.*)$/);
      if (m) {
        meetTitle = m[1].trim();
        meetDate = m[2].trim();
      } else {
        meetTitle = line;
      }
    }
  }

  return { meetTitle, meetDate, subtitle };
}

function parseGenericSections(rawLines) {
  const SECTION_REGEX = /^(?:\(?Evento\s+\d+.*|Prueba\s+\d+.*|Serie\s+\d+.*|Heat\s+\d+.*|#\d+.*)/i;
  const sections = [];
  let current = { title: 'Programa / Cancheo General', lines: [] };

  for (const raw of rawLines) {
    const line = cleanLine(raw);
    if (!line || IGNORE_PATTERNS.some((re) => re.test(line))) continue;
    if (SECTION_REGEX.test(line)) {
      if (current.lines.length > 0) sections.push(current);
      current = { title: line.replace(/^\(/, '').replace(/\)$/, ''), lines: [] };
    } else {
      current.lines.push(line);
    }
  }
  if (current.lines.length > 0) sections.push(current);
  return sections;
}

function parseCancheoText(text) {
  const rawLines = text.split(/\r?\n/);
  const { meetTitle, meetDate, subtitle } = extractMetadata(rawLines);

  const eventsMap = new Map();
  const eventsOrder = [];
  const clubsSet = new Set();

  let currentEvent = null;
  let currentHeat = null;

  function getOrCreateEvent(eventNumber, title) {
    if (eventsMap.has(eventNumber)) {
      return eventsMap.get(eventNumber);
    }
    const cleanTitle = title.trim();
    const ev = {
      id: `ev-${eventNumber}`,
      eventNumber,
      title: cleanTitle,
      label: `Evento ${eventNumber} — ${cleanTitle}`,
      isRelay: /relevo|posta/i.test(cleanTitle),
      heats: [],
    };
    eventsMap.set(eventNumber, ev);
    eventsOrder.push(ev);
    return ev;
  }

  for (const raw of rawLines) {
    const line = cleanLine(raw);
    if (!line) continue;
    if (IGNORE_PATTERNS.some((re) => re.test(line))) continue;
    if (RECORD_LINE_REGEX.test(line)) continue;

    // 1. Encabezado de Evento
    const evMatch = line.match(EVENT_REGEX);
    if (evMatch) {
      currentEvent = getOrCreateEvent(Number(evMatch[1]), evMatch[2]);
      currentHeat = null;
      continue;
    }

    // 2. Encabezado de Serie (incluye continuaciones entre páginas con "(Evento N ...)")
    const heatMatch = line.match(HEAT_REGEX);
    if (heatMatch) {
      const heatNumber = Number(heatMatch[1]);
      const totalHeats = heatMatch[2] ? Number(heatMatch[2]) : null;
      const startTime = heatMatch[3] ? heatMatch[3].trim() : '';

      if (heatMatch[4] && heatMatch[5]) {
        currentEvent = getOrCreateEvent(Number(heatMatch[4]), heatMatch[5]);
      }

      if (!currentEvent) continue;

      let existingHeat = currentEvent.heats.find((h) => h.heatNumber === heatNumber);
      if (!existingHeat) {
        existingHeat = {
          heatNumber,
          totalHeats,
          startTime,
          entries: [],
        };
        currentEvent.heats.push(existingHeat);
      } else {
        if (totalHeats && !existingHeat.totalHeats) existingHeat.totalHeats = totalHeats;
        if (startTime && !existingHeat.startTime) existingHeat.startTime = startTime;
      }
      currentHeat = existingHeat;
      continue;
    }

    if (!currentEvent || !currentHeat) continue;

    // 3. Fila de carril (Relevo o Individual)
    if (currentEvent.isRelay) {
      const relMatch = line.match(RELAY_LANE_REGEX);
      if (relMatch) {
        const lane = Number(relMatch[1]);
        const club = relMatch[2].trim();
        const teamLetter = relMatch[3].toUpperCase();
        const rawSeed = relMatch[4].toUpperCase();
        const seedTime = rawSeed.replace(/[SLY]$/i, '');

        clubsSet.add(club);
        currentHeat.entries.push({
          lane,
          name: `${club} (${teamLetter})`,
          age: null,
          club,
          teamLetter,
          seedTime,
          isRelay: true,
        });
        continue;
      }
    }

    const indMatch = line.match(INDIVIDUAL_LANE_REGEX);
    if (indMatch) {
      const lane = Number(indMatch[1]);
      const name = indMatch[2].trim();
      const age = Number(indMatch[3]);
      const club = indMatch[4].trim();
      const rawSeed = indMatch[5].toUpperCase();
      const seedTime = rawSeed.replace(/[SLY]$/i, '');

      clubsSet.add(club);
      currentHeat.entries.push({
        lane,
        name,
        age,
        club,
        seedTime,
        isRelay: false,
      });
    }
  }

  // Completar totalHeats faltantes (en series que continúan en página siguiente sin "of N") y ordenar carriles
  let heatsCount = 0;
  let entriesCount = 0;

  for (const ev of eventsOrder) {
    const inferredTotal = ev.heats.reduce(
      (max, h) => Math.max(max, h.totalHeats || 0, h.heatNumber),
      0
    );
    ev.heats.sort((a, b) => a.heatNumber - b.heatNumber);
    for (const heat of ev.heats) {
      if (!heat.totalHeats) heat.totalHeats = inferredTotal;
      heat.entries.sort((a, b) => a.lane - b.lane);
      heatsCount += 1;
      entriesCount += heat.entries.length;
    }
  }

  const validEvents = eventsOrder.filter((ev) => ev.heats.some((h) => h.entries.length > 0));

  if (validEvents.length > 0 && entriesCount > 0) {
    const clubs = Array.from(clubsSet).sort();
    return {
      format: 'hytek_programa',
      meetTitle,
      meetDate,
      subtitle,
      stats: {
        eventsCount: validEvents.length,
        heatsCount,
        entriesCount,
        clubsCount: clubs.length,
      },
      clubs,
      events: validEvents,
      sectionsCount: validEvents.length,
      totalLines: entriesCount,
      sections: [],
    };
  }

  // Fallback genérico
  const sections = parseGenericSections(rawLines);
  return {
    format: 'generic',
    meetTitle,
    meetDate,
    subtitle,
    stats: {
      eventsCount: sections.length,
      heatsCount: 0,
      entriesCount: sections.reduce((acc, s) => acc + s.lines.length, 0),
      clubsCount: 0,
    },
    clubs: [],
    events: [],
    sectionsCount: sections.length,
    totalLines: sections.reduce((acc, s) => acc + s.lines.length, 0),
    sections,
  };
}

module.exports = { parseCancheoText };
