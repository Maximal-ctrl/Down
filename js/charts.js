import { esc } from './util.js';

const W = 340;

export function lineChart(points, { h = 170, fmtY = (v) => v, fmtX = (x) => '' } = {}) {
  if (points.length < 2) return `<div class="chart-empty">Noch zu wenige Daten – nach dem nächsten Training siehst du hier deinen Verlauf.</div>`;
  const pad = { l: 8, r: 8, t: 22, b: 24 };
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (y0 === y1) { y0 -= 1; y1 += 1; }
  const span = y1 - y0; y0 -= span * 0.15; y1 += span * 0.1;
  const X = (x) => pad.l + ((x - x0) / (x1 - x0 || 1)) * (W - pad.l - pad.r);
  const Y = (y) => pad.t + (1 - (y - y0) / (y1 - y0)) * (h - pad.t - pad.b);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
  const area = `${d}L${X(x1).toFixed(1)},${h - pad.b}L${X(x0).toFixed(1)},${h - pad.b}Z`;
  const maxI = ys.indexOf(Math.max(...ys));
  const last = points[points.length - 1];
  const id = 'g' + Math.random().toString(36).slice(2, 7);
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
    ${[0.25, 0.5, 0.75].map((f) => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${pad.t + f * (h - pad.t - pad.b)}" y2="${pad.t + f * (h - pad.t - pad.b)}" class="grid"/>`).join('')}
    <path d="${area}" fill="url(#${id})"/>
    <path d="${d}" class="line"/>
    ${points.length <= 40 ? points.map((p) => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="2.6" class="pt"/>`).join('') : ''}
    <circle cx="${X(last.x)}" cy="${Y(last.y)}" r="5" class="pt-last"/>
    <text x="${Math.min(Math.max(X(points[maxI].x), 30), W - 30)}" y="${Y(points[maxI].y) - 9}" class="lbl" text-anchor="middle">${esc(fmtY(points[maxI].y))}</text>
    <text x="${pad.l}" y="${h - 6}" class="ax">${esc(fmtX(x0))}</text>
    <text x="${W - pad.r}" y="${h - 6}" class="ax" text-anchor="end">${esc(fmtX(x1))}</text>
  </svg>`;
}

export function barChart(items, { h = 150, fmtY = (v) => v, goal = null } = {}) {
  const pad = { l: 4, r: 4, t: 20, b: 22 };
  const max = Math.max(goal || 0, ...items.map((i) => i.value), 1);
  const bw = (W - pad.l - pad.r) / items.length;
  const Y = (v) => pad.t + (1 - v / max) * (h - pad.t - pad.b);
  const gy = goal ? Y(goal) : null;
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img">
    ${gy != null ? `<line x1="${pad.l}" x2="${W - pad.r}" y1="${gy}" y2="${gy}" class="goal"/>` : ''}
    ${items.map((it, i) => {
      const x = pad.l + i * bw + bw * 0.18, w = bw * 0.64, y = Y(it.value), bh = h - pad.b - y;
      const cls = it.hl ? 'bar hl' : it.value ? 'bar' : 'bar zero';
      return `<rect x="${x.toFixed(1)}" y="${(it.value ? y : h - pad.b - 3).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(bh, 3).toFixed(1)}" rx="${Math.min(5, w / 2).toFixed(1)}" class="${cls}"/>
        ${it.value && (it.hl || items.length <= 12) ? `<text x="${(x + w / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" class="lbl sm" text-anchor="middle">${esc(fmtY(it.value))}</text>` : ''}
        ${it.label ? `<text x="${(x + w / 2).toFixed(1)}" y="${h - 6}" class="ax" text-anchor="middle">${esc(it.label)}</text>` : ''}`;
    }).join('')}
  </svg>`;
}

export function ring(p, size = 96, stroke = 9) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(1, p)));
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-bg" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-fg" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg>`;
}
