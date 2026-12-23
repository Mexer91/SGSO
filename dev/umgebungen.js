// Umgebungen der App. Welche gilt, entscheidet allein die Adresse – der Programmcode ist überall derselbe.
//   DEV   …/SGSO/dev/   eigener Datenbereich „umgebungen/dev/…“, nur für Admins, hier wird entwickelt
//   QA    …/SGSO/       Abnahme mit den aktuellen Vereinsdaten und den echten Rollen
//   PROD  noch nicht festgelegt: später eigenes Firebase-Projekt und eigene Adresse
const SGSO_TEAMPLANER = {
  apiKey: "AIzaSyB3Ofoi0ZJqhkTjbbbQ_ehh94D3WckjuS8",
  authDomain: "sgso-teamplaner-dcf68.firebaseapp.com",
  projectId: "sgso-teamplaner-dcf68",
  storageBucket: "sgso-teamplaner-dcf68.firebasestorage.app",
  messagingSenderId: "962812663769",
  appId: "1:962812663769:web:beb11c4f529e26e2d02bc8"
};
export const UMGEBUNGEN = {
  dev: { id: 'dev', name: 'DEV', firebase: SGSO_TEAMPLANER, basis: ['umgebungen', 'dev'], push: false, nurAdmin: true },
  qa: { id: 'qa', name: 'QA', firebase: SGSO_TEAMPLANER, basis: [], push: true, nurAdmin: false },
  prod: null,
};
/** Lokal und unter /dev/ gilt immer DEV, damit beim Entwickeln nie echte Daten verändert werden. */
export function umgebung(ort) {
  const lokal = /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(ort.hostname);
  return lokal || /\/dev(\/|$)/.test(ort.pathname) ? UMGEBUNGEN.dev : UMGEBUNGEN.qa;
}
/** Speicherpfad einer Sammlung oder eines Dokuments in dieser Umgebung. */
export const pfad = (env, ...teile) => [...env.basis, ...teile];
