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
   Fotos vom Natel (offen oder mit dem Natel-Schlüssel) und alte offene Versionen der Zuchtdaten. */
const isImg = b => (b[0] === 0xFF && b[1] === 0xD8) || b.subarray(0, 4).toString('latin1') === 'RIFF' || b.subarray(1, 4).toString('latin1') === 'PNG';
async function head(f) { const h = await fsp.open(f, 'r'); try { const b = Buffer.alloc(16); const r = await h.read(b, 0, 16, 0); return b.subarray(0, r.bytesRead); } finally { await h.close(); } }
const kind = b => b.length < 12 ? 'leer' : b.subarray(0, 6).toString('latin1') === 'ZBENC1' ? 'enc' : b.subarray(0, 6).toString('latin1') === 'ZBPUB1' ? 'pub' : 'offen';
const done = new Map();                                      // schon geprüft: Pfad -> Grösse + Datum
async function sweep(root, cfg) {
  const res = { n: 0, fehler: 0, grund: '' };
  if (!cfg.master || !cfg.vaultExists) return res;
  let dirs; try { dirs = await fsp.readdir(root, { withFileTypes: true }); } catch (e) { return res; }
  for (const d of dirs) {
    const fam = d.isDirectory() && store.famOf(d.name);
    if (fam !== 'bilder' && !(fam === 'speicher' && cfg.dataEnc)) continue;
    for (const f of await fsp.readdir(path.join(root, d.name), { withFileTypes: true })) {
      if (!f.isFile() || /\.teil$/i.test(f.name) || (fam === 'speicher' && !store.SNAP_RE.test(f.name))) continue;
      const p = path.join(root, d.name, f.name), tmp = p + '.teil';
      try {
        const st = await fsp.stat(p), id = st.size + '|' + st.mtimeMs;
        if (done.get(p) === id) continue;
        const h = await head(p), k = kind(h);
        if (k === 'leer') continue;
        if (k === 'enc' || (k === 'offen' && fam === 'bilder' && !isImg(h))) { done.set(p, id); continue; }
        const raw = await fsp.readFile(p), plain = k === 'pub' ? vault.decryptPub(cfg.vault.natel, cfg.master, raw) : raw;
        const enc = vault.encrypt(cfg.master, plain);
        await fsp.writeFile(tmp, enc);
        if (!vault.decrypt(cfg.master, await fsp.readFile(tmp)).equals(plain)) throw new Error('Prüfung nach dem Verschlüsseln fehlgeschlagen');
        await fsp.utimes(tmp, st.atime, st.mtime);
        await fsp.rename(tmp, p);
        res.n++;
      } catch (e) { try { await fsp.unlink(tmp); } catch (x) {} res.fehler++; res.grund = f.name + ': ' + (e && e.message); }
    }
  }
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
      /* Mit Foto-Schutz kommt nie etwas Offenes auf den Stick. Es wartet, bis entsperrt ist. */
      if (cfg && cfg.vaultExists && (fam === 'bilder' || (fam === 'speicher' && cfg.dataEnc && /\.json$/i.test(f.name))) && kind(await head(sf)) === 'offen') { res.wartet++; continue; }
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
module.exports = { online, sweep, push, pushExe };
