/* Titelbild: goldene Stunde in den Bergen – Startbildschirm & kurzer Splash beim Öffnen.
   Alles als SVG/CSS gezeichnet (keine Fremdbilder), Bewegung respektiert „Bewegung reduzieren“. */

/* kleiner, fester Zufall – das Bild sieht bei jedem Start gleich aus */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/* Bergkamm als Pfad: Grundlinie + Gipfel + feines Rauschen */
function ridge(r, { base, peaks, jag, w = 400, h = 860, step = 8 }) {
  const pts = [];
  for (let x = -10; x <= w + 10; x += step) {
    let y = base;
    for (const [px, ph, pw] of peaks) y -= ph * Math.exp(-(((x - px) / pw) ** 2));
    y += (r() - 0.5) * jag;
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M-10,${h} L${pts.join(' L')} L${w + 10},${h} Z`;
}

/* Tannen-Silhouette */
function pines(r, { y0, n, hMin, hMax, w = 400 }) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * (w + 40) - 20 + (r() - 0.5) * 14;
    const h = hMin + r() * (hMax - hMin);
    const b = y0 + (r() - 0.5) * 10;
    const hw = h * 0.2;
    // drei Etagen + Stamm
    d += `M${x},${b - h} L${x + hw * 0.55},${b - h * 0.62} L${x + hw * 0.3},${b - h * 0.62} L${x + hw * 0.85},${b - h * 0.3} L${x + hw * 0.5},${b - h * 0.3} L${x + hw},${b} L${x - hw},${b} L${x - hw * 0.5},${b - h * 0.3} L${x - hw * 0.85},${b - h * 0.3} L${x - hw * 0.3},${b - h * 0.62} L${x - hw * 0.55},${b - h * 0.62} Z `;
  }
  return d;
}

let svgCache = null;
function coverSVG() {
  if (svgCache) return svgCache;
  const r = rng(7031);
  const stars = Array.from({ length: 70 }, () => {
    const x = r() * 400, y = r() * 380, s = r() < 0.12 ? 1.5 : 0.5 + r() * 0.8;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(2)}" style="animation-delay:${(r() * 4).toFixed(2)}s;opacity:${(0.35 + r() * 0.6).toFixed(2)}"/>`;
  }).join('');
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2, b = a + 0.05 + r() * 0.05;
    const R = 700;
    return `<path d="M200,560 L${(200 + Math.cos(a) * R).toFixed(0)},${(560 + Math.sin(a) * R).toFixed(0)} L${(200 + Math.cos(b) * R).toFixed(0)},${(560 + Math.sin(b) * R).toFixed(0)} Z"/>`;
  }).join('');
  const far = ridge(r, { base: 612, peaks: [[40, 150, 55], [115, 95, 40], [292, 120, 42], [370, 185, 50]], jag: 6 });
  const mid = ridge(r, { base: 668, peaks: [[10, 105, 65], [140, 35, 45], [255, 45, 40], [395, 110, 60]], jag: 5 });
  const near = ridge(r, { base: 720, peaks: [[90, 55, 90], [310, 70, 80]], jag: 4 });
  const trees1 = pines(r, { y0: 725, n: 26, hMin: 34, hMax: 62 });
  const trees2 = pines(r, { y0: 800, n: 16, hMin: 70, hMax: 130 });
  const embers = Array.from({ length: 22 }, () => {
    const x = 20 + r() * 360, y = 560 + r() * 260;
    return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.8 + r() * 1.6).toFixed(1)}" style="animation-delay:-${(r() * 9).toFixed(2)}s;animation-duration:${(7 + r() * 6).toFixed(1)}s"/>`;
  }).join('');

  svgCache = `<svg class="cv-art" viewBox="0 0 400 860" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="cv-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#07060A"/><stop offset=".34" stop-color="#140E0A"/>
        <stop offset=".56" stop-color="#3D2410"/><stop offset=".68" stop-color="#8A5118"/>
        <stop offset=".74" stop-color="#D08A2C"/><stop offset=".8" stop-color="#6E3F14"/><stop offset="1" stop-color="#1A0F07"/>
      </linearGradient>
      <radialGradient id="cv-glow" cx="200" cy="560" r="330" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#FFE2A0" stop-opacity=".85"/><stop offset=".25" stop-color="#F0A945" stop-opacity=".45"/>
        <stop offset=".6" stop-color="#B8661C" stop-opacity=".12"/><stop offset="1" stop-color="#B8661C" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="cv-sun" cx=".5" cy=".42" r=".6">
        <stop offset="0" stop-color="#FFFBEA"/><stop offset=".45" stop-color="#FFE3A1"/><stop offset=".85" stop-color="#F2B24E"/><stop offset="1" stop-color="#E39A34"/>
      </radialGradient>
      <linearGradient id="cv-rim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#F7C873" stop-opacity=".9"/><stop offset=".06" stop-color="#F7C873" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="cv-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A2A10"/><stop offset=".5" stop-color="#2C190A"/><stop offset="1" stop-color="#1C1007"/></linearGradient>
      <linearGradient id="cv-mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33200F"/><stop offset="1" stop-color="#170E06"/></linearGradient>
      <linearGradient id="cv-mist" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#F2B65C" stop-opacity="0"/><stop offset=".5" stop-color="#F2B65C" stop-opacity=".28"/><stop offset="1" stop-color="#F2B65C" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="cv-shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".22" stop-color="#000" stop-opacity="0"/>
        <stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/>
      </linearGradient>
    </defs>
    <rect width="400" height="860" fill="url(#cv-sky)"/>
    <g class="cv-stars" fill="#FFF3D6">${stars}</g>
    <g class="cv-rays" fill="#FFD58A" opacity=".07">${rays}</g>
    <rect width="400" height="860" fill="url(#cv-glow)"/>
    <g class="cv-sunwrap"><circle class="cv-sun" cx="200" cy="560" r="64" fill="url(#cv-sun)"/></g>
    <path d="${far}" fill="url(#cv-far)"/>
    <path d="${far}" fill="url(#cv-rim)" opacity=".7"/>
    <rect class="cv-mist" x="-60" y="575" width="520" height="70" fill="url(#cv-mist)"/>
    <path d="${mid}" fill="url(#cv-mid)"/>
    <path d="${mid}" fill="url(#cv-rim)" opacity=".35"/>
    <rect class="cv-mist m2" x="-60" y="640" width="520" height="60" fill="url(#cv-mist)" opacity=".7"/>
    <path d="${near}" fill="#120B05"/>
    <path d="${trees1}" fill="#0E0904"/>
    <g class="cv-embers" fill="#FFC765">${embers}</g>
    <path d="${trees2}" fill="#070402"/>
    <rect y="800" width="400" height="60" fill="#070402"/>
    <rect width="400" height="860" fill="url(#cv-shade)"/>
  </svg>`;
  return svgCache;
}

const BARBELL = `<svg class="cv-bar" viewBox="0 0 220 24" aria-hidden="true">
  <defs><linearGradient id="cv-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0C2"/><stop offset=".5" stop-color="#D9A43B"/><stop offset="1" stop-color="#7A5012"/></linearGradient></defs>
  <rect x="6" y="10.5" width="208" height="3" rx="1.5" fill="url(#cv-steel)"/>
  <rect x="22" y="2" width="7" height="20" rx="1.5" fill="url(#cv-steel)"/><rect x="31" y="5" width="5" height="14" rx="1.2" fill="url(#cv-steel)"/>
  <rect x="191" y="2" width="7" height="20" rx="1.5" fill="url(#cv-steel)"/><rect x="184" y="5" width="5" height="14" rx="1.2" fill="url(#cv-steel)"/>
  <rect x="40" y="9" width="3" height="6" rx="1" fill="url(#cv-steel)"/><rect x="177" y="9" width="3" height="6" rx="1" fill="url(#cv-steel)"/>
</svg>`;

function wordmark(size = '') {
  return `<div class="cv-mark ${size}">
    <div class="cv-kicker"><i></i><span>Eisen · Natur · Disziplin</span><i></i></div>
    <h1 class="cv-word" aria-label="Down"><span data-t="DOWN">DOWN</span></h1>
    ${BARBELL}
    <p class="cv-tag">Wir holen dich hoch.</p>
  </div>`;
}

/** Titelbild-HTML. `actions` = Buttons unten (oder leer für den Splash) */
export function coverHTML(actions = '') {
  return `<div class="cv-scene">${coverSVG()}</div>
    <div class="cv-content">${wordmark()}${actions ? `<div class="cv-actions">${actions}</div>` : ''}</div>`;
}

/** Startbildschirm vor dem Onboarding – löst mit 'start' oder 'account' auf */
export function showCover({ account = false } = {}) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'cover';
    el.innerHTML = coverHTML(`
      <button class="btn btn-primary wide lg cv-go" data-cv="start">Los geht's</button>
      ${account ? `<button class="btn cv-ghost wide" data-cv="account">Ich habe schon ein Konto</button>` : ''}
      <p class="cv-fine">Kein Abo. Keine Werbung. Nur du und das Eisen.</p>`);
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cv]');
      if (!b) return;
      el.classList.add('out');
      setTimeout(() => el.remove(), 650);
      resolve(b.dataset.cv);
    });
  });
}

/** Kurzer Splash beim Öffnen der App (einmal pro Sitzung, Tippen überspringt) */
export function splash() {
  try { if (sessionStorage.getItem('down:splash')) return; sessionStorage.setItem('down:splash', '1'); } catch { return; }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = document.createElement('div');
  el.className = 'cover splash in';
  el.innerHTML = coverHTML();
  document.body.appendChild(el);
  const end = () => { if (el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => el.remove(), 650); };
  el.addEventListener('click', end);
  setTimeout(end, reduce ? 500 : 1500);
}
