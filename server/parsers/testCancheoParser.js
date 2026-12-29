const assert = require('assert');
const { parseCancheoText } = require('./cancheoParser');

const samplePrograma = `
Club CIDENA HY-TEK's MEET MANAGER 7.0 - 10:55 AM 23/8/2025 Página 1
CIDENA 2025 - 23/8/2025 a 24/8/2025
Programa de Competencias - PROGRAMA 11
Evento 84 Niños 7-9 50 CC Metro Estilo de Pecho
7-8 CIDENA: 51.32 CRISTALDO CIRO
9 CIDENA: 45.57 CIRO CRISTALDO
Carril Nombre Edad Equipo Tiempo para Sembrado
Serie 1 of 2 Finales Contra Tiempo Inicia a las 05:00 PM
1 Ledesma, Gustavo 8 Quilmes Atletico Club NT
2 Certoma, Luca 8 Club Quilmes Oeste NT
Serie 2 of 2 Finales Contra Tiempo Inicia a las 05:02 PM
1 Benicio, Caraballo 8 Club Cooperarios 1:40.00
3 Balbuena, Thomas 9 Academia Natacion Buenos Aires 51.00

Evento 86 Niños 12 & Mayores 100 CC Metro Estilo de Espalda
12 CIDENA: 1:10.86 MORENO SANTIAGO
19&O CIDENA: 1:04.19 FONT LUCAS
Carril Nombre Edad Equipo Tiempo para Sembrado
Serie 1 of 11 Finales Contra Tiempo Inicia a las 05:10 PM
2 Espindola, Dante E 12 Sportclub Puerto Nizuc NT

Club CIDENA HY-TEK's MEET MANAGER 7.0 - 10:55 AM 23/8/2025 Página 2
CIDENA 2025 - 23/8/2025 a 24/8/2025
Programa de Competencias - PROGRAMA 11
Serie 3 Finales Contra Tiempo Inicia a las 05:16 PM... (Evento 86 Niños 12 & Mayores 100 CC Metro Estilo de Espalda)
1 Espinosa, Federico 12 Academia Natacion Buenos Aires 1:50.00
3 Vogel, Julian 5 15 Academia Natacion Buenos Aires 1:45.00
`;

const parsed = parseCancheoText(samplePrograma);

assert.strictEqual(parsed.format, 'hytek_programa');
assert.strictEqual(parsed.meetTitle, 'CIDENA 2025');
assert.strictEqual(parsed.events.length, 2);
assert.strictEqual(parsed.stats.heatsCount, 4);
assert.strictEqual(parsed.stats.entriesCount, 7);

// Evento 84
const ev84 = parsed.events[0];
assert.strictEqual(ev84.eventNumber, 84);
assert.strictEqual(ev84.heats.length, 2);
assert.strictEqual(ev84.heats[0].startTime, '05:00 PM');
assert.strictEqual(ev84.heats[0].entries[0].lane, 1);
assert.strictEqual(ev84.heats[0].entries[0].name, 'Ledesma, Gustavo');
assert.strictEqual(ev84.heats[0].entries[0].age, 8);
assert.strictEqual(ev84.heats[0].entries[0].seedTime, 'NT');

// Evento 86 con continuación en página 2 y nombre con número ("Vogel, Julian 5")
const ev86 = parsed.events[1];
assert.strictEqual(ev86.eventNumber, 86);
assert.strictEqual(ev86.heats.length, 2);
assert.strictEqual(ev86.heats[1].heatNumber, 3);
assert.strictEqual(ev86.heats[1].totalHeats, 11);
assert.strictEqual(ev86.heats[1].startTime, '05:16 PM');
const vogel = ev86.heats[1].entries[1];
assert.strictEqual(vogel.lane, 3);
assert.strictEqual(vogel.name, 'Vogel, Julian 5');
assert.strictEqual(vogel.age, 15);
assert.strictEqual(vogel.club, 'Academia Natacion Buenos Aires');
assert.strictEqual(vogel.seedTime, '1:45.00');

console.log('✅ Parser Cancheo (Programa de Competencias) verificado:', parsed.stats);
