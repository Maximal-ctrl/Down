// Akzentfarbe frei wählbar
import { state } from './store.js';

export const ACCENTS = [
  { id: 'brass', name: 'Messing', hex: '#D9A43B' },
  { id: 'oxblood', name: 'Ochsenblut', hex: '#B3372B' },
  { id: 'iron', name: 'Eisen', hex: '#A8A29A' },
  { id: 'olive', name: 'Armee', hex: '#8A9A4B' },
  { id: 'denim', name: 'Denim', hex: '#5E8FB0' },
  { id: 'chalk', name: 'Kreide', hex: '#E8DFC9' },
  { id: 'lime', name: 'Limette', hex: '#B6F36A' },
  { id: 'rust', name: 'Rost', hex: '#C9682E' },
  { id: 'royal', name: 'Royal', hex: '#8A6BC2' },
]

const hex2rgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb2hex = (r) => '#' + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };

export function accentHex() {
  const a = state.settings.accent || 'brass';
  return a.startsWith('#') ? a : (ACCENTS.find((x) => x.id === a) || ACCENTS[0]).hex;
}

export function applyAccent() {
  const c = hex2rgb(accentHex());
  const light = document.documentElement.dataset.theme === 'light';
  const W = [255, 255, 255], K = [0, 0, 0];
  const st = document.documentElement.style;
  st.setProperty('--accent', rgb2hex(c));
  st.setProperty('--accent-hi', rgb2hex(mixc(c, W, 0.42)));
  st.setProperty('--accent-lo', rgb2hex(mixc(c, K, 0.3)));
  st.setProperty('--accent-ink', lum(c) > 0.35 ? rgb2hex(mixc(c, K, 0.86)) : '#FFFFFF');
  // Lesbare Textfarbe: auf hellem Glas dunkler, auf dunklem Glas heller
  let t = c;
  if (light) { while (lum(t) > 0.16) t = mixc(t, K, 0.12); } else { t = mixc(c, W, 0.15); while (lum(t) < 0.32) t = mixc(t, W, 0.12); }
  st.setProperty('--accent-text', rgb2hex(t));
  st.setProperty('--accent-soft', `rgba(${c.join(',')},${light ? 0.2 : 0.14})`);
  st.setProperty('--accent-glow', `rgba(${c.join(',')},.6)`);
}
