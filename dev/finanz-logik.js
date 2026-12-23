/* SGSO Teamplaner – Finanzlogik ohne Oberfläche und ohne Firebase (dadurch testbar: npm test).
   Beträge immer als ganze Cent, Datumswerte als JJJJ-MM-TT. */

export const SPHAEREN = [
  ['ideell', 'Ideeller Bereich', 'Beiträge, Spenden, Zuschüsse – steuerfrei'],
  ['verm', 'Vermögensverwaltung', 'Zinsen, langfristige Verpachtung – steuerfrei'],
  ['zweck', 'Zweckbetrieb', 'Sportbetrieb, Eintritt, Startgelder – steuerfrei'],
  ['wirt', 'Wirtschaftlicher Geschäftsbetrieb', 'Ausschank, Feste, Werbung – steuerpflichtig über der Freigrenze'],
];
export const sphName = s => (SPHAEREN.find(x => x[0] === s) || ['', 'Nicht zugeordnet'])[1];

/* id, Art, Bereich, Name, Zusatz: tipp = Hinweis im Formular, grenze = Pauschale je Person, sport = sportliche Veranstaltung (§ 67a AO) */
const K = (id, art, sph, name, o) => ({id, art, sph, name, ...o});
export const KATEGORIEN = [
  K('beitrag', 'ein', 'ideell', 'Mitgliedsbeiträge'),
  K('spende', 'ein', 'ideell', 'Spenden', {tipp:'Nur ohne Gegenleistung. Wird dafür geworben (Bande, Trikot, Logo), ist es Sponsoring.'}),
  K('zuschuss', 'ein', 'ideell', 'Zuschüsse und Fördermittel', {tipp:'Gemeinde, Landessportbund, LEADER. Den Bescheid als Dokument ablegen.'}),
  K('zinsen', 'ein', 'verm', 'Zinsen'),
  K('pachtein', 'ein', 'verm', 'Langfristige Vermietung und Verpachtung'),
  K('eintritt', 'ein', 'zweck', 'Eintrittsgelder Spiele', {sport:true}),
  K('startein', 'ein', 'zweck', 'Startgelder und Turniergebühren', {sport:true}),
  K('lagerein', 'ein', 'zweck', 'Teilnehmerbeiträge Trainingslager', {sport:true}),
  K('gta', 'ein', 'zweck', 'Schulkooperation (GTA)', {tipp:'Übliche Einordnung bei Sportangeboten. Bitte einmal mit dem Finanzamt abstimmen.'}),
  K('ausschank', 'ein', 'wirt', 'Ausschank: Speisen und Getränke', {tipp:'Auch der Verkauf am Spieltag zählt hierher, nicht zum Sportbetrieb.'}),
  K('fest', 'ein', 'wirt', 'Vereinsfeste (Knutfest, Hexenfeuer, Oktoberfest)'),
  K('sponsor', 'ein', 'wirt', 'Sponsoring und Werbung'),
  K('shopein', 'ein', 'wirt', 'Vereinskollektion Verkauf'),
  K('miete', 'ein', 'wirt', 'Kurzfristige Vermietung Sportlerheim'),
  K('sonstein', 'ein', '', 'Sonstige Einnahme', {tipp:'Bitte den Bereich selbst wählen.'}),
  K('verband', 'aus', 'ideell', 'Verbandsabgaben und Versicherungen'),
  K('verwalt', 'aus', 'ideell', 'Verwaltung, Bank, Porto, Software'),
  K('bildung', 'aus', 'ideell', 'Aus- und Weiterbildung'),
  K('ehrung', 'aus', 'ideell', 'Ehrungen und Geschenke', {tipp:'Zuwendungen an Mitglieder nur als übliche Annehmlichkeit.'}),
  K('ehrenamt', 'aus', 'ideell', 'Ehrenamtspauschale', {grenze:'ehrenamt', tipp:'Als Empfänger immer die Person eintragen. Die App prüft die Jahresgrenze.'}),
  K('uebung', 'aus', 'ideell', 'Übungsleiterpauschale', {grenze:'uebung', tipp:'Als Empfänger immer die Person eintragen. Die App prüft die Jahresgrenze.'}),
  K('vermaus', 'aus', 'verm', 'Kosten der Vermögensverwaltung'),
  K('schiri', 'aus', 'zweck', 'Schiedsrichter'),
  K('startaus', 'aus', 'zweck', 'Startgelder und Spielbetrieb', {tipp:'Auch Verbandsstrafen und Passgebühren.'}),
  K('material', 'aus', 'zweck', 'Sportgeräte, Bälle, Trikots'),
  K('platz', 'aus', 'zweck', 'Platzpflege und Reparaturen'),
  K('energie', 'aus', 'zweck', 'Pacht, Strom, Wasser, Heizung', {tipp:'Anteil für den Ausschank gehört in den wirtschaftlichen Bereich. Dafür zwei Buchungen anlegen.'}),
  K('fahrt', 'aus', 'zweck', 'Fahrtkosten'),
  K('lageraus', 'aus', 'zweck', 'Trainingslager'),
  K('ware', 'aus', 'wirt', 'Wareneinkauf Ausschank'),
  K('festaus', 'aus', 'wirt', 'Kosten Vereinsfeste (GEMA, Musik, Technik)'),
  K('werbeaus', 'aus', 'wirt', 'Kosten Werbung und Sponsoring'),
  K('shopaus', 'aus', 'wirt', 'Vereinskollektion Einkauf'),
  K('sonstaus', 'aus', '', 'Sonstige Ausgabe', {tipp:'Bitte den Bereich selbst wählen.'}),
];
export const kat = id => KATEGORIEN.find(k => k.id === id) || null;

/* Grenzwerte je Jahr. 2026: Steueränderungsgesetz 2025. Werte vor Gebrauch in einem neuen Jahr prüfen. */
export function grenzen(jahr){
  const neu = jahr >= 2026;
  return {
    wirt: neu ? 5000000 : 4500000,        // § 64 Abs. 3 AO, brutto
    sport: neu ? 5000000 : 4500000,       // § 67a Abs. 1 AO
    mittel: neu ? 10000000 : 4500000,     // § 55 Abs. 1 Nr. 5 AO
    freibetrag: 500000,                   // § 24 KStG
    uebung: neu ? 330000 : 300000,        // § 3 Nr. 26 EStG
    ehrenamt: neu ? 96000 : 84000,        // § 3 Nr. 26a EStG
    kst: jahr <= 2027 ? 15 : Math.max(10, 15 - (jahr - 2027)),   // § 23 KStG
    geprueft: jahr <= 2026,
  };
}

/* ---------- Zahlen und Text ---------- */
export function parseCent(v){
  let s = String(v ?? '').replace(/[€\s\u00a0']|EUR/gi, '').replace(/[−–]/g, '-');
  let neg = /^-|-$/.test(s); s = s.replace(/^[+-]|[+-]$/g, '');
  if(!/^\d[\d.,]*$/.test(s)) return null;
  const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
  let dez = Math.max(c, p);
  if(dez >= 0 && (c < 0 || p < 0)){
    const nach = s.length - dez - 1, mehrfach = s.split(s[dez]).length > 2;
    if(mehrfach || (nach === 3 && s[dez] === '.')) dez = -1;    // nur Tausenderpunkte
  }
  const ganz = (dez >= 0 ? s.slice(0, dez) : s).replace(/[.,]/g, ''), bruch = dez >= 0 ? s.slice(dez + 1) : '';
  if(bruch.length > 2) return null;
  const n = +ganz * 100 + +(bruch + '00').slice(0, 2);
  return neg ? -n : n;
}
export function euro(c){
  c = Math.round(c || 0); const a = Math.abs(c);
  return (c < 0 ? '−' : '') + String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+$)/g, '.') + ',' + String(a % 100).padStart(2, '0') + ' €';
}
export const centInput = c => c == null || c === '' ? '' : (c < 0 ? '-' : '') + Math.floor(Math.abs(c) / 100) + ',' + String(Math.abs(c) % 100).padStart(2, '0');
export const dDe = s => s ? String(s).split('-').reverse().join('.') : '';
const MONATE = ['januar','februar','märz','april','mai','juni','juli','august','september','oktober','november','dezember'];
export function parseDatum(v){
  const s = String(v || '').trim(); let m, y, mo, d;
  if((m = s.match(/^(\d{4})-?(\d{2})-?(\d{2})/))) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if((m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})/))) [d, mo, y] = [+m[1], +m[2], +m[3]];
  else if((m = s.match(/^(\d{1,2})\.\s*([A-Za-zä]+)\s+(\d{4})/)) && MONATE.includes(m[2].toLowerCase())) [d, mo, y] = [+m[1], MONATE.indexOf(m[2].toLowerCase()) + 1, +m[3]];
  else return '';
  if(y < 100) y += 2000;
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : '';
}
const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '');
const tage = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;

/* ---------- Buchungen ---------- */
/* Zufluss-Abfluss-Prinzip: Bezahltes zählt im Jahr der Zahlung, Offenes steht im Jahr der Rechnung und zählt noch nicht. */
export function buchungsjahr(b, heute){ return +String((b.status === 'bezahlt' ? b.datum : b.redatum || b.faellig) || heute).slice(0, 4); }

export function auswertung(buchungen, jahr, verein){
  const g = grenzen(jahr), alle = buchungen.filter(b => b.verein === verein && b.jahr === jahr && b.art !== 'um');
  const bez = alle.filter(b => b.status === 'bezahlt');
  const sph = {}; [...SPHAEREN.map(x => x[0]), ''].forEach(s => sph[s] = {ein:0, aus:0, kat:{}});
  const personen = {uebung:{}, ehrenamt:{}}; let sport = 0;
  bez.forEach(b => {
    const s = sph[b.sph] || sph['']; s[b.art] += b.cent;
    const kk = b.art + ':' + (b.kat || ''); s.kat[kk] = (s.kat[kk] || 0) + b.cent;
    const k = kat(b.kat);
    if(k && k.sport && b.sph === 'zweck') sport += b.cent;
    if(k && k.grenze){ const p = norm(b.partner) || '?'; const e = personen[k.grenze][p] = personen[k.grenze][p] || {name:b.partner || 'Ohne Namen', cent:0}; e.cent += b.cent; }
  });
  const ein = bez.filter(b => b.art === 'ein').reduce((a, b) => a + b.cent, 0), aus = bez.filter(b => b.art === 'aus').reduce((a, b) => a + b.cent, 0);
  const w = sph.wirt, gewinn = w.ein - w.aus, ueber = w.ein > g.wirt;
  const zvE = ueber ? Math.max(0, Math.floor((gewinn - g.freibetrag) / 100) * 100) : 0;
  const kst = Math.floor(zvE * g.kst / 10000) * 100, soli = Math.floor(kst * 5.5 / 100);
  return {jahr, g, sph, ein, aus, sport, gewinn, ueber, zvE, kst, soli, bez,
    offen: alle.filter(b => b.status !== 'bezahlt'),
    ohneBereich: bez.filter(b => !b.sph || !b.kat), ohneBeleg: bez.filter(b => !(b.docs || []).length),
    pauschalen: ['uebung', 'ehrenamt'].flatMap(t => Object.values(personen[t]).map(p => ({...p, typ:t, grenze:g[t], drueber:p.cent > g[t]}))).sort((a, b) => b.cent / b.grenze - a.cent / a.grenze)};
}
/* Bestände zum Jahresende: Anfangsbestand + Bewegungen je Konto */
export function bestand(buchungen, jahr, verein, anfang){
  const r = {bank:(anfang && anfang.bank) || 0, bar:(anfang && anfang.bar) || 0};
  buchungen.filter(b => b.verein === verein && b.jahr === jahr && b.status === 'bezahlt').forEach(b => {
    const k = b.konto === 'bar' ? 'bar' : 'bank';
    if(b.art === 'um'){ r[k] -= b.cent; r[k === 'bar' ? 'bank' : 'bar'] += b.cent; }
    else r[k] += b.art === 'ein' ? b.cent : -b.cent;
  });
  return r;
}

/* ---------- Vorschläge ---------- */
const STICHWORTE = [
  [/schiedsrichter|schiri|spielleitung/i, 'aus', 'schiri'], [/lehrgang|fortbildung|ausbildung|seminar|lizenz/i, 'aus', 'bildung'],
  [/übungsleiter|uebungsleiter/i, 'aus', 'uebung'], [/ehrenamtspauschale/i, 'aus', 'ehrenamt'],
  [/getränke|getraenke|brauerei|fleischerei|metzgerei|bäckerei|metro|bratwurst/i, 'aus', 'ware'], [/gema\b|festzelt|musikanlage/i, 'aus', 'festaus'],
  [/versicherung|landessportbund|kreissportbund|verbandsbeitrag|berufsgenossenschaft/i, 'aus', 'verband'], [/strom|wasser|gasabschlag|heizöl|stadtwerke|envia|pacht/i, 'aus', 'energie'],
  [/trikot|bälle|sportartikel|11teamsports|teamsport/i, 'aus', 'material'], [/rasen|dünger|mäher|platzpflege|baumarkt/i, 'aus', 'platz'],
  [/kontoführung|entgeltabschluss|porto|hosting|domain|notar/i, 'aus', 'verwalt'], [/startgeld|spielbetrieb|strafe|sportgericht|spielerpass/i, 'aus', 'startaus'],
  [/mitgliedsbeitrag|jahresbeitrag|beitrag 20/i, 'ein', 'beitrag'], [/spende/i, 'ein', 'spende'], [/zuschuss|zuwendung|förder|foerder/i, 'ein', 'zuschuss'],
  [/sponsor|bandenwerbung|trikotwerbung|werbung/i, 'ein', 'sponsor'], [/startgeld|turnier/i, 'ein', 'startein'], [/zinsen/i, 'ein', 'zinsen'],
  [/ausschank|kiosk|theke/i, 'ein', 'ausschank'], [/\bgta\b|gymnasium|schule/i, 'ein', 'gta'], [/knutfest|oktoberfest|hexen/i, 'ein', 'fest'],
];
/* Erst: wie wurde dieser Partner zuletzt gebucht? Dann Stichworte. */
export function vorschlag(art, partner, text, buchungen){
  const p = norm(partner);
  if(p){ const alt = (buchungen || []).filter(b => b.art === art && b.kat && norm(b.partner) === p).sort((a, b) => (b.at || 0) - (a.at || 0))[0]; if(alt) return {kat:alt.kat, sph:alt.sph}; }
  const t = (partner || '') + ' ' + (text || ''), hit = STICHWORTE.find(([re, a]) => a === art && re.test(t));
  return hit ? {kat:hit[2], sph:kat(hit[2]).sph} : {kat:'', sph:''};
}

/* ---------- Rechnung auslesen (Text aus PDF) ---------- */
const BETRAG = /(?:^|[^\d.,])(\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2}|\d+\.\d{2})(?![\d.]|,\d)/g;
export function leseRechnung(txt){
  const zeilen = String(txt || '').split(/\n+/).map(z => z.replace(/\s+/g, ' ').trim()).filter(Boolean), voll = zeilen.join('\n');
  const o = {};
  const suche = re => { for(let i = zeilen.length - 1; i >= 0; i--){ const m = re.exec(zeilen[i]); if(!m) continue;
    const b = [...(zeilen[i].slice(m.index) + ' ' + (/\d,\d{2}/.test(zeilen[i].slice(m.index)) ? '' : zeilen[i + 1] || '')).matchAll(BETRAG)]; if(b.length) return parseCent(b[b.length - 1][1]); } return null; };
  for(const re of [/zahlbetrag|zu zahlen|rechnungsbetrag|gesamtbetrag|endbetrag|rechnungssumme/i, /gesamtsumme|bruttobetrag|gesamt brutto|summe brutto|brutto/i, /gesamt(?!preis)|summe|total/i]){ const c = suche(re); if(c){ o.cent = c; break; } }
  const D = '(\\d{1,2}\\.\\d{1,2}\\.\\d{2,4}|\\d{1,2}\\. ?(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember) \\d{4}|\\d{4}-\\d{2}-\\d{2})';
  let m = voll.match(new RegExp('(?:Rechnungsdatum|Belegdatum|Datum)\\s*:?\\s*' + D, 'i')) || voll.match(new RegExp(D, 'i'));
  if(m) o.redatum = parseDatum(m[1]);
  m = voll.match(new RegExp('(?:fällig (?:am|bis)|zahlbar bis|bis (?:spätestens )?(?:zum )?)(?:zum |spätestens )?:?\\s*' + D, 'i')); if(m) o.faellig = parseDatum(m[1]);
  m = voll.match(/(?:Rechnungs?[- ]?(?:nummer|nr\.?)|Beleg[- ]?(?:nummer|nr\.?))\s*:?\s*([A-Z0-9][A-Z0-9/_-]*\d[A-Z0-9/_-]*)/i) || voll.match(/^Nr\.?\s*:?\s*([A-Z0-9][A-Z0-9/_-]*\d[A-Z0-9/_-]*)/im);
  if(m) o.renr = m[1];
  m = voll.match(/\bDE\d{2}(?: ?\d{4}){4} ?\d{2}\b/); if(m && ibanOk(m[0])) o.iban = m[0].replace(/ /g, '');
  m = zeilen.map(z => z.match(/^(.{2,70}?(?:e\. ?V\.|GmbH(?: & Co\. ?KG)?|\bAG\b|\bUG\b|\bKG\b|\bOHG\b|e\. ?K\.))/)).find(Boolean);
  if(m) o.partner = m[1].replace(/^Geschäftsstelle /, '').trim();
  return o;
}
export function ibanOk(v){
  const s = String(v || '').replace(/\s/g, '').toUpperCase(); if(!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  let r = 0; for(const ch of s.slice(4) + s.slice(0, 4)) for(const z of String(parseInt(ch, 36))) r = (r * 10 + +z) % 97;
  return r === 1;
}
/* E-Rechnung (XRechnung UBL/CII, auch das XML in ZUGFeRD-PDFs) */
export function leseXRechnung(xml, Parser){
  const d = new (Parser || DOMParser)().parseFromString(xml, 'text/xml');
  const f = (n, r) => { const e = (r || d).getElementsByTagNameNS('*', n)[0]; return e || null; }, t = e => e ? e.textContent.trim() : '';
  if(!f('Invoice') && !f('CrossIndustryInvoice')) return null;
  const cii = !!f('CrossIndustryInvoice'), o = {};
  if(cii){
    const kopf = f('ExchangedDocument'), v = f('SellerTradeParty');
    o.renr = t(kopf && f('ID', kopf)); o.redatum = parseDatum(t(kopf && f('DateTimeString', kopf)));
    o.partner = t(v && f('Name', v)); o.cent = parseCent(t(f('DuePayableAmount') || f('GrandTotalAmount')));
    const fa = f('DueDateDateTime'); if(fa) o.faellig = parseDatum(t(fa)); o.iban = t(f('IBANID'));
  } else {
    const kinder = [...f('Invoice').childNodes].filter(n => n.localName), k = n => t(kinder.find(x => x.localName === n)), v = f('AccountingSupplierParty');
    o.renr = k('ID'); o.redatum = parseDatum(k('IssueDate')); o.faellig = parseDatum(k('DueDate'));
    o.partner = t(v && (f('RegistrationName', v) || f('Name', v))); o.cent = parseCent(t(f('PayableAmount')));
    const pf = f('PayeeFinancialAccount'); o.iban = t(pf && f('ID', pf));
  }
  Object.keys(o).forEach(x => { if(!o[x]) delete o[x]; }); return o;
}

/* ---------- Kontoauszug (CSV) ---------- */
function csvZeilen(txt, tr){
  const out = []; let z = [], f = '', q = false;
  for(let i = 0; i < txt.length; i++){ const c = txt[i];
    if(q){ if(c === '"'){ if(txt[i + 1] === '"'){ f += '"'; i++; } else q = false; } else f += c; }
    else if(c === '"') q = true; else if(c === tr){ z.push(f); f = ''; }
    else if(c === '\n'){ z.push(f); out.push(z); z = []; f = ''; } else if(c !== '\r') f += c; }
  if(f || z.length){ z.push(f); out.push(z); }
  return out;
}
export function parseKonto(txt){
  txt = String(txt || '').replace(/^\uFEFF/, '');
  for(const tr of [';', ',', '\t']){
    const z = csvZeilen(txt, tr);
    const hi = z.findIndex(r => r.length > 2 && r.some(c => /^(betrag|umsatz)\b/i.test(c.trim())) && r.some(c => /buchung|valuta|datum|wertstellung/i.test(c)));
    if(hi < 0) continue;
    const h = z[hi].map(c => c.trim()), sp = (...res) => { for(const re of res){ const i = h.findIndex(c => re.test(c)); if(i >= 0) return i; } return -1; };
    const iD = sp(/^buchungs?(tag|datum)/i, /^buchung$/i, /datum|valuta|wertstellung/i), iB = sp(/^betrag/i, /^umsatz/i), iZ = sp(/verwendungszweck/i, /buchungstext/i),
      iN = sp(/beg(ü|ue)nstigter|zahlungsbeteiligter|zahlungsempf|empf(ä|ae)nger|auftraggeber|^name/i), iS = sp(/^soll\/?haben|^s\/h/i), iI = sp(/^info/i);
    const seen = {};
    return z.slice(hi + 1).map(r => {
      const datum = parseDatum(r[iD]); let c = parseCent(r[iB]); if(!datum || !c) return null;
      if(iI >= 0 && /vorgemerkt/i.test(r[iI] || '')) return null;
      if(iS >= 0 && /^s/i.test((r[iS] || '').trim())) c = -Math.abs(c);
      const partner = (r[iN] || '').trim(), text = (r[iZ] || '').replace(/\s+/g, ' ').trim();
      const basis = [datum, c, norm(partner).slice(0, 24), norm(text).slice(0, 60)].join('|'), n = seen[basis] = (seen[basis] || 0) + 1;
      return {datum, cent:Math.abs(c), art:c < 0 ? 'aus' : 'ein', partner, text, imp:basis + '|' + n};
    }).filter(Boolean);
  }
  return [];
}
/* Gleicht Kontozeilen mit Buchungen ab: dup = schon eingelesen, zahlt = bezahlt offene Rechnung, da = von Hand gebucht, neu */
export function abgleich(zeilen, buchungen, verein){
  const eigene = buchungen.filter(b => b.verein === verein), imp = new Set(eigene.map(b => b.imp).filter(Boolean)), benutzt = new Set();
  return zeilen.map(z => {
    if(imp.has(z.imp)) return {...z, st:'dup', on:false};
    const frei = eigene.filter(b => !benutzt.has(b.id) && !b.imp && b.art === z.art && b.cent === z.cent);
    const passt = b => (b.renr && norm(b.renr).length > 2 && norm(z.text).includes(norm(b.renr)) ? 2 : 0) + (norm(b.partner).length > 3 && norm(z.partner + z.text).includes(norm(b.partner).slice(0, 12)) ? 1 : 0);
    const off = frei.filter(b => b.status !== 'bezahlt').map(b => [passt(b), b]).filter(x => x[0]).sort((a, b) => b[0] - a[0])[0];
    if(off){ benutzt.add(off[1].id); return {...z, st:'zahlt', bid:off[1].id, on:true}; }
    const da = frei.filter(b => b.status === 'bezahlt' && b.konto !== 'bar' && tage(b.datum, z.datum) <= 5).sort((a, b) => passt(b) - passt(a))[0];
    if(da){ benutzt.add(da.id); return {...z, st:'da', bid:da.id, on:true}; }
    return {...z, st:'neu', on:true, ...vorschlag(z.art, z.partner, z.text, eigene)};
  });
}

/* ---------- Export ---------- */
export function csv(rows){
  return '\uFEFF' + rows.map(r => r.map(v => { v = String(v ?? ''); if(/^[=+@\t]|^-(?![\d,.]+$)/.test(v)) v = "'" + v; return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';')).join('\r\n');
}
let CRC = null;
function crc32(u){ if(!CRC){ CRC = new Uint32Array(256); for(let i = 0; i < 256; i++){ let c = i; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[i] = c; } }
  let c = -1; for(let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
/* ZIP ohne Kompression (Belege sind schon komprimiert). files: [{name, data:Uint8Array}] → Teile für new Blob() */
export function zip(files){
  const te = new TextEncoder(), teile = [], dir = []; let pos = 0, dl = 0;
  files.forEach(f => {
    const n = te.encode(f.name), crc = crc32(f.data), len = f.data.length;
    const kopf = v => { const b = new DataView(new ArrayBuffer(v ? 46 : 30)); let o = 0; const w2 = x => { b.setUint16(o, x, true); o += 2; }, w4 = x => { b.setUint32(o, x, true); o += 4; };
      w4(v ? 0x02014b50 : 0x04034b50); if(v) w2(20); w2(20); w2(0x0800); w2(0); w2(0); w2(0x21); w4(crc); w4(len); w4(len); w2(n.length); w2(0); if(v){ w2(0); w2(0); w2(0); w4(0); w4(pos); } return new Uint8Array(b.buffer); };
    dir.push(kopf(true), n); dl += 46 + n.length;
    teile.push(kopf(false), n, f.data); pos += 30 + n.length + len;
  });
  const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, dl, true); e.setUint32(16, pos, true);
  return [...teile, ...dir, new Uint8Array(e.buffer)];
}
