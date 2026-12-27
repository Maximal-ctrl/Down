// Realistischer Athlet (Seitenansicht): schattierte Körpersegmente, Muskelaktivierung, Geräte
const f = (n) => n.toFixed(2);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const addv = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const LIGHT = unit([-0.55, -0.85]);

// Catmull-Rom → Bézier, geschlossen
function smooth(pts) {
  const n = pts.length;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}
// Offene Kurve durch Punkte (Catmull-Rom), ohne Anfang/Ende zu verbinden
function curve(pts, move) {
  let d = move ? `M${f(pts[0][0])} ${f(pts[0][1])}` : `L${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}
const interp = (prof, t, i) => {
  t = Math.max(prof[0][0], Math.min(prof[prof.length - 1][0], t));
  for (let k = 1; k < prof.length; k++) {
    if (t <= prof[k][0]) {
      const [t0, ...a] = prof[k - 1], [t1, ...b] = prof[k];
      const u = (t - t0) / (t1 - t0 || 1);
      const s = u * u * (3 - 2 * u);
      return a[i] + (b[i] - a[i]) * s;
    }
  }
  return prof[prof.length - 1][i + 1];
};

/** Segment A→B mit Profil [[t, breiteN, breiteM], …] */
function seg(A, B, prof, { from = 0, to = 1, side = 0, inset = 0, steps = 9, grow = 0, bend = 0 } = {}) {
  const d = unit(sub(B, A)), n = [d[1], -d[0]], len = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const left = [], right = [];
  for (let i = 0; i <= steps; i++) {
    const t = from + ((to - from) * i) / steps;
    const c0 = addv(A, d, len * t), c = bend ? addv(c0, n, bend * Math.sin(Math.PI * Math.max(0, Math.min(1, t)))) : c0;
    const wn = interp(prof, t, 0) + grow, wm = interp(prof, t, 1) + grow;
    if (side === 1) { left.push(addv(c, n, wn)); right.push(addv(c, n, wn * inset)); }
    else if (side === -1) { left.push(addv(c, n, -wm * inset)); right.push(addv(c, n, -wm)); }
    else { left.push(addv(c, n, wn)); right.push(addv(c, n, -wm)); }
  }
  // Seiten glatt, Enden rund
  const capA = addv(addv(A, d, len * from), d, -Math.min(2, (interp(prof, from, 0) + interp(prof, from, 1)) * 0.25));
  const capB = addv(addv(A, d, len * to), d, Math.min(2, (interp(prof, to, 0) + interp(prof, to, 1)) * 0.25));
  const r = right.reverse();
  const path = side ? curve(left, true) + curve(r, false) + 'Z'
    : curve([capA, ...left], true).replace(/^M[^C]+/, `M${f(left[0][0])} ${f(left[0][1])}`) + curve(left.slice(-1).concat([capB], r.slice(0, 1)), false) + curve(r, false) + curve([r[r.length - 1], capA, left[0]], false) + 'Z';
  return { d: path, n, mid: addv(A, d, len * 0.5), w: (interp(prof, 0.5, 0) + interp(prof, 0.5, 1)) / 2 };
}

// Körperprofile (Halbbreiten in Einheiten ≈ 2 cm)
const PROF_M = {
  torso: [[0, 7.6, 6.6], [0.12, 8.6, 6.2], [0.3, 6.1, 5.6], [0.52, 7.2, 7.0], [0.72, 8.4, 9.8], [0.88, 8.0, 8.2], [1, 5.6, 5.2]],
  thigh: [[0, 6.6, 6.8], [0.22, 7.8, 6.8], [0.55, 6.8, 5.6], [0.85, 4.9, 4.3], [1, 4.1, 3.8]],
  shin: [[0, 3.9, 3.9], [0.22, 3.4, 5.6], [0.45, 3.1, 5.1], [0.8, 2.2, 2.6], [1, 2, 2.2]],
  upper: [[0, 5.4, 5.8], [0.18, 5.6, 6.2], [0.55, 5.4, 5.6], [0.85, 3.7, 4.0], [1, 3.1, 3.3]],
  fore: [[0, 3.5, 3.6], [0.25, 4.1, 3.7], [0.7, 2.6, 2.5], [1, 1.9, 1.9]],
  neck: [[0, 3.8, 3.9], [1, 3.0, 3.1]],
  delt: [[0, 3.2, 3.4], [0.35, 6.0, 6.4], [0.75, 5.6, 6.0], [1, 4.4, 4.8]],
};
const PROF_W = {
  torso: [[0, 7.7, 6.2], [0.12, 8.4, 5.8], [0.32, 5.1, 4.8], [0.52, 5.6, 5.6], [0.72, 6.3, 7.7], [0.88, 6.1, 6.5], [1, 4.4, 4.2]],
  thigh: [[0, 6.6, 6.6], [0.22, 7.3, 6.5], [0.55, 6.0, 5.2], [0.85, 4.3, 3.9], [1, 3.7, 3.4]],
  shin: [[0, 3.5, 3.5], [0.22, 3.0, 4.8], [0.45, 2.7, 4.4], [0.8, 1.9, 2.3], [1, 1.8, 2.0]],
  upper: [[0, 3.9, 4.2], [0.18, 4.0, 4.4], [0.55, 3.7, 3.9], [0.85, 2.8, 3.0], [1, 2.5, 2.6]],
  fore: [[0, 2.8, 2.9], [0.25, 3.1, 2.9], [0.7, 2.1, 2.0], [1, 1.6, 1.6]],
  neck: [[0, 3.0, 3.1], [1, 2.4, 2.5]],
  delt: [[0, 2.4, 2.6], [0.35, 4.4, 4.7], [0.75, 4.1, 4.3], [1, 3.3, 3.5]],
};
// Welche Figur gezeichnet wird (Profil → Aussehen): 'm' oder 'w'
let PROF = PROF_M, W = false;
export function setFigure(v) { W = v === 'w'; PROF = W ? PROF_W : PROF_M; }

// Wo welcher Muskel sitzt: [Segment, Seite(1=N/-1=M), von, bis, Muskeln]
const ZONES = [
  ['torso', 1, 0.02, 0.26, ['gesaess', 'gesaess_m']],
  ['torso', 1, 0.26, 0.55, ['ruecken_u']],
  ['torso', 1, 0.45, 0.86, ['lat', 'trapez_m']],
  ['torso', 1, 0.84, 1, ['trapez_o']],
  ['torso', -1, 0.06, 0.5, ['bauch', 'obliques']],
  ['torso', -1, 0.56, 0.9, ['brust_m', 'brust_o']],
  ['delt', 0, 0.1, 0.95, ['delt_v', 'delt_s', 'delt_h']],
  ['upper', 1, 0.22, 0.92, ['bizeps', 'brachialis']],
  ['upper', -1, 0.15, 0.92, ['trizeps']],
  ['fore', 0, 0.05, 0.8, ['unterarme']],
  ['thigh', 1, 0.08, 0.92, ['quad']],
  ['thigh', -1, 0.12, 0.9, ['beinbeuger', 'adduktoren']],
  ['shin', -1, 0.08, 0.62, ['waden']],
  ['shin', 1, 0.08, 0.7, ['tibialis']],
];

function gradient(id, s, skin = 'sk') {
  const lit = s.n[0] * LIGHT[0] + s.n[1] * LIGHT[1] > 0 ? 1 : -1;
  const p1 = addv(s.mid, s.n, s.w * lit), p2 = addv(s.mid, s.n, -s.w * lit);
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}">
    <stop offset="0" class="${skin}-hi"/><stop offset=".42" class="${skin}-mid"/><stop offset="1" class="${skin}-lo"/></linearGradient>`;
}

/**
 * Zeichnet den Athleten. j = Gelenke, lv = Muskelbelastung (fein), tension 0..1
 */
export function athlete(j, { lv = {}, tension = 0.5, uid = 'a', gearBack = '', gearHand = '', gearFront = '', shorts = true, lie = false, flip = false } = {}) {
  const defs = [];
  let gi = 0;
  const part = (name, A, B, prof, cls = 'skin', opt = {}) => {
    const s = seg(A, B, prof, opt);
    const id = `${uid}g${gi++}`;
    defs.push(gradient(id, s, cls === 'shorts' ? 'sh' : 'sk'));
    return { s, svg: `<path d="${s.d}" fill="url(#${id})" class="${cls}"/>`, A, B, prof, name, bend: opt.bend || 0 };
  };
  const glow = (p) => ZONES.filter((z) => z[0] === p.name).map(([, side, a, b, ms]) => {
    const v = Math.max(...ms.map((m) => lv[m] || 0));
    if (v < 0.05) return '';
    const g = seg(p.A, p.B, p.prof, { from: a, to: b, side: side || 0, inset: 0.05, grow: -0.35, bend: p.bend });
    return `<path d="${g.d}" class="act" style="opacity:${f(Math.min(0.9, v * (0.25 + tension * 0.7)))}"/>`;
  }).join('');
  const defLines = (p, list) => list.map(([t0, t1, off]) => {
    const d = unit(sub(p.B, p.A)), n = [d[1], -d[0]], len = Math.hypot(p.B[0] - p.A[0], p.B[1] - p.A[1]);
    const pt = (t) => addv(addv(p.A, d, len * t), n, off * (off > 0 ? interp(p.prof, t, 0) : interp(p.prof, t, 1)));
    const a = pt(t0), m = pt((t0 + t1) / 2), b = pt(t1);
    return `<path d="M${f(a[0])} ${f(a[1])}Q${f(m[0] + n[0] * 0.6)} ${f(m[1] + n[1] * 0.6)} ${f(b[0])} ${f(b[1])}" class="mdef"/>`;
  }).join('');

  const torsoDir = unit(sub(j.sh, j.hip));
  // Kopfhaltung: halb mit dem Oberkörper, halb aufrecht
  const ta = Math.atan2(torsoDir[0], -torsoDir[1]) * 180 / Math.PI;
  const headAng = (lie ? ta : ta * 0.72) + (j.headA || 0);
  const hr = (headAng * Math.PI) / 180;
  const neckTop = addv(j.sh, [Math.sin(hr), -Math.cos(hr)], 4.2);
  const headC = addv(j.sh, [Math.sin(hr), -Math.cos(hr)], 9.8);

  // Fuß: Zehen bleiben möglichst am Boden
  const foot = (ankle, knee) => {
    let toe;
    const gy = 101;
    if (ankle[1] > gy - 7.5 && !lie) {
      const dy = gy - 0.6 - ankle[1];
      toe = [ankle[0] + Math.sqrt(Math.max(4, 56 - dy * dy)), gy - 0.6];
    } else {
      const sd = unit(sub(ankle, knee));
      toe = addv(ankle, [-sd[1], sd[0]], sd[0] > 0.3 ? -7.5 : 7.5);
    }
    const fd = unit(sub(toe, ankle)), fn = [fd[1], -fd[0]];
    const heel = addv(ankle, fd, -2.2);
    const pts = [addv(heel, fn, 1.8), addv(ankle, fn, 2.8), addv(addv(ankle, fd, 4), fn, 1.8), addv(toe, fn, 0.9), addv(toe, fd, 0.6), addv(toe, fn, -1.3), addv(heel, fn, -1.6)];
    return `<path d="${smooth(pts)}" class="shoe"/><path d="M${f(addv(heel, fn, -1.4)[0])} ${f(addv(heel, fn, -1.4)[1])}L${f(addv(toe, fn, -1.1)[0])} ${f(addv(toe, fn, -1.1)[1])}" class="sole"/>`;
  };
  const fist = (h, e) => {
    const d = unit(sub(h, e));
    const c = addv(h, d, 1.2);
    return `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="2.5" ry="2.1" transform="rotate(${f(Math.atan2(d[1], d[0]) * 180 / Math.PI)} ${f(c[0])} ${f(c[1])})" class="hand"/>`;
  };

  const legFar = [part('thigh', j.hip, j.knee2, PROF.thigh), part('shin', j.knee2, j.ankle2, PROF.shin)];
  const legNear = [part('thigh', j.hip, j.knee, PROF.thigh), part('shin', j.knee, j.ankle, PROF.shin)];
  const armFar = [part('upper', j.sh, j.elbow2, PROF.upper), part('fore', j.elbow2, j.hand2, PROF.fore)];
  const armNear = [part('upper', j.sh, j.elbow, PROF.upper), part('fore', j.elbow, j.hand, PROF.fore)];
  const torso = part('torso', j.hip, addv(j.sh, torsoDir, 2.2), PROF.torso, 'skin', { bend: j.bend || 0 });
  const neck = part('neck', addv(j.sh, torsoDir, -0.5), neckTop, PROF.neck);
  const shortsT = shorts ? part('torso', j.hip, j.sh, PROF.torso, 'shorts', { from: -0.02, to: 0.24, grow: 0.4, bend: j.bend || 0 }) : null;
  const top = W ? part('torso', j.hip, j.sh, PROF.torso, 'shorts', { from: 0.56, to: 0.95, grow: 0.35, bend: j.bend || 0 }).svg : '';
  const shortsN = shorts ? part('thigh', j.hip, j.knee, PROF.thigh, 'shorts', { from: -0.12, to: 0.36, grow: 0.45 }) : null;
  const shortsF = shorts ? part('thigh', j.hip, j.knee2, PROF.thigh, 'shorts', { from: -0.12, to: 0.36, grow: 0.45 }) : null;

  const delt = (sh, el) => {
    const d = unit(sub(el, sh));
    const p = part('delt', addv(sh, d, -3.2), addv(sh, d, 7.5), PROF.delt);
    return p.svg + glow(p);
  };
  const joint = (p, r) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${r}" class="joint"/>`;

  // Kopf (lokal gezeichnet, Gesicht nach rechts)
  const head = `<g transform="translate(${f(headC[0])} ${f(headC[1])}) rotate(${f(headAng)})${flip ? ' scale(-1 1)' : ''}">${W ? '<path d="M-3.6 -6C-9 -8 -11.8 -2.4 -9.8 5.4C-8.8 3.8 -7.2 2 -6.2 -.4C-5.4 -2 -4.4 -3.6 -3.6 -6Z" class="hair"/>' : ''}
    <path d="M-5.2 -1.5 C-5.6 -6.4 -2 -8.2 1 -7.9 C4.6 -7.6 6 -4.6 5.8 -1.4 C6.6 -0.6 6.8 0.6 6 1.2 C5.8 3.4 4.8 5.6 2.6 6.4 C0.6 7 -1.6 6.6 -3.2 5.6 C-5.2 4 -5.6 1.4 -5.2 -1.5Z" fill="url(#${uid}hd)" class="skin"/>
    <path d="M-5.4 -0.6 C-6 -6 -2.6 -8.6 1.2 -8.3 C4.4 -8.1 6.2 -6 6 -3.2 C4.6 -4.8 2 -5 0 -4.4 C-1.6 -3.2 -2.6 -1.4 -3.4 0.4 Z" class="hair"/>
    <ellipse cx="-2.2" cy="0.8" rx="1.3" ry="1.9" class="ear"/>
    <path d="M3.6 3.2 Q5 3.5 5.6 3" class="mdef"/><path d="M2.4 -0.6 L4.4 -0.9" class="brow"/><ellipse cx="3.6" cy="0.5" rx=".55" ry=".45" class="eye"/>
  </g>`;
 defs.push(`<radialGradient id="${uid}dl" cx=".35" cy=".3" r=".75"><stop offset="0" class="sk-hi"/><stop offset=".6" class="sk-mid"/><stop offset="1" class="sk-lo"/></radialGradient>`);
  defs.push(`<radialGradient id="${uid}hd" cx=".35" cy=".3" r=".8"><stop offset="0" class="sk-hi"/><stop offset=".55" class="sk-mid"/><stop offset="1" class="sk-lo"/></radialGradient>`);

  const torsoLines = j.bend ? '' : defLines(torso, [[0.66, 0.86, -0.72], [0.36, 0.52, -0.55], [0.55, 0.8, 0.65]]);
  const upperLines = defLines(armNear[0], [[0.3, 0.85, 0.1]]);
  const thighLines = defLines(legNear[0], [[0.35, 0.95, 0.35], [0.25, 0.8, -0.3]]);
  const shinLines = defLines(legNear[1], [[0.12, 0.5, -0.45]]);

  return {
    defs: defs.join(''),
    body: `${gearBack}
      <g class="far">${legFar.map((p) => p.svg).join('')}${shorts ? shortsF.svg : ''}${foot(j.ankle2, j.knee2)}
        ${delt(j.sh, j.elbow2)}${armFar.map((p) => p.svg).join('')}${fist(j.hand2, j.elbow2)}</g>
      ${neck.svg}${torso.svg}${top}${glow(torso)}${W ? '' : torsoLines}
      ${head}
      ${legNear.map((p) => p.svg + glow(p)).join('')}${joint(j.knee, W ? 3.2 : 3.7)}${thighLines}${shinLines}${shorts ? shortsT.svg + shortsN.svg : ''}${foot(j.ankle, j.knee)}
      ${gearHand}
      ${armNear.map((p) => p.svg + glow(p)).join('')}${joint(j.elbow, W ? 2.5 : 3.2)}${upperLines}${delt(j.sh, j.elbow)}${fist(j.hand, j.elbow)}
      ${gearFront}`,
  };
}

/* ---------------- Vorderansicht ---------------- */
const FP_M = {
  torso: [[0, 8.6, 8.6], [0.14, 9.2, 9.2], [0.38, 7.6, 7.6], [0.6, 9.2, 9.2], [0.84, 11.2, 11.2], [1, 8.6, 8.6]],
  neck: [[0, 4.4, 4.4], [1, 3.2, 3.2]],
};
const FP_W = {
  torso: [[0, 8.8, 8.8], [0.14, 9.2, 9.2], [0.4, 6.2, 6.2], [0.6, 7.2, 7.2], [0.84, 8.9, 8.9], [1, 6.9, 6.9]],
  neck: [[0, 3.4, 3.4], [1, 2.5, 2.5]],
};
const FZ = [
  ['thigh', 0.12, 0.88, ['quad', 'adduktoren', 'beinbeuger', 'gesaess', 'gesaess_m']], ['shin', 0.08, 0.6, ['waden', 'tibialis']],
  ['upper', 0.25, 0.9, ['bizeps', 'trizeps']], ['fore', 0.05, 0.8, ['unterarme']], ['delt', 0.1, 0.95, ['delt_v', 'delt_s', 'delt_h', 'rotator']],
];
/** Athlet von vorn (bzw. hinten). j: c = Becken, lean, hands/ankles [links, rechts] … bereits gelöste Gelenke */
export function athleteFront(j, { lv = {}, tension = 0.5, uid = 'a', back = false, gearBack = '', gearFront = '' } = {}) {
  const defs = [], FP = W ? FP_W : FP_M;
  if (W) j = { ...j, shs: j.shs.map((p) => addv(j.sh, sub(p, j.sh), 0.84)) }; // schmalere Schultern
  let gi = 0;
  const part = (name, A, B, prof, cls = 'skin', opt = {}) => {
    const s = seg(A, B, prof, opt), id = `${uid}g${gi++}`;
    defs.push(gradient(id, s, cls === 'shorts' ? 'sh' : 'sk'));
    return { svg: `<path d="${s.d}" fill="url(#${id})" class="${cls}"/>`, A, B, prof, name };
  };
  const act = (p, a, b, ms, grow = -0.9) => {
    const v = Math.max(...ms.map((m) => lv[m] || 0));
    return v < 0.05 ? '' : `<path d="${seg(p.A, p.B, p.prof, { from: a, to: b, grow }).d}" class="act" style="opacity:${f(Math.min(0.85, v * (0.25 + tension * 0.65)))}"/>`;
  };
  const glow = (p) => FZ.filter((z) => z[0] === p.name).map(([, a, b, ms]) => act(p, a, b, ms)).join('');
  const up = unit(sub(j.sh, j.c));
  const torso = part('torso', j.c, addv(j.sh, up, 2.4), FP.torso);
  const hr = Math.atan2(up[0], -up[1]) + ((j.head || 0) * Math.PI) / 180;
  const hd = [Math.sin(hr), -Math.cos(hr)];
  const neck = part('neck', addv(j.sh, up, -0.5), addv(j.sh, hd, 5), FP.neck);
  const hc = addv(j.sh, hd, 10.6), tx = (j.turn || 0) * 2.6;
  const limb = (i) => {
    const thigh = part('thigh', j.hips[i], j.knees[i], PROF.thigh), shin = part('shin', j.knees[i], j.ankles[i], PROF.shin);
    const sh = part('thigh', j.hips[i], j.knees[i], PROF.thigh, 'shorts', { from: -0.12, to: 0.4, grow: 0.45 });
    const a = j.ankles[i], o = i ? 1 : -1, y = Math.min(a[1] + 1.6, 100.4);
    const foot = `<path d="M${f(a[0] - 2.4)} ${f(a[1] - 1)}Q${f(a[0] - 3 + o)} ${f(y + 0.6)} ${f(a[0] - 2.6 + o * 1.5)} ${f(y + 0.6)}H${f(a[0] + 2.6 + o * 1.5)}Q${f(a[0] + 3 + o)} ${f(y + 0.6)} ${f(a[0] + 2.4)} ${f(a[1] - 1)}Z" class="shoe"/>`;
    return thigh.svg + glow(thigh) + shin.svg + glow(shin) + `<circle cx="${f(j.knees[i][0])}" cy="${f(j.knees[i][1])}" r="${W ? 3.1 : 3.6}" class="joint"/>` + foot + sh.svg;
  };
  const arm = (i) => {
    const S = j.shs[i], E = j.elbows[i], H = j.hands[i], d = unit(sub(E, S)), hd2 = unit(sub(H, E));
    const u = part('upper', S, E, PROF.upper), fo = part('fore', E, H, PROF.fore), de = part('delt', addv(S, d, -3), addv(S, d, 7), PROF.delt);
    const c = addv(H, hd2, 1.2);
    return u.svg + glow(u) + fo.svg + glow(fo) + `<circle cx="${f(E[0])}" cy="${f(E[1])}" r="${W ? 2.4 : 3.1}" class="joint"/>` + de.svg + glow(de) + `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="2.4" class="hand"/>`;
  };
  defs.push(`<radialGradient id="${uid}hd" cx=".35" cy=".3" r=".8"><stop offset="0" class="sk-hi"/><stop offset=".55" class="sk-mid"/><stop offset="1" class="sk-lo"/></radialGradient>`);
  const head = `<g transform="translate(${f(hc[0])} ${f(hc[1])}) rotate(${f((hr * 180) / Math.PI)})">${W && !back ? '<circle cx="0" cy="-9" r="2.9" class="hair"/>' : ''}
    <ellipse cx="-5.5" cy=".6" rx="1.1" ry="1.8" class="ear"/><ellipse cx="5.5" cy=".6" rx="1.1" ry="1.8" class="ear"/>
    <path d="M-5.4 -1.6C-5.6 -6.6 -2.6 -8 0 -8S5.6 -6.6 5.4 -1.6C5.4 2.6 3 6.6 0 6.6S-5.4 2.6 -5.4 -1.6Z" fill="url(#${uid}hd)" class="skin"/>
    ${W && back ? '<path d="M-2 -5C-3 2 -2.4 8 0 11C2.4 8 3 2 2 -5Z" class="hair tail"/>' : ''}
    ${back ? '<path d="M-5.7 0C-6 -6.8 -2.8 -8.6 0 -8.6S6 -6.8 5.7 0C5 3 3 4.6 0 4.6S-5 3 -5.7 0Z" class="hair"/>'
    : `<path d="M-5.7 -1C-6.2 -6.8 -2.8 -8.6 0 -8.6S6.2 -6.8 5.7 -1C4.8 -3.6 3.4 -4.6 0 -4.6S-4.8 -3.6 -5.7 -1Z" class="hair"/>
    <ellipse cx="${f(-2 + tx)}" cy="0" rx=".55" ry=".5" class="eye"/><ellipse cx="${f(2 + tx)}" cy="0" rx=".55" ry=".5" class="eye"/><path d="M${f(-1.3 + tx)} 3.6Q${f(tx)} 4.1 ${f(1.3 + tx)} 3.6" class="mdef"/>`}</g>`;
  const armsFront = j.armsBack ? '' : arm(0) + arm(1);
  const body = `${gearBack}${j.armsBack && !back ? arm(0) + arm(1) : ''}${neck.svg}${limb(0)}${limb(1)}${torso.svg}${W ? part('torso', j.c, j.sh, FP.torso, 'shorts', { from: 0.5, to: 0.93, grow: 0.3 }).svg : ''}
      ${act(torso, 0.62, 0.9, back ? ['lat', 'trapez_m', 'trapez_o'] : ['brust_m', 'brust_o'], -1.8)}${act(torso, 0.1, 0.52, back ? ['ruecken_u'] : ['bauch', 'obliques'], -2)}
      ${part('torso', j.c, j.sh, FP.torso, 'shorts', { from: -0.06, to: 0.2, grow: 0.3 }).svg}${head}${back && j.armsBack ? arm(0) + arm(1) : armsFront}${gearFront}`;
  return { defs: defs.join(''), body };
}

/* ---------------- Geräte ---------------- */
export const G = {
  plate(c, r = 11, uid = 'p') {
    const [x, y] = c;
    return `<g class="plate">
      <circle cx="${f(x + 1.6)}" cy="${f(y - 0.4)}" r="${r}" class="pl-back"/>
      <circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="url(#${uid}pl)" class="pl"/>
      <circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.82)}" class="pl-ring"/>
      <circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.32)}" class="pl-hub"/>
      <circle cx="${f(x)}" cy="${f(y)}" r="1.3" class="pl-sleeve"/>
    </g>`;
  },
  sleeve(c) { return `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="1.6" class="pl-sleeve"/><circle cx="${f(c[0])}" cy="${f(c[1])}" r="0.7" class="pl-hub"/>`; },
  plateDefs: (uid) => `<radialGradient id="${uid}pl" cx=".38" cy=".32" r=".75"><stop offset="0" class="ir-hi"/><stop offset=".6" class="ir-mid"/><stop offset="1" class="ir-lo"/></radialGradient>`,
  dumbbell(h, uid) {
    return `<g class="db"><rect x="${f(h[0] - 4.2)}" y="${f(h[1] - 4.4)}" width="3" height="8.8" rx="1.2" fill="url(#${uid}pl)"/><rect x="${f(h[0] + 1.4)}" y="${f(h[1] - 4.4)}" width="3" height="8.8" rx="1.2" fill="url(#${uid}pl)"/><rect x="${f(h[0] - 1.4)}" y="${f(h[1] - 0.7)}" width="2.8" height="1.4" class="steel"/></g>`;
  },
  kettlebell(h, uid) {
    return `<g><path d="M${f(h[0] - 2.4)} ${f(h[1] + 1)} C${f(h[0] - 2.6)} ${f(h[1] - 2.6)} ${f(h[0] + 2.6)} ${f(h[1] - 2.6)} ${f(h[0] + 2.4)} ${f(h[1] + 1)}" class="kb-handle"/><circle cx="${f(h[0])}" cy="${f(h[1] + 5)}" r="4.6" fill="url(#${uid}pl)"/></g>`;
  },
  bench(x1, x2, y, { legs = true } = {}) {
    return `<g class="bench">${legs ? `<path d="M${x1 + 6} ${y + 3}V100.4M${x2 - 6} ${y + 3}V100.4M${x1 + 2} 100.6H${x1 + 10}M${x2 - 10} 100.6H${x2 - 2}" class="frame"/>` : ''}
      <rect x="${x1}" y="${y}" width="${x2 - x1}" height="4.2" rx="2" class="pad"/><path d="M${x1 + 2} ${y + 1}H${x2 - 2}" class="stitch"/></g>`;
  },
  rack() {
    return `<g class="rack"><path d="M14 -2V101M86 -2V101M14 34H20M80 34H86" class="frame"/><path d="M14 101H24M76 101H86" class="frame thin"/></g>`;
  },
  pullbar() {
    return `<g class="rack"><path d="M28 -4V101M78 -4V101" class="frame"/><path d="M24 5H82" class="bar"/></g>`;
  },
  tower(x, hand, low = false) {
    const py = low ? 92 : 6;
    return `<g class="tower"><rect x="${x - 2.5}" y="-4" width="5" height="105" rx="1" class="frame-fill"/>
      ${[0, 1, 2, 3, 4].map((i) => `<rect x="${x - 2}" y="${82 + i * 3.4}" width="4" height="3" class="stack"/>`).join('')}
      <circle cx="${x - 3}" cy="${py}" r="2.6" class="pulley"/><path d="M${x - 3} ${py}L${f(hand[0])} ${f(hand[1])}" class="cable"/></g>`;
  },
  bars() {
    return `<g class="rack"><path d="M66 61V101M40 61V101" class="frame"/><path d="M36 61H72" class="bar"/></g>`;
  },
  seat() {
    return `<g class="machine"><path d="M30 76V100.5M52 76V100.5M26 100.6H58" class="frame"/><rect x="26" y="70" width="30" height="5" rx="2.2" class="pad"/><rect x="20" y="34" width="5.4" height="38" rx="2.4" class="pad"/><circle cx="58" cy="78" r="2" class="pulley"/></g>`;
  },
  legpad(a) {
    return `<rect x="${f(a[0] - 2.6)}" y="${f(a[1] - 2.6)}" width="5.2" height="5.2" rx="2.4" class="pad"/>`;
  },
  sledPlate(a) {
    return `<g class="machine"><rect x="${f(a[0] + 2)}" y="${f(a[1] - 14)}" width="3.6" height="22" rx="1.2" transform="rotate(-30 ${f(a[0] + 3.8)} ${f(a[1] - 3)})" class="frame-fill"/></g>`;
  },
  hyper() {
    return `<g class="machine"><path d="M36 76L44 100.5M30 100.6H58M20 88L14 100.5" class="frame"/><rect x="34" y="68" width="14" height="6" rx="2.6" class="pad"/><rect x="12" y="82" width="7" height="5" rx="2.2" class="pad"/></g>`;
  },
  wall(x) { return `<rect x="${x}" y="-6" width="4" height="107" rx="1" class="wall"/>`; },
  chair(x) { return `<g class="machine"><path d="M${x + 3} 80V100.5M${x + 21} 80V100.5" class="frame"/><rect x="${x}" y="77" width="24" height="4.4" rx="2" class="pad"/></g>`; },
  towel(a, b, sag = 3) { return `<path d="M${f(a[0])} ${f(a[1])}Q${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2 + sag)} ${f(b[0])} ${f(b[1])}" class="towel"/>`; },
  mat() { return '<rect x="2" y="99.2" width="96" height="2" rx="1" class="mat"/>'; },
  wheel(h) { return `<circle cx="${f(h[0])}" cy="${f(h[1] + 0.5)}" r="3.8" class="wheel"/><circle cx="${f(h[0])}" cy="${f(h[1] + 0.5)}" r="1.2" class="steel"/>`; },
  rope(h) { return `<path d="M${f(h[0])} ${f(h[1])}Q${f(h[0] + 10)} ${f(h[1] + 8)} ${f(h[0] + 18)} ${f(h[1] + 2)}T100 99" class="rope"/>`; },
};
