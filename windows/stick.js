// Stick und andere Sicherungsordner im laufenden Betrieb nachführen. Reines Node, ohne Electron, deshalb einzeln testbar.
// Richtung ist immer Datenordner -> Stick. Auf dem Stick wird nie etwas gelöscht.
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const store = require('./store');
const vault = require('./vault');

const there = p => { try { return fs.statSync(p).isDirectory(); } catch (e) { return false; } };
// Welche Sicherungsordner sind gerade erreichbar? (Stick mit wechselndem Buchstaben inbegriffen)
function online(cfg, opt) {
  return store.expandMirrors(cfg.raw || [], cfg.primary, opt).filter(m => there(m) || there(path.dirname(m)));
}
// Zuerst unter Hilfsnamen kopieren, dann umbenennen: ein abgezogener Stick hinterlässt so nie ein halbes Foto
async function safeCopy(src, dst, st) {
  const tmp = dst + '.teil';
  try {
    await fsp.copyFile(src, tmp);
    await fsp.utimes(tmp, st.atime, st.mtime);
    await fsp.rename(tmp, dst);
  } catch (e) { try { await fsp.unlink(tmp); } catch (x) {} throw e; }
}
// Sticks (FAT/exFAT) runden die Uhrzeit auf 2 s, darum die Toleranz
function needsCopy(fam, s, d) {
  if (!d) return true;
  if (fam === 'speicher' || fam === 'tresor') return s.mtimeMs > d.mtimeMs + 2500 || (s.mtimeMs > d.mtimeMs && s.size !== d.size);
  return s.size !== d.size;                                  // Foto unvollständig oder inzwischen verschlüsselt
}
/* ---------- Unverschlüsseltes nachträglich verschlüsseln ----------
   Fotos vom Natel (offen oder mit dem Natel-Schlüssel), Logos, alte Versionen der Zuchtdaten (auch in Unterordnern von «Speicher»)
   und offene Sicherungsdateien neben dem Datenordner. Die laufende zuchtbuch-daten.json fasst nur main.js beim Start an. */
const isImg = b => (b[0] === 0xFF && b[1] === 0xD8) || b.subarray(0, 4).toString('latin1') === 'RIFF' || b.subarray(1, 4).toString('latin1') === 'PNG';
async function head(f) { const h = await fsp.open(f, 'r'); try { const b = Buffer.alloc(16); const r = await h.read(b, 0, 16, 0); return b.subarray(0, r.bytesRead); } finally { await h.close(); } }
const kind = b => b.length < 12 ? 'leer' : b.subarray(0, 6).toString('latin1') === 'ZBENC1' ? 'enc' : b.subarray(0, 6).toString('latin1') === 'ZBPUB1' ? 'pub' : (b.toString('latin1').startsWith('{"zuchtbuch":') || b.subarray(0, 5).toString('latin1') === 'ZBM1:') ? 'enc' : 'offen';
const done = new Map();                                      // schon geprüft: Pfad -> Grösse + Datum
async function sweepFile(p, fam, cfg, res) {
  const tmp = p + '.teil';
  try {
    const st = await fsp.stat(p), id = st.size + '|' + st.mtimeMs;
    if (done.get(p) === id) return;
    const h = await head(p), k = kind(h);
    if (k === 'leer') return;
    if (k === 'enc' || (k === 'offen' && fam === 'bilder' && !isImg(h))) { done.set(p, id); return; }
    const raw = await fsp.readFile(p), plain = k === 'pub' ? vault.decryptPub(cfg.vault.natel, cfg.master, raw) : raw;
    await fsp.writeFile(tmp, vault.encrypt(cfg.master, plain));
    if (!vault.decrypt(cfg.master, await fsp.readFile(tmp)).equals(plain)) throw new Error('Prüfung nach dem Verschlüsseln fehlgeschlagen');
    await fsp.utimes(tmp, st.atime, st.mtime);
    const jetzt = await fsp.stat(p);
    if (jetzt.size + '|' + jetzt.mtimeMs !== id) throw new Error('wurde gerade geändert');
    await fsp.rename(tmp, p);
    res.n++;
  } catch (e) { try { await fsp.unlink(tmp); } catch (x) {} res.fehler++; res.grund = path.basename(p) + ': ' + (e && e.message); }
}
async function sweepDir(dir, fam, cfg, res, tief) {
  for (const f of await fsp.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) { if (fam === 'speicher') await sweepDir(p, fam, cfg, res, true); continue; }
    if (!f.isFile() || /\.teil$/i.test(f.name)) continue;
    if (fam === 'speicher' && (!/\.json$/i.test(f.name) || (!tief && f.name.toLowerCase() === store.JSON_NAME))) continue;
    await sweepFile(p, fam, cfg, res);
  }
}
const SICH_RE = /^(zuchtbuch-(sicherung|stand|daten)|duengerpl).*\.json$/i;
async function sweep(root, cfg) {
  const res = { n: 0, fehler: 0, grund: '' };
  if (!cfg.master || !cfg.vaultExists) return res;
  let dirs; try { dirs = await fsp.readdir(root, { withFileTypes: true }); } catch (e) { return res; }
  for (const d of dirs) {
    const fam = d.isDirectory() && store.famOf(d.name);
    try {
      if (fam === 'bilder' || fam === 'logo' || fam === 'speicher') await sweepDir(path.join(root, d.name), fam, cfg, res, false);
      /* Offene 32-Pixel-Vorschauen älterer Versionen: werden nicht mehr gebraucht */
      if (fam === 'tresor') await fsp.rm(path.join(root, d.name, 'Vorschau'), { recursive: true, force: true });
    } catch (e) { res.fehler++; res.grund = d.name + ': ' + (e && e.message); }
  }
  return res;
}
/* Offene Sicherungen, die direkt in einem Ordner liegen (z. B. neben dem Datenordner in OneDrive) */
async function sweepSicherungen(dir, cfg) {
  const res = { n: 0, fehler: 0, grund: '' };
  if (!cfg.master) return res;
  try { for (const f of await fsp.readdir(dir, { withFileTypes: true })) if (f.isFile() && SICH_RE.test(f.name)) await sweepFile(path.join(dir, f.name), 'sicherung', cfg, res); } catch (e) {}
  return res;
}
async function walk(sdir, ddir, fam, res, root, cfg) {
  await fsp.mkdir(ddir, { recursive: true });
  for (const f of await fsp.readdir(sdir, { withFileTypes: true })) {
    const sf = path.join(sdir, f.name), df = path.join(ddir, f.name);
    if (f.isDirectory()) { if (fam === 'tresor') await walk(sf, df, fam, res, root, cfg); continue; }
    if (!f.isFile() || /\.teil$/i.test(f.name)) continue;
    try {
      const s = await fsp.stat(sf);
      let d = null; try { d = await fsp.stat(df); } catch (e) {}
      if (!needsCopy(fam, s, d)) continue;
      /* Es kommt nie etwas Offenes auf den Stick. Es wartet, bis entsperrt ist. */
      if (cfg && (fam === 'bilder' || fam === 'logo' || (fam === 'speicher' && /\.json$/i.test(f.name))) && kind(await head(sf)) === 'offen') { res.wartet++; continue; }
      await safeCopy(sf, df, s);
      if (fam === 'bilder') res.fotos++; else res.andere++;
    } catch (e) {
      if (!there(root)) throw new Error('Stick wurde abgezogen');
      res.fehler++; res.grund = String(e && e.message || e);
    }
  }
}
async function push(primary, root, cfg) {
  const res = { fotos: 0, andere: 0, fehler: 0, wartet: 0, grund: '' };
  store.ensureRoot(root);
  const have = await fsp.readdir(root, { withFileTypes: true });
  for (const d of await fsp.readdir(primary, { withFileTypes: true })) {
    const fam = d.isDirectory() && store.famOf(d.name);
    if (!fam) continue;
    const x = have.find(h => h.isDirectory() && store.famOf(h.name) === fam);
    await walk(path.join(primary, d.name), path.join(root, x ? x.name : d.name), fam, res, root, cfg);
  }
  return res;
}
// Liegt schon eine Zuchtbuch.exe auf dem Stick und ist sie älter als die laufende, wird sie ersetzt
async function pushExe(exe, root) {
  if (!exe) return false;
  const dst = path.join(path.dirname(root), 'Zuchtbuch.exe');
  if (path.resolve(dst).toLowerCase() === path.resolve(exe).toLowerCase()) return false;
  let s, d; try { s = await fsp.stat(exe); d = await fsp.stat(dst); } catch (e) { return false; }
  if (s.mtimeMs <= d.mtimeMs + 2500) return false;
  await safeCopy(exe, dst, s);
  return true;
}
module.exports = { online, sweep, sweepSicherungen, push, pushExe };
