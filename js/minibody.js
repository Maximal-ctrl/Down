// Kleines Körper-Piktogramm: Zielmuskel rot, Hilfsmuskeln heller
const BACK = new Set(['ruecken', 'unterer_ruecken', 'trapez', 'trizeps', 'beinbeuger', 'gesaess', 'waden']);

/* Regionen: [Schlüssel, SVG-Form] – Ansicht vorne bzw. hinten (viewBox 0 0 24 44) */
const sym = (x, w) => [x, 24 - x - w];
const R = (k, x, y, w, h, r = 1.6) => sym(x, w).map((xx) => `<rect data-k="${k}" x="${xx}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`).join('');
const FRONT = [
  ['schultern', R('schultern', 4.4, 8.6, 3.6, 3.6, 1.8)],
  ['brust', R('brust', 8.1, 8.8, 3.7, 4.6, 1.4)],
  ['bizeps', R('bizeps', 3.6, 12.6, 2.6, 5.2, 1.3)],
  ['unterarme', R('unterarme', 2.6, 18.2, 2.4, 5.6, 1.2)],
  ['bauch', `<rect data-k="bauch" x="9.1" y="13.8" width="5.8" height="8.2" rx="1.4"/>`],
  ['adduktoren', R('adduktoren', 10.1, 23.4, 1.7, 5, 0.8)],
  ['quadrizeps', R('quadrizeps', 7.4, 23, 2.6, 9.4, 1.3)],
  ['waden', R('waden', 8, 33.4, 2.6, 7.6, 1.2)],
];
const BACKS = [
  ['trapez', `<path data-k="trapez" d="M9.3 6.8h5.4l2.6 2.4-2.8 4.6h-5l-2.8-4.6z"/>`],
  ['schultern', R('schultern', 4.4, 8.6, 3.6, 3.6, 1.8)],
  ['ruecken', R('ruecken', 7.6, 11.6, 4.2, 5.6, 1.4)],
  ['unterer_ruecken', `<rect data-k="unterer_ruecken" x="9.4" y="17.6" width="5.2" height="4.2" rx="1.2"/>`],
  ['trizeps', R('trizeps', 3.6, 12.6, 2.6, 5.2, 1.3)],
  ['unterarme', R('unterarme', 2.6, 18.2, 2.4, 5.6, 1.2)],
  ['gesaess', R('gesaess', 7.6, 22, 4.2, 4.6, 1.8)],
  ['beinbeuger', R('beinbeuger', 7.6, 27, 2.8, 6, 1.3)],
  ['waden', R('waden', 8, 33.4, 2.6, 7.6, 1.2)],
];
const HEAD = '<circle class="mb-head" cx="12" cy="3.6" r="2.9"/><rect class="mb-sil" x="7.2" y="7.4" width="9.6" height="15" rx="3"/><rect class="mb-sil" x="7.4" y="22" width="9.2" height="11.6" rx="2"/>';

const cache = new Map();
/** muscle = Hauptmuskel, sec = Hilfsmuskeln */
export function miniBody(muscle, sec = []) {
  const key = muscle + '|' + sec.join(',');
  if (cache.has(key)) return cache.get(key);
  const all = muscle === 'ganzkoerper' || muscle === 'cardio';
  const back = BACK.has(muscle);
  const set = back ? BACKS : FRONT;
  const parts = set.map(([k, svg]) => {
    const c = all ? (muscle === 'cardio' ? 's' : 'p') : k === muscle ? 'p' : sec.includes(k) ? 's' : '';
    return svg.replace(/data-k="[^"]+"/g, `class="mb-m ${c ? 'mb-' + c : ''}"`);
  }).join('');
  const out = `<svg class="minibody" viewBox="0 0 24 44" aria-hidden="true">${HEAD}${parts}${back ? '' : ''}</svg>`;
  cache.set(key, out);
  return out;
}

/** Vorder- und Rückansicht mit mehreren Muskeln, w = { muskel: 0..1 } */
export function miniBodies(w = {}) {
  const part = (set) => set.map(([k, svg]) => {
    const v = w[k] || (w.ganzkoerper ? w.ganzkoerper * 0.5 : 0);
    return svg.replace(/data-k="[^"]+"/g, `class="mb-m${v > 0.05 ? ' mb-w' : ''}"${v > 0.05 ? ` style="--w:${Math.min(1, v).toFixed(2)}"` : ''}`);
  }).join('');
  return `<svg class="minibody2" viewBox="0 0 52 44" aria-hidden="true"><g>${HEAD}${part(FRONT)}</g><g transform="translate(28 0)">${HEAD}${part(BACKS)}</g></svg>`;
}
