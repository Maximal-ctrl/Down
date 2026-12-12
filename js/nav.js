let renderer = () => {};
let internal = false;
export function setRenderer(fn) { renderer = fn; }
export function markInternal() { internal = true; }

/** Navigieren; replace=true ersetzt den aktuellen Verlaufseintrag (z. B. nach dem Speichern) */
export function go(path, replace = false) {
  if (location.hash === '#' + path) return renderer(false);
  if (replace) location.replace('#' + path);
  else location.hash = path;
}
export function refresh() { renderer(true); }
export function back(fallback = '/home') {
  if (internal && history.length > 1) history.back();
  else go(fallback, true);
}
