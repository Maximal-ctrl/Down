// Server für Konten & Sync (Supabase). Beide Werte findest du im Supabase-Dashboard unter
// Project Settings → API. Der „anon“-Schlüssel ist öffentlich gedacht – die Daten schützt die
// Zeilen-Sicherheit aus supabase/schema.sql. Leer lassen = Down läuft rein lokal ohne Konten.
export const CLOUD = {
  url: '',      // z. B. 'https://abcdefgh.supabase.co'
  anonKey: '',  // z. B. 'eyJhbGciOi…'
};
