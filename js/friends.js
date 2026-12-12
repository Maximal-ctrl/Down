// Freunde ohne Server: jeder teilt einen kompakten Stand-Code (Link). Alles bleibt auf dem Gerät.
import { state, save } from './store.js';
import { getExercise } from './exercises.js';
import { sortedWorkouts, workoutStats, weekCounts, weekStart, streak, records } from './stats.js';
import { esc, icon, fmt, fmtVol, relDay, dayDiff, toast, openSheet, confirmDialog, promptDialog, avatarHTML, myAvatar } from './util.js';
import { go, refresh } from './nav.js';
import { cloudReady, isLoggedIn, rpc } from './cloud.js';
import { cloud, syncNow, statusText } from './sync.js';
import { postCard, showPhotos } from './posts.js';

const LIFTS = [['bench-bb', 'Bankdrücken'], ['squat', 'Kniebeuge'], ['deadlift', 'Kreuzheben'], ['ohp', 'Schulterdrücken']];
const LB = 2.20462;
const toKg = (v, u) => (u === 'lbs' ? v / LB : v);
const fromKg = (v) => (state.settings.unit === 'lbs' ? v * LB : v);

/* ---------- Kodierung ---------- */
const b64u = {
  enc(str) { const bytes = new TextEncoder().encode(str); let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  dec(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const bin = atob(s); return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))); },
};

export function mySnapshot() {
  const s = state.settings, now = Date.now(), ws = weekStart(now), counts = weekCounts(), u = s.unit;
  const wk = Array.from({ length: 8 }, (_, i) => { const d = new Date(ws); d.setDate(d.getDate() - 7 * (7 - i)); return counts.get(d.getTime()) || 0; });
  const all = sortedWorkouts();
  const vol30 = all.filter((w) => now - w.start < 30 * 864e5).reduce((a, w) => a + toKg(workoutStats(w).vol, u), 0);
  const prs = [];
  for (const w of all) {
    for (const p of w.prs || []) if (prs.length < 5 && !prs.some((x) => x[0] === p.exId)) prs.push([p.exId, getExercise(p.exId).name, p.label, p.value, w.start]);
    if (prs.length >= 5) break;
  }
  const lifts = LIFTS.map(([id]) => Math.round(toKg(records(id).maxE || 0, u) * 10) / 10);
  const last = all[0];
  return {
    v: 1, i: s.uid, n: s.name || 'Athlet', t: now, g: s.weeklyGoal,
    w: wk, s: streak(), c: all.length, m: Math.round(vol30),
    p: prs, l: lifts, lw: last ? [last.name, last.start, Math.round((last.end || last.start) - last.start) / 6e4 | 0] : null,
  };
}

export const encode = (snap) => b64u.enc(JSON.stringify(snap));
export function decode(code) {
  const m = String(code).trim().match(/(?:friends\/add\/)?([A-Za-z0-9_-]{20,})\s*$/);
  if (!m) throw new Error('Kein gültiger Code');
  const d = JSON.parse(b64u.dec(m[1]));
  if (!d || d.v !== 1 || !d.i || !Array.isArray(d.w)) throw new Error('Kein gültiger Code');
  return d;
}
export const myLink = () => `${location.origin}${location.pathname}#/friends/add/${encode(mySnapshot())}`;

/* ---------- Abgeleitete Werte ---------- */
function thisWeek(d) { return weekStart(d.t) === weekStart(Date.now()) ? d.w[7] || 0 : 0; }
/** Avatar eines Eintrags: eigenes Bild, sonst Bild aus dem Konto-Stand des Freundes */
const ava = (r) => avatarHTML(r.name, r.me ? myAvatar() : r.d?.a);

export function addFriend(code) {
  let d;
  try { d = decode(code); } catch (e) { toast(e.message); return false; }
  if (d.i === state.settings.uid) { toast('Das ist dein eigener Code'); return false; }
  const ex = state.friends.find((f) => f.id === d.i);
  if (ex) {
    if (d.t <= ex.data.t) { toast(`${d.n}: Stand ist schon aktuell`); return false; }
    Object.assign(ex, { name: d.n, data: d, updatedAt: Date.now() });
    toast(`${d.n} aktualisiert`);
  } else {
    state.friends.push({ id: d.i, name: d.n, data: d, addedAt: Date.now(), updatedAt: Date.now() });
    toast(`${d.n} ist jetzt dabei`);
  }
  save(true);
  return true;
}

async function shareMine(text = 'Mein Trainingsstand in Down. Tipp den Link, um mich hinzuzufügen oder zu aktualisieren:') {
  const url = myLink();
  if (navigator.share) {
    try { await navigator.share({ title: 'Down', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link kopiert'); }
  catch { openSheet(`<div class="dlg"><h3>Dein Code</h3><p>Kopiere den Link und schick ihn deinen Freunden.</p><div class="code-box">${esc(url)}</div><button class="btn btn-soft wide" data-close>Fertig</button></div>`); }
}

/* ---------- Ansicht ---------- */
/** Alle Freunde: per Konto (Server) und per Link (lokal), ohne Doppelte */
function allFriends() {
  const out = [];
  const seen = new Set();
  if (isLoggedIn()) {
    for (const f of cloud.friends || []) {
      if (!f.snapshot) continue;
      out.push({ id: f.id, name: f.name || f.snapshot.n, d: f.snapshot, cloud: true });
      seen.add(f.snapshot.i);
    }
  }
  for (const f of state.friends) if (!seen.has(f.id)) out.push({ id: f.id, name: f.name, d: f.data, cloud: false });
  return out;
}

function rows() {
  const me = mySnapshot();
  const list = [{ me: true, id: me.i, name: me.n, d: me }, ...allFriends()];
  return list.map((r) => ({ ...r, wk: thisWeek(r.d) })).sort((a, b) => b.wk - a.wk || b.d.s - a.d.s || b.d.m - a.d.m);
}

function feed() {
  const items = [];
  for (const f of allFriends()) {
    const d = f.d;
    for (const [, name, label, value, ts] of d.p || []) items.push({ ts, f, html: `<b>${esc(f.name)}</b> hat einen Rekord gebrochen<small>${esc(name)} · ${esc(label)}</small><span class="accent">${esc(value)}</span>` });
    if (d.lw && !f.cloud) items.push({ ts: d.lw[1], f, html: `<b>${esc(f.name)}</b> hat trainiert<small>${esc(d.lw[0])}${d.lw[2] ? ` · ${d.lw[2]} min` : ''}</small>` });
  }
  return items.filter((x) => dayDiff(x.ts) <= 21).sort((a, b) => b.ts - a.ts).slice(0, 12);
}

function cloudPosts() {
  if (!isLoggedIn()) return '';
  const ps = (cloud.feed || []).slice(0, 30);
  if (!ps.length) return '';
  return `<h2 class="sec">Posts</h2>${ps.map((p) => postCard({ id: p.id, photo: !!p.photo, text: p.text, stats: p.stats }, { name: p.name, ava: (cloud.friends || []).find((f) => f.id === p.user_id)?.snapshot?.a, key: 'f:' + p.id, own: false, ts: Date.parse(p.created_at) })).join('')}`;
}

export const friendsView = {
  render() {
    const lb = rows();
    const fd = feed();
    const n = lb.length - 1;
    const acc = cloudReady() && isLoggedIn();
    const head = acc
      ? `<section class="card fr-me"><div><small>Dein Freundescode</small><b class="fr-code">${esc(cloud.me?.code || '········')}</b><small>${esc(statusText())}</small></div>
          <button class="icon-btn" data-act="copy-code" aria-label="Code kopieren">${icon('copy')}</button></section>
        <div class="row2 tight" style="margin-bottom:12px">
          <button class="btn btn-primary" data-act="add-code">${icon('plus')} Freund hinzufügen</button>
          <button class="btn btn-soft" data-act="share-code">${icon('share')} Code teilen</button>
        </div>`
      : `<section class="card fr-me"><div><b>Dein Stand als Link</b><small>${cloudReady() ? 'Mit Konto geht es einfacher: Code eingeben, fertig – Posts und Stand kommen automatisch.' : 'Schick ihn Freunden – sie sehen deinen Stand, du ihren, sobald sie ihren zurückschicken.'}</small></div></section>
        ${cloudReady() ? `<button class="btn btn-primary wide" data-act="login" style="margin-bottom:10px">${icon('user')} Anmelden / Konto erstellen</button>` : ''}
        <div class="row2 tight" style="margin-bottom:12px">
          <button class="btn ${cloudReady() ? 'btn-soft' : 'btn-primary'}" data-act="share">${icon('share')} Teilen</button>
          <button class="btn btn-soft" data-act="paste">${icon('plus')} Code einfügen</button>
        </div>`;
    return `<h1 class="title">Freunde</h1>
    ${head}
    <h2 class="sec">Rangliste · Woche</h2>
    <div class="list">${lb.map((r, i) => `<button class="lb-row ${r.me ? 'me' : ''}" ${r.me ? '' : `data-act="friend" data-id="${esc(r.id)}"`}>
      <i class="rk">${i + 1}</i>${ava(r)}
      <span><b>${esc(r.name)}${r.me ? ' (du)' : ''}</b><small>${r.d.s ? `${r.d.s} Wo. Serie · ` : ''}${r.me ? 'jetzt' : 'Stand ' + relDay(r.d.t).toLowerCase()}</small></span>
      <b>${r.wk}<small>/${r.d.g || 3}</small></b></button>`).join('')}</div>
    ${n ? '' : `<div class="empty small">${icon('user')}<p>Noch keine Freunde. ${acc ? 'Gib den Code eines Freundes ein oder teile deinen.' : 'Teile deinen Code – wer seinen zurückschickt, landet hier.'}</p></div>`}

    ${cloudPosts()}

    ${fd.length ? `<h2 class="sec">Rekorde</h2><div class="list">${fd.map((x) => `<button class="feed-item" data-act="friend" data-id="${esc(x.f.id)}">${ava(x.f)}<div>${x.html}<small>${relDay(x.ts)}</small></div></button>`).join('')}</div>` : ''}

    <p class="fine center" style="margin-top:22px">${acc ? 'Offline? Kein Problem – Down zeigt den letzten Stand und lädt nach, sobald du online bist.' : 'Ohne Konto: Stände kommen nur über geteilte Links.'}</p>`;
  },
  mount(root, code) {
    showPhotos(root);
    this._h = () => refresh();
    window.addEventListener('down:cloud', this._h);
    // Freunde-Tab geöffnet → Stand & Feed auffrischen, wenn älter als 5 s
    if (isLoggedIn() && navigator.onLine && Date.now() - (cloud.at || 0) > 5e3) syncNow({ friends: true });
    if (code) setTimeout(() => { addFriend(code); go('/friends', true); }, 0);
  },
  unmount() { window.removeEventListener('down:cloud', this._h); },
  actions: {
    share: () => shareMine(),
    login: async () => { const { authSheet } = await import('./views.js'); authSheet(); },
    'copy-code': async () => { try { await navigator.clipboard.writeText(cloud.me?.code || ''); toast('Code kopiert'); } catch { toast(cloud.me?.code || ''); } },
    'share-code': async () => {
      const text = `Trainier mit mir in Down. Mein Freundescode: ${cloud.me?.code}`;
      if (navigator.share) { try { await navigator.share({ title: 'Down', text, url: location.origin + location.pathname }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(text); toast('Text kopiert'); } catch { toast(text); }
    },
    'add-code': async () => {
      const code = await promptDialog('Freundescode eingeben', { placeholder: 'z. B. 7F3K9Q2A', ok: 'Hinzufügen' });
      if (!code) return;
      if (!navigator.onLine) return toast('Freunde hinzufügen geht nur online');
      try { const f = await rpc('add_friend', { friend_code: code.trim() }); toast(`${f.name || 'Freund'} ist jetzt dabei`); await syncNow({ friends: true }); refresh(); }
      catch (e) { toast(e.message); }
    },
    paste: async () => {
      let v = '';
      try { v = (await navigator.clipboard?.readText?.()) || ''; } catch { v = ''; }
      if (!/friends\/add\/|^[A-Za-z0-9_-]{40,}$/.test(v.trim())) v = '';
      const code = await promptDialog('Code oder Link einfügen', { value: v, placeholder: 'https://…#/friends/add/…', ok: 'Hinzufügen', multiline: true });
      if (code && addFriend(code)) refresh();
    },
    friend: (el) => friendSheet(el.dataset.id),
  },
};

function friendSheet(id) {
  const f = allFriends().find((x) => x.id === id);
  if (!f) return;
  const d = f.d, me = mySnapshot(), u = state.settings.unit;
  const cmp = (label, a, b, fmtFn = (x) => fmt(x, 0)) => `<b class="${a > b ? 'win' : ''}">${fmtFn(a)}</b><span>${label}</span><b class="r ${b > a ? 'win' : ''}">${fmtFn(b)}</b>`;
  const max = Math.max(1, ...d.w, ...me.w);
  const bars = (w, cls) => `<div class="fr-bars ${cls}">${w.map((v) => `<i style="height:${(v / max) * 100}%"></i>`).join('')}</div>`;
  const html = `<div class="sh-top"><b class="fr-h">${ava(f)}${esc(f.name)}</b><button class="icon-btn" data-close>${icon('close')}</button></div>
    <p class="fine" style="margin:-8px 0 14px">Stand ${relDay(d.t).toLowerCase()} · ${d.c} Trainings gesamt</p>
    <div class="card"><div class="cmp">
      <b class="muted">Du</b><span></span><b class="r muted">${esc(f.name)}</b>
      ${cmp('Diese Woche', thisWeek(me), thisWeek(d))}
      ${cmp('Serie (Wo.)', me.s, d.s)}
      ${cmp('Volumen 30 T', fromKg(me.m), fromKg(d.m), (x) => fmtVol(x))}
      ${LIFTS.map(([, name], i) => (me.l[i] || d.l?.[i]) ? cmp(name + ' 1RM', fromKg(me.l[i] || 0), fromKg(d.l?.[i] || 0), (x) => (x ? fmt(x, 0) + ' ' + u : '–')) : '').join('')}
    </div></div>
    <div class="card"><div class="cc-head"><b>8 Wochen</b><small>Trainings pro Woche – du (Akzent) gegen ${esc(f.name)}</small></div>
      <div class="fr-cmp">${bars(me.w, 'me')}${bars(d.w, 'them')}</div></div>
    <div class="row2 tight">
      <button class="btn btn-primary" data-act="nudge">${icon('bolt')} Anstupsen</button>
      ${f.cloud ? '' : `<button class="btn btn-soft" data-act="ask">${icon('repeat')} Update</button>`}
    </div>
    <button class="btn btn-ghost wide danger-txt" data-act="remove" style="margin-top:8px">Entfernen</button>`;
  openSheet(html, {
    onAction: async (a, el, close) => {
      if (a === 'nudge') {
        const t = thisWeek(me) > thisWeek(d) ? `${f.name}, ich führe diese Woche ${thisWeek(me)} zu ${thisWeek(d)}. Beweg dich ins Gym.` : `${f.name}, du liegst vorne. Noch. Ich hol dich diese Woche.`;
        shareMine(t);
      }
      if (a === 'ask') shareMine(`${f.name}, schick mir deinen aktuellen Down-Stand. Hier ist meiner:`);
      if (a === 'remove' && await confirmDialog(`${f.name} entfernen?`, 'Mit einem neuen Code ist die Person jederzeit wieder dabei.', 'Entfernen', true)) {
        if (f.cloud) {
          if (!navigator.onLine) return toast('Entfernen geht nur online');
          try { await rpc('remove_friend', { fid: id }); await syncNow({ friends: true }); } catch (e) { return toast(e.message); }
        } else { state.friends = state.friends.filter((x) => x.id !== id); save(true); }
        close(); refresh();
      }
    },
  });
}
