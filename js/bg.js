// Lebendiger Natur-Hintergrund: Himmel nach Tageszeit, Berge, Wald, Sterne, Polarlicht
import { state } from './store.js';

export function phase(h = new Date().getHours()) {
  if (h >= 5 && h < 9) return 'dawn';
  if (h >= 9 && h < 17) return 'day';
  if (h >= 17 && h < 21) return 'dusk';
  return 'night';
}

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
      <linearGradient id="bg-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--mist)" stop-opacity="0"/><stop offset="1" stop-color="var(--mist)" stop-opacity=".55"/></linearGradient>
    </defs>
    <g class="bg-stars">${stars}</g>
    <g class="bg-l0"><circle cx="300" cy="330" r="170" fill="url(#bg-sun-glow)"/><circle class="bg-sun" cx="300" cy="330" r="30"/></g>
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

export function applySky() {
  const p = phase();
  document.documentElement.dataset.sky = p;
  const top = getComputedStyle(document.documentElement).getPropertyValue('--sky1').trim();
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta && top) meta.content = top;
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
  applySky();
  setInterval(applySky, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') applySky(); });
}
