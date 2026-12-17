// Kleines Winter-Update: Schneefall, frostiger Look und Wintersprüche.
// Schaltet sich am 1.1.2027 von selbst ab – danach ist alles wieder normal.
import { state } from './store.js';

const END = new Date(2027, 0, 1).getTime();
const START = new Date(2026, 10, 20).getTime();
export const winterOn = (now = Date.now()) => now >= START && now < END;
export const snowOn = () => winterOn() && state.settings.snow !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches;

export const WINTER_QUOTES = [
  'Draußen minus drei. Drinnen: deine Ausrede. Beides ist kalt. Geh trotzdem.',
  'Im Winter werden Sommerkörper gebaut – oder eben nicht. Deine Wahl.',
  'Kalt ist nur ein Gefühl. Liegenbleiben ist eine Entscheidung.',
  'Der Schnee bremst Autos. Dich nicht.',
  'Dunkel um fünf? Das Eisen sieht man auch bei Licht.',
  'Weihnachtsplätzchen sind kein Grund. Sie sind Treibstoff.',
  'Während andere Winterschlaf halten, legst du Gewicht auf.',
  'Frost auf der Scheibe, Feuer im Kopf. Los.',
];

let cv = null, raf = 0, flakes = [];
function frame() {
  const ctx = cv.getContext('2d'), w = cv.width, h = cv.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = document.documentElement.dataset.theme === 'light' ? 'rgba(255,255,255,.9)' : 'rgba(255,250,240,.75)';
  for (const f of flakes) {
    f.y += f.s; f.x += Math.sin((f.y + f.o) / 40) * 0.4;
    if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
    ctx.globalAlpha = f.a;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
  }
  raf = requestAnimationFrame(frame);
}
function size() {
  const d = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * d; cv.height = innerHeight * d;
  const n = Math.round(Math.min(90, innerWidth / 8));
  flakes = Array.from({ length: n }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: (0.8 + Math.random() * 2) * d, s: (0.25 + Math.random() * 0.7) * d, a: 0.35 + Math.random() * 0.55, o: Math.random() * 200 }));
}

export function applyWinter() {
  const on = winterOn();
  document.documentElement.classList.toggle('winter', on);
  const want = snowOn();
  if (want && !cv) {
    cv = document.createElement('canvas');
    cv.id = 'snow'; cv.setAttribute('aria-hidden', 'true');
    document.getElementById('bg')?.appendChild(cv);
    size(); addEventListener('resize', size);
    frame();
    document.addEventListener('visibilitychange', () => { if (!cv) return; cancelAnimationFrame(raf); if (document.visibilityState === 'visible') frame(); });
  } else if (!want && cv) {
    cancelAnimationFrame(raf); removeEventListener('resize', size); cv.remove(); cv = null;
  }
}
