// Vereinskalender: Rechenlogik ohne Oberfläche (App und Tests).
// Bereiche ohne Mannschaft stehen wie Mannschaften in events.teams. So sind keine neuen Firestore-Regeln nötig:
// anlegen darf sie nur ein Admin, lesen dürfen sie alle Mitglieder.

export const CLUB_GROUPS = {
  verein: { name: 'Veranstaltungen', kurz: 'Verein', farbe: '#b0217a', order: 90 },
  rahmen: { name: 'Rahmentermine', kurz: 'Rahmen', farbe: '#64748b', order: 91 },
};
export const isClubEvent = e => Array.isArray(e.teams) && e.teams.length > 0 && e.teams.every(t => CLUB_GROUPS[t]);

const pad = n => String(n).padStart(2, '0');
const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '');
const iso = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const season = ds => { const [y, m] = ds.split('-').map(Number); return m >= 7 ? y : y - 1; };

/** Wochen eines Monats ("YYYY-MM"), Montag zuerst, als Liste von Datumswerten. */
export function monthGrid(ym) {
  const [y, m] = ym.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)), offset = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate(), cells = Math.ceil((offset + days) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => iso(new Date(Date.UTC(y, m - 1, 1 - offset + i))));
}
export function addMonths(ym, n) { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; }
export const lastDay = e => (e.bis && e.bis > e.datum ? e.bis : e.datum);
export const onDay = (e, ds) => e.datum <= ds && lastDay(e) >= ds;
export const inMonth = (e, ym) => e.datum <= ym + '-31' && lastDay(e) >= ym + '-01';

/** CSV mit Komma, Semikolon oder Tab, Anführungszeichen erlaubt. */
export function parseCSV(txt) {
  txt = String(txt || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const head = txt.split('\n')[0] || '';
  const sep = ['\t', ';', ','].map(c => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"' && f === '') q = true;
    else if (c === sep) { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.map(r => r.map(x => x.trim())).filter(r => r.some(Boolean));
}
function parseDate(s, fallbackYear) {
  let m = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})/);
  let y, mo, d;
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else {
    m = String(s || '').match(/(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})?/); if (!m) return '';
    d = +m[1]; mo = +m[2]; y = m[3] ? +m[3] : fallbackYear; if (!y) return ''; if (y < 100) y += 2000;
  }
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? iso(t) : '';
}

/** Liest die Tabelle „Vereinskalender“ (Spalten Datum, Uhrzeit, Termin, Gruppe, Ort, Status, Zuständig, Hinweis). */
export function parseVereinskalender(txt, ownKeys) {
  const rows = parseCSV(txt); if (!rows.length) return [];
  const head = rows[0].map(norm), col = (...n) => head.findIndex(h => n.includes(h));
  const c = { datum: col('datum'), bis: col('bis'), zeit: col('uhrzeit', 'beginn', 'zeit'), titel: col('termin', 'titel', 'veranstaltung'), gruppe: col('gruppe', 'gruppierung', 'mannschaft'), ort: col('ort'), status: col('status'), zust: col('zustaendig', 'verantwortlich'), hinweis: col('hinweis', 'info') };
  if (c.datum < 0 || c.titel < 0 || c.gruppe < 0) return null;
  const own = n => ownKeys.some(k => k && n.toLowerCase().includes(k));
  return rows.slice(1).map(r => {
    const g = k => (c[k] >= 0 ? r[c[k]] || '' : '');
    const datum = parseDate(g('datum')); let titel = g('titel'), bis = parseDate(g('bis'));
    const bm = titel.match(/\s*\(bis\s+([\d.]+)\)\s*$/i);
    if (bm && datum) { bis = parseDate(bm[1], +datum.slice(0, 4)); if (bis && bis < datum) bis = ''; titel = titel.slice(0, bm.index); }
    const tm = g('zeit').match(/^(\d{1,2}):(\d{2})/);
    const ort = /^ausw(ä|ae)rts$/i.test(g('ort')) ? '' : g('ort');
    const o = { datum, bis: bis > datum ? bis : '', zeit: tm ? pad(tm[1]) + ':' + tm[2] : '', titel, gruppe: g('gruppe'), ort, status: g('status'), zustaendig: g('zust'), hinweis: g('hinweis'), typ: 'event' };
    const sp = titel.split(/\s+[–—]\s+/);
    if (sp.length === 2 && own(sp[0]) !== own(sp[1]) && !groupKey(o.gruppe).startsWith('club:')) { o.typ = 'spiel'; o.heim = own(sp[0]); o.gegner = o.heim ? sp[1] : sp[0]; }
    return o;
  }).filter(o => o.titel);
}

/** Gruppenname → 'club:verein', 'u:19', 'maenner', 'ah' oder '' */
export function groupKey(name) {
  const n = norm(name);
  if (/^(verein|veranstaltung)/.test(n)) return 'club:verein';
  if (/^rahmen/.test(n)) return 'club:rahmen';
  if (/^(altehe|ah$)/.test(n)) return 'ah';
  if (/^(maenner|herren)/.test(n)) return 'maenner';
  if (/^(bambini|gjug|gjun|minis)/.test(n)) return 'u:7';
  const m = n.match(/^([a-f])(jug|jgd|jun)/); if (m) return 'u:' + (19 - 2 * (m[1].charCodeAt(0) - 97));
  const u = n.match(/^u(\d+)$/); return u ? 'u:' + u[1] : '';
}
/** Sucht die Mannschaft oder den Vereinsbereich zu einem Gruppennamen; teams = {id: {name, kurz, u, ab}}. */
export function findGroup(name, teams) {
  const k = groupKey(name); if (k.startsWith('club:')) return k.slice(5);
  const list = Object.entries(teams), exact = list.find(([, t]) => norm(t.name) === norm(name) || norm(t.kurz) === norm(name));
  if (exact) return exact[0];
  const hit = list.find(([, t]) => k && (k.startsWith('u:') ? String(t.u) === k.slice(2) : groupKey(t.name) === k));
  return hit ? hit[0] : null;
}
/** Dasselbe Spiel, egal ob von fussball.de oder aus dem Vereinskalender (Hin- und Rückspiel unterscheidet Heim/Auswärts). */
export function sameGame(e, teamId, heim, gegner, datum) {
  return e.typ === 'spiel' && (e.teams || []).includes(teamId) && !!e.heim === !!heim && !!e.datum && season(e.datum) === season(datum) && norm(e.gegner) === norm(gegner);
}

const istVorschlag = r => /^vorschlag$/i.test(r.status);
/** Vergleicht die Tabelle mit dem Bestand. state: neu | geändert | vorhanden | ohne Datum | Gruppe unbekannt */
export function classifyKalender(rows, events, teams, defaults) {
  const seen = {}, used = new Set(), list = Object.entries(events);
  return rows.map(r => {
    let team = findGroup(r.gruppe, teams), neuesTeam = false;
    if (!team) { const d = findGroup(r.gruppe, defaults); if (d && !teams[d]) { team = d; neuesTeam = true; } }
    const o = { ...r, team, neuesTeam, exId: null, extId: '' };
    if (!team) return { ...o, state: 'Gruppe unbekannt', on: false };
    if (!r.datum) return { ...o, state: 'ohne Datum', on: false };
    const free = ([id]) => !used.has(id);
    let ex;
    if (r.typ === 'spiel') {
      const c = list.filter(x => free(x) && sameGame(x[1], team, r.heim, r.gegner, r.datum));
      ex = c.find(([, e]) => e.datum === r.datum) || c[0];
    } else {
      const base = ['vk', r.datum.slice(0, 4), team, norm(r.titel), norm(r.ort)].join(':'), n = seen[base] = (seen[base] || 0) + 1;
      o.extId = base + ':' + n;
      ex = list.find(x => free(x) && x[1].extId === o.extId)
        || list.find(x => free(x) && !x[1].extId && x[1].datum === r.datum && (x[1].teams || []).includes(team) && norm(x[1].titel) === norm(r.titel));
    }
    if (!ex) return { ...o, state: 'neu', on: true };
    used.add(ex[0]); o.exId = ex[0]; const e = ex[1];
    const gleich = (r.typ === 'spiel' ? ['datum', 'zeit'] : ['datum', 'bis', 'zeit', 'ort']).every(k => (e[k] || '') === (r[k] || '')) && (r.typ === 'spiel' || !(e.vorschlag && !istVorschlag(r)));   // in der App bestätigt bleibt bestätigt
    // Nur selbst übernommene Termine ändern. Von Hand oder über fussball.de angelegte bleiben unberührt.
    const eigen = e.quelle === 'vereinskalender';
    return { ...o, state: eigen && !gleich ? 'geändert' : 'vorhanden', on: eigen && !gleich };
  });
}

/** Macht aus einer Zeile einen Termin; base = bestehender Termin bei Änderungen. */
export function kalenderEvent(r, base, treff) {
  const abgesetzt = /^abge(setzt|sagt)$/i.test(r.status);
  const b = base || { typ: r.typ, teams: [r.team], quelle: 'vereinskalender', status: abgesetzt ? 'abgesagt' : 'geplant', dienste: [], ergebnis: '', notiz: r.hinweis || '', zustaendig: r.zustaendig || '' };
  const e = { ...b, datum: r.datum, bis: r.bis || '', zeit: r.zeit || '', ort: r.ort || '' };
  if (r.typ === 'spiel') {
    Object.assign(e, { ort: r.ort || b.ort || '', heim: r.heim, gegner: r.gegner, titel: '', treff });
    if (!base) { e.wettbewerb = /freundschaft|testspiel/i.test(r.hinweis) ? r.hinweis : 'Meisterschaft'; if (e.notiz === e.wettbewerb) e.notiz = ''; }
  } else Object.assign(e, { titel: r.titel, extId: r.extId, treff: b.treff || '', vorschlag: istVorschlag(r) && (!base || !!base.vorschlag) });
  return e;
}
