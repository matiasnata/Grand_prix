const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname);
const DB_PATH = path.join(DATA_DIR, 'db.json');

const DEFAULT_DB = {
  results: [],
  cancheo: [],
  dates: [
    {
      id: 'fecha-demo-1',
      title: '1ª Fecha — Grand Prix del Sur 2026',
      date: '2026-08-02',
      time: '09:00 hs (Ablandamiento 08:15 hs)',
      venue: 'Natatorio a confirmar — Zona Sur',
      status: 'Inscripción abierta',
      registrationUrl: '',
      notes: 'Podés editar o eliminar esta fecha desde el panel Admin.',
      program: [],
    },
  ],
  photos: [],
  clubs: [],
};

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), 'utf8');
  }
}

function readDb() {
  ensureDb();
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      results: Array.isArray(parsed.results) ? parsed.results : [],
      cancheo: Array.isArray(parsed.cancheo) ? parsed.cancheo : [],
      dates: Array.isArray(parsed.dates) ? parsed.dates : [],
      photos: Array.isArray(parsed.photos) ? parsed.photos : [],
      clubs: Array.isArray(parsed.clubs) ? parsed.clubs : [],
    };
  } catch (err) {
    console.error('Error leyendo db.json, reiniciando estructura:', err);
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }
}

function writeDb(data) {
  ensureDb();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

module.exports = { readDb, writeDb, DB_PATH };
