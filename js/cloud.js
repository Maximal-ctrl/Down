// Schlanker Client für Supabase (Auth, Datenbank per REST, Speicher) – ohne Build und ohne Fremdbibliothek.
import { CLOUD } from './config.js';

const AUTH_KEY = 'down:auth';
export const cloudReady = () => !!(CLOUD.url && CLOUD.anonKey);

let session = null;
try { session = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); } catch { session = null; }

export const currentUser = () => session?.user || null;
export const isLoggedIn = () => !!session?.access_token;

function setSession(s) {
  session = s && s.access_token ? { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600), user: { id: s.user.id, email: s.user.email } } : null;
  if (session) localStorage.setItem(AUTH_KEY, JSON.stringify(session)); else localStorage.removeItem(AUTH_KEY);
  window.dispatchEvent(new Event('down:auth'));
}

export class CloudError extends Error {
  constructor(msg, status = 0, offline = false) { super(msg); this.status = status; this.offline = offline; }
}

const GERMAN = [
  [/invalid login|invalid_credentials|invalid grant/i, 'E-Mail oder Passwort falsch.'],
  [/already registered|already exists|user_already_exists/i, 'Für diese E-Mail gibt es schon ein Konto. Melde dich an.'],
  [/email not confirmed|email_not_confirmed/i, 'Bitte bestätige zuerst deine E-Mail (Link im Postfach).'],
  [/password.*(at least|short|weak)|weak_password/i, 'Passwort zu kurz – mindestens 6 Zeichen.'],
  [/invalid.*email|email_address_invalid|unable to validate email/i, 'Diese E-Mail-Adresse ist ungültig.'],
  [/rate limit|too many/i, 'Zu viele Versuche. Warte kurz und probier es dann nochmal.'],
  [/otp_expired|expired|invalid.*(link|token)/i, 'Der Link ist abgelaufen oder wurde schon benutzt. Fordere einfach einen neuen an.'],
  [/same_password|should be different/i, 'Das neue Passwort muss sich vom alten unterscheiden.'],
  [/code nicht gefunden|not_found|friend code/i, 'Kein Konto mit diesem Code gefunden.'],
];
const german = (m) => (GERMAN.find(([re]) => re.test(m)) || [0, m])[1];

async function raw(path, { method = 'GET', body, headers = {}, auth = true, json = true } = {}) {
  if (!cloudReady()) throw new CloudError('Kein Server eingerichtet.');
  if (!navigator.onLine) throw new CloudError('Offline', 0, true);
  const h = { apikey: CLOUD.anonKey, ...headers };
  if (auth && session) h.Authorization = `Bearer ${session.access_token}`;
  if (body !== undefined && json) h['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(CLOUD.url.replace(/\/$/, '') + path, { method, headers: h, body: body === undefined ? undefined : json ? JSON.stringify(body) : body });
  } catch (e) {
    throw new CloudError('Keine Verbindung zum Server.', 0, true);
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const msg = (data && (data.error_description || data.msg || data.message || data.error_code || data.error)) || `Fehler ${res.status}`;
    throw new CloudError(german(String(msg)), res.status);
  }
  return data;
}

/** Zugriffstoken rechtzeitig erneuern */
async function ensureFresh() {
  if (!session) throw new CloudError('Nicht angemeldet.', 401);
  if (session.expires_at - 60 > Date.now() / 1000) return;
  try {
    const s = await raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token }, auth: false });
    setSession(s);
  } catch (e) {
    if (e.status === 400 || e.status === 401) { setSession(null); throw new CloudError('Sitzung abgelaufen – bitte neu anmelden.', 401); }
    throw e;
  }
}

export async function api(path, opts = {}) {
  await ensureFresh();
  try { return await raw(path, opts); } catch (e) {
    if (e.status === 401 && session) { session.expires_at = 0; await ensureFresh(); return raw(path, opts); }
    throw e;
  }
}

/* ---------- Konto ---------- */
/** Hierher führen Bestätigungs- und Passwort-Links zurück (muss in Supabase unter Redirect URLs stehen) */
const backHere = () => encodeURIComponent(location.origin + location.pathname);

export async function signUp(email, password) {
  const d = await raw(`/auth/v1/signup?redirect_to=${backHere()}`, { method: 'POST', body: { email, password }, auth: false });
  if (d?.access_token) { setSession(d); return { confirmed: true }; }
  return { confirmed: false };
}
export async function signIn(email, password) {
  const d = await raw('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password }, auth: false });
  setSession(d);
}
export async function signOut() {
  try { if (session && navigator.onLine) await raw('/auth/v1/logout', { method: 'POST' }); } catch { /* egal */ }
  setSession(null);
}
export async function resetPassword(email) {
  await raw(`/auth/v1/recover?redirect_to=${backHere()}`, { method: 'POST', body: { email }, auth: false });
}

/** Neues Passwort setzen (nach dem Link aus „Passwort vergessen“) */
export async function updatePassword(password) {
  await api('/auth/v1/user', { method: 'PUT', body: { password } });
}

/**
 * Rückkehr aus einer Supabase-Mail (#access_token=…&type=signup|recovery oder #error=…).
 * Räumt die Adresse sofort auf (vor dem Router) und meldet sich danach im Hintergrund an.
 * @returns {null | Promise<{type:string}|{error:string}>}
 */
export function takeAuthRedirect() {
  const h = location.hash;
  if (!/access_token=|error_code=|error_description=/.test(h)) return null;
  const q = new URLSearchParams(h.replace(/^#\/?/, ''));
  history.replaceState(null, '', location.pathname + location.search + '#/home');
  return (async () => {
    if (q.get('error') || q.get('error_code')) return { error: german(q.get('error_code') || q.get('error_description') || q.get('error')) };
    if (!cloudReady()) return { error: 'Kein Server eingerichtet.' };
    const tok = { access_token: q.get('access_token'), refresh_token: q.get('refresh_token'), expires_in: +q.get('expires_in') || 3600, expires_at: +q.get('expires_at') || 0 };
    try {
      const user = await raw('/auth/v1/user', { auth: false, headers: { Authorization: `Bearer ${tok.access_token}` } });
      setSession({ ...tok, expires_at: tok.expires_at || undefined, user });
      return { type: q.get('type') || 'signup' };
    } catch (e) { return { error: e.message }; }
  })();
}

/* ---------- Datenbank ---------- */
export const rest = (table, query = '', opts = {}) => api(`/rest/v1/${table}${query ? '?' + query : ''}`, opts);
export const rpc = (fn, args = {}) => api(`/rest/v1/rpc/${fn}`, { method: 'POST', body: args });
/** RPC, die auch ohne Konto geht (z. B. Push-Abo speichern) */
export const rpcAny = (fn, args = {}) => (session ? api : raw)(`/rest/v1/rpc/${fn}`, { method: 'POST', body: args, ...(session ? {} : { auth: false }) });

/* ---------- Fotos ---------- */
export async function uploadPhoto(path, blob) {
  return api(`/storage/v1/object/photos/${path}`, { method: 'POST', body: blob, json: false, headers: { 'Content-Type': 'image/jpeg', 'x-upsert': 'true', 'cache-control': '31536000' } });
}
export async function downloadPhoto(path) {
  const d = await api(`/storage/v1/object/sign/photos/${path}`, { method: 'POST', body: { expiresIn: 600 } });
  const url = CLOUD.url.replace(/\/$/, '') + '/storage/v1' + (d.signedURL || d.signedUrl);
  const res = await fetch(url);
  if (!res.ok) throw new CloudError('Foto nicht gefunden', res.status);
  return res.blob();
}
export async function deletePhoto(path) {
  return api('/storage/v1/object/photos', { method: 'DELETE', body: { prefixes: [path] } });
}
