import { state, save, uid } from './store.js';
import { getExercise, MUSCLES } from './exercises.js';
import { lastSets, suggestion } from './stats.js';
import { esc, icon, fmt, num, fmtClock, actionSheet, promptDialog, confirmDialog, toast, unit } from './util.js';
import { openPicker } from './picker.js';
import { startRest, unlockAudio } from './timer.js';
import { FIELDS, newSet, restOf, makeEntry, setComplete } from './workout.js';

const COLS = { w: ['KG', 'WDH'], b: ['+KG', 'WDH'], t: ['SEK'], c: ['KM', 'MIN'] };
const TARGET = { weight: 'tw', reps: 'tr', time: 'tt', dist: 'tdist', dur: 'tdur' };
export const REST_OPTIONS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];

function prevText(p, ex) {
  if (!p) return '—';
  switch (ex.type) {
    case 'w': return `${fmt(num(p.weight)) || 0} × ${fmt(num(p.reps))}`;
    case 'b': return num(p.weight) ? `+${fmt(num(p.weight))} × ${fmt(num(p.reps))}` : `${fmt(num(p.reps))} Wdh.`;
    case 't': return `${fmt(num(p.time))} s`;
    case 'c': return `${fmt(num(p.dist)) || 0} km · ${fmt(num(p.dur)) || 0}′`;
  }
  return '—';
}

export function setLabels(sets) {
  let n = 0;
  return sets.map((s) => {
    if (s.type === 'W') return 'W' + (s.side || '');
    if (s.side !== 'R') n++;
    const base = s.type === 'D' ? 'D' : s.type === 'F' ? 'F' : String(n);
    return base + (s.side || '');
  });
}

/** Vorherige Sätze passend zuordnen (Aufwärmsätze zu Aufwärmsätzen, Seite zu Seite) */
function matchPrev(sets, prev) {
  const key = (s) => (s.type === 'W' ? 'W' : 'X') + (s.side || '');
  const q = {};
  for (const p of prev) (q[key(p)] ||= []).push(p);
  const qNoSide = {};
  for (const p of prev) (qNoSide[p.type === 'W' ? 'W' : 'X'] ||= []).push(p);
  const used = new Set();
  return sets.map((s) => {
    let p = (q[key(s)] || []).find((x) => !used.has(x));
    if (!p) p = (qNoSide[s.type === 'W' ? 'W' : 'X'] || []).find((x) => !used.has(x));
    if (p) used.add(p);
    return p || null;
  });
}

function placeholder(s, p, f) {
  if (p && p[f] !== '' && p[f] != null) return p[f];
  const t = s[TARGET[f]];
  return t !== '' && t != null ? t : '';
}

function block(ctx, e, i) {
  const ex = getExercise(e.exId);
  const mode = ctx.mode;
  const routine = mode === 'routine';
  const prev = routine ? null : lastSets(e.exId, ctx.w.id, mode === 'edit' ? ctx.w.start : Infinity);
  const pm = prev ? matchPrev(e.sets, prev) : [];
  const labels = setLabels(e.sets);
  const fields = FIELDS[ex.type] || FIELDS.w;
  const cols = (COLS[ex.type] || COLS.w).map((c) => c.replace('KG', unit().toUpperCase()));
  const rowCls = `${fields.length === 1 ? 'c1' : ''} ${routine ? 'r' : ''}`;
  const sug = mode === 'active' ? suggestion(e.exId, ctx.w.id) : null;
  const rest = restOf(e.exId);

  const rows = e.sets.map((s, j) => {
    const p = pm[j];
    return `<div class="set-row ${rowCls} t-${s.type} ${s.done ? 'done' : ''}" data-s="${j}">
      <button class="set-label" data-act="ed-set-menu" aria-label="Satztyp ändern">${labels[j]}</button>
      ${routine ? '' : `<button class="set-prev" data-act="ed-fill" aria-label="Vorherige Werte übernehmen">${esc(prevText(p, ex))}</button>`}
      ${fields.map((f) => `<input class="set-in" data-f="${f}" value="${esc(s[f])}" placeholder="${esc(routine ? '–' : placeholder(s, p, f))}" inputmode="${f === 'reps' || f === 'time' ? 'numeric' : 'decimal'}" enterkeyhint="next" autocomplete="off" aria-label="${f}">`).join('')}
      ${routine
        ? `<button class="set-check del" data-act="ed-del-set" aria-label="Satz löschen">${icon('x')}</button>`
        : `<button class="set-check" data-act="ed-check" aria-label="Satz abhaken">${icon('check')}</button>`}
    </div>`;
  }).join('');

  return `<section class="ex-block" data-e="${i}">
    <div class="ex-head">
      <div class="ex-hl">
        ${mode === 'active' ? `<button class="ex-title" data-go="/exercise/${esc(ex.id)}">${esc(ex.name)}</button>` : `<div class="ex-title">${esc(ex.name)}</div>`}
        <div class="ex-sub">${esc(MUSCLES[ex.muscle] || '')} · ${esc(ex.equipment)}${e.unilateral ? ' · <b>Einseitig</b>' : ''}</div>
      </div>
      <button class="icon-btn" data-act="ed-ex-menu" aria-label="Übungsoptionen">${icon('more')}</button>
    </div>
    ${e.note ? `<button class="ex-note" data-act="ed-note">${icon('note')}<span>${esc(e.note)}</span></button>` : ''}
    ${sug ? `<div class="ex-sugg">${icon('up')}<div><small>Letztes Mal: ${esc(sug.last)}</small><b>Heute schlagen: ${esc(sug.next)}</b></div></div>` : ''}
    ${mode === 'active' ? `<button class="ex-rest" data-act="ed-rest">${icon('timer')} Pause ${rest ? fmtClock(rest) : 'aus'}</button>` : ''}
    <div class="sets">
      <div class="set-row head ${rowCls}"><span>Satz</span>${routine ? '' : '<span>Vorher</span>'}${cols.map((c) => `<span>${c}</span>`).join('')}<span></span></div>
      ${rows}
    </div>
    <button class="add-set" data-act="ed-add-set">${icon('plus')} Satz</button>
  </section>`;
}

export function editorHTML(ctx) {
  const blocks = ctx.w.exercises.map((e, i) => block(ctx, e, i)).join('');
  const empty = ctx.w.exercises.length ? '' : `<div class="empty small">${icon('dumbbell')}<p>Noch keine Übungen. Füge deine erste hinzu.</p></div>`;
  return `${empty}${blocks}<button class="btn btn-soft wide add-ex" data-act="ed-add-ex">${icon('plus')} Übung hinzufügen</button>`;
}

async function pickRest(current) {
  return actionSheet('Pausenzeit', REST_OPTIONS.map((v) => ({ label: v ? fmtClock(v) + ' min' : 'Keine Pause', value: String(v), on: v === current })));
}

export function editorActions(getCtx) {
  const at = (el) => {
    const ctx = getCtx();
    const b = el.closest('.ex-block');
    const i = +b.dataset.e;
    const e = ctx.w.exercises[i];
    const row = el.closest('.set-row');
    const j = row ? +row.dataset.s : -1;
    return { ctx, i, e, j, s: j >= 0 ? e.sets[j] : null, row, ex: getExercise(e.exId), block: b };
  };
  const commit = (ctx, rerender = true) => { ctx.persist(); if (rerender) ctx.rerender(); else ctx.onChange?.(); };

  return {
    'ed-add-ex': async () => {
      const ctx = getCtx();
      const ids = await openPicker();
      if (!ids.length) return;
      const startIdx = ctx.w.exercises.length;
      ids.forEach((id) => ctx.w.exercises.push(makeEntry(id)));
      if (ctx.mode === 'routine') ctx.w.exercises.slice(startIdx).forEach((e) => e.sets.forEach((s) => { s.weight = ''; s.reps = ''; }));
      commit(ctx);
      requestAnimationFrame(() => document.querySelector(`.ex-block[data-e="${startIdx}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    },
    'ed-add-set': (el) => {
      const { ctx, e } = at(el);
      const last = [...e.sets].reverse().find((s) => s.type !== 'W') || e.sets[e.sets.length - 1];
      const base = {};
      if (last) {
        base.type = last.type === 'W' ? 'N' : last.type;
        if (ctx.mode === 'routine') Object.assign(base, { weight: last.weight, reps: last.reps, time: last.time, dist: last.dist, dur: last.dur });
        else Object.assign(base, { tw: last.weight || last.tw, tr: last.reps || last.tr, tt: last.time || last.tt, tdist: last.dist || last.tdist, tdur: last.dur || last.tdur });
      }
      if (e.unilateral) e.sets.push(newSet({ ...base, side: 'L' }), newSet({ ...base, side: 'R' }));
      else e.sets.push(newSet(base));
      commit(ctx);
    },
    'ed-del-set': (el) => {
      const { ctx, e, j } = at(el);
      e.sets.splice(j, 1);
      commit(ctx);
    },
    'ed-fill': (el) => {
      const { row } = at(el);
      row.querySelectorAll('.set-in').forEach((inp) => {
        if (!inp.value && inp.placeholder && inp.placeholder !== '–') {
          inp.value = inp.placeholder;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
    },
    'ed-check': (el) => {
      const { ctx, e, s, row, ex } = at(el);
      unlockAudio();
      if (!s.done) {
        for (const f of FIELDS[ex.type] || FIELDS.w) {
          if (s[f] === '' || s[f] == null) {
            const inp = row.querySelector(`[data-f="${f}"]`);
            const ph = inp && inp.placeholder;
            if (ph && num(ph) != null) { s[f] = String(num(ph)); inp.value = ph; }
          }
        }
        if (!setComplete(s, ex.type)) {
          row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake');
          toast(ex.type === 't' ? 'Trag zuerst die Zeit ein' : 'Trag zuerst deine Wiederholungen ein');
          return;
        }
        s.done = true;
        row.classList.add('done', 'pop');
        setTimeout(() => row.classList.remove('pop'), 350);
        if (ctx.mode === 'active') {
          if (state.settings.vibrate) navigator.vibrate?.(12);
          const r = restOf(e.exId);
          if (r) startRest(r);
        }
      } else {
        s.done = false;
        row.classList.remove('done');
      }
      commit(ctx, false);
    },
    'ed-set-menu': async (el) => {
      const { ctx, e, j, s } = at(el);
      const opts = [
        { label: 'Normaler Satz', value: 'N', on: s.type === 'N' },
        { label: 'Aufwärmsatz (W)', value: 'W', on: s.type === 'W' },
        { label: 'Drop-Satz (D)', value: 'D', on: s.type === 'D' },
        { label: 'Bis zum Versagen (F)', value: 'F', on: s.type === 'F' },
      ];
      if (e.unilateral) opts.push({ label: 'Seite: Links', value: 'L', on: s.side === 'L' }, { label: 'Seite: Rechts', value: 'R', on: s.side === 'R' });
      opts.push({ label: 'Satz duplizieren', value: 'dup', icon: 'copy' }, { label: 'Satz löschen', value: 'del', icon: 'trash', danger: true });
      const v = await actionSheet('Satz', opts);
      if (!v) return;
      if ('NWDF'.includes(v)) s.type = v;
      else if (v === 'L' || v === 'R') s.side = v;
      else if (v === 'dup') e.sets.splice(j + 1, 0, { ...s, id: uid(), done: false });
      else if (v === 'del') e.sets.splice(j, 1);
      commit(ctx);
    },
    'ed-note': async (el) => {
      const { ctx, e } = at(el);
      const v = await promptDialog('Notiz zur Übung', { value: e.note, placeholder: 'z. B. Sitzhöhe 4, enger Griff …', multiline: true });
      if (v == null) return;
      e.note = v.trim();
      commit(ctx);
    },
    'ed-rest': async (el) => {
      const { e } = at(el);
      const v = await pickRest(restOf(e.exId));
      if (v == null) return;
      (state.exPrefs[e.exId] ||= {}).rest = +v;
      commit(getCtx());
      toast(`Pause für diese Übung: ${+v ? fmtClock(+v) + ' min' : 'aus'}`);
    },
    'ed-ex-menu': async (el) => {
      const { ctx, e, i, ex } = at(el);
      const n = ctx.w.exercises.length;
      const opts = [
        { label: e.note ? 'Notiz bearbeiten' : 'Notiz hinzufügen', value: 'note', icon: 'note' },
        ctx.mode === 'active' && { label: 'Pausenzeit ändern', value: 'rest', icon: 'timer' },
        { label: e.unilateral ? 'Einseitig (L/R) ausschalten' : 'Einseitig trainieren (L/R)', value: 'uni', icon: 'layers' },
        { label: 'Übung ersetzen', value: 'swap', icon: 'swap' },
        i > 0 && { label: 'Nach oben verschieben', value: 'upx', icon: 'up' },
        i < n - 1 && { label: 'Nach unten verschieben', value: 'downx', icon: 'arrowDown' },
        { label: 'Übung entfernen', value: 'del', icon: 'trash', danger: true },
      ].filter(Boolean);
      const v = await actionSheet(ex.name, opts);
      if (!v) return;
      if (v === 'note') {
        const t = await promptDialog('Notiz zur Übung', { value: e.note, placeholder: 'z. B. Sitzhöhe 4, enger Griff …', multiline: true });
        if (t == null) return;
        e.note = t.trim();
      } else if (v === 'rest') {
        const r = await pickRest(restOf(e.exId));
        if (r == null) return;
        (state.exPrefs[e.exId] ||= {}).rest = +r;
      } else if (v === 'uni') {
        e.unilateral = !e.unilateral;
        (state.exPrefs[e.exId] ||= {}).unilateral = e.unilateral;
        if (e.unilateral) {
          const out = [];
          for (const s of e.sets) { out.push({ ...s, side: 'L' }); out.push({ ...s, id: uid(), side: 'R', done: false }); }
          e.sets = out;
        } else {
          e.sets = e.sets.filter((s) => s.side !== 'R' || s.done).map((s) => ({ ...s, side: null }));
        }
      } else if (v === 'swap') {
        const ids = await openPicker({ multi: false, title: 'Übung ersetzen' });
        if (!ids.length) return;
        e.exId = ids[0];
      } else if (v === 'upx') {
        ctx.w.exercises.splice(i - 1, 0, ctx.w.exercises.splice(i, 1)[0]);
      } else if (v === 'downx') {
        ctx.w.exercises.splice(i + 1, 0, ctx.w.exercises.splice(i, 1)[0]);
      } else if (v === 'del') {
        if (e.sets.some((s) => s.done) && !(await confirmDialog('Übung entfernen?', 'Bereits erledigte Sätze gehen verloren.', 'Entfernen', true))) return;
        ctx.w.exercises.splice(i, 1);
      }
      commit(ctx);
    },
  };
}

export function editorInput(getCtx, ev) {
  const inp = ev.target;
  if (!inp.matches || !inp.matches('.set-in')) return false;
  const ctx = getCtx();
  const b = inp.closest('.ex-block'), r = inp.closest('.set-row');
  const s = ctx.w.exercises[+b.dataset.e].sets[+r.dataset.s];
  let v = inp.value.replace(',', '.').replace(/[^0-9.]/g, '');
  const parts = v.split('.');
  if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
  s[inp.dataset.f] = v;
  ctx.persist();
  ctx.onChange?.();
  return true;
}
