// Lebendiger Natur-Hintergrund: Himmel nach Tageszeit, Berge, Wald, Sterne, Polarlicht
import { state } from './store.js';

const W = 400, H = 900;

function rng(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

function smooth(pts) {
  let d = `M0,${H}L${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1.map((v) => v.toFixed(1))} ${c2.map((v) => v.toFixed(1))} ${p2.map((v) => v.toFixed(1))}`;
  }
  return d + `L${W},${H}Z`;
}

function peaks(r, base, amp, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * W + (i && i < n ? (r() - 0.5) * (W / n) * 0.5 : 0);
    const y = base - (i % 2 ? amp * (0.55 + r() * 0.45) : amp * (0.1 + r() * 0.3));
    pts.push([x, y]);
  }
  return pts;
}

function hills(r, base, amp, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push([(i / n) * W, base - amp * (0.4 + 0.6 * Math.abs(Math.sin(i * 1.3 + r() * 1.5)))]);
  return pts;
}

function yAt(pts, x) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1) { const t = (x - x0) / (x1 - x0 || 1); return y0 + (y1 - y0) * (t * t * (3 - 2 * t)); }
  }
  return pts[pts.length - 1][1];
}

function trees(r, pts, minH, maxH, gap) {
  let d = '';
  for (let x = -5; x < W + 10; x += gap * (0.5 + r())) {
    const h = minH + r() * (maxH - minH), w = h * 0.42, y = yAt(pts, Math.max(0, Math.min(W, x))) + 4;
    // Tanne aus drei Ebenen
    for (let k = 0; k < 3; k++) {
      const top = y - h + k * h * 0.22, bw = w * (0.55 + k * 0.25), by = top + h * 0.45;
      d += `M${x.toFixed(1)},${top.toFixed(1)}L${(x - bw / 2).toFixed(1)},${by.toFixed(1)}L${(x + bw / 2).toFixed(1)},${by.toFixed(1)}Z`;
    }
    d += `M${(x - 1.2).toFixed(1)},${(y - h * 0.2).toFixed(1)}h2.4v${(h * 0.24).toFixed(1)}h-2.4Z`;
  }
  return d;
}

function scene() {
  const r = rng(424242);
  const far = peaks(r, 520, 170, 9);
  const mid = hills(r, 610, 90, 7);
  const front = hills(r, 700, 60, 6);
  const stars = Array.from({ length: 70 }, () => `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * 420).toFixed(1)}" r="${(0.4 + r() * 1.1).toFixed(2)}" style="animation-delay:${(r() * 6).toFixed(2)}s"/>`).join('');
  // Schneekappen auf den fernen Gipfeln
  const snow = far.filter((_, i) => i % 2).map(([x, y]) => `M${x - 18},${y + 26}L${x},${y}L${x + 18},${y + 26}L${x + 8},${y + 20}L${x},${y + 28}L${x - 9},${y + 19}Z`).join('');
  return `<svg class="bg-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <radialGradient id="bg-sun-glow"><stop offset="0" stop-color="var(--sun)" stop-opacity=".9"/><stop offset=".25" stop-color="var(--sun)" stop-opacity=".35"/><stop offset="1" stop-color="var(--sun)" stop-opacity="0"/></radialGradient>
      <mask id="bg-moon-mask"><rect x="-20" y="-20" width="40" height="40" fill="#fff"/><circle cx="7" cy="-5" r="13" fill="#000"/></mask>
      <radialGradient id="bg-moon-glow"><stop offset="0" stop-color="#DDE8FF" stop-opacity=".45"/><stop offset="1" stop-color="#DDE8FF" stop-opacity="0"/></radialGradient>
      <linearGradient id="bg-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--mist)" stop-opacity="0"/><stop offset="1" stop-color="var(--mist)" stop-opacity=".55"/></linearGradient>
    </defs>
    <g class="bg-stars">${stars}</g>
    <g class="bg-l0">
      <g class="bg-moonwrap"><circle r="110" fill="url(#bg-moon-glow)"/><circle class="bg-moon" r="15" mask="url(#bg-moon-mask)"/></g>
      <g class="bg-sunwrap"><circle r="170" fill="url(#bg-sun-glow)"/><circle class="bg-sun" r="30"/></g>
    </g>
    <g class="bg-l1"><path d="${smooth(far)}" style="fill:var(--m1)"/><path d="${snow}" class="bg-snow"/><rect x="0" y="380" width="${W}" height="200" fill="url(#bg-mist)"/></g>
    <g class="bg-l2"><path d="${smooth(mid)}" style="fill:var(--m2)"/><path d="${trees(r, mid, 14, 26, 9)}" style="fill:var(--m2)"/></g>
    <g class="bg-l3"><path d="${smooth(front)}" style="fill:var(--m3)"/><path d="${trees(r, front, 26, 58, 13)}" style="fill:var(--m3)"/></g>
  </svg>
  <i class="blob b1"></i><i class="blob b2"></i><i class="blob b3"></i>`;
}

let layers = [];
function parallax() {
  const y = Math.min(window.scrollY, 1200);
  layers.forEach(([el, k]) => { el.style.transform = `translate3d(0,${(-y * k).toFixed(1)}px,0)`; });
}

/* ---------- Tag-Nacht-Zyklus ---------- */
const PAL = {
  night: { sky1: '#050A1A', sky2: '#0B1A33', sky3: '#173046', sun: '#EAF1FF', mist: '#1C3A52', m1: '#192A40', m2: '#0F1F30', m3: '#07121A', b1: '#2C5BA8', b2: '#1E8C74', b3: '#5B3FA8', stars: 1 },
  dawn: { sky1: '#1A1A3C', sky2: '#5D3A62', sky3: '#EE9463', sun: '#FFD28E', mist: '#E98A6A', m1: '#43395C', m2: '#2B2742', m3: '#131527', b1: '#FF8E6B', b2: '#8B5CF6', b3: '#FFC46B', stars: 0.2 },
  day: { sky1: '#0D2A31', sky2: '#1C5A58', sky3: '#86C9A9', sun: '#FFF4C8', mist: '#9ED8C0', m1: '#2E5E5A', m2: '#1B423F', m3: '#0D2622', b1: '#57E0AE', b2: '#3BA3FF', b3: '#C6F36A', stars: 0 },
  dusk: { sky1: '#170F30', sky2: '#5E2A5C', sky3: '#F2795B', sun: '#FFB36B', mist: '#E86E6E', m1: '#4C2C52', m2: '#2E1C3A', m3: '#140E1F', b1: '#FF6B8B', b2: '#FFA04D', b3: '#7B5CFF', stars: 0.1 },
  dusk2: { sky1: '#0C0B24', sky2: '#2C1E48', sky3: '#7A3B5C', sun: '#FF9A6B', mist: '#5A3050', m1: '#2C2140', m2: '#1B1430', m3: '#0B0A16', b1: '#B04E8B', b2: '#5B3FA8', b3: '#FF8A5B', stars: 0.6 },
  lnight: { sky1: '#4F62A0', sky2: '#8A99CF', sky3: '#D6DBF2', sun: '#FFFFFF', mist: '#E6E9FA', m1: '#7E8CB8', m2: '#5E6C98', m3: '#3E4B72', b1: '#8FA8FF', b2: '#7BD8C8', b3: '#B49CFF', stars: 0.5 },
  ldawn: { sky1: '#A9C4EE', sky2: '#F4C4B4', sky3: '#FCE3C6', sun: '#FFE2A6', mist: '#FFF0E0', m1: '#A3B5CE', m2: '#7F9BA9', m3: '#557A66', b1: '#FFB49B', b2: '#B9A2FF', b3: '#FFE08A', stars: 0 },
  lday: { sky1: '#5FAEEE', sky2: '#A6D6F4', sky3: '#E4F5EE', sun: '#FFF8D6', mist: '#F2FBF6', m1: '#9CC2D3', m2: '#6EA596', m3: '#3D7A5C', b1: '#7FE8C0', b2: '#7CC4FF', b3: '#D8F59A', stars: 0 },
  ldusk: { sky1: '#8676D3', sky2: '#F0A3A0', sky3: '#FFD6A6', sun: '#FFE7B8', mist: '#FFE6D6', m1: '#A792B9', m2: '#7E6B94', m3: '#4F4A6C', b1: '#FF9DB5', b2: '#FFC28A', b3: '#A894FF', stars: 0 },
};
const KEYS_D = [[0, 'night'], [5, 'night'], [6.5, 'dawn'], [9, 'day'], [16.5, 'day'], [18.5, 'dusk'], [20.5, 'dusk2'], [22, 'night'], [24, 'night']];
const KEYS_L = [[0, 'lnight'], [5, 'lnight'], [6.5, 'ldawn'], [9, 'lday'], [16.5, 'lday'], [18.5, 'ldusk'], [20.5, 'lnight'], [24, 'lnight']];

const h2r = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const r2h = (r) => '#' + r.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const lerpC = (a, b, t) => r2h(h2r(a).map((v, i) => v + (h2r(b)[i] - v) * t));

function palette(t, keys) {
  let i = 0;
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
  const [t0, a] = keys[i], [t1, b] = keys[i + 1];
  const k = Math.max(0, Math.min(1, (t - t0) / (t1 - t0 || 1)));
  const A = PAL[a], B = PAL[b], o = {};
  for (const key of Object.keys(A)) o[key] = typeof A[key] === 'number' ? A[key] + (B[key] - A[key]) * k : lerpC(A[key], B[key], k);
  return o;
}

const t0 = Date.now();
export function skyTime() {
  const mode = state.settings.sky || 'real';
  if (mode === 'day') return 12.5;
  if (mode === 'night') return 23;
  const d = new Date();
  const real = d.getHours() + d.getMinutes() / 60;
  if (mode === 'lapse') return (real + ((Date.now() - t0) / 240000) * 24) % 24; // ein Tag in 4 Minuten
  return real;
}

export function phaseName(t = skyTime()) {
  if (t >= 5 && t < 8) return 'Sonnenaufgang';
  if (t >= 8 && t < 17) return 'Tag';
  if (t >= 17 && t < 21) return 'Sonnenuntergang';
  return 'Nacht';
}

export function isDaylight(t) { return t >= 7.5 && t < 18; }

let onTheme = () => {};
export function onThemeChange(fn) { onTheme = fn; }

export function applySky() {
  const t = skyTime();
  const th = state.settings.theme;
  const dark = th === 'sky' ? !isDaylight(t) : th === 'dark' || (th === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const html = document.documentElement;
  const next = dark ? 'dark' : 'light';
  if (html.dataset.theme !== next) { html.dataset.theme = next; onTheme(); }
  const p = palette(t, dark ? KEYS_D : KEYS_L);
  const bg = document.getElementById('bg');
  for (const [k, v] of Object.entries(p)) html.style.setProperty('--' + k, String(v));
  // Sonne & Mond wandern
  const sun = bg.querySelector('.bg-sunwrap'), moon = bg.querySelector('.bg-moonwrap');
  if (sun) {
    const ps = (t - 6) / 14;
    const sy = 460 - Math.sin(Math.PI * Math.max(-0.1, Math.min(1.1, ps))) * 250;
    sun.setAttribute('transform', `translate(${(30 + 340 * ps).toFixed(1)} ${sy.toFixed(1)})`);
    sun.style.opacity = ps > -0.08 && ps < 1.08 ? 1 : 0;
    const pm = (((t - 20) % 24) + 24) % 24 / 10;
    const my = 460 - Math.sin(Math.PI * Math.max(-0.1, Math.min(1.1, pm))) * 220;
    moon.setAttribute('transform', `translate(${(40 + 320 * pm).toFixed(1)} ${my.toFixed(1)})`);
    moon.style.opacity = pm > -0.05 && pm < 1.05 ? 1 : 0;
  }
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = p.sky1;
  html.dataset.sky = t >= 5 && t < 8 ? 'dawn' : t >= 8 && t < 17 ? 'day' : t >= 17 && t < 21 ? 'dusk' : 'night';
}

let iv = null;
export function restartSky() {
  clearInterval(iv);
  applySky();
  iv = setInterval(applySky, (state.settings.sky || 'real') === 'lapse' ? 1000 : 60000);
}

export function initBackground() {
  const el = document.getElementById('bg');
  el.innerHTML = scene();
  layers = [['.bg-l0', 0.02], ['.bg-l1', 0.05], ['.bg-l2', 0.09], ['.bg-l3', 0.14], ['.bg-stars', 0.01]].map(([s, k]) => [el.querySelector(s), k]);
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { parallax(); ticking = false; });
  }, { passive: true });
  restartSky();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') applySky(); });
}
