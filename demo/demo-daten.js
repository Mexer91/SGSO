// Ausschließlich erfundene Daten für den Klickdummy. Hier niemals echte Namen, Kontakte oder Gegner eintragen.
const VN = ['Anton', 'Ben', 'Carl', 'David', 'Emil', 'Finn', 'Georg', 'Hannes', 'Ivo', 'Jonas', 'Karl', 'Leo', 'Mats', 'Nils', 'Oskar', 'Piet', 'Quentin', 'Rico', 'Samuel', 'Theo', 'Udo', 'Valentin', 'Willi'];
const NN = ['Flankenberg', 'Torhausen', 'Kurzpass', 'Steilpass', 'Doppelpass', 'Querpass', 'Freistoß', 'Einwurf', 'Abstoß', 'Anpfiff', 'Volley', 'Eckfahne', 'Pfostenschuss', 'Lattentreffer', 'Hackentrick', 'Fallrückzieher', 'Nachspielzeit'];
const GEGNER = ['FC Musterstadt', 'SV Beispielhausen', 'TSV Probedorf', 'SG Testtal', 'VfB Demoheim', 'SpVgg Platzhalter'];
const GRUND = ['krank', 'Arbeit', 'Urlaub', 'Familienfeier'], GRUND_J = ['krank', 'Schule', 'Urlaub', 'Geburtstag'];
const O = 'Sportplatz Oberwiera', S = 'Sportplatz Schönberg';
const T = [   // Kennung, Name, Kurzname, Farbe, U, ab, Trainingstage, Uhrzeit, Ort, Spieltag, Anstoß
  ['herren', 'Männer', 'Männer', '#1d6a43', null, 18, [2, 4], '19:00', S, 0, '15:00'],
  ['ah', 'Alte Herren', 'AH', '#9a5b13', null, 32, [3], '19:00', O, 5, '18:30'],
  ['a', 'A-Jugend', 'A-Jgd', '#2456a6', 19, null, [1, 3], '18:30', O, 6, '15:00'],
  ['b', 'B-Jugend', 'B-Jgd', '#7a3fa0', 17, null, [2, 4], '17:30', O, 6, '13:00'],
  ['c', 'C-Jugend', 'C-Jgd', '#c2410c', 15, null, [1, 3], '17:00', S, 6, '11:00'],
  ['d', 'D-Jugend', 'D-Jgd', '#0e7490', 13, null, [2, 4], '16:30', S, 6, '10:00'],
  ['e', 'E-Jugend', 'E-Jgd', '#4d7c0f', 11, null, [3], '16:30', O, 6, '09:30'],
  ['f', 'F-Jugend', 'F-Jgd', '#a16207', 9, null, [4], '16:00', S, 6, '09:00'],
  ['bambini', 'Bambini', 'Bambini', '#be185d', 7, null, [5], '16:00', O, null, ''],
];
const pad = n => String(n).padStart(2, '0');
const tag = ds => new Date(ds + 'T12:00:00Z');
const plus = (ds, n) => { const d = tag(ds); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const uhr = (t, min) => { const [h, m] = t.split(':').map(Number), x = h * 60 + m + min; return pad(Math.floor(x / 60)) + ':' + pad(x % 60); };

export function demodaten(heute) {
  const db = {}, [jahr, monat] = heute.split('-').map(Number), saison = monat >= 7 ? jahr : jahr - 1;
  let lfd = 0;   // 23 × 17 Namen ergeben 391 verschiedene Kombinationen
  const montag = plus(heute, -((tag(heute).getUTCDay() + 6) % 7));
  const amTag = (woche, wt) => plus(montag, woche * 7 + (wt + 6) % 7);
  db['roles/demo@example.org'] = { admin: true };
  db['config/setup'] = { done: true };
  db['config/club'] = { name: 'SGSO', heimKeys: 'Oberwiera, Schönberg, SGSO', treffHeim: 60, treffAus: 90, vapidKey: '' };

  T.forEach(([tid, name, kurz, farbe, u, ab, tage, zeit, ort, spieltag, anstoss], ti) => {
    const kader = [], anzahl = tid === 'herren' ? 18 : 14;
    for (let i = 0; i < anzahl; i++) {
      const rolle = ['Trainer', 'Betreuer', 'Torwart', 'Kapitän'][i] || 'Spieler', stab = i < 2, id = `demo-${tid}-${i + 1}`;
      const k = lfd++, vorname = VN[k % VN.length], nach = NN[k % NN.length];
      const y = stab ? 1978 + (ti + i * 5) % 15 : u ? saison - (u - 1) + i % 2 : saison - ab - 3 - (i * 5) % 15;
      const [, hm, hd] = heute.split('-').map(Number), g = i === 4 ? plus(heute, 2 + ti * 4).slice(5) : `${pad((i * 5 + ti) % 12 + 1)}-${pad((i * 7 + ti) % 27 + 1)}`;
      db['players/' + id] = { vorname, name: nach, geb: `${y}-${g === `${pad(hm)}-${pad(hd)}` ? '01-15' : g}`, teams: [tid], rolle, nummer: stab ? '' : String(i === 2 ? 1 : i + 1), status: 'aktiv', notiz: '' };
      const mail = `person${ti + 1}-${i + 1}@example.org`;
      db['contacts/' + id] = { tel: '', mail, loginEmails: i % 5 === 4 ? [] : [mail], eltern: u && !stab ? 'Erfundener Elternkontakt' : '', elternTel: '', elternMail: u && !stab ? `eltern${ti + 1}-${i + 1}@example.org` : '' };
      kader.push(id);
    }
    const voll = i => { const p = db['players/' + kader[i]]; return p.vorname + ' ' + p.name; };
    db['teams/' + tid] = { name, kurz, farbe, order: ti + 1, u, ab, trainer: voll(0), fbUrl: '', training: tage.map(t => ({ tag: t, von: zeit, bis: uhr(zeit, 90), ort })) };
    if (tid === 'herren') db['teams/herren'].aemter = [
      ['Trainerteam', 'Trainer', 'Sportliche Entwicklung der Mannschaft', 'Training planen und leiten', 'Kader, Aufstellung und Taktik', 0],
      ['Mannschaftsrat', 'Kapitän', 'Stimme der Mannschaft', 'Ansprechpartner für Mannschaft und Trainer', 'Schiedsrichter begrüßen, Platzwahl', 3],
      ['Mannschaftsrat', 'Spielbetrieb', 'Jeder Spieltag ist rechtzeitig organisiert', 'Zu- und Absagen nachhalten', 'An Dienste erinnern', 5],
      ['Spieler-Amt', 'Materialwart', 'Bälle, Trikots und Kabine sind bereit', 'Bälle prüfen', 'Trikotsatz und Spielbälle bereitlegen', 6],
    ].map(([gruppe, name, ziel, woche, spieltagText, i], n) => ({ id: 'demo-amt-' + n, gruppe, name, anzahl: 1, ressort: '', verein: '', ziel, woche, spieltag: spieltagText, veranst: '', jahr: '', aufwand: '', pids: [kader[i]], vertr: '' }));
    const termin = (nr, e, dicht) => {
      const id = `demo-${tid}-${nr}`, a = {};
      db['events/' + id] = { teams: [tid], status: 'geplant', quelle: 'manuell', treff: '', ende: '', ergebnis: '', notiz: '', dienste: [], titel: '', ...e };
      kader.forEach((pid, i) => { const z = (i * 7 + nr * 3 + ti) % 10, s = z >= dicht ? '' : i < 1 || z < 6 ? 'y' : z < 8 ? 'n' : 'm'; if (s) a[pid] = { s, r: s === 'n' ? (u ? GRUND_J : GRUND)[(i + nr) % 4] : '', at: 0 }; });
      db['att/' + id] = { a, datum: e.datum, teams: [tid] };
    };
    let nr = 0;
    for (let w = -4; w <= 7; w++) {
      tage.forEach(t => { const datum = amTag(w, t); termin(++nr, { typ: 'training', titel: 'Training', datum, zeit, ende: uhr(zeit, 90), ort, quelle: 'serie', serieId: 'demo-' + tid }, w < 0 ? 10 : w < 2 ? 8 : 3); });
      if (spieltag === null || (w + ti + 20) % 2) continue;
      const datum = amTag(w, spieltag), k = Math.floor((w + 4) / 2), heim = (k + ti) % 2 === 0, vorbei = datum < heute, wo = heim ? (ti % 2 ? O : S) : '';
      termin(++nr, { typ: 'spiel', heim, gegner: GEGNER[(k + ti) % GEGNER.length], wettbewerb: k % 3 ? 'Meisterschaft (Demo)' : 'Freundschaftsspiel', datum, zeit: anstoss, treff: uhr(anstoss, heim ? -60 : -90), ort: wo,
        ergebnis: vorbei ? ['3:1', '2:2', '1:0', '4:2', '0:1'][(k + ti) % 5] : '', notiz: !vorbei && !heim ? 'Bitte in der App eintragen, wer fahren kann.' : '',
        dienste: heim ? [{ name: 'Abkreiden & Platzaufbau', pid: kader[5] }, { name: 'Schiri & Gäste', pid: kader[6] }, { name: 'Abbau & Kabine', pid: kader[7] }] : [{ name: 'Fahrdienst', pid: kader[5] }] }, vorbei ? 10 : w < 3 ? 8 : 3);
    }
  });

  // Vereinskalender: jeweils nächster Termin im Jahreslauf, Zuständige nur als Funktion
  const naechster = md => { const d = `${jahr}-${md}`; return d >= heute ? d : `${jahr + 1}-${md}`; };
  const samstag = ds => plus(ds, (6 - tag(ds).getUTCDay() + 7) % 7);
  const V = 'Veranstaltungsteam', P = 'Platzwart';
  [['verein', 'Hallenturnier der Jugend', plus(montag, 19), '10:00', 'Sporthalle (Demo)', 'Jugendleitung', 0],
   ['verein', 'Arbeitseinsatz am Sportplatz', plus(montag, 33), '09:00', O, P, 1],
   ['verein', 'Hexenbrennen Oberwiera', naechster('04-30'), '18:00', 'Oberwiera', V, 0],
   ['verein', 'Hexenbrennen Schönberg', naechster('04-30'), '18:00', 'Schönberg', V, 1],
   ['verein', 'Jugendsporttag', samstag(naechster('06-15')), '10:00', S, 'Jugendleitung', 1],
   ['verein', 'Saisonauftakt', samstag(naechster('08-15')), '14:00', S, 'Vorstand', 1],
   ['verein', 'Oktoberfest', samstag(naechster('10-01')), '18:00', O, V, 1],
   ['verein', 'Weihnachtsfeier', samstag(naechster('12-08')), '18:00', S, V, 1],
   ['rahmen', 'Vorstandssitzung', plus(montag, 10), '19:00', 'Vereinsheim', 'Vorstand', 0],
   ['rahmen', 'Zählerstände Strom und Wasser ablesen', naechster('06-30'), '', O, P, 0],
   ['rahmen', 'Zählerstände Strom und Wasser ablesen', naechster('12-31'), '', O, P, 0],
   ['rahmen', 'Zählerstände Strom und Wasser ablesen', naechster('12-31'), '', S, P, 0],
   ['rahmen', 'Meldeschluss Mannschaften', naechster('06-10'), '', '', 'Sportwart', 0],
  ].forEach(([g, titel, datum, zeit, ort, zustaendig, vorschlag], i) => { db['events/demo-verein-' + (i + 1)] = { typ: 'event', teams: [g], titel, datum, bis: '', zeit, ende: '', treff: '', ort, zustaendig, vorschlag: !!vorschlag, status: 'geplant', quelle: 'manuell', ergebnis: '', notiz: '', dienste: [] }; });

  const jetzt = tag(heute).getTime();
  db['posts/demo-1'] = { text: 'Willkommen in der Demo! Alle Namen, Gegner und Termine sind erfunden. Probiere einfach aus: zusagen, absagen, Termine anlegen.', autor: 'Demo-Team', teams: [], at: jetzt - 36e5 };
  db['posts/demo-2'] = { text: 'Am Wochenende bitte 15 Minuten früher am Treffpunkt sein. Trikots sind gewaschen und liegen in der Kabine.', autor: db['teams/herren'].trainer, teams: ['herren'], at: jetzt - 2 * 864e5 };
  return db;
}
