# SGSO Teamplaner

Ersatz für SpielerPlus zur Mannschaftsverwaltung der SGSO (Männer, Alte Herren, A-, B-, C-Jugend).

## Umgebungen
| Umgebung | Adresse | Daten | Zugang |
| --- | --- | --- | --- |
| **DEV** | https://mexer91.github.io/SGSO/dev/ | eigener Bereich `umgebungen/dev/…` in Firestore, Kopie aus QA und Testdaten | nur Admins |
| **QA** | https://mexer91.github.io/SGSO/ | aktuelle Vereinsdaten | alle freigeschalteten Personen |
| **PROD** | noch nicht festgelegt | später eigenes Firebase-Projekt | – |

- **Welche Umgebung gilt**, entscheidet allein die Adresse (`umgebungen.js`). Lokal gestartet ist es immer DEV.
- **DEV freischalten (einmalig):** `firestore.rules` in Firebase → Firestore Database → Regeln veröffentlichen, `/SGSO/dev/` öffnen, anmelden, Mehr → Dev-Umgebung → „Daten aus QA holen“.
- **Testdaten** gibt es nur in DEV (Mehr → Dev-Umgebung). Dort lässt sich auch die Ansicht als Trainer, Betreuer, Helfer oder Spieler nachstellen. Ob die Firestore-Regeln greifen, wird in QA geprüft.
- **Mitteilungen** verschickt nur QA. Finanzdaten werden nicht nach DEV kopiert.
- **Ablauf:** in `dev/` ändern → in DEV prüfen → `node scripts/bereitstellen.mjs qa` → committen und nach `main` pushen → in QA abnehmen.
- **PROD später:** eigenes Firebase-Projekt anlegen, in `umgebungen.js` unter `prod` eintragen, Regeln veröffentlichen, Daten aus QA übernehmen. DEV und QA teilen sich bis dahin das Gratis-Kontingent.

## Demo (Klickdummy)
Öffentlich zum Vorführen: https://sgso-verein.github.io/SGSO/demo/ – ohne Anmeldung, ohne Firebase, nur erfundene Daten. Eingaben bleiben im Browser des Besuchers, nach 7 Tagen oder über „Zurücksetzen“ beginnt die Demo neu. Finanzen, Zugänge und Mitteilungen sind nicht enthalten.

`demo/index.html` nicht von Hand ändern, sondern nach Änderungen in `dev/` neu erzeugen: `npm run demo`. Erfundene Daten stehen in `demo/demo-daten.js`. **Dort niemals echte Namen oder Kontakte eintragen.**

## Funktionen
(Kalender, Veranstaltungen, Rahmentermine und „Vereinskalender übernehmen“ sind zunächst nur in DEV.)
- **Spielerliste:** Vorname, Name, Geburtstag, mehrere Mannschaften, Telefon, E-Mail, Rolle, Rückennummer, Erziehungsberechtigte, CSV-Import aus Excel
- **Jahrgangsprüfung:** Warnung bei falschem Jahrgang, Hinweis „spielt hoch“ (Saisonwechsel 1.7.)
- **Termine:** Training, Spiele, Sonstiges – manuell, als Trainingsserie oder per Import, mehreren Mannschaften zuordenbar; automatische Treffzeit
- **Kalender:** Monatsansicht unter Termine → „Kalender“, farbig nach Gruppe, Filter nach Mannschaft, Veranstaltungen und Rahmenterminen
- **Veranstaltungen und Rahmentermine:** Vereinstermine ohne Mannschaft, auch mehrtägig und als „Vorschlag“ markierbar. Anlegen nur Admin. Veranstaltungen sehen alle, Rahmentermine zeigt die App nur Admins, Trainern und Betreuern
- **Vereinskalender übernehmen** (Mehr, nur Admin): Tabelle als CSV einlesen, Vorschau prüfen, übernehmen. Erneutes Einlesen übernimmt nur Neues und Geändertes. **Die CSV nicht ins GitHub-Repo legen**, es ist öffentlich.
- **fussball.de-Import:** kopierten Spielplan einfügen oder .ics-Datei laden; erkennt Duplikate und Spielverlegungen
- **Persönliche Ansicht „Meine“:** jeder sieht nur die Termine seiner Mannschaften; persönlicher Link `#p-<id>`
- **Zu-/Absagen, Dienste, Pinnwand, Trainingsbeteiligung, Geburtstage, CSV-Export**
- **Rollen & Aufgaben je Mannschaft:** Trainerteam, Mannschaftsrat und Spieler-Ämter mit Zuständigen, Vertretung und Aufgaben nach Rhythmus (wöchentlich, zum Spieltag, pro Veranstaltung, jährlich). Vorlage „Männermannschaft“ mit 15 Rollen. Der **Mannschaftsrat** folgt dem Vereins-Organigramm: Kapitän (Vorstand/Männertrainer), Spielbetrieb (Sportwart/Spielplan), Finanzen & Sponsoring (Schatzmeister/Sponsoring), Veranstaltungen & Medien (Veranstaltungen/Öffentlichkeitsarbeit), Mitglieder & Nachwuchs (Mitgliedergewinnung/Jugendabteilungsleiter/Weiterbildung). Knopf „Mannschaftsrat nach Organigramm“ stellt bestehende Mannschaften um, zugeordnete Personen bleiben erhalten. Gespeichert im Mannschafts-Dokument (`teams/{id}.aemter`), daher keine neuen Firestore-Regeln nötig.
- **Spieltagsdienste verteilen:** teilt bei kommenden Heimspielen ohne Dienste je 2 Spieler im Wechsel ein (Abkreiden & Platzaufbau, Bälle & Trikots, Schiri & Gäste, Abbau & Kabine); wer am wenigsten dran war, kommt zuerst
- **„Meine Aufgaben“** (Mehr): eigene Rollen mit Aufgaben und die nächsten eigenen Dienste

- **Finanzen** (Mehr → Finanzen, nur Admin, Schatzmeister, Kassenprüfer): siehe unten

## Finanzen
- **Verein und Jahr:** Bis 2027 führt der FSV Oberwiera die Bücher, ab 2028 die SGSO als weiterführender Verein. Der FSV bleibt danach für Restbuchungen wählbar. Das Umstellungsjahr steht in `finanzen.js` als `SGSO_AB`.
- **Belege:** PDF, Foto oder E-Rechnung (XML) hochladen. Aus PDF und XML liest die App Betrag, Datum, Fälligkeit, Rechnungsnummer und IBAN vor. Fotos werden verkleinert, dort sind die Angaben einzutippen. Doppelte Dateien werden erkannt. Höchstens 8 MB je Datei.
- **Zahlungen:** von Hand erfassen oder den Kontoauszug als CSV aus dem Online-Banking einlesen. Offene Rechnungen werden dabei als bezahlt markiert, bereits Eingelesenes übersprungen. Die App überweist nichts.
- **Steuer:** Einnahmen und Ausgaben nach den vier Bereichen, Ampel zu Freigrenzen und Pauschalen je Person, Drei-Jahres-Übersicht für KSt 1 und Anlage Gem, Steuermappe zum Drucken, Buchungen als CSV, Belege als ZIP. Übermittelt wird in Mein ELSTER. Die App ist eine Rechenhilfe, keine Steuerberatung und keine zertifizierte Buchhaltung.
- **Jahresabschluss:** sperrt Buchungen und Belege eines Jahres in den Firestore-Regeln, nur ein Admin kann wieder öffnen. Jede Änderung steht im Änderungsprotokoll.
- **Speicher:** Belege liegen in Teilen in Firestore (`findocs/{id}/teile`), weil Firebase Storage den kostenpflichtigen Blaze-Tarif verlangt. Sie teilen sich 1 GiB Gratis-Speicher mit den übrigen Daten. Regelmäßig das ZIP als Sicherung herunterladen.
- **Grenzwerte** stehen in `finanz-logik.js` unter `grenzen()` (Stand 2026) und sind bei Gesetzesänderungen anzupassen.
- **Freischalten:** 1. neue `firestore.rules` in Firebase veröffentlichen, 2. App-Dateien veröffentlichen, 3. Mehr → Zugänge & Rollen → Finanzen: Schatzmeister und Kassenprüfer eintragen.
- **Belege und Kontoauszüge nie ins GitHub-Repo legen**, es ist öffentlich.

## Rollen und Rechte
- **Admin** (ganzer Verein): alles, inkl. Mannschaften anlegen/löschen, Vereinseinstellungen und Zugänge vergeben (Mehr → Zugänge & Rollen).
- **Schatzmeister** und **Kassenprüfer** gelten ebenfalls vereinsweit, aber nur für den Bereich Finanzen (schreiben bzw. nur lesen).
- Alle weiteren Rollen gelten **immer für eine Mannschaft**:
  - **Trainer:** Kader, Termine, Zusagen, Dienste, Rollen & Aufgaben und Mannschaftsdaten der eigenen Mannschaft; sieht deren Kontaktdaten.
  - **Betreuer:** Termine, Zusagen und Dienste der eigenen Mannschaft; sieht deren Kontaktdaten.
  - **Helfer:** sieht Termine und Dienste der Mannschaft.
  - **Spieler / Eltern:** Zugang über „Login-E-Mails“ im Spielerprofil; sehen die Termine ihrer Mannschaften und sagen nur für sich zu/ab.
- Gespeichert in `roles/{email}` als `{admin, finanzen, trainer: [teamIds], betreuer: [teamIds], helfer: [teamIds]}`; die Firestore-Regeln prüfen jede Änderung gegen die Mannschaften der Person.

## Betrieb (Firebase, kostenlos im Spark-Tarif)
`index.html` ist eine einzelne Datei ohne Build-Schritt. Daten, Anmeldung und Rechte laufen über Firebase (Projekt `sgso-teamplaner-dcf68`, Firestore in der EU, Google-Verbund `eur3`).

**Einmalige Einrichtung**
1. Firebase → Firestore Database → **Regeln**: Inhalt von `firestore.rules` einfügen → *Veröffentlichen*.
2. Firebase → Authentication → Anmeldemethode: **Google** und **E-Mail/Passwort** aktivieren.
3. Authentication → Einstellungen → Autorisierte Domains: `mexer91.github.io` eintragen.
4. Authentication → Vorlagen: Sprache **Deutsch** wählen.
5. GitHub → Settings → Pages → Branch `main`, Ordner `/` → App unter `https://mexer91.github.io/SGSO/`.
6. App öffnen, anmelden → **„Als Admin einrichten“** (nur beim allerersten Login möglich).

**Rollen**
- **Admin:** alles, plus Trainer/Admins freischalten (Mehr → Zugänge verwalten)
- **Trainer:** alle Mannschaften bearbeiten, Kontaktdaten sehen, Zu-/Absagen für alle setzen
- **Spieler/Eltern:** Zugang über „Login-E-Mails“ im Spielerprofil; sehen nur Termine ihrer Mannschaften und sagen nur für sich zu/ab

**Gratis-Grenzen (Spark):** 50.000 Lesevorgänge und 20.000 Schreibvorgänge pro Tag, 1 GiB Speicher. Trainer laden Termine der letzten 120 Tage und alle künftigen, Spieler nur die ihrer Mannschaften.

## Termin-Erinnerungen (Push aufs Handy)
Jeder Termin hat einen Erinnerungszeitpunkt. Standard: Spiele am Vortag 18:00 Uhr, Training 3 Stunden vor Beginn, Sonstiges am Vortag 18:00 Uhr (änderbar unter Mehr → Einstellungen). Trainer/Admins können ihn pro Termin im Formular ändern oder abschalten.

Empfänger: alle Login-E-Mails von Spielern **und** Trainern/Betreuern im Kader der Termin-Mannschaften, die auf ihrem Gerät „Erinnerungen aktivieren“ getippt haben. iPhone: App vorher über Safari → Teilen → „Zum Home-Bildschirm“ installieren (iOS 16.4+).

Versand: GitHub Actions (`.github/workflows/erinnerungen.yml`) prüft alle 10 Minuten, was fällig ist, und verschickt über Firebase Cloud Messaging – kostenlos, ohne Blaze-Tarif. Je nach GitHub-Auslastung kommt die Mitteilung einige Minuten nach der eingestellten Zeit.

**Einrichtung**
1. Firebase → Projekteinstellungen → Cloud Messaging → Web-Push-Zertifikate → „Schlüsselpaar generieren“. Den Schlüssel in der App unter Mehr → Einstellungen → „Web-Push-Schlüssel“ eintragen (nur Admin).
2. Firebase → Projekteinstellungen → Dienstkonten → „Neuen privaten Schlüssel generieren“ (JSON-Datei).
3. GitHub → Settings → Secrets and variables → Actions → „New repository secret“: Name `FIREBASE_SERVICE_ACCOUNT`, Inhalt = komplette JSON-Datei. **Diese Datei niemals ins Repo hochladen oder weitergeben.**
4. GitHub → Actions → „Termin-Erinnerungen“ → „Run workflow“ zum Testen.
5. Neue `firestore.rules` in Firebase veröffentlichen.

## Dateien
- `index.html` – Teamplaner (Firebase)
- `finanzen.js`, `finanz-logik.js` – Finanzbereich (Oberfläche und Rechenlogik), Tests mit `npm test`
- `demo/` – Klickdummy, `scripts/demo-bauen.mjs` erzeugt ihn aus `dev/`
- `dev/` – Programmstand der Umgebung DEV, `scripts/bereitstellen.mjs` übernimmt ihn nach QA
- `firestore.rules` – Sicherheitsregeln für Firestore
- `rem.js` – Erinnerungslogik (App und Versand)
- `scripts/send-reminders.mjs`, `.github/workflows/erinnerungen.yml` – Versand der Erinnerungen
- `firebase-messaging-sw.js`, `manifest.webmanifest`, Icons – Push und Installation aufs Handy
- `football_club_app.html` – frühere Version (React)
