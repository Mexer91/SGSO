/* SGSO Teamplaner – Finanzen (Oberfläche). Wird erst geladen, wenn jemand mit Finanzrechten den Bereich öffnet.
   store kapselt die Datenbank (siehe finStore in index.html). Eigene Attribute data-fin / data-finform, damit nichts mit der App kollidiert. */
import { SPHAEREN, sphName, KATEGORIEN, kat, grenzen, parseCent, euro, centInput, dDe, buchungsjahr, auswertung, bestand, vorschlag, leseRechnung, leseXRechnung, parseKonto, abgleich, csv, zip, ibanOk } from './finanz-logik.js';

const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/';
const MAX_MB = 8, TEIL = 900000;
const VEREINE = {fsv:'FSV Oberwiera', sgso:'SGSO'};
const SGSO_AB = 2028;   // Ab diesem Jahr bucht die SGSO als weiterführender Verein, vorher nur der FSV
const vereineIm = j => j >= SGSO_AB ? ['sgso', 'fsv'] : ['fsv'];
const DOKTYPEN = [['rechnung','Rechnung'],['quittung','Quittung / Kassenbon'],['konto','Kontoauszug'],['foerder','Förder- oder Zuschussbescheid'],['spende','Spendennachweis'],['steuer','Bescheid vom Finanzamt'],['protokoll','Protokoll Mitgliederversammlung'],['bericht','Tätigkeitsbericht'],['vertrag','Vertrag'],['satzung','Satzung'],['sonst','Sonstiges']];
const typName = t => (DOKTYPEN.find(x => x[0] === t) || ['', 'Dokument'])[1];

export function createFinance({esc, uid, toast, errMsg, open, close, confirm, save, copy, render, store, rights}){
  const heute = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const F = {tab:'start', verein:'fsv', jahr:+heute().slice(0, 4), filter:'alle', q:'', bank:null, busy:'', log:null, d:{finbook:{}, findocs:{}, finyears:{}, finconf:{}}, ready:false};
  F.verein = vereineIm(F.jahr)[0];
  const W = () => rights().write, A = () => rights().admin;
  const liste = c => Object.entries(F.d[c]).map(([id, x]) => ({id, ...x}));
  const buch = () => liste('finbook'), dok = () => liste('findocs');
  const vName = v => (F.d.finconf[v] && F.d.finconf[v].name) || VEREINE[v] || v;
  const fy = (v, j) => v + '_' + j;
  const yr = (v, j) => F.d.finyears[fy(v, j)] || {};
  const zu = (v, j) => yr(v, j).zu === true;
  const inJahr = x => x.verein === F.verein && x.jahr === F.jahr;
  const anfang = (v, j) => { const y = yr(v, j); if(y.anf) return y.anf; const vor = F.d.finyears[fy(v, j - 1)]; return vor && vor.anf ? bestand(buch(), j - 1, v, vor.anf) : null; };
  const jetzt = () => bestand(buch(), F.jahr, F.verein, anfang(F.verein, F.jahr));
  const frei = did => !buch().some(b => (b.docs || []).includes(did));
  const err = e => { console.error(e); toast(e && e.fin ? e.message : errMsg(e)); };
  const fehler = m => Object.assign(new Error(m), {fin:true});
  store.start((col, data) => { F.d[col] = data; F.ready = true; render(); }, e => { F.fehler = e && e.code === 'permission-denied' ? 'Keine Leserechte für die Finanzen. Sind die neuen Firestore-Regeln veröffentlicht?' : 'Finanzdaten gerade nicht erreichbar. Verbindung prüfen.'; render(); });

  /* ---------- Bausteine ---------- */
  const btn = (act, label, o = {}) => `<button type="button" class="btn ${o.c || ''}" data-fin="${act}" ${o.id != null ? `data-id="${esc(o.id)}"` : ''} ${o.v != null ? `data-v="${esc(o.v)}"` : ''}>${label}</button>`;
  const opts = (list, sel) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(sel ?? '') ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const fld = (id, label, inner, hint) => `<div class="fld"><label for="${id}">${label}</label>${inner}${hint ? `<span class="small muted">${hint}</span>` : ''}</div>`;
  const inp = (id, name, val, o = '') => `<input id="${id}" name="${name}" value="${esc(val ?? '')}" ${o}>`;
  const card = (body, st = '') => `<div class="card pad" style="display:flex;flex-direction:column;gap:10px;${st}">${body}</div>`;
  const zeile = (l, r, c = '') => `<div class="row between" style="flex-wrap:nowrap;gap:12px;align-items:baseline"><span>${l}</span><span class="num ${c}" style="white-space:nowrap">${r}</span></div>`;
  const meter = (name, ist, max, hint, warnUeber) => { const p = max ? ist / max : 0, u = ist > max; return `<div><div class="row between" style="gap:4px 12px"><b>${name}</b><span class="num small">${euro(ist)} von ${euro(max)}</span></div>
    <div class="bar" style="margin:5px 0"><i style="width:${Math.min(100, Math.max(0, p * 100)).toFixed(1)}%;${u ? 'background:var(--no)' : p > .8 ? 'background:var(--maybe)' : ''}"></i></div><span class="small ${u ? 'warn' : 'muted'}">${u ? warnUeber : hint}</span></div>`; };
  const bPill = b => b.art === 'um' ? '<span class="pill p-o">Umbuchung</span>' : b.status !== 'bezahlt' ? `<span class="pill ${b.faellig && b.faellig < heute() ? 'p-n' : 'p-m'}">${b.faellig && b.faellig < heute() ? 'überfällig' : 'offen'}</span>` : '';
  const bRow = b => `<button type="button" class="prow" style="grid-template-columns:1fr auto" data-fin="buch" data-id="${esc(b.id)}"><span style="min-width:0"><span class="pname">${esc(b.partner || b.text || 'Ohne Namen')}</span> ${bPill(b)}
    <span class="small muted" style="display:block">${esc([dDe(b.status === 'bezahlt' ? b.datum : b.faellig || b.redatum), b.art === 'um' ? (b.konto === 'bar' ? 'Kasse → Bank' : 'Bank → Kasse') : (kat(b.kat) || {name:'Kategorie fehlt'}).name].filter(Boolean).join(' · '))}</span></span>
    <span style="text-align:right"><b class="num" style="white-space:nowrap;${b.art === 'ein' ? 'color:var(--ok)' : ''}">${b.art === 'ein' ? '+' : b.art === 'aus' ? '−' : ''}${euro(b.cent)}</b><span class="small muted" style="display:block">${b.art === 'um' ? '' : (b.docs || []).length ? 'Beleg da' : 'ohne Beleg'}</span></span></button>`;
  const dRow = d => `<button type="button" class="prow" style="grid-template-columns:1fr auto" data-fin="dok" data-id="${esc(d.id)}"><span style="min-width:0;overflow-wrap:anywhere"><span class="pname">${esc(d.titel || d.name)}</span><span class="small muted" style="display:block">${esc([typName(d.typ), dDe(d.datum)].filter(Boolean).join(' · '))}</span></span>
    ${['rechnung', 'quittung'].includes(d.typ) ? `<span class="pill ${frei(d.id) ? 'p-m' : 'p-y'}">${frei(d.id) ? 'nicht gebucht' : 'gebucht'}</span>` : '<span class="pill p-o">abgelegt</span>'}</button>`;
  const leer = (t, s) => `<div class="card empty"><b>${t}</b>${s}</div>`;

  /* ---------- Ansichten ---------- */
  function view(){
    if(F.fehler && !F.ready) return kopf() + leer('Finanzen nicht erreichbar', esc(F.fehler));
    if(!F.ready) return kopf() + '<div class="empty"><b>Lädt…</b></div>';
    const v = F.bank ? vBank() : {start:vStart, belege:vBelege, buch:vBuch, steuer:vSteuer}[F.tab]();
    return kopf() + (F.busy ? `<div class="banner info" role="status">${esc(F.busy)}</div>` : '') + (zu(F.verein, F.jahr) ? `<div class="banner info">${F.jahr} ist abgeschlossen und gegen Änderungen gesperrt.</div>` : '') + v;
  }
  function kopf(){
    const y = +heute().slice(0, 4), jahre = [...new Set([y + 1, y, y - 1, y - 2, y - 3, F.jahr, ...buch().map(b => b.jahr)])].sort((a, b) => b - a);
    return `<h2 style="font-size:24px">Finanzen</h2><div class="row between" style="flex-wrap:nowrap">${vereineIm(F.jahr).length > 1 ? `<select class="search" data-finsel="verein" aria-label="Verein" style="flex:1;min-width:0">${opts(vereineIm(F.jahr).map(k => [k, vName(k)]), F.verein)}</select>` : `<b>${esc(vName(F.verein))}</b>`}<select class="search" data-finsel="jahr" aria-label="Jahr" style="width:auto">${opts(jahre.map(j => [j, j]), F.jahr)}</select></div>
      <div class="chips" role="group" aria-label="Bereich">${[['start','Übersicht'],['belege','Belege'],['buch','Buchungen'],['steuer','Steuer']].map(([k, l]) => `<button type="button" class="chip" data-fin="tab" data-v="${k}" aria-pressed="${F.tab === k && !F.bank}">${l}</button>`).join('')}</div>`;
  }
  const aktionen = () => W() && !zu(F.verein, F.jahr) ? `<div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${btn('upload', 'Beleg hochladen', {c:'primary'})}${btn('neu', 'Zahlung erfassen')}${btn('konto', 'Kontoauszug einlesen')}</div>` : '';
  function vStart(){
    const a = auswertung(buch(), F.jahr, F.verein), k = jetzt(), anf = anfang(F.verein, F.jahr), h = heute();
    const lose = dok().filter(d => inJahr(d) && ['rechnung', 'quittung'].includes(d.typ) && frei(d.id));
    const offen = a.offen.sort((x, y) => String(x.faellig || '9').localeCompare(String(y.faellig || '9'))), aus = offen.filter(b => b.art === 'aus'), ein = offen.filter(b => b.art === 'ein');
    const todo = [
      aus.length && ['offen', `${aus.length} offene Rechnung${aus.length > 1 ? 'en' : ''} zu bezahlen`, euro(aus.reduce((s, b) => s + b.cent, 0)), aus.some(b => b.faellig && b.faellig < h)],
      ein.length && ['offen', `${ein.length} erwartete Zahlung${ein.length > 1 ? 'en' : ''}`, euro(ein.reduce((s, b) => s + b.cent, 0))],
      lose.length && ['lose', `${lose.length} Beleg${lose.length > 1 ? 'e' : ''} noch nicht gebucht`, ''],
      a.ohneBereich.length && ['ohnekat', `${a.ohneBereich.length} Buchung${a.ohneBereich.length > 1 ? 'en' : ''} ohne Kategorie`, ''],
      a.ohneBeleg.length && ['ohnebeleg', `${a.ohneBeleg.length} Buchung${a.ohneBeleg.length > 1 ? 'en' : ''} ohne Beleg`, ''],
    ].filter(Boolean);
    return aktionen() + card(`<b>Geldbestand ${F.jahr}</b>${zeile('Bank', euro(k.bank))}${zeile('Barkasse', euro(k.bar))}<div style="border-top:1px solid var(--line);padding-top:8px">${zeile('<b>Zusammen</b>', `<b>${euro(k.bank + k.bar)}</b>`)}</div>${anf ? '' : `<span class="warn">Anfangsbestand zum 1.1.${F.jahr} fehlt noch.</span>`}${W() && !zu(F.verein, F.jahr) ? `<div>${btn('anfang', anf ? 'Anfangsbestand ändern' : 'Anfangsbestand eintragen', {c:'small'})}</div>` : ''}`)
      + card(`<b>Jahresergebnis</b>${zeile('Einnahmen', euro(a.ein))}${zeile('Ausgaben', euro(-a.aus))}<div style="border-top:1px solid var(--line);padding-top:8px">${zeile('<b>Überschuss</b>', `<b>${euro(a.ein - a.aus)}</b>`)}</div>`)
      + (todo.length ? `<div class="month">Zu erledigen</div><div class="list">${todo.map(t => `<button type="button" class="prow" style="grid-template-columns:1fr auto" data-fin="todo" data-v="${t[0]}"><span class="pname">${t[1]}</span><span class="num ${t[3] ? 'warn' : 'muted'}">${t[3] ? 'überfällig · ' : ''}${t[2] || '›'}</span></button>`).join('')}</div>` : a.bez.length ? card('<b>Alles erledigt</b><span class="muted">Jede Buchung hat Kategorie und Beleg.</span>') : '')
      + `<div class="row">${btn('conf', 'Vereinsdaten fürs Finanzamt', {c:'small'})}${btn('log', 'Änderungsprotokoll', {c:'small'})}</div>`;
  }
  function vBelege(){
    const l = dok().filter(inJahr).filter(d => F.filter !== 'lose' || (['rechnung', 'quittung'].includes(d.typ) && frei(d.id))).sort((a, b) => (b.at || 0) - (a.at || 0));
    const mb = dok().reduce((s, d) => s + (d.size || 0), 0) / 1048576;
    return aktionen() + `<div class="chips">${[['alle', 'Alle'], ['lose', 'Nicht gebucht']].map(([k, n]) => `<button type="button" class="chip" data-fin="filter" data-v="${k}" aria-pressed="${(F.filter === 'lose' ? 'lose' : 'alle') === k}">${n}</button>`).join('')}</div>`
      + (l.length ? `<div class="list">${l.map(dRow).join('')}</div>` : leer('Keine Dokumente', 'Rechnungen als PDF oder Foto hochladen, auch E-Rechnungen (XML).'))
      + `<div class="small muted">Belegt: ${mb.toFixed(1).replace('.', ',')} MB von 1.024 MB Gratis-Speicher, den sich Belege mit den übrigen App-Daten teilen.</div>`;
  }
  const FILTER = {alle:() => true, ein:b => b.art === 'ein', aus:b => b.art === 'aus', offen:b => b.status !== 'bezahlt', ohnebeleg:b => b.art !== 'um' && b.status === 'bezahlt' && !(b.docs || []).length, ohnekat:b => b.art !== 'um' && b.status === 'bezahlt' && (!b.kat || !b.sph)};
  function vBuch(){
    const f = FILTER[F.filter] ? F.filter : 'alle', q = F.q.toLowerCase();
    const l = buch().filter(inJahr).filter(FILTER[f]).filter(b => !q || [b.partner, b.text, b.renr, (kat(b.kat) || {}).name, centInput(b.cent)].join(' ').toLowerCase().includes(q)).sort((a, b) => String(b.datum || b.redatum).localeCompare(String(a.datum || a.redatum)) || (b.at || 0) - (a.at || 0));
    return aktionen() + `<input id="finQ" class="search" type="search" placeholder="Suchen: Name, Text, Betrag" aria-label="Buchungen suchen" value="${esc(F.q)}"><div class="chips">${[['alle', 'Alle'], ['ein', 'Einnahmen'], ['aus', 'Ausgaben'], ['offen', 'Offen'], ['ohnebeleg', 'Ohne Beleg'], ['ohnekat', 'Ohne Kategorie']].map(([k, n]) => `<button type="button" class="chip" data-fin="filter" data-v="${k}" aria-pressed="${f === k}">${n}</button>`).join('')}</div>`
      + (l.length ? `<div class="list">${l.slice(0, 300).map(bRow).join('')}</div>${l.length > 300 ? '<div class="small muted">Die ersten 300 Treffer. Suche eingrenzen.</div>' : ''}` : leer('Keine Buchungen', 'Zahlung erfassen oder Kontoauszug einlesen.'));
  }
  const STX = {dup:['p-o', 'schon eingelesen'], zahlt:['p-y', 'bezahlt Rechnung'], da:['p-y', 'schon gebucht'], neu:['p-event', 'neu']};
  function vBank(){
    const r = F.bank, on = r.filter(x => x.on && x.st !== 'dup').length;
    return `<button type="button" class="back" data-fin="bankx">‹ Abbrechen</button><div class="card pad small"><b>${r.length} Umsätze gelesen für ${esc(vName(F.verein))}.</b> Offene Rechnungen werden als bezahlt markiert, Neues wird gebucht, Doppeltes übersprungen.</div>
      <div class="list">${r.map((x, i) => { const b = x.bid && F.d.finbook[x.bid], sperr = zu(F.verein, +x.datum.slice(0, 4)); return `<div class="card pad" style="display:flex;flex-direction:column;gap:6px;${x.on ? '' : 'opacity:.6'}"><div class="row between" style="flex-wrap:nowrap;align-items:flex-start"><label style="display:flex;gap:8px;min-width:0"><input type="checkbox" data-finbank="${i}" data-k="on" ${x.on && !sperr ? 'checked' : ''} ${x.st === 'dup' || sperr ? 'disabled' : ''}><span style="min-width:0;overflow-wrap:anywhere"><b>${esc(x.partner || 'Ohne Namen')}</b><span class="small muted" style="display:block">${dDe(x.datum)} · ${esc(x.text.slice(0, 90))}</span></span></label><b class="num" style="white-space:nowrap">${x.art === 'ein' ? '+' : '−'}${euro(x.cent)}</b></div>
        <div class="row"><span class="pill ${STX[x.st][0]}">${sperr ? 'Jahr gesperrt' : STX[x.st][1]}</span>${b ? `<span class="small muted">${esc([b.partner, b.renr].filter(Boolean).join(' · '))}</span><button type="button" class="btn small" data-fin="bankneu" data-id="${i}">Passt nicht</button>` : ''}</div>
        ${x.st === 'neu' && x.on ? `<select class="search" data-finbank="${i}" data-k="kat" aria-label="Kategorie">${katOpts(x.art, x.kat)}</select>` : ''}</div>`; }).join('')}</div>
      <button type="button" class="btn primary" data-fin="bankdo" ${on ? '' : 'disabled'}>${on} Umsätze übernehmen</button>`;
  }
  const katOpts = (art, sel) => '<option value="">Kategorie später wählen</option>' + SPHAEREN.concat([['', 'Bereich selbst wählen']]).map(([s, n]) => { const l = KATEGORIEN.filter(k => k.art === art && k.sph === s); return l.length ? `<optgroup label="${esc(n)}">${opts(l.map(k => [k.id, k.name]), sel)}</optgroup>` : ''; }).join('');

  /* ---------- Steuer ---------- */
  function turnus(){ const c = F.d.finconf[F.verein] || {}; let bis = +c.geprueftBis || 0; if(!bis) return null; while(bis + 3 < F.jahr) bis += 3; return {von:bis + 1, bis:bis + 3, frist:`31.07.${bis + 4}`}; }
  function pruefungen(a){
    const c = F.d.finconf[F.verein] || {}, r = [], g = a.g, add = (ok, t, s) => r.push([ok, t, s]);
    add(a.ueber ? 'n' : 'y', a.ueber ? 'Körperschaft- und Gewerbesteuer möglich' : 'Voraussichtlich keine Körperschaftsteuer', a.ueber ? `Einnahmen im wirtschaftlichen Bereich über ${euro(g.wirt)}. Geschätzt: zu versteuern ${euro(a.zvE)}, Körperschaftsteuer ${euro(a.kst)} (${g.kst} %) plus Solidaritätszuschlag ${euro(a.soli)}. Gewerbesteuer kommt je nach Hebesatz der Gemeinde dazu.` : 'Der wirtschaftliche Bereich liegt innerhalb der Freigrenze.');
    if(a.gewinn < 0) add('n', 'Verlust im wirtschaftlichen Bereich: ' + euro(a.gewinn), 'Verluste dürfen nicht dauerhaft mit Beiträgen oder Spenden ausgeglichen werden. Das kann die Gemeinnützigkeit gefährden: Ursache klären und dokumentieren.');
    if(a.sport > g.sport) add('m', 'Sporteinnahmen über ' + euro(g.sport), 'Der Sportbetrieb ist dann nicht mehr automatisch Zweckbetrieb (§ 67a AO). Bitte steuerlich beraten lassen.');
    a.pauschalen.filter(p => p.drueber).forEach(p => add('n', `${p.name}: ${p.typ === 'uebung' ? 'Übungsleiterpauschale' : 'Ehrenamtspauschale'} überschritten`, `${euro(p.cent)} gezahlt, steuerfrei sind ${euro(p.grenze)} im Jahr.`));
    const vor = auswertung(buch(), F.jahr - 1, F.verein), um = x => x.sph.zweck.ein + x.sph.wirt.ein + x.sph.verm.ein;
    if(um(vor) > 2500000 || um(a) > 10000000) add('m', 'Umsatzsteuer prüfen', `Kleinunternehmer ist nur, wer im Vorjahr höchstens 25.000 € und im laufenden Jahr höchstens 100.000 € Umsatz hat. Grob gerechnet: Vorjahr ${euro(um(vor))}, ${F.jahr} ${euro(um(a))}.`);
    if(c.bescheid){ const j = c.bescheidArt === '60a' ? 3 : 5, bis = (+c.bescheid.slice(0, 4) + j) + c.bescheid.slice(4); if(bis < heute()) add('n', 'Bescheid zu alt für Spendenbescheinigungen', `Der Bescheid vom ${dDe(c.bescheid)} trägt höchstens ${j} Jahre.`); }
    else add('m', 'Bescheid des Finanzamts fehlt', 'Datum unter „Vereinsdaten fürs Finanzamt“ eintragen. Danach richtet sich, ob Spendenbescheinigungen erlaubt sind.');
    if(a.ohneBereich.length) add('m', a.ohneBereich.length + (a.ohneBereich.length > 1 ? ' Buchungen' : ' Buchung') + ' ohne Kategorie', 'Das fehlt in den vier Bereichen, die Auswertung ist damit unvollständig.');
    if(!g.geprueft) add('m', 'Grenzwerte für ' + F.jahr + ' prüfen', 'Hinterlegt ist der Stand 2026. Gesetzesänderungen danach sind nicht enthalten.');
    return r;
  }
  function vSteuer(){
    const a = auswertung(buch(), F.jahr, F.verein), g = a.g, t = turnus(), k = jetzt(), P = {y:'p-y', m:'p-m', n:'p-n'}, PT = {y:'ok', m:'prüfen', n:'Achtung'};
    const jahre = t ? [t.von, t.von + 1, t.von + 2] : [F.jahr - 2, F.jahr - 1, F.jahr], ja = jahre.map(j => auswertung(buch(), j, F.verein));
    const hat = (typ, j) => dok().some(d => d.verein === F.verein && d.jahr === j && d.typ === typ);
    const reihe = (n, fn) => `<tr><td>${n}</td>${ja.map(x => `<td class="num" style="white-space:nowrap">${euro(Math.round(fn(x) / 100) * 100).replace(',00 €', '')}</td>`).join('')}</tr>`;
    return card(`<b>Prüfung ${F.jahr}</b>${pruefungen(a).map(([s, n, d]) => `<div style="display:grid;grid-template-columns:74px 1fr;gap:10px;align-items:start"><span class="pill ${P[s]}" style="justify-content:center">${PT[s]}</span><span><b>${esc(n)}</b><span class="small muted" style="display:block">${esc(d)}</span></span></div>`).join('')}`)
      + card(`<b>Grenzen ${F.jahr}</b>${meter('Wirtschaftlicher Bereich', a.sph.wirt.ein, g.wirt, 'Bis zu dieser Grenze (brutto) fällt keine Körperschaft- und Gewerbesteuer an.', 'Freigrenze überschritten: Der gesamte Gewinn zählt, abzüglich 5.000 € Freibetrag.')}${meter('Sportliche Veranstaltungen', a.sport, g.sport, 'Bis hier gilt der Sportbetrieb als steuerfreier Zweckbetrieb.', 'Grenze überschritten, Zuordnung prüfen.')}${meter('Gesamteinnahmen', a.ein, g.mittel, 'Bis hier müssen Mittel nicht zeitnah ausgegeben werden.', 'Mittel müssen grundsätzlich bis Ende des übernächsten Jahres verwendet werden.')}`)
      + (a.pauschalen.length ? card(`<b>Pauschalen je Person</b>${a.pauschalen.map(p => zeile(`${esc(p.name)} <span class="small muted">${p.typ === 'uebung' ? 'Übungsleiter' : 'Ehrenamt'}</span>`, `${euro(p.cent)} / ${euro(p.grenze)}`, p.drueber ? 'warn' : '')).join('')}`) : '')
      + card(`<b>Einnahmen und Ausgaben ${F.jahr}</b>${SPHAEREN.concat(a.sph[''].ein || a.sph[''].aus ? [['', 'Nicht zugeordnet', 'Bitte Kategorie ergänzen']] : []).map(([s, n, d]) => { const x = a.sph[s]; return `<details class="help"><summary>${n}<span class="row between small" style="font-weight:400;margin-top:4px"><span>+${euro(x.ein)}</span><span>−${euro(x.aus)}</span><b class="num">${euro(x.ein - x.aus)}</b></span></summary><div class="small muted" style="margin:8px 0">${d}</div>${Object.entries(x.kat).map(([kk, c]) => { const [art, id] = kk.split(':'); return zeile(esc((kat(id) || {name:'Ohne Kategorie'}).name), (art === 'ein' ? '+' : '−') + euro(c)); }).join('') || '<span class="small muted">Keine Buchungen</span>'}</details>`; }).join('')}`)
      + card(`<b>Für ELSTER: ${jahre[0]} bis ${jahre[2]}</b><span class="small muted">${t ? `Prüfungszeitraum ${t.von}–${t.bis}, Abgabe regulär bis ${t.frist}. Maßgeblich ist das Schreiben des Finanzamts.` : 'Gezeigt sind die letzten drei Jahre. Unter „Vereinsdaten fürs Finanzamt“ den letzten geprüften Zeitraum eintragen, dann passt es genau.'}</span>
        <div class="tablewrap"><table><thead><tr><th>Volle Euro</th>${jahre.map(j => `<th class="num">${j}</th>`).join('')}</tr></thead><tbody>${reihe('Einnahmen gesamt', x => x.ein)}${reihe('Ausgaben gesamt', x => x.aus)}${reihe('Wirtschaftl. Einnahmen', x => x.sph.wirt.ein)}${reihe('Wirtschaftl. Gewinn', x => x.gewinn)}${reihe('Sportveranstaltungen', x => x.sport)}</tbody></table></div>
        <b>Formulare in Mein ELSTER</b><ol style="margin:0;padding-left:20px"><li>KSt 1 (Hauptvordruck) für das letzte Jahr des Zeitraums</li><li>Anlage Gem</li>${ja[2].ueber ? '<li>Zusätzlich Anlage GK, Anlage ZVE und Gewerbesteuererklärung</li>' : ''}</ol>
        <b>Unterlagen</b>${jahre.map(j => `<div class="row"><span style="width:44px">${j}</span><span class="pill ${hat('bericht', j) ? 'p-y' : 'p-m'}">Tätigkeitsbericht ${hat('bericht', j) ? 'da' : 'fehlt'}</span><span class="pill ${hat('protokoll', j) ? 'p-y' : 'p-m'}">Protokoll ${hat('protokoll', j) ? 'da' : 'fehlt'}</span></div>`).join('')}
        ${zeile(`Geldvermögen am 31.12.${F.jahr}`, euro(k.bank + k.bar))}
        <div class="row">${btn('druck', 'Steuermappe drucken / PDF', {c:'primary'})}${btn('csv', 'Buchungen als CSV')}${btn('zip', 'Belege als ZIP')}</div>
        <a href="https://www.elster.de/elsterweb/infoseite/vereine" target="_blank" rel="noopener">ELSTER-Infoseite für Vereine</a>
        <span class="small muted">Die App überträgt nichts ans Finanzamt. Sie liefert die Zahlen, abgesendet wird in Mein ELSTER. Rechenhilfe, keine Steuerberatung.</span>`)
      + (zu(F.verein, F.jahr) ? (A() ? `<div>${btn('auf', F.jahr + ' wieder öffnen', {c:'danger'})}</div>` : '') : W() ? `<div>${btn('zu', F.jahr + ' abschließen und sperren')}</div>` : '');
  }
  function mappe(){
    const a = auswertung(buch(), F.jahr, F.verein), c = F.d.finconf[F.verein] || {}, k = jetzt(), anf = anfang(F.verein, F.jahr) || {bank:0, bar:0};
    const l = buch().filter(b => inJahr(b) && b.status === 'bezahlt').sort((x, y) => x.datum.localeCompare(y.datum));
    return `<h1>Einnahmen-Ausgaben-Rechnung ${F.jahr}</h1><p>${esc(vName(F.verein))}${c.steuernr ? ' · Steuernummer ' + esc(c.steuernr) : ''}${c.finanzamt ? ' · Finanzamt ' + esc(c.finanzamt) : ''}<br>Erstellt am ${dDe(heute())} aus dem SGSO Teamplaner</p>
      ${SPHAEREN.concat(a.sph[''].ein || a.sph[''].aus ? [['', 'Nicht zugeordnet']] : []).map(([s, n]) => { const x = a.sph[s]; return `<h2>${n}</h2><table><tbody>${Object.entries(x.kat).sort((p, q) => q[0].localeCompare(p[0])).map(([kk, v]) => { const [art, id] = kk.split(':'); return `<tr><td>${esc((kat(id) || {name:'Ohne Kategorie'}).name)}</td><td class="num">${art === 'ein' ? euro(v) : euro(-v)}</td></tr>`; }).join('')}<tr><td><b>Einnahmen ${euro(x.ein)}, Ausgaben ${euro(x.aus)}, Überschuss</b></td><td class="num"><b>${euro(x.ein - x.aus)}</b></td></tr></tbody></table>`; }).join('')}
      <h2>Gesamt</h2><table><tbody><tr><td>Einnahmen</td><td class="num">${euro(a.ein)}</td></tr><tr><td>Ausgaben</td><td class="num">${euro(-a.aus)}</td></tr><tr><td><b>Überschuss</b></td><td class="num"><b>${euro(a.ein - a.aus)}</b></td></tr></tbody></table>
      <h2>Geldvermögen</h2><table><thead><tr><th></th><th class="num">1.1.${F.jahr}</th><th class="num">31.12.${F.jahr}</th></tr></thead><tbody><tr><td>Bank</td><td class="num">${euro(anf.bank)}</td><td class="num">${euro(k.bank)}</td></tr><tr><td>Barkasse</td><td class="num">${euro(anf.bar)}</td><td class="num">${euro(k.bar)}</td></tr></tbody></table>
      <p>Offene Rechnungen: ${euro(a.offen.filter(b => b.art === 'aus').reduce((s, b) => s + b.cent, 0))}. Offene Forderungen: ${euro(a.offen.filter(b => b.art === 'ein').reduce((s, b) => s + b.cent, 0))}. Sachwerte und Rücklagen sind nicht erfasst und bei Bedarf zu ergänzen.</p>
      <h2>Buchungsliste</h2><table><thead><tr><th>Datum</th><th>Partner, Zweck</th><th>Kategorie</th><th class="num">Betrag</th></tr></thead><tbody>${l.map(b => `<tr><td>${dDe(b.datum)}</td><td>${esc([b.partner, b.renr, b.text].filter(Boolean).join(', '))}</td><td>${esc(b.art === 'um' ? 'Umbuchung' : (kat(b.kat) || {name:'–'}).name)}</td><td class="num">${b.art === 'aus' ? euro(-b.cent) : euro(b.cent)}</td></tr>`).join('')}</tbody></table>`;
  }

  /* ---------- Sheets ---------- */
  function sheet(id, x){ const r = {buch:sBuch, form:sForm, dok:sDok, anfang:sAnfang, conf:sConf, log:sLog}[id]; return r ? r(x || {}) : null; }
  function sBuch({id}){
    const b = F.d.finbook[id]; if(!b) return null; const darf = W() && !zu(b.verein, b.jahr), k = kat(b.kat);
    return ['Buchung', `<div class="row between"><h3 style="font-size:22px">${esc(b.partner || b.text || 'Ohne Namen')}</h3>${bPill(b)}</div><b class="num" style="font-size:24px;text-align:left">${b.art === 'aus' ? '−' : ''}${euro(b.cent)}</b>
      <dl class="kv" style="margin:0">${[['Verein', vName(b.verein)], ['Kategorie', b.art === 'um' ? '' : k ? k.name : 'fehlt'], ['Bereich', b.art === 'um' ? '' : sphName(b.sph)], ['Zweck', b.text], ['Rechnungsnr.', b.renr], ['Rechnung vom', dDe(b.redatum)], ['Fällig', b.status !== 'bezahlt' ? dDe(b.faellig) : ''], ['Bezahlt am', b.status === 'bezahlt' ? dDe(b.datum) : ''], ['Konto', b.status === 'bezahlt' ? (b.konto === 'bar' ? 'Barkasse' : 'Bank') : ''], ['IBAN', b.iban], ['Zuletzt', b.by]].filter(z => z[1]).map(([n, v]) => `<dt>${n}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      ${b.status !== 'bezahlt' && darf ? `<form class="card pad f" data-finform="zahlen" data-id="${esc(id)}"><b>${b.art === 'aus' ? 'Als bezahlt markieren' : 'Zahlung eingegangen'}</b><div class="f2">${fld('fzD', 'Am', inp('fzD', 'datum', heute(), 'type="date" required'))}${fld('fzK', 'Über', `<select id="fzK" name="konto">${opts([['bank', 'Bank'], ['bar', 'Barkasse']], 'bank')}</select>`)}</div><button class="btn primary" type="submit">Bezahlt</button>${b.art === 'aus' && b.iban ? btn('ueberw', 'Überweisungsdaten kopieren', {id}) : ''}</form>` : ''}
      ${b.art === 'um' ? '' : `<div class="lbl">Belege</div>${(b.docs || []).map(d => F.d.findocs[d] ? dRow({id:d, ...F.d.findocs[d]}) : '').join('') || '<span class="muted small">Noch kein Beleg.</span>'}${darf ? `<div>${btn('uploadzu', 'Beleg anhängen', {id, c:'small'})}</div>` : ''}`}
      ${darf ? `<div class="row between">${btn('edit', 'Bearbeiten', {id})}${btn('del', 'Löschen', {id, c:'danger'})}</div>` : ''}`];
  }
  function sForm({id, draft}){
    const b = draft || (id ? F.d.finbook[id] : {}), art = b.art || 'aus', st = b.status || 'bezahlt', k = kat(b.kat), partner = [...new Set(buch().map(x => x.partner).filter(Boolean))].sort();
    return [id ? 'Buchung bearbeiten' : 'Zahlung erfassen', `<form class="f" data-finform="buch" ${id ? `data-id="${esc(id)}"` : ''} data-docs="${esc(JSON.stringify(b.docs || []))}">
      ${b.gelesen ? `<div class="banner info">Aus dem Beleg gelesen. Bitte Betrag, Datum und Kategorie prüfen.</div>` : ''}
      <input type="hidden" name="art" value="${art}"><input type="hidden" name="iban" value="${esc(b.iban || '')}">
      <div class="seg" role="group" aria-label="Art">${[['aus', 'Ausgabe'], ['ein', 'Einnahme'], ['um', 'Umbuchung']].map(([v, l]) => `<button type="button" data-fin="fart" data-v="${v}" aria-pressed="${art === v}">${l}</button>`).join('')}</div>
      <div class="f2">${fld('fbB', 'Betrag in €', inp('fbB', 'betrag', centInput(b.cent), 'inputmode="decimal" required placeholder="0,00" autocomplete="off"'))}${fld('fbV', 'Verein', `<select id="fbV" name="verein">${opts([...new Set([...vereineIm(F.jahr), b.verein || F.verein])].map(v => [v, vName(v)]), b.verein || F.verein)}</select>`)}</div>
      ${art === 'um' ? fld('fbK', 'Richtung', `<select id="fbK" name="konto">${opts([['bank', 'Bank → Barkasse'], ['bar', 'Barkasse → Bank']], b.konto || 'bank')}</select>`, 'Zum Beispiel Wechselgeld abheben oder Tageskasse einzahlen. Zählt nicht als Einnahme oder Ausgabe.') + fld('fbD', 'Datum', inp('fbD', 'datum', b.datum || heute(), 'type="date" required')) : `
      ${fld('fbP', art === 'aus' ? 'Empfänger' : 'Zahler', inp('fbP', 'partner', b.partner, 'list="fbPL" required autocomplete="off"') + `<datalist id="fbPL">${partner.slice(0, 200).map(p => `<option value="${esc(p)}">`).join('')}</datalist>`)}
      ${fld('fbKat', 'Kategorie', `<select id="fbKat" name="kat">${katOpts(art, b.kat)}</select><span class="small muted" id="fbTipp">${esc((k && k.tipp) || '')}</span>`)}
      ${fld('fbS', 'Steuerlicher Bereich', `<select id="fbS" name="sph">${opts([['', 'Noch offen'], ...SPHAEREN.map(s => [s[0], s[1]])], b.sph)}</select>`, 'Wird aus der Kategorie vorbelegt.')}
      ${fld('fbSt', 'Status', `<select id="fbSt" name="status">${opts([['bezahlt', 'Bezahlt'], ['offen', 'Noch offen']], st)}</select>`)}
      <div class="f2" id="fbBez" ${st === 'bezahlt' ? '' : 'hidden'}>${fld('fbD', 'Bezahlt am', inp('fbD', 'datum', b.datum || heute(), 'type="date"'))}${fld('fbK', 'Über', `<select id="fbK" name="konto">${opts([['bank', 'Bank'], ['bar', 'Barkasse']], b.konto || 'bank')}</select>`)}</div>
      <div class="f2">${fld('fbRd', 'Rechnung vom', inp('fbRd', 'redatum', b.redatum, 'type="date"'))}${fld('fbF', 'Fällig am', inp('fbF', 'faellig', b.faellig, 'type="date"'))}</div>
      ${fld('fbR', 'Rechnungsnummer', inp('fbR', 'renr', b.renr, 'autocomplete="off"'))}`}
      ${fld('fbT', 'Zweck / Notiz', inp('fbT', 'text', b.text))}
      ${(b.docs || []).length ? `<span class="small muted">Beleg: ${esc(b.docs.map(d => (F.d.findocs[d] || {}).titel || (F.d.findocs[d] || {}).name || 'Dokument').join(', '))}</span>` : ''}
      <button class="btn primary" type="submit">Speichern</button></form>`];
  }
  function sDok({id}){
    const d = F.d.findocs[id]; if(!d) return null; const darf = W() && !zu(d.verein, d.jahr), b = buch().filter(x => (x.docs || []).includes(id));
    const passend = buch().filter(x => x.verein === d.verein && x.art !== 'um' && !(x.docs || []).length && !zu(x.verein, x.jahr)).sort((x, y) => String(y.datum || y.redatum).localeCompare(String(x.datum || x.redatum))).slice(0, 100);
    return ['Dokument', `<div id="finSicht"><button type="button" class="btn primary block" data-fin="zeig" data-id="${esc(id)}">Dokument öffnen</button></div><span class="small muted" style="overflow-wrap:anywhere">${esc(d.name)} · ${(d.size / 1024).toFixed(0)} KB · hochgeladen von ${esc(d.by || '')}</span>
      ${b.length ? `<div class="lbl">Gehört zu</div>${b.map(bRow).join('')}` : ''}
      ${darf && !b.length ? `<div class="row">${btn('dokbuch', 'Neue Buchung dazu', {id})}</div>${passend.length ? `<form class="f" data-finform="link" data-id="${esc(id)}">${fld('fdB', 'Oder an vorhandene Buchung hängen', `<select id="fdB" name="bid">${opts(passend.map(x => [x.id, `${dDe(x.datum || x.redatum)} · ${euro(x.cent)} · ${x.partner || x.text || ''}`]))}</select>`)}<button class="btn" type="submit">Anhängen</button></form>` : ''}` : ''}
      ${darf ? `<form class="card pad f" data-finform="dok" data-id="${esc(id)}">${fld('fdT', 'Art', `<select id="fdT" name="typ">${opts(DOKTYPEN, d.typ)}</select>`)}${fld('fdN', 'Titel', inp('fdN', 'titel', d.titel || d.name))}<div class="f2">${fld('fdV', 'Verein', `<select id="fdV" name="verein">${opts([...new Set([...vereineIm(d.jahr), d.verein])].map(v => [v, vName(v)]), d.verein)}</select>`)}${fld('fdJ', 'Für das Jahr', inp('fdJ', 'jahr', d.jahr, 'type="number" min="2000" max="2100" required'))}</div>${fld('fdD', 'Datum', inp('fdD', 'datum', d.datum, 'type="date"'))}<button class="btn" type="submit">Angaben speichern</button></form>
      <div>${btn('dokdel', 'Dokument löschen', {id, c:'danger small'})}</div>` : ''}`];
  }
  function sAnfang(){ let a = anfang(F.verein, F.jahr) || {}, info = '';
    if(F.verein === 'sgso' && F.jahr === SGSO_AB && a.bank == null){ const v = anfang('fsv', SGSO_AB - 1); if(v){ a = bestand(buch(), SGSO_AB - 1, 'fsv', v); info = ` Vorgeschlagen ist der Endbestand ${esc(vName('fsv'))} ${SGSO_AB - 1}. Übernommenes Geld weiterer Vereine dazurechnen.`; } }
    return [`Anfangsbestand 1.1.${F.jahr}`, `<form class="f" data-finform="anfang"><div class="muted">${esc(vName(F.verein))}. Stand laut Kontoauszug und Kassenbuch zum Jahresbeginn. Folgejahre rechnet die App weiter.${info}</div><div class="f2">${fld('faB', 'Bank in €', inp('faB', 'bank', centInput(a.bank), 'inputmode="decimal" required'))}${fld('faK', 'Barkasse in €', inp('faK', 'bar', centInput(a.bar), 'inputmode="decimal" required'))}</div><button class="btn primary" type="submit">Speichern</button></form>`]; }
  function sConf(){ const c = F.d.finconf[F.verein] || {}, ro = W() ? '' : 'disabled'; return ['Vereinsdaten fürs Finanzamt', `<form class="f" data-finform="conf"><div class="muted">Gilt für ${esc(vName(F.verein))}. Jeder eingetragene Verein gibt eine eigene Steuererklärung ab.</div>
      ${fld('fcN', 'Vereinsname', inp('fcN', 'name', vName(F.verein), 'required ' + ro))}<div class="f2">${fld('fcF', 'Finanzamt', inp('fcF', 'finanzamt', c.finanzamt, ro))}${fld('fcS', 'Steuernummer', inp('fcS', 'steuernr', c.steuernr, ro))}</div>
      ${fld('fcA', 'Letzter Bescheid', `<select id="fcA" name="bescheidArt" ${ro}>${opts([['frei', 'Freistellungsbescheid / Anlage zum KSt-Bescheid'], ['60a', 'Feststellungsbescheid nach § 60a AO (neuer Verein)']], c.bescheidArt)}</select>`)}
      <div class="f2">${fld('fcB', 'Bescheid vom', inp('fcB', 'bescheid', c.bescheid, 'type="date" ' + ro))}${fld('fcG', 'Geprüft bis Jahr', inp('fcG', 'geprueftBis', c.geprueftBis, 'type="number" min="2015" max="2100" placeholder="2024" ' + ro))}</div>
      ${W() ? '<button class="btn primary" type="submit">Speichern</button>' : ''}</form>`]; }
  function sLog(){ return ['Änderungsprotokoll', F.log === null ? '<div class="empty"><b>Lädt…</b></div>' : `<div class="muted small">Die letzten 100 Änderungen, alle Jahre.</div><div class="list">${F.log.map(l => `<div class="card pad small"><b>${esc(l.info)}</b><div class="muted">${new Date(l.at).toLocaleString('de-DE', {dateStyle:'short', timeStyle:'short'})} · ${esc(l.by)}</div></div>`).join('') || '<span class="muted">Noch keine Einträge.</span>'}</div>`]; }

  /* ---------- Schreiben ---------- */
  const satz = (b, id) => { const x = {...b}; delete x.id; delete x.gelesen; x.jahr = buchungsjahr(x, heute()); x.fy = fy(x.verein, x.jahr);
    if(!vereineIm(x.jahr).includes(x.verein)) throw fehler(`Die SGSO bucht erst ab ${SGSO_AB}. Bitte ${vName('fsv')} wählen.`);
    if(zu(x.verein, x.jahr)) throw fehler(`${vName(x.verein)} ${x.jahr} ist abgeschlossen. Dorthin kann nicht gebucht werden.`);
    const alt = id && F.d.finbook[id]; if(alt && zu(alt.verein, alt.jahr)) throw fehler(`${alt.jahr} ist abgeschlossen.`); return x; };
  const bInfo = b => `${b.art === 'ein' ? 'Einnahme' : b.art === 'aus' ? 'Ausgabe' : 'Umbuchung'} ${euro(b.cent)} ${b.partner || ''} (${vName(b.verein)}, ${b.status === 'bezahlt' ? dDe(b.datum) : 'offen'})`;
  async function putB(id, b){ const x = satz(b, id), alt = F.d.finbook[id]; await store.put('finbook', id, x, (alt ? 'Geändert: ' + (bInfo(alt) === bInfo(x) ? '' : bInfo(alt) + ' → ') : 'Neu: ') + bInfo(x), alt);
    // Beleg wandert ins Jahr der Buchung, damit der Jahresabschluss beide zusammen sperrt
    for(const did of x.docs || []){ const d = F.d.findocs[did]; if(d && d.fy !== x.fy && !zu(d.verein, d.jahr) && !buch().some(o => o.id !== id && (o.docs || []).includes(did))) await store.put('findocs', did, {...d, verein:x.verein, jahr:x.jahr, fy:x.fy}, 'Beleg zugeordnet: ' + (d.titel || d.name), d); }
    return x; }

  function waehle(accept, multi, fn){ const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multi; i.style.display = 'none'; document.body.appendChild(i);
    i.onchange = async () => { const l = [...i.files]; i.remove(); if(l.length) try { await fn(l); } catch(e){ err(e); } finally { F.busy = ''; render(); } }; i.oncancel = () => i.remove(); i.click(); }
  async function bild(file){
    const url = URL.createObjectURL(file);
    try { const im = new Image(); im.src = url; await im.decode(); const s = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      const bl = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); if(!bl) throw new Error('canvas');
      return bl.size < file.size || file.type !== 'image/jpeg' ? {data:new Uint8Array(await bl.arrayBuffer()), mime:'image/jpeg', name:file.name.replace(/\.\w+$/, '') + '.jpg'} : {data:new Uint8Array(await file.arrayBuffer()), mime:'image/jpeg', name:file.name};
    } catch(e){ throw fehler(`${file.name}: Bild nicht lesbar. Bitte als JPG, PNG oder PDF speichern.`); } finally { URL.revokeObjectURL(url); }
  }
  async function liesPdf(data){
    try { const L = await import(PDFJS + 'pdf.min.mjs'); L.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs';
      const pdf = await L.getDocument({data:data.slice(), isEvalSupported:false}).promise;
      const att = await pdf.getAttachments().catch(() => null);
      for(const a of Object.values(att || {})) if(/\.xml$/i.test(a.filename)){ const x = leseXRechnung(new TextDecoder().decode(a.content)); if(x) return x; }
      let t = ''; for(let p = 1; p <= Math.min(pdf.numPages, 4); p++){ const c = await (await pdf.getPage(p)).getTextContent(), z = [];
        c.items.filter(i => i.str && i.str.trim()).forEach(i => { const y = i.transform[5], l = z.find(q => Math.abs(q.y - y) < 3); if(l) l.t.push([i.transform[4], i.str]); else z.push({y, t:[[i.transform[4], i.str]]}); });
        t += z.sort((a, b) => b.y - a.y).map(l => l.t.sort((a, b) => a[0] - b[0]).map(x => x[1]).join(' ')).join('\n') + '\n'; }
      return {...leseRechnung(t), volltext:t};
    } catch(e){ console.warn('PDF-Text nicht lesbar', e); return {}; }
  }
  async function ladeHoch(files, bid){
    if(zu(F.verein, F.jahr)) throw fehler(F.jahr + ' ist abgeschlossen.');
    const neu = [];
    for(const [i, f] of files.entries()){
      F.busy = `Lade ${i + 1} von ${files.length}: ${f.name}`; render();
      try {
        const xml = /xml$/i.test(f.type) || /\.xml$/i.test(f.name), pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
        const o = xml || pdf ? {data:new Uint8Array(await f.arrayBuffer()), mime:xml ? 'application/xml' : 'application/pdf', name:f.name} : await bild(f);
        if(o.data.length > MAX_MB * 1048576) throw fehler(`${f.name} ist größer als ${MAX_MB} MB. Bitte verkleinern.`);
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', o.data))].map(x => x.toString(16).padStart(2, '0')).join('');
        const dop = dok().find(d => d.hash === hash); if(dop){ toast(`${f.name} ist schon abgelegt.`); if(files.length === 1){ open('dok', {id:dop.id}); return; } continue; }
        const g = xml ? leseXRechnung(new TextDecoder().decode(o.data)) || {} : pdf ? await liesPdf(o.data) : {};
        const b = bid && F.d.finbook[bid], id = uid(), v = b ? b.verein : F.verein, j = b ? b.jahr : F.jahr;
        const meta = {verein:v, jahr:j, fy:fy(v, j), typ:'rechnung', titel:[g.partner, g.renr].filter(Boolean).join(' ') || f.name.replace(/\.\w+$/, ''), name:o.name, mime:o.mime, size:o.data.length, teile:Math.ceil(o.data.length / TEIL), datum:g.redatum || '', hash};
        await store.putFile(id, meta, o.data, TEIL); F.d.findocs = {...F.d.findocs, [id]:meta}; neu.push({id, g});
      } catch(e){ err(e); if(files.length === 1) return; }
    }
    if(!neu.length) return;
    if(bid){ const b = F.d.finbook[bid]; await putB(bid, {...b, docs:[...(b.docs || []), ...neu.map(n => n.id)]}); toast('Beleg angehängt.'); open('buch', {id:bid}); }
    else if(neu.length === 1){ toast('Beleg gespeichert.'); F.lese = {[neu[0].id]:neu[0].g}; entwurf(neu[0].id, neu[0].g); }
    else { toast(neu.length + ' Belege gespeichert.'); F.tab = 'belege'; F.filter = 'lose'; }
  }
  function entwurf(did, g){
    const d = F.d.findocs[did]; g = g || {}; const s = vorschlag('aus', g.partner, d.titel + ' ' + (g.volltext || ''), buch()); g = {...g}; delete g.volltext;
    open('form', {draft:{art:'aus', verein:d.verein, docs:[did], status:g.faellig || g.cent ? 'offen' : 'bezahlt', redatum:g.redatum || d.datum || '', ...g, ...s, gelesen:!!g.cent}});
  }
  async function datei(id){ const d = F.d.findocs[id]; return {d, data:await store.getFile(id, d.teile)}; }
  const sauber = s => String(s || '').replace(/[^\wäöüÄÖÜß .-]+/g, '_').slice(0, 60);
  function journal(){ return csv([['Zahlungsdatum','Art','Betrag','Empfänger/Zahler','Zweck','Kategorie','Bereich','Konto','Rechnungsnr.','Rechnungsdatum','Fällig','Status','Belege'], ...buch().filter(inJahr).sort((a, b) => String(a.datum || a.redatum).localeCompare(String(b.datum || b.redatum))).map(b => [b.status === 'bezahlt' ? dDe(b.datum) : '', {ein:'Einnahme', aus:'Ausgabe', um:'Umbuchung'}[b.art], centInput(b.art === 'aus' ? -b.cent : b.cent), b.partner, b.text, (kat(b.kat) || {name:''}).name, b.art === 'um' ? '' : sphName(b.sph), b.konto === 'bar' ? 'Barkasse' : 'Bank', b.renr, dDe(b.redatum), dDe(b.faellig), b.status, (b.docs || []).map(d => (F.d.findocs[d] || {}).name).filter(Boolean).join(', ')])]); }

  async function klick(act, el){
    const id = el.dataset.id, v = el.dataset.v;
    if(['upload','uploadzu','neu','konto','anfang','edit','del','dokbuch','dokdel','bankdo','zu'].includes(act) && !W()) return;
    switch(act){
      case 'tab': F.tab = v; F.bank = null; F.filter = 'alle'; F.q = ''; render(); break;
      case 'filter': F.filter = v; render(); break;
      case 'todo': F.tab = v === 'lose' ? 'belege' : 'buch'; F.filter = v; render(); break;
      case 'upload': waehle('application/pdf,image/jpeg,image/png,text/xml,application/xml,.xml', true, l => ladeHoch(l)); break;
      case 'uploadzu': waehle('application/pdf,image/jpeg,image/png,text/xml,application/xml,.xml', true, l => ladeHoch(l, id)); break;
      case 'neu': open('form', {}); break;
      case 'buch': open('buch', {id}); break;
      case 'edit': open('form', {id}); break;
      case 'fart': { const f = el.closest('form'), d = lies(f); d.art = v; if(d.kat && (kat(d.kat) || {}).art !== v){ d.kat = ''; d.sph = ''; } open('form', {id:f.dataset.id, draft:d}); break; }
      case 'del': { const b = F.d.finbook[id]; confirm(`${bInfo(b)} löschen? Der Beleg bleibt erhalten, die Löschung steht im Änderungsprotokoll.`, 'Löschen', async () => { satz(b, id); await store.del('finbook', id, 'Gelöscht: ' + bInfo(b), b); close(); toast('Buchung gelöscht.'); }); break; }
      case 'ueberw': { const b = F.d.finbook[id]; await copy(`Empfänger: ${b.partner}\nIBAN: ${b.iban}\nBetrag: ${centInput(b.cent)} EUR\nVerwendungszweck: ${[b.renr, b.text].filter(Boolean).join(' ')}`, 'Kopiert. IBAN vor dem Überweisen mit der Rechnung vergleichen.'); break; }
      case 'dok': open('dok', {id}); break;
      case 'dokbuch': entwurf(id, F.lese && F.lese[id]); break;
      case 'dokdel': { const n = buch().filter(b => (b.docs || []).includes(id)); if(n.length){ toast('Beleg hängt an einer Buchung. Erst die Buchung löschen.'); break; } confirm('Dieses Dokument endgültig löschen?', 'Löschen', async () => { const d = F.d.findocs[id]; await store.delFile(id, d.teile, 'Dokument gelöscht: ' + (d.titel || d.name), d); close(); toast('Dokument gelöscht.'); }); break; }
      case 'zeig': { el.disabled = true; el.textContent = 'Lädt…'; const {d, data} = await datei(id), u = URL.createObjectURL(new Blob([data], {type:d.mime === 'application/xml' ? 'text/plain' : d.mime})), z = document.querySelector('#finSicht');
        if(z) z.innerHTML = (d.mime.startsWith('image/') ? `<img src="${u}" alt="${esc(d.titel || d.name)}" style="width:100%;border-radius:10px;border:1px solid var(--line)">` : '') + `<div class="row" style="margin-top:8px"><a class="btn" style="text-decoration:none" href="${u}" target="_blank" rel="noopener">In neuem Tab öffnen</a><a class="btn" style="text-decoration:none" href="${u}" download="${esc(d.name)}">Herunterladen</a></div>`; break; }
      case 'anfang': open('anfang', {}); break;
      case 'conf': open('conf', {}); break;
      case 'log': F.log = null; open('log', {}); F.log = await store.log(100); open('log', {}); break;
      case 'konto': waehle('.csv,text/csv,text/plain,application/vnd.ms-excel', false, async l => { const u = new Uint8Array(await l[0].arrayBuffer()); let t; try { t = new TextDecoder('utf-8', {fatal:true}).decode(u); } catch(e){ t = new TextDecoder('windows-1252').decode(u); }
        const z = parseKonto(t); if(!z.length) throw fehler('Keine Umsätze erkannt. Bitte im Online-Banking als CSV exportieren (mit Buchungstag, Betrag, Verwendungszweck).'); F.bank = abgleich(z, buch(), F.verein); }); break;
      case 'bankx': F.bank = null; render(); break;
      case 'bankneu': { const x = F.bank[+id]; F.bank[+id] = {...x, st:'neu', bid:null, ...vorschlag(x.art, x.partner, x.text, buch())}; render(); break; }
      case 'bankdo': await bankDo(); break;
      case 'csv': await save(`Buchungen_${sauber(vName(F.verein))}_${F.jahr}.csv`, journal(), 'text/csv;charset=utf-8'); break;
      case 'zip': await zipDo(); break;
      case 'druck': { let p = document.querySelector('#finDruck'); if(!p){ p = document.createElement('div'); p.id = 'finDruck'; document.body.appendChild(p); const s = document.createElement('style'); s.textContent = '#finDruck{display:none}@page{margin:16mm}@media print{html,body{height:auto;background:#fff}.app,#sheetRoot,#confirmRoot,#toastRoot{display:none!important}#finDruck{display:block;color:#000;font:10.5pt/1.4 Arial,sans-serif}#finDruck h1{font-size:18pt}#finDruck h2{font-size:13pt;margin:14pt 0 4pt;break-after:avoid}#finDruck th,#finDruck td{border-bottom:1px solid #ccc;color:#000;font-size:9.5pt;vertical-align:top}#finDruck tr{break-inside:avoid}#finDruck .num{text-align:right;white-space:nowrap}}'; document.head.appendChild(s); } p.innerHTML = mappe(); window.print(); break; }
      case 'zu': { const a = auswertung(buch(), F.jahr, F.verein), m = [a.offen.length && a.offen.length + ' offene Posten', a.ohneBereich.length && a.ohneBereich.length + ' ohne Kategorie', a.ohneBeleg.length && a.ohneBeleg.length + ' ohne Beleg', !anfang(F.verein, F.jahr) && 'Anfangsbestand fehlt'].filter(Boolean);
        confirm(`${vName(F.verein)} ${F.jahr} abschließen? Buchungen und Belege sind danach gesperrt, nur ein Admin kann wieder öffnen.${m.length ? ' Noch ungeklärt: ' + m.join(', ') + '.' : ''}`, 'Abschließen', async () => { await store.put('finyears', fy(F.verein, F.jahr), {verein:F.verein, jahr:F.jahr, anf:anfang(F.verein, F.jahr) || {bank:0, bar:0}, zu:true}, `Jahr abgeschlossen: ${vName(F.verein)} ${F.jahr}`); toast(F.jahr + ' ist abgeschlossen.'); }); break; }
      case 'auf': confirm(`${F.jahr} wieder öffnen? Danach sind Änderungen möglich, auch wenn die Zahlen schon beim Finanzamt sind.`, 'Öffnen', async () => { await store.put('finyears', fy(F.verein, F.jahr), {...yr(F.verein, F.jahr), zu:false}, `Jahr wieder geöffnet: ${vName(F.verein)} ${F.jahr}`); }); break;
    }
  }
  async function bankDo(){
    const l = F.bank.filter(x => x.on && x.st !== 'dup' && !zu(F.verein, +x.datum.slice(0, 4))); let n = 0;
    try { for(const x of l){
      F.busy = `Buche ${n + 1} von ${l.length}…`; if(n % 5 === 0) render();
      const b = x.bid && F.d.finbook[x.bid];
      if(b) await putB(x.bid, {...b, status:'bezahlt', datum:x.datum, konto:'bank', imp:x.imp});
      else await putB(uid(), {verein:F.verein, art:x.art, status:'bezahlt', datum:x.datum, cent:x.cent, partner:x.partner, text:x.text, kat:x.kat || '', sph:x.sph || '', konto:'bank', renr:'', redatum:'', faellig:'', docs:[], imp:x.imp});
      x.st = 'dup'; x.on = false; n++;
    } F.bank = null; F.tab = 'buch'; F.filter = 'alle'; toast(n + ' Umsätze übernommen.'); if(l.length) F.jahr = +l[0].datum.slice(0, 4);
    } finally { F.busy = ''; render(); }
  }
  async function zipDo(){
    const bs = buch().filter(inJahr), ids = new Map(); bs.forEach(b => (b.docs || []).forEach(d => ids.set(d, b))); dok().filter(inJahr).forEach(d => { if(!ids.has(d.id)) ids.set(d.id, null); });
    const files = [{name:'Buchungen.csv', data:new TextEncoder().encode(journal())}]; let n = 0;
    try { for(const [id, b] of ids){ if(!F.d.findocs[id]) continue; F.busy = `Packe Beleg ${++n} von ${ids.size}…`; render(); const {d, data} = await datei(id); files.push({name:`${b ? 'Belege' : 'Dokumente'}/${sauber([(b && b.datum) || d.datum, d.titel].filter(Boolean).join(' '))}_${id.slice(-4)}.${d.name.split('.').pop()}`, data}); }
      await save(`Finanzen_${sauber(vName(F.verein))}_${F.jahr}.zip`, new Blob(zip(files), {type:'application/zip'}), 'application/zip');
    } finally { F.busy = ''; render(); }
  }
  function lies(f){
    const o = {}; new FormData(f).forEach((v, k) => o[k] = String(v).trim());
    const alt = f.dataset.id ? F.d.finbook[f.dataset.id] : {}, st = o.art === 'um' ? 'bezahlt' : o.status || alt.status || 'bezahlt';
    return {verein:o.verein, art:o.art, cent:parseCent(o.betrag), partner:o.partner || '', kat:o.kat || '', sph:o.sph || '', status:st, datum:st === 'bezahlt' ? o.datum || '' : '', konto:o.konto || 'bank', redatum:o.redatum || '', faellig:o.faellig || '', renr:o.renr || '', text:o.text || '', iban:ibanOk(o.iban) ? o.iban : '', docs:JSON.parse(f.dataset.docs || '[]'), imp:alt.imp || ''};
  }
  async function sende(f){
    const form = f.dataset.finform, id = f.dataset.id, d = Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()])); if(!W()) return;
    if(form === 'buch'){
      const b = lies(f); if(!b.cent || b.cent < 0) throw fehler('Bitte einen Betrag über 0 eingeben, zum Beispiel 123,45.');
      if(b.status === 'bezahlt' && !b.datum) throw fehler('Bitte das Zahlungsdatum angeben.');
      const nid = id || uid(), x = await putB(nid, b); close(); F.verein = x.verein; F.jahr = x.jahr; toast('Buchung gespeichert.'); render();
    } else if(form === 'zahlen'){ await putB(id, {...F.d.finbook[id], status:'bezahlt', datum:d.datum, konto:d.konto}); close(); toast('Als bezahlt gebucht.'); }
    else if(form === 'link'){ const b = F.d.finbook[d.bid]; await putB(d.bid, {...b, docs:[...(b.docs || []), id]}); toast('Beleg angehängt.'); open('buch', {id:d.bid}); }
    else if(form === 'dok'){ const alt = F.d.findocs[id], j = +d.jahr; if(!vereineIm(j).includes(d.verein)) throw fehler(`Die SGSO gibt es hier erst ab ${SGSO_AB}.`); if(zu(d.verein, j)) throw fehler(j + ' ist abgeschlossen.'); await store.put('findocs', id, {...alt, typ:d.typ, titel:d.titel, verein:d.verein, jahr:j, fy:fy(d.verein, j), datum:d.datum}, 'Dokument geändert: ' + d.titel, alt); close(); toast('Gespeichert.'); }
    else if(form === 'anfang'){ const bank = parseCent(d.bank), bar = parseCent(d.bar); if(bank === null || bar === null) throw fehler('Bitte Beträge wie 1.234,56 eingeben.'); await store.put('finyears', fy(F.verein, F.jahr), {verein:F.verein, jahr:F.jahr, zu:false, anf:{bank, bar}}, `Anfangsbestand ${vName(F.verein)} ${F.jahr}: Bank ${euro(bank)}, Kasse ${euro(bar)}`); close(); toast('Anfangsbestand gespeichert.'); }
    else if(form === 'conf'){ await store.put('finconf', F.verein, d, 'Vereinsdaten geändert: ' + d.name); close(); toast('Gespeichert.'); }
  }
  document.addEventListener('click', async e => { const el = e.target.closest('[data-fin]'); if(!el) return; try { await klick(el.dataset.fin, el); } catch(x){ err(x); if(el.isConnected && el.dataset.fin === 'zeig'){ el.disabled = false; el.textContent = 'Dokument öffnen'; } } });
  document.addEventListener('submit', async e => { const f = e.target; if(!f.dataset.finform) return; e.preventDefault(); const b = f.querySelector('[type=submit]'); b.disabled = true; try { await sende(f); } catch(x){ err(x); } finally { b.disabled = false; } });
  document.addEventListener('input', e => { if(e.target.id === 'finQ'){ F.q = e.target.value; render(); } });
  document.addEventListener('change', e => { const t = e.target;
    if(t.dataset.finsel){ F[t.dataset.finsel] = t.dataset.finsel === 'jahr' ? +t.value : t.value; F.bank = null; if(t.dataset.finsel === 'jahr') F.verein = vereineIm(F.jahr)[0]; render(); }
    else if(t.dataset.finbank != null && F.bank){ const x = F.bank[+t.dataset.finbank]; if(t.dataset.k === 'on') x.on = t.checked; else { x.kat = t.value; x.sph = (kat(t.value) || {sph:''}).sph; } render(); }
    else if(t.id === 'fbKat'){ const k = kat(t.value) || {}; document.querySelector('#fbS').value = k.sph || ''; document.querySelector('#fbTipp').textContent = k.tipp || ''; }
    else if(t.id === 'fbSt') document.querySelector('#fbBez').hidden = t.value !== 'bezahlt';
    else if(t.id === 'fbP'){ const f = t.closest('form'), s = f.querySelector('#fbKat'); if(s && !s.value){ const v = vorschlag(f.elements.art.value, t.value, f.elements.text.value, buch()); if(v.kat){ s.value = v.kat; s.dispatchEvent(new Event('change', {bubbles:true})); } } }
  });
  return {view, sheet};
}
