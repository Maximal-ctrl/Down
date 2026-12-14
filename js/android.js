// Android-App (WebView-Hülle): fehlende Browser-Funktionen über die native Brücke nachrüsten.
// Im normalen Browser passiert hier nichts.
const A = window.DownAndroid;
export const inAndroidApp = !!A;

if (A) {
  document.documentElement.classList.add('android-app');

  const toB64 = (blob) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });

  // Teilen: Text/Link oder Datei (Trainingsbild, Sicherung)
  navigator.share = async ({ title = '', text = '', url = '', files } = {}) => {
    const f = files && files[0];
    if (f) {
      if (!A.shareFile(await toB64(f), f.type || '', f.name || 'down', title)) throw new Error('Teilen fehlgeschlagen');
      return;
    }
    A.shareText(title, [text, url].filter(Boolean).join(' '));
  };
  navigator.canShare = () => true;

  // Bildschirm während des Trainings anlassen
  try {
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        async request() {
          A.keepAwake(true);
          return { released: false, async release() { this.released = true; A.keepAwake(false); }, addEventListener() {} };
        },
      },
    });
  } catch { /* egal */ }

  // Zwischenablage zuverlässig über Android
  try {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { async writeText(t) { A.copy(String(t)); }, async readText() { return A.paste(); } },
    });
  } catch { /* egal */ }
}
