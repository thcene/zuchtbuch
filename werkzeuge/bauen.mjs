// Setzt Canna-bank_Zuchtbuch.html aus den Teilen in src/ zusammen.
//   node werkzeuge/bauen.mjs            baut
//   node werkzeuge/bauen.mjs --pruefen  meldet einen Fehler, wenn die HTML nicht zu src/ passt
// In src/vorlage.html steht pro Teil eine Zeile «@@Dateiname».
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), src = new URL('src/', root), ziel = new URL('Canna-bank_Zuchtbuch.html', root);
const lies = u => readFileSync(u, 'utf8').replace(/\r\n/g, '\n');
const benutzt = new Set();
const html = lies(new URL('vorlage.html', src)).replace(/^@@(\S+)\n/gm, (_, n) => {
  if (benutzt.has(n)) throw new Error(n + ' steht doppelt in vorlage.html');
  benutzt.add(n);
  const t = lies(new URL(n, src));
  return t.endsWith('\n') ? t : t + '\n';
});
const vergessen = readdirSync(src).filter(n => n !== 'vorlage.html' && !benutzt.has(n));
if (vergessen.length) throw new Error('Nicht in vorlage.html: ' + vergessen.join(', '));
if (process.argv.includes('--pruefen')) {
  if (lies(ziel) !== html) { console.error('Die HTML passt nicht zu src/. Bitte «node werkzeuge/bauen.mjs» laufen lassen.'); process.exit(1); }
  console.log('HTML passt zu src/.');
} else { writeFileSync(ziel, html); console.log('Gebaut: ' + Math.round(html.length / 1024) + ' KB aus ' + benutzt.size + ' Teilen.'); }
