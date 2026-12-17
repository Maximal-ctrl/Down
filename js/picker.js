import { state, save, uid } from './store.js';
import { allExercises, getExercise, MUSCLES, EQUIPMENT, TYPES } from './exercises.js';
import { recentExercises, usageCount } from './stats.js';
import { esc, icon, normalize, openSheet, toast } from './util.js';
import { bodyMap, exerciseLevels, fineName } from './anatomy.js';

/* Muskel-Zuordnung je Übung (für die Auswahl am Körper) – einmal berechnen */
const LV = new Map();
const levelOf = (e, k) => { let l = LV.get(e.id); if (!l) { l = exerciseLevels(e); LV.set(e.id, l); } return l[k] || 0; };

export function exerciseRow(ex, { selIndex = -1, count = 0, act = 'toggle' } = {}) {
  return `<button class="pk-item ${selIndex >= 0 ? 'sel' : ''}" data-act="${act}" data-id="${esc(ex.id)}">
    <span class="pk-av m-${esc(ex.muscle)}">${esc(ex.name.slice(0, 1))}</span>
    <span class="pk-txt"><b>${esc(ex.name)}</b><small>${esc(MUSCLES[ex.muscle] || '')} · ${esc(ex.equipment)}${count ? ` · ${count}×` : ''}${ex.custom ? ' · Eigene' : ''}</small></span>
    ${act === 'toggle' ? `<span class="pk-check">${selIndex >= 0 ? selIndex + 1 : ''}</span>` : icon('chev', 'faint')}
  </button>`;
}

export function filterExercises(q, muscle) {
  const nq = normalize(q);
  const words = nq.split(' ').filter(Boolean);
  return allExercises().filter((e) => {
    if (muscle && e.muscle !== muscle && !(muscle === 'eigene' && e.custom)) return false;
    if (!words.length) return true;
    if (!e._h || e.custom) e._h = normalize(`${e.name} ${MUSCLES[e.muscle]} ${e.equipment} ${e.secondary.map((s) => MUSCLES[s]).join(' ')}`);
    return words.every((w) => e._h.includes(w));
  });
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

export function muscleChips(active, body = false) {
  return `<button class="chip body-chip ${body ? 'on' : ''}" data-act="body">${icon('user')} Körper</button><button class="chip ${!active && !body ? 'on' : ''}" data-act="muscle" data-m="">Alle</button>` +
    Object.entries(MUSCLES).map(([k, v]) => `<button class="chip ${active === k ? 'on' : ''}" data-act="muscle" data-m="${k}">${v}</button>`).join('');
}

export function openPicker({ multi = true, title = 'Übungen hinzufügen', muscle: m0 = '' } = {}) {
  return new Promise((resolve) => {
    let q = '', muscle = m0, fine = '', body = false;
    const sel = [];
    const counts = usageCount();

    const html = `<div class="picker">
      <div class="sheet-head"><button class="link" data-close>Abbrechen</button><h3>${esc(title)}</h3><button class="link" data-act="new">Neu</button></div>
      <label class="search">${icon('search')}<input id="pk-q" type="search" placeholder="Übung suchen …" autocomplete="off" enterkeyhint="search"></label>
      <div class="chips" id="pk-chips">${muscleChips(m0)}</div>
      <div class="pk-body" id="pk-body" hidden></div>
      <div class="pk-list" id="pk-list"></div>
      ${multi ? `<div class="pk-foot"><button class="btn btn-primary wide" data-act="done" id="pk-done" disabled>Übung wählen</button></div>` : ''}
    </div>`;

    const s = openSheet(html, {
      full: true,
      onClose: (v) => resolve(v || []),
      onAction: (act, el, close) => {
        if (act === 'toggle') {
          const id = el.dataset.id;
          if (!multi) return close([id]);
          const k = sel.indexOf(id);
          if (k >= 0) sel.splice(k, 1); else sel.push(id);
          renderList();
        } else if (act === 'muscle') {
          muscle = el.dataset.m; fine = ''; body = false;
          s.el.querySelector('#pk-chips').innerHTML = muscleChips(muscle);
          renderBody();
          renderList();
        } else if (act === 'body') {
          body = !body; muscle = ''; if (!body) fine = '';
          s.el.querySelector('#pk-chips').innerHTML = muscleChips('', body);
          renderBody();
          renderList();
        } else if (act === 'done') {
          close([...sel]);
        } else if (act === 'new') {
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
    const bodyEl = s.el.querySelector('#pk-body');
    /* Männchen: Muskel antippen → passende Übungen */
    function renderBody() {
      bodyEl.hidden = !body;
      if (!body) return;
      bodyEl.classList.toggle('has-sel', !!fine);
      bodyEl.innerHTML = `<div class="pk-body-map">${bodyMap(fine ? { [fine]: 1 } : {})}</div>
        <p class="pk-body-hint">${fine ? `<b>${esc(fineName(fine))}</b> · <button class="link sm" data-act="body-clear">anderen Muskel wählen</button>` : 'Tippe auf den Muskel, den du trainieren willst.'}</p>`;
    }
    bodyEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-act="body-clear"]')) { fine = ''; renderBody(); renderList(); return; }
      const g = e.target.closest('[data-m]');
      if (!g) return;
      fine = g.dataset.m;
      renderBody();
      renderList();
      list.scrollTop = 0;
    });
    function renderList() {
      let items = filterExercises(q, muscle);
      if (fine) items = items.filter((e) => levelOf(e, fine) >= 0.9).sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0) || levelOf(b, fine) - levelOf(a, fine));
      let head = '';
      if (fine) head = `<div class="pk-sec">${items.length} Übungen für ${esc(fineName(fine))}</div>`;
      const row = (e) => exerciseRow(e, { selIndex: sel.indexOf(e.id), count: counts[e.id] });
      if (fine || body) { /* schon gesetzt */ } else if (!q && !muscle) {
        const recent = recentExercises(6).map(getExercise).filter((e) => !e.missing);
        if (recent.length) head += `<div class="pk-sec">Zuletzt</div>` + recent.map(row).join('') + `<div class="pk-sec">Alle ${items.length} Übungen</div>`;
      } else if (items.length) head = `<div class="pk-sec">${items.length} Treffer</div>`;
      lazyFill(list, items, row, { head, empty: `<div class="empty small"><p>Keine Übung gefunden.</p><button class="btn btn-soft" data-act="new">${icon('plus')} „${esc(q)}“ als eigene Übung anlegen</button></div>` });
      const btn = s.el.querySelector('#pk-done');
      if (btn) {
        btn.disabled = !sel.length;
        btn.textContent = sel.length ? `${sel.length} ${sel.length === 1 ? 'Übung' : 'Übungen'} hinzufügen` : 'Übung wählen';
      }
    }
    const qi = s.el.querySelector('#pk-q');
    qi.addEventListener('input', () => { q = qi.value; renderList(); });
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
