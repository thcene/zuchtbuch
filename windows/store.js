// Speicherlogik: ein Datenordner (Hauptordner) plus beliebig viele Sicherungsordner (Spiegel).
// Reines Node, ohne Electron, deshalb einzeln testbar.
const fs = require('fs');
const path = require('path');

const FAM = {
  speicher: /^(speicher|speichern|save)$/i,
  bilder: /^bilder?$/i,
  logo: /^logos?$/i,
  tresor: /^tresor$/i
};
const JSON_NAME = 'zuchtbuch-daten.json';
const SNAP_RE = /^zuchtbuch-daten_\d{4}-\d\d-\d\d_\d\d-\d\d\.json$/;

/* ---------- Einstellungen ---------- */
function loadSettings(baseDir) {
  const f = path.join(baseDir, 'Zuchtbuch-Einstellungen.json');
  let s = {};
  try { s = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) {}
  if (!s || typeof s !== 'object') s = {};
  if (!s.datenordner) s.datenordner = 'Zuchtbuch-Daten';
  if (!Array.isArray(s.sicherungsordner)) s.sicherungsordner = [];
  try { fs.writeFileSync(f, JSON.stringify(s, null, 2)); } catch (e) {}
  return s;
}
function saveSettings(baseDir, s) {
  fs.writeFileSync(path.join(baseDir, 'Zuchtbuch-Einstellungen.json'), JSON.stringify(s, null, 2));
}
const same = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
// Sicherungsordner darf nicht im Datenordner liegen (und umgekehrt), sonst kopiert sich der Ordner in sich selbst
const nested = (a, b) => { const x = path.resolve(a).toLowerCase() + path.sep, y = path.resolve(b).toLowerCase() + path.sep; return x.startsWith(y) || y.startsWith(x); };

// "*:\Zuchtbuch-Daten" = auf jedem Laufwerk suchen, auf dem es den Ordner gibt (Stick mit wechselndem Buchstaben)
function expandMirrors(list, primary, opt) {
  opt = opt || {};
  const roots = opt.driveRoot || (l => l + ':\\');
  const out = [];
  for (const e of list) {
    if (typeof e !== 'string' || !e.trim()) continue;
    if (/^\*:[\\/]/.test(e)) {
      const rest = e.slice(3);
      for (const L of 'DEFGHIJKLMNOPQRSTUVWXYZ') {
        const p = path.join(roots(L), rest);
        let ok = false;
        try { ok = fs.statSync(p).isDirectory(); } catch (x) {}
        if (ok && !nested(p, primary) && !out.some(o => same(o, p))) out.push(p);
      }
    } else if (!nested(e, primary) && !out.some(o => same(o, e))) out.push(e);
  }
  return out;
}
function resolve(baseDir, settings, opt) {
  const primary = path.isAbsolute(settings.datenordner) ? settings.datenordner : path.join(baseDir, settings.datenordner);
  return { primary, mirrors: expandMirrors(settings.sicherungsordner, primary, opt), raw: settings.sicherungsordner };
}

/* ---------- Dateizugriff im Hauptordner (rel = Pfad mit /) ---------- */
const abs = (root, rel) => {
  const p = path.join(root, ...String(rel || '').split('/').filter(Boolean));
  const r = path.resolve(root);
  if (!(p === r || p.startsWith(r + path.sep))) throw new Error('Pfad ausserhalb');
  return p;
};
function list(root, rel) {
  try {
    return fs.readdirSync(abs(root, rel), { withFileTypes: true })
      .filter(d => d.isFile() || d.isDirectory())
      .map(d => ({ name: d.name, kind: d.isDirectory() ? 'directory' : 'file' }));
  } catch (e) { return []; }
}
function stat(root, rel) {
  try { const s = fs.statSync(abs(root, rel)); return { kind: s.isDirectory() ? 'directory' : 'file', mtime: s.mtimeMs }; }
  catch (e) { return null; }
}
function read(root, rel) { try { return fs.readFileSync(abs(root, rel)); } catch (e) { return null; } }
function mkdir(root, rel) { fs.mkdirSync(abs(root, rel), { recursive: true }); }
function remove(root, rel) { try { fs.unlinkSync(abs(root, rel)); } catch (e) { try { fs.rmdirSync(abs(root, rel)); } catch (x) {} } }

// Schreibt in den Hauptordner UND in alle Sicherungsordner. Gibt je Sicherungsordner ok/nicht ok zurück.
function writeAll(cfg, rel, buf) {
  const t = new Date();
  const main = abs(cfg.primary, rel);
  fs.mkdirSync(path.dirname(main), { recursive: true });
  fs.writeFileSync(main, buf);
  try { fs.utimesSync(main, t, t); } catch (e) {}
  const res = [];
  for (const m of cfg.mirrors) {
    try {
      ensureRoot(m);
      const dst = abs(m, rel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.writeFileSync(dst, buf);
      try { fs.utimesSync(dst, t, t); } catch (e) {}
      res.push({ path: m, ok: true });
    } catch (e) { res.push({ path: m, ok: false }); }
  }
  return res;
}
// Sicherungsordner anlegen, aber nur wenn das übergeordnete Verzeichnis existiert (Stick draussen = überspringen)
function ensureRoot(m) {
  try { if (fs.statSync(m).isDirectory()) return; } catch (e) {}
  const parent = path.dirname(m);
  if (!fs.existsSync(parent)) throw new Error('nicht erreichbar');
  fs.mkdirSync(m);
}
function mirrorText(cfg, res) {
  if (!cfg.raw || !cfg.raw.length) return 'Noch kein Sicherungsordner eingestellt (Menü «Datei»).';
  const ok = (res || []).filter(r => r.ok).map(r => '«' + r.path + '»');
  const bad = (res || []).filter(r => !r.ok).map(r => '«' + r.path + '»');
  const missing = cfg.raw.length > cfg.mirrors.length && !bad.length && !ok.length ? ' Stick nicht gefunden.' : '';
  return (ok.length ? 'Zusätzlich gesichert auf: ' + ok.join(', ') + '.' : 'Keine Sicherung erreichbar!') +
    (bad.length ? ' Nicht erreichbar: ' + bad.join(', ') + '.' : '') + missing;
}

/* ---------- Abgleich beim Start ---------- */
function famOf(name) { for (const k in FAM) if (FAM[k].test(name)) return k; return null; }
function findJson(root) {
  try {
    for (const d of fs.readdirSync(root, { withFileTypes: true })) {
      if (d.isDirectory() && FAM.speicher.test(d.name)) {
        const f = path.join(root, d.name, JSON_NAME);
        if (fs.existsSync(f)) return { file: f, mtime: fs.statSync(f).mtimeMs, dir: path.join(root, d.name) };
      }
    }
    const f = path.join(root, JSON_NAME);
    if (fs.existsSync(f)) return { file: f, mtime: fs.statSync(f).mtimeMs, dir: root };
  } catch (e) {}
  return null;
}
// kopiert fehlende (Bilder, Logo) bzw. fehlende/neuere (Speicher) Dateien; behält das Änderungsdatum
function copyTree(src, dst) {
  let n = 0;
  let ents = [];
  try { ents = fs.readdirSync(src, { withFileTypes: true }); } catch (e) { return 0; }
  fs.mkdirSync(dst, { recursive: true });
  for (const d of ents) {
    if (!d.isDirectory()) continue;
    const fam = famOf(d.name);
    if (!fam) continue;
    let dname = d.name;
    for (const x of fs.readdirSync(dst, { withFileTypes: true })) if (x.isDirectory() && FAM[fam].test(x.name)) { dname = x.name; break; }
    const sdir = path.join(src, d.name), ddir = path.join(dst, dname);
    fs.mkdirSync(ddir, { recursive: true });
    for (const f of fs.readdirSync(sdir, { withFileTypes: true })) {
      if (!f.isFile()) continue;
      const sf = path.join(sdir, f.name), df = path.join(ddir, f.name);
      const ss = fs.statSync(sf);
      let doit = false;
      try { const ds = fs.statSync(df); doit = (fam === 'speicher' || fam === 'tresor') && ss.mtimeMs > ds.mtimeMs + 1000; } catch (e) { doit = true; }
      if (doit) { fs.copyFileSync(sf, df); try { fs.utimesSync(df, ss.atime, ss.mtime); } catch (e) {} n++; }
    }
  }
  return n;
}
const stampOf = ms => { const d = new Date(ms), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + '-' + p(d.getMinutes()); };
const dateText = ms => new Date(ms).toLocaleString('de-CH');

// Neuerer Stand auf dem Stick? Gleicher Inhalt zählt nicht (Sticks verschieben die Uhrzeit gern um eine Stunde)
function isNewer(j, pj) {
  if (!j || !pj || j.mtime <= pj.mtime + 2500) return false;
  try { return !fs.readFileSync(j.file).equals(fs.readFileSync(pj.file)); } catch (e) { return false; }
}
function keepVersion(j, dir) {
  const snap = path.join(dir, 'zuchtbuch-daten_' + stampOf(j.mtime) + '.json');
  if (!fs.existsSync(snap)) fs.copyFileSync(j.file, snap);
}
// Fragt nach und übernimmt den neueren Stand. Der andere bleibt immer als Version im Ordner «Speicher».
function resolveNewer(cfg, best, pj, ask) {
  const yes = ask ? ask('Im Sicherungsordner «' + best.root + '» liegt ein neuerer Stand (' + dateText(best.mtime) + ') als im Datenordner (' + dateText(pj.mtime) + ').') : false;
  if (yes) { keepVersion(pj, pj.dir); copyTree(best.root, cfg.primary); return true; }
  keepVersion(best, pj.dir);
  const t = new Date(Math.max(Date.now(), best.mtime + 5000));
  fs.utimesSync(pj.file, t, t);                             // jetziger Stand gilt, der Stick zieht nach
  return false;
}

// ask(text) -> true = neueren Stand übernehmen
function startup(cfg, ask, seedDir) {
  fs.mkdirSync(cfg.primary, { recursive: true });
  const pj = findJson(cfg.primary);
  let best = null;
  for (const m of cfg.mirrors) {
    const j = findJson(m);
    if (j && (!best || j.mtime > best.mtime)) best = { root: m, ...j };
  }
  let info = '';
  if (!best && !pj && seedDir && fs.existsSync(seedDir)) {
    copyTree(seedDir, cfg.primary);
    const nj = findJson(cfg.primary);
    if (nj) { try { const t = new Date(); fs.utimesSync(nj.file, t, t); } catch (e) {} }
    info = 'Erststart: mitgelieferte Daten und Fotos eingerichtet.';
  } else if (best && !pj) {
    copyTree(best.root, cfg.primary);
    info = 'Datenordner war leer, Stand aus «' + best.root + '» geholt.';
  } else if (best && pj && isNewer(best, pj)) {
    info = resolveNewer(cfg, best, pj, ask) ? 'Neueren Stand aus «' + best.root + '» übernommen.' : 'Neueren Stand aus «' + best.root + '» als Version abgelegt.';
  }
  return info;                                              // auf den Stick kopiert danach stick.js im Hintergrund
}

module.exports = { loadSettings, saveSettings, expandMirrors, resolve, list, stat, read, mkdir, remove, writeAll, mirrorText, startup, copyTree, findJson, famOf, ensureRoot, isNewer, resolveNewer, JSON_NAME, SNAP_RE };
