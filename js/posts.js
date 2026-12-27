// Beiträge: Foto + Text zum Training, zur Aktivität oder zum Zirkel. Tagebuch im Kalender und –
// mit Konto – öffentlich im Community-Feed (oder nur für Freunde).
import { joinCode } from './program.js';
import { state, save, uid } from './store.js';
import { workoutStats, bestOf, bestSetText } from './stats.js';
import { getExercise } from './exercises.js';
import { esc, icon, fmt, fmtDur, fmtVol, toast, openSheet, confirmDialog, avatarHTML, unit, entryUnit, setIn } from './util.js';
import { putPhoto, delPhoto, compress, hydratePhotos, photoURL } from './photos.js';
import { isLoggedIn } from './cloud.js';
import { refresh } from './nav.js';
import { remotePhoto } from './sync.js';

export const showPhotos = (root) => hydratePhotos(root, remotePhoto);

export const postOf = (workoutId) => state.posts.find((p) => p.workoutId === workoutId);
export const postOfActivity = (id) => state.posts.find((p) => p.activityId === id);
export const postsOnDay = (d) => state.posts.filter((p) => new Date(p.ts).toDateString() === d.toDateString());

export function statsLine(st) {
  if (!st) return '';
  return [st.name, st.dist ? `${fmt(st.dist, 2)} km` : '', st.dur ? fmtDur(st.dur) : '', st.rounds ? `${st.rounds} Runden` : '', st.vol ? fmtVol(st.vol, st.u || unit()) : '',
    st.prs ? `${st.prs} ${st.prs === 1 ? 'Rekord' : 'Rekorde'}` : ''].filter(Boolean).join(' · ');
}

/* ---------- Stimmung ---------- */
export const MOODS = [
  ['fire', '🔥', 'Brutal gut'], ['strong', '💪', 'Stark'], ['good', '🙂', 'Solide'], ['proud', '🏆', 'Stolz'],
  ['tough', '😮‍💨', 'Zäh'], ['tired', '😴', 'Müde'], ['pain', '🤕', 'Angeschlagen'], ['bad', '💩', 'Mies'],
];
export const moodOf = (k) => MOODS.find((m) => m[0] === k) || null;
export const moodTag = (k) => { const m = moodOf(k); return m ? `<span class="mood-tag">${m[1]} ${esc(m[2])}</span>` : ''; };

/* ---------- Spaß-Vergleiche ---------- */
const WEIGHTS = [ // kg
  [4.5, 'eine Hauskatze', 'Hauskatzen'], [17, 'ein Bierkasten', 'Bierkästen'], [70, 'eine Waschmaschine', 'Waschmaschinen'],
  [250, 'ein Klavier', 'Klaviere'], [650, 'eine Kuh', 'Kühe'], [1500, 'ein Auto', 'Autos'], [2300, 'ein Nashorn', 'Nashörner'],
  [6000, 'ein Elefant', 'Elefanten'], [12000, 'ein Linienbus', 'Linienbusse'], [41000, 'eine Boeing 737', 'Boeing 737'],
  [150000, 'ein Blauwal', 'Blauwale'],
];
const DISTS = [ // km
  [0.105, 'ein Fußballfeld', 'Fußballfelder'], [0.33, 'der Eiffelturm hoch', 'Eiffeltürme'], [0.828, 'der Burj Khalifa', 'Burj Khalifas'],
  [2.962, 'die Zugspitze hoch', 'Zugspitzen'], [8.849, 'der Mount Everest hoch', 'Everests'], [42.195, 'ein Marathon', 'Marathons'],
];
function compare(v, list) {
  let best = list[0];
  for (const it of list) if (v >= it[0] * 0.9) best = it;
  const n = v / best[0];
  if (n < 1.15) return `so viel wie ${best[1]}`;
  const r = n < 10 ? Math.round(n * 2) / 2 : Math.round(n);
  return `so viel wie ${fmt(r, 1)} ${best[2]}`;
}
/** Kurzer Spaß-Fakt zum Beitrag: Tonnen, Kilometer, Wiederholungen */
export function funFact(st, detail) {
  if (!st) return null;
  const kg = st.vol ? (st.u === 'lbs' ? st.vol / 2.20462 : st.vol) : 0;
  if (kg >= 50) {
    const big = kg >= 1000 ? `${fmt(kg / 1000, 1)} Tonnen` : `${fmt(Math.round(kg))} kg`;
    return { big, text: `Du hast ${big} bewegt – ${compare(kg, WEIGHTS)}.`, icon: 'scale' };
  }
  if (st.dist >= 0.1) {
    const nm = String(st.name || '').toLowerCase();
    const tail = /schwimm|swim|kraul|brust/.test(nm) ? ` – rund ${fmt(Math.round(st.dist * 20))} Bahnen à 50 m`
      : /lauf|jogg|walk|geh|wander|spazier|trail|marsch|run/.test(nm) ? ` – rund ${fmt(Math.round(st.dist * 1333))} Schritte` : '';
    return { big: `${fmt(st.dist, 2)} km`, text: `${compare(st.dist, DISTS).replace('so viel wie', 'So weit wie')}${tail}.`, icon: 'run' };
  }
  if (st.rounds) return { big: `${st.rounds} Runden`, text: `${st.rounds} Runden. Jede einzelne davon wollte dein Kopf abbrechen. Hat er nicht.`, icon: 'repeat' };
  const reps = detail?.reps || 0;
  if (reps >= 20) return { big: `${reps} Wdh.`, text: `${reps} Wiederholungen – ${reps >= 300 ? 'eine ganze Armee an Bewegungen' : 'jede einzelne ein Argument gegen Ausreden'}.`, icon: 'repeat' };
  if (st.dur >= 15 * 60000) { const m = Math.round(st.dur / 60000); return { big: `${m} min`, text: `${m} Minuten nur für dich. Länger als ${m >= 90 ? 'ein ganzes Fußballspiel' : m >= 45 ? 'eine Halbzeit' : 'die meisten durchhalten'}.`, icon: 'clock' }; }
  return null;
}

/* ---------- Details für die wischbaren Seiten ---------- */
export function workoutDetail(w) {
  const u = unit();
  let reps = 0;
  const ex = w.exercises.slice(0, 12).map((e) => {
    const x = getExercise(e.exId);
    const sets = e.sets.filter((s) => s.done && s.type !== 'W').map((s) => setIn(s, entryUnit(e), u, true));
    sets.forEach((s) => { reps += +s.reps || 0; });
    return [e.exId, x.name, x.equipment || '', sets.length, bestSetText(bestOf(sets, x).best, x, u)];
  });
  // Kompakter Plan zum Übernehmen: je Übung die Sätze als [Gewicht, Wdh., Zeit, Distanz, Dauer]
  const pl = w.exercises.slice(0, 12).map((e) => [e.exId, e.sets.filter((s) => s.done && s.type !== 'W').slice(0, 10)
    .map((s) => setIn(s, entryUnit(e), u, true)).map((s) => [s.weight || '', s.reps || '', s.time || '', s.dist || '', s.dur || ''].map(String))]);
  const d = { ex, u, reps, pl, more: Math.max(0, w.exercises.length - 12) };
  if (w.circuit) d.circ = { min: w.circuit.min, rounds: w.circuit.rounds, st: w.circuit.stations.map((s) => [s.exId, getExercise(s.exId).name, s.reps || '', s.weight || '']) };
  return d;
}

/** Beitrag als einfache Karte (Tagebuch) */
export function postCard(p, { name = '', ava = '', key = 'p:' + p.id, own = true, ts = p.ts, compact = false } = {}) {
  return `<article class="post ${compact ? 'compact' : ''}">
    ${name ? `<header class="post-h">${avatarHTML(name, ava)}<div><b>${esc(name)}</b><small>${new Date(ts).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}</small></div></header>` : ''}
    ${p.photo ? `<div class="ph"><img data-photo="${esc(key)}" alt="Trainingsfoto" loading="lazy"></div>` : ''}
    <div class="post-b">${p.stats?.mood ? moodTag(p.stats.mood) : ''}${p.text ? `<p>${esc(p.text)}</p>` : ''}<small>${esc(statsLine(p.stats))}${p.vis === 'friends' ? ' · nur Freunde' : ''}</small>
      ${own ? `<button class="link sm" data-act="post-edit" data-id="${esc(p.id)}">${icon('edit')} Bearbeiten</button>` : ''}</div>
  </article>`;
}

/**
 * Sheet zum Posten / Bearbeiten
 * @param item Training (mit .exercises) oder Aktivität
 * @param kind 'workout' | 'activity'  (ein Zirkel ist ein Training mit .circuit)
 */
export function postSheet(item, kind = 'workout') {
  const isAct = kind === 'activity';
  const existing = isAct ? postOfActivity(item.id) : postOf(item.id);
  let blob = null, removed = false;
  let vis = existing?.vis || 'public';
  let mood = existing?.stats?.mood || '';
  const moods = () => MOODS.map(([k, e, l]) => `<button class="mood ${mood === k ? 'on' : ''}" data-act="pp-mood" data-k="${k}"><span>${e}</span><small>${esc(l)}</small></button>`).join('');
  const acc = isLoggedIn();
  const html = `<div class="sh-top"><b>${existing ? 'Beitrag' : 'Posten'}</b><button class="icon-btn" data-close>${icon('close')}</button></div>
    <div class="post-pick">
      <div class="ph big" id="pp-prev">${existing?.photo ? `<img data-photo="p:${esc(existing.id)}" alt="">` : `<span>${icon('camera')}<small>${item.mini || item.mob ? 'Matte, Wohnzimmer, Handtuch – zeig, wo du es gemacht hast.' : isAct ? 'Strecke, Aussicht, Medaille – zeig, was du gemacht hast.' : 'Pump-Foto, Spiegel-Selfie, Trainingsplan – zeig, was du geleistet hast.'}</small></span>`}</div>
      <div class="row2 tight">
        <label class="btn btn-soft">${icon('camera')} Kamera<input type="file" accept="image/*" capture="environment" hidden id="pp-cam"></label>
        <label class="btn btn-soft">${icon('upload')} Galerie<input type="file" accept="image/*" hidden id="pp-file"></label>
      </div>
      ${existing?.photo ? '<button class="link sm" data-act="pp-rm">Foto entfernen</button>' : ''}
    </div>
    <div class="field" style="margin-top:14px"><span>Wie war's?</span><div class="moods" id="pp-moods">${moods()}</div></div>
    <label class="field"><span>Dein Satz dazu</span>
      <textarea class="input area" id="pp-text" maxlength="500" placeholder="${item.mini || item.mob ? 'z. B. Zehn Minuten, bevor der Tag losgeht.' : isAct ? 'z. B. 5 km vor der Arbeit. Kopf frei.' : 'z. B. Bank endlich über 100. Nächste Woche 105.'}">${esc(existing?.text || '')}</textarea></label>
    <div class="field"><span>Wer sieht es?</span>
      <div class="seg vis-seg" id="pp-vis">
        <button data-act="pp-vis" data-v="public" class="${vis === 'public' ? 'on' : ''}">${icon('globe')} Öffentlich</button>
        <button data-act="pp-vis" data-v="friends" class="${vis === 'friends' ? 'on' : ''}">${icon('users')} Nur Freunde</button>
      </div></div>
    <p class="fine" id="pp-hint"></p>
    <button class="btn btn-primary wide lg" data-act="pp-save">${icon('check')} ${existing ? 'Speichern' : 'Posten'}</button>
    ${existing ? '<button class="btn btn-ghost wide danger-txt" data-act="pp-del">Beitrag löschen</button>' : ''}`;
  const hint = () => {
    s.el.querySelector('#pp-hint').textContent = !acc ? 'Landet in deinem Tagebuch. Mit Konto erscheint es auch in der Community.'
      : vis === 'public' ? 'Jeder in der Down-Community sieht den Beitrag. Offline gepostet? Geht raus, sobald du online bist.'
        : 'Nur deine Freunde sehen den Beitrag.';
  };
  const s = openSheet(html, {
    onAction: async (a, el, close) => {
      if (a === 'pp-mood') { mood = mood === el.dataset.k ? '' : el.dataset.k; s.el.querySelector('#pp-moods').innerHTML = moods(); }
      if (a === 'pp-vis') { vis = el.dataset.v; s.el.querySelectorAll('#pp-vis button').forEach((b) => b.classList.toggle('on', b === el)); hint(); }
      if (a === 'pp-rm') { removed = true; blob = null; s.el.querySelector('#pp-prev').innerHTML = `<span>${icon('camera')}<small>Kein Foto</small></span>`; el.remove(); }
      if (a === 'pp-del' && await confirmDialog('Beitrag löschen?', 'Foto und Text verschwinden überall.', 'Löschen', true)) {
        state.posts = state.posts.filter((p) => p !== existing); delPhoto('p:' + existing.id).catch(() => {}); save(true); close(); refresh();
      }
      if (a === 'pp-save') {
        const text = s.el.querySelector('#pp-text').value.trim();
        if (!blob && !text && !mood && !existing?.photo && !isAct && !item.circuit) return toast('Foto, Stimmung oder Text hinzufügen');
        const p = existing || (isAct ? { id: uid(), activityId: item.id, ts: item.ts } : { id: uid(), workoutId: item.id, ts: item.start });
        p.text = text;
        p.vis = vis;
        if (isAct) {
          p.kind = 'activity';
          p.stats = { name: item.name, dur: (item.dur || 0) * 60000, dist: item.dist || 0 };
          const { kcalOf, paceOf } = await import('./activity.js');
          const pg = item.prog && state.programs.find((x) => x.id === item.prog.id), join = pg ? joinCode(pg) : existing?.detail?.join;
          p.detail = { exId: item.exId || '', kcal: kcalOf(item), pace: paceOf(item), note: item.note || '', ...(join ? { join } : {}) };
        } else {
          const st = workoutStats(item);
          p.kind = item.circuit ? 'circuit' : 'workout';
          p.stats = { name: item.name, dur: st.duration, vol: Math.round(st.vol), sets: st.sets, prs: item.prs?.length || 0, u: unit(), ...(item.circuit ? { rounds: item.circuit.rounds } : {}) };
          p.detail = workoutDetail(item);
        }
        if (mood) p.stats.mood = mood;
        if (blob) { await putPhoto('p:' + p.id, blob); p.photo = true; p.up = false; p.v = Date.now(); }
        if (removed && !blob) { p.photo = false; p.up = false; delPhoto('p:' + p.id).catch(() => {}); }
        if (!existing) state.posts.push(p);
        save(true); close(); toast(existing ? 'Beitrag gespeichert' : acc && vis === 'public' ? 'Gepostet – jetzt in der Community 🔥' : 'Gepostet'); refresh();
      }
    },
  });
  hint();
  showPhotos(s.el);
  const onFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      blob = await compress(f);
      removed = false;
      const u = URL.createObjectURL(blob);
      s.el.querySelector('#pp-prev').innerHTML = `<img src="${u}" class="ok" alt="">`;
    } catch { toast('Bild konnte nicht gelesen werden'); }
  };
  s.el.querySelector('#pp-cam').addEventListener('change', onFile);
  s.el.querySelector('#pp-file').addEventListener('change', onFile);
}

export function postSection(w) {
  const p = postOf(w.id);
  return p ? `<h2 class="sec">Tagebuch</h2>${postCard(p)}`
    : `<button class="card post-cta" data-act="post-new">${icon('camera')}<div><b>Posten</b><small>Foto und Text – ${isLoggedIn() ? 'für die Community oder nur Freunde' : 'fürs Tagebuch'}.</small></div>${icon('chev')}</button>`;
}

export { hydratePhotos, photoURL };
