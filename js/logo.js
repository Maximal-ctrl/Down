/* Down-Logo: Gipfel mit Pfeilspitze vor aufgehender Sonne, Langhantel als Horizont.
   Eine Quelle für App, Favicon und Home-Bildschirm-Icons. */

let n = 0;

/**
 * @param {object} o
 * @param {number} o.size      Pixelgröße
 * @param {'app'|'square'|'mask'|'flat'} o.shape  app = abgerundet, square = vollflächig (iOS rundet selbst), mask = vollflächig mit sicherer Zone, flat = ohne Hintergrund
 * @param {string} o.id        feste ID (für statische Dateien)
 */
export function logoSVG({ size = 30, shape = 'app', id = null, cls = 'logo-mark' } = {}) {
  const p = id || 'dl' + n++;
  const k = shape === 'mask' ? 0.78 : 1; // maskable: Inhalt in die sichere Zone
  const t = `translate(256 256) scale(${k}) translate(-256 -256)`;
  const rx = shape === 'app' ? 'rx="114"' : '';
  const bg = shape === 'flat' ? '' : `<rect width="512" height="512" ${rx} fill="url(#${p}bg)"/>
    <rect width="512" height="512" ${rx} fill="url(#${p}glow)"/>`;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="${p}bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0A0807"/><stop offset=".55" stop-color="#1B120A"/><stop offset="1" stop-color="#2B1A0A"/>
    </linearGradient>
    <radialGradient id="${p}glow" cx="256" cy="268" r="250" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#F0A945" stop-opacity=".55"/><stop offset=".45" stop-color="#B8661C" stop-opacity=".18"/><stop offset="1" stop-color="#B8661C" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}sun" cx=".5" cy=".4" r=".62">
      <stop offset="0" stop-color="#FFFBEA"/><stop offset=".5" stop-color="#FFDE94"/><stop offset=".9" stop-color="#EFA640"/><stop offset="1" stop-color="#D98A2A"/>
    </radialGradient>
    <linearGradient id="${p}gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFF1C4"/><stop offset=".35" stop-color="#F2C66A"/><stop offset=".62" stop-color="#C98A2B"/><stop offset="1" stop-color="#8A5814"/>
    </linearGradient>
    <linearGradient id="${p}goldH" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#9A6318"/><stop offset=".25" stop-color="#F6D184"/><stop offset=".5" stop-color="#FFF3CF"/><stop offset=".75" stop-color="#F0C062"/><stop offset="1" stop-color="#9A6318"/>
    </linearGradient>
    <linearGradient id="${p}rock" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#3A2513"/><stop offset=".5" stop-color="#1E140B"/><stop offset="1" stop-color="#0E0905"/>
    </linearGradient>
    <clipPath id="${p}ring"><circle cx="256" cy="256" r="206"/></clipPath>
  </defs>
  ${bg}
  <g transform="${t}">
    <!-- Abzeichen-Ring -->
    <circle cx="256" cy="256" r="222" fill="none" stroke="url(#${p}gold)" stroke-width="10"/>
    <circle cx="256" cy="256" r="208" fill="#0D0906" stroke="#000" stroke-opacity=".5" stroke-width="2"/>
    <g clip-path="url(#${p}ring)">
      <rect x="40" y="40" width="432" height="432" fill="url(#${p}glow)"/>
      <!-- Sonnenstrahlen -->
      <g fill="#FFD58A" opacity=".13">
        <path d="M256 214 L150 40 L190 40 Z"/><path d="M256 214 L322 40 L362 40 Z"/>
        <path d="M256 214 L40 120 L40 165 Z"/><path d="M256 214 L472 120 L472 165 Z"/><path d="M256 214 L236 40 L276 40 Z"/>
      </g>
      <!-- Sonne -->
      <circle cx="256" cy="214" r="118" fill="#FFC765" opacity=".18"/>
      <circle cx="256" cy="214" r="98" fill="url(#${p}sun)"/>
      <!-- Hintere Gipfel -->
      <path d="M40 330 L98 262 L150 300 L190 276 L256 340 L322 276 L362 300 L414 258 L472 318 L472 472 L40 472 Z" fill="#5A3513"/>
      <path d="M40 330 L98 262 L150 300 L190 276 L256 340 L322 276 L362 300 L414 258 L472 318" fill="none" stroke="#F2B65C" stroke-opacity=".45" stroke-width="3"/>
      <!-- Hauptgipfel -->
      <path d="M104 372 L256 150 L408 372 Z" fill="url(#${p}rock)"/>
      <path d="M256 150 L104 372" stroke="#FFD58A" stroke-opacity=".8" stroke-width="5"/>
      <path d="M256 150 L408 372" stroke="#F2B65C" stroke-opacity=".3" stroke-width="3"/>
      <!-- Gipfel = Pfeilspitze (Gold) -->
      <path d="M256 150 L312 232 L280 216 L256 246 L232 216 L200 232 Z" fill="url(#${p}gold)" stroke="#3A2408" stroke-width="4" stroke-linejoin="round"/>
      <path d="M256 160 L212 224" stroke="#FFF6DA" stroke-opacity=".75" stroke-width="3" stroke-linecap="round"/>
      <rect x="40" y="371" width="432" height="120" fill="#0B0704"/>
    </g>
    <!-- Langhantel als Horizont -->
    <g>
      <rect x="58" y="362" width="396" height="18" rx="9" fill="#000" opacity=".45" transform="translate(0 5)"/>
      <rect x="58" y="362" width="396" height="18" rx="9" fill="url(#${p}goldH)"/>
      <rect x="96" y="326" width="28" height="90" rx="7" fill="url(#${p}gold)" stroke="#3A2408" stroke-width="3"/>
      <rect x="128" y="340" width="20" height="62" rx="6" fill="url(#${p}gold)" stroke="#3A2408" stroke-width="3"/>
      <rect x="388" y="326" width="28" height="90" rx="7" fill="url(#${p}gold)" stroke="#3A2408" stroke-width="3"/>
      <rect x="364" y="340" width="20" height="62" rx="6" fill="url(#${p}gold)" stroke="#3A2408" stroke-width="3"/>
      <rect x="152" y="359" width="10" height="24" rx="3" fill="url(#${p}gold)"/>
      <rect x="350" y="359" width="10" height="24" rx="3" fill="url(#${p}gold)"/>
    </g>
  </g>
</svg>`;
}
