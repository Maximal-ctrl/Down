// Benachrichtigungen: Erinnerung nach 7, 10, 14, 21, 30 … Tagen ohne Training (mit hartem Spruch)
// und „Es gibt ein neues Update“. Im Browser per Web-Push (Server schickt), in der Android-App lokal.
import { state, save } from './store.js';
import { cloudReady, rpcAny } from './cloud.js';
import { toast } from './util.js';

export const APP_VERSION = '5.1.1';
/** Neueste Android-App-Version (download/Down.apk) */
export const APK_LATEST = 2.1;
/** Direkter Download über GitHub – öffnet sich auch aus alten App-Versionen im Browser */
export const APK_DIRECT = 'https://raw.githubusercontent.com/Maximal-ctrl/Down/main/download/Down.apk';
export const VAPID_PUBLIC = 'BOIHql-w27elKQIvG01XFfYPzgh1KhOEabzM59N_00_sR9HmpbH7ta-s48qpi_-6_8BxfJ86bKQZNavk4ADsOLc';

const A = () => window.DownAndroid;
const nativeOK = () => !!A()?.setNotify;
export const inApp = () => !!A();
export const appVersion = () => { try { return parseFloat(A()?.version?.() || '0') || 0; } catch { return 0; } };
/** Android-App zu alt (ohne Benachrichtigungen) */
export const appOutdated = () => inApp() && appVersion() < APK_LATEST;
export const needsAppUpdate = () => inApp() && !nativeOK();
/** Android: Erlaubnis da? (null = unbekannt / nicht Android) */
export const nativeAllowed = () => { try { return A()?.notifyAllowed ? !!A().notifyAllowed() : null; } catch { return null; } };
export const openNotifySettings = () => A()?.openNotifySettings?.();
export const webPushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const notifySupported = () => nativeOK() || (!inApp() && webPushOK() && cloudReady());
export const notifyOn = () => !!state.settings.notify;

const lastWorkout = () => state.workouts.reduce((m, w) => Math.max(m, w.start || 0), 0);
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const key = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };

async function subscription(create) {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub && create) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key(VAPID_PUBLIC) });
  return sub;
}

async function savePush(sub) {
  const j = sub.toJSON();
  const lw = lastWorkout();
  await rpcAny('save_push', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_last_workout: lw ? new Date(lw).toISOString() : null, p_version: APP_VERSION });
  state.settings.notifyLW = lw; state.settings.notifyAt = Date.now();
  save(true);
}

/** Einschalten (nach Tipp) – true bei Erfolg */
export async function enableNotify() {
  if (nativeOK()) {
    const ok = A().setNotify(true);
    if (ok === false) { toast('Erlaube Benachrichtigungen in den Android-Einstellungen'); return false; }
    A().setLastWorkout?.(lastWorkout());
    state.settings.notify = true; save(true);
    if (nativeAllowed() === false) toast('Tippe im Android-Dialog auf „Zulassen“');
    return true;
  }
  if (!webPushOK()) { toast(/iphone|ipad/i.test(navigator.userAgent) ? 'Auf dem iPhone: Down erst zum Home-Bildschirm hinzufügen' : 'Dieser Browser kann keine Benachrichtigungen'); return false; }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') { toast('Benachrichtigungen sind im Browser blockiert'); return false; }
  try {
    const sub = await subscription(true);
    await savePush(sub);
    state.settings.notify = true; save(true);
    return true;
  } catch (e) {
    toast(e.status === 404 ? 'Server-Update nötig (schema.sql)' : 'Einschalten fehlgeschlagen – bist du online?');
    return false;
  }
}

export async function disableNotify() {
  state.settings.notify = false; save(true);
  if (nativeOK()) { A().setNotify(false); return; }
  try {
    const sub = await subscription(false);
    if (sub) { const ep = sub.endpoint; await sub.unsubscribe(); await rpcAny('delete_push', { p_endpoint: ep }).catch(() => {}); }
  } catch { /* egal */ }
}

export async function testNotify() {
  const title = 'Down', body = 'So sieht eine Erinnerung aus. Und jetzt: ab ins Gym.';
  if (nativeOK() && A().testNotify) {
    const ok = A().testNotify(title, body);
    if (ok === false) toast('Benachrichtigungen sind für Down blockiert – erlaube sie in den Einstellungen', { action: 'Öffnen', onAction: openNotifySettings });
    return;
  }
  try { const reg = await navigator.serviceWorker.ready; await reg.showNotification(title, { body, icon: 'icons/icon-192.png', tag: 'test' }); }
  catch { toast('Test fehlgeschlagen'); }
}

/** Beim Start und nach jedem Speichern: letztes Training an den Server bzw. die App melden */
let t = null;
function syncLast() {
  if (!notifyOn()) return;
  const lw = lastWorkout();
  if (nativeOK()) { A().setLastWorkout?.(lw); return; }
  if (!webPushOK() || !navigator.onLine) return;
  // nur wenn sich das letzte Training geändert hat – oder einmal pro Woche als Lebenszeichen
  if (lw === state.settings.notifyLW && Date.now() - (state.settings.notifyAt || 0) < 7 * 864e5) return;
  clearTimeout(t);
  t = setTimeout(async () => {
    try { const sub = await subscription(false); if (sub && Notification.permission === 'granted') await savePush(sub); } catch { /* nächstes Mal */ }
  }, 3000);
}

export function initNotify() {
  window.addEventListener('down:saved', syncLast);
  window.addEventListener('online', syncLast);
  setTimeout(syncLast, 4000);
}
