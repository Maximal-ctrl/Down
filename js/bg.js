// Licht nach Tageszeit: tagsüber Papier, abends Eisen. Kein Szenenbild mehr – nur Körnung & Vignette (CSS).
import { state } from './store.js';

export function skyTime() { const d = new Date(); return d.getHours() + d.getMinutes() / 60; }
export function isDaylight(t) { return t >= 7.5 && t < 18.5; }
export function phaseName(t = skyTime()) { return isDaylight(t) ? 'Tag' : 'Nacht'; }

let onTheme = () => {};
export function onThemeChange(fn) { onTheme = fn; }

export function applySky() {
  const th = state.settings.theme;
  const dark = th === 'sky' ? !isDaylight(skyTime()) : th === 'dark' || (th === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const html = document.documentElement;
  const next = dark ? 'dark' : 'light';
  if (html.dataset.theme !== next) { html.dataset.theme = next; onTheme(); }
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.content = dark ? '#110F0C' : '#E9DFCA';
}

let iv = null;
export function restartSky() { clearInterval(iv); applySky(); iv = setInterval(applySky, 60000); }

export function initBackground() {
  restartSky();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') applySky(); });
}
