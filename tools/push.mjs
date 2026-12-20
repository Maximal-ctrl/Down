// Down – Benachrichtigungen verschicken (läuft in GitHub Actions, nicht im Browser).
//   MODE=daily  → Erinnerung an alle, die seit 7, 10, 14, 21, 30, 45, 60 oder 90 Tagen nicht trainiert haben
//   MODE=habits → Gewohnheits-Erinnerungen (alle 30 Min.): fällig, noch nicht abgehakt, Uhrzeit im aktuellen Halbstunden-Fenster
//   MODE=update → „Es gibt ein neues Update“ an alle, die die aktuelle Version noch nicht gemeldet bekommen haben
// Braucht die GitHub-Secrets SUPABASE_SERVICE_KEY und VAPID_PRIVATE_KEY. Fehlen sie, passiert einfach nichts.
import webpush from 'web-push';
import { readFileSync } from 'node:fs';
import { dueHabits } from './habits-due.mjs';

const URL_ = process.env.SUPABASE_URL || 'https://tvrjtxufxcjjrncheqhl.supabase.co';
const KEY = process.env.SUPABASE_SERVICE_KEY;
// Schlüssel tolerant einlesen: Leerzeichen/Zeilenumbrüche, Anführungszeichen, Standard-Base64 mit „=“
// oder das komplette JSON aus `web-push generate-vapid-keys --json` werden akzeptiert.
const cleanKey = (raw, field) => {
  if (!raw) return raw;
  let v = String(raw).trim();
  if (v.startsWith('{')) { try { v = String(JSON.parse(v)[field] || ''); } catch { /* kein JSON */ } }
  return v.replace(/^["']|["']$/g, '').replace(/\s+/g, '').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const PRIV = cleanKey(process.env.VAPID_PRIVATE_KEY, 'privateKey');
const PUB = cleanKey(process.env.VAPID_PUBLIC_KEY, 'publicKey') || 'BOIHql-w27elKQIvG01XFfYPzgh1KhOEabzM59N_00_sR9HmpbH7ta-s48qpi_-6_8BxfJ86bKQZNavk4ADsOLc';
const MODE = process.env.MODE || 'daily';
const APP = 'https://maximal-ctrl.github.io/Down/';

if (!KEY || !PRIV) { console.log('Secrets fehlen – nichts zu tun.'); process.exit(0); }
try { webpush.setVapidDetails('mailto:noreply@example.com', PUB, PRIV); } catch (e) {
  console.error(`VAPID-Schlüssel ungültig (${e.message}). Privater Schlüssel hat ${PRIV.length} Zeichen, erwartet sind 43 (URL-safe Base64). Bitte das Secret VAPID_PRIVATE_KEY prüfen.`);
  process.exit(1);
}

const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
const db = async (path, opts = {}) => {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json().catch(() => null);
};

// Eigene Sprüche im Stil harter Ausdauer-Mentalität – nach Länge der Pause
export const QUOTES = {
  7: ['7 Tage. Dein Körper hat nicht vergessen, wie es geht. Nur dein Kopf tut so.', 'Eine Woche Pause ist Erholung. Jeder Tag mehr ist eine Ausrede.', 'Die Hantel liegt da, wo du sie gelassen hast. Sie wartet nicht ewig.'],
  10: ['10 Tage. Komfort ist ein leiser Dieb. Hol dir zurück, was er dir nimmt.', 'Niemand kommt, um dich vom Sofa zu holen. Das machst du selbst. Heute.'],
  14: ['Zwei Wochen. Du bist nicht müde – du bist weich geworden. Ändere das heute.', '14 Tage ohne Training. Die Version von dir, die du sein willst, schaut dir gerade zu.', 'Dein Kopf verhandelt seit zwei Wochen. Hör auf zu verhandeln. Zieh die Schuhe an.'],
  21: ['Drei Wochen. Gewohnheiten sterben leise. Rette deine – mit einem einzigen Training.', 'Du hast schon Schwereres geschafft als einen Neustart. Ein Satz reicht für heute.'],
  30: ['30 Tage. Kein Vorwurf, nur Fakten: Es wird nicht leichter, wenn du wartest.', 'Ein Monat. Fang klein an, aber fang an. Heute. Nicht Montag.', 'Der schwerste Satz ist der erste nach einer Pause. Bring ihn hinter dich.'],
  45: ['45 Tage. Du schuldest niemandem etwas – außer dir selbst. Zahl heute die erste Rate.'],
  60: ['Zwei Monate. Leg die Messlatte auf den Boden und steig drüber. Hauptsache Bewegung.'],
  90: ['90 Tage. Der beste Zeitpunkt war vor drei Monaten. Der zweitbeste ist jetzt.'],
};
const LEVELS = Object.keys(QUOTES).map(Number);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

async function send(sub, payload) {
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(payload), { TTL: 60 * 60 * 20 });
    return true;
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) { await db(`push_subs?endpoint=eq.${encodeURIComponent(sub.endpoint)}`, { method: 'DELETE' }); console.log('Abo abgelaufen, gelöscht'); }
    else console.warn('Senden fehlgeschlagen', e.statusCode || e.message);
    return false;
  }
}

const subs = (await db('push_subs?select=*')) || [];
let n = 0;
if (MODE === 'update') {
  const v = JSON.parse(readFileSync(new URL('../version.json', import.meta.url))).version;
  for (const s of subs) {
    if (s.sent_version === v) continue;
    if (await send(s, { title: 'Down ' + v.replace(/\.0$/, ''), body: 'Es gibt ein neues Update – check\'s direkt aus. 🔥', tag: 'update', url: APP })) n++;
    await db(`push_subs?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: 'PATCH', body: JSON.stringify({ sent_version: v }) });
  }
} else if (MODE === 'habits') {
  // Nominaler Lauf: :05 bzw. :35 – verspätete Läufe zählen zum geplanten Fenster
  const H30 = 30 * 6e4, nominal = Math.floor((Date.now() - 5 * 6e4) / H30) * H30 + 5 * 6e4;
  const byUser = new Map();
  for (const s of subs) if (s.user_id) (byUser.get(s.user_id) || byUser.set(s.user_id, []).get(s.user_id)).push(s);
  if (byUser.size) {
    const ids = [...byUser.keys()].map((x) => `"${x}"`).join(',');
    const rows = (await db(`user_data?select=user_id,data&user_id=in.(${ids})`)) || [];
    for (const r of rows) {
      const hs = dueHabits(r.data || {}, nominal - 5 * 6e4);
      if (!hs.length) continue;
      const title = hs.length === 1 ? `${hs[0].icon || '✓'} ${hs[0].name}` : `${hs.length} Gewohnheiten offen`;
      const body = hs.length === 1 ? (hs[0].when ? `${hs[0].when} – kurz abhaken.` : 'Zeit für deine Gewohnheit. Kurz machen, abhaken, fertig.') : hs.map((h) => `${h.icon || '•'} ${h.name}`).join('  ');
      for (const s of byUser.get(r.user_id)) if (await send(s, { title, body, tag: 'habits', url: APP + '#/history/habits' })) n++;
    }
  }
} else {
  const now = Date.now();
  for (const s of subs) {
    if (!s.last_workout) continue;
    const days = Math.floor((now - Date.parse(s.last_workout)) / 864e5);
    const lvl = [...LEVELS].reverse().find((l) => days >= l);
    if (!lvl || lvl <= (s.last_level || 0)) continue;
    if (await send(s, { title: `${days} Tage kein Training`, body: pick(QUOTES[lvl]), tag: 'reminder', url: APP + '#/home' })) n++;
    await db(`push_subs?endpoint=eq.${encodeURIComponent(s.endpoint)}`, { method: 'PATCH', body: JSON.stringify({ last_level: lvl }) });
  }
}
console.log(`${MODE}: ${n} Benachrichtigungen an ${subs.length} Abos`);
