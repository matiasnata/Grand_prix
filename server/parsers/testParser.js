const assert = require('assert');
const { parseHytekResults } = require('./hytekParser');

const sampleText = `
Club CIDENA HY-TEK's MEET MANAGER 7.0 - 3:48 PM 14/8/2026 Página 1
GRAND PRIX MASTER 2026 - 2/8/2026
Resultados
Evento 1 Hombres 18-24 50 CC Metro Estilo Libre
RECORD: 26.80 R AGUSTIN MANES PARIS VILLA ESPAÑA
Nombre Edad Equipo Tiempo para Sembrado Tiempo de Finales Puntos
1 Opitz, Dylan 18 Juventud DE Bernal 25.00 J25.00R 40
2 Oliva, Nazareno 24 Juventud DE Bernal 27.00 27.39 15
4 Calvimonte, Matias 23 Juventud DE Bernal 28.00 x27.86
--- Caballero, Roman 44 Argentinos DE Quilmes 30.50 DQ
Non-continuous turning action

Evento 24 Hombres 30-34 100 CC Metro CI
RECORD: 1:08.95 R LAZARTE EMILIANO
1 Lazarte, Emiliano 33 Club Aleman DE Quilmes 1:12.00 J1:08.80R 40
32.26 36.54
*2 Bonifacio, Leandro 31 Club Social Y Deportivo Nahuel 1:18.01 1:12.73 12 . 50
33.08 39.65
*2 Mansilla, Brian 33 Argentinos DE Quilmes 1:11.90 1:12.73 12 . 50
34.79 37.94

Evento 7 Mujeres 100-119 200 CC Metro Estilo Libre Relevo
RECORD: 2:12.64 R JUVENTUD DE BERNAL
1 Juventud DE Bernal A NT J2:04.19R 40
1) Gomez, Mariela W41 2) Alfaro, Nahir J W20 3) Tonini, Julieta W27 4) Pernarcig, Morena W18
29.39 31.17 33.54 30.09
--- Club Aleman DE Quilmes A NT DQ
Early take-off swimmer #2
1) Denham, Silvia W52 2) Serwatka, Flavia W64 3) Corletti, Cecilia W45 4) Torres, Carla W61
38.89 47.35 48.11 41.64
`;

const parsed = parseHytekResults(sampleText);

assert.strictEqual(parsed.meetTitle, 'GRAND PRIX MASTER 2026');
assert.strictEqual(parsed.meetDate, '2/8/2026');
assert.strictEqual(parsed.events.length, 3);

// Evento 1
const ev1 = parsed.events[0];
assert.strictEqual(ev1.eventNumber, 1);
assert.strictEqual(ev1.entries.length, 4);
assert.strictEqual(ev1.entries[0].isRecord, true);
assert.strictEqual(ev1.entries[0].points, 40);
assert.strictEqual(ev1.entries[2].isExhibition, true);
assert.strictEqual(ev1.entries[3].isDQ, true);
assert.strictEqual(ev1.entries[3].dqReason, 'Non-continuous turning action');

// Evento 24 (empate + splits + puntos decimales)
const ev24 = parsed.events[1];
assert.strictEqual(ev24.entries[1].isTie, true);
assert.strictEqual(ev24.entries[1].points, 12.5);
assert.deepStrictEqual(ev24.entries[0].splits, ['32.26', '36.54']);

// Evento 7 (relevo + 4 integrantes + DQ reason)
const ev7 = parsed.events[2];
assert.strictEqual(ev7.isRelay, true);
assert.strictEqual(ev7.entries.length, 2);
assert.strictEqual(ev7.entries[0].swimmers.length, 4);
assert.strictEqual(ev7.entries[0].splits.length, 4);
assert.strictEqual(ev7.entries[1].isDQ, true);
assert.strictEqual(ev7.entries[1].dqReason, 'Early take-off swimmer #2');

console.log('✅ Parser HY-TEK verificado correctamente:', parsed.stats);
