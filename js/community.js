// Community: öffentlicher Feed, Profile, Freunde und Gruppen.
// Alles läuft über das Konto (Supabase); ohne Konto bleibt das Freunde-per-Link-System.
import { state, save, uid } from './store.js';
import { getExercise } from './exercises.js';
import { weekStart } from './stats.js';
import { esc, icon, fmt, fmtVol, fmtDur, toast, openSheet, confirmDialog, promptDialog, avatarHTML, myAvatar, eqChip, exThumb, relDay, actionSheet, exUnit, convW, roundW, num } from './util.js';
import { go, refresh, back } from './nav.js';
import { cloudReady, isLoggedIn, currentUser, rpc } from './cloud.js';
import { cloud, syncNow, registerPhotos, saveCloud } from './sync.js';
import { statsLine, funFact, showPhotos, moodOf } from './posts.js';
import { newSet, startWorkout } from './workout.js';
import { friendsPane, addFriend, mySnapshot } from './friends.js';

const KIND = { workout: ['Krafttraining', 'dumbbell'], activity: ['Cardio & Sport', 'run'], circuit: ['Zirkel', 'circuit'] };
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

function trainingSlide(p) {
  const d = p.detail || {};
  if (p.kind === 'activity') {
    const st = p.stats || {};
    const tiles = [
      st.dist ? ['Distanz', `${fmt(st.dist, 2)} km`] : null, st.dur ? ['Dauer', fmtDur(st.dur)] : null,
      d.pace ? ['Tempo', d.pace] : null, d.kcal ? ['Energie', `≈ ${d.kcal} kcal`] : null,
    ].filter(Boolean);
    return `<div class="wp-slide fp-tiles">${tiles.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}
      ${d.note ? `<p class="fine">${esc(d.note)}</p>` : ''}<p class="fp-note">${icon('info')} Cardio & Sport – zählt nicht als Krafttraining.</p></div>`;
  }
  const rows = (d.ex || []).slice(0, 6).map(([id, name, eq, n, best]) => {
    const ex = getExercise(id);
    const nm = ex.missing ? name : ex.name;
    return `<li>${exThumb(ex.missing ? { name: nm, muscle: 'ganzkoerper' } : ex)}<span><b>${n ? `${n}× ` : ''}${esc(nm)}</b><small>${eqChip(eq)}${best ? ` <em>${esc(best)}</em>` : ''}</small></span></li>`;
  }).join('');
  const more = (d.ex?.length || 0) > 6 || d.more ? `<li class="more">+ ${(d.ex.length - 6 > 0 ? d.ex.length - 6 : 0) + (d.more || 0)} weitere</li>` : '';
  const circ = d.circ ? `<div class="fp-circ">${icon('circuit')}<b>${d.circ.rounds} Runden</b><span>in ${d.circ.min} Minuten · ${d.circ.st.length} Stationen</span></div>` : '';
  return `<div class="wp-slide fp-train">${circ}<ul class="wp-ex fp-ex">${rows}${more}</ul></div>`;
}

function coverSlide(p) {
  const [label, ic] = KIND[p.kind] || KIND.workout;
  const st = p.stats || {};
  const big = p.kind === 'activity' ? (st.dist ? `${fmt(st.dist, 1)} km` : fmtDur(st.dur || 0))
    : p.kind === 'circuit' ? `${st.rounds || 0} Runden` : st.vol ? fmtVol(st.vol, st.u || 'kg') : fmtDur(st.dur || 0);
  return `<div class="wp-slide"><div class="fp-cover k-${esc(p.kind || 'workout')}">${icon(ic)}<small>${esc(label)}</small><b>${esc(big)}</b><span>${esc(st.name || '')}</span></div></div>`;
}

/**
 * Beitrag aus dem Feed (Server-Format)
 * @param p {id,user_id,name,text,photo,stats,detail,kind,visibility,created_at,likes,liked,friend}
 */
export function feedCard(p, { head = true, add = true } = {}) {
  const mine = p.user_id === meId();
  const key = mine ? 'p:' + p.id : 'c:' + p.id;
  const ff = funFact(p.stats, p.detail);
  const slides = [p.photo ? `<div class="wp-slide wp-photo"><div class="ph"><img data-photo="${esc(key)}" alt="Foto von ${esc(p.name || '')}" loading="lazy"></div></div>` : coverSlide(p)];
  if ((p.detail && (p.detail.ex?.length || p.kind === 'activity')) || p.kind === 'activity') slides.push(trainingSlide(p));
  if (ff) slides.push(`<div class="wp-slide wp-hl fp-fun">${icon(ff.icon)}<b>${esc(ff.big)}</b><span>${esc(ff.text)}</span></div>`);
  const [label] = KIND[p.kind] || KIND.workout;
  const name = p.name || users[p.user_id]?.name || 'Athlet';
  const canAdd = !mine && !p.friend && head && add;
  const mood = moodOf(p.stats?.mood);
  const canImport = !mine && p.kind !== 'activity' && (p.detail?.ex?.length || p.detail?.circ);
  return `<article class="card fpost" data-pid="${esc(p.id)}">
    ${head ? `<header class="fp-h"><button class="fp-who" data-go="/u/${esc(p.user_id)}">${avaOf(p.user_id, name)}<span><b>${esc(name)}</b><small>${ago(Date.parse(p.created_at))} · ${mood ? `${mood[1]} ${esc(mood[2])}` : label}${p.visibility === 'friends' ? ` · ${icon('lock', 'xs')}` : ''}</small></span></button>
      ${canAdd ? `<button class="chip fp-add" data-act="c-add" data-id="${esc(p.user_id)}">${icon('user-plus')} Adden</button>` : ''}</header>` : ''}
    <div class="wp-car">${slides.join('')}</div>
    ${slides.length > 1 ? `<div class="wp-dots">${slides.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}
    <div class="fp-foot">
      <button class="fp-like ${p.liked ? 'on' : ''}" data-act="c-like" data-id="${esc(p.id)}" aria-label="Feuer geben">${icon('flame')}<b>${p.likes || ''}</b></button>
      <small>${esc(statsLine(p.stats))}</small>
      ${canImport ? `<button class="fp-imp" data-act="c-import" data-id="${esc(p.id)}" aria-label="Training übernehmen">${icon('download')}<span>Übernehmen</span></button>` : ''}
    </div>
    ${p.text ? `<p class="fp-text"><b>${esc(name)}</b> ${esc(p.text)}</p>` : ''}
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
  el.classList.toggle('on', !was); el.querySelector('b').textContent = n || '';
  if (!was) { el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 500); }
  try {
    const r = await rpc('toggle_like', { pid: id });
    ps.forEach((p) => { p.liked = r.liked; p.likes = r.likes; });
    el.classList.toggle('on', r.liked); el.querySelector('b').textContent = r.likes || '';
    saveCloud();
  } catch (e) { el.classList.toggle('on', was); toast(e.message); }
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
let tab = 'feed', scope = 'all';

function hero() {
  return `<section class="card c-hero">
    <div class="c-hero-ic">${icon('globe')}</div>
    <h3>Die Down-Community</h3>
    <p>Sieh, wie andere trainieren, gib Feuer, adde Leute und baut eure eigene Gruppe. Deine Beiträge: öffentlich oder nur für Freunde – du entscheidest bei jedem Post.</p>
    ${cloudReady() ? `<button class="btn btn-primary wide" data-act="login">${icon('user')} Anmelden / Konto erstellen</button>` : '<p class="fine">Auf diesem Gerät ist kein Server eingerichtet.</p>'}
  </section>`;
}

function feedPane() {
  if (!isLoggedIn()) return hero();
  if (oldServer) return `<div class="empty small">${icon('info')}<p>Der öffentliche Feed braucht das Server-Update (schema.sql neu ausführen). Bis dahin siehst du die Posts deiner Freunde.</p></div>`;
  const data = cloud[scope === 'friends' ? 'frs' : 'pub'];
  remember(data?.users);
  const posts = data?.posts || [];
  const list = posts.length ? posts.map((p) => feedCard(p)).join('')
    : loading || (!data && online()) ? `<div class="sk-post"></div><div class="sk-post"></div>`
      : `<div class="empty small">${icon(scope === 'friends' ? 'users' : 'globe')}<p>${!navigator.onLine ? 'Offline – sobald du online bist, lädt der Feed.' : scope === 'friends' ? 'Deine Freunde haben noch nichts gepostet. Zeit, vorzulegen.' : 'Noch keine Beiträge. Sei der Erste – nach dem Training auf „Posten“.'}</p></div>`;
  return `<div class="seg c-scope">
      <button data-act="c-scope" data-v="all" class="${scope === 'all' ? 'on' : ''}">${icon('globe')} Alle</button>
      <button data-act="c-scope" data-v="friends" class="${scope === 'friends' ? 'on' : ''}">${icon('users')} Freunde</button></div>
    ${feedErr ? `<p class="fine center">${esc(feedErr)}</p>` : ''}
    ${list}
    ${posts.length && !data.end ? `<button class="btn btn-soft wide" data-act="c-more">Mehr laden</button>` : posts.length ? '<p class="fine center">Du bist auf dem neuesten Stand. Jetzt du.</p>' : ''}`;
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
        <span class="g-t"><b>${esc(g.name)}</b><small>${ms.length} ${ms.length === 1 ? 'Mitglied' : 'Mitglieder'} · ${wk} Trainings diese Woche</small>
          <span class="ava-stack">${ms.slice(0, 6).map((m) => avatarHTML(m.name || '?', m.id === meId() ? myAvatar() : m.snapshot?.a)).join('')}</span></span>
        ${icon('chev', 'faint')}</button>`;
    }).join('') : `<div class="empty small">${icon('users')}<p>Noch keine Gruppe. Erstell eine fürs Gym, die Crew oder den Verein – und teil den Code.</p></div>`}
    <p class="fine center">In einer Gruppe seht ihr euch gegenseitig – auch mit privatem Profil.</p>`;
}

function thisWeek(snap) { if (!snap?.w) return 0; return weekStart(snap.t || 0) === weekStart(Date.now()) ? snap.w[7] || 0 : 0; }

export const communityView = {
  render(code) {
    if (code) tab = 'friends';
    const body = tab === 'feed' ? feedPane() : tab === 'groups' ? groupsPane() : friendsPane.render();
    return `<div class="c-top"><h1 class="title">Community</h1>
      ${isLoggedIn() ? `<button class="icon-btn" data-go="/u/${esc(meId())}" aria-label="Mein Profil">${avatarHTML(state.settings.name || 'Ich', myAvatar())}</button>` : ''}</div>
      <nav class="c-tabs">${[['feed', 'Feed', 'globe'], ['friends', 'Freunde', 'users'], ['groups', 'Gruppen', 'grid']].map(([k, l, ic]) => `<button data-act="c-tab" data-v="${k}" class="${tab === k ? 'on' : ''}">${icon(ic)}<span>${l}</span></button>`).join('')}</nav>
      <div class="c-body">${body}</div>`;
  },
  mount(root, code) {
    showPhotos(root); bindCars(root);
    this._h = () => { if (!document.querySelector('.modal')) refresh(); };
    window.addEventListener('down:cloud', this._h);
    if (code) setTimeout(() => { addFriend(code); go('/friends', true); }, 0);
    if (!online()) return;
    if (Date.now() - (cloud.at || 0) > 5e3) syncNow({ friends: true });
    const k = scope === 'friends' ? 'frs' : 'pub';
    if (tab === 'feed' && Date.now() - (cloud[k]?.at || 0) > 60e3 && Date.now() - (tried[scope] || 0) > 15e3) loadFeed(scope).then((ok) => ok && refresh());
  },
  unmount() { window.removeEventListener('down:cloud', this._h); },
  actions: {
    ...friendsPane.actions,
    ...sharedActions,
    'c-tab': (el) => { tab = el.dataset.v; refresh(); window.scrollTo(0, 0); },
    'c-scope': (el) => { scope = el.dataset.v; refresh(); loadFeed(scope).then((ok) => ok && refresh()); },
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
    ${lifts.length ? `<section class="card"><div class="cc-head"><b>Stärke</b><small>Geschätztes 1RM</small></div>
      <div class="u-lifts">${lifts.map(([n, v]) => `<div><small>${n}</small><b>${fmt(fromKg(v), 0)}<em>${u}</em></b></div>`).join('')}</div></section>` : ''}
    ${(snap.p || []).length ? `<section class="card"><div class="cc-head"><b>Letzte Rekorde</b></div>
      <ul class="u-prs">${snap.p.map(([, n, l, v, ts]) => `<li>${icon('trophy')}<span><b>${esc(n)}</b><small>${esc(l)} · ${relDay(ts)}</small></span><em>${esc(v)}</em></li>`).join('')}</ul></section>` : ''}
    <h2 class="sec">So hat ${mine ? 'du' : esc(name)} trainiert <span class="count">${posts.length}</span>
      ${posts.length ? `<span class="u-view"><button data-act="u-view" data-v="feed" class="${uMode === 'feed' ? 'on' : ''}" aria-label="Feed">${icon('list')}</button><button data-act="u-view" data-v="grid" class="${uMode === 'grid' ? 'on' : ''}" aria-label="Raster">${icon('grid')}</button></span>` : ''}</h2>
    ${posts.length && uMode === 'feed' ? posts.slice(0, 15).map((p) => feedCard(p, { add: false })).join('') : posts.length ? `<div class="u-grid">${posts.map((p) => {
      const key = mine ? 'p:' + p.id : 'c:' + p.id;
      const [, ic] = KIND[p.kind] || KIND.workout;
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
    showPhotos(root); bindCars(root);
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
      <div class="u-stats three"><div><b>${total}</b><small>Trainings diese Woche</small></div><div><b>${fmtVol(fromKg(vol))}</b><small>Volumen 30 T</small></div><div><b>${Math.max(0, ...ms.map((m) => m.s))}</b><small>Längste Serie</small></div></div>
      <h2 class="sec">Rangliste · Woche</h2>
      <div class="list">${ms.map((m, i) => `<button class="lb-row ${m.id === meId() ? 'me' : ''}" data-go="/u/${esc(m.id)}"><i class="rk">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</i>${avatarHTML(m.name || '?', m.id === meId() ? myAvatar() : m.snapshot?.a)}
        <span><b>${esc(m.name || 'Athlet')}${m.id === meId() ? ' (du)' : ''}</b><small>${m.s ? `${m.s} Wo. Serie` : 'noch keine Serie'}</small></span><b>${m.wk}<small>/${m.snapshot?.g || 3}</small></b></button>`).join('')}</div>
      <h2 class="sec">Beiträge der Gruppe</h2>
      ${feed ? feed.length ? feed.map((p) => feedCard(p)).join('') : '<div class="empty small"><p>Noch keine Beiträge in der Gruppe.</p></div>' : online() ? '<div class="sk-post"></div>' : '<p class="fine center">Offline.</p>'}
      <button class="btn btn-ghost wide danger-txt" data-act="g-leave" style="margin-top:14px">Gruppe verlassen</button>`;
  },
  mount(root, id) {
    showPhotos(root); bindCars(root);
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


