import { state } from './store.js';
import { getExercise } from './exercises.js';
import { workoutStats, bestOf, bestSetText } from './stats.js';
import { fmtDur, fmtVol, toast } from './util.js';
import { accentHex } from './theme.js';

const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Segoe UI", Roboto, sans-serif';

function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

function fit(g, text, max) {
  if (g.measureText(text).width <= max) return text;
  while (text.length > 3 && g.measureText(text + '…').width > max) text = text.slice(0, -1);
  return text + '…';
}

export function drawCard(w) {
  const ACC = accentHex();
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  // Hintergrund
  const sky = g.createLinearGradient(0, 0, 0, 1350);
  sky.addColorStop(0, '#0B1F2A'); sky.addColorStop(0.55, '#12403D'); sky.addColorStop(1, '#2C6B4C');
  g.fillStyle = sky; g.fillRect(0, 0, 1080, 1350);
  const glow = g.createRadialGradient(820, 260, 0, 820, 260, 700);
  glow.addColorStop(0, 'rgba(232,255,176,0.30)'); glow.addColorStop(1, 'rgba(232,255,176,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 1080, 1350);
  // Berge & Wald
  g.fillStyle = 'rgba(16,52,44,0.85)';
  g.beginPath(); g.moveTo(0, 1350); g.lineTo(0, 1060); g.lineTo(180, 930); g.lineTo(300, 1010); g.lineTo(520, 860); g.lineTo(720, 1000); g.lineTo(880, 920); g.lineTo(1080, 1040); g.lineTo(1080, 1350); g.fill();
  g.fillStyle = 'rgba(8,30,26,0.95)';
  g.beginPath(); g.moveTo(0, 1350); g.lineTo(0, 1180); g.bezierCurveTo(260, 1110, 520, 1190, 760, 1150); g.bezierCurveTo(900, 1128, 1000, 1150, 1080, 1140); g.lineTo(1080, 1350); g.fill();
  for (let x = 10; x < 1080; x += 46 + ((x * 7) % 30)) {
    const h = 60 + ((x * 13) % 70), y = 1185 - Math.sin(x / 160) * 20;
    g.beginPath(); g.moveTo(x, y - h); g.lineTo(x - h * 0.24, y); g.lineTo(x + h * 0.24, y); g.fill();
  }

  // Logo
  g.save(); g.translate(80, 80);
  rr(g, 0, 0, 84, 84, 26); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.stroke();
  g.strokeStyle = ACC; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(42, 60); g.lineTo(42, 24); g.moveTo(27, 39); g.lineTo(42, 24); g.lineTo(57, 39); g.stroke();
  g.restore();
  g.fillStyle = '#F5F5F7'; g.font = `800 52px ${FONT}`; g.fillText('down', 186, 140);
  g.fillStyle = 'rgba(235,245,238,0.66)'; g.font = `600 30px ${FONT}`; g.textAlign = 'right';
  g.fillText(new Date(w.start).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }), 1000, 134);
  g.textAlign = 'left';

  // Titel
  g.fillStyle = ACC; g.font = `700 34px ${FONT}`; g.fillText('TRAINING ABGESCHLOSSEN', 80, 290);
  g.fillStyle = '#F5F5F7'; g.font = `800 92px ${FONT}`; g.fillText(fit(g, w.name, 920), 80, 390);

  // Stats
  const st = workoutStats(w);
  const tiles = [['Dauer', fmtDur(st.duration)], ['Volumen', fmtVol(st.vol)], ['Sätze', String(st.sets)]];
  tiles.forEach(([l, v], i) => {
    const x = 80 + i * 314;
    rr(g, x, 450, 292, 170, 36); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(235,245,238,0.66)'; g.font = `600 30px ${FONT}`; g.fillText(l, x + 32, 512);
    g.fillStyle = '#F5F5F7'; g.font = `800 50px ${FONT}`; g.fillText(fit(g, v, 240), x + 32, 584);
  });

  // Übungen
  let y = 710;
  const max = w.prs?.length ? 5 : 7;
  w.exercises.slice(0, max).forEach((e) => {
    const ex = getExercise(e.exId);
    const n = e.sets.filter((s) => s.done && s.type !== 'W').length;
    const b = bestOf(e.sets, ex);
    g.fillStyle = ACC; g.font = `800 34px ${FONT}`; g.fillText(`${n}×`, 80, y);
    g.fillStyle = '#F5F5F7'; g.font = `700 36px ${FONT}`; g.fillText(fit(g, ex.name, 560), 160, y);
    g.fillStyle = 'rgba(235,245,238,0.66)'; g.font = `600 32px ${FONT}`; g.textAlign = 'right';
    g.fillText(bestSetText(b.best, ex), 1000, y); g.textAlign = 'left';
    y += 66;
  });
  if (w.exercises.length > max) { g.fillStyle = '#5A5A66'; g.font = `600 30px ${FONT}`; g.fillText(`+ ${w.exercises.length - max} weitere`, 160, y); y += 60; }

  // Rekorde
  if (w.prs?.length) {
    y += 10;
    rr(g, 80, y, 920, 110, 28); g.fillStyle = 'rgba(182,243,106,0.16)'; g.fill();
    g.fillStyle = ACC; g.font = `800 38px ${FONT}`;
    g.fillText(`🏆  ${w.prs.length} neue${w.prs.length === 1 ? 'r' : ''} Rekord${w.prs.length === 1 ? '' : 'e'}`, 116, y + 68);
  }

  // Footer
  g.fillStyle = 'rgba(235,245,238,0.75)'; g.font = `600 30px ${FONT}`;
  g.fillText(state.settings.name ? `${state.settings.name} · Down holt dich hoch.` : 'Down holt dich hoch.', 80, 1270);
  return c;
}

export async function shareWorkout(w) {
  try {
    const c = drawCard(w);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    const file = new File([blob], 'down-training.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Mein Training mit Down' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'down-training.png'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('Bild gespeichert');
  } catch (e) {
    console.error(e);
    toast('Teilen hat nicht geklappt');
  }
}
