// Offline-first Sync: Down arbeitet immer lokal. Mit Konto werden Änderungen beim nächsten
// Online-Moment per Drei-Wege-Abgleich zusammengeführt (nichts geht verloren, Löschungen bleiben gelöscht).
import { state, save } from './store.js';
import { cloudReady, isLoggedIn, currentUser, rest, rpc, uploadPhoto, downloadPhoto, CloudError } from './cloud.js';
import { getPhoto, putPhoto } from './photos.js';
import { mySnapshot } from './friends.js';
import { myAvatar } from './util.js';

const LISTS = ['workouts', 'routines', 'goals', 'body', 'customExercises', 'posts', 'friends', 'activities', 'habits', 'habitLog', 'journal', 'programs'];
const MAPS = ['settings', 'exPrefs'];
const LOCAL_ONLY = new Set(['onboarded']);
const SYNC_KEY = 'down:sync', CACHE_KEY = 'down:cloud';

const hash = (o) => { const s = JSON.stringify(o) ?? ''; let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h.toString(36); };
const readJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };

export const status = { mode: 'local', at: 0, msg: '' };
let meta = readJSON(SYNC_KEY, {});
export let cloud = readJSON(CACHE_KEY, { me: null, friends: [], feed: [] });

function setStatus(mode, msg = '') {
  Object.assign(status, { mode, msg }, mode === 'ok' ? { at: Date.now() } : {});
  window.dispatchEvent(new Event('down:sync'));
}

/* ---------- Drei-Wege-Abgleich ---------- */
/** Programm auf zwei Geräten weitergeführt: kein geschaffter Tag geht verloren, bei der 100er-Zählung gilt der höhere Stand */
function joinProgress(l, r) {
  const o = { ...l, done: { ...r.done, ...l.done } };
  if (l.tests || r.tests) o.tests = { ...r.tests, ...l.tests };
  if (l.count || r.count) { o.count = { ...r.count }; for (const [k, v] of Object.entries(l.count || {})) o.count[k] = Math.max(+v || 0, +o.count[k] || 0); }
  if (l.ended || r.ended) o.ended = l.ended || r.ended;
  return o;
}
function mergeList(L = [], R = [], base = {}) {
  const lm = new Map(L.map((x) => [x.id, x])), rm = new Map(R.map((x) => [x.id, x]));
  const out = [];
  const ids = [...lm.keys(), ...[...rm.keys()].filter((k) => !lm.has(k))];
  for (const id of ids) {
    const l = lm.get(id), r = rm.get(id), b = base[id];
    if (l && r) {
      const hl = hash(l), hr = hash(r);
      out.push(hl === b ? r : hr === b ? l : l.done && r.done && !Array.isArray(l.done) && typeof l.done === 'object' ? joinProgress(l, r) : l); // beide geändert → dieses Gerät gewinnt
    } else if (l) {
      if (b === undefined || hash(l) !== b) out.push(l); // neu hier oder hier bearbeitet
    } else if (r) {
      if (b === undefined || hash(r) !== b) out.push(r); // neu von anderem Gerät
    }
  }
  return out;
}
function mergeMap(L = {}, R = {}, base = {}) {
  const out = {};
  for (const k of new Set([...Object.keys(L), ...Object.keys(R)])) {
    if (!(k in R)) { if (base[k] === undefined || hash(L[k]) !== base[k]) out[k] = L[k]; continue; }
    if (!(k in L)) { if (base[k] === undefined || hash(R[k]) !== base[k]) out[k] = R[k]; continue; }
    // Erster Abgleich auf diesem Gerät: die Einstellungen aus dem Konto gelten
    out[k] = base[k] === undefined || hash(L[k]) === base[k] ? R[k] : L[k];
  }
  return out;
}
function baseOf(d) {
  const b = {};
  for (const k of LISTS) b[k] = Object.fromEntries((d[k] || []).map((x) => [x.id, hash(x)]));
  for (const k of MAPS) b[k] = Object.fromEntries(Object.entries(d[k] || {}).map(([kk, v]) => [kk, hash(v)]));
  return b;
}
function pick(src) {
  const d = {};
  for (const k of LISTS) d[k] = src[k] || [];
  d.exPrefs = src.exPrefs || {};
  d.settings = Object.fromEntries(Object.entries(src.settings || {}).filter(([k]) => !LOCAL_ONLY.has(k)));
  return d;
}
export function merge(local, remote, base) {
  const m = {};
  for (const k of LISTS) m[k] = mergeList(local[k], remote[k], base[k]);
  for (const k of MAPS) m[k] = mergeMap(local[k], remote[k], base[k]);
  return m;
}

/* ---------- Ablauf ---------- */
let running = null, again = false, applying = false, wantFriends = false;
const FRIENDS_EVERY = 10 * 60 * 1000; // Freunde/Feed höchstens alle 10 min laden (spart Datenvolumen)
/** @param {{friends?: boolean}} o  friends: Freunde & Feed jetzt sofort neu laden */
export function syncNow(o = {}) {
  if (o.friends) wantFriends = true;
  if (running) { again = true; return running; }
  running = run().finally(() => { running = null; if (again) { again = false; syncNow(); } });
  return running;
}

/* Fast live: solange Down offen ist, nur die Versionsnummer im Konto prüfen (winzige Abfrage).
   Erst wenn ein anderes Gerät etwas geändert hat, läuft der normale Abgleich. */
async function peek() {
  if (running || !meta.rev || !cloudReady() || !isLoggedIn() || !navigator.onLine || document.visibilityState !== 'visible') return;
  try {
    const head = await rest('user_data', `select=rev&user_id=eq.${currentUser().id}`);
    if (head?.[0] && head[0].rev !== meta.rev) syncNow();
  } catch { /* der normale Abgleich meldet Fehler */ }
}

async function run() {
  if (!cloudReady()) return setStatus('local');
  if (!isLoggedIn()) return setStatus('local');
  if (!navigator.onLine) return setStatus('offline', 'Offline – wird hochgeladen, sobald du wieder online bist.');
  const me = currentUser();
  if (meta.user !== me.id) meta = { user: me.id, base: null, rev: 0, posts: [] };
  setStatus('syncing');
  try {
    await syncData(me);
    await syncProfileAndPosts(me);
    if (wantFriends || !cloud.at || Date.now() - cloud.at > FRIENDS_EVERY) { wantFriends = false; await pullFriends(me); }
    localStorage.setItem(SYNC_KEY, JSON.stringify(meta));
    setStatus('ok');
  } catch (e) {
    console.warn('Sync', e);
    if (e instanceof CloudError && e.offline) setStatus('offline', 'Offline – wird hochgeladen, sobald du wieder online bist.');
    else setStatus('error', e.message || 'Sync fehlgeschlagen');
  }
}

/* Datenvolumen sparen: erst nur die Versionsnummer abfragen. Ist das Konto unverändert,
   wird nichts heruntergeladen; geänderte lokale Daten werden direkt hochgeladen. */
async function syncData(me) {
  // Kennt diese Version eine Liste, die der letzte Abgleich noch nicht kannte (App-Update), dann einmal vollständig abgleichen
  if (meta.base && meta.rev && LISTS.every((k) => meta.base[k])) {
    const head = await rest('user_data', `select=rev&user_id=eq.${me.id}`);
    if (head?.[0]?.rev === meta.rev) {
      const local = pick(state);
      const h = hash(local);
      if (h === meta.h) return; // nichts geändert – nichts zu tun
      const body = { data: { ...meta.extra, ...local }, rev: meta.rev + 1, updated_at: new Date().toISOString() };
      const res = await rest('user_data', `user_id=eq.${me.id}&rev=eq.${meta.rev}&select=rev`, { method: 'PATCH', body, headers: { Prefer: 'return=representation' } });
      if (res && res.length) { meta.base = baseOf(local); meta.rev = body.rev; meta.h = h; return; }
      // dazwischen hat ein anderes Gerät gespeichert → vollständiger Abgleich
    }
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    const rows = await rest('user_data', `select=data,rev&user_id=eq.${me.id}`);
    const row = rows?.[0];
    const local = pick(state);
    const remote = row ? pick(row.data || {}) : null;
    // Ein Gerät mit älterer App lädt neue Listen nicht mit hoch: „fehlt ganz“ heißt nicht „gelöscht“
    const base = Object.fromEntries(Object.entries(meta.base || {}).filter(([k]) => !row || !LISTS.includes(k) || row.data?.[k] !== undefined));
    // Umgekehrt: Felder einer neueren App unverändert mitführen
    meta.extra = Object.fromEntries(Object.entries(row?.data || {}).filter(([k]) => !LISTS.includes(k) && !MAPS.includes(k)));
    const merged = remote ? merge(local, remote, base) : local;
    // lokal übernehmen
    applying = true;
    for (const k of LISTS) state[k] = merged[k];
    state.exPrefs = merged.exPrefs;
    Object.assign(state.settings, merged.settings);
    save(true);
    applying = false;
    window.dispatchEvent(new Event('down:remote'));
    const changed = !remote || hash(merged) !== hash(remote) || LISTS.some((k) => row.data?.[k] === undefined);
    if (!changed) { meta.base = baseOf(merged); meta.rev = row.rev; meta.h = hash(pick(state)); return; }
    const body = { data: { ...meta.extra, ...merged }, rev: (row?.rev || 0) + 1, updated_at: new Date().toISOString() };
    let res;
    if (!row) res = await rest('user_data', 'select=rev', { method: 'POST', body: { user_id: me.id, ...body }, headers: { Prefer: 'return=representation' } }).catch((e) => (e.status === 409 ? [] : Promise.reject(e)));
    else res = await rest('user_data', `user_id=eq.${me.id}&rev=eq.${row.rev}&select=rev`, { method: 'PATCH', body, headers: { Prefer: 'return=representation' } });
    if (res && res.length) { meta.base = baseOf(merged); meta.rev = body.rev; meta.h = hash(pick(state)); return; }
    // jemand anderes war schneller → neu abgleichen
  }
  throw new CloudError('Sync-Konflikt – versuche es gleich nochmal.');
}

const postRow = (p, uid, v5 = true) => ({ id: p.id, user_id: uid, workout_id: p.workoutId || p.activityId || null, text: p.text || '', photo: p.photo ? `${uid}/${p.id}.jpg` : null, stats: p.stats || null, created_at: new Date(p.ts).toISOString(),
  ...(v5 ? { visibility: p.vis === 'friends' ? 'friends' : 'public', kind: p.kind || 'workout', detail: p.detail || null } : {}) });
/** Server noch ohne 5.0-Spalten (schema.sql nicht neu ausgeführt)? Dann im alten Format weiter – nichts bricht. */
const oldSchema = (e) => e instanceof CloudError && (e.status === 400 || e.status === 404) && /column|schema cache|PGRST204|could not find/i.test(e.message);
const v5 = () => cloud.v5 !== false;

const PROFILE_EVERY = 6 * 60 * 60 * 1000; // Stand für Freunde spätestens alle 6 h auffrischen

async function syncProfileAndPosts(me) {
  // Profil + Stand für Freunde – nur hochladen, wenn sich etwas geändert hat
  const snap = { ...mySnapshot(), a: myAvatar() || null };
  const name = state.settings.name || me.email.split('@')[0];
  const ph = hash([name, { ...snap, t: 0 }, state.settings.publicProfile !== false]);
  if (ph !== meta.ph || !cloud.me?.code || Date.now() - (meta.pt || 0) > PROFILE_EVERY) {
    const body = { id: me.id, name, snapshot: snap, updated_at: new Date().toISOString() };
    const up = (b) => rest('profiles', 'on_conflict=id&select=code,name', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=representation' }, body: b });
    let prof;
    if (v5()) {
      try { prof = await up({ ...body, is_public: state.settings.publicProfile !== false }); } catch (e) { if (!oldSchema(e)) throw e; cloud.v5 = false; }
    }
    if (!prof) prof = await up(body);
    cloud.me = { code: prof?.[0]?.code || cloud.me?.code || '', name: prof?.[0]?.name || name };
    localStorage.setItem(CACHE_KEY, JSON.stringify(cloud));
    meta.ph = ph; meta.pt = Date.now();
  }
  // Fotos hochladen (erst das Bild, dann der Beitrag – Freunde sehen nie ein kaputtes Bild)
  let uploaded = false;
  for (const p of state.posts) {
    if (!p.photo || p.up) continue;
    const blob = await getPhoto('p:' + p.id).catch(() => null);
    if (!blob) continue;
    await uploadPhoto(`${me.id}/${p.id}.jpg`, blob);
    p.up = true; uploaded = true;
  }
  if (uploaded) { applying = true; save(true); applying = false; again = true; } // „hochgeladen“-Markierung gleich mitsyncen
  const posts = state.posts.filter((p) => !p.photo || p.up);
  const psh = hash([v5(), posts.map((p) => postRow(p, me.id))]);
  if (posts.length && psh !== meta.psh) {
    const send = (n) => rest('posts', 'on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: posts.map((p) => postRow(p, me.id, n)) });
    if (v5()) { try { await send(true); } catch (e) { if (!oldSchema(e)) throw e; cloud.v5 = false; await send(false); } } else await send(false);
  }
  const gone = (meta.posts || []).filter((id) => !state.posts.some((p) => p.id === id));
  if (gone.length) await rest('posts', `id=in.(${gone.map(encodeURIComponent).join(',')})&user_id=eq.${me.id}`, { method: 'DELETE' });
  meta.posts = posts.map((p) => p.id);
  meta.psh = psh;
}

async function pullFriends() {
  const friends = await rpc('get_friends');
  const feed = await rpc('friend_feed', { since: new Date(Date.now() - 45 * 864e5).toISOString() });
  let groups = cloud.groups || [];
  try { groups = (await rpc('my_groups')) || []; cloud.v5 = true; } catch (e) { if (e.status === 404) { cloud.v5 = false; groups = []; } else if (!(e instanceof CloudError)) throw e; }
  cloud = { ...cloud, friends: friends || [], feed: feed || [], groups, at: Date.now() };
  localStorage.setItem(CACHE_KEY, JSON.stringify(cloud));
  window.dispatchEvent(new Event('down:cloud'));
}

/** Pfade der Fotos aus Feed, Profilen und Gruppen (Schlüssel 'c:<postId>') */
const photoPaths = new Map();
export function registerPhotos(posts = []) { for (const p of posts) if (p?.photo) photoPaths.set('c:' + p.id, p.photo); }
export const saveCloud = () => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(cloud)); } catch { /* voll */ } };
registerPhotos(cloud.pub?.posts); registerPhotos(cloud.frs?.posts);

/** Foto nachladen, das nicht auf diesem Gerät liegt (Freunde oder eigenes von anderem Gerät) – danach offline verfügbar */
export async function remotePhoto(key) {
  if (!navigator.onLine || !isLoggedIn()) return null;
  let path = photoPaths.get(key) || null;
  if (path) { /* Community-Beitrag */ } else if (key.startsWith('f:')) path = cloud.feed.find((p) => 'f:' + p.id === key)?.photo;
  else if (key.startsWith('p:')) { const p = state.posts.find((x) => 'p:' + x.id === key); if (p?.photo && p.up) path = `${currentUser().id}/${p.id}.jpg`; }
  if (!path) return null;
  const blob = await downloadPhoto(path);
  await putPhoto(key, blob).catch(() => {});
  return URL.createObjectURL(blob);
}

export function clearCloudCache() {
  cloud = { me: null, friends: [], feed: [] };
  photoPaths.clear();
  localStorage.removeItem(CACHE_KEY);
  setStatus('local');
}

/* ---------- Auslöser ---------- */
let t = null;
export function initSync() {
  window.addEventListener('down:saved', () => {
    if (applying || !isLoggedIn()) return;
    clearTimeout(t); t = setTimeout(syncNow, 2000);
  });
  window.addEventListener('online', () => syncNow());
  window.addEventListener('offline', () => isLoggedIn() && setStatus('offline', 'Offline – wird hochgeladen, sobald du wieder online bist.'));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && isLoggedIn()) syncNow(); });
  setInterval(() => isLoggedIn() && navigator.onLine && syncNow(), 5 * 60 * 1000);
  setInterval(peek, 10 * 1000);
  window.addEventListener('down:auth', () => { if (isLoggedIn()) syncNow(); else setStatus('local'); });
  if (isLoggedIn()) syncNow(); else setStatus('local');
}

export function statusText() {
  if (!cloudReady()) return 'Kein Server eingerichtet';
  if (!isLoggedIn()) return 'Nicht angemeldet';
  switch (status.mode) {
    case 'syncing': return 'Synchronisiert …';
    case 'offline': return 'Offline – lädt hoch, sobald du online bist';
    case 'error': return status.msg;
    case 'ok': { const m = Math.round((Date.now() - status.at) / 60000); return m < 1 ? 'Gerade synchronisiert' : `Synchronisiert vor ${m} Min.`; }
    default: return 'Bereit';
  }
}
