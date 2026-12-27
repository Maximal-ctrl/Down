// Natur-Hintergrund im Gold/Eisen-Look: Berge, Tannen, Sonne & Mond folgen der Tageszeit.
import { state } from './store.js';
import { winterOn } from './winter.js';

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

/** Laubbäume als runde Kronen – Abwechslung zu den Tannen */
function leafy(r, pts, minH, maxH, gap, from = 0, to = W) {
  let d = '';
  for (let x = from; x < to; x += gap * (0.7 + r() * 1.2)) {
    const h = minH + r() * (maxH - minH), y = yAt(pts, x) + 3, cr = h * 0.36;
    d += `M${(x - 1).toFixed(1)},${y.toFixed(1)}v${(-h * 0.5).toFixed(1)}h2v${(h * 0.5).toFixed(1)}Z`;
    for (const [dx, dy, k] of [[0, -h + cr, 1], [-cr * 0.6, -h + cr * 1.5, 0.75], [cr * 0.6, -h + cr * 1.45, 0.78]]) {
      const rr = cr * k, cx = x + dx, cy = y + dy;
      d += `M${(cx - rr).toFixed(1)},${cy.toFixed(1)}a${rr.toFixed(1)},${rr.toFixed(1)} 0 1,0 ${(2 * rr).toFixed(1)},0a${rr.toFixed(1)},${rr.toFixed(1)} 0 1,0 ${(-2 * rr).toFixed(1)},0Z`;
    }
  }
  return d;
}

/** Wiese ganz vorn: Grashalme und ein paar Blüten */
function meadow(r) {
  const G = H - 96;
  let d = `M0,${H}L0,${G}`;
  for (let x = 0; x <= W; x += 20) d += `Q${x + 10},${(G - 6 + r() * 10).toFixed(1)} ${x + 20},${(G + 2 - r() * 8).toFixed(1)}`;
  d += `L${W},${H}Z`;
  let blades = '';
  for (let x = 0; x < W; x += 2.2 + r() * 3) {
    const h = 6 + r() * 16, lean = (r() - 0.5) * 8, y = G + 3 - r() * 6;
    blades += `M${(x - 1).toFixed(1)},${y.toFixed(1)}Q${(x + lean * 0.4).toFixed(1)},${(y - h * 0.6).toFixed(1)} ${(x + lean).toFixed(1)},${(y - h).toFixed(1)}Q${(x + lean * 0.3 + 0.6).toFixed(1)},${(y - h * 0.5).toFixed(1)} ${(x + 1.2).toFixed(1)},${y.toFixed(1)}Z`;
  }
  const flowers = Array.from({ length: 9 }, () => { const x = 10 + r() * (W - 20), y = G - 6 - r() * 14; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1.3 + r()).toFixed(1)}"/>`; }).join('');
  return `<path d="${d}${blades}" class="bg-grass"/><g class="bg-flowers">${flowers}</g>`;
}

/** Weiche Wolkenbänder */
function clouds(r) {
  return Array.from({ length: 4 }, (_, i) => {
    const y = 120 + i * 70 + r() * 30, x = r() * W, w = 90 + r() * 120;
    return `<g class="bg-cloud" style="animation-duration:${(140 + r() * 120).toFixed(0)}s;animation-delay:${(-r() * 200).toFixed(0)}s"><ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${w.toFixed(0)}" ry="${(7 + r() * 6).toFixed(1)}"/><ellipse cx="${(x + w * 0.3).toFixed(0)}" cy="${(y - 6).toFixed(0)}" rx="${(w * 0.45).toFixed(0)}" ry="${(8 + r() * 5).toFixed(1)}"/></g>`;
  }).join('');
}

/** Vogelschwarm (nur tagsüber sichtbar) */
function birds(r) {
  const b = Array.from({ length: 5 }, (_, i) => { const x = i * 13 + r() * 6, y = (i % 2) * 7 + r() * 5, k = 0.7 + r() * 0.5; return `<path d="M${(x - 5 * k).toFixed(1)},${(y - 2 * k).toFixed(1)}q${(2.5 * k).toFixed(1)},${(-2.4 * k).toFixed(1)} ${(5 * k).toFixed(1)},${(2 * k).toFixed(1)}q${(2.5 * k).toFixed(1)},${(-4.4 * k).toFixed(1)} ${(5 * k).toFixed(1)},${(-2 * k).toFixed(1)}"/>`; }).join('');
  return `<g class="bg-birds"><g class="bg-flock">${b}</g></g>`;
}

/** Weihnachtsbaum mit Stern, Kugeln und Lichterkette (nur in der Winter-Edition) */
function xmasTree(x, y) {
  const h = 230, tiers = 6;
  let body = '', snow = '', balls = '', lights = '';
  const r = rng(77);
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 1);
    const top = y - h + k * h * 0.13, bw = 34 + t * 100, by = top + 46 + t * 16;
    body += `M${x},${top}L${x - bw / 2},${by}Q${x},${by + 7} ${x + bw / 2},${by}Z`;
    snow += `M${x - bw / 2 + 2},${by - 1}Q${x - bw / 4},${by + 3} ${x},${by + 2}Q${x + bw / 4},${by + 4} ${x + bw / 2 - 2},${by - 1}`;
    for (let i = 0; i < 2 + k; i++) {
      const bx = x + (r() - 0.5) * bw * 0.75, byy = by - 4 - r() * 10;
      balls += `<circle cx="${bx.toFixed(1)}" cy="${byy.toFixed(1)}" r="${(3.2 + r() * 1.8).toFixed(1)}" class="xm-ball ${r() > 0.5 ? 'g' : ''}"/>`;
    }
    for (let i = 0; i <= 6; i++) {
      const u = i / 6, lx = x - bw * 0.42 + u * bw * 0.84, ly = by - 8 + Math.sin(u * Math.PI) * 6;
      lights += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2" style="animation-delay:${(r() * 2).toFixed(2)}s"/>`;
    }
  }
  const sy = y - h - 4;
  const star = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 5.5 : 13; return `${(x + Math.cos(a) * rr).toFixed(1)},${(sy + Math.sin(a) * rr).toFixed(1)}`; }).join(' ');
  return `<g class="bg-xmas">
    <ellipse cx="${x}" cy="${y + 4}" rx="80" ry="9" class="xm-ground"/>
    <rect x="${x - 9}" y="${y - 18}" width="18" height="22" rx="2" class="xm-trunk"/>
    <path d="${body}" class="xm-body"/><path d="${snow}" class="xm-snow"/>
    <g class="xm-lights">${lights}</g>${balls}
    <circle cx="${x}" cy="${sy}" r="34" class="xm-glow"/><polygon points="${star}" class="xm-star"/>
  </g>`;
}

function scene() {
  const r = rng(424242);
  const far = peaks(r, 520, 170, 9);
  const mid = hills(r, 610, 90, 7);
  const front = hills(r, 700, 60, 6);
  const lakeY = 604;
  const stars = Array.from({ length: 70 }, () => `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * 420).toFixed(1)}" r="${(0.4 + r() * 1.1).toFixed(2)}" style="animation-delay:${(r() * 6).toFixed(2)}s"/>`).join('');
  // Schneekappen auf den fernen Gipfeln
  const snow = far.filter((_, i) => i % 2).map(([x, y]) => `M${x - 18},${y + 26}L${x},${y}L${x + 18},${y + 26}L${x + 8},${y + 20}L${x},${y + 28}L${x - 9},${y + 19}Z`).join('');
  return `<svg class="bg-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <radialGradient id="bg-sun-glow"><stop offset="0" stop-color="var(--sun)" stop-opacity=".9"/><stop offset=".25" stop-color="var(--sun)" stop-opacity=".35"/><stop offset="1" stop-color="var(--sun)" stop-opacity="0"/></radialGradient>
      <mask id="bg-moon-mask"><rect x="-20" y="-20" width="40" height="40" fill="#fff"/><circle cx="7" cy="-5" r="13" fill="#000"/></mask>
      <radialGradient id="bg-moon-glow"><stop offset="0" stop-color="#F3E6C4" stop-opacity=".45"/><stop offset="1" stop-color="#F3E6C4" stop-opacity="0"/></radialGradient>
      <linearGradient id="bg-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--mist)" stop-opacity="0"/><stop offset="1" stop-color="var(--mist)" stop-opacity=".55"/></linearGradient>
    </defs>
    <g class="bg-stars">${stars}</g>
    <g class="bg-clouds">${clouds(r)}</g>
    <g class="bg-l0">
      <g class="bg-moonwrap"><circle r="110" fill="url(#bg-moon-glow)"/><circle class="bg-moon" r="15" mask="url(#bg-moon-mask)"/></g>
      <g class="bg-sunwrap"><circle r="170" fill="url(#bg-sun-glow)"/><circle class="bg-sun" r="30"/></g>
    </g>
    <g class="bg-l1"><path d="${smooth(far)}" style="fill:var(--m1)"/><path d="${snow}" class="bg-snow"/><rect x="0" y="380" width="${W}" height="200" fill="url(#bg-mist)"/></g>
    ${birds(r)}
    <g class="bg-l2"><path d="${smooth(mid)}" style="fill:var(--m2)"/><path d="${trees(r, mid, 14, 26, 9)}" style="fill:var(--m2)"/><path d="${leafy(r, mid, 16, 26, 22, 120, 260)}" style="fill:var(--m2)"/>
      <g class="bg-lake"><path d="M-10,${lakeY}C90,${lakeY - 6} 300,${lakeY - 6} 410,${lakeY}L410,${lakeY + 40}L-10,${lakeY + 40}Z" class="bg-water"/>${Array.from({ length: 7 }, (_, i) => `<rect x="${(20 + r() * 330).toFixed(0)}" y="${(lakeY + 4 + i * 4).toFixed(0)}" width="${(16 + r() * 50).toFixed(0)}" height=".8" rx=".4" class="bg-glint" style="animation-delay:${(r() * 4).toFixed(2)}s"/>`).join('')}</g></g>
    <g class="bg-l3"><path d="${smooth(front)}" style="fill:var(--m3)"/><path d="${trees(r, front, 26, 58, 13)}" style="fill:var(--m3)"/><path d="${leafy(r, front, 34, 52, 40, 30, 300)}" style="fill:var(--m3)"/>${winterOn() ? xmasTree(332, yAt(front, 332) + 6) : ''}</g>
    <g class="bg-l4">${meadow(r)}</g>
  </svg>`;
}

/** Querformat, Tablet, Desktop: Ausschnitt mit Bergen und Himmel statt nur Wiese */
function frame() {
  const h = (W * innerHeight) / innerWidth, svg = document.querySelector('#bg .bg-svg');
  svg?.setAttribute('viewBox', h > 560 ? `0 0 ${W} ${H}` : `0 ${Math.round(Math.max(0, 600 - h))} ${W} ${Math.round(h)}`);
}

let layers = [];
function parallax() {
  const y = Math.min(window.scrollY, 1200);
  layers.forEach(([el, k]) => { el.style.transform = `translate3d(0,${(-y * k).toFixed(1)}px,0)`; });
}

/* ---------- Tag-Nacht-Zyklus (Gold & Eisen) ---------- */
const PAL = {
  // dunkel: kräftige Naturfarben je Tageszeit – Nachtblau, Morgenrot, Tagesblau, Abendglut
  night: { sky1: '#040817', sky2: '#0C1A36', sky3: '#1F3B66', sun: '#F3E6C4', mist: '#2A4570', m1: '#1A2A44', m2: '#0F2219', m3: '#07120D', stars: 1 },
  dawn: { sky1: '#1A1838', sky2: '#6E3260', sky3: '#F08A44', sun: '#FFD58A', mist: '#E59A6E', m1: '#5A4370', m2: '#24402F', m3: '#0F1D14', stars: 0.2 },
  day: { sky1: '#0D2A4A', sky2: '#2D6E9A', sky3: '#9FCBD8', sun: '#FFF1C2', mist: '#B5D6DE', m1: '#3C6180', m2: '#1F4C30', m3: '#0D2416', stars: 0 },
  dusk: { sky1: '#1E1238', sky2: '#93305A', sky3: '#FF8A3D', sun: '#FFB25E', mist: '#D0603E', m1: '#4C2A4E', m2: '#22351F', m3: '#10170D', stars: 0.1 },
  dusk2: { sky1: '#0A0A20', sky2: '#2C1A44', sky3: '#7A3050', sun: '#FF9A5E', mist: '#4C2C50', m1: '#251E3A', m2: '#12221A', m3: '#08110C', stars: 0.6 },
  // hell: Himmel, Wiesen, Wald – idyllisch, aber Text bleibt lesbar
  lnight: { sky1: '#9AA8D0', sky2: '#C3CCE6', sky3: '#E6EAF3', sun: '#FFF8E6', mist: '#EEF1F8', m1: '#8E9AB8', m2: '#6F8F78', m3: '#4F6F58', stars: 0.3 },
  ldawn: { sky1: '#C0A6DA', sky2: '#F4BCA2', sky3: '#FCE5C8', sun: '#FFD98E', mist: '#FFF1E2', m1: '#A898BE', m2: '#7FA272', m3: '#5A8150', stars: 0 },
  lday: { sky1: '#86BFEA', sky2: '#BFE0F4', sky3: '#EEF7F2', sun: '#FFF4CC', mist: '#F6FBF8', m1: '#8AA8C8', m2: '#6AA460', m3: '#3F7F3C', stars: 0 },
  ldusk: { sky1: '#9C8FD2', sky2: '#F2A47C', sky3: '#FBDAB0', sun: '#FFC27A', mist: '#FCE8D4', m1: '#A08AB2', m2: '#7A9A62', m3: '#557A44', stars: 0 },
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

export function skyTime() { const d = new Date(); return d.getHours() + d.getMinutes() / 60; }
export function isDaylight(t) { return t >= 7.5 && t < 18.5; }
export function phaseName(t = skyTime()) { return isDaylight(t) ? 'Tag' : 'Nacht'; }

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
  for (const [k, v] of Object.entries(p)) html.style.setProperty('--' + k, String(v));
  html.style.setProperty('--day', String(Math.max(0, 1 - p.stars * 1.6).toFixed(2)));
  const bg = document.getElementById('bg');
  const sun = bg?.querySelector('.bg-sunwrap'), moon = bg?.querySelector('.bg-moonwrap');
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
}

let iv = null;
export function restartSky() { clearInterval(iv); applySky(); iv = setInterval(applySky, 60000); }

export function initBackground() {
  const el = document.getElementById('bg');
  el.innerHTML = scene();
  frame(); window.addEventListener('resize', frame);
  layers = [['.bg-l0', 0.02], ['.bg-l1', 0.05], ['.bg-l2', 0.09], ['.bg-l3', 0.14], ['.bg-l4', 0.2], ['.bg-stars', 0.01], ['.bg-clouds', 0.03], ['.bg-birds', 0.06]].map(([s, k]) => [el.querySelector(s), k]);
  let ticking = false;
  let idle = 0;
  const root = document.documentElement;
  window.addEventListener('scroll', () => {
    if (!idle) root.classList.add('is-scrolling');
    clearTimeout(idle);
    idle = setTimeout(() => { root.classList.remove('is-scrolling'); idle = 0; }, 180);
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { parallax(); ticking = false; });
  }, { passive: true });
  restartSky();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') applySky(); });
}
