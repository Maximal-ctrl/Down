// Community: öffentlicher Feed, Profile, Freunde und Gruppen.
// Alles läuft über das Konto (Supabase); ohne Konto bleibt das Freunde-per-Link-System.
import { parseJoin } from './program.js';
import { state, save, uid } from './store.js';
import { getExercise, MUSCLES } from './exercises.js';
import { weekStart } from './stats.js';
import { esc, icon, fmt, fmtVol, fmtDur, toast, openSheet, confirmDialog, promptDialog, avatarHTML, myAvatar, eqChip, exThumb, relDay, actionSheet, exUnit, convW, roundW, num } from './util.js';
import { go, refresh, back } from './nav.js';
import { cloudReady, isLoggedIn, currentUser, rpc } from './cloud.js';
import { cloud, syncNow, registerPhotos, saveCloud } from './sync.js';
import { statsLine, funFact, showPhotos, moodOf } from './posts.js';
import { newSet, startWorkout } from './workout.js';
import { friendsPane, addFriend, mySnapshot } from './friends.js';
import { miniBodies } from './minibody.js';

import { QUICK } from './activity.js';
const KIND = { workout: ['Krafttraining', 'dumbbell'], activity: ['Cardio & Sport', 'run'], circuit: ['Zirkel', 'circuit'] };
const kindIcon = (p) => (p.kind === 'activity' && (QUICK.find(([n, id]) => n.toLowerCase() === String(p.stats?.name || '').toLowerCase() || id === p.detail?.exId)?.[2] || (p.detail?.exId === 'x-mobility' ? 'yoga' : ''))) || (KIND[p.kind] || KIND.workout)[1];
const LIFTS = ['Bankdrücken', 'Kniebeuge', 'Kreuzheben', 'Schulterdrücken'];
const fromKg = (v) => (state.settings.unit === 'lbs' ? v * 2.20462 : v);
const meId = () => currentUser()?.id || '';
const online = () => navigator.onLine && isLoggedIn();

export function ago(ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'gerade eben';
  if (m < 60) return `vor ${m} Min.`;
  const h = Math.round(m / 60);
  if (h < 24) return `vor ${h} Std.`;
  const d = Math.round(h / 24);
  if (d < 7) return `vor ${d} ${d === 1 ? 'Tag' : 'Tagen'}`;
  return new Date(ts).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
}

/* ---------- Beitragskarte mit Karussell ---------- */
const users = {}; // id → {name, a, code}
function remember(u = {}) { Object.assign(users, u); }
const avaOf = (id, name) => avatarHTML(name || users[id]?.name || '?', id === meId() ? myAvatar() : users[id]?.a);

/** Muskelverteilung eines Trainings (für den Mini-Körper) */
function muscleWeights(d) {
  const w = {};
  for (const [id, , , n] of d?.ex || []) {
    const ex = getExercise(id);
    if (ex.missing) continue;
    const k = Math.max(1, n || 1);
    w[ex.muscle] = (w[ex.muscle] || 0) + k;
    for (const m of ex.secondary || []) w[m] = (w[m] || 0) + k * 0.35;
  }
  const max = Math.max(0, ...Object.values(w));
  if (max) for (const k in w) w[k] /= max;
  return w;
}

function statTiles(p) {
  const st = p.stats || {}, d = p.detail || {};
  let t;
  if (p.kind === 'activity') t = [st.dist ? [fmt(st.dist, st.dist < 10 ? 2 : 1), 'km'] : null, st.dur ? [fmtDur(st.dur), 'Dauer'] : null, d.pace ? ((m) => (m ? [m[1], `Tempo ${m[2]}`] : [d.pace, 'Tempo']))(/^(\S+)\s*(\/.+)$/.exec(String(d.pace))) : null, d.kcal ? [`${d.kcal}`, 'kcal'] : null];
  else t = [st.dur >= 6e4 ? [fmtDur(st.dur), 'Dauer'] : null, st.vol ? [fmtVol(st.vol, st.u || 'kg'), 'Volumen'] : null, st.rounds ? [String(st.rounds), 'Runden'] : st.sets ? [String(st.sets), 'Sätze'] : null, st.prs ? [String(st.prs), st.prs === 1 ? 'Rekord' : 'Rekorde'] : null];
  t = t.filter(Boolean).slice(0, 4);
  return t.length ? `<div class="fp-stats">${t.map(([v, l]) => `<div><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join('')}</div>` : '';
}

function exPreview(p) {
  const d = p.detail || {};
  const list = (d.ex || []).slice(0, 4);
  if (!list.length) return '';
  const rest = (d.ex.length - list.length) + (d.more || 0);
  const rows = list.map(([id, name, eq, n, best]) => {
    const ex = getExercise(id);
    const nm = ex.missing ? name : ex.name;
    return `<li>${exThumb(ex.missing ? { name: nm, muscle: 'ganzkoerper' } : ex)}<span><b>${esc(nm)}</b><small>${n ? `${n} ${n === 1 ? 'Satz' : 'Sätze'}` : esc(eq || '')}${best ? ` · <em>${esc(best)}</em>` : ''}</small></span></li>`;
  }).join('');
  return `<div class="fp-body"><ul class="fp-exl">${rows}${rest > 0 ? `<li class="more">+ ${rest} weitere</li>` : ''}</ul><div class="fp-mus">${miniBodies(muscleWeights(d))}</div></div>`;
}

/**
 * Beitrag aus dem Feed (Server-Format)
 * @param p {id,user_id,name,text,photo,stats,detail,kind,visibility,created_at,likes,liked,friend}
 */
export function feedCard(p, { head = true, add = true, fresh = false } = {}) {
  const mine = p.user_id === meId();
  const key = mine ? 'p:' + p.id : 'c:' + p.id;
  const ff = funFact(p.stats, p.detail);
  const [label] = KIND[p.kind] || KIND.workout, kic = kindIcon(p);
  const name = p.name || users[p.user_id]?.name || 'Athlet';
  const canAdd = !mine && !p.friend && head && add;
  const mood = moodOf(p.stats?.mood);
  const canImport = !mine && p.kind !== 'activity' && (p.detail?.ex?.length || p.detail?.circ);
  const d = p.detail || {};
  const circ = d.circ ? `<p class="fp-circ2">${icon('circuit')} ${d.circ.rounds} Runden in ${d.circ.min} Minuten · ${d.circ.st.length} Stationen</p>` : '';
  let media = '';
  if (p.photo) {
    const slides = [`<div class="wp-slide wp-photo"><div class="ph"><img data-photo="${esc(key)}" alt="Foto von ${esc(name)}" loading="lazy" decoding="async"></div></div>`];
    if (d.ex?.length) slides.push(`<div class="wp-slide fp-train">${exPreview(p)}</div>`);
    media = `<div class="fp-media"><div class="wp-car">${slides.join('')}</div>${slides.length > 1 ? `<div class="wp-dots">${slides.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div>`;
  } else {
    media = `<div class="fp-media plain">${circ}${exPreview(p) || (p.kind === 'activity' && d.note ? `<p class="fine">${esc(d.note)}</p>` : '')}<span class="fp-burst">${icon('flame')}</span></div>`;
  }
  return `<article class="card fpost k-${esc(p.kind || 'workout')} ${fresh ? 'fresh' : ''}" data-pid="${esc(p.id)}" data-dbl="${esc(p.id)}"><span class="fp-burst">${icon('flame')}</span>
    ${head ? `<header class="fp-h"><button class="fp-who" data-go="/u/${esc(p.user_id)}">${avaOf(p.user_id, name)}<span><b>${esc(name)}${fresh ? '<i class="fp-new">Neu</i>' : ''}</b><small>${ago(Date.parse(p.created_at))}${p.visibility === 'friends' ? ` · ${icon('lock', 'xs')} Freunde` : ''}</small></span></button>
      ${canAdd ? `<button class="chip fp-add" data-act="c-add" data-id="${esc(p.user_id)}">${icon('user-plus')} Adden</button>` : ''}</header>` : ''}
    <div class="fp-title"><span class="fp-kind">${icon(kic)}</span><b>${esc(p.stats?.name || label)}</b>${mood ? `<span class="fp-mood">${mood[1]} ${esc(mood[2])}</span>` : ''}</div>
    ${statTiles(p)}
    ${media}
    ${ff ? `<p class="fp-fact">${icon(p.kind === 'activity' ? kic : ff.icon)}<span>${esc(ff.text)}</span></p>` : ''}
    ${p.text ? `<p class="fp-text"><b>${esc(name)}</b> ${esc(p.text)}</p>` : ''}
    <div class="fp-foot">
      <button class="fp-like ${p.liked ? 'on' : ''}" data-act="c-like" data-id="${esc(p.id)}" aria-label="Feuer geben" aria-pressed="${p.liked ? 'true' : 'false'}">${icon('flame')}<b>${p.likes || ''}</b><span>${p.liked ? 'Feuer gegeben' : 'Feuer'}</span></button>
      ${!mine && p.kind === 'activity' && p.detail?.join && parseJoin(p.detail.join) ? `<button class="fp-imp" data-go="/program/${esc(p.detail.join)}">${icon('bolt')}<span>Mitmachen</span></button>` : ''}
      ${canImport ? `<button class="fp-imp" data-act="c-import" data-id="${esc(p.id)}" aria-label="Training übernehmen">${icon('download')}<span>Übernehmen</span></button>` : ''}
    </div>
  </article>`;
}

/** Wischbare Seiten: Punkte mitführen */
export function bindCars(root) {
  root.querySelectorAll('.fpost .wp-car').forEach((car) => {
    if (car._b) return; car._b = 1;
    const dots = car.nextElementSibling?.classList.contains('wp-dots') ? [...car.nextElementSibling.children] : [];
    let raf = 0;
    car.addEventListener('scroll', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { const i = Math.round(car.scrollLeft / car.clientWidth); dots.forEach((d, j) => d.classList.toggle('on', i === j)); });
    }, { passive: true });
  });
}

/* ---------- Daten ---------- */
const findPost = (id) => [cloud.pub?.posts, cloud.frs?.posts, ...Object.values(profileCache).map((p) => p?.posts), ...Object.values(groupCache)].flat().filter((p) => p && p.id === id);
const profileCache = {}, groupCache = {};
let loading = false, oldServer = false, feedErr = '';

const tried = {};
async function loadFeed(scope, more = false) {
  if (!online() || loading) return false;
  tried[scope] = Date.now();
  const k = scope === 'friends' ? 'frs' : 'pub';
  const cur = cloud[k];
  loading = true; feedErr = '';
  try {
    const before = more && cur?.posts?.length ? cur.posts[cur.posts.length - 1].created_at : new Date(Date.now() + 6e4).toISOString();
    const r = await rpc('feed', { scope: scope === 'friends' ? 'friends' : 'public', before, lim: 20 });
    remember(r.users); registerPhotos(r.posts);
    const posts = more ? [...(cur?.posts || []), ...r.posts] : r.posts;
    cloud[k] = { posts: posts.slice(0, 120), users: { ...(cur?.users || {}), ...r.users }, at: Date.now(), end: r.posts.length < 20 };
    oldServer = false; saveCloud();
    return true;
  } catch (e) {
    if (e.status === 404) oldServer = true; else feedErr = e.message;
    return true;
  } finally { loading = false; }
}

async function like(el) {
  if (!online()) return toast('Feuer geben geht nur online');
  const id = el.dataset.id;
  const ps = findPost(id);
  const was = el.classList.contains('on');
  const n = (+el.querySelector('b').textContent || 0) + (was ? -1 : 1);
  const lab = (on) => { el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); const sp = el.querySelector('span'); if (sp) sp.textContent = on ? 'Feuer gegeben' : 'Feuer'; };
  lab(!was); el.querySelector('b').textContent = n || '';
  if (!was) { el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 500); }
  try {
    const r = await rpc('toggle_like', { pid: id });
    ps.forEach((p) => { p.liked = r.liked; p.likes = r.likes; });
    lab(r.liked); el.querySelector('b').textContent = r.likes || '';
    saveCloud();
  } catch (e) { lab(was); toast(e.message); }
}

async function addById(id, name = '') {
  if (!online()) return toast('Freunde hinzufügen geht nur online');
  try {
    const f = await rpc('add_friend_id', { fid: id });
    toast(`${f.name || name || 'Freund'} ist jetzt dein Freund 🤝`);
    for (const p of findAll(id)) p.friend = true;
    if (profileCache[id]) profileCache[id].friend = true;
    await syncNow({ friends: true });
    refresh();
  } catch (e) { toast(e.message); }
}
const findAll = (uid) => [cloud.pub?.posts, cloud.frs?.posts, ...Object.values(groupCache)].flat().filter((p) => p && p.user_id === uid);

/** Training aus einem Beitrag übernehmen: als Plan, direkt starten oder als Zirkel */
function postExercises(p) {
  const d = p.detail || {};
  const from = d.u === 'lbs' ? 'lbs' : 'kg';
  const src = d.pl?.length ? d.pl : (d.ex || []).map(([id, , , n]) => [id, Array.from({ length: Math.max(1, n || 3) }, () => ['', '', '', '', ''])]);
  let skipped = 0;
  const exercises = [];
  for (const [id, sets] of src) {
    if (getExercise(id).missing) { skipped++; continue; }
    const u = exUnit(id);
    exercises.push({ exId: id, note: '', unilateral: false, unit: u, sets: sets.map(([w, r, t, di, du]) => {
      const v = num(w);
      return newSet({ weight: v == null ? '' : String(from === u ? v : roundW(convW(v, from, u), u)), reps: r, time: t, dist: di, dur: du });
    }) });
  }
  return { exercises, skipped };
}
async function importPost(id) {
  const p = findPost(id)[0];
  if (!p) return;
  const who = p.name || users[p.user_id]?.name || 'Athlet';
  const items = [{ label: 'Als Plan speichern', value: 'plan', icon: 'list' }, { label: 'Jetzt genau so trainieren', value: 'start', icon: 'play' }];
  if (p.detail?.circ) items.unshift({ label: `Zirkel übernehmen (${p.detail.circ.min} min)`, value: 'circ', icon: 'circuit' });
  const v = await actionSheet(`Training von ${who}`, items);
  if (!v) return;
  if (v === 'circ') {
    const c = p.detail.circ;
    const stations = c.st.filter(([eid]) => !getExercise(eid).missing).map(([eid, , reps, w]) => ({ id: uid(), exId: eid, reps: String(reps || ''), weight: String(w || ''), unit: exUnit(eid) }));
    if (state.circuit?.phase === 'run') return toast('Es läuft schon ein Zirkel');
    state.circuit = { phase: 'setup', name: `${p.stats?.name || 'Zirkel'} (${who})`, min: c.min, stations, rounds: 0, at: 0 };
    save(true); go('/circuit'); return;
  }
  const { exercises, skipped } = postExercises(p);
  if (!exercises.length) return toast('Keine bekannten Übungen in diesem Training');
  const name = `${p.stats?.name || 'Training'} · ${who}`;
  if (v === 'plan') {
    state.routines.unshift({ id: uid(), name, createdAt: Date.now(), from: p.user_id, exercises });
    save(true);
    toast(`Plan „${name}“ gespeichert${skipped ? ` · ${skipped} eigene Übung(en) übersprungen` : ''}`, { action: 'Ansehen', onAction: () => go('/training') });
  } else startWorkout({ name, exercises });
}

const sharedActions = {
  'c-import': (el) => importPost(el.dataset.id),
  'c-like': (el) => like(el),
  'c-add': (el) => addById(el.dataset.id),
  login: async () => { const { authSheet } = await import('./views.js'); authSheet(); },
};

/* ---------- Community-Ansicht ---------- */
let tab = 'all', scope = 'all';

function hero() {
  return `<section class="card c-hero">
    <div class="c-hero-ic">${icon('globe')}</div>
    <h3>Die Down-Community</h3>
    <p>Sieh, wie andere trainieren, gib Feuer, adde Leute und baut eure eigene Gruppe. Deine Beiträge: öffentlich oder nur für Freunde – du entscheidest bei jedem Post.</p>
    ${cloudReady() ? `<button class="btn btn-primary wide" data-act="login">${icon('user')} Anmelden / Konto erstellen</button>` : '<p class="fine">Auf diesem Gerät ist kein Server eingerichtet.</p>'}
  </section>`;
}

/* ---------- „Neu seit dem letzten Besuch“ & Stories ---------- */
const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const setLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let seenAt = LS('down:feedSeen', 0);       // Zeitpunkt des letzten Feed-Besuchs (vor diesem)
let seenNow = seenAt;
const storySeen = new Set(LS('down:storySeen', []));
const markStory = (id) => { if (storySeen.has(id)) return; storySeen.add(id); setLS('down:storySeen', [...storySeen].slice(-400)); };
const ts = (p) => Date.parse(p.created_at) || 0;

function allLoaded() {
  const m = new Map();
  for (const p of [...(cloud.frs?.posts || []), ...(cloud.pub?.posts || [])]) if (p && !m.has(p.id)) m.set(p.id, p);
  return [...m.values()].sort((a, b) => ts(b) - ts(a));
}
/** Leute, die in den letzten 3 Tagen gepostet haben – neueste zuerst */
function storyPeople() {
  const cut = Date.now() - 3 * 864e5, out = new Map();
  for (const p of allLoaded()) {
    if (ts(p) < cut || p.user_id === meId()) continue;
    if (!out.has(p.user_id)) out.set(p.user_id, []);
    out.get(p.user_id).push(p);
  }
  return [...out.entries()].map(([id, posts]) => ({ id, posts: posts.reverse(), unseen: posts.some((q) => !storySeen.has(q.id)) }))
    .sort((a, b) => (b.unseen - a.unseen) || ts(b.posts[b.posts.length - 1]) - ts(a.posts[a.posts.length - 1])).slice(0, 20);
}
function storiesRow() {
  const ppl = storyPeople();
  const me = `<button class="st-b me" data-act="st-me">${avatarHTML(state.settings.name || 'Ich', myAvatar())}<i class="st-plus">${icon('plus')}</i><small>Du</small></button>`;
  if (!ppl.length) return `<div class="stories">${me}<p class="st-empty">Hier erscheint, wer in den letzten 3 Tagen trainiert hat.</p></div>`;
  return `<div class="stories" role="list">${me}${ppl.map((u) => {
    const p0 = u.posts[0];
    return `<button class="st-b ${u.unseen ? 'unseen' : ''}" data-act="st-open" data-id="${esc(u.id)}" role="listitem">${avaOf(u.id, p0.name)}<small>${esc((p0.name || users[u.id]?.name || 'Athlet').split(' ')[0])}</small></button>`;
  }).join('')}</div>`;
}

/** Stories ansehen: ein Beitrag nach dem anderen, endet nach dem Letzten */
function openStories(startId) {
  const ppl = storyPeople();
  let ui = Math.max(0, ppl.findIndex((u) => u.id === startId)), pi = 0, timer = 0, t0 = 0, paused = false, left = 0;
  const DUR = 7000;
  if (!ppl.length) return;
  const first = ppl[ui].posts.findIndex((q) => !storySeen.has(q.id));
  pi = first < 0 ? 0 : first;
  const s = openSheet('<div class="story"></div>', {
    full: true, cls: 'story-modal',
    onClose: () => { clearTimeout(timer); refresh(); },
    onAction: (act, el, close) => {
      if (act === 'c-like') like(el);
      else if (act === 'c-import') { close(); importPost(el.dataset.id); }
      else if (act === 'c-add') addById(el.dataset.id);
    },
  });
  const host = s.el.querySelector('.story');
  const step = (d) => {
    clearTimeout(timer);
    pi += d;
    if (pi >= ppl[ui].posts.length) { ui++; pi = 0; }
    if (pi < 0) { ui--; pi = ui >= 0 ? ppl[ui].posts.length - 1 : 0; }
    if (ui < 0) { ui = 0; pi = 0; }
    if (ui >= ppl.length) { s.close(); toast('Alles gesehen 💪 Jetzt du.'); return; }
    paint();
  };
  const run = (ms) => { t0 = Date.now(); left = ms; timer = setTimeout(() => step(1), ms); };
  function paint() {
    const u = ppl[ui], p = u.posts[pi];
    markStory(p.id);
    host.innerHTML = `<div class="st-bars">${u.posts.map((_, i) => `<i class="${i < pi ? 'done' : i === pi ? 'now' : ''}"><b style="animation-duration:${DUR}ms"></b></i>`).join('')}</div>
      <div class="st-top"><button class="fp-who" data-go="/u/${esc(u.id)}">${avaOf(u.id, p.name)}<span><b>${esc(p.name || 'Athlet')}</b><small>${ago(ts(p))}</small></span></button>
        <button class="icon-btn" data-close aria-label="Schließen">${icon('x')}</button></div>
      <div class="st-card">${feedCard(p, { head: false })}</div>
      <div class="st-nav"><button class="btn btn-soft sm" data-st="-1">${icon('back')} Zurück</button><button class="btn btn-soft sm" data-st="1">Weiter ${icon('chev')}</button></div>
      <p class="st-hint">${ui + 1} / ${ppl.length} · Tippen: weiter · Halten: Pause</p>`;
    showPhotos(host); bindCars(host);
    run(DUR);
  }
  host.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { s.close(); go(g.dataset.go); return; }
    const b = e.target.closest('[data-st]');
    if (b) { step(+b.dataset.st); return; }
    if (moved || e.target.closest('button,a,input,.wp-car')) return;
    const r = host.getBoundingClientRect();
    step(e.clientX < r.left + r.width * 0.3 ? -1 : 1);
  });
  const pause = () => { if (paused) return; paused = true; clearTimeout(timer); left -= Date.now() - t0; host.classList.add('paused'); };
  const resume = () => { if (!paused) return; paused = false; host.classList.remove('paused'); run(Math.max(400, left)); };
  let moved = false, hold = 0;
  host.addEventListener('pointerdown', (e) => { moved = false; if (e.target.closest('button')) return; hold = setTimeout(() => { pause(); moved = true; }, 220); });
  const up = () => { clearTimeout(hold); resume(); };
  host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
  host.addEventListener('scroll', () => { moved = true; }, true);
  paint();
}

/** Neues Feuer für eigene Beiträge seit dem letzten Blick – kurz zeigen, dann als gesehen merken */
let fireMsg = null;
function fireNews() {
  const me = meId();
  const now = {};
  for (const p of [...(cloud.frs?.posts || []), ...(cloud.pub?.posts || []), ...(profileCache[me]?.posts || [])]) {
    if (p && p.user_id === me) now[p.id] = Math.max(now[p.id] || 0, p.likes || 0);
  }
  if (!Object.keys(now).length) return fireMsg;
  const prev = LS('down:myFire', null);
  if (prev) {
    const d = Object.entries(now).reduce((a, [id, n]) => a + Math.max(0, n - (prev[id] ?? n)), 0);
    if (d > 0) fireMsg = d;
  }
  setLS('down:myFire', { ...(prev || {}), ...now });
  return fireMsg;
}

function feedPane() {
  if (!isLoggedIn()) return hero();
  if (oldServer) return `<div class="empty small">${icon('info')}<p>Der öffentliche Feed braucht das Server-Update (schema.sql neu ausführen). Bis dahin siehst du die Posts deiner Freunde.</p></div>`;
  const data = cloud[scope === 'friends' ? 'frs' : 'pub'];
  remember(data?.users);
  const posts = data?.posts || [];
  let divided = false;
  const list = posts.length ? posts.map((p) => {
    const fresh = seenAt > 0 && ts(p) > seenAt && p.user_id !== meId();
    let pre = '';
    if (!fresh && !divided && seenAt > 0 && posts.some((q) => ts(q) > seenAt && q.user_id !== meId())) { divided = true; pre = `<div class="f-div"><span>${icon('check')} Ab hier hast du schon alles gesehen</span></div>`; }
    if (!fresh) divided = true;
    return pre + feedCard(p, { fresh });
  }).join('')
    : loading || (!data && online()) ? `<div class="sk-post"></div><div class="sk-post"></div>`
      : `<div class="empty small">${icon(scope === 'friends' ? 'users' : 'globe')}<p>${!navigator.onLine ? 'Offline – sobald du online bist, lädt der Feed.' : scope === 'friends' ? 'Deine Freunde haben noch nichts gepostet. Zeit, vorzulegen.' : 'Noch keine Beiträge. Sei der Erste – nach dem Training auf „Posten“.'}</p></div>`;
  const fire = fireNews();
  return `${fire ? `<button class="f-fire" data-go="/u/${esc(meId())}">${icon('flame')}<span><b>${fire}× neues Feuer</b> für deine Beiträge</span>${icon('chev')}</button>` : ''}${storiesRow()}
    ${feedErr ? `<p class="fine center">${esc(feedErr)}</p>` : ''}
    ${list}
    ${posts.length && !data.end ? `<button class="btn btn-soft wide" data-act="c-more">Ältere Beiträge laden</button>` : posts.length ? `<div class="f-end">${icon('check')}<b>Du bist auf dem neuesten Stand.</b><small>Genug gescrollt – jetzt bist du dran.</small><button class="btn btn-primary" data-go="/training">${icon('dumbbell')} Training starten</button></div>` : ''}`;
}

function groupsPane() {
  if (!isLoggedIn()) return hero();
  const gs = cloud.groups || [];
  return `<div class="row2 tight" style="margin-bottom:14px">
      <button class="btn btn-primary" data-act="g-new">${icon('plus')} Gruppe erstellen</button>
      <button class="btn btn-soft" data-act="g-join">${icon('link')} Beitreten</button></div>
    ${gs.length ? gs.map((g) => {
      const ms = g.members || [];
      const wk = ms.reduce((a, m) => a + thisWeek(m.snapshot), 0);
      return `<button class="card g-card" data-go="/g/${esc(g.id)}">
        <span class="g-ic">${esc((g.name || '?').slice(0, 1).toUpperCase())}</span>
        <span class="g-t"><b>${esc(g.name)}</b><small>${ms.length} ${ms.length === 1 ? 'Mitglied' : 'Mitglieder'} · ${wk} ${wk === 1 ? "Training" : "Trainings"} diese Woche</small>
          <span class="ava-stack">${ms.slice(0, 6).map((m) => avatarHTML(m.name || '?', m.id === meId() ? myAvatar() : m.snapshot?.a)).join('')}</span></span>
        ${icon('chev', 'faint')}</button>`;
    }).join('') : `<div class="empty small">${icon('users')}<p>Noch keine Gruppe. Erstell eine fürs Gym, die Crew oder den Verein – und teil den Code.</p></div>`}
    <p class="fine center">In einer Gruppe seht ihr euch gegenseitig – auch mit privatem Profil.</p>`;
}

function thisWeek(snap) { if (!snap?.w) return 0; return weekStart(snap.t || 0) === weekStart(Date.now()) ? snap.w[7] || 0 : 0; }

/** Doppeltippen auf einen Beitrag = Feuer geben */
function bindDouble(root) {
  if (root._dbl) return; root._dbl = 1;
  let last = 0, lastEl = null;
  root.addEventListener('click', (e) => {
    const m = e.target.closest('[data-dbl]');
    if (!m || e.target.closest('button,a')) return;
    const now = Date.now();
    if (lastEl === m && now - last < 320) {
      last = 0;
      const b = m.querySelector('.fp-burst');
      b?.classList.remove('go'); void b?.offsetWidth; b?.classList.add('go');
      const btn = m.querySelector('[data-act="c-like"]');
      if (btn && !btn.classList.contains('on')) like(btn);
      navigator.vibrate?.(12);
    } else { last = now; lastEl = m; }
  });
}
/** Ziehen zum Aktualisieren (oben im Feed) */
function bindPull(root) {
  const ind = document.createElement('div');
  ind.className = 'ptr'; ind.innerHTML = icon('refresh');
  root.prepend(ind);
  let y0 = -1, dy = 0;
  const onStart = (e) => { y0 = window.scrollY <= 0 && !document.querySelector('.modal') ? e.touches[0].clientY : -1; dy = 0; };
  const onMove = (e) => {
    if (y0 < 0) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    const k = Math.min(1, dy / 90);
    ind.style.transform = `translate(-50%, ${Math.min(70, dy * 0.6) - 40}px) rotate(${dy * 3}deg)`;
    ind.style.opacity = k;
    ind.classList.toggle('ready', dy > 90);
  };
  const onEnd = async () => {
    if (y0 < 0) return;
    y0 = -1;
    if (dy > 90 && online()) {
      ind.classList.add('spin');
      if (tab === 'groups' || tab === 'people') await syncNow({ friends: true }); else await loadFeed(scope);
      refresh();
      return;
    }
    ind.style.transform = ''; ind.style.opacity = 0;
  };
  root.addEventListener('touchstart', onStart, { passive: true });
  root.addEventListener('touchmove', onMove, { passive: true });
  root.addEventListener('touchend', onEnd);
  const off = () => { root.removeEventListener('touchstart', onStart); root.removeEventListener('touchmove', onMove); root.removeEventListener('touchend', onEnd); };
  root._ptrOff?.(); root._ptrOff = off;
}

/** Für „Heute“: neue Beiträge von Freunden seit dem letzten Besuch (aus dem Cache) */
export function friendNews() {
  if (!isLoggedIn()) return 0;
  const seen = LS('down:feedSeen', 0);
  return seen ? (cloud.frs?.posts || []).filter((p) => ts(p) > seen && p.user_id !== meId()).length : 0;
}
/** Freundes-Feed im Hintergrund auffrischen – höchstens alle 10 Minuten */
export function warmFriendFeed() {
  if (!isLoggedIn() || Date.now() - (cloud.frs?.at || 0) < 10 * 60e3) return Promise.resolve(false);
  return loadFeed('friends').catch(() => false);
}

export const communityView = {
  render(code) {
    if (code) tab = 'people';
    if (tab === 'friends') tab = 'people';
    if (tab === 'feed') tab = scope === 'friends' ? 'fr' : 'all';
    scope = tab === 'fr' ? 'friends' : 'all';
    const body = tab === 'all' || tab === 'fr' ? feedPane() : tab === 'groups' ? groupsPane() : friendsPane.render();
    const nFr = (cloud.frs?.posts || []).filter((p) => seenAt && ts(p) > seenAt && p.user_id !== meId()).length;
    return `<div class="c-top"><h1 class="title">Community</h1>
      ${isLoggedIn() ? `<button class="icon-btn c-me" data-go="/u/${esc(meId())}" aria-label="Mein Profil">${avatarHTML(state.settings.name || 'Ich', myAvatar())}</button>` : ''}</div>
      <nav class="c-tabs four" role="tablist">${[['all', 'Entdecken', 'globe'], ['fr', 'Freunde', 'users'], ['groups', 'Gruppen', 'grid'], ['people', 'Leute', 'user-plus']].map(([k, l, ic]) => `<button role="tab" aria-selected="${tab === k}" data-act="c-tab" data-v="${k}" class="${tab === k ? 'on' : ''}">${icon(ic)}<span>${l}</span>${k === 'fr' && nFr && tab !== 'fr' ? `<i class="c-dot">${nFr > 9 ? '9+' : nFr}</i>` : ''}</button>`).join('')}</nav>
      <div class="c-body">${body}</div>`;
  },
  mount(root, code) {
    showPhotos(root); bindCars(root); bindDouble(root); bindPull(root);
    this._h = () => { if (!document.querySelector('.modal')) refresh(); };
    window.addEventListener('down:cloud', this._h);
    if (code) setTimeout(() => { addFriend(code); go('/friends', true); }, 0);
    seenNow = Date.now();
    if (!online()) return;
    if (Date.now() - (cloud.at || 0) > 5e3) syncNow({ friends: true });
    const k = scope === 'friends' ? 'frs' : 'pub';
    if ((tab === 'all' || tab === 'fr') && Date.now() - (cloud[k]?.at || 0) > 60e3 && Date.now() - (tried[scope] || 0) > 15e3) loadFeed(scope).then((ok) => ok && refresh());
    // Stories brauchen auch Freunde-Beiträge
    if (!cloud.frs && Date.now() - (tried.friends || 0) > 15e3) loadFeed('friends').then((ok) => ok && refresh());
  },
  unmount() { fireMsg = null; window.removeEventListener('down:cloud', this._h); if (seenNow > seenAt && (tab === 'all' || tab === 'fr')) { setLS('down:feedSeen', seenNow); } },
  actions: {
    ...friendsPane.actions,
    ...sharedActions,
    'c-tab': (el) => {
      const was = tab; tab = el.dataset.v;
      if (tab === 'feed') tab = 'all';
      if (tab === 'friends') tab = 'people';
      if ((was === 'all' || was === 'fr') && seenNow > seenAt) setLS('down:feedSeen', seenNow);
      refresh(); window.scrollTo(0, 0);
      if (tab === 'all' || tab === 'fr') loadFeed(tab === 'fr' ? 'friends' : 'all').then((ok) => ok && refresh());
    },
    'c-scope': (el) => { tab = el.dataset.v === 'friends' ? 'fr' : 'all'; refresh(); loadFeed(scope).then((ok) => ok && refresh()); },
    'st-open': (el) => openStories(el.dataset.id),
    'st-me': () => { go('/history'); toast('Tippe auf ein Training → „Posten“'); },
    'c-more': async (el) => { el.disabled = true; el.textContent = 'Lädt …'; await loadFeed(scope, true); refresh(); },
    'g-new': async () => {
      if (!online()) return toast('Gruppen gehen nur online');
      const name = await promptDialog('Neue Gruppe', { placeholder: 'z. B. Eisenfreunde Nord', ok: 'Erstellen' });
      if (!name?.trim()) return;
      try { const g = await rpc('create_group', { gname: name.trim() }); cloud.groups = [...(cloud.groups || []), g]; saveCloud(); go('/g/' + g.id); shareGroup(g); }
      catch (e) { toast(e.status === 404 ? 'Server-Update nötig (schema.sql)' : e.message); }
    },
    'g-join': async () => {
      if (!online()) return toast('Gruppen gehen nur online');
      const c = await promptDialog('Gruppencode', { placeholder: '6 Zeichen, z. B. K7M2QX', ok: 'Beitreten' });
      if (!c?.trim()) return;
      try { const g = await rpc('join_group', { gcode: c.trim() }); cloud.groups = [...(cloud.groups || []).filter((x) => x.id !== g.id), g]; saveCloud(); toast(`Willkommen in „${g.name}“`); go('/g/' + g.id); }
      catch (e) { toast(e.message); }
    },
  },
};

async function shareGroup(g) {
  const text = `Komm in unsere Down-Gruppe „${g.name}“. Code: ${g.code}`;
  if (navigator.share) { try { await navigator.share({ title: 'Down', text, url: location.origin + location.pathname }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('Einladung kopiert'); } catch { toast(`Code: ${g.code}`); }
}

/* ---------- Profil ---------- */
function bars(w = []) {
  const max = Math.max(1, ...w);
  return `<div class="u-bars">${w.map((v, i) => `<div><i style="height:${Math.max(4, (v / max) * 100)}%" class="${i === w.length - 1 ? 'now' : ''}"></i><small>${v || ''}</small></div>`).join('')}</div>`;
}

let uMode = 'feed';
function profileHTML(pr, id) {
  const mine = id === meId();
  const snap = mine ? { ...mySnapshot(), a: myAvatar() } : pr?.snapshot || {};
  const name = mine ? state.settings.name || pr?.name || 'Du' : pr?.name || users[id]?.name || 'Athlet';
  const ava = mine ? myAvatar() : snap.a || users[id]?.a;
  if (pr?.private) {
    return `<div class="u-hero">${avatarHTML(name, ava, 'xl')}<h1>${esc(name)}</h1></div>
      <div class="empty small">${icon('lock')}<p>Privates Profil. Nur Freunde und Gruppenmitglieder sehen Stand und Beiträge.</p></div>`;
  }
  const posts = pr?.posts || [];
  const u = state.settings.unit;
  const lifts = (snap.l || []).map((v, i) => [LIFTS[i], v]).filter(([, v]) => v);
  const action = mine ? `<button class="btn btn-soft" data-go="/profile">${icon('edit')} Profil bearbeiten</button>`
    : pr?.friend ? `<button class="btn btn-soft" disabled>${icon('check')} Befreundet</button>`
      : `<button class="btn btn-primary" data-act="u-add" data-id="${esc(id)}">${icon('user-plus')} Als Freund adden</button>`;
  return `<div class="u-hero">
      ${avatarHTML(name, ava, 'xl')}
      <h1>${esc(name)}</h1>
      <small>${snap.lw ? `Zuletzt: ${esc(snap.lw[0])} · ${relDay(snap.lw[1])}` : 'Noch kein Training'}</small>
      <div class="u-act">${action}</div>
    </div>
    <div class="u-stats">
      <div><b>${snap.c || 0}</b><small>Trainings</small></div>
      <div><b>${snap.s || 0}</b><small>Wochen-Serie</small></div>
      <div><b>${fmtVol(fromKg(snap.m || 0))}</b><small>Volumen 30 T</small></div>
      <div><b>${pr?.friends ?? '–'}</b><small>Freunde</small></div>
    </div>
    <section class="card"><div class="cc-head"><b>Die letzten 8 Wochen</b><small>Trainings pro Woche · Ziel ${snap.g || 3}</small></div>${bars(snap.w || [])}</section>
    ${(() => {
      const w = {};
      for (const q of posts) for (const [k, v] of Object.entries(muscleWeights(q.detail))) w[k] = (w[k] || 0) + v;
      const top = Object.entries(w).filter(([k]) => MUSCLES[k]).sort((a, b) => b[1] - a[1]).slice(0, 3);
      if (!top.length) return '';
      const max = top[0][1];
      for (const k in w) w[k] /= max;
      return `<section class="card u-focus"><div class="u-focus-map">${miniBodies(w)}</div><div><div class="cc-head"><b>Trainings-Fokus</b><small>aus den letzten Beiträgen</small></div>
        <ol class="u-focus-l">${top.map(([k], i) => `<li><i>${i + 1}</i>${esc(MUSCLES[k])}</li>`).join('')}</ol></div></section>`;
    })()}
    ${lifts.length ? `<section class="card"><div class="cc-head"><b>Stärke</b><small>Geschätztes 1RM</small></div>
      <div class="u-lifts">${lifts.map(([n, v]) => `<div><small>${n}</small><b>${fmt(fromKg(v), 0)}<em>${u}</em></b></div>`).join('')}</div></section>` : ''}
    ${(snap.p || []).length ? `<section class="card"><div class="cc-head"><b>Letzte Rekorde</b></div>
      <ul class="u-prs">${snap.p.map(([, n, l, v, ts]) => `<li>${icon('trophy')}<span><b>${esc(n)}</b><small>${esc(l)} · ${relDay(ts)}</small></span><em>${esc(v)}</em></li>`).join('')}</ul></section>` : ''}
    <h2 class="sec">So hat ${mine ? 'du' : esc(name)} trainiert <span class="count">${posts.length}</span>
      ${posts.length ? `<span class="u-view"><button data-act="u-view" data-v="feed" class="${uMode === 'feed' ? 'on' : ''}" aria-label="Feed">${icon('list')}</button><button data-act="u-view" data-v="grid" class="${uMode === 'grid' ? 'on' : ''}" aria-label="Raster">${icon('grid')}</button></span>` : ''}</h2>
    ${posts.length && uMode === 'feed' ? posts.slice(0, 15).map((p) => feedCard(p, { add: false })).join('') : posts.length ? `<div class="u-grid">${posts.map((p) => {
      const key = mine ? 'p:' + p.id : 'c:' + p.id;
      const ic = kindIcon(p);
      return `<button class="u-cell" data-act="u-post" data-id="${esc(p.id)}">${p.photo ? `<img data-photo="${esc(key)}" alt="">` : `<span class="k-${esc(p.kind || 'workout')}">${icon(ic)}<small>${esc(p.stats?.name || '')}</small></span>`}</button>`;
    }).join('')}</div>` : `<div class="empty small"><p>${mine ? 'Noch nichts gepostet. Nach dem nächsten Training: „Posten“.' : 'Noch keine Beiträge.'}</p></div>`}`;
}

export const userView = {
  render(id) {
    const pr = profileCache[id];
    const loadingNow = !pr && online();
    const head = `<header class="bar"><button class="icon-btn" data-act="back" data-fallback="/friends" aria-label="Zurück">${icon('back')}</button><h2 class="bar-title">${esc(pr?.name || users[id]?.name || 'Profil')}</h2><div class="bar-right"></div></header>`;
    if (!pr && id !== meId() && !loadingNow) return `${head}<div class="empty small">${icon('globe')}<p>${navigator.onLine ? 'Melde dich an, um Profile zu sehen.' : 'Offline – Profil lädt, sobald du online bist.'}</p></div>`;
    if (loadingNow && id !== meId()) return `${head}<div class="u-hero"><div class="avatar xl sk"></div><div class="sk-line"></div></div><div class="sk-post"></div>`;
    return head + profileHTML(pr, id);
  },
  mount(root, id) {
    showPhotos(root); bindCars(root); bindDouble(root);
    if (online() && (!profileCache[id] || Date.now() - (profileCache[id]._t || 0) > 30e3)) {
      rpc('profile_of', { uid: id }).then((r) => {
        if (!r) { toast('Profil nicht gefunden'); return; }
        r._t = Date.now(); profileCache[id] = r; registerPhotos(r.posts);
        if (location.hash === '#/u/' + id) refresh();
      }).catch((e) => { toast(e.status === 404 ? 'Server-Update nötig (schema.sql)' : e.message); });
    }
  },
  actions: {
    back: (el) => back(el.dataset.fallback),
    ...sharedActions,
    'u-add': (el) => addById(el.dataset.id),
    'u-view': (el) => { uMode = el.dataset.v; refresh(); },
    'u-post': (el) => {
      const p = findPost(el.dataset.id)[0];
      if (!p) return;
      const s = openSheet(`<div class="sh-top"><b>Beitrag</b><button class="icon-btn" data-close>${icon('close')}</button></div>${feedCard(p)}`, {
        onAction: (a, b, close) => { if (a === 'c-like') like(b); if (a === 'c-add') addById(b.dataset.id); if (a === 'c-import') { close(); importPost(b.dataset.id); } },
      });
      s.el.addEventListener('click', (e) => { const g = e.target.closest('[data-go]'); if (g) { s.close(); go(g.dataset.go); } });
      showPhotos(s.el); bindCars(s.el);
    },
  },
};

/* ---------- Gruppe ---------- */
export const groupView = {
  render(id) {
    const g = (cloud.groups || []).find((x) => x.id === id);
    const head = `<header class="bar"><button class="icon-btn" data-act="back" data-fallback="/friends" aria-label="Zurück">${icon('back')}</button><h2 class="bar-title">${esc(g?.name || 'Gruppe')}</h2>
      <div class="bar-right">${g ? `<button class="icon-btn" data-act="g-share" aria-label="Einladen">${icon('share')}</button>` : ''}</div></header>`;
    if (!g) return `${head}<div class="empty small">${icon('users')}<p>Gruppe nicht gefunden.</p></div>`;
    const ms = [...(g.members || [])].map((m) => ({ ...m, wk: thisWeek(m.snapshot), s: m.snapshot?.s || 0, vol: m.snapshot?.m || 0 }))
      .sort((a, b) => b.wk - a.wk || b.s - a.s || b.vol - a.vol);
    const total = ms.reduce((a, m) => a + m.wk, 0), vol = ms.reduce((a, m) => a + m.vol, 0);
    const feed = groupCache[id];
    return `${head}
      <section class="card g-hero"><span class="g-ic big">${esc(g.name.slice(0, 1).toUpperCase())}</span>
        <div class="g-hero-t"><b>${esc(g.name)}</b><small>Code <b class="fr-code sm">${esc(g.code)}</b> · ${ms.length} ${ms.length === 1 ? 'Mitglied' : 'Mitglieder'}</small></div></section>
      <div class="u-stats three"><div><b>${total}</b><small>Trainings Woche</small></div><div><b>${fmtVol(fromKg(vol))}</b><small>Volumen 30 T</small></div><div><b>${Math.max(0, ...ms.map((m) => m.s))}</b><small>Längste Serie</small></div></div>
      <h2 class="sec">Rangliste · Woche</h2>
      <div class="list">${ms.map((m, i) => `<button class="lb-row ${m.id === meId() ? 'me' : ''}" data-go="/u/${esc(m.id)}"><i class="rk">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</i>${avatarHTML(m.name || '?', m.id === meId() ? myAvatar() : m.snapshot?.a)}
        <span><b>${esc(m.name || 'Athlet')}${m.id === meId() ? ' (du)' : ''}</b><small>${m.s ? `${m.s} Wo. Serie` : 'noch keine Serie'}</small></span><b>${m.wk}<small>/${m.snapshot?.g || 3}</small></b></button>`).join('')}</div>
      <h2 class="sec">Beiträge der Gruppe</h2>
      ${feed ? feed.length ? feed.map((p) => feedCard(p)).join('') : '<div class="empty small"><p>Noch keine Beiträge in der Gruppe.</p></div>' : online() ? '<div class="sk-post"></div>' : '<p class="fine center">Offline.</p>'}
      <button class="btn btn-ghost wide danger-txt" data-act="g-leave" style="margin-top:14px">Gruppe verlassen</button>`;
  },
  mount(root, id) {
    showPhotos(root); bindCars(root); bindDouble(root);
    if (online() && (!groupCache[id] || Date.now() - (groupCache[id]._t || 0) > 30e3)) {
      rpc('group_feed', { gid: id, lim: 30 }).then((r) => { r._t = Date.now(); groupCache[id] = r; registerPhotos(r); if (location.hash === '#/g/' + id) refresh(); }).catch(() => {});
    }
  },
  actions: {
    back: (el) => back(el.dataset.fallback),
    ...sharedActions,
    'g-share': () => { const g = (cloud.groups || []).find((x) => location.hash.endsWith(x.id)); if (g) shareGroup(g); },
    'g-leave': async () => {
      const g = (cloud.groups || []).find((x) => location.hash.endsWith(x.id));
      if (!g || !await confirmDialog(`„${g.name}“ verlassen?`, 'Mit dem Code kommst du jederzeit wieder rein.', 'Verlassen', true)) return;
      if (!online()) return toast('Geht nur online');
      try { await rpc('leave_group', { gid: g.id }); cloud.groups = cloud.groups.filter((x) => x.id !== g.id); saveCloud(); go('/friends', true); }
      catch (e) { toast(e.message); }
    },
  },
};


