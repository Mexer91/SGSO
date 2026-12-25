// Erzeugt den öffentlichen Klickdummy demo/index.html aus dev/index.html.
// Jede Ersetzung muss genau passen. Ändert sich dev/, bricht der Bau ab, statt eine Demo mit Firebase-Anbindung zu erzeugen.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
const wurzel = new URL('../', import.meta.url), datei = f => new URL(f, wurzel);
let h = readFileSync(datei('dev/index.html'), 'utf8');
function tausche(alt, neu, wieOft = 1) {
  const n = h.split(alt).length - 1;
  if (n !== wieOft) throw new Error(`${n} statt ${wieOft} Treffer: ${alt.slice(0, 80)}`);
  h = h.split(alt).join(neu);
}
function block(von, bis, neu) {
  const a = h.indexOf(von), b = h.indexOf(bis, a);
  if (a < 0 || b < 0 || h.indexOf(von, a + 1) >= 0) throw new Error('Block nicht eindeutig: ' + von);
  h = h.slice(0, a) + neu + h.slice(b);
}
for (const m of ['app', 'auth', 'messaging', 'firestore']) tausche(`https://www.gstatic.com/firebasejs/10.12.2/firebase-${m}.js`, './demo-firebase.js');
tausche("import { umgebung, pfad } from './umgebungen.js';", "import { umgebung, pfad } from './umgebungen.js';\nimport { demoZuruecksetzen } from './demo-firebase.js';");
tausche("const IS_DEV = ENV.id === 'dev';", 'const IS_DEV = true;   // Demo: Rollenansicht wie in DEV');
tausche("const LSP = IS_DEV ? 'dev-' : '';", "const LSP = 'demo-';");
tausche("document.title = 'DEV · ' + document.title;", "document.title = 'DEMO · ' + document.title;");

// Kopf: nicht in Suchmaschinen, Schriften liegen im Ordner statt bei Google
block('<link rel="preconnect" href="https://fonts.googleapis.com">', '<style>', '<meta name="robots" content="noindex,nofollow">\n');
const schrift = [['Barlow Condensed', 'barlow-condensed', [500, 600, 700]], ['Source Sans 3', 'source-sans-3', [400, 600, 700]]]
  .flatMap(([n, f, g]) => g.map(w => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(schrift/${f}-latin-${w}-normal.woff2) format("woff2")}`)).join('\n');
tausche('<style>', `<style>\n${schrift}`);
tausche('.env.dev{background:#b45309;color:#fff}', `.env.demo{background:#1d4ed8;color:#fff}
.demoleiste{display:flex;align-items:center;gap:8px;padding:7px 16px;background:#1d4ed8;color:#fff;font-size:14px;line-height:1.2}
.demoleiste span{flex:1 1 0}.demoleiste select,.demoleiste button{color:#16201a;background:#fff;border:0;border-radius:8px;padding:7px 9px;font-weight:600}.demoleiste select{min-width:0;max-width:170px}.demoleiste button{cursor:pointer}
.demoleiste :focus-visible{outline-color:#fff}`);
tausche('[data-env="dev"] header.top{box-shadow:inset 0 4px 0 #b45309}', '');
tausche('  <main id="main">', `  <div class="demoleiste" role="region" aria-label="Demo"><span>Erfundene Daten</span><select id="devSim" aria-label="Ansicht als Rolle"></select><button type="button" id="demoNeu">Zurücksetzen</button></div>
  <main id="main">`);

// Dev-Bereich, Finanzen, Konto und Firebase-Texte entfallen
block('function viewUmgebung(){', 'async function schreibe(', '');
block('async function devKopie(){', '/* ---------- Vereinskalender übernehmen', '');
tausche("  if(S.sub === 'umgebung' && IS_DEV) return viewUmgebung();\n", '');
tausche("    ['umgebung','Dev-Umgebung','Daten aus QA holen, Testdaten, Ansicht als andere Rolle', IS_DEV],\n", '');
tausche('function canFin(){ return S.isAdmin || !!finName(S.fin); }', 'function canFin(){ return false; }');
block('const finStore = {', '/* ---------- render core', 'async function loadFin(){}\n\n');
block('      ${S.isAdmin ? `<div class="fld"><label for="cVap">', '      <button class="btn primary" type="submit">Speichern</button></form>`;\n  }\n  h += `<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><b>Konto', '');
block('  h += `<div class="card pad" style="display:flex;flex-direction:column;gap:8px"><b>Konto</b>', '  return h;', '');
tausche('Daten liegen in Firebase (Google), Speicherort EU (Google-Rechenzentren).', '<b>In dieser Demo</b> ist alles erfunden, und Eingaben bleiben nur in deinem Browser.');
tausche("roleLabel() + ' · ' + S.email : 'Bitte anmelden'", "'Ansicht: ' + roleLabel() : ''");
block('function viewAuth(){', '/* DEV: Zutritt nur', 'function viewAuth(){ return `<div class="empty"><b>Lädt…</b></div>`; }\n');

// Jede Rolle bekommt gleich die passende Person, damit „Meine Termine“ funktioniert
tausche("if(rolle === 'spieler'){ pid = (teamPlayers(team).find(p => !STAFF.includes(p.rolle)) || {}).id; if(!pid){ toast('Diese Mannschaft hat noch keine Spieler. Erst Testdaten erzeugen.'); render(); return; } }",
  "if(rolle !== 'admin'){ const w = {trainer:'Trainer', betreuer:'Betreuer'}[rolle], ps = teamPlayers(team); pid = (ps.find(p => w ? p.rolle === w : !STAFF.includes(p.rolle)) || {}).id || ''; if(rolle === 'spieler' && !pid){ toast('Diese Mannschaft hat keine Spieler.'); t.value = demoWert(); return; } if(rolle === 'helfer') pid = ''; }");
tausche("S.meId = rolle === 'spieler' ? pid : S.isStaff ? lsGet('sgso-me') : null; S.f.scope = S.meId ? 'meine' : 'alle';", "S.meId = pid || (S.isAdmin ? lsGet('sgso-me') : null); S.f = {...S.f, scope: rolle !== 'admin' && S.meId ? 'meine' : 'alle', team:'', typ:''};");
tausche("function init(){\n", `const demoWert = () => { const s = S.sim || {}; return s.rolle && s.rolle !== 'admin' ? s.rolle+':'+s.team : 'admin'; };
function init(){
  $('#devSim').innerHTML = '<option value="admin">Admin</option>' + [['trainer','Trainer'],['betreuer','Betreuer'],['helfer','Helfer'],['spieler','Spieler']].map(([r,l]) => \`<optgroup label="\${l}">\${Object.entries(DEFAULT_TEAMS).map(([id,t]) => \`<option value="\${r}:\${id}">\${l} · \${esc(t.name)}</option>\`).join('')}</optgroup>\`).join('');
  try { S.sim = JSON.parse(lsGet('sgso-ansicht') || '{}'); } catch(e){}
  $('#devSim').value = demoWert();
  $('#demoNeu').addEventListener('click', () => askConfirm('Alle Eingaben in dieser Demo löschen und neu beginnen?', 'Zurücksetzen', demoZuruecksetzen));
`);

// Schlusskontrolle: keine Verbindung zu Firebase, keine echten Zugangsdaten oder Adressen
for (const verboten of [/gstatic|googleapis|firebaseapp|sgso-teamplaner-dcf68|AIza/i, /finanzen\.js/, /mexer|gmail/i]) if (verboten.test(h)) throw new Error('Gehört nicht in die Demo: ' + verboten);
writeFileSync(datei('demo/index.html'), h.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- Automatisch erzeugt mit scripts/demo-bauen.mjs. Änderungen bitte in dev/ vornehmen. -->'));
for (const f of ['kalender-logik.js', 'testdaten.js', 'rem.js']) copyFileSync(datei('dev/' + f), datei('demo/' + f));
console.log('Demo erzeugt: demo/index.html');
