// Foto-Beiträge nach dem Training: Tagebuch im Kalender und – mit Konto – Feed für Freunde.
import { state, save, uid } from './store.js';
import { workoutStats } from './stats.js';
import { esc, icon, fmtDur, fmtVol, toast, openSheet, confirmDialog } from './util.js';
import { putPhoto, delPhoto, compress, hydratePhotos, photoURL } from './photos.js';
import { isLoggedIn } from './cloud.js';
import { refresh } from './nav.js';
import { remotePhoto } from './sync.js';

export const showPhotos = (root) => hydratePhotos(root, remotePhoto);

export const postOf = (workoutId) => state.posts.find((p) => p.workoutId === workoutId);
export const postsOnDay = (d) => state.posts.filter((p) => new Date(p.ts).toDateString() === d.toDateString());

export function statsLine(st) {
  if (!st) return '';
  return [st.name, st.dur ? fmtDur(st.dur) : '', st.vol ? fmtVol(st.vol) : '', st.prs ? `${st.prs} ${st.prs === 1 ? 'Rekord' : 'Rekorde'}` : ''].filter(Boolean).join(' · ');
}

/** Beitrag als Karte (eigener oder von Freunden) */
export function postCard(p, { name = '', key = 'p:' + p.id, own = true, ts = p.ts, compact = false } = {}) {
  return `<article class="post ${compact ? 'compact' : ''}">
    ${name ? `<header class="post-h"><span class="avatar">${esc(name[0]?.toUpperCase() || '?')}</span><div><b>${esc(name)}</b><small>${new Date(ts).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}</small></div></header>` : ''}
    ${p.photo ? `<div class="ph"><img data-photo="${esc(key)}" alt="Trainingsfoto" loading="lazy"></div>` : ''}
    <div class="post-b">${p.text ? `<p>${esc(p.text)}</p>` : ''}<small>${esc(statsLine(p.stats))}</small>
      ${own ? `<button class="link sm" data-act="post-edit" data-id="${esc(p.id)}">${icon('edit')} Bearbeiten</button>` : ''}</div>
  </article>`;
}

/** Sheet zum Posten / Bearbeiten */
export function postSheet(w) {
  const existing = postOf(w.id);
  let blob = null, removed = false;
  const st = workoutStats(w);
  const html = `<div class="sh-top"><b>${existing ? 'Beitrag' : 'Foto posten'}</b><button class="icon-btn" data-close>${icon('close')}</button></div>
    <div class="post-pick">
      <div class="ph big" id="pp-prev">${existing?.photo ? `<img data-photo="p:${esc(existing.id)}" alt="">` : `<span>${icon('drop')}<small>Pump-Foto, Spiegel-Selfie, Trainingsplan – zeig, was du geleistet hast.</small></span>`}</div>
      <div class="row2 tight">
        <label class="btn btn-soft">${icon('phone')} Kamera<input type="file" accept="image/*" capture="environment" hidden id="pp-cam"></label>
        <label class="btn btn-soft">${icon('upload')} Galerie<input type="file" accept="image/*" hidden id="pp-file"></label>
      </div>
      ${existing?.photo ? '<button class="link sm" data-act="pp-rm">Foto entfernen</button>' : ''}
    </div>
    <label class="field" style="margin-top:14px"><span>Dein Satz zum Training</span>
      <textarea class="input area" id="pp-text" maxlength="500" placeholder="z. B. Bank endlich über 100. Nächste Woche 105.">${esc(existing?.text || '')}</textarea></label>
    <p class="fine">${isLoggedIn() ? 'Sichtbar für dich und deine Freunde. Offline gepostet? Wird hochgeladen, sobald du online bist.' : 'Landet in deinem Tagebuch im Kalender. Mit Konto sehen es auch deine Freunde.'}</p>
    <button class="btn btn-primary wide lg" data-act="pp-save">${icon('check')} ${existing ? 'Speichern' : 'Posten'}</button>
    ${existing ? '<button class="btn btn-ghost wide danger-txt" data-act="pp-del">Beitrag löschen</button>' : ''}`;
  const s = openSheet(html, {
    onAction: async (a, el, close) => {
      if (a === 'pp-rm') { removed = true; blob = null; s.el.querySelector('#pp-prev').innerHTML = `<span>${icon('drop')}<small>Kein Foto</small></span>`; el.remove(); }
      if (a === 'pp-del' && await confirmDialog('Beitrag löschen?', 'Foto und Text verschwinden auch bei deinen Freunden.', 'Löschen', true)) {
        state.posts = state.posts.filter((p) => p !== existing); delPhoto('p:' + existing.id).catch(() => {}); save(true); close(); refresh();
      }
      if (a === 'pp-save') {
        const text = s.el.querySelector('#pp-text').value.trim();
        if (!blob && !text && !existing?.photo) return toast('Foto oder Text hinzufügen');
        const p = existing || { id: uid(), workoutId: w.id, ts: w.start };
        p.text = text;
        p.stats = { name: w.name, dur: st.duration, vol: Math.round(st.vol), sets: st.sets, prs: w.prs?.length || 0 };
        if (blob) { await putPhoto('p:' + p.id, blob); p.photo = true; p.up = false; p.v = Date.now(); }
        if (removed && !blob) { p.photo = false; p.up = false; delPhoto('p:' + p.id).catch(() => {}); }
        if (!existing) state.posts.push(p);
        save(true); close(); toast(existing ? 'Beitrag gespeichert' : 'Gepostet'); refresh();
      }
    },
  });
  showPhotos(s.el);
  const onFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      blob = await compress(f);
      removed = false;
      const u = URL.createObjectURL(blob);
      s.el.querySelector('#pp-prev').innerHTML = `<img src="${u}" class="ok" alt="">`;
    } catch { toast('Bild konnte nicht gelesen werden'); }
  };
  s.el.querySelector('#pp-cam').addEventListener('change', onFile);
  s.el.querySelector('#pp-file').addEventListener('change', onFile);
}

export function postSection(w) {
  const p = postOf(w.id);
  return p ? `<h2 class="sec">Tagebuch</h2>${postCard(p)}`
    : `<button class="card post-cta" data-act="post-new">${icon('drop')}<div><b>Foto posten</b><small>Mit kurzem Text – fürs Tagebuch${isLoggedIn() ? ' und deine Freunde' : ''}.</small></div>${icon('chev')}</button>`;
}

export { hydratePhotos, photoURL };
