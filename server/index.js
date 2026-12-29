const express = require('express');
const cors = require('cors');
const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const { readDb, writeDb } = require('./data/store');
const { parseHytekResults } = require('./parsers/hytekParser');
const { parseCancheoText } = require('./parsers/cancheoParser');

/**
 * Reconstruye cada página del PDF agrupando los textos por coordenada Y (misma fila)
 * y ordenándolos por X (izquierda a derecha) con espacios reales entre columnas.
 * Necesario para PDFs de HY-TEK donde pdf-parse pega columnas o las corta por decimales en Y.
 */
function renderPageWithSpaces(pageData) {
  return pageData
    .getTextContent({ normalizeWhitespace: false, disableCombineTextItems: false })
    .then((textContent) => {
      const items = textContent.items
        .filter((it) => it.str && it.str.trim() !== '')
        .map((it) => ({
          str: it.str,
          x: it.transform[4],
          y: it.transform[5],
          width: it.width || 0,
        }));

      if (!items.length) return '';

      // Ordenar de arriba hacia abajo (Y descendente) y de izquierda a derecha (X ascendente)
      const Y_TOLERANCE = 3;
      const rows = [];
      for (const item of items) {
        let row = rows.find((r) => Math.abs(r.y - item.y) <= Y_TOLERANCE);
        if (!row) {
          row = { y: item.y, items: [] };
          rows.push(row);
        }
        row.items.push(item);
      }

      rows.sort((a, b) => b.y - a.y);

      return rows
        .map((row) => {
          row.items.sort((a, b) => a.x - b.x);
          let line = '';
          let prevEnd = null;
          for (const it of row.items) {
            if (prevEnd !== null && it.x - prevEnd > 2) {
              line += ' ';
            }
            line += it.str;
            prevEnd = it.x + it.width;
          }
          return line.replace(/\s+/g, ' ').trim();
        })
        .filter(Boolean)
        .join('\n');
    });
}

const PDF_PARSE_OPTIONS = { pagerender: renderPageWithSpaces };

const app = express();
const PORT = process.env.PORT || 3001;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'grandprix2026';

// Tokens de sesión en memoria
const activeTokens = new Set();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Recepción de PDFs únicamente en memoria (no se exponen para descarga pública)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (_req, file, cb) => {
    if (
      file.mimetype === 'application/pdf' ||
      file.originalname.toLowerCase().endsWith('.pdf')
    ) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos PDF.'));
    }
  },
});

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token || !activeTokens.has(token)) {
    return res.status(401).json({ error: 'No autorizado. Iniciá sesión en el panel Admin.' });
  }
  next();
}

// --- AUTH ADMIN ---
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (!password || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Contraseña incorrecta.' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  activeTokens.add(token);
  res.json({ token });
});

app.get('/api/admin/verify', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

function computeMeetStats(events) {
  let totalEntries = 0;
  let totalRecords = 0;
  const clubsSet = new Set();

  for (const ev of events) {
    totalEntries += ev.entries.length;
    for (const entry of ev.entries) {
      if (entry.isRecord) totalRecords += 1;
      if (entry.club) clubsSet.add(entry.club);
    }
  }

  return {
    stats: {
      eventsCount: events.length,
      entriesCount: totalEntries,
      recordsCount: totalRecords,
      clubsCount: clubsSet.size,
    },
    clubs: Array.from(clubsSet).sort(),
  };
}

function mergeMeetEvents(existingEvents, newEvents) {
  const byId = new Map();
  for (const ev of existingEvents) {
    byId.set(ev.id, ev);
  }
  let added = 0;
  let updated = 0;
  for (const ev of newEvents) {
    if (byId.has(ev.id)) {
      updated += 1;
    } else {
      added += 1;
    }
    byId.set(ev.id, ev);
  }

  const merged = Array.from(byId.values()).sort((a, b) => {
    if (a.eventNumber !== b.eventNumber) return a.eventNumber - b.eventNumber;
    if (a.gender !== b.gender) return a.gender.localeCompare(b.gender);
    return a.ageGroup.localeCompare(b.ageGroup);
  });

  return { merged, added, updated };
}

// --- RESULTADOS (PÚBLICO: solo datos estructurados, SIN descarga de PDF) ---
app.get('/api/results', (_req, res) => {
  const db = readDb();
  const list = db.results.map(({ events, ...summary }) => summary);
  res.json(list);
});

app.get('/api/results/:id', (req, res) => {
  const db = readDb();
  const meet = db.results.find((r) => r.id === req.params.id);
  if (!meet) return res.status(404).json({ error: 'Jornada no encontrada.' });
  res.json(meet);
});

app.post('/api/admin/results', requireAdmin, upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Debés seleccionar un archivo PDF de resultados.' });
    }

    const pdfData = await pdfParse(req.file.buffer, PDF_PARSE_OPTIONS);
    const parsed = parseHytekResults(pdfData.text || '');

    if (!parsed.events.length || parsed.stats.entriesCount === 0) {
      return res.status(422).json({
        error:
          'Se detectaron ' +
          parsed.events.length +
          ' pruebas pero 0 resultados individuales/relevos. Verificá que el PDF sea un reporte de Resultados de HY-TEK con texto seleccionable.',
      });
    }

    const title =
      (req.body.title && req.body.title.trim()) ||
      parsed.meetTitle ||
      req.file.originalname.replace(/\.pdf$/i, '');
    const date = (req.body.date && req.body.date.trim()) || parsed.meetDate || new Date().toISOString().slice(0, 10);
    const venue = (req.body.venue && req.body.venue.trim()) || '';

    const record = {
      id: `res-${Date.now()}`,
      title,
      date,
      venue,
      uploadedAt: new Date().toISOString(),
      stats: parsed.stats,
      clubs: parsed.clubs,
      events: parsed.events,
    };

    const db = readDb();
    db.results.unshift(record);
    writeDb(db);

    const { events, ...summary } = record;
    res.status(201).json(summary);
  } catch (err) {
    console.error('Error procesando PDF de resultados:', err);
    res.status(500).json({ error: err.message || 'Error al procesar el PDF.' });
  }
});

// Agregar / actualizar pruebas de otro PDF dentro de una misma fecha existente
app.post('/api/admin/results/:id/append', requireAdmin, upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Debés seleccionar un archivo PDF de resultados.' });
    }

    const db = readDb();
    const meet = db.results.find((r) => r.id === req.params.id);
    if (!meet) {
      return res.status(404).json({ error: 'La fecha seleccionada no existe.' });
    }

    const pdfData = await pdfParse(req.file.buffer, PDF_PARSE_OPTIONS);
    const parsed = parseHytekResults(pdfData.text || '');

    if (!parsed.events.length || parsed.stats.entriesCount === 0) {
      return res.status(422).json({
        error:
          'Se detectaron ' +
          parsed.events.length +
          ' pruebas pero 0 resultados individuales/relevos en el PDF.',
      });
    }

    const { merged, added, updated } = mergeMeetEvents(meet.events || [], parsed.events);
    const { stats, clubs } = computeMeetStats(merged);

    meet.events = merged;
    meet.stats = stats;
    meet.clubs = clubs;
    meet.updatedAt = new Date().toISOString();

    writeDb(db);

    const { events, ...summary } = meet;
    res.json({
      ...summary,
      mergeInfo: {
        addedEvents: added,
        updatedEvents: updated,
        newEntries: parsed.stats.entriesCount,
      },
    });
  } catch (err) {
    console.error('Error agregando PDF a jornada:', err);
    res.status(500).json({ error: err.message || 'Error al procesar el PDF.' });
  }
});

app.delete('/api/admin/results/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const prevLen = db.results.length;
  db.results = db.results.filter((r) => r.id !== req.params.id);
  if (db.results.length === prevLen) {
    return res.status(404).json({ error: 'Jornada no encontrada.' });
  }
  writeDb(db);
  res.json({ ok: true });
});

// --- CANCHEO (PÚBLICO: vista buscable mobile-first, SIN descarga de PDF) ---
app.get('/api/cancheo', (_req, res) => {
  const db = readDb();
  const list = db.cancheo.map(({ sections, entries, events, ...summary }) => summary);
  res.json(list);
});

app.get('/api/cancheo/:id', (req, res) => {
  const db = readDb();
  const item = db.cancheo.find((c) => c.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Cancheo no encontrado.' });
  res.json(item);
});

app.post('/api/admin/cancheo', requireAdmin, upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Debés seleccionar un archivo PDF de cancheo.' });
    }

    const pdfData = await pdfParse(req.file.buffer, PDF_PARSE_OPTIONS);
    const parsed = parseCancheoText(pdfData.text || '');

    if (parsed.stats.entriesCount === 0 && !parsed.sections.length) {
      return res.status(422).json({
        error: 'No se pudo extraer texto del PDF de cancheo. Verificá que no sea una imagen escaneada.',
      });
    }

    const title =
      (req.body.title && req.body.title.trim()) ||
      parsed.subtitle ||
      parsed.meetTitle ||
      req.file.originalname.replace(/\.pdf$/i, '');
    const date = (req.body.date && req.body.date.trim()) || parsed.meetDate || new Date().toISOString().slice(0, 10);

    const record = {
      id: `can-${Date.now()}`,
      title,
      date,
      uploadedAt: new Date().toISOString(),
      format: parsed.format,
      stats: parsed.stats,
      clubs: parsed.clubs,
      events: parsed.events,
      sectionsCount: parsed.sectionsCount,
      totalLines: parsed.totalLines,
      sections: parsed.sections,
    };

    const db = readDb();
    // Cancheo vigente único: reemplaza el archivo anterior al subir uno nuevo
    db.cancheo = [record];
    writeDb(db);

    const { sections, events, ...summary } = record;
    res.status(201).json(summary);
  } catch (err) {
    console.error('Error procesando PDF de cancheo:', err);
    res.status(500).json({ error: err.message || 'Error al procesar el PDF.' });
  }
});

app.delete('/api/admin/cancheo/:id', requireAdmin, (req, res) => {
  const db = readDb();
  db.cancheo = db.cancheo.filter((c) => c.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

function normalizeProgram(program) {
  if (Array.isArray(program)) {
    return program.map((p) => String(p).trim()).filter(Boolean);
  }
  if (typeof program === 'string') {
    return program
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

function computeStandings(results, meetId = '') {
  const sourceMeets = meetId ? results.filter((r) => r.id === meetId) : results;
  const clubsMap = new Map();

  for (const meet of sourceMeets) {
    for (const ev of meet.events || []) {
      for (const entry of ev.entries || []) {
        if (!entry.club) continue;
        const pts = typeof entry.points === 'number' && Number.isFinite(entry.points) ? entry.points : 0;
        if (pts <= 0 && !entry.isRecord) continue;

        const key = entry.club.trim().toLowerCase();
        if (!clubsMap.has(key)) {
          clubsMap.set(key, {
            club: entry.club.trim(),
            points: 0,
            records: 0,
            scoringEntries: 0,
            byMeet: {},
          });
        }

        const acc = clubsMap.get(key);
        acc.points = Math.round((acc.points + pts) * 100) / 100;
        if (pts > 0) acc.scoringEntries += 1;
        if (entry.isRecord) acc.records += 1;

        if (!acc.byMeet[meet.id]) {
          acc.byMeet[meet.id] = {
            meetId: meet.id,
            title: meet.title,
            date: meet.date,
            points: 0,
            records: 0,
          };
        }
        acc.byMeet[meet.id].points = Math.round((acc.byMeet[meet.id].points + pts) * 100) / 100;
        if (entry.isRecord) acc.byMeet[meet.id].records += 1;
      }
    }
  }

  const standings = Array.from(clubsMap.values())
    .map((item) => ({
      ...item,
      breakdown: Object.values(item.byMeet),
    }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.records !== a.records) return b.records - a.records;
      return a.club.localeCompare(b.club);
    });

  return {
    meetId: meetId || null,
    meetsCount: sourceMeets.length,
    standings,
  };
}

// --- PUNTAJE POR EQUIPOS (calculado automáticamente desde todos los resultados) ---
app.get('/api/standings', (req, res) => {
  const db = readDb();
  const meetId = typeof req.query.meetId === 'string' ? req.query.meetId.trim() : '';
  res.json(computeStandings(db.results, meetId));
});

// --- PRÓXIMAS FECHAS ---
app.get('/api/dates', (_req, res) => {
  const db = readDb();
  res.json(db.dates);
});

app.post('/api/admin/dates', requireAdmin, (req, res) => {
  const { title, date, time, venue, status, registrationUrl, notes, program } = req.body || {};
  if (!title || !date) {
    return res.status(400).json({ error: 'Título y fecha son obligatorios.' });
  }
  const db = readDb();
  const newDate = {
    id: `fecha-${Date.now()}`,
    title: title.trim(),
    date: date.trim(),
    time: (time || '').trim(),
    venue: (venue || '').trim(),
    status: (status || 'Próxima').trim(),
    registrationUrl: (registrationUrl || '').trim(),
    notes: (notes || '').trim(),
    program: normalizeProgram(program),
  };
  db.dates.push(newDate);
  db.dates.sort((a, b) => a.date.localeCompare(b.date));
  writeDb(db);
  res.status(201).json(newDate);
});

app.put('/api/admin/dates/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const idx = db.dates.findIndex((d) => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Fecha no encontrada.' });
  const updates = { ...req.body };
  if ('program' in updates) {
    updates.program = normalizeProgram(updates.program);
  }
  db.dates[idx] = { ...db.dates[idx], ...updates, id: req.params.id };
  db.dates.sort((a, b) => a.date.localeCompare(b.date));
  writeDb(db);
  res.json(db.dates[idx]);
});

app.delete('/api/admin/dates/:id', requireAdmin, (req, res) => {
  const db = readDb();
  db.dates = db.dates.filter((d) => d.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// --- FOTOS (ENLACES A ÁLBUMES EXTERNOS) ---
app.get('/api/photos', (_req, res) => {
  const db = readDb();
  res.json(db.photos);
});

app.post('/api/admin/photos', requireAdmin, (req, res) => {
  const { title, date, url, description } = req.body || {};
  if (!title || !url) {
    return res.status(400).json({ error: 'Título y enlace de Google Drive son obligatorios.' });
  }
  let parsedUrl;
  try {
    parsedUrl = new URL(url.trim());
  } catch {
    return res.status(400).json({ error: 'El enlace ingresado no es una URL válida.' });
  }
  const host = parsedUrl.hostname.toLowerCase();
  if (host !== 'drive.google.com' && !host.endsWith('.drive.google.com')) {
    return res.status(400).json({
      error: 'Solo se permiten enlaces de Google Drive (https://drive.google.com/...).',
    });
  }

  const db = readDb();
  const album = {
    id: `foto-${Date.now()}`,
    title: title.trim(),
    date: (date || '').trim(),
    url: url.trim(),
    platform: 'Google Drive',
    description: (description || '').trim(),
    createdAt: new Date().toISOString(),
  };
  db.photos.unshift(album);
  writeDb(db);
  res.status(201).json(album);
});

app.delete('/api/admin/photos/:id', requireAdmin, (req, res) => {
  const db = readDb();
  db.photos = db.photos.filter((p) => p.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// --- CLUBES Y SEDES (DIRECCIONES) ---
app.get('/api/clubs', (_req, res) => {
  const db = readDb();
  const sorted = [...db.clubs].sort((a, b) => a.name.localeCompare(b.name));
  res.json(sorted);
});

app.post('/api/admin/clubs', requireAdmin, (req, res) => {
  const { name, address, city, mapsUrl, poolInfo, notes } = req.body || {};
  if (!name || !address) {
    return res.status(400).json({ error: 'Nombre del club y dirección son obligatorios.' });
  }
  const db = readDb();
  const club = {
    id: `club-${Date.now()}`,
    name: name.trim(),
    address: address.trim(),
    city: (city || '').trim(),
    mapsUrl: (mapsUrl || '').trim(),
    poolInfo: (poolInfo || '').trim(),
    notes: (notes || '').trim(),
  };
  db.clubs.push(club);
  writeDb(db);
  res.status(201).json(club);
});

app.put('/api/admin/clubs/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const idx = db.clubs.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Club no encontrado.' });
  db.clubs[idx] = {
    ...db.clubs[idx],
    name: (req.body.name ?? db.clubs[idx].name).trim(),
    address: (req.body.address ?? db.clubs[idx].address).trim(),
    city: (req.body.city ?? db.clubs[idx].city ?? '').trim(),
    mapsUrl: (req.body.mapsUrl ?? db.clubs[idx].mapsUrl ?? '').trim(),
    poolInfo: (req.body.poolInfo ?? db.clubs[idx].poolInfo ?? '').trim(),
    notes: (req.body.notes ?? db.clubs[idx].notes ?? '').trim(),
    id: req.params.id,
  };
  writeDb(db);
  res.json(db.clubs[idx]);
});

app.delete('/api/admin/clubs/:id', requireAdmin, (req, res) => {
  const db = readDb();
  db.clubs = db.clubs.filter((c) => c.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

// Servir build de producción si existe dist/
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Manejo global de errores (incl. Multer)
app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || 'Error en la solicitud.' });
});

app.listen(PORT, () => {
  console.log(`🏊‍♂️ Servidor GRAND PRIX DEL SUR corriendo en http://localhost:${PORT}`);
});
