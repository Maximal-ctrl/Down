// Fotos liegen in IndexedDB (localStorage wäre zu klein) – offline verfügbar, später hochgeladen.
const DB = 'down-photos', STORE = 'p';
let dbp = null;
function db() {
  if (!dbp) {
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  return dbp;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => res(out?.result);
    t.onerror = () => rej(t.error);
  });
}
export const putPhoto = (key, blob) => tx('readwrite', (s) => s.put(blob, key));
export const getPhoto = (key) => tx('readonly', (s) => s.get(key));
export const delPhoto = (key) => tx('readwrite', (s) => s.delete(key));

const urls = new Map();
/** Objekt-URL für ein gespeichertes Foto (zwischengespeichert) */
export async function photoURL(key) {
  if (urls.has(key)) return urls.get(key);
  const b = await getPhoto(key).catch(() => null);
  if (!b) return null;
  const u = URL.createObjectURL(b);
  urls.set(key, u);
  return u;
}

/** Bild verkleinern & als JPEG komprimieren (max. 1280 px, ~150–250 KB) */
export async function compress(file, max = 1280, q = 0.82) {
  const bmp = await (window.createImageBitmap ? createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null) : null);
  let img = bmp;
  if (!img) {
    img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  }
  const w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob(res, 'image/jpeg', q));
}

/** Quadratisches Profilbild (Mitte zugeschnitten) als kleine Data-URL */
export async function avatarFrom(file, size = 192, q = 0.8) {
  const bmp = await (window.createImageBitmap ? createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null) : null);
  let img = bmp;
  if (!img) img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const side = Math.min(img.width, img.height);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
  let out = c.toDataURL('image/jpeg', q);
  if (out.length > 55000) out = c.toDataURL('image/jpeg', 0.6);
  return out;
}

/** Fotos in einem Container nachladen: <img data-photo="key"> – erst kurz bevor sie ins Bild scrollen */
let io = null;
const fallbacks = new WeakMap();
async function loadOne(img) {
  const key = img.dataset.photo;
  const fb = fallbacks.get(img);
  let u = await photoURL(key);
  if (!u && fb) u = await fb(key).catch(() => null);
  if (u) { img.src = u; img.classList.add('ok'); } else img.closest('.ph')?.classList.add('missing');
}
export function hydratePhotos(root, fallback = null) {
  const imgs = root.querySelectorAll('img[data-photo]:not([data-ph-q])');
  if (!('IntersectionObserver' in window)) { imgs.forEach((img) => { if (fallback) fallbacks.set(img, fallback); loadOne(img); }); return; }
  io ||= new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); loadOne(e.target); } }), { rootMargin: '800px 200px' });
  imgs.forEach((img) => { img.dataset.phQ = '1'; if (fallback) fallbacks.set(img, fallback); io.observe(img); });
}
