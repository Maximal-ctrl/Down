// Übungs-Vorschau: Animation mit rot markierten Zielmuskeln, Ausführung, Varianten, Alternativen
import { state, save } from './store.js';
import { allExercises, getExercise, MUSCLES, TYPES } from './exercises.js';
import { esc, icon, openSheet, eqChip, exThumb, exUnit, toast } from './util.js';
import { bodyMap, exerciseLevels } from './anatomy.js';
import { howTo, mountMove, patternOf } from './moves.js';
import { familyOf } from './search.js';
import { exerciseHistory, records, bestSetText } from './stats.js';
import { relDay } from './util.js';

export const isFav = (id) => state.favEx.includes(id);
export function toggleFav(id) {
  const k = state.favEx.indexOf(id);
  if (k >= 0) state.favEx.splice(k, 1); else state.favEx.unshift(id);
  save(true);
  return k < 0;
}

const byFamily = new Map();
function family(ex) {
  if (!byFamily.size) for (const e of allExercises()) { const f = familyOf(e); (byFamily.get(f) || byFamily.set(f, []).get(f)).push(e); }
  return (byFamily.get(familyOf(ex)) || []).filter((e) => e.id !== ex.id);
}

/** Andere Übungen für denselben Muskel mit gleichem Bewegungsmuster (z. B. wenn das Gerät besetzt ist) */
export function alternatives(ex, n = 8) {
  const fam = familyOf(ex), pat = patternOf(ex);
  const seen = new Set([fam]);
  const out = [];
  for (const e of allExercises()) {
    if (e.muscle !== ex.muscle || e.mod) continue;
    const f = familyOf(e);
    if (seen.has(f) || patternOf(e) !== pat) continue;
    seen.add(f);
    out.push(e);
  }
  // Klassiker (Grunddatenbank) zuerst, dann gängige Geräte
  const rank = (e) => (e.id.startsWith('x-') ? 2 : 0) + (['Band', 'Sonstiges', 'Landmine', 'Medizinball', 'Schlingentrainer'].includes(e.equipment) ? 1 : 0);
  return out.sort((a, b) => rank(a) - rank(b)).slice(0, n);
}

function mine(ex) {
  const u = exUnit(ex.id);
  const hist = exerciseHistory(ex.id, u);
  if (!hist.length) return `<div class="exi-mine none">${icon('info')}<span>Noch nicht gemacht – die Werte erscheinen hier nach deinem ersten Satz.</span></div>`;
  const r = records(ex.id, Infinity, null, u);
  const last = hist[0];
  const work = last.sets.filter((s) => s.type !== 'W');
  const best = r.best ? bestSetText(r.best, ex, u) : '';
  return `<div class="exi-mine">
    <div><small>Zuletzt · ${esc(relDay(last.w.start))}</small><b>${work.slice(0, 4).map((s) => esc(bestSetText(s, ex, u))).join('<i>·</i>') || '–'}</b></div>
    ${best ? `<div><small>Bester Satz</small><b class="accent">${icon('trophy')} ${esc(best)}</b></div>` : ''}
    <div><small>Gemacht</small><b>${hist.length}×</b></div>
  </div>`;
}

function html(ex, { pickLabel, selected }) {
  const h = howTo(ex);
  const vars = family(ex).slice(0, 24);
  const alts = alternatives(ex);
  const sec = (ex.secondary || []).filter((m) => MUSCLES[m]);
  return `<div class="exi">
    <div class="exi-top">
      <button class="icon-btn" data-close aria-label="Schließen">${icon('x')}</button>
      <span class="exi-kick">${esc(TYPES[ex.type] || '')}</span>
      <button class="icon-btn exi-fav ${isFav(ex.id) ? 'on' : ''}" data-act="exi-fav" aria-label="Favorit">${icon('star')}</button>
    </div>
    <div class="exi-scroll">
      <div class="exi-hero">
        <div class="exi-move" id="exi-move"></div>
        <div class="exi-map">${bodyMap(exerciseLevels(ex), { mode: 'target' })}</div>
      </div>
      <h2 class="exi-name">${esc(ex.name)}</h2>
      <div class="exi-tags">
        <span class="mtag p">${esc(MUSCLES[ex.muscle] || '')}</span>${sec.map((m) => `<span class="mtag s">${esc(MUSCLES[m])}</span>`).join('')}${eqChip(ex.equipment)}
      </div>
      <p class="exi-legend"><span><i class="lg-p"></i>Zielmuskel</span><span><i class="lg-s"></i>arbeitet mit</span></p>
      ${mine(ex)}
      <h3 class="exi-h">So geht's</h3>
      <ol class="howto">${h.steps.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
      ${h.tempo ? `<p class="howto-tip">${icon('timer')} ${esc(h.tempo)}</p>` : ''}
      ${h.tip ? `<p class="howto-tip">${icon('info')} ${esc(h.tip)}</p>` : ''}
      ${vars.length ? `<h3 class="exi-h">Varianten <span class="count">${vars.length}</span></h3>
        <div class="exi-vars">${vars.map((e) => `<button class="exi-var" data-act="exi-go" data-id="${esc(e.id)}">${esc(e.mod || e.name.replace(/^[^(,]*[(,]\s*/, '').replace(/\)$/, '') || e.name)}<small>${esc(e.equipment)}</small></button>`).join('')}</div>` : ''}
      ${alts.length ? `<h3 class="exi-h">Alternativen <small>gleicher Muskel – z. B. wenn das Gerät besetzt ist</small></h3>
        <div class="exi-alts">${alts.map((e) => `<button class="exi-alt" data-act="exi-go" data-id="${esc(e.id)}">${exThumb(e)}<span><b>${esc(e.name)}</b><small>${esc(e.equipment)}</small></span>${icon('chev', 'faint')}</button>`).join('')}</div>` : ''}
    </div>
    <div class="exi-foot">
      ${ex.missing ? '' : `<button class="btn btn-soft" data-act="exi-detail">${icon('chart')} Verlauf</button>`}
      ${pickLabel ? `<button class="btn ${selected ? 'btn-soft sel' : 'btn-primary'} grow" data-act="exi-pick">${selected ? `${icon('check')} Ausgewählt – entfernen` : `${icon('plus')} ${esc(pickLabel)}`}</button>` : ''}
    </div>
  </div>`;
}

/**
 * Öffnet die Vorschau. Ergebnis: { act: 'pick' | 'detail', id } oder null
 * isSel(id) → ob die Übung schon ausgewählt ist
 */
export function openExerciseInfo(id, { pickLabel = 'Hinzufügen', isSel = () => false } = {}) {
  return new Promise((resolve) => {
    let ex = getExercise(id), mover = null, result = null;
    const s = openSheet('<div class="exi-host"></div>', {
      full: true,
      cls: 'exi-modal',
      onClose: () => { mover?.stop(); resolve(result); },
      onAction: (act, el, close) => {
        if (act === 'exi-go') { ex = getExercise(el.dataset.id); paint(); s.el.querySelector('.exi-scroll').scrollTop = 0; }
        else if (act === 'exi-fav') { const on = toggleFav(ex.id); el.classList.toggle('on', on); toast(on ? 'Zu Favoriten hinzugefügt' : 'Aus Favoriten entfernt'); }
        else if (act === 'exi-pick') { result = { act: 'pick', id: ex.id }; close(); }
        else if (act === 'exi-detail') { result = { act: 'detail', id: ex.id }; close(); }
      },
    });
    const host = s.el.querySelector('.exi-host');
    function paint() {
      mover?.stop();
      host.innerHTML = html(ex, { pickLabel, selected: isSel(ex.id) });
      const box = host.querySelector('#exi-move');
      mover = mountMove(box, ex);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) mover.play(); else mover.stop();
    }
    paint();
  });
}
