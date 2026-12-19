import { state, save, uid } from './store.js';
import { allExercises, getExercise, MUSCLES, EQUIPMENT, TYPES } from './exercises.js';
import { recentExercises, usageCount, sortedWorkouts, bestSetText } from './stats.js';
import { esc, icon, openSheet, toast, exThumb, num, entryUnit } from './util.js';
import { bodyMap, exerciseLevels, fineName } from './anatomy.js';
import { searchExercises } from './search.js';
import { miniBody } from './minibody.js';
import { openExerciseInfo, alternatives } from './exinfo.js';
import { go } from './nav.js';

/* Muskel-Zuordnung je Übung (für die Auswahl am Körper) – einmal berechnen */
const LV = new Map();
const levelOf = (e, k) => { let l = LV.get(e.id); if (!l) { l = exerciseLevels(e); LV.set(e.id, l); } return l[k] || 0; };

/* Letzter Top-Satz je Übung – einmal pro Öffnen berechnen */
export function lastTopSets() {
  const m = new Map();
  for (const w of sortedWorkouts()) {
    for (const e of w.exercises) {
      if (m.has(e.exId)) continue;
      const ex = getExercise(e.exId);
      const sets = e.sets.filter((x) => x.done && x.type !== 'W');
      if (!sets.length) continue;
      const top = sets.reduce((a, b) => ((num(b.weight) || 0) > (num(a.weight) || 0) || ((num(b.weight) || 0) === (num(a.weight) || 0) && (num(b.reps) || 0) > (num(a.reps) || 0)) ? b : a));
      m.set(e.exId, bestSetText(top, ex, entryUnit(e)));
    }
  }
  return m;
}

export function exerciseRow(ex, { selIndex = -1, count = 0, act = 'toggle', last = '', info = false } = {}) {
  const meta = [MUSCLES[ex.muscle] || '', ex.equipment, ex.custom ? 'Eigene' : ''].filter(Boolean).map(esc).join(' · ');
  return `<div class="pk-item ${selIndex >= 0 ? 'sel' : ''}" role="button" tabindex="0" data-act="${act}" data-id="${esc(ex.id)}">
    ${exThumb(ex)}
    <span class="pk-txt"><b>${esc(ex.name)}${state.favEx.includes(ex.id) ? `<i class="pk-star">${icon('star')}</i>` : ''}</b><small>${meta}</small>${last ? `<small class="pk-last">${icon('history')} ${esc(last)}${count > 1 ? ` · ${count}×` : ''}</small>` : ''}</span>
    ${info ? `<button class="pk-info" data-act="info" data-id="${esc(ex.id)}" aria-label="${esc(ex.name)} ansehen">${icon('eye')}</button>` : ''}
    ${act === 'toggle' ? `<span class="pk-check">${selIndex >= 0 ? selIndex + 1 : ''}</span>` : icon('chev', 'faint')}
  </div>`;
}

/** Filtern nach Muskel, Geräten und Suchtext (Synonyme, Tippfehler) */
export function filterExercises(q, muscle, gear = [], counts = {}) {
  let list = allExercises();
  if (muscle) list = list.filter((e) => e.muscle === muscle || (muscle === 'eigene' && e.custom));
  if (gear.length) list = list.filter((e) => gear.includes(e.equipment));
  return searchExercises(list, q, counts);
}

/** Lange Listen stückweise rendern (1000+ Übungen) */
export function lazyFill(container, items, row, { head = '', empty = '' } = {}) {
  const STEP = 60;
  let n = 0;
  container._obs?.disconnect();
  container.innerHTML = head + (items.length ? '' : empty);
  const more = () => {
    const chunk = items.slice(n, n + STEP).map(row).join('');
    n += STEP;
    container.querySelector('.lazy-sentinel')?.remove();
    container.insertAdjacentHTML('beforeend', chunk + (n < items.length ? '<div class="lazy-sentinel"></div>' : ''));
    const sent = container.querySelector('.lazy-sentinel');
    if (sent) container._obs.observe(sent);
  };
  container._obs = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) more(); }, { rootMargin: '600px' });
  more();
}

/* ---------- Filter-Leiste (Muskel / Gerät) – gemeinsam für Auswahl und Übungsliste ---------- */
const EQ_ORDER = ['Körpergewicht', 'Kurzhantel', 'Langhantel', 'Maschine', 'Kabel', 'Smith-Maschine', 'Kettlebell', 'SZ-Stange', 'Band', 'Trap Bar', 'Landmine', 'Medizinball', 'Schlingentrainer', 'Sonstiges'];
let eqCount = null;
function eqCounts() {
  if (!eqCount) { eqCount = {}; for (const e of allExercises()) eqCount[e.equipment] = (eqCount[e.equipment] || 0) + 1; }
  return eqCount;
}
const MUS_ORDER = ['brust', 'ruecken', 'schultern', 'bizeps', 'trizeps', 'unterarme', 'bauch', 'quadrizeps', 'beinbeuger', 'gesaess', 'waden', 'adduktoren', 'trapez', 'unterer_ruecken', 'ganzkoerper', 'cardio'];

export function filterBar(f) {
  const mLabel = f.fine ? fineName(f.fine) : f.muscle === 'eigene' ? 'Eigene' : f.muscle ? MUSCLES[f.muscle] : 'Alle Muskeln';
  const gLabel = !f.gear.length ? 'Alle Geräte' : f.gear.length === 1 ? f.gear[0] : `${f.gear.length} Geräte`;
  const on = (x) => (x ? 'on' : '');
  return `<div class="pk-filters">
    <button class="pk-fbtn ${on(f.muscle || f.fine)} ${f.panel === 'mus' || f.panel === 'body' ? 'open' : ''}" data-act="pf-mus">${icon('user')}<span>${esc(mLabel)}</span>${icon('chev-down')}</button>
    <button class="pk-fbtn ${on(f.gear.length)} ${f.panel === 'eq' ? 'open' : ''}" data-act="pf-eq">${icon('dumbbell')}<span>${esc(gLabel)}</span>${icon('chev-down')}</button>
    ${f.muscle || f.fine || f.gear.length ? `<button class="pk-fclear" data-act="pf-reset" aria-label="Filter zurücksetzen">${icon('x')}</button>` : ''}
  </div>`;
}

export function filterPanel(f, { body = false } = {}) {
  if (f.panel === 'mus') {
    const hasCustom = state.customExercises.length > 0;
    return `<div class="pk-mgrid">
      <button class="pk-mt ${!f.muscle && !f.fine ? 'on' : ''}" data-act="pf-m" data-m=""><span class="pk-mt-all">${icon('grid')}</span>Alle</button>
      ${body ? `<button class="pk-mt" data-act="pf-body"><span class="pk-mt-all">${icon('user')}</span>Am Körper</button>` : ''}
      ${MUS_ORDER.map((k) => `<button class="pk-mt ${f.muscle === k ? 'on' : ''}" data-act="pf-m" data-m="${k}">${miniBody(k)}${esc(MUSCLES[k])}</button>`).join('')}
      ${hasCustom ? `<button class="pk-mt ${f.muscle === 'eigene' ? 'on' : ''}" data-act="pf-m" data-m="eigene"><span class="pk-mt-all">${icon('edit')}</span>Eigene</button>` : ''}
    </div>`;
  }
  if (f.panel === 'eq') {
    const c = eqCounts();
    return `<div class="pk-eq">
      <p class="pk-eq-hint">Wähle, was du hast – auch mehrere. ${f.saveGear ? 'Deine Auswahl bleibt gespeichert.' : ''}</p>
      <div class="pk-eqgrid">
        <button class="pk-eqc ${!f.gear.length ? 'on' : ''}" data-act="pf-eq-all">Alle Geräte</button>
        ${EQ_ORDER.filter((k) => c[k]).map((k) => `<button class="pk-eqc ${f.gear.includes(k) ? 'on' : ''}" data-act="pf-g" data-g="${esc(k)}">${f.gear.includes(k) ? icon('check') : ''}${esc(k)}<small>${c[k]}</small></button>`).join('')}
      </div>
      <button class="btn btn-primary wide sm" data-act="pf-close">Fertig</button>
    </div>`;
  }
  return '';
}

/** Filter-Aktion anwenden. Gibt true zurück, wenn sich etwas geändert hat. */
export function filterAction(act, el, f) {
  switch (act) {
    case 'pf-mus': f.panel = f.panel === 'mus' || f.panel === 'body' ? '' : 'mus'; return true;
    case 'pf-eq': f.panel = f.panel === 'eq' ? '' : 'eq'; return true;
    case 'pf-close': f.panel = ''; return true;
    case 'pf-m': f.muscle = el.dataset.m; f.fine = ''; f.panel = ''; return true;
    case 'pf-body': f.panel = 'body'; f.muscle = ''; return true;
    case 'pf-eq-all': f.gear = []; break;
    case 'pf-g': { const g = el.dataset.g; const k = f.gear.indexOf(g); if (k >= 0) f.gear.splice(k, 1); else f.gear.push(g); break; }
    case 'pf-reset': f.muscle = ''; f.fine = ''; f.gear = []; f.panel = ''; break;
    default: return false;
  }
  if (f.saveGear) { state.gear = [...f.gear]; save(); }
  return true;
}

export function filterSummary(f, n, q = '') {
  const parts = [f.fine ? fineName(f.fine) : f.muscle === 'eigene' ? 'Eigene' : MUSCLES[f.muscle], f.gear.join(', ')].filter(Boolean);
  return `<div class="pk-sec pk-sum"><span>${n} ${n === 1 ? 'Übung' : 'Übungen'}${q ? ` für „${esc(q)}“` : ''}${parts.length ? ` <small>· ${esc(parts.join(' · '))}</small>` : ''}</span></div>`;
}

export function openPicker({ multi = true, title = 'Übungen hinzufügen', muscle: m0 = '', similarTo = '' } = {}) {
  return new Promise((resolve) => {
    let q = '';
    const f = { muscle: m0, fine: '', gear: m0 === 'cardio' ? [] : [...state.gear], panel: '', saveGear: m0 !== 'cardio' };
    const sel = [];
    const counts = usageCount();
    const last = lastTopSets();

    const html = `<div class="picker">
      <div class="sheet-head"><button class="link" data-close>Abbrechen</button><h3>${esc(title)}</h3><button class="link" data-act="new">Neu</button></div>
      <label class="search">${icon('search')}<input id="pk-q" type="search" placeholder="Suchen – z. B. Seitheben, Bench Press, Po …" autocomplete="off" enterkeyhint="search"><button class="pk-qx" data-act="q-clear" hidden aria-label="Suche leeren">${icon('x')}</button></label>
      <div id="pk-fbar"></div>
      <div class="pk-panel" id="pk-panel"></div>
      <div class="pk-list" id="pk-list"></div>
      ${multi ? `<div class="pk-foot"><div class="pk-selbar" id="pk-selbar"></div><button class="btn btn-primary wide" data-act="done" id="pk-done" disabled>Übung wählen</button></div>` : ''}
    </div>`;

    const choose = (id, close) => {
      if (!multi) return close([id]);
      const k = sel.indexOf(id);
      if (k >= 0) sel.splice(k, 1); else sel.push(id);
      renderList(true);
    };

    const s = openSheet(html, {
      full: true,
      onClose: (v) => resolve(v || []),
      onAction: (act, el, close) => {
        if (act === 'toggle') choose(el.dataset.id, close);
        else if (act === 'info') {
          openExerciseInfo(el.dataset.id, { pickLabel: multi ? 'Hinzufügen' : 'Auswählen', isSel: (id) => sel.includes(id) }).then((r) => {
            if (!r) { renderList(true); return; }
            if (r.act === 'pick') choose(r.id, close);
            else if (r.act === 'detail') { close([]); go('/exercise/' + r.id); }
          });
        } else if (act === 'unsel') { const k = sel.indexOf(el.dataset.id); if (k >= 0) sel.splice(k, 1); renderList(true); }
        else if (act === 'q-clear') { qi.value = ''; q = ''; renderList(); qi.focus(); }
        else if (filterAction(act, el, f)) { renderFilters(); renderList(); list.scrollTop = 0; }
        else if (act === 'done') close([...sel]);
        else if (act === 'new') {
          createExercise(q).then((ex) => {
            if (!ex) return;
            if (!multi) return close([ex.id]);
            sel.push(ex.id);
            renderList();
          });
        }
      },
    });

    const list = s.el.querySelector('#pk-list');
    const panel = s.el.querySelector('#pk-panel');
    const qi = s.el.querySelector('#pk-q');
    list.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('pk-item')) { e.preventDefault(); e.target.click(); } });

    function renderFilters() {
      s.el.querySelector('#pk-fbar').innerHTML = filterBar(f);
      if (f.panel === 'body') {
        panel.innerHTML = `<div class="pk-body ${f.fine ? 'has-sel' : ''}"><div class="pk-body-map">${bodyMap(f.fine ? { [f.fine]: 1 } : {}, { mode: 'target' })}</div>
          <p class="pk-body-hint">${f.fine ? `<b>${esc(fineName(f.fine))}</b> · <button class="link sm" data-act="body-clear">anderen Muskel</button> · <button class="link sm" data-act="pf-close">Karte schließen</button>` : 'Tippe auf den Muskel, den du trainieren willst.'}</p></div>`;
      } else panel.innerHTML = filterPanel(f, { body: true });
      panel.hidden = !f.panel;
    }
    panel.addEventListener('click', (e) => {
      if (f.panel !== 'body') return;
      if (e.target.closest('[data-act="body-clear"]')) { f.fine = ''; renderFilters(); renderList(); return; }
      const g = e.target.closest('[data-m]');
      if (!g || !g.closest('.bodymap')) return;
      f.fine = g.dataset.m;
      renderFilters();
      renderList();
      list.scrollTop = 0;
    });

    function renderList(keep = false) {
      const top = list.scrollTop;
      let items = filterExercises(q, f.muscle, f.gear, counts);
      if (f.fine) items = items.filter((e) => levelOf(e, f.fine) >= 0.9).sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0) || levelOf(b, f.fine) - levelOf(a, f.fine));
      else if (!q) items = [...items].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0));
      const row = (e) => exerciseRow(e, { selIndex: sel.indexOf(e.id), count: counts[e.id], last: last.get(e.id), info: true });
      const ok = (e) => !e.missing && (!f.muscle || e.muscle === f.muscle) && (!f.gear.length || f.gear.includes(e.equipment));
      let head = '';
      if (!q && !f.fine) {
        if (similarTo) {
          const base = getExercise(similarTo);
          const alts = alternatives(base, 12).filter(ok);
          if (alts.length) head += `<div class="pk-sec">${icon('swap')} Passende Alternativen zu ${esc(base.name)}</div>` + alts.map(row).join('');
        }
        const fav = state.favEx.map(getExercise).filter(ok);
        if (fav.length) head += `<div class="pk-sec">${icon('star')} Favoriten</div>` + fav.map(row).join('');
        const recent = recentExercises(8).map(getExercise).filter(ok).filter((e) => !state.favEx.includes(e.id));
        if (recent.length) head += `<div class="pk-sec">${icon('history')} Zuletzt gemacht</div>` + recent.map(row).join('');
      }
      head += filterSummary(f, items.length, q);
      const empty = `<div class="empty small"><p>Nichts gefunden${f.gear.length || f.muscle ? ' – vielleicht schließt ein Filter die Übung aus.' : '.'}</p>
        ${f.gear.length || f.muscle || f.fine ? `<button class="btn btn-soft" data-act="pf-reset">${icon('x')} Filter zurücksetzen</button>` : ''}
        ${q ? `<button class="btn btn-soft" data-act="new">${icon('plus')} „${esc(q)}“ als eigene Übung anlegen</button>` : ''}</div>`;
      lazyFill(list, items, row, { head, empty });
      if (keep) list.scrollTop = top;
      s.el.querySelector('.pk-qx').hidden = !q;
      const btn = s.el.querySelector('#pk-done');
      if (btn) {
        btn.disabled = !sel.length;
        btn.textContent = sel.length ? `${sel.length} ${sel.length === 1 ? 'Übung' : 'Übungen'} hinzufügen` : 'Übung wählen';
        s.el.querySelector('#pk-selbar').innerHTML = sel.map((id, i) => `<button class="pk-selc" data-act="unsel" data-id="${esc(id)}"><i>${i + 1}</i>${esc(getExercise(id).name)}${icon('x')}</button>`).join('');
      }
    }
    qi.addEventListener('input', () => { q = qi.value; if (f.panel) { f.panel = ''; renderFilters(); } renderList(); list.scrollTop = 0; });
    renderFilters();
    renderList();
  });
}

export function createExercise(name = '', existing = null) {
  return new Promise((resolve) => {
    const ex = existing || { name, muscle: 'brust', equipment: 'Kurzhantel', type: 'w' };
    const html = `<form class="dlg" id="cx-form">
      <h3>${existing ? 'Übung bearbeiten' : 'Eigene Übung'}</h3>
      <label class="field"><span>Name</span><input class="input" name="name" value="${esc(ex.name)}" required placeholder="z. B. Kabelrudern einarmig"></label>
      <label class="field"><span>Hauptmuskel</span><select class="input" name="muscle">${Object.entries(MUSCLES).map(([k, v]) => `<option value="${k}" ${k === ex.muscle ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="field"><span>Equipment</span><select class="input" name="equipment">${EQUIPMENT.map((v) => `<option ${v === ex.equipment ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="field"><span>Erfassung</span><select class="input" name="type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${k === ex.type ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <button class="btn btn-primary wide" type="submit">Speichern</button>
      <button class="btn btn-soft wide" type="button" data-close>Abbrechen</button>
    </form>`;
    let result = null;
    const s = openSheet(html, { onClose: () => resolve(result) });
    const f = s.el.querySelector('#cx-form');
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f));
      const nm = d.name.trim();
      if (!nm) return;
      if (existing) {
        Object.assign(existing, { name: nm, muscle: d.muscle, equipment: d.equipment, type: d.type });
        result = existing;
      } else {
        result = { id: 'c-' + uid(), name: nm, muscle: d.muscle, secondary: [], equipment: d.equipment, type: d.type, custom: true };
        state.customExercises.push(result);
      }
      save(true);
      toast(existing ? 'Übung gespeichert' : 'Übung angelegt');
      s.close();
    });
    if (!existing) setTimeout(() => f.querySelector('input').focus(), 320);
  });
}
