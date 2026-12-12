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

/* ====================================================================== */
/* Erstes Anmeldemenü – läuft direkt im Titelbild weiter                   */
/* ====================================================================== */
const escH = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const GOALS = {
  1: 'Locker reinkommen – jeder Anfang zählt.',
  2: 'Solide Basis: zwei Ganzkörper-Einheiten.',
  3: 'Der Klassiker: Push, Pull, Beine.',
  4: 'Ernsthaft: Oberkörper/Unterkörper im Wechsel.',
  5: 'Fortgeschritten – Regeneration nicht vergessen.',
  6: 'Pump-Ära-Modus: zweimal Push/Pull/Beine.',
  7: 'Jeden Tag. Plan auch leichte Tage ein.',
};

/**
 * Begrüßung + Fragen + (optional) Konto, alles auf dem Titelbild.
 * @param {object} o
 * @param {boolean} o.cloud  Konto-Funktion verfügbar
 * @param {(mode:'signup'|'login', mail:string, pw:string) => Promise<{confirmed?:boolean}>} o.auth
 * @param {(mail:string) => Promise<void>} o.reset
 * @param {(file:File) => Promise<string>} o.avatar  Bild → Data-URL
 * @returns {Promise<{name:string, goal:number, unit:string, avatar:string, account:'none'|'signup'|'login'|'pending'}>}
 */
export function onboardingFlow({ cloud = false, auth, reset, avatar }) {
  return new Promise((resolve) => {
    const d = { name: '', goal: 3, unit: 'kg', avatar: '', account: 'none' };
    let step = 0, mode = 'signup', fromIntro = false;
    const steps = ['name', 'goal', 'unit', ...(cloud ? ['account'] : [])];
    const ICON = {
      cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
      back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
      arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
      check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
    };

    const el = document.createElement('div');
    el.className = 'cover';
    el.innerHTML = coverHTML(`
      <button class="btn btn-primary wide lg cv-go" data-cv="start">Los geht's</button>
      ${cloud ? `<button class="btn cv-ghost wide" data-cv="login">Ich habe schon ein Konto</button>` : ''}
      <p class="cv-fine">Kein Abo. Keine Werbung. Nur du und das Eisen.</p>`)
      + `<section class="ob" aria-live="polite"><div class="ob-top"><button class="ob-back" data-cv="back" aria-label="Zurück">${ICON.back}</button><div class="ob-prog"></div><span class="ob-n"></span></div><div class="ob-body"></div></section>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    const body = el.querySelector('.ob-body');

    const ini = () => escH((d.name.trim()[0] || '').toUpperCase());
    const views = {
      name: () => `<h2 class="ob-h">Wie heißt du?</h2><p class="ob-p">So begrüßt dich Down – und so sehen dich deine Freunde.</p>
        <div class="ob-me">
          <label class="ob-ava ${d.avatar ? 'has' : ''}" aria-label="Profilbild wählen">${d.avatar ? `<img src="${d.avatar}" alt="">` : `<b>${ini() || ICON.cam}</b>`}<i>${ICON.cam}</i><input type="file" accept="image/*" hidden id="ob-file"></label>
          <input class="ob-in" id="ob-name" value="${escH(d.name)}" placeholder="Dein Vorname" autocomplete="given-name" enterkeyhint="next" maxlength="30">
        </div>
        <p class="ob-hint">Profilbild ist optional – tipp auf den Kreis.</p>`,
      goal: () => `<h2 class="ob-h">Wie oft pro Woche?</h2><p class="ob-p">Dein Wochenziel. Du kannst es jederzeit ändern.</p>
        <div class="ob-goals">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button class="${n === d.goal ? 'on' : ''}" data-cv="goal" data-v="${n}" aria-label="${n}× pro Woche">${n}</button>`).join('')}</div>
        <p class="ob-cap"><b>${d.goal}× pro Woche</b> · ${GOALS[d.goal]}</p>`,
      unit: () => `<h2 class="ob-h">Kilo oder Pfund?</h2><p class="ob-p">Deine Haupteinheit. Einzelne Übungen kannst du später umstellen – falls das Studio in lbs beschriftet ist.</p>
        <div class="ob-units">
          <button class="${d.unit === 'kg' ? 'on' : ''}" data-cv="unit" data-v="kg"><b>kg</b><small>Kilogramm</small>${ICON.check}</button>
          <button class="${d.unit === 'lbs' ? 'on' : ''}" data-cv="unit" data-v="lbs"><b>lbs</b><small>Pfund</small>${ICON.check}</button>
        </div>`,
      account: () => `<h2 class="ob-h">${mode === 'login' ? 'Willkommen zurück' : 'Sichere deinen Fortschritt'}</h2>
        <p class="ob-p">${mode === 'login' ? 'Melde dich an – deine Trainings, Fotos und Freunde kommen automatisch.' : 'Mit Konto liegen deine Daten sicher auf allen Geräten. Offline geht trotzdem alles.'}</p>
        <div class="ob-seg"><button class="${mode === 'signup' ? 'on' : ''}" data-cv="mode" data-v="signup">Neu hier</button><button class="${mode === 'login' ? 'on' : ''}" data-cv="mode" data-v="login">Anmelden</button></div>
        <form class="ob-form" id="ob-form" novalidate>
          <input class="ob-in" type="email" id="ob-mail" placeholder="E-Mail" autocomplete="email" inputmode="email" required>
          <input class="ob-in" type="password" id="ob-pw" placeholder="Passwort${mode === 'signup' ? ' (mind. 6 Zeichen)' : ''}" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" minlength="6" required>
          <p class="ob-err" id="ob-err" hidden></p>
          <button class="btn btn-primary wide lg" type="submit">${mode === 'login' ? 'Anmelden' : 'Konto erstellen'}</button>
          ${mode === 'login' ? '<button class="ob-link" type="button" data-cv="forgot">Passwort vergessen?</button>' : ''}
        </form>
        ${fromIntro ? '' : `<button class="ob-link skip" data-cv="skip">Später – erst mal ohne Konto</button>`}`,
    };

    const paint = (dir = 1) => {
      const key = steps[step];
      el.querySelector('.ob-prog').innerHTML = (fromIntro ? ['account'] : steps).map((_, i) => `<i class="${i <= (fromIntro ? 0 : step) ? 'on' : ''}"></i>`).join('');
      el.querySelector('.ob-n').textContent = fromIntro ? '' : `${step + 1}/${steps.length}`;
      body.innerHTML = `<div class="ob-step ${dir < 0 ? 'rev' : ''}">${views[key]()}${key === 'account' ? '' : `<button class="btn btn-primary wide lg ob-next" data-cv="next">${step === steps.length - 1 ? `Los, ${escH(d.name.trim() || 'Champion')}` : 'Weiter'} ${ICON.arrow}</button>`}</div>`;
      bind(key);
    };

    const err = (m) => { const e = el.querySelector('#ob-err'); if (e) { e.textContent = m; e.hidden = !m; } };

    const bind = (key) => {
      if (key === 'name') {
        const inp = body.querySelector('#ob-name');
        inp.addEventListener('input', () => { d.name = inp.value; const b = body.querySelector('.ob-ava:not(.has) b'); if (b) b.innerHTML = ini() || ICON.cam; });
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); next(); } });
        setTimeout(() => { if (!matchMedia('(pointer: coarse)').matches) inp.focus(); }, 350);
        body.querySelector('#ob-file').addEventListener('change', async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try { d.avatar = await avatar(f); paint(0); } catch { /* Bild nicht lesbar */ }
        });
      }
      if (key === 'account') {
        body.querySelector('#ob-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const mail = body.querySelector('#ob-mail').value.trim(), pw = body.querySelector('#ob-pw').value;
          if (!/^\S+@\S+\.\S+$/.test(mail)) return err('Bitte gib eine gültige E-Mail ein.');
          if (pw.length < 6) return err('Das Passwort braucht mindestens 6 Zeichen.');
          if (!navigator.onLine) return err('Dafür brauchst du einmal Internet. Du kannst es auch später im Profil machen.');
          const btn = body.querySelector('button[type=submit]');
          btn.disabled = true; btn.classList.add('busy'); err('');
          try {
            const r = await auth(mode, mail, pw);
            d.account = mode === 'signup' && r && r.confirmed === false ? 'pending' : mode;
            d.mail = mail;
            finish();
          } catch (ex) { err(ex.message || 'Das hat nicht geklappt.'); }
          finally { btn.disabled = false; btn.classList.remove('busy'); }
        });
      }
    };

    const next = () => {
      if (step < steps.length - 1) { step++; paint(1); } else finish();
    };
    const finish = () => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 650);
      resolve(d);
    };

    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-cv]');
      if (!b) return;
      const a = b.dataset.cv;
      if (a === 'start') { fromIntro = false; step = 0; el.classList.add('ask'); paint(1); }
      if (a === 'login') { fromIntro = true; mode = 'login'; step = steps.indexOf('account'); el.classList.add('ask'); paint(1); }
      if (a === 'back') {
        if (fromIntro || step === 0) { el.classList.remove('ask'); return; }
        step--; paint(-1);
      }
      if (a === 'next') next();
      if (a === 'goal') { d.goal = +b.dataset.v; body.querySelectorAll('.ob-goals button').forEach((x) => x.classList.toggle('on', x === b)); body.querySelector('.ob-cap').innerHTML = `<b>${d.goal}× pro Woche</b> · ${GOALS[d.goal]}`; }
      if (a === 'unit') { d.unit = b.dataset.v; body.querySelectorAll('.ob-units button').forEach((x) => x.classList.toggle('on', x === b)); }
      if (a === 'mode') { mode = b.dataset.v; paint(0); }
      if (a === 'skip') finish();
      if (a === 'forgot') {
        const mail = body.querySelector('#ob-mail').value.trim();
        if (!mail) return err('Gib zuerst deine E-Mail ein.');
        try { await reset(mail); err(''); b.textContent = 'Link zum Zurücksetzen ist unterwegs ✓'; } catch (ex) { err(ex.message); }
      }
    });
  });
}
