import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { demodaten } from '../demo/demo-daten.js';
const ordner = new URL('../demo/', import.meta.url);
test('Demo enthält keine Verbindung zu Firebase und keine echten Adressen', () => {
  for (const f of readdirSync(ordner).filter(f => /\.(js|html|webmanifest)$/.test(f))) assert.doesNotMatch(readFileSync(new URL(f, ordner), 'utf8'), /gstatic|googleapis|firebaseapp|sgso-teamplaner-dcf68|AIza|mexer|gmail/i, f);
});
test('Demo-Daten sind zu jedem Datum vollständig und erfunden', () => {
  for (const heute of ['2026-12-25', '2027-02-28', '2027-06-30', '2028-02-29']) {
    const db = demodaten(heute), alle = c => Object.entries(db).filter(([k]) => k.startsWith(c + '/')).map(x => x[1]);
    assert.equal(alle('teams').length, 9);
    assert.ok(alle('events').every(e => /^\d{4}-\d\d-\d\d$/.test(e.datum)));
    assert.ok(alle('events').some(e => e.typ === 'spiel' && e.datum > heute) && alle('events').some(e => e.ergebnis));
    assert.ok(alle('events').filter(e => e.ergebnis).every(e => e.datum < heute));
    assert.ok(alle('contacts').every(c => !c.tel && !c.elternTel && c.mail.endsWith('@example.org')));
    const namen = alle('players').map(p => p.vorname + ' ' + p.name); assert.equal(new Set(namen).size, namen.length, 'doppelte Namen');
  }
});
