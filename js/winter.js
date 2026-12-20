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

let cv = null, raf = 0, flakes = [], lastT = 0;
function frame(t = 0) {
  raf = requestAnimationFrame(frame);
  // ~30 Bilder/s reichen für Schnee und sparen Akku; im Training (Fokus-Ansicht) ruht er
  if (t - lastT < 31 || document.body.classList.contains('focus')) return;
  const k = lastT ? Math.min(3, (t - lastT) / 16.7) : 1;
  lastT = t;
  const ctx = cv.getContext('2d'), w = cv.width, h = cv.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = document.documentElement.dataset.theme === 'light' ? 'rgba(255,255,255,.9)' : 'rgba(255,250,240,.75)';
  for (const f of flakes) {
    f.y += f.s * k; f.x += Math.sin((f.y + f.o) / 40) * 0.4 * k;
    if (f.y > h + 4) { f.y = -4; f.x = Math.random() * w; }
    ctx.globalAlpha = f.a;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
  }
}
function size() {
  const d = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * d; cv.height = innerHeight * d;
  const n = Math.round(Math.min(90, innerWidth / 8));
  flakes = Array.from({ length: n }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: (0.8 + Math.random() * 2) * d, s: (0.25 + Math.random() * 0.7) * d, a: 0.35 + Math.random() * 0.55, o: Math.random() * 200 }));
}

/** Lichterkette quer über den Himmel */
function garland() {
  const W = 400, swags = 3, w = W / swags;
  let d = '', bulbs = '', i = 0;
  const cols = ['r', 'g', 'y', 'b'];
  for (let k = 0; k < swags; k++) {
    const x0 = k * w, x1 = x0 + w;
    d += `M${x0},4 Q${x0 + w / 2},46 ${x1},4`;
    for (let j = 1; j < 7; j++) {
      const t = j / 7, x = x0 + t * w, y = (1 - t) * (1 - t) * 4 + 2 * (1 - t) * t * 46 + t * t * 4;
      bulbs += `<g transform="translate(${x.toFixed(1)} ${(y + 1).toFixed(1)}) rotate(${((t - 0.5) * -50).toFixed(0)})"><rect x="-1.6" y="-1" width="3.2" height="3" rx=".6" class="gl-cap"/><ellipse cy="5.5" rx="3.2" ry="4.6" class="gl-b ${cols[i++ % 4]}" style="animation-delay:${((i * 0.37) % 2).toFixed(2)}s"/></g>`;
    }
  }
  return `<svg viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" class="gl-wire"/>${bulbs}</svg>`;
}

export function applyWinter() {
  const on = winterOn();
  document.documentElement.classList.toggle('winter', on);
  let gl = document.getElementById('garland');
  if (on && !gl) { gl = document.createElement('div'); gl.id = 'garland'; gl.innerHTML = garland(); document.getElementById('bg')?.appendChild(gl); }
  else if (!on && gl) gl.remove();
  const want = snowOn();
  if (want && !cv) {
    cv = document.createElement('canvas');
    cv.id = 'snow'; cv.setAttribute('aria-hidden', 'true');
    document.getElementById('bg')?.appendChild(cv);
    size(); addEventListener('resize', size);
    frame();
    document.addEventListener('visibilitychange', () => { if (!cv) return; cancelAnimationFrame(raf); if (document.visibilityState === 'visible') { lastT = 0; frame(); } });
  } else if (!want && cv) {
    cancelAnimationFrame(raf); removeEventListener('resize', size); cv.remove(); cv = null;
  }
}
