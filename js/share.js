import { state } from './store.js';
import { getExercise } from './exercises.js';
import { workoutStats, bestOf, bestSetText } from './stats.js';
import { fmtDur, fmtVol, toast, entryUnit } from './util.js';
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
  // Hintergrund: warmes Eisen mit Vignette und Plakat-Streifen
  g.fillStyle = '#110F0C'; g.fillRect(0, 0, 1080, 1350);
  const glow = g.createRadialGradient(540, 120, 0, 540, 120, 900);
  glow.addColorStop(0, 'rgba(217,164,59,0.16)'); glow.addColorStop(1, 'rgba(217,164,59,0)');
  g.fillStyle = glow; g.fillRect(0, 0, 1080, 1350);
  const vig = g.createRadialGradient(540, 675, 400, 540, 675, 1000);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = vig; g.fillRect(0, 0, 1080, 1350);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(239,230,210,${Math.random() * 0.05})`; g.fillRect(Math.random() * 1080, Math.random() * 1350, 2, 2); }
  g.fillStyle = ACC; g.fillRect(0, 1290, 1080, 14); g.fillStyle = '#B3372B'; g.fillRect(0, 1310, 1080, 14);

  // Logo
  g.save(); g.translate(80, 80);
  g.beginPath(); g.arc(42, 42, 42, 0, Math.PI * 2); g.fillStyle = '#25211D'; g.fill();
  g.strokeStyle = ACC; g.lineWidth = 4; g.stroke();
  g.strokeStyle = ACC; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(42, 60); g.lineTo(42, 24); g.moveTo(27, 39); g.lineTo(42, 24); g.lineTo(57, 39); g.stroke();
  g.restore();
  g.fillStyle = '#EFE6D2'; g.font = `400 60px Anton, ${FONT}`; g.fillText('DOWN', 186, 144);
  g.fillStyle = 'rgba(239,230,210,0.66)'; g.font = `600 30px ${FONT}`; g.textAlign = 'right';
  g.fillText(new Date(w.start).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }), 1000, 134);
  g.textAlign = 'left';

  // Titel
  g.fillStyle = ACC; g.font = `700 34px ${FONT}`; g.fillText('TRAINING ABGESCHLOSSEN', 80, 290);
  g.fillStyle = '#EFE6D2'; g.font = `400 104px Anton, ${FONT}`; g.fillText(fit(g, w.name.toUpperCase(), 920), 80, 395);

  // Stats
  const st = workoutStats(w);
  const tiles = [['Dauer', fmtDur(st.duration)], ['Volumen', fmtVol(st.vol)], ['Sätze', String(st.sets)]];
  tiles.forEach(([l, v], i) => {
    const x = 80 + i * 314;
    rr(g, x, 450, 292, 170, 12); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(239,230,210,0.66)'; g.font = `600 30px ${FONT}`; g.fillText(l, x + 32, 512);
    g.fillStyle = '#EFE6D2'; g.font = `800 50px ${FONT}`; g.fillText(fit(g, v, 240), x + 32, 584);
  });

  // Übungen
  let y = 710;
  const max = w.prs?.length ? 5 : 7;
  w.exercises.slice(0, max).forEach((e) => {
    const ex = getExercise(e.exId);
    const n = e.sets.filter((s) => s.done && s.type !== 'W').length;
    const b = bestOf(e.sets, ex);
    g.fillStyle = ACC; g.font = `800 34px ${FONT}`; g.fillText(`${n}×`, 80, y);
    g.fillStyle = '#EFE6D2'; g.font = `700 36px ${FONT}`; g.fillText(fit(g, ex.name, 560), 160, y);
    g.fillStyle = 'rgba(239,230,210,0.66)'; g.font = `600 32px ${FONT}`; g.textAlign = 'right';
    g.fillText(bestSetText(b.best, ex, entryUnit(e)), 1000, y); g.textAlign = 'left';
    y += 66;
  });
  if (w.exercises.length > max) { g.fillStyle = '#8A857B'; g.font = `600 30px ${FONT}`; g.fillText(`+ ${w.exercises.length - max} weitere`, 160, y); y += 60; }

  // Rekorde
  if (w.prs?.length) {
    y += 10;
    rr(g, 80, y, 920, 110, 10); g.fillStyle = 'rgba(217,164,59,0.14)'; g.fill(); g.strokeStyle = ACC; g.lineWidth = 2; g.stroke();
    g.fillStyle = ACC; g.font = `800 38px ${FONT}`;
    g.fillText(`🏆  ${w.prs.length} neue${w.prs.length === 1 ? 'r' : ''} Rekord${w.prs.length === 1 ? '' : 'e'}`, 116, y + 68);
  }

  // Footer
  g.fillStyle = 'rgba(239,230,210,0.75)'; g.font = `600 30px ${FONT}`;
  g.fillText(state.settings.name ? `${state.settings.name} · Down holt dich hoch.` : 'Down holt dich hoch.', 80, 1270);
  return c;
}

export async function shareWorkout(w) {
  try {
    await document.fonts?.load?.('400 60px Anton').catch(() => {});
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
