import { state, save } from './store.js';
import { fmtClock, icon, toast } from './util.js';
import { getExercise } from './exercises.js';
import { MOBILITY } from './homedata.js';

let iv = null, actx = null, built = false;

export function unlockAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch { /* kein Audio */ }
}

export function beep() {
  if (!state.settings.sound || !actx) return;
  [0, 0.22, 0.44].forEach((t, i) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine';
    o.frequency.value = i === 2 ? 1320 : 880;
    o.connect(g); g.connect(actx.destination);
    const st = actx.currentTime + t;
    g.gain.setValueAtTime(0.0001, st);
    g.gain.exponentialRampToValueAtTime(0.35, st + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, st + 0.18);
    o.start(st); o.stop(st + 0.2);
  });
}

/** Kurzer Einzelton (Countdown, Wechsel) */
export function tone(freq = 880, dur = 0.12, vol = 0.25) {
  if (!state.settings.sound || !actx) return;
  const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
  o.frequency.value = freq; o.connect(g); g.connect(actx.destination);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.02);
}

function el() { return document.getElementById('rest'); }

function build() {
  el().innerHTML = `<button class="rest-mob" data-act="rest-mob" hidden></button><div class="rest-card">
    <div class="rest-bar"><i></i></div>
    <button class="rest-btn" data-act="rest-minus">−15</button>
    <div class="rest-mid"><small>Pause</small><b class="rest-time">0:00</b><small class="rest-next"></small></div>
    <button class="rest-btn" data-act="rest-plus">+15</button>
    <button class="rest-skip" data-act="rest-skip">${icon('x')}</button>
  </div>`;
  built = true;
}

export function startRest(sec) {
  if (!state.active || !sec) return;
  state.active.rest = { end: Date.now() + sec * 1000, total: sec };
  save();
  run();
}

/** Freie Pause: kein Countdown, nur eine mitlaufende Stoppuhr seit dem letzten Satz */
export function startFree() {
  if (!state.active) return;
  state.active.rest = { start: Date.now(), free: true };
  save();
  run();
}

export const FREE_MAX = 15 * 60; // danach blendet sich die Stoppuhr von selbst aus

export function restoreRest() {
  const r = state.active?.rest;
  if (!r) return;
  if (r.free ? Date.now() - r.start < FREE_MAX * 1000 : r.end > Date.now()) run();
}

function run() {
  clearInterval(iv);
  if (!built) build();
  el().classList.add('show');
  document.body.classList.add('has-rest');
  tick();
  iv = setInterval(tick, 250);
}

/** Mobilität in der Satzpause (freiwillig): im Stehen, für einen Bereich, der gerade nicht arbeitet */
const UPPER = /brust|ruecken|schulter|bizeps|trizeps|unterarm|nacken|trapez|lat/;
function restMove(r) {
  if (!state.settings.restMob || r.free || r.total < 60) return null;
  const last = [...(state.active?.exercises || [])].reverse().find((e) => e.sets.some((s) => s.done));
  const up = last && UPPER.test(getExercise(last.exId).muscle || '') && getExercise(last.exId).muscle !== 'unterer_ruecken';
  const no = state.settings.noMove || [], areas = up ? ['huefte', 'beine', 'fuss'] : ['schultern', 'nacken', 'hand'];
  const pool = MOBILITY.filter((m) => m.desk && !m.towel && areas.includes(m.area) && !no.includes(m.id));
  const n = (state.active?.exercises || []).reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
  return pool.length ? pool[n % pool.length] : null;
}
let lastMob = '';
function showMob(r) {
  const b = el().querySelector('.rest-mob'), left = r.free ? 0 : (r.end - Date.now()) / 1000, m = left > 15 ? restMove(r) : null, id = m?.id || '';
  if (id === lastMob) return;
  lastMob = id; b.hidden = !m; b.dataset.id = id;
  if (m) b.innerHTML = `${icon('yoga')}<span>Nebenbei: <b>${m.name}</b></span>${icon('chev')}`;
}

/** Nächster offener Satz – damit man in der Pause weiß, was kommt */
function nextUp() {
  for (const e of state.active?.exercises || []) {
    const s = e.sets.find((x) => !x.done);
    if (!s) continue;
    const w = s.weight || s.tw, r = s.reps || s.tr;
    const v = w && r ? ` · ${String(w).replace('.', ',')} × ${r}` : r ? ` · ${r} Wdh.` : '';
    return `Gleich: ${getExercise(e.exId).name}${v}`;
  }
  return '';
}
let warned = false, lastNext = null;

function tick() {
  const r = state.active?.rest;
  if (!r) return stopRest();
  const card = el().querySelector('.rest-card');
  card.classList.toggle('free', !!r.free);
  showMob(r);
  if (r.free) {
    const sec = (Date.now() - r.start) / 1000;
    if (sec >= FREE_MAX) return stopRest();
    el().querySelector('.rest-mid small').textContent = 'Seit letztem Satz';
    el().querySelector('.rest-time').textContent = fmtClock(Math.floor(sec));
    return;
  }
  el().querySelector('.rest-mid small').textContent = 'Pause';
  const nx = nextUp();
  if (nx !== lastNext) { lastNext = nx; el().querySelector('.rest-next').textContent = nx; }
  const left = (r.end - Date.now()) / 1000;
  card.classList.toggle('soon', left <= 10 && left > 0);
  if (left <= 10 && left > 9 && !warned && r.total > 20) {
    warned = true;
    if (state.settings.vibrate) navigator.vibrate?.(40);
  }
  if (left > 10) warned = false;
  if (left <= 0) {
    stopRest();
    beep();
    if (state.settings.vibrate) navigator.vibrate?.([220, 100, 220]);
    toast('Pause vorbei – nächster Satz! 💪');
    return;
  }
  el().querySelector('.rest-time').textContent = fmtClock(Math.ceil(left));
  el().querySelector('.rest-bar i').style.transform = `scaleX(${Math.max(0, left / r.total)})`;
}

export function stopRest() {
  clearInterval(iv);
  if (state.active) { state.active.rest = null; save(); }
  el()?.classList.remove('show');
  el()?.querySelector('.rest-card')?.classList.remove('soon');
  document.body.classList.remove('has-rest');
}

export function adjustRest(d) {
  const r = state.active?.rest;
  if (!r || r.free) return;
  r.end += d * 1000;
  r.total = Math.max(1, r.total + d);
  save();
  tick();
}

/* ---------- Bildschirm anlassen ---------- */
let lock = null;
export async function keepAwake(on) {
  try {
    if (on && state.settings.keepAwake && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      if (!lock) {
        lock = await navigator.wakeLock.request('screen');
        lock.addEventListener('release', () => { lock = null; });
      }
    } else if (!on && lock) {
      await lock.release();
      lock = null;
    }
  } catch { /* nicht unterstützt */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (state.active) keepAwake(true);
    if (state.active?.rest) tick();
  }
});
