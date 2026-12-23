import test from 'node:test';
import assert from 'node:assert/strict';
import { monthGrid, addMonths, onDay, inMonth, isClubEvent, parseCSV, parseVereinskalender, findGroup, sameGame, classifyKalender, kalenderEvent } from '../dev/kalender-logik.js';

const KEYS = ['oberwiera', 'schönberg', 'sgso'];
const TEAMS = { herren: { name: 'Männer', ab: 18 }, ah: { name: 'Alte Herren', ab: 32 }, a: { name: 'A-Jugend', u: 19 } };
const DEF = { ...TEAMS, d: { name: 'D-Jugend', u: 13 }, bambini: { name: 'Bambini', u: 7 } };
const HEAD = 'Datum;Uhrzeit;Termin;Gruppe;Ort;Status;Zuständig;Hinweis\n';
const lies = z => parseVereinskalender(HEAD + z, KEYS);
const speichern = (rows, ev = {}, teams = TEAMS) => { const o = { ...ev }; classifyKalender(rows, ev, teams, DEF).filter(r => r.on).forEach((r, i) => { o[r.exId || 'n' + i + Object.keys(ev).length] = kalenderEvent(r, r.exId ? o[r.exId] : null, ''); }); return o; };

test('Monatsraster beginnt am Montag und enthält jeden Tag', () => {
  const g = monthGrid('2027-02'); assert.equal(g[0], '2027-02-01'); assert.equal(g.length, 28);
  assert.equal(monthGrid('2027-08').length, 42); assert.equal(monthGrid('2026-12')[0], '2026-11-30');
  assert.equal(addMonths('2026-12', 1), '2027-01'); assert.equal(addMonths('2027-01', -1), '2026-12');
});
test('Mehrtägige Termine erscheinen an jedem Tag und in jedem Monat', () => {
  const e = { datum: '2026-12-23', bis: '2027-01-02' };
  assert.ok(onDay(e, '2027-01-02')); assert.ok(!onDay(e, '2027-01-03')); assert.ok(inMonth(e, '2027-01')); assert.ok(!inMonth(e, '2027-02'));
});
test('CSV mit Komma, Anführungszeichen und Zeilenumbruch', () => {
  assert.deepEqual(parseCSV('\uFEFFa,b\r\n"x, ""y""","1\n2"'), [['a', 'b'], ['x, "y"', '1\n2']]);
});
test('Datum mit Wochentag, Zeitraum im Titel und ungültiges Datum', () => {
  const r = lies('Sa 16.01.2027;17:00;Knutfest;Veranstaltungen;Oberwiera;Fest;;\n08.02.2027;;Winterferien Sachsen (bis 19.02.);Rahmentermine;;Fest;;\n31.02.2027;;Quatsch;Veranstaltungen;;;;');
  assert.equal(r[0].datum, '2027-01-16'); assert.equal(r[0].zeit, '17:00');
  assert.equal(r[1].bis, '2027-02-19'); assert.equal(r[1].titel, 'Winterferien Sachsen'); assert.equal(r[2].datum, '');
});
test('Spiele: Heim und Auswärts, Gegner mit Schrägstrich', () => {
  const [h, a] = lies('14.03.2027;15:00;SGSO – SV Mülsen St. Niclas;Männer;Sportplatz Schönberg;Vorläufig;;\n21.03.2027;12:30;SpG TuS Pleißa / FSV Limbach-O. 2 – SGSO;Männer;Auswärts;Vorläufig;;');
  assert.deepEqual([h.typ, h.heim, h.gegner], ['spiel', true, 'SV Mülsen St. Niclas']);
  assert.deepEqual([a.heim, a.gegner, a.ort], [false, 'SpG TuS Pleißa / FSV Limbach-O. 2', '']);
});
test('Gruppen werden Mannschaften und Vereinsbereichen zugeordnet', () => {
  assert.equal(findGroup('Männer', TEAMS), 'herren'); assert.equal(findGroup('Veranstaltungen', TEAMS), 'verein'); assert.equal(findGroup('Rahmentermine', TEAMS), 'rahmen');
  assert.equal(findGroup('A-Junioren', TEAMS), 'a'); assert.equal(findGroup('D-Jugend', TEAMS), null); assert.equal(findGroup('Kegeln', TEAMS), null);
  const [d, k] = classifyKalender(lies('01.05.2027;11:00;Test;D-Jugend;;;;\n01.05.2027;;Test;Kegeln;;;;'), {}, TEAMS, DEF);
  assert.ok(d.neuesTeam && d.on); assert.equal(k.state, 'Gruppe unbekannt'); assert.ok(!k.on);
});
test('Zweites Einlesen legt nichts doppelt an, Änderungen werden erkannt', () => {
  const csv = '30.04.2027;;Hexenbrennen Schönberg;Veranstaltungen;Schönberg;Vorschlag;;\n30.06.2027;;Zählerstände;Rahmentermine;Schönberg;Fest;;\n31.12.2027;;Zählerstände;Rahmentermine;Schönberg;Fest;;\n14.03.2027;15:00;SGSO – SV X;Männer;Sportplatz Schönberg;;;';
  const ev = speichern(lies(csv)); assert.equal(Object.keys(ev).length, 4);
  assert.ok(classifyKalender(lies(csv), ev, TEAMS, DEF).every(r => r.state === 'vorhanden' && !r.on));
  const neu = classifyKalender(lies(csv.replace('14.03.2027;15:00', '15.03.2027;14:00').replace(';Vorschlag;', ';Fest;')), ev, TEAMS, DEF);
  assert.deepEqual(neu.map(r => r.state), ['geändert', 'vorhanden', 'vorhanden', 'geändert']);
});
test('In der App bestätigter Vorschlag bleibt bestätigt', () => {
  const csv = '19.06.2027;;Jugendsporttag;Veranstaltungen;;Vorschlag;;', ev = speichern(lies(csv)); const id = Object.keys(ev)[0];
  ev[id].vorschlag = false; assert.equal(classifyKalender(lies(csv), ev, TEAMS, DEF)[0].state, 'vorhanden');
  assert.equal(Object.values(speichern(lies(csv.replace('19.', '20.')), ev))[0].vorschlag, false);
});
test('Von Hand oder über fussball.de angelegte Spiele bleiben unberührt', () => {
  const ev = { x: { typ: 'spiel', teams: ['herren'], heim: true, gegner: 'SV  Mülsen St.Niclas', datum: '2027-03-13', zeit: '14:00', quelle: 'fussball.de' } };
  const [r] = classifyKalender(lies('14.03.2027;15:00;SGSO – SV Mülsen St. Niclas;Männer;;;;'), ev, TEAMS, DEF);
  assert.equal(r.state, 'vorhanden'); assert.ok(!r.on);
  assert.ok(!sameGame(ev.x, 'herren', false, 'SV Mülsen St. Niclas', '2027-03-14')); assert.ok(!sameGame(ev.x, 'herren', true, 'SV Mülsen St. Niclas', '2027-09-14'));
});
test('Abgesetzt, Vorschlag und Vereinsbereich', () => {
  const [s, v] = Object.values(speichern(lies('06.03.2027;14:00;SGSO – SV Y;A-Jugend;;Abgesetzt;;\n19.06.2027;;Jugendsporttag;Veranstaltungen;;Vorschlag;Jugendleitung;')));
  assert.equal(s.status, 'abgesagt'); assert.ok(v.vorschlag && isClubEvent(v)); assert.equal(v.zustaendig, 'Jugendleitung'); assert.ok(!isClubEvent(s));
});
