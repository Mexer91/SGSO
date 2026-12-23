// Übernimmt den geprüften Stand aus DEV (Ordner dev/) nach QA (Hauptordner).
// Aufruf: node scripts/bereitstellen.mjs qa   – danach committen und nach main pushen.
import { copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const ziel = process.argv[2];
if (ziel === 'prod') { console.error('PROD ist noch nicht festgelegt. Erst Firebase-Projekt und Adresse in dev/umgebungen.js eintragen.'); process.exit(1); }
if (ziel !== 'qa') { console.error('Aufruf: node scripts/bereitstellen.mjs qa'); process.exit(1); }
const wurzel = new URL('../', import.meta.url);
execFileSync('npm', ['test'], { cwd: wurzel, stdio: 'inherit' });   // bricht bei Fehlern ab
// Manifest, Icons und Service Worker gehören zur Umgebung und werden nicht kopiert.
const dateien = ['index.html', 'umgebungen.js', 'kalender-logik.js', 'testdaten.js', 'finanzen.js', 'finanz-logik.js', 'rem.js'];
dateien.forEach(f => copyFileSync(new URL('dev/' + f, wurzel), new URL(f, wurzel)));
console.log('Nach QA übernommen: ' + dateien.join(', '));
