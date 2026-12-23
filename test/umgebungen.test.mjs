import test from 'node:test';
import assert from 'node:assert/strict';
import { umgebung, pfad, UMGEBUNGEN } from '../dev/umgebungen.js';
import { testdaten, istTest } from '../dev/testdaten.js';
const ort = u => { const x = new URL(u); return { hostname: x.hostname, pathname: x.pathname }; };

test('Die Adresse bestimmt die Umgebung', () => {
  for (const u of ['https://mexer91.github.io/SGSO/', 'https://mexer91.github.io/SGSO/index.html']) assert.equal(umgebung(ort(u)).id, 'qa');
  for (const u of ['https://mexer91.github.io/SGSO/dev/', 'https://mexer91.github.io/SGSO/dev/index.html', 'https://mexer91.github.io/SGSO/dev', 'http://localhost:8080/', 'http://127.0.0.1/']) assert.equal(umgebung(ort(u)).id, 'dev', u);
  assert.equal(UMGEBUNGEN.prod, null);
});
test('DEV schreibt nie in die QA-Sammlungen', () => {
  assert.deepEqual(pfad(UMGEBUNGEN.dev, 'events', 'x'), ['umgebungen', 'dev', 'events', 'x']);
  assert.deepEqual(pfad(UMGEBUNGEN.qa, 'events', 'x'), ['events', 'x']);
});
test('Testdaten sind vollständig gekennzeichnet und passen zum Jahrgang', () => {
  const d = testdaten({ a: { name: 'A-Jugend', u: 19 }, herren: { name: 'Männer', ab: 18 } }, '2026-12-23');
  assert.ok(d.every(([, id]) => istTest(id))); assert.equal(new Set(d.map(x => x[0] + x[1])).size, d.length);
  const a = d.filter(([c, id, p]) => c === 'players' && p.teams[0] === 'a' && p.rolle !== 'Trainer');
  assert.equal(a.length, 11); assert.ok(a.every(([, , p]) => ['2008', '2009'].includes(p.geb.slice(0, 4))));
  assert.ok(d.filter(x => x[0] === 'events').every(([, , e]) => e.datum > '2026-12-23'));
});
