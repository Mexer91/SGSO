// Erfundene Testdaten für DEV. Alle Kennungen beginnen mit „test-“, damit sie sich gezielt löschen lassen.
const VN = ['Anton', 'Ben', 'Carl', 'David', 'Emil', 'Finn', 'Georg', 'Hannes', 'Ivo', 'Jonas', 'Karl', 'Leo'];
const pad = n => String(n).padStart(2, '0');
const plus = (ds, n) => { const d = new Date(ds + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const istTest = id => id.startsWith('test-');

/** teams = {id: {name, u, ab}}, heute = "YYYY-MM-DD". Ergebnis: Liste [Sammlung, Kennung, Daten]. */
export function testdaten(teams, heute) {
  const out = [], [jahr, monat] = heute.split('-').map(Number), saison = monat >= 7 ? jahr : jahr - 1;
  Object.entries(teams).forEach(([tid, t], ti) => {
    const kader = VN.map((vorname, i) => {
      const trainer = i === 0, y = trainer ? 1985 : t.u ? saison - (t.u - 1) + (i % 2) : saison - (t.ab || 18) - 2 - i;
      const id = `test-${tid}-${i + 1}`;
      out.push(['players', id, { vorname, name: `Test-${t.kurz || t.name}`, geb: `${y}-${pad(i + 1)}-${pad(10 + i)}`, teams: [tid], rolle: trainer ? 'Trainer' : i === 1 ? 'Torwart' : i === 2 ? 'Kapitän' : 'Spieler', nummer: trainer ? '' : String(i), status: 'aktiv', notiz: 'Testdaten' }]);
      return id;
    });
    const termin = (nr, e) => {
      const id = `test-${tid}-t${nr}`;
      out.push(['events', id, { teams: [tid], status: 'geplant', quelle: 'manuell', treff: '', ende: '', ergebnis: '', notiz: 'Testdaten', dienste: [], ...e }]);
      const a = {}; kader.forEach((pid, i) => { const s = ['y', 'y', 'n', 'm', ''][(i + nr + ti) % 5]; if (s) a[pid] = { s, r: s === 'n' ? 'Testgrund' : '', at: 0 }; });
      out.push(['att', id, { a, datum: e.datum, teams: [tid] }]);
    };
    for (let w = 0; w < 4; w++) termin(w + 1, { typ: 'training', titel: 'Training', datum: plus(heute, 1 + (ti % 5) + w * 7), zeit: '18:00', ende: '19:30', ort: 'Sportplatz Oberwiera' });
    termin(5, { typ: 'spiel', heim: true, gegner: 'FC Teststadt', wettbewerb: 'Testspiel', datum: plus(heute, 10 + ti), zeit: '15:00', treff: '14:00', ort: 'Sportplatz Schönberg', titel: '' });
    termin(6, { typ: 'spiel', heim: false, gegner: 'SV Musterdorf', wettbewerb: 'Testspiel', datum: plus(heute, 17 + ti), zeit: '14:00', treff: '12:30', ort: '', titel: '' });
  });
  return out;
}
