// Down – welche Gewohnheiten gerade erinnert werden (für tools/push.mjs, ohne Abhängigkeiten testbar)
/** Ortszeit in einer Zeitzone: Datum (YYYY-MM-DD), Wochentag (Mo = 0), Minuten seit Mitternacht */
export function localParts(ms, tz) {
  let p;
  try { p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value])); }
  catch { return localParts(ms, 'Europe/Berlin'); }
  return { date: `${p.year}-${p.month}-${p.day}`, wd: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday), min: (+p.hour % 24) * 60 + +p.minute };
}
/** Welche Gewohnheiten jetzt erinnert werden: Uhrzeit in (Fenster-30 Min., Fenster], heute fällig, noch offen */
export function dueHabits(data, nominalMs) {
  const tz = data?.settings?.tz || 'Europe/Berlin';
  const now = localParts(nominalMs, tz), from = now.min - 30;
  const log = new Map((data.habitLog || []).map((e) => [e.id, e.v]));
  const dayOf = (ms) => localParts(ms, tz).date;
  const autoDay = { workout: new Set((data.workouts || []).map((w) => dayOf(w.start))), cardio: new Set((data.activities || []).filter((a) => !a.mob).map((a) => dayOf(a.ts))), journal: new Set((data.journal || []).filter((e) => e.mood || e.text || e.photo).map((e) => e.id)),
    mini: new Set([...(data.programs || []).flatMap((p) => Object.values(p.done || {})), ...(data.activities || []).filter((a) => a.mini).map((a) => a.ts)].map(dayOf)) };
  const week = []; // Daten dieser Woche bis heute (für „X-mal pro Woche“)
  for (let i = 0; i <= now.wd; i++) week.push(localParts(nominalMs - i * 864e5, tz).date);
  const val = (h, d) => (h.auto ? (autoDay[h.auto]?.has(d) ? 1 : 0) : log.get(`${h.id}|${d}`) || 0);
  const tgt = (h) => (h.kind === 'count' ? Math.max(1, h.target || 1) : 1);
  return (data.habits || []).filter((h) => {
    if (h.archived || !/^\d\d:\d\d$/.test(h.remind || '')) return false;
    const [hh, mm] = h.remind.split(':').map(Number), t = hh * 60 + mm;
    if (!(t > from && t <= now.min)) return false;
    const v = val(h, now.date);
    if (v === -1 || v >= tgt(h)) return false;
    if (h.mode === 'week') return week.filter((d) => val(h, d) >= tgt(h)).length < (h.perWeek || 1);
    return (h.days || [0, 1, 2, 3, 4, 5, 6]).includes(now.wd);
  });
}
