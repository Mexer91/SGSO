import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../dev/finanz-logik.js';

test('Beträge', () => {
  for(const [a, b] of [['1.234,56',123456],['1234.56',123456],['-12,5',-1250],['500',50000],['1.000',100000],['12.345.678,90',1234567890],['3,00 €',300],['abc',null],['',null],['1,234',null],['−7,10',-710]]) assert.equal(L.parseCent(a), b, a);
  assert.equal(L.euro(-123456789), '−1.234.567,89 €');
  assert.equal(L.parseDatum('31.02.2026'), ''); assert.equal(L.parseDatum('5.1.26'), '2026-01-05'); assert.equal(L.parseDatum('14. September 2026'), '2026-09-14');
});
test('Rechnung lesen', () => {
  const t = `Muster-Verband e.V., Postfach 1, 04351 Leipzig\nDatum: 14. September 2026\nR E C H N U N G\nNr. 755/2026\nMENGE BEZEICHNUNG GESAMTPREIS\n1 Lehrgangsgebühr 467,29 €\n+ 7% MwSt. 32,71 €\nGesamtbetrag: 500,00 €\nDer Rechnungsbetrag ist bis spätestens 05.10.2026 auf untenstehendes Konto zu überweisen.\nIBAN: DE89 3704 0044 0532 0130 00`;
  assert.deepEqual(L.leseRechnung(t), {cent:50000, redatum:'2026-09-14', faellig:'2026-10-05', renr:'755/2026', iban:'DE89370400440532013000', partner:'Muster-Verband e.V.'});
});
const B = (o) => ({id:Math.random()+'', verein:'fsv', jahr:2026, status:'bezahlt', datum:'2026-05-01', konto:'bank', art:'ein', cent:0, kat:'', sph:'', docs:[], ...o});
test('Freigrenze: genau 50.000 € bleibt frei, 1 Cent mehr nicht', () => {
  const a = L.auswertung([B({cent:5000000, kat:'fest', sph:'wirt'})], 2026, 'fsv'); assert.equal(a.ueber, false); assert.equal(a.kst, 0);
  const b = L.auswertung([B({cent:5000100, kat:'fest', sph:'wirt'}), B({art:'aus', cent:3000100, kat:'ware', sph:'wirt'})], 2026, 'fsv');
  assert.equal(b.ueber, true); assert.equal(b.zvE, 1500000); assert.equal(b.kst, 225000); assert.equal(b.soli, 12375);
  assert.equal(L.auswertung([B({jahr:2025, cent:4600000, sph:'wirt', kat:'fest'})], 2025, 'fsv').ueber, true);
});
test('Vereine getrennt, Offenes und Umbuchungen zählen nicht', () => {
  const l = [B({cent:100}), B({cent:200, verein:'svs'}), B({cent:400, status:'offen'}), B({cent:800, art:'um', konto:'bank'})];
  const a = L.auswertung(l, 2026, 'fsv'); assert.equal(a.ein, 100); assert.equal(a.offen.length, 1);
  assert.deepEqual(L.bestand(l, 2026, 'fsv', {bank:1000, bar:0}), {bank:300, bar:800});
});
test('Pauschalen je Person', () => {
  const l = [B({art:'aus', kat:'ehrenamt', sph:'ideell', cent:90000, partner:'Max Muster'}), B({art:'aus', kat:'ehrenamt', sph:'ideell', cent:7000, partner:'max  muster'})];
  const p = L.auswertung(l, 2026, 'fsv').pauschalen; assert.equal(p.length, 1); assert.equal(p[0].cent, 97000); assert.equal(p[0].drueber, true);
});
test('Kontoauszug Sparkasse und Volksbank, Abgleich', () => {
  const s = `"Auftragskonto";"Buchungstag";"Valutadatum";"Buchungstext";"Verwendungszweck";"Beguenstigter/Zahlungspflichtiger";"Betrag";"Waehrung";"Info"\n"X";"02.10.26";"02.10.26";"UEBERWEISUNG";"RE 755/2026";"Muster-Verband e.V.";"-500,00";"EUR";"Umsatz gebucht"\n"X";"03.10.26";"03.10.26";"GUTSCHRIFT";"Mitgliedsbeitrag 2026";"A; B";"60,00";"EUR";"Umsatz gebucht"\n"X";"03.10.26";"03.10.26";"GUTSCHRIFT";"Mitgliedsbeitrag 2026";"A; B";"60,00";"EUR";"Umsatz gebucht"\n"X";"04.10.26";"";"";"x";"y";"1,00";"EUR";"Umsatz vorgemerkt"`;
  const z = L.parseKonto(s); assert.equal(z.length, 3); assert.notEqual(z[1].imp, z[2].imp); assert.equal(z[0].art, 'aus');
  const off = B({id:'r1', art:'aus', status:'offen', cent:50000, renr:'755/2026', partner:'Muster-Verband e.V.'});
  const a = L.abgleich(z, [off], 'fsv'); assert.equal(a[0].st, 'zahlt'); assert.equal(a[0].bid, 'r1'); assert.equal(a[1].kat, 'beitrag');
  assert.equal(L.abgleich(z, [{...off, imp:z[0].imp}], 'fsv')[0].st, 'dup');
  const fremd = L.abgleich(z, [{...off, renr:'', partner:'Ganz Anderer'}], 'fsv')[0]; assert.equal(fremd.st, 'neu');
  const v = `Bezeichnung;Buchungstag;Valutadatum;Name Zahlungsbeteiligter;Verwendungszweck;Betrag;Waehrung\nK;01.12.2026;01.12.2026;EnBW;Strom;-1.080,10;EUR`;
  assert.deepEqual(L.parseKonto(v).map(x => [x.cent, x.art, x.partner]), [[108010, 'aus', 'EnBW']]);
});
test('CSV entschärft Formeln, Zahlen bleiben Zahlen', () => { assert.equal(L.csv([['=1+1', '-5,00', '-x', 'a;b']]), '\uFEFF' + `'=1+1;-5,00;'-x;"a;b"`); });
