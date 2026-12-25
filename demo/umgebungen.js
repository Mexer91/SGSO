// DEMO: Klickdummy ohne Firebase. Diese Datei enthält bewusst keine Zugangsdaten zur Datenbank.
export const DEMO = { id: 'demo', name: 'DEMO', firebase: null, basis: [], push: false, nurAdmin: true };
export const umgebung = () => DEMO;
export const pfad = (env, ...teile) => teile;
