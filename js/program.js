// Zuhause & Mobilität: 30-Tage-Programme (~10 Minuten), 100er-Challenge, einzelne Einheiten, 100+ Mobilitätsübungen.
// Freiwillig: Auf „Heute“ erscheint nur etwas, wenn ein Programm läuft. Verpasste Tage verfallen nicht –
// es geht einfach mit dem nächsten Tag weiter.
import { state, save, uid } from './store.js';
import { esc, icon, toast, openSheet, actionSheet, confirmDialog, promptDialog, confetti, normalize, num, fmt } from './util.js';
import { unlockAudio, keepAwake, tone, beep } from './timer.js';
import { go, refresh, back } from './nav.js';
import { kcalOf } from './activity.js';
import { dk, invalidate, miniReminder, miniTime, pushReminders } from './habits.js';
import { getExercise } from './exercises.js';
import { setFigure } from './athlete.js';
import { AREAS, MOBILITY, PROGRAMS, HUNDREDS, LEVELS, move, dayPlan, quickPlan, planSec, isRest, hundredGoal, OWN, ownPlan, ownKind } from './homedata.js';

const N = (p) => p?.days || 30;
const OWNM = { name: 'Mein Programm', icon: '✨', color: '#5B6CF0', desc: '' };
const rest = (p, d) => (p.key === 'own' ? ownKind(p.mix, d) !== 'kraft' : isRest(p.key, d));
const restName = (p, d) => (p.key === 'own' && ownKind(p.mix, d) === 'mob' ? 'Mobilität' : 'Erholung');
const S = () => state.settings;
const list = () => (state.programs ||= []);
const running = () => list().filter((p) => !p.ended).sort((a, b) => b.created - a.created);
const find = (id) => list().find((p) => p.id === id);
const nextDay = (p) => { for (let d = 1; d <= N(p); d++) if (!p.done?.[d]) return d; return 0; };
const nDone = (p) => Object.keys(p.done || {}).length;
const doneToday = (p) => Object.values(p.done || {}).some((t) => dk(t) === dk());
const skipIds = () => S().noMove || [];
const planOf = (p, d) => p.key === 'own' ? ownPlan(p.mix, p.min, d, p.level, skipIds()) : dayPlan(p.key, d, p.level, skipIds());
const mins = (pl) => Math.max(1, Math.round(planSec(pl) / 60));
const meta = (p) => (p.key === 'hundred' ? { name: move(p.item)?.name || '100er-Challenge', icon: '💯', color: '#8B5CF6', desc: '' } : p.key === 'own' ? (p.name ? { ...OWNM, name: p.name } : OWNM) : PROGRAMS[p.key] || PROGRAMS.ganz);
const mscl = (m) => ({ p: m.p, muscle: m.muscle, secondary: m.secondary, name: m.name });
const title = (p) => (p.key === 'hundred' ? `100er: ${meta(p).name}` : meta(p).name);
const buzz = (v) => { if (S().vibrate) navigator.vibrate?.(v); };
const progRing = (v, size, stroke, c) => { const r = (size - stroke) / 2, C = 2 * Math.PI * r; return `<svg class="pg-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" class="bg"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" class="fg" style="stroke:${c}" stroke-dasharray="${(C * Math.min(1, v)).toFixed(1)} ${C.toFixed(1)}"/></svg>`; };
const bar = (t, to, right = '') => `<header class="bar"><button class="icon-btn" data-act="pg-back" data-to="${to}" aria-label="Zurück">${icon('back')}</button><h2 class="bar-title">${esc(t)}</h2><div class="bar-right">${right}</div></header>`;

/* ---------- Kurz-Check: Vorher/Nachher am Anfang, in der Mitte, am Ende ---------- */
const CHECK = {
  ganz: ['Kniebeugen in 60 Sekunden', 'Stück'], core: ['Unterarmstütz, so lange es sauber geht', 'Sekunden'], beine: ['Kniebeugen in 60 Sekunden', 'Stück'], ober: ['Liegestütze am Stück, auch auf Knien', 'Stück'],
  sanft: ['Vom Stuhl aufstehen in 30 Sekunden', 'Mal'], mob: ['Vorbeuge: Abstand Fingerspitzen zum Boden', 'cm', 1], buero: ['Hände hinter dem Rücken: Abstand der Finger', 'cm', 1],
};
const cDays = (p) => (N(p) === 30 ? [1, 15, 30] : N(p) === 14 ? [1, 7, 14] : [1, N(p)]);
/** Welcher Check gerade ansteht (der jüngste erreichte, noch ohne Wert) */
const checkDue = (p) => { const d = nextDay(p) || N(p) + 1; const c = cDays(p).filter((x) => d >= x).pop(); return CHECK[p.key] && c && p.tests?.[c] == null ? c : 0; };
function checkCard(p) {
  const c = CHECK[p.key];
  if (!c) return '';
  const t = p.tests || {}, due = checkDue(p), have = cDays(p).filter((d) => t[d] != null);
  if (!have.length && !due) return '';
  const a = t[have[0]], b = t[have[have.length - 1]], diff = have.length > 1 ? b - a : 0, good = c[2] ? diff < 0 : diff > 0;
  return `<section class="card pg-check"><div class="pg-ch"><b>Kurz-Check</b><small>${esc(c[0])}</small></div>
    <div class="pg-facts">${cDays(p).map((d) => `<button data-act="pg-check" data-id="${p.id}" data-d="${d}" ${(nextDay(p) || 99) < d ? 'disabled' : ''}><b>${t[d] != null ? fmt(t[d], 1) : '–'}</b><small>Tag ${d}</small></button>`).join('')}</div>
    ${diff ? `<p>${good ? `${fmt(Math.abs(diff), 1)} ${c[1]} besser als an Tag ${have[0]}.` : 'Schwankt von Tag zu Tag. Bleib einfach dran.'}</p>` : due ? `<p>Freiwillig: Trag heute einen Wert ein, dann siehst du am Ende den Unterschied.</p>` : ''}</section>`;
}
async function askCheck(p, d) {
  const c = CHECK[p.key], v = await promptDialog(`${c[0]} (${c[1]})`, { value: p.tests?.[d] ?? '', inputmode: 'decimal', placeholder: 'Wert eintragen' });
  if (v == null) return;
  const n = num(v), t = { ...p.tests };
  if (String(v).trim() === '' || n == null || Number.isNaN(n) || n < 0) delete t[d]; else t[d] = Math.min(9999, n);
  p.tests = t; save(true); refresh();
}
/** Mobilitäts-Minuten dieser Woche (Mo–So) */
function weekMob() {
  const m = new Date(); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return (state.activities || []).filter((a) => a.mob && a.ts >= m.getTime()).reduce((x, a) => x + (a.dur || 0), 0);
}

/* ---------- Karte auf „Heute“ ---------- */
export function programCard() {
  const s = state.session;
  const resume = s && !s.finished ? `<button class="card pg-now" data-go="/session" style="--c:${esc(s.color || '#22A6A0')}"><span class="pg-ic">${icon('play')}</span><span class="pg-t"><b>${esc(s.title)}</b><small>Unterbrochen bei ${s.i + 1} von ${s.plan.length} – weitermachen</small></span>${icon('chev')}</button>` : '';
  const cards = running().filter((p) => !resume || s.prog?.id !== p.id).slice(0, 3).map((p) => {
    const m = meta(p), d = nextDay(p), t = doneToday(p);
    if (!d) return '';
    if (p.key === 'hundred') {
      const c = p.count?.[dk()] || 0, g = goalToday(p);
      return `<div class="card pg-now" style="--c:${m.color}"><button class="pg-open" data-go="/program/${p.id}"><span class="pg-prog">${progRing(c / g, 46, 5, m.color)}<b>${c}</b></span><span class="pg-t"><b>${esc(m.name)}</b><small>${c >= g ? 'Für heute geschafft' : `noch ${g - c} · Tag ${d} von ${N(p)}`}</small></span></button>${c >= g ? `<span class="pg-ok">${icon('check')}</span>` : `<button class="btn btn-soft sm" data-act="pg-add" data-id="${p.id}" data-n="10">+10</button>`}</div>`;
    }
    const pl = planOf(p, d);
    return `<button class="card pg-now" data-go="/program/${p.id}" style="--c:${m.color}"><span class="pg-prog">${progRing(nDone(p) / N(p), 46, 5, m.color)}<b>${t ? icon('check') : d}</b></span>
      <span class="pg-t"><b>${esc(m.name)}</b><small>${t ? `Für heute geschafft · ${nDone(p)} von ${N(p)}` : `Tag ${d}${rest(p, d) ? ` · ${restName(p, d)}` : ''} · ${mins(pl)} min`}</small></span>${icon('chev')}</button>`;
  }).join('');
  return resume + cards;
}

/* ---------- Übersicht ---------- */
/* ---------- Beweglichkeits-Check: 6 Selbsttests → schwächste Bereiche → passendes Programm ---------- */
const TESTS = [
  ['nacken', 'neckTurn', 'Kopf drehen', 'Aufrecht sitzen oder stehen und den Kopf langsam zur Seite drehen. Wie weit kommst du?', ['Kaum bis zur Hälfte', 'Fast über die Schulter', 'Kinn über der Schulter']],
  ['schultern', 'towelBack', 'Hände hinter dem Rücken', 'Ein Arm greift von oben, einer von unten. Nimm die schlechtere Seite.', ['Weit auseinander', 'Fingerspitzen berühren sich', 'Hände greifen ineinander']],
  ['ruecken', 'sitTwist', 'Drehen im Sitzen', 'Setz dich aufrecht hin und dreh den Oberkörper zur Seite, die Hüfte bleibt vorn.', ['Es blockiert früh', 'Ich sehe zur Seite', 'Ich sehe hinter mich']],
  ['huefte', 'butterfly', 'Schmetterling', 'Im Sitzen die Fußsohlen aneinander, Knie sinken lassen.', ['Knie bleiben weit oben', 'Etwa auf halber Höhe', 'Knie fast am Boden']],
  ['beine', 'forwardFold', 'Vorbeuge', 'Mit gestreckten Knien langsam nach vorn beugen. Wohin reichen deine Finger?', ['Bis zum Schienbein', 'Bis zu den Füßen', 'Bis zum Boden']],
  ['fuss', 'deepSquat', 'Tiefe Hocke', 'Füße schulterbreit, so tief wie es geht. Bleiben die Fersen unten?', ['Fersen heben ab', 'Nur mit Festhalten', 'Sitzt locker']],
];
const mobTests = () => S().mobTests || [];
const bars = (r, old) => `<div class="mt-bars">${TESTS.map(([k]) => `<div><span>${AREAS[k]}</span><i class="v${r[k]}"><em style="width:${[28, 62, 100][r[k]]}%"></em></i><small>${['Ausbaufähig', 'Ordentlich', 'Sehr gut'][r[k]]}${old && old[k] !== undefined && old[k] !== r[k] ? (r[k] > old[k] ? ' ↑' : ' ↓') : ''}</small></div>`).join('')}</div>`;
const weakest = (r) => TESTS.map(([k]) => k).sort((a, b) => r[a] - r[b]).slice(0, 2);
function testRow() {
  const l = mobTests(), last = l[l.length - 1], d = last ? Math.floor((Date.now() - last.t) / 864e5) : 0;
  return `<button class="card pg-hund" data-act="mob-test"><span class="pg-emo">🎯</span><span class="pg-t"><b>Beweglichkeits-Check</b><small>${last ? `${d < 1 ? 'Heute gemacht' : d === 1 ? 'Gestern gemacht' : `Vor ${d} Tagen gemacht`}${d >= 28 ? '. Zeit für einen Vergleich.' : ` · am meisten Luft: ${weakest(last.r).map((k) => AREAS[k]).join(', ')}`}` : 'Sechs kurze Tests zeigen, wo es klemmt, und stellen dir ein Programm zusammen'}</small></span>${icon('chev')}</button>`;
}
export function testSheet() {
  const l = mobTests(), last = l[l.length - 1];
  let i = last ? -1 : 0, r = last ? last.r : {}, f = null, saved = !!last;
  const old = () => { const x = mobTests(); return x.length > 1 ? x[x.length - 2].r : null; };
  const html = () => {
    if (i >= 0) { const [, , n, t, a] = TESTS[i]; return `<div class="mt"><div class="ps-segs" style="--c:#22A6A0">${TESTS.map((_, j) => `<i class="${j < i ? 'ok' : j === i ? 'on' : ''}"></i>`).join('')}</div><div class="pg-fig big" id="mt-fig"></div><h3>${n}</h3><p>${t}</p>
      <div class="mt-a">${a.map((x, j) => `<button class="btn btn-soft wide" data-act="ans" data-v="${j}">${x}</button>`).join('')}</div>${i ? '<button class="link sm" data-act="prev">Zurück</button>' : '<p class="fine">Vorher kurz warm machen und nur so weit gehen, wie es ohne Schmerz geht.</p>'}</div>`; }
    const w = weakest(r), top = TESTS.every(([k]) => r[k] === 2);
    return `<div class="mt"><h3>Deine Beweglichkeit</h3>${bars(r, old())}<p>${top ? 'Überall sehr gut. Mit etwas Bewegung am Tag bleibt das so.' : `Am meisten Luft: ${w.map((k) => AREAS[k]).join(' und ')}. Darauf ist das Programm ausgelegt.`}</p>
      <button class="btn btn-primary wide lg" data-act="prog">14 Tage, 10 Minuten starten</button><button class="btn btn-ghost wide" data-act="again">Check wiederholen</button><p class="fine">Grobe Orientierung zum Vergleichen mit dir selbst, kein medizinischer Test.</p></div>`;
  };
  const show = async () => {
    f?.stop(); f = null;
    const b = s.el.querySelector('.sheet'); b.innerHTML = html(); b.scrollTop = 0;
    const box = b.querySelector('#mt-fig'), at = i;
    if (box) { const { mountFigure } = await loadFig(); if (box.isConnected && at === i) { f = mountFigure(box, { p: TESTS[i][1], muscle: 'ganzkoerper', secondary: [], name: TESTS[i][2] }); f.play(); } }
  };
  const s = openSheet('', { onClose: () => { f?.stop(); if (location.hash === '#/program') refresh(); }, onAction: (a, el, close) => {
    if (a === 'ans') { r = { ...r, [TESTS[i][0]]: +el.dataset.v }; i = i === TESTS.length - 1 ? -1 : i + 1; if (i < 0 && !saved) { S().mobTests = [...mobTests(), { t: Date.now(), r }].slice(-12); saved = true; save(true); } show(); }
    if (a === 'prev') { i--; show(); }
    if (a === 'again') { i = 0; r = {}; saved = false; show(); }
    if (a === 'prog') {
      const mix = weakest(r).map((k) => 'm:' + k), same = running().find((p) => p.key === 'own' && nextDay(p) && p.mix.join() === mix.join());
      const p = same || { id: uid(), key: 'own', name: 'Beweglicher werden', mix, min: 10, days: 14, level: S().homeLevel ?? 1, created: Date.now(), done: {} };
      if (!same) { list().push(p); save(true); }
      close(); go('/program/' + p.id);
    }
  } });
  show();
}

/** Wer die Übungen vormacht (gilt überall in der App) */
export async function figureSheet() {
  const c = S().figure || 'm';
  const v = await actionSheet('Wer macht dir die Übungen vor?', [{ label: 'Frau', value: 'w', icon: c === 'w' ? 'check' : 'user' }, { label: 'Mann', value: 'm', icon: c === 'm' ? 'check' : 'user' }]);
  if (!v || v === c) return;
  S().figure = v; setFigure(v); save(true); refresh();
}
/** Jeden Tag eine andere, ohne Matte machbare Übung */
const moveOfDay = () => { const l = MOBILITY.filter((m) => m.desk && !skipIds().includes(m.id)), p = l.length ? l : MOBILITY; return p[(Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) * 7) % p.length]; };
export const programsView = {
  mount(root) { observe(root); },
  unmount() { io?.disconnect(); },
  render() {
    const run = running().filter(nextDay), fin = list().filter((p) => p.ended || !nextDay(p));
    return `${bar('Zuhause & Mobilität', '/training', `<button class="icon-btn" data-act="pg-figure" aria-label="Figur wählen">${icon('user')}</button>`)}
    <p class="pg-lead">Kurze Einheiten ohne Geräte. Alles freiwillig – such dir aus, was heute passt.</p>
    ${run.length || (state.session && !state.session.finished) ? `<h2 class="sec">Läuft gerade</h2><div class="pg-list">${programCard()}</div>` : ''}
    <h2 class="sec">Nur heute</h2>
    <div class="pg-quick">
      ${[['Ganzkörper', 'ganz', '#E0762C', 'bolt', '10 min Kraft'], ['Rücken', 'ruecken', '#3B82F6', 'yoga', 'Mobilität'], ['Nacken & Schultern', 'nacken,schultern', '#8B5CF6', 'yoga', 'Mobilität'], ['Hüfte & Beine', 'huefte,beine', '#22A6A0', 'yoga', 'Mobilität']].map(([n, k, c, ic, t]) => `<button class="card" data-act="pg-quick" data-k="${k}" data-n="${esc(n)}" style="--c:${c}"><span class="pg-ic">${icon(ic)}</span><b>${esc(n)}</b><small>${t}</small></button>`).join('')}
    </div>
    ${(() => { const m = moveOfDay(); return `<button class="card pg-hund pg-daily" data-act="pg-move" data-m="${m.id}"><span class="pg-fig sm" data-fig="${m.id}"></span><span class="pg-t"><small>Übung des Tages · 1 Minute</small><b>${esc(m.name)}</b></span>${icon('chev')}</button>`; })()}
    ${(() => { const w = weekMob(); return w ? `<div class="card pg-week"><span class="pg-prog">${progRing(w / 10, 46, 5, '#22A6A0')}<b>${w}</b></span><span class="pg-t"><b>Mobilität diese Woche</b><small>${w >= 10 ? 'Gut 10 Minuten pro Woche reichen für mehr Beweglichkeit. Hast du.' : `Noch ${10 - w} Minuten bis 10. So viel reicht laut Studien pro Woche schon.`}</small></span></div>` : ''; })()}
    <h2 class="sec">Programme, rund 10 Minuten</h2>
    <div class="list pg-progs">${Object.entries(PROGRAMS).map(([k, m]) => `<button class="row" data-act="pg-new" data-k="${k}" style="--c:${m.color}"><span class="pg-emo">${m.icon}</span><span class="row-txt"><b>${esc(m.name)}</b><small>${esc(m.desc)}</small></span>${icon('chev', 'faint')}</button>`).join('')}<button class="row" data-act="pg-own" style="--c:${OWNM.color}"><span class="pg-emo">${OWNM.icon}</span><span class="row-txt"><b>Selbst zusammenstellen</b><small>Bereiche, Minuten und Länge frei wählen</small></span>${icon('chev', 'faint')}</button></div>
    <h2 class="sec">100er-Challenge</h2>
    <button class="card pg-hund" data-act="pg-hund"><span class="pg-emo">💯</span><span class="pg-t"><b>Eine Bewegung, jeden Tag</b><small>Zum Beispiel das Handtuch hinter den Rücken. Du sammelst über den Tag in kleinen Portionen und steigerst dich auf 100.</small></span>${icon('chev')}</button>
    <h2 class="sec">Beweglichkeit</h2>
    ${testRow()}
    <button class="card pg-hund" data-go="/mobility"><span class="pg-emo">📚</span><span class="pg-t"><b>${MOBILITY.length} Mobilitätsübungen</b><small>Mit bewegter Figur und kurzer Anleitung, nach Körperbereich</small></span>${icon('chev')}</button>
    <button class="card pg-hund" data-act="pg-restmob" role="switch" aria-checked="${!!S().restMob}"><span class="pg-emo">⏱️</span><span class="pg-t"><b>In der Satzpause</b><small>Beim Krafttraining ab 60 s Pause eine Übung im Stehen vorschlagen</small></span><span class="switch ${S().restMob ? 'on' : ''}"></span></button>
    ${fin.length ? `<h2 class="sec">Abgeschlossen</h2><div class="list">${fin.map((p) => `<button class="row" data-go="/program/${p.id}"><span class="pg-emo">${meta(p).icon}</span><span class="row-txt"><b>${esc(title(p))}</b><small>${nDone(p)} von ${N(p)} Tagen</small></span>${icon('chev', 'faint')}</button>`).join('')}</div>` : ''}
    <p class="fine pg-safe">Bewege dich nur im schmerzfreien Bereich. Bei Verletzungen, Schwangerschaft oder Beschwerden vorher ärztlich abklären.</p>`;
  },
  actions: {
    'pg-back': (el) => back(el.dataset.to),
    'pg-move': (el) => moveSheet(el.dataset.m),
    'pg-new': (el) => startSheet(el.dataset.k),
    'pg-hund': () => hundredSheet(),
    'pg-own': () => ownSheet(),
    'mob-test': () => testSheet(),
    'pg-restmob': (el) => { const on = S().restMob = !S().restMob; save(true); el.setAttribute('aria-checked', on); el.querySelector('.switch').classList.toggle('on', on); },
    'pg-figure': () => figureSheet(),
    'pg-add': (el) => addCount(find(el.dataset.id), +el.dataset.n),
    'pg-quick': (el) => quickSheet(el.dataset.k, el.dataset.n),
  },
};
export const programActions = { 'pg-add': (el) => addCount(find(el.dataset.id), +el.dataset.n) };

function quickSheet(k, name) {
  if (k === 'ganz') return begin({ title: 'Ganzkörper', color: PROGRAMS.ganz.color, plan: dayPlan('ganz', [1, 2, 3, 5, 6, 7, 9, 10, 11][new Date().getDate() % 9], S().homeLevel ?? 1, skipIds()), met: 7 });
  let min = 10;
  const html = () => `<div class="sheet-title">${esc(name)}</div><div class="seg pg-seg">${[5, 10, 15].map((m) => `<button data-act="m" data-v="${m}" class="${m === min ? 'on' : ''}">${m} min</button>`).join('')}</div>
    <button class="btn btn-primary wide lg" data-act="go">${icon('play')} Starten</button>`;
  const s = openSheet(html(), { onAction: (a, el, close) => {
    if (a === 'm') { min = +el.dataset.v; s.el.querySelector('.sheet').innerHTML = html(); }
    if (a === 'go') { close(); begin({ title: name, color: '#22A6A0', plan: quickPlan(k.split(','), min, new Date().getDate(), skipIds()), met: 3, mob: 1 }); }
  } });
}

const daySeg = (d) => `<div class="seg pg-seg">${[7, 14, 30].map((n) => `<button data-act="days" data-v="${n}" class="${n === d ? 'on' : ''}">${n} Tage</button>`).join('')}</div>`;
const redraw = (s, html, t) => { const b = s.el.querySelector('.sheet'), y = b.scrollTop; b.innerHTML = html(); b.scrollTop = y; const i = b.querySelector('#pg-time'); if (i) i.value = t; };
/** Passend zum Krafttraining: aufwärmen davor, runterkommen danach (freiwillig) */
const BODY = { brust: ['schultern'], ruecken: ['ruecken'], unterer_ruecken: ['ruecken', 'huefte'], trapez: ['nacken'], schultern: ['schultern'], bizeps: ['schultern', 'hand'], trizeps: ['schultern'], unterarme: ['hand'], bauch: ['ruecken'], quadrizeps: ['huefte', 'beine'], beinbeuger: ['beine'], gesaess: ['huefte'], adduktoren: ['huefte'], waden: ['fuss', 'beine'], ganzkoerper: ['ganz'], cardio: ['beine', 'huefte'] };
const areasOf = (w) => { const n = {}; for (const e of w.exercises || []) for (const a of BODY[getExercise(e.exId)?.muscle] || []) n[a] = (n[a] || 0) + 1; const l = Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 3); return l.length ? l : ['ganz', 'huefte']; };
export const extraRow = (w, kind) => `<button class="card pg-hund pg-extra" data-act="pg-extra" data-k="${kind}" data-id="${w.id}"><span class="pg-emo">${kind === 'warm' ? '🔥' : '🧘'}</span><span class="pg-t"><b>${kind === 'warm' ? 'Aufwärmen, 3 Minuten' : 'Runterkommen, 5 Minuten'}</b><small>${areasOf(w).map((a) => AREAS[a]).join(', ')}</small></span>${icon('chev')}</button>`;
export function startExtra(w, kind) {
  const ar = areasOf(w), seed = new Date().getDate();
  if (kind === 'warm') {
    const pools = [...ar, 'ganz'].map((a) => MOBILITY.filter((m) => m.area === a && !m.hold && !skipIds().includes(m.id))).filter((l) => l.length), ids = new Set();
    for (let i = 0; ids.size < 5 && i < 24; i++) { const l = pools[i % pools.length]; ids.add(l[(seed + i) % l.length].id); }
    return begin({ title: 'Aufwärmen', color: '#E0762C', plan: [...ids].map((id) => ({ id, sec: 32, rest: 5, part: 'Aufwärmen' })), met: 3.5, mob: 1 });
  }
  return begin({ title: 'Runterkommen', color: '#22A6A0', plan: quickPlan(ar, 5, seed, skipIds()), met: 2.5, mob: 1 });
}
const levelSeg = (lv) => `<div class="seg pg-seg">${LEVELS.map(([n], i) => `<button data-act="lv" data-v="${i}" class="${i === lv ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const remField = (t) => `<label class="pg-rem"><span><b>Tägliche Erinnerung</b><small>Legt die Gewohnheit „10 Minuten zu Hause“ an. Leer lassen für keine.</small></span><input class="input" type="time" id="pg-time" value="${esc(t)}" step="300"></label>`;

function startSheet(k) {
  const m = PROGRAMS[k];
  let lv = S().homeLevel ?? 1, days = 30;
  const time = miniTime();
  const old = running().find((p) => p.key === k && nextDay(p));
  if (old) return go('/program/' + old.id);
  const html = () => { const pl = dayPlan(k, 1, lv, skipIds()); return `<div class="pg-start" style="--c:${m.color}">
      <div class="pg-emo big">${m.icon}</div><h3>${esc(m.name)}</h3><p>${esc(m.desc)}</p>
      <div class="pg-facts"><div><b>${days}</b><small>Tage</small></div><div><b>${mins(pl)}</b><small>Minuten</small></div><div><b>0</b><small>Geräte</small></div></div>
      ${daySeg(days)}${levelSeg(lv)}
      <p class="fine">${m.note ? esc(m.note) : m.mobility ? 'Jeden Tag ein anderer Bereich. Mit der Stufe wächst nur die Haltezeit.' : `${[25, 30, 35][lv]} s Arbeit, ${[20, 15, 10][lv]} s Pause. Jede Woche etwas mehr Arbeit, die Einheit bleibt gleich lang. Jeder vierte Tag ist zur Erholung.`}</p>
      ${remField(time)}
      <button class="btn btn-primary wide lg" data-act="go">${days} Tage starten</button>
      <p class="fine center">Verpasst du einen Tag, geht es einfach dort weiter. Nichts verfällt.</p></div>`; };
  const s = openSheet(html(), { onAction: (a, el, close) => {
    const t = s.el.querySelector('#pg-time')?.value || '';
    if (a === 'lv' || a === 'days') { if (a === 'lv') lv = +el.dataset.v; else days = +el.dataset.v; redraw(s, html, t); }
    if (a === 'go') {
      S().homeLevel = lv;
      const p = { id: uid(), key: k, level: lv, days, created: Date.now(), done: {} };
      list().push(p); save(true); close();
      if (t !== time) miniReminder(t);
      go('/program/' + p.id);
    }
  } });
}

/** Eigenes Programm zusammenstellen */
function ownSheet() {
  let lv = S().homeLevel ?? 1, days = 30, min = 10, mix = ['k:core', 'm:ruecken'];
  const time = miniTime();
  const chips = (o, c) => `<div class="chips pg-chips">${Object.entries(o).map(([k, n]) => `<button class="chip ${mix.includes(c + k) ? 'on' : ''}" data-act="mix" data-v="${c + k}">${esc(n)}</button>`).join('')}</div>`;
  const html = () => { const f = mix.some((x) => x[0] === 'k'), m = mix.some((x) => x[0] === 'm'); return `<div class="pg-start" style="--c:${OWNM.color}"><div class="pg-emo big">${OWNM.icon}</div><h3>Mein Programm</h3>
      <div class="field"><span>Kraft</span>${chips(OWN, 'k:')}</div>
      <div class="field"><span>Mobilität</span>${chips(AREAS, 'm:')}</div>
      <div class="seg pg-seg">${[5, 10, 15].map((n) => `<button data-act="min" data-v="${n}" class="${n === min ? 'on' : ''}">${n} min</button>`).join('')}</div>
      ${daySeg(days)}${f ? levelSeg(lv) : ''}
      <p class="fine">${f && m ? 'Kraft und Mobilität wechseln sich Tag für Tag ab.' : f ? 'Jeder vierte Tag ist zur Erholung.' : m ? 'Jeden Tag lockere Bewegung, immer etwas anders gemischt.' : 'Wähle mindestens einen Bereich aus.'}</p>
      ${remField(time)}
      <button class="btn btn-primary wide lg" data-act="go" ${mix.length ? '' : 'disabled'}>${days} Tage starten</button></div>`; };
  const s = openSheet(html(), { onAction: (a, el, close) => {
    const t = s.el.querySelector('#pg-time')?.value || '', v = el.dataset.v;
    if (a === 'mix') mix = mix.includes(v) ? mix.filter((x) => x !== v) : [...mix, v];
    if (a === 'min') min = +v; if (a === 'days') days = +v; if (a === 'lv') lv = +v;
    if (a !== 'go') return redraw(s, html, t);
    if (!mix.length) return;
    const p = { id: uid(), key: 'own', mix, min, level: lv, days, created: Date.now(), done: {} };
    list().push(p); save(true); close();
    if (t !== time) miniReminder(t);
    go('/program/' + p.id);
  } });
}

function hundredSheet() {
  let item = 'sh1', lv = 0;
  const time = miniTime();
  const html = () => `<div class="pg-start" style="--c:#8B5CF6"><div class="pg-emo big">💯</div><h3>100er-Challenge</h3><p>Such dir eine Bewegung aus. In kleinen Portionen über den Tag, zum Beispiel 10 Stück bei jeder Kaffeepause.</p>
      <div class="chips pg-chips">${HUNDREDS.map((id) => `<button class="chip ${id === item ? 'on' : ''}" data-act="it" data-v="${id}">${esc(move(id).name)}</button>`).join('')}</div>
      <div class="field"><span>Start bei</span><div class="seg pg-seg">${[30, 50, 80].map((n, i) => `<button data-act="lv" data-v="${i}" class="${i === lv ? 'on' : ''}">${n} am Tag</button>`).join('')}</div></div>
      ${remField(time)}
      <button class="btn btn-primary wide lg" data-act="go">30 Tage starten</button>
      <p class="fine center">Nur im schmerzfreien Bereich. Zwickt es, mach kleinere Bewegungen oder weniger.</p></div>`;
  const s = openSheet(html(), { onAction: (a, el, close) => {
    const t = s.el.querySelector('#pg-time')?.value || '';
    if (a === 'it' || a === 'lv') { if (a === 'it') item = el.dataset.v; else lv = +el.dataset.v; const y = s.el.querySelector('.sheet').scrollTop; s.el.querySelector('.sheet').innerHTML = html(); s.el.querySelector('.sheet').scrollTop = y; s.el.querySelector('#pg-time').value = t; }
    if (a === 'go') {
      const p = { id: uid(), key: 'hundred', item, level: lv, created: Date.now(), done: {}, count: {} };
      list().push(p); save(true); close();
      if (t !== time) miniReminder(t);
      go('/program/' + p.id);
    }
  } });
}

/* ---------- 100er: zählen ---------- */
/** Tagesziel: solange heute schon erledigt, zählt das Ziel dieses Tages */
function goalToday(p) {
  const d = Object.entries(p.done || {}).find(([, t]) => dk(t) === dk());
  return hundredGoal(d ? +d[0] : nextDay(p) || N(p), p.level);
}
function addCount(p, n) {
  if (!p) return;
  const k = dk(), g = goalToday(p), was = p.count?.[k] || 0, now = Math.max(0, was + n);
  p.count = { ...p.count, [k]: now };
  buzz(10);
  const day = nextDay(p);
  if (was < g && now >= g && !doneToday(p) && day) {
    p.done = { ...p.done, [day]: Date.now() };
    state.activities.push({ id: uid(), ts: Date.now(), exId: 'x-mobility', name: `${now}× ${meta(p).name}`, dur: 0, dist: 0, note: `100er-Challenge, Tag ${day} von ${N(p)}`, mob: 1, mini: 1, prog: { id: p.id, day } });
    invalidate(); pushReminders(); confetti();
    toast(day === N(p) ? `${N(p)} Tage durchgezogen. Stark.` : 'Für heute geschafft 💯');
  }
  save(true); refresh();
}

/* ---------- Gemeinsam: Programm als Link weitergeben (steckt komplett im Link, kein Server nötig) ---------- */
export const joinCode = (p) => ['mit-' + p.key, N(p), p.level, ...(p.key === 'hundred' ? [p.item] : p.key === 'own' ? [p.min, p.mix.map((x) => x[0] + x.slice(2)).join('-')] : [])].join('_');
export function parseJoin(code) {
  if (!/^mit-[\w-]{1,120}$/.test(code)) return null;
  const [k, days, level, a, b] = String(code).replace(/^mit-/, '').split('_');
  const p = { key: k, days: +days, level: +level };
  if (![7, 14, 30].includes(p.days) || ![0, 1, 2].includes(p.level)) return null;
  if (k === 'hundred') return HUNDREDS.includes(a) ? { ...p, item: a, days: 30, count: {} } : null;
  if (k === 'own') {
    const mix = [...new Set((b || '').split('-').map((x) => `${x[0]}:${x.slice(1)}`))].filter((x) => (x[0] === 'k' ? Object.hasOwn(OWN, x.slice(2)) : x[0] === 'm' && Object.hasOwn(AREAS, x.slice(2))));
    return mix.length && [5, 10, 15].includes(+a) ? { ...p, min: +a, mix } : null;
  }
  return Object.hasOwn(PROGRAMS, k) ? p : null;
}
async function invite(p) {
  const url = `${location.origin}${location.pathname}#/program/${joinCode(p)}`, text = `Mach mit: ${N(p)} Tage „${meta(p).name}“ in Down.`;
  if (navigator.share) { try { await navigator.share({ title: 'Down', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link kopiert'); } catch { toast('Teilen geht auf diesem Gerät nicht'); }
}
const ownDesc = (p) => p.mix.map((x) => (x[0] === 'k' ? OWN : AREAS)[x.slice(2)]).join(', ');
function joinHTML(code) {
  const p = parseJoin(code);
  if (!p) return `${bar('Einladung', '/program')}<div class="empty">${icon('info')}<p>Dieser Link ist unvollständig. Lass ihn dir noch einmal schicken.</p></div>`;
  const m = meta(p);
  return `${bar('Einladung', '/program')}<section class="card pg-fin" style="--c:${m.color}"><div class="pg-emo big">${m.icon}</div><h3>${esc(m.name)}</h3><p>${esc(p.key === 'own' ? ownDesc(p) : p.key === 'hundred' ? 'Eine Bewegung, in kleinen Portionen über den Tag.' : m.desc)}</p>
    <div class="pg-facts"><div><b>${N(p)}</b><small>Tage</small></div>${p.key === 'hundred' ? `<div><b>${hundredGoal(1, p.level)}</b><small>am ersten Tag</small></div>` : `<div><b>${mins(planOf(p, 1))}</b><small>Minuten</small></div>`}<div><b>${LEVELS[p.level][0]}</b><small>Stufe</small></div></div>
    <button class="btn btn-primary wide lg" data-act="pg-join" data-code="${esc(code)}">Mitmachen</button><p class="fine">Freiwillig. Die Stufe kannst du später jederzeit ändern.</p></section>`;
}

/* ---------- Programm-Seite ---------- */
let fig = null, figs = [];
const loadFig = () => import('./figures.js');
const grid30 = (p, cur) => `<div class="pg-grid">${Array.from({ length: N(p) }, (_, i) => { const d = i + 1, ok = p.done?.[d], r = p.key !== 'hundred' && rest(p, d) && !(p.key === 'own' && ownKind(p.mix, 1) === 'mob'); return `<button data-act="pg-day" data-d="${d}" class="${ok ? 'ok' : ''} ${d === cur ? 'cur' : ''} ${r ? 'rest' : ''}" aria-label="Tag ${d}${ok ? ', erledigt' : ''}${r ? ', Erholung' : ''}">${ok ? icon('check') : r ? icon(p.key === 'own' && ownKind(p.mix, d) === 'mob' ? 'yoga' : 'moon') : d}</button>`; }).join('')}</div>`;
const planList = (pl) => { let part = ''; return pl.map((s) => { const m = move(s.id); const h = s.part !== part ? `<div class="pg-part">${esc((part = s.part))}</div>` : ''; return `${h}<button class="row" data-act="pg-move" data-m="${s.id}"><span class="pg-sec">${s.sec} s</span><span class="row-txt"><b>${esc(m.name)}</b>${m.side ? '<small>Seite nach der Hälfte wechseln</small>' : m.towel ? '<small>Handtuch bereitlegen</small>' : ''}</span>${icon('info', 'faint')}</button>`; }).join(''); };

export const programView = {
  render(id) {
    if (id?.startsWith('mit-')) return joinHTML(id);
    const p = find(id);
    if (!p) { setTimeout(() => go('/program', true)); return ''; }
    const m = meta(p), d = nextDay(p), n = nDone(p);
    const head = `${bar('', '/program', `<button class="icon-btn" data-act="pg-menu" data-id="${id}" aria-label="Optionen">${icon('more')}</button>`)}
      <div class="pg-hero" style="--c:${m.color}"><div><h1 class="title">${esc(m.name)}</h1><p>${p.key === 'hundred' ? '100er-Challenge' : LEVELS[p.level][0]} · ${n} von ${N(p)} Tagen</p></div><span class="pg-prog lg">${progRing(n / N(p), 74, 7, m.color)}<b>${Math.round((n / N(p)) * 100)}<i>%</i></b></span></div>`;
    if (!d) return `${head}<section class="card pg-fin" style="--c:${m.color}"><div class="pg-emo big">🏆</div><h3>${N(p)} Tage geschafft</h3><p>Du hast es durchgezogen. Such dir das nächste Ziel aus oder starte eine Stufe höher.</p><button class="btn btn-primary wide" data-act="pg-again" data-id="${id}">Noch einmal${p.level < 2 ? ', eine Stufe höher' : ''}</button><button class="btn btn-ghost wide" data-go="/program">Anderes Programm</button></section>${checkCard(p)}${grid30(p, 0)}`;
    if (p.key === 'hundred') {
      const c = p.count?.[dk()] || 0, g = goalToday(p), mv = move(p.item);
      return `${head}<section class="card pg-count" style="--c:${m.color}">
        <div class="pg-fig" id="pg-fig"></div>
        <div class="pg-cnt">${progRing(c / g, 168, 13, m.color)}<div><b>${c}</b><small>von ${g} heute</small></div></div>
        <div class="pg-plus">${[1, 5, 10, 20].map((x) => `<button class="btn btn-soft" data-act="pg-add" data-id="${id}" data-n="${x}">+${x}</button>`).join('')}</div>
        ${c ? `<button class="link sm" data-act="pg-add" data-id="${id}" data-n="-5">5 zurücknehmen</button>` : ''}
        <p class="pg-how">${esc(mv.text)}</p></section>
        <h2 class="sec">Deine ${N(p)} Tage</h2>${grid30(p, d)}<p class="fine">Das Tagesziel steigt alle drei Tage bis auf 100.</p>`;
    }
    const pl = planOf(p, d), t = doneToday(p), s = state.session;
    const open = s && !s.finished && s.prog?.id === id;
    return `${head}
      ${grid30(p, d)}
      <section class="card pg-day" style="--c:${m.color}"><div><b>${t ? 'Für heute geschafft' : `Tag ${d}`}</b><small>${t ? `Morgen: Tag ${d}, ${mins(pl)} Minuten` : `${rest(p, d) ? `${restName(p, d)}: locker bewegen` : pl.length + ' Übungen'} · ${mins(pl)} Minuten`}</small></div>
        <button class="btn ${t ? 'btn-soft' : 'btn-primary'} wide lg" data-act="pg-go" data-id="${id}" data-d="${d}">${icon('play')} ${open ? 'Fortsetzen' : t ? `Tag ${d} schon heute machen` : 'Starten'}</button></section>
      ${checkCard(p)}
      <h2 class="sec">${t ? `Tag ${d}` : 'Heute'}</h2><div class="list pg-plan">${planList(pl)}</div>`;
  },
  async mount(root, id) {
    const p = find(id), box = root.querySelector('#pg-fig');
    if (p && box) { const { mountFigure } = await loadFig(); if (box.isConnected) { fig = mountFigure(box, mscl(move(p.item))); fig.play(); } }
  },
  unmount() { fig?.stop(); fig = null; },
  actions: {
    'pg-back': (el) => back(el.dataset.to),
    'pg-add': (el) => addCount(find(el.dataset.id), +el.dataset.n),
    'pg-move': (el) => moveSheet(el.dataset.m),
    'pg-invite': (el) => invite(find(el.dataset.id)),
    'pg-join': (el) => {
      const j = parseJoin(el.dataset.code); if (!j) return;
      const same = running().find((p) => nextDay(p) && joinCode({ ...p, level: 0 }) === joinCode({ ...j, level: 0 }));
      if (same) { toast('Läuft bei dir schon'); return go('/program/' + same.id, true); }
      const p = { ...j, id: uid(), created: Date.now(), done: {} };
      list().push(p); save(true); toast('Du bist dabei'); go('/program/' + p.id, true);
    },
    'pg-check': (el) => askCheck(find(el.dataset.id), +el.dataset.d),
    'pg-go': (el) => { const p = find(el.dataset.id), s = state.session; if (s && !s.finished && s.prog?.id === p.id) { unlockAudio(); return go('/session'); } startDay(p, +el.dataset.d); },
    'pg-again': (el) => { const o = find(el.dataset.id), p = { ...o, id: uid(), level: Math.min(2, o.level + 1), created: Date.now(), done: {}, count: {}, tests: {}, ended: 0 }; list().push(p); save(true); go('/program/' + p.id); },
    'pg-day': (el) => {
      const p = find(location.hash.split('/').pop()), d = +el.dataset.d;
      if (p.key === 'hundred') return toast(`Tag ${d}: Ziel ${hundredGoal(d, p.level)}`);
      const pl = planOf(p, d);
      openSheet(`<div class="sh-top"><b>Tag ${d}</b><button class="icon-btn" data-close aria-label="Schließen">${icon('close')}</button></div><p class="muted" style="margin-top:-8px">${rest(p, d) ? `${restName(p, d)} · ` : ''}${mins(pl)} Minuten${p.done?.[d] ? ' · erledigt am ' + new Date(p.done[d]).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }) : ''}</p>
        <button class="btn ${p.done?.[d] ? 'btn-soft' : 'btn-primary'} wide" data-act="go">${icon('play')} ${p.done?.[d] ? 'Wiederholen' : 'Diesen Tag starten'}</button><div class="pg-plan" style="margin-top:12px">${planList(pl)}</div>`,
      { onAction: (a, e2, close) => { if (a === 'pg-move') return moveSheet(e2.dataset.m); if (a === 'go') { close(); startDay(p, d); } } });
    },
    'pg-menu': async (el) => {
      const p = find(el.dataset.id);
      const v = await actionSheet(title(p), [
        ...(p.key === 'hundred' ? [] : LEVELS.map(([n, t], i) => ({ label: `Stufe: ${n} (${t})`, value: 'l' + i, icon: p.level === i ? 'check' : 'bolt' }))),
        { label: 'Freunde einladen', value: 'invite', icon: 'share' },
        ...(p.key === 'own' ? [{ label: 'Umbenennen', value: 'name', icon: 'edit' }] : []),
        { label: 'Von vorn beginnen', value: 'reset', icon: 'refresh' },
        ...(p.ended ? [] : [{ label: 'Programm beenden', value: 'end', icon: 'archive' }]),
        { label: 'Löschen', value: 'del', icon: 'trash', danger: true },
      ]);
      if (v?.[0] === 'l') { p.level = +v[1]; S().homeLevel = p.level; }
      else if (v === 'invite') return invite(p);
      else if (v === 'name') { const t = await promptDialog('Programm benennen', { value: p.name || OWNM.name }); if (t == null) return; p.name = t.trim().slice(0, 40); }
      else if (v === 'reset') { if (!(await confirmDialog('Von vorn beginnen?', 'Dein Fortschritt in diesem Programm wird zurückgesetzt. Einträge im Kalender bleiben.', 'Zurücksetzen', true))) return; p.done = {}; p.count = {}; p.tests = {}; p.ended = 0; }
      else if (v === 'end') { p.ended = Date.now(); save(true); toast('Beendet – du findest es unter „Abgeschlossen“'); return go('/program', true); }
      else if (v === 'del') { if (!(await confirmDialog('Programm löschen?', 'Einträge im Kalender bleiben erhalten.', 'Löschen', true))) return; state.programs = list().filter((x) => x.id !== p.id); invalidate(); save(true); return go('/program', true); }
      else return;
      invalidate(); save(true); refresh();
    },
  },
};
function startDay(p, d) {
  const pl = planOf(p, d), m = meta(p);
  begin({ title: `${m.name} · Tag ${d}`, color: m.color, plan: pl, prog: { id: p.id, day: d }, mob: m.mobility || rest(p, d) ? 1 : 0, met: m.mobility || rest(p, d) ? 3 : { sanft: 4.5, core: 5, ober: 5, beine: 6, ganz: 7 }[p.key] || 5 });
}

/* ---------- Übung ansehen ---------- */
export async function moveSheet(id) {
  const m = move(id);
  let f = null;
  const fav = () => (S().favMob || []).includes(id), off = () => skipIds().includes(id);
  const foot = () => `${m.mob ? `<button class="btn btn-soft" data-act="fav">${icon(fav() ? 'check' : 'star')} ${fav() ? 'In Favoriten' : 'Favorit'}</button>` : ''}<button class="btn btn-soft" data-act="off">${icon(off() ? 'eye' : 'x')} ${off() ? 'Wieder zeigen' : 'Auslassen'}</button>`;
  const s = openSheet(`<div class="pg-mv"><div class="pg-fig big" id="mv-fig"></div><h3>${esc(m.name)}</h3>
    <div class="pg-tags">${[AREAS[m.area], m.hold ? 'Halten' : 'In Bewegung', m.side && 'Je Seite', m.towel && 'Handtuch', m.desk && 'Im Büro möglich', m.quiet === false && 'Mit Sprung'].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
    <p>${esc(m.text)}</p>${m.mob && m.area !== 'becken' && !state.active && !(state.session && !state.session.finished) ? `<button class="btn btn-primary wide" data-act="one">${icon('play')} 60 Sekunden machen</button>` : ''}<div class="row2 tight" id="mv-foot">${m.area === 'becken' ? '' : foot()}</div>
    ${m.area === 'becken' ? '' : '<p class="fine center">„Auslassen“ nimmt die Übung aus deinen Programmen.</p>'}</div>`, {
    onClose: () => f?.stop(),
    onAction: (a, el, close) => {
      const tog = (k) => { const l = S()[k] || []; S()[k] = l.includes(id) ? l.filter((x) => x !== id) : [...l, id]; save(true); s.el.querySelector('#mv-foot').innerHTML = foot(); };
      if (a === 'fav') tog('favMob');
      if (a === 'off') { tog('noMove'); toast(off() ? 'Kommt in deinen Programmen nicht mehr vor' : 'Ist wieder dabei'); if (!document.body.classList.contains('focus')) refresh(); }
      if (a === 'one') { close(); begin({ title: m.name, color: '#22A6A0', plan: [{ id, sec: 60, rest: 0, part: 'Mobilität' }], met: 3, mob: 1 }); }
    },
  });
  const { mountFigure } = await loadFig();
  const box = s.el.querySelector('#mv-fig');
  if (box) { f = mountFigure(box, mscl(m)); f.play(); }
}

/* ---------- Mobilitäts-Bibliothek ---------- */
let area = '', query = '';
const libItems = () => { const q = normalize(query), fv = S().favMob || []; return MOBILITY.filter((m) => (!area || (area === 'fav' ? fv.includes(m.id) : area === 'towel' ? m.towel : area === 'desk' ? m.desk : m.area === area)) && (!q || normalize(m.name + ' ' + AREAS[m.area]).includes(q))); };
const libHTML = () => { const l = libItems(); return l.length ? l.map((m) => `<button class="card pg-lib" data-act="pg-move" data-m="${m.id}"><div class="pg-fig" data-fig="${m.id}"></div><b>${esc(m.name)}</b><small>${esc(AREAS[m.area])}${m.towel ? ' · Handtuch' : ''}</small></button>`).join('') : `<div class="empty small">${icon('yoga')}<p>${area === 'fav' ? 'Noch keine Favoriten. Öffne eine Übung und tippe auf „Favorit“.' : 'Nichts gefunden.'}</p></div>`; };
export const mobilityView = {
  render() {
    return `${bar(`${MOBILITY.length} Mobilitätsübungen`, '/program')}
      <label class="pg-search">${icon('search')}<input class="input" id="mb-q" type="search" placeholder="Suchen" value="${esc(query)}" autocomplete="off"></label>
      <div class="chips scroll pg-chips">${[['', 'Alle'], ['fav', 'Favoriten'], ...Object.entries(AREAS), ['towel', 'Handtuch'], ['desk', 'Büro']].map(([k, n]) => `<button class="chip ${area === k ? 'on' : ''}" data-act="mb-area" data-k="${k}">${esc(n)}</button>`).join('')}</div>
      <button class="btn btn-soft wide" id="mb-run" data-act="mb-run">${icon('play')} Runde aus dieser Auswahl</button>
      <div class="pg-libg" id="mb-list">${libHTML()}</div>`;
  },
  mount(root) { observe(root); },
  unmount() { io?.disconnect(); figs = []; },
  onInput(e) { if (e.target.id === 'mb-q') { query = e.target.value; relist(); } },
  actions: {
    'pg-back': (el) => back(el.dataset.to),
    'pg-move': (el) => moveSheet(el.dataset.m),
    'mb-area': (el) => { area = el.dataset.k; document.querySelectorAll('[data-act="mb-area"]').forEach((b) => b.classList.toggle('on', b === el)); relist(); },
    'mb-run': () => {
      const l = libItems(); if (!l.length) return toast('Wähle zuerst etwas aus');
      const off = Math.floor(Math.random() * l.length), pickd = Array.from({ length: Math.min(11, l.length) }, (_, i) => l[(off + i * (l.length > 22 ? 2 : 1)) % l.length]);
      begin({ title: area ? { fav: 'Meine Favoriten', towel: 'Handtuch-Runde', desk: 'Büro-Pause' }[area] || AREAS[area] : 'Mobilität gemischt', color: '#22A6A0', plan: [...new Set(pickd)].map((m) => ({ id: m.id, sec: 44, rest: 6, part: 'Mobilität' })), met: 3, mob: 1 });
    },
  },
};
function relist() { const el = document.getElementById('mb-list'); if (el) { el.innerHTML = libHTML(); observe(document.getElementById('view')); } }
// Figuren erst zeichnen, wenn sie ins Bild kommen
let io = null;
function observe(root) {
  io?.disconnect();
  io = new IntersectionObserver(async (es) => {
    const { mountFigure } = await loadFig();
    for (const e of es) if (e.isIntersecting && !e.target.firstChild && e.target.isConnected) { mountFigure(e.target, mscl(move(e.target.dataset.fig))); io.unobserve(e.target); }
  }, { rootMargin: '300px' });
  root.querySelectorAll('[data-fig]').forEach((el) => io.observe(el));
}

/* ====================================================================== */
/* EINHEIT (Player)                                                        */
/* ====================================================================== */
const READY = 8;
async function begin(o) {
  unlockAudio();
  const old = state.session;
  if (old && !old.finished && !(await confirmDialog('Andere Einheit läuft noch', `„${old.title}“ verwerfen und neu starten?`, 'Neu starten', true))) return;
  state.session = { ...o, i: 0, phase: 'rest', total: READY, left: READY * 1000, endAt: 0, start: Date.now(), worked: 0, doneIds: [], run: true };
  save(true);
  go('/session');
}
const voiceOn = () => S().sound && S().voice !== false && 'speechSynthesis' in window;
function say(t) {
  if (!voiceOn()) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'de-DE'; u.rate = 1.02;
    const v = speechSynthesis.getVoices().find((x) => x.lang?.startsWith('de')); if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch { /* keine Sprachausgabe */ }
}
let iv = null, pfig = null, shown = '', lastSec = -1, root = null;
const cur = () => state.session?.plan[state.session.i];
const leftMs = (s) => (s.endAt ? s.endAt - Date.now() : s.left);

function play() { const s = state.session; if (!s || s.endAt || s.finished) return; s.endAt = Date.now() + s.left; s.run = true; save(); keepAwake(true); }
function pause() { const s = state.session; if (!s || !s.endAt) return; s.left = Math.max(400, s.endAt - Date.now()); s.endAt = 0; save(true); keepAwake(false); try { speechSynthesis?.cancel(); } catch { /* egal */ } }
function setPhase(phase, sec) { const s = state.session, r = !!s.endAt; s.phase = phase; s.total = sec; s.left = sec * 1000; s.endAt = r ? Date.now() + s.left : 0; s.half = false; lastSec = -1; lastPulse = null; save(); draw(); }
function goStep(i, phase = 'rest', sec = 5) { const s = state.session; s.i = Math.max(0, Math.min(s.plan.length - 1, i)); setPhase(phase, sec); announce(); }
function announce() {
  const s = state.session, m = move(cur().id);
  if (!s.endAt) return;
  if (s.phase === 'rest') say(s.i === 0 && !s.worked ? `Los geht's. Erste Übung: ${m.name}` : `Als Nächstes: ${m.name}`);
}
function advance(skipped = false) {
  const s = state.session;
  if (s.phase === 'rest') { setPhase('work', cur().sec); if (!skipped || s.endAt) { tone(1180, 0.35, 0.35); buzz(80); } return; }
  s.worked += Math.round((s.total * 1000 - Math.max(0, leftMs(s))) / 1000);
  if (!skipped) s.doneIds.push(cur().id);
  if (s.i >= s.plan.length - 1) return finish();
  const r = cur().rest;
  s.i++;
  if (!skipped) { tone(620, 0.3, 0.3); buzz([60, 60, 60]); }
  setPhase('rest', skipped ? 5 : Math.max(5, r)); announce();
}
// Übungen mit Takt (Beckenboden): wechselt zwischen Anspannen und Lösen
let lastPulse = null;
const pulseNow = (s) => { const u = s.phase === 'work' && s.plan[s.i].pulse; return u ? ((s.total - leftMs(s) / 1000) % (u[0] + u[1])) < u[0] : null; };
function pulseTick(s) {
  const on = pulseNow(s);
  if (on === null || on === lastPulse) return;
  lastPulse = on;
  const el = root.querySelector('.ps'), l = root.querySelector('#ps-lab');
  if (el) el.dataset.pulse = on ? 'on' : 'off';
  if (l) l.textContent = on ? 'Anspannen' : 'Loslassen';
  if (leftMs(s) < 900) return;
  tone(on ? 740 : 494, 0.16, 0.22); buzz(on ? 60 : 25);
  if (cur().pulse[0] >= 3) say(on ? 'Anspannen' : 'Loslassen');
}
function tick() {
  const s = state.session;
  if (!s || s.finished || !root?.isConnected) return;
  let ms = leftMs(s);
  if (s.endAt && ms < -4000) { // App war im Hintergrund: nicht durchlaufen lassen, sondern warten
    s.endAt = 0; s.left = s.phase === 'work' ? Math.min(s.total, 10) * 1000 : 5000; save(true); draw(); toast('Pausiert, solange du weg warst'); return;
  }
  if (s.endAt && ms <= 0) { advance(); return; }
  if (s.endAt) pulseTick(s);
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const T = root.querySelector('#ps-time');
  if (T && T.textContent !== String(sec)) T.textContent = sec;
  const C = root.querySelector('#ps-ring .fg');
  if (C) { const r = +C.getAttribute('r'), L = 2 * Math.PI * r; C.setAttribute('stroke-dasharray', `${(L * Math.max(0, ms / (s.total * 1000))).toFixed(1)} ${L.toFixed(1)}`); }
  if (!s.endAt || sec === lastSec) return;
  lastSec = sec;
  if (sec <= 3 && sec > 0) tone(880, 0.1, 0.2);
  if (sec === 10 && s.phase === 'work' && s.total >= 25 && !cur().pulse && !move(cur().id).side) say('Noch zehn Sekunden');
  if (s.phase === 'work' && move(cur().id).side && !s.half && ms <= (s.total * 1000) / 2) { s.half = true; tone(1040, 0.25, 0.3); buzz([40, 50, 40]); say('Seite wechseln'); const h = root.querySelector('#ps-hint'); if (h) h.textContent = 'Jetzt die andere Seite'; }
}
function finish() {
  const s = state.session;
  s.finished = Date.now(); s.endAt = 0;
  const min = Math.max(1, Math.round(planSec(s.plan.slice(0, s.i + 1)) / 60));
  const enough = s.doneIds.length >= Math.ceil(s.plan.length / 2);
  s.enough = enough;
  if (enough) {
    const a = { id: uid(), ts: s.start, exId: s.mob ? 'x-mobility' : 'x-hiit', name: s.title, dur: min, dist: 0, note: '', met: s.met || 5 };
    if (s.prog || min >= 5) a.mini = 1; // Aufwärmen & Einzelübungen haken „10 Minuten zu Hause“ nicht ab
    if (s.mob) a.mob = 1;
    if (s.prog) { a.prog = s.prog; const p = find(s.prog.id); if (p && !p.done?.[s.prog.day]) p.done = { ...p.done, [s.prog.day]: Date.now() }; }
    state.activities.push(a);
    s.act = a.id; s.min = min;
    invalidate(); pushReminders();
    beep(); buzz([120, 80, 120, 80, 260]); confetti(); say('Geschafft. Stark gemacht.');
  }
  save(true); keepAwake(false); draw();
}
const segs = (s) => `<div class="ps-segs">${s.plan.map((_, i) => `<i class="${i < s.i || s.finished ? 'ok' : i === s.i ? 'on' : ''}"></i>`).join('')}</div>`;
function html() {
  const s = state.session;
  if (s.finished) return doneHTML(s);
  const m = move(cur().id), work = s.phase === 'work', nx = s.plan[s.i + 1];
  return `<div class="ps ${s.phase}" style="--c:${esc(s.color)}">
    <header class="ps-top"><button class="icon-btn" data-act="ps-close" aria-label="Pausieren und schließen">${icon('close')}</button><div><b>${esc(s.title)}</b><small>${s.i + 1} von ${s.plan.length} · ${esc(cur().part)}</small></div><button class="icon-btn ${voiceOn() ? '' : 'mute'}" data-act="ps-voice" aria-label="Ton und Ansage">${icon('sound')}</button></header>
    ${segs(s)}
    <div class="ps-fig" id="ps-fig" data-act="ps-info"></div>
    <div class="ps-txt"><small id="ps-lab">${work && cur().pulse ? (pulseNow(s) ? 'Anspannen' : 'Loslassen') : work ? (m.hold ? 'Halten' : 'Los') : s.i === 0 && !s.worked ? 'Mach dich bereit' : 'Pause · als Nächstes'}</small><h2>${esc(m.name)}</h2><p id="ps-hint">${work && s.half ? 'Jetzt die andere Seite' : esc(m.text)}</p></div>
    <div class="ps-clock" id="ps-ring">${progRing(1, 132, 9, 'var(--c)')}<div><b id="ps-time">${Math.ceil(leftMs(s) / 1000)}</b>${m.side && work ? '<small>je Seite</small>' : ''}</div></div>
    <div class="ps-ctl"><button class="icon-btn" data-act="ps-prev" aria-label="Vorherige Übung" ${s.i ? '' : 'disabled'}>${icon('back')}</button><button class="ps-play" data-act="ps-toggle" aria-label="${s.endAt ? 'Pause' : 'Weiter'}">${icon(s.endAt ? 'pause' : 'play')}</button><button class="icon-btn" data-act="ps-next" aria-label="${work ? 'Übung überspringen' : 'Pause überspringen'}">${icon('chev')}</button></div>
    <div class="ps-foot">${work ? `<span>${nx ? `Danach: ${esc(move(nx.id).name)}` : 'Letzte Übung'}</span>` : `<button class="btn btn-soft sm" data-act="ps-more">+15 s Pause</button>`}</div>
  </div>`;
}
function doneHTML(s) {
  const p = s.prog && find(s.prog.id), a = state.activities.find((x) => x.id === s.act), n = p ? nDone(p) : 0;
  if (!s.enough) return `<div class="ps done" style="--c:${esc(s.color)}"><div class="ps-end"><div class="pg-emo big">👋</div><h1>Bis bald</h1><p>Du hast weniger als die Hälfte gemacht, deshalb wird nichts eingetragen.</p><button class="btn btn-primary wide lg" data-act="ps-exit">Fertig</button><button class="btn btn-ghost wide" data-act="ps-redo">Noch einmal</button></div></div>`;
  return `<div class="ps done" style="--c:${esc(s.color)}"><div class="ps-end">
    ${p ? `<span class="pg-prog xl">${progRing(n / N(p), 150, 12, s.color)}<b>${n}<i>von ${N(p)}</i></b></span>` : '<div class="pg-emo big">🎉</div>'}
    <h1>${p && n === N(p) ? `${N(p)} Tage geschafft` : 'Geschafft'}</h1><p>${esc(s.title)}</p>
    <div class="pg-facts"><div><b>${s.min}</b><small>Minuten</small></div><div><b>${s.doneIds.length}</b><small>Übungen</small></div>${a && kcalOf(a) ? `<div><b>${kcalOf(a)}</b><small>kcal, geschätzt</small></div>` : ''}</div>
    ${p && p.key !== 'hundred' ? `<div class="pg-feel"><small>Wie war's?</small><div class="seg pg-seg">${[['-1', 'Zu schwer'], ['0', 'Passt'], ['1', 'Zu leicht']].map(([v, t]) => `<button data-act="ps-feel" data-v="${v}" class="${String(s.feel ?? '') === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>` : ''}
    <button class="btn btn-primary wide lg" data-act="ps-exit">Fertig</button>
    <button class="btn btn-ghost wide" data-act="ps-post">${icon('share')} Teilen</button></div></div>`;
}
async function draw() {
  if (!root?.isConnected) return;
  root.innerHTML = html();
  pfig?.stop(); pfig = null;
  const box = root.querySelector('#ps-fig');
  if (box) {
    const id = cur().id;
    const { mountFigure } = await loadFig();
    if (box.isConnected) { pfig = mountFigure(box, mscl(move(id))); pfig.play(); shown = id; }
  }
  tick();
}
const vis = () => { if (document.visibilityState === 'visible' && state.session?.endAt && location.hash === '#/session') keepAwake(true); };
export const sessionView = {
  focus: true,
  render() {
    if (!state.session) { setTimeout(() => go('/program', true)); return ''; }
    return '<div id="ps-root"></div>';
  },
  mount(v) {
    root = v.querySelector('#ps-root');
    if (!root) return;
    const s = state.session;
    if (s.run && !s.finished && !s.endAt) { play(); announce(); }
    draw();
    clearInterval(iv); iv = setInterval(tick, 200);
    document.addEventListener('visibilitychange', vis);
  },
  unmount() {
    clearInterval(iv); pfig?.stop(); pfig = null;
    document.removeEventListener('visibilitychange', vis);
    if (state.session?.finished) { state.session = null; save(true); } else pause();
  },
  actions: {
    'ps-toggle': () => { unlockAudio(); const s = state.session; if (s.endAt) pause(); else play(); draw(); },
    'ps-next': () => { unlockAudio(); advance(true); },
    'ps-prev': () => goStep(state.session.i - 1),
    'ps-more': () => { const s = state.session; s.total += 15; if (s.endAt) s.endAt += 15000; else s.left += 15000; lastSec = -1; save(); },
    'ps-info': () => { const id = cur().id; pause(); draw(); moveSheet(id); },
    'ps-voice': () => { const on = voiceOn(); S().voice = !on; if (!on) S().sound = true; else try { speechSynthesis.cancel(); } catch { /* egal */ } save(true); toast(S().voice ? ('speechSynthesis' in window ? 'Ansage an' : 'Ansage geht auf diesem Gerät nicht – Töne sind an') : 'Ansage aus, Töne bleiben'); root.querySelector('[data-act="ps-voice"]')?.classList.toggle('mute', !voiceOn()); },
    'ps-close': async () => {
      pause(); draw();
      const v = await actionSheet('Einheit pausiert', [{ label: 'Weitermachen', value: 'on', icon: 'play' }, { label: 'Später fortsetzen', value: 'later', icon: 'clock' }, { label: 'Jetzt beenden', value: 'end', icon: 'check' }, { label: 'Verwerfen', value: 'x', icon: 'trash', danger: true }]);
      if (v === 'on') { play(); draw(); }
      if (v === 'later') { state.session.run = true; save(true); leave(); }
      if (v === 'end') finish();
      if (v === 'x') { const to = state.session.prog; state.session = null; save(true); go(to ? '/program/' + to.id : '/program', true); }
    },
    'ps-feel': (el) => {
      const s = state.session, p = find(s.prog.id), v = +el.dataset.v;
      p.level = Math.max(0, Math.min(2, p.level - (s.adj || 0))); // vorherige Auswahl zurücknehmen
      const was = p.level; p.level = Math.max(0, Math.min(2, p.level + v)); s.adj = p.level - was; s.feel = v; S().homeLevel = p.level;
      save(true); draw();
      toast(s.adj ? `Ab dem nächsten Tag: Stufe ${LEVELS[p.level][0]}` : v ? 'Du bist schon auf der passenden Grenzstufe' : 'Alles klar, bleibt so');
    },
    'ps-exit': () => leave(),
    'ps-redo': () => { const s = state.session; begin({ title: s.title, color: s.color, plan: s.plan, prog: s.prog, met: s.met, mob: s.mob }); },
    'ps-post': async () => { const a = state.activities.find((x) => x.id === state.session.act); const { postSheet } = await import('./posts.js'); if (a) postSheet(a, 'activity'); },
  },
};
const leave = () => back('/program');
