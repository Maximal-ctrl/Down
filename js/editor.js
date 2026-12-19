import { state, save, uid } from './store.js';
import { getExercise, MUSCLES } from './exercises.js';
import { lastSets, suggestion } from './stats.js';
import { esc, icon, fmt, num, fmtClock, actionSheet, promptDialog, confirmDialog, toast, unit, entryUnit, convW, roundW, eqChip, exThumb } from './util.js';
import { openPicker } from './picker.js';
import { startRest, startFree, stopRest, unlockAudio } from './timer.js';
import { FIELDS, newSet, restOf, makeEntry, setComplete, plates } from './workout.js';
import { openSheet } from './util.js';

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

function ssLetters(w) {
  const m = {}; let n = 0;
  for (const e of w.exercises) if (e.ss && !(e.ss in m)) m[e.ss] = String.fromCharCode(65 + (n++ % 26));
  return m;
}

function block(ctx, e, i, letters) {
  const ex = getExercise(e.exId);
  const mode = ctx.mode;
  const routine = mode === 'routine';
  const u = entryUnit(e);
  const prev = routine ? null : lastSets(e.exId, ctx.w.id, mode === 'edit' ? ctx.w.start : Infinity, u);
  const pm = prev ? matchPrev(e.sets, prev) : [];
  const labels = setLabels(e.sets);
  const fields = FIELDS[ex.type] || FIELDS.w;
  const cols = (COLS[ex.type] || COLS.w).map((c) => (c.includes('KG')
    ? `<button class="unit-tog" data-act="ed-unit" aria-label="Einheit für diese Übung wechseln (aktuell ${u})">${c.replace('KG', u === 'lbs' ? 'LBS' : 'KG')}<i>⇄</i></button>`
    : c));
  const rowCls = `${fields.length === 1 ? 'c1' : ''} ${routine ? 'r' : ''}`;
  const sug = mode === 'active' ? suggestion(e.exId, ctx.w.id, u) : null;
  const rest = restOf(e.exId);

  const rows = e.sets.map((s, j) => {
    const p = pm[j];
    return `<div class="set-row ${rowCls} t-${s.type} ${s.done ? 'done' : ''}" data-s="${j}">
      <button class="set-label" data-act="ed-set-menu" aria-label="Satztyp ändern">${labels[j]}${s.rpe ? `<sup class="rpe">@${String(s.rpe).replace('.', ',')}</sup>` : ''}</button>
      ${routine ? '' : `<button class="set-prev" data-act="ed-fill" aria-label="Vorherige Werte übernehmen">${esc(prevText(p, ex))}</button>`}
      ${fields.map((f) => `<input class="set-in" data-f="${f}" value="${esc(s[f])}" placeholder="${esc(routine ? '–' : placeholder(s, p, f))}" inputmode="${f === 'reps' || f === 'time' ? 'numeric' : 'decimal'}" enterkeyhint="next" autocomplete="off" aria-label="${f}">`).join('')}
      ${routine
        ? `<button class="set-check del" data-act="ed-del-set" aria-label="Satz löschen">${icon('x')}</button>`
        : `<button class="set-check" data-act="ed-check" aria-label="Satz abhaken">${icon('check')}</button>`}
    </div>`;
  }).join('');

  const prevSS = i > 0 && ctx.w.exercises[i - 1].ss === e.ss && e.ss;
  const nextSS = ctx.w.exercises[i + 1]?.ss === e.ss && e.ss;
  return `<section class="ex-block ${e.ss ? 'ss' : ''} ${prevSS ? 'ss-mid' : ''} ${nextSS ? 'ss-next' : ''}" data-e="${i}">
    ${e.ss && !prevSS ? `<div class="ss-tag">Superset ${letters[e.ss]}</div>` : ''}
    <div class="ex-head">
      ${mode === 'active' ? `<button class="ex-thumb" data-go="/exercise/${esc(ex.id)}" aria-label="Übung ansehen">${exThumb(ex)}</button>` : exThumb(ex)}
      <div class="ex-hl">
        ${mode === 'active' ? `<button class="ex-title" data-go="/exercise/${esc(ex.id)}">${esc(ex.name)}</button>` : `<div class="ex-title">${esc(ex.name)}</div>`}
        <div class="ex-sub">${eqChip(ex.equipment)}<span>${esc(MUSCLES[ex.muscle] || '')}</span>${e.unilateral ? '<b>Einseitig</b>' : ''}${(ex.type === 'w' || ex.type === 'b') && u !== unit() ? `<b>${u}</b>` : ''}</div>
      </div>
      <button class="icon-btn" data-act="ed-ex-menu" aria-label="Übungsoptionen">${icon('more')}</button>
    </div>
    ${e.note ? `<button class="ex-note" data-act="ed-note">${icon('note')}<span>${esc(e.note)}</span></button>` : ''}
    ${sug ? `<div class="ex-sugg">${icon('up')}<div><small>Letztes Mal: ${esc(sug.last)}</small><b>Heute schlagen: ${esc(sug.next)}</b></div></div>` : ''}
    <div class="sets">
      <div class="set-row head ${rowCls}"><span>Satz</span>${routine ? '' : '<span>Vorher</span>'}${cols.map((c) => `<span>${c}</span>`).join('')}<span></span></div>
      ${rows}
    </div>
    <div class="ex-foot">
      <button class="add-set" data-act="ed-add-set">${icon('plus')} Satz</button>
      ${mode === 'active' ? `<button class="ex-rest" data-act="ed-rest" aria-label="Pause einstellen">${icon('timer')} ${restMode() === 'free' ? 'Frei' : restMode() === 'off' || !rest ? 'Aus' : fmtClock(rest)}</button>` : ''}
    </div>
  </section>`;
}

/** Notizen (Sitzhöhe, Griff …) gelten fürs nächste Mal mit – pro Übung gemerkt */
function rememberNote(e) {
  const p = (state.exPrefs[e.exId] ||= {});
  if (e.note && p.note !== e.note) toast('Notiz gemerkt – steht beim nächsten Mal wieder da');
  if (e.note) p.note = e.note; else delete p.note;
  save();
}

export function editorHTML(ctx) {
  const letters = ssLetters(ctx.w);
  const blocks = ctx.w.exercises.map((e, i) => block(ctx, e, i, letters)).join('');
  const empty = ctx.w.exercises.length ? '' : `<div class="empty small">${icon('dumbbell')}<p>Noch keine Übungen. Füge deine erste hinzu.</p></div>`;
  if (ctx.mode === 'active') {
    return `${empty}${blocks}<div class="row2 ex-end"><button class="btn btn-soft add-ex" data-act="ed-add-ex">${icon('plus')} Übung</button><button class="btn btn-danger-soft" data-act="discard">${icon('trash')} Verwerfen</button></div>`;
  }
  return `${empty}${blocks}<button class="btn btn-soft wide add-ex" data-act="ed-add-ex">${icon('plus')} Übung hinzufügen</button>`;
}

export const REST_MODES = {
  auto: 'Countdown nach jedem Satz',
  free: 'Frei – ich entscheide selbst (nur Stoppuhr)',
  off: 'Aus – kein Timer',
};
export const restMode = () => state.settings.restMode || 'auto';

/** Pausenzeit wählen – oder ganz frei trainieren. Gibt Sekunden (String) oder 'free'/'off' zurück */
async function pickRest(current) {
  const m = restMode();
  return actionSheet('Pause', [
    { label: REST_MODES.free, value: 'free', icon: 'timer', on: m === 'free' },
    { label: REST_MODES.off, value: 'off', icon: 'x', on: m === 'off' },
    ...REST_OPTIONS.map((v) => ({ label: v ? `Countdown ${fmtClock(v)} min` : 'Keine Pause bei dieser Übung', value: String(v), on: m === 'auto' && v === current })),
  ]);
}

/** Ergebnis von pickRest anwenden: Modus global, Zeit pro Übung */
function applyRest(v, exId) {
  if (v === 'free' || v === 'off') {
    state.settings.restMode = v;
    if (v === 'off') stopRest();
    toast(v === 'free' ? 'Pause frei: Nach jedem Satz läuft nur eine Stoppuhr mit' : 'Pausen-Timer aus');
    return;
  }
  state.settings.restMode = 'auto';
  (state.exPrefs[exId] ||= {}).rest = +v;
  toast(`Pause für diese Übung: ${+v ? fmtClock(+v) + ' min' : 'aus'}`);
}

/** Einheit (kg/lbs) einer Übung wechseln – wird pro Übung gemerkt */
async function switchUnit(ctx, e, ex) {
  const from = entryUnit(e), to = from === 'lbs' ? 'kg' : 'lbs';
  const has = e.sets.some((s) => num(s.weight) != null || num(s.tw) != null);
  let convert = false;
  if (has) {
    const sample = e.sets.map((s) => num(s.weight) ?? num(s.tw)).find((v) => v != null);
    const v = await actionSheet(`${ex.name}: auf ${to} umstellen`, [
      { label: `Werte umrechnen (${fmt(sample)} ${from} → ${fmt(roundW(convW(sample, from, to), to))} ${to})`, value: 'conv', icon: 'swap' },
      { label: `Nur Einheit ändern (Zahlen waren schon ${to})`, value: 'label', icon: 'check' },
    ]);
    if (!v) return false;
    convert = v === 'conv';
  }
  if (convert) {
    const c = (x) => { const n = num(x); return n == null ? x : String(roundW(convW(n, from, to), to)); };
    e.sets.forEach((s) => { s.weight = c(s.weight); if (s.tw !== undefined) s.tw = c(s.tw); });
  }
  e.unit = to;
  (state.exPrefs[e.exId] ||= {}).unit = to;
  return true;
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
  const undoable = (ctx, msg) => {
    const snap = structuredClone(ctx.w.exercises);
    return () => toast(msg, { action: 'Rückgängig', onAction: () => { ctx.w.exercises = snap; commit(ctx); } });
  };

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
    'ed-unit': async (el) => {
      const { ctx, e, ex } = at(el);
      if (!(await switchUnit(ctx, e, ex))) return;
      commit(ctx);
      toast(`${ex.name} jetzt in ${entryUnit(e)} – wird für diese Übung gemerkt`);
    },
    'ed-del-set': (el) => {
      const { ctx, e, j } = at(el);
      const undo = undoable(ctx, 'Satz gelöscht');
      e.sets.splice(j, 1);
      commit(ctx);
      undo();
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
          const i = ctx.w.exercises.indexOf(e);
          const inSuperset = e.ss && ctx.w.exercises[i + 1]?.ss === e.ss;
          const r0 = restOf(e.exId), r = s.type === 'W' && r0 ? Math.min(r0, 60) : r0, m = restMode();
          if (inSuperset) toast('Superset – weiter zur nächsten Übung');
          else if (m === 'free') startFree();
          else if (m === 'auto' && r) startRest(r);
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
      const ex = getExercise(e.exId);
      if (ex.type === 'w' && ['Langhantel', 'SZ-Stange', 'Smith-Maschine'].includes(ex.equipment)) opts.push({ label: 'Scheiben-Rechner', value: 'plates', icon: 'calc' });
      if (ctx.mode !== 'routine') opts.push({ label: s.rpe ? `Anstrengung: RPE ${String(s.rpe).replace('.', ',')}` : 'Anstrengung (RPE) …', value: 'rpe', icon: 'flame' });
      opts.push({ label: 'Satz duplizieren', value: 'dup', icon: 'copy' }, { label: 'Satz löschen', value: 'del', icon: 'trash', danger: true });
      const v = await actionSheet('Satz', opts);
      if (!v) return;
      if (v === 'plates') {
        const row = el.closest('.set-row');
        const ph = row.querySelector('[data-f="weight"]')?.placeholder;
        return plateCalc(num(s.weight) || num(ph) || 60, ex.equipment === 'SZ-Stange', entryUnit(e));
      }
      if (v === 'rpe') {
        const r = await actionSheet('Wie schwer war der Satz?', [
          ...[[10, 'Nichts mehr drin'], [9.5, 'Vielleicht noch 1'], [9, 'Noch 1 Wdh.'], [8, 'Noch 2 Wdh.'], [7, 'Noch 3 Wdh.'], [6, 'Locker – 4+ übrig']]
            .map(([n, t]) => ({ label: `RPE ${String(n).replace('.', ',')} · ${t}`, value: String(n), on: +s.rpe === n })),
          s.rpe && { label: 'RPE entfernen', value: 'x', icon: 'x' },
        ].filter(Boolean));
        if (!r) return;
        s.rpe = r === 'x' ? undefined : String(r);
        return commit(ctx);
      }
      const undo = v === 'del' ? undoable(ctx, 'Satz gelöscht') : null;
      if ('NWDF'.includes(v)) s.type = v;
      else if (v === 'L' || v === 'R') s.side = v;
      else if (v === 'dup') e.sets.splice(j + 1, 0, { ...s, id: uid(), done: false });
      else if (v === 'del') e.sets.splice(j, 1);
      commit(ctx);
      undo?.();
    },
    'ed-note': async (el) => {
      const { ctx, e } = at(el);
      const v = await promptDialog('Notiz zur Übung', { value: e.note, placeholder: 'z. B. Sitzhöhe 4, enger Griff …', multiline: true });
      if (v == null) return;
      e.note = v.trim();
      rememberNote(e);
      commit(ctx);
    },
    'ed-rest': async (el) => {
      const { e } = at(el);
      const v = await pickRest(restOf(e.exId));
      if (v == null) return;
      applyRest(v, e.exId);
      commit(getCtx());
    },
    'ed-ex-menu': async (el) => {
      const { ctx, e, i, ex } = at(el);
      const n = ctx.w.exercises.length;
      const opts = [
        { label: e.note ? 'Notiz bearbeiten' : 'Notiz hinzufügen', value: 'note', icon: 'note' },
        ctx.mode === 'active' && { label: 'Pausenzeit ändern', value: 'rest', icon: 'timer' },
        { label: e.unilateral ? 'Einseitig (L/R) ausschalten' : 'Einseitig trainieren (L/R)', value: 'uni', icon: 'layers' },
        (ex.type === 'w' || ex.type === 'b') && { label: `Einheit: ${entryUnit(e)} → ${entryUnit(e) === 'lbs' ? 'kg' : 'lbs'}`, value: 'unit', icon: 'swap' },
        ex.type === 'w' && { label: 'Aufwärmsätze berechnen', value: 'warm', icon: 'up' },
        { label: 'Übung ersetzen', value: 'swap', icon: 'swap' },
        i < n - 1 && !(e.ss && ctx.w.exercises[i + 1].ss === e.ss) && { label: 'Superset mit nächster Übung', value: 'ss', icon: 'link' },
        e.ss && { label: 'Aus Superset lösen', value: 'unss', icon: 'link' },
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
        rememberNote(e);
      } else if (v === 'rest') {
        const r = await pickRest(restOf(e.exId));
        if (r == null) return;
        applyRest(r, e.exId);
      } else if (v === 'unit') {
        if (!(await switchUnit(ctx, e, ex))) return;
        toast(`${ex.name} jetzt in ${entryUnit(e)} – wird für diese Übung gemerkt`);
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
      } else if (v === 'warm') {
        const u = entryUnit(e);
        const firstWork = e.sets.findIndex((x) => x.type !== 'W');
        const row = document.querySelector(`.ex-block[data-e="${i}"] .set-row[data-s="${Math.max(0, firstWork)}"] [data-f="weight"]`);
        const guess = num(e.sets[firstWork]?.weight) || num(e.sets[firstWork]?.tw) || num(row?.placeholder);
        const t = await promptDialog('Arbeitsgewicht', { value: guess ? String(guess).replace('.', ',') : '', placeholder: `z. B. 80 (${u})`, inputmode: 'decimal', ok: 'Aufwärmen berechnen' });
        if (t == null) return;
        const w = num(t.replace(',', '.'));
        if (!w || w <= 0) return toast('Bitte ein Gewicht eingeben');
        const ramp = warmups(w, u, ex.equipment);
        if (!ramp.length) return toast('Gewicht zu leicht für Aufwärmsätze');
        const undo = undoable(ctx, `${ramp.length} Aufwärmsätze hinzugefügt`);
        const keep = e.sets.filter((x) => x.type !== 'W' || x.done);
        const mk = (r) => {
          const o = { type: 'W' };
          if (ctx.mode === 'routine') Object.assign(o, { weight: String(r.w), reps: String(r.r) }); else Object.assign(o, { tw: String(r.w), tr: String(r.r) });
          return o;
        };
        const add = [];
        for (const r of ramp) {
          if (e.unilateral) add.push(newSet({ ...mk(r), side: 'L' }), newSet({ ...mk(r), side: 'R' }));
          else add.push(newSet(mk(r)));
        }
        e.sets = [...add, ...keep];
        keep.filter((x) => x.type !== 'W').forEach((x) => { if (!x.weight && ctx.mode !== 'routine' && !x.tw) x.tw = String(w); });
        commit(ctx);
        return undo();
      } else if (v === 'swap') {
        const ids = await openPicker({ multi: false, title: 'Übung ersetzen', similarTo: e.exId });
        if (!ids.length) return;
        e.exId = ids[0];
      } else if (v === 'upx') {
        ctx.w.exercises.splice(i - 1, 0, ctx.w.exercises.splice(i, 1)[0]);
      } else if (v === 'downx') {
        ctx.w.exercises.splice(i + 1, 0, ctx.w.exercises.splice(i, 1)[0]);
      } else if (v === 'ss') {
        const next = ctx.w.exercises[i + 1];
        const id = e.ss || next.ss || uid();
        const old = next.ss;
        e.ss = id;
        if (old && old !== id) ctx.w.exercises.forEach((x) => { if (x.ss === old) x.ss = id; });
        next.ss = id;
        toast('Superset erstellt – Pause erst nach der letzten Übung');
      } else if (v === 'unss') {
        const id = e.ss;
        e.ss = null;
        const rest = ctx.w.exercises.filter((x) => x.ss === id);
        if (rest.length < 2) rest.forEach((x) => { x.ss = null; });
      } else if (v === 'del') {
        const undo = undoable(ctx, `${ex.name} entfernt`);
        ctx.w.exercises.splice(i, 1);
        const id = e.ss;
        if (id && ctx.w.exercises.filter((x) => x.ss === id).length < 2) ctx.w.exercises.forEach((x) => { if (x.ss === id) x.ss = null; });
        commit(ctx);
        return undo();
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

/* ---------- Aufwärmsätze ---------- */
/** Rampe zum Arbeitsgewicht: ~40/60/80 % mit fallenden Wdh., gerundet auf greifbare Scheiben */
export function warmups(work, u = unit(), equipment = '') {
  const bar = /Langhantel|Smith/.test(equipment) ? (u === 'lbs' ? 45 : 20) : 0;
  const step = u === 'lbs' ? 5 : (/Kurzhantel/.test(equipment) ? 2 : 2.5);
  const rd = (v) => Math.max(bar, Math.round(v / step) * step);
  const out = [];
  const plan = work >= (u === 'lbs' ? 225 : 100) ? [[0, 10], [0.4, 8], [0.6, 5], [0.8, 3], [0.9, 1]]
    : work >= (u === 'lbs' ? 95 : 40) ? [[0, 10], [0.5, 8], [0.7, 5], [0.85, 2]]
      : [[0.5, 10], [0.75, 5]];
  for (const [f, r] of plan) {
    const w = f === 0 ? (bar || rd(work * 0.3)) : rd(work * f);
    if (w <= 0 || w >= work) continue;
    if (out.length && w <= out[out.length - 1].w) continue;
    out.push({ w, r });
  }
  return out;
}

/* ---------- Scheiben-Rechner ---------- */
export function plateCalc(weight, ez = false, u = unit()) {
  const bars = u === 'lbs' ? [45, 35, 25, 15] : ez ? [10, 7.5, 20] : [20, 15, 10];
  let bar = bars[0], total = weight;
  const html = `<div class="dlg plates">
    <h3>Scheiben-Rechner</h3>
    <label class="field"><span>Gesamtgewicht (${u})</span><input class="input" id="pc-w" inputmode="decimal" value="${String(total).replace('.', ',')}"></label>
    <div class="field"><span>Stange</span><div class="seg" id="pc-bar">${bars.map((b) => `<button data-act="bar" data-v="${b}" class="${b === bar ? 'on' : ''}">${fmt(b)} ${u}</button>`).join('')}</div></div>
    <div id="pc-out"></div>
    <button class="btn btn-soft wide" data-close>Fertig</button></div>`;
  const s = openSheet(html, {
    onAction: (a, el) => {
      if (a === 'bar') { bar = +el.dataset.v; s.el.querySelectorAll('#pc-bar button').forEach((b) => b.classList.toggle('on', b === el)); draw(); }
    },
  });
  const out = s.el.querySelector('#pc-out');
  const draw = () => {
    const r = plates(total, bar, u);
    if (total < bar) { out.innerHTML = `<p class="muted">Das Gewicht ist leichter als die Stange.</p>`; return; }
    const max = u === 'lbs' ? 45 : 25;
    out.innerHTML = `<div class="pc-vis"><i class="pc-bar"></i>${r.out.map((p) => `<i class="pc-plate" style="height:${40 + (p / max) * 60}%"><b>${fmt(p)}</b></i>`).join('') || '<span class="muted">Nur die Stange</span>'}</div>
      <p class="pc-txt">Pro Seite: <b>${r.out.length ? r.out.map((p) => fmt(p)).join(' + ') + ' ' + u : 'keine Scheiben'}</b></p>
      ${r.rest ? `<p class="muted">Nicht exakt möglich – es fehlen ${fmt(r.rest)} ${u}.</p>` : ''}`;
  };
  s.el.querySelector('#pc-w').addEventListener('input', (e) => { total = num(e.target.value) || 0; draw(); });
  draw();
}
