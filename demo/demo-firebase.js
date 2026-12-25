// Ersatz für Firebase im Klickdummy: gleiche Funktionen, aber alles bleibt im Browser des Besuchers.
import { demodaten } from './demo-daten.js';
const KEY = 'demo-daten-v1', TAGE = 7;
const kopie = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const heute = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
let db = null;
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.db && Date.now() - s.at < TAGE * 864e5) db = s; } catch (e) {}
if (!db) db = { at: Date.now(), db: demodaten(heute()) };   // nach 7 Tagen frische Termine
let timer = 0;
const sichern = () => { timer = 0; try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} };
const merken = () => { if (!timer) timer = setTimeout(sichern, 100); };
addEventListener('pagehide', () => { if (timer && !weg) sichern(); });
let weg = false;
export function demoZuruecksetzen() {
  weg = true; clearTimeout(timer);
  try { Object.keys(localStorage).filter(k => k.startsWith('demo-')).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  location.replace(location.pathname);
}

const hoerer = new Set(); let laeuft = false;
const melden = () => { merken(); if (laeuft) return; laeuft = true; setTimeout(() => { laeuft = false; [...hoerer].forEach(f => hoerer.has(f) && f()); }, 0); };
const istObj = x => x && typeof x === 'object' && !Array.isArray(x) && !x.__op;
const wert = (neu, alt) => neu && neu.__op ? (neu.__op === 'plus' ? [...new Set([...(alt || []), ...neu.x])] : (alt || []).filter(v => !neu.x.includes(v))) : kopie(neu);
const mische = (alt, neu) => { const o = { ...(alt || {}) }; Object.entries(neu).forEach(([k, v]) => { o[k] = istObj(v) ? mische(istObj(o[k]) ? o[k] : {}, v) : wert(v, o[k]); }); return o; };
const setze = (p, d, o) => { db.db[p] = o && o.merge ? mische(db.db[p], d) : mische({}, d); };

export const initializeApp = () => ({});
export const initializeFirestore = () => ({}), persistentLocalCache = () => ({}), persistentMultipleTabManager = () => ({});
export const doc = (ref, ...t) => ({ art: 'doc', p: [ref && ref.p, ...(t.length ? t : [Math.random().toString(36).slice(2)])].filter(Boolean).join('/') });
export const collection = (ref, ...t) => ({ art: 'col', p: t.join('/'), w: [] });
export const where = (feld, op, v) => ({ feld, op, v }), orderBy = () => null, limit = () => null;
export const query = (c, ...w) => ({ ...c, w: w.filter(Boolean) });
export const arrayUnion = (...x) => ({ __op: 'plus', x }), arrayRemove = (...x) => ({ __op: 'minus', x });
export const Bytes = {};
const meta = { fromCache: false };
const docSnap = p => ({ id: p.split('/').pop(), exists: () => p in db.db, data: () => kopie(db.db[p]), metadata: meta });
const passt = (d, { feld, op, v }) => op === '>=' ? d[feld] >= v : op === 'array-contains-any' ? (d[feld] || []).some(x => v.includes(x)) : false;
const colSnap = q => { const n = q.p.split('/').length + 1, l = Object.keys(db.db).filter(k => k.startsWith(q.p + '/') && k.split('/').length === n && q.w.every(w => passt(db.db[k], w))).map(docSnap); return { metadata: meta, size: l.length, forEach: f => l.forEach(f) }; };
export const getDoc = async d => docSnap(d.p), getDocs = async q => colSnap(q);
export const setDoc = async (d, v, o) => { setze(d.p, v, o); melden(); };
export const deleteDoc = async d => { delete db.db[d.p]; melden(); };
export const writeBatch = () => { const ops = []; return { set: (d, v, o) => ops.push(() => setze(d.p, v, o)), delete: d => ops.push(() => { delete db.db[d.p]; }), commit: async () => { ops.forEach(f => f()); melden(); } }; };
export const onSnapshot = (q, a, b) => { const cb = typeof a === 'function' ? a : b, f = () => cb(q.art === 'doc' ? docSnap(q.p) : colSnap(q)); hoerer.add(f); setTimeout(() => hoerer.has(f) && f(), 0); return () => hoerer.delete(f); };

const nutzer = { uid: 'demo', email: 'demo@example.org', emailVerified: true, getIdToken: async () => '' };
export const getAuth = () => ({ currentUser: nutzer }), onAuthStateChanged = (a, f) => { setTimeout(() => f(nutzer), 0); };
export class GoogleAuthProvider {}
const aus = async () => null;
export { aus as signOut, aus as signInWithPopup, aus as signInWithRedirect, aus as getRedirectResult, aus as createUserWithEmailAndPassword, aus as signInWithEmailAndPassword, aus as sendEmailVerification, aus as sendPasswordResetEmail, aus as getToken, aus as deleteToken };
export const getMessaging = () => null, isSupported = async () => false, onMessage = () => {};
