const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const store = require('./store');
const stick = require('./stick');
const vault = require('./vault');
const update = require('./update');

let win = null, cfg = null, base = null, how = '';

/* ---------- Protokoll: bei Problemen steht hier, was passiert ist ---------- */
function logFile() { return path.join(base || app.getPath('userData'), 'Zuchtbuch-Log.txt'); }
function log(t) { try { fs.appendFileSync(logFile(), new Date().toISOString() + '  ' + t + '\n'); } catch (e) {} }
function fail(where, err) {
  const msg = (err && err.stack) ? err.stack : String(err);
  log('FEHLER bei ' + where + ': ' + msg);
  try { dialog.showErrorBox('Zuchtbuch: Fehler bei «' + where + '»', msg + '\n\nDiese Meldung steht auch in: ' + logFile()); } catch (e) {}
}
process.on('uncaughtException', e => fail('Programm', e));
process.on('unhandledRejection', e => fail('Start', e));

/* ---------- Einstellungen laden ---------- */
function pickBase() {
  let b;
  if (process.env.PORTABLE_EXECUTABLE_DIR) b = process.env.PORTABLE_EXECUTABLE_DIR;      // portabel: neben der .exe
  else if (app.isPackaged) b = path.join(app.getPath('documents'), 'Zuchtbuch');        // installiert: Dokumente, bleibt beim Deinstallieren erhalten
  else b = __dirname;                                                                  // Test aus dem Projektordner
  try { fs.mkdirSync(b, { recursive: true }); fs.accessSync(b, fs.constants.W_OK); } catch (e) { b = path.join(app.getPath('documents'), 'Zuchtbuch'); }
  fs.mkdirSync(b, { recursive: true });
  return b;
}
function loadCfg() {
  base = base || pickBase();
  const s = store.loadSettings(base);
  cfg = store.resolve(base, s);
  cfg.base = base;
  cfg.settings = s;
  cfg.master = null;
  cfg.vault = null;
  cfg.vaultExists = false;
  how = '';
  return cfg;
}
function askNewer(text) {
  return dialog.showMessageBoxSync({
      type: 'question', title: 'Neuerer Stand gefunden', message: text,
      detail: 'Nein heisst: Dein jetziger Stand bleibt. Der neuere wird als Version im Ordner «Speicher» abgelegt, damit nichts verloren geht.',
      buttons: ['Neueren Stand übernehmen', 'Nein, meinen jetzigen behalten'], defaultId: 0, cancelId: 1
    }) === 0;
}
function startupSync() {
  try { return store.startup(cfg, askNewer, path.join(__dirname, 'seed-daten')); }
  catch (e) { log('Abgleich beim Start: ' + (e && e.message)); return ''; }
}
function saveSettings() { store.saveSettings(base, cfg.settings); }

/* ---------- Passwortfenster ---------- */
let pwResolve = null, pwWin = null;
ipcMain.on('zb:pw:submit', (e, pw) => { if (pwResolve) { const r = pwResolve; pwResolve = null; r(String(pw)); } if (pwWin) pwWin.close(); });
ipcMain.handle('zb:saveBackup', async (e, name, text) => {
  try {
    const base = (cfg && cfg.primary) ? path.dirname(cfg.primary) : app.getPath('documents');
    const r = await dialog.showSaveDialog(win, { title: 'Sicherung speichern', defaultPath: path.join(base, String(name)), filters: [{ name: 'Zuchtbuch-Sicherung', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return { ok: false, canceled: true };
    require('fs').writeFileSync(r.filePath, String(text), 'utf8');
    log('Sicherung gespeichert: ' + r.filePath);
    return { ok: true, path: r.filePath };
  } catch (err) { log('Sicherung fehlgeschlagen: ' + (err && err.message || err)); return { ok: false, error: String(err && err.message || err) }; }
});
ipcMain.on('zb:unlockPhotos', () => { unlockWithPassword().catch(e => fail('Fotos entsperren', e)); });
ipcMain.on('zb:refocus', () => { if (win && !win.isDestroyed()) { win.blur(); win.focus(); win.webContents.focus(); } });
ipcMain.on('zb:pw:cancel', () => { if (pwResolve) { const r = pwResolve; pwResolve = null; r(null); } if (pwWin) pwWin.close(); });
function askPassword(o) {
  return new Promise(resolve => {
    pwResolve = resolve;
    pwWin = new BrowserWindow({
      parent: win || undefined, modal: !!win, width: 440, height: o.confirm ? 330 : 270, resizable: false, minimizable: false, maximizable: false,
      autoHideMenuBar: true, title: o.title || 'Passwort', icon: path.join(__dirname, 'icon.png'),
      webPreferences: { preload: path.join(__dirname, 'pw-preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
    });
    pwWin.setMenu(null);
    pwWin.on('closed', () => { pwWin = null; if (pwResolve) { const r = pwResolve; pwResolve = null; r(null); } });
    pwWin.loadFile(path.join(__dirname, 'pw.html'), { query: { title: o.title || '', text: o.text || '', confirm: o.confirm ? '1' : '0', cancel: o.cancel || 'Abbrechen' } });
  });
}

/* ---------- Foto-Schutz ---------- */
function drives() {
  const r = [base];
  for (const L of 'CDEFGHIJKLMNOPQRSTUVWXYZ') r.push(L + ':\\');
  return r;
}
function readVault() {
  const buf = store.read(cfg.primary, 'Tresor/vault.json');
  try { cfg.vault = buf ? JSON.parse(buf.toString('utf8')) : null; } catch (e) { cfg.vault = null; }
  cfg.vaultExists = !!cfg.vault;
  cfg.dataEnc = !!(cfg.vault && cfg.vault.data);
}
/* Schlüssel fürs Natel: einmal anlegen, sobald entsperrt ist */
function ensurePhoneKey() {
  if (!cfg.master || !cfg.vault || cfg.vault.natel) return;
  vault.addPhoneKey(cfg.vault, cfg.master); writeVault(); log('Natel-Schlüssel angelegt');
  if (win) win.webContents.send('zb:natel', cfg.vault.natel);
}
async function tryUnlock() {
  readVault();
  if (!cfg.vault) return;
  for (const kf of vault.findKeyFiles(drives())) {
    const m = vault.unlockKey(cfg.vault, kf.data);
    if (m) { cfg.master = m; how = 'Stick'; return; }
  }
  for (let i = 0; i < 3; i++) {
    const pw = await askPassword({
      title: 'Fotos entsperren',
      text: i ? 'Das war nicht richtig. Nochmal versuchen.' : 'Kein Stick mit Schlüssel gefunden. Passwort eingeben oder abbrechen, dann bleiben die Fotos gesperrt.',
      cancel: 'Gesperrt lassen'
    });
    if (pw == null) return;
    const m = vault.unlockPassword(cfg.vault, pw);
    if (m) { cfg.master = m; how = 'Passwort'; return; }
  }
}
function writeVault() {
  store.writeAll(cfg, 'Tresor/vault.json', Buffer.from(JSON.stringify(cfg.vault, null, 1)));
  cfg.vaultExists = true;
  cfg.dataEnc = !!(cfg.vault && cfg.vault.data);
}
function insideData(p) {
  const r = path.resolve(p).toLowerCase();
  return [cfg.primary].concat(cfg.mirrors).some(d => { const x = path.resolve(d).toLowerCase(); return r === x || r.startsWith(x + path.sep); });
}
async function chooseKeyFolder(text) {
  const r = await dialog.showOpenDialog(win, { title: text, properties: ['openDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  if (insideData(r.filePaths[0])) {
    dialog.showMessageBox(win, { type: 'warning', message: 'Dieser Ordner gehört zu den Zuchtbuch-Daten.', detail: 'Die Schlüsseldatei muss auf den Stick selbst (z. B. ganz oben auf E:\\), nicht in den Datenordner. Sonst läge der Schlüssel neben den Fotos.' });
    return null;
  }
  return r.filePaths[0];
}
function encryptExisting() {
  let n = 0;
  for (const d of store.list(cfg.primary, '')) {
    if (d.kind !== 'directory' || !/^bilder?$/i.test(d.name)) continue;
    for (const f of store.list(cfg.primary, d.name)) {
      if (f.kind !== 'file') continue;
      const rel = d.name + '/' + f.name, b = store.read(cfg.primary, rel);
      if (b && !vault.isEnc(b)) { store.writeAll(cfg, rel, vault.encrypt(cfg.master, b)); n++; }
    }
  }
  return n;
}
function dataFiles() {
  const out = [];
  for (const d of store.list(cfg.primary, '')) {
    if (d.kind !== 'directory' || !/^speicher$/i.test(d.name)) continue;
    for (const f of store.list(cfg.primary, d.name)) if (f.kind === 'file' && /\.json$/i.test(f.name)) out.push(d.name + '/' + f.name);
  }
  return out;
}
async function toggleDataEnc() {
  if (!cfg.vaultExists) { dialog.showMessageBox(win, { message: 'Zuerst den Foto-Schutz einrichten (Menü «Fotos»).' }); return; }
  if (!cfg.master) { dialog.showMessageBox(win, { message: 'Dafür muss entsperrt sein (Stick einstecken oder Passwort).' }); return; }
  const on = !cfg.dataEnc;
  const r = dialog.showMessageBoxSync(win, { type: 'question', buttons: [on ? 'Zuchtdaten verschlüsseln' : 'Verschlüsselung der Zuchtdaten aufheben', 'Abbrechen'], cancelId: 1, defaultId: 1,
    message: on ? 'Zuchtdaten auch verschlüsseln?' : 'Verschlüsselung der Zuchtdaten aufheben?',
    detail: on ? 'Die Zuchtdaten (Zahlen und Notizen) liegen dann nur noch verschlüsselt im Ordner und auf dem Stick. Das Zuchtbuch öffnet sich nur mit Stick oder Passwort. Wer das Passwort verliert und keinen Stick mehr hat, kommt nicht mehr an die Daten. Sicherungen über «Sichern (Datei)» bleiben unverschlüsselt und sind deine Rettung.' : 'Die Zuchtdaten werden wieder im Klartext gespeichert.' });
  if (r !== 0) return;
  let n = 0;
  for (const rel of dataFiles()) {
    const b = store.read(cfg.primary, rel); if (!b) continue;
    let nb = b;
    if (on && !vault.isEnc(b)) nb = vault.encrypt(cfg.master, b);
    else if (!on && vault.isEnc(b)) { try { nb = vault.decrypt(cfg.master, b); } catch (e) { continue; } }
    if (nb !== b) { store.writeAll(cfg, rel, nb); n++; }
  }
  cfg.vault.data = on; writeVault(); updateTitle();
  win.reload();
  dialog.showMessageBox(win, { message: on ? 'Zuchtdaten sind jetzt verschlüsselt.' : 'Zuchtdaten sind wieder unverschlüsselt.', detail: n + ' Datei' + (n === 1 ? '' : 'en') + ' umgestellt.' });
}
async function setupVault() {
  if (cfg.vaultExists) { dialog.showMessageBox(win, { message: 'Der Foto-Schutz ist schon eingerichtet.' }); return; }
  const pw = await askPassword({ title: 'Foto-Schutz einrichten', text: 'Mit diesem Passwort kannst du die Fotos auch ohne Stick öffnen. Bitte gut aufschreiben und getrennt vom Stick aufbewahren. Ohne Stick UND ohne Passwort sind die Fotos für immer weg.', confirm: true });
  if (!pw) return;
  const dirp = await chooseKeyFolder('Stick wählen, der als Schlüssel dienen soll (z. B. E:\\)');
  if (!dirp) return;
  const { master, vault: v } = vault.createVault(pw);
  const kf = vault.newKeyFile();
  vault.addKey(v, master, kf);
  fs.writeFileSync(path.join(dirp, vault.KEYFILE), JSON.stringify(kf));
  cfg.vault = v; cfg.master = master; how = 'Stick';
  writeVault();
  const n = encryptExisting();
  win.reload();
  dialog.showMessageBox(win, { message: 'Foto-Schutz ist an.', detail: n + ' vorhandene Foto' + (n === 1 ? '' : 's') + ' verschlüsselt. Neue Fotos werden automatisch verschlüsselt. Mit dem Stick (Datei «' + vault.KEYFILE + '») geht das Zuchtbuch von selbst auf, sonst mit dem Passwort.' });
}
async function unlockWithPassword() {
  readVault();
  if (!cfg.vault) { dialog.showMessageBox(win, { message: 'Der Foto-Schutz ist noch nicht eingerichtet.' }); return; }
  if (cfg.master) { dialog.showMessageBox(win, { message: 'Die Fotos sind schon entsperrt.' }); return; }
  const pw = await askPassword({ title: 'Fotos entsperren', text: 'Passwort eingeben.' });
  if (pw == null) return;
  const m = vault.unlockPassword(cfg.vault, pw);
  if (!m) { dialog.showMessageBox(win, { type: 'warning', message: 'Das Passwort stimmt nicht.' }); return; }
  cfg.master = m; how = 'Passwort';
  win.reload();
}
async function addKeyStick() {
  if (!cfg.master) { dialog.showMessageBox(win, { message: 'Dafür müssen die Fotos entsperrt sein.' }); return; }
  const dirp = await chooseKeyFolder('Weiteren Stick wählen, der als Schlüssel dienen soll');
  if (!dirp) return;
  const kf = vault.newKeyFile();
  vault.addKey(cfg.vault, cfg.master, kf);
  fs.writeFileSync(path.join(dirp, vault.KEYFILE), JSON.stringify(kf));
  writeVault();
  dialog.showMessageBox(win, { message: 'Weiterer Schlüssel-Stick angelegt.', detail: 'Tipp: So hast du einen Ersatzstick, falls der erste kaputtgeht.' });
}
async function changePw() {
  if (!cfg.master) { dialog.showMessageBox(win, { message: 'Dafür müssen die Fotos entsperrt sein.' }); return; }
  const pw = await askPassword({ title: 'Neues Passwort', text: 'Neues Passwort festlegen. Die Fotos müssen dafür nicht neu verschlüsselt werden.', confirm: true });
  if (!pw) return;
  vault.changePassword(cfg.vault, cfg.master, pw);
  writeVault();
  dialog.showMessageBox(win, { message: 'Passwort geändert.' });
}
function updateTitle() {
  if (!win) return;
  win.setTitle('Canna-bank Zuchtbuch' + (cfg.vaultExists ? (cfg.master ? (cfg.dataEnc ? ' · Daten und Fotos entsperrt (' : ' · Fotos entsperrt (') + how + ')' : ' · Fotos gesperrt') : '') + stickInfo);
}

/* ---------- Sicherungsordner ---------- */
async function reloadAfterChange() { loadCfg(); startupSync(); await tryUnlock(); if (win) { win.reload(); } stickTick(true); }

/* ---------- Stick: einstecken genügt ----------
   Alle 4 s schauen, ob ein Sicherungsordner dazugekommen ist. Dann, und danach jede Minute, wird alles Fehlende kopiert,
   auch Fotos, die OneDrive inzwischen vom Natel gebracht hat. */
let stickInfo = '', stickBusy = false, stickSeen = [], stickLast = 0, sweepLast = 0;
async function stickTick(force) {
  if (stickBusy || !cfg || !win || pwWin) return null;
  stickBusy = true;
  const c = cfg, sum = { ordner: 0, fotos: 0, andere: 0, fehler: 0, wartet: 0, exe: false };
  try {
    const on = stick.online(c), neu = on.filter(m => !stickSeen.includes(m)), changed = neu.length || on.length !== stickSeen.length;
    if (changed) {
      let reload = false;
      stickSeen = on;
      for (const m of neu) {
        const j = store.findJson(m), pj = store.findJson(c.primary);
        if (store.isNewer(j, pj) && store.resolveNewer(c, { root: m, ...j }, pj, askNewer)) { reload = true; log('Neueren Stand vom Stick übernommen: ' + m); }
      }
      c.mirrors = on;
      if (neu.length) log('Sicherungsordner da: ' + neu.join('; '));
      if (win) { win.webContents.send('zb:mirrors', on); if (reload) win.reload(); }
      if (!on.length) { stickInfo = ''; updateTitle(); }
    }
    if (cfg === c && c.master && (force || neu.length || Date.now() - sweepLast > 20000)) {
      sweepLast = Date.now(); ensurePhoneKey();
      let n = 0;
      for (const m of [c.primary].concat(on)) { const r = await stick.sweep(m, c); n += r.n; if (r.fehler) log('Verschlüsseln in ' + m + ': ' + r.fehler + ' Dateien nicht möglich (' + r.grund + ')'); }
      if (n) { log(n + ' offene Dateien verschlüsselt'); stickLast = 0; }
    }
    if (!on.length || !(force || neu.length || Date.now() - stickLast > 60000)) return sum;
    stickLast = Date.now();
    if (neu.length || force) { stickInfo = ' · Stick wird aktualisiert, noch nicht abziehen …'; updateTitle(); }
    for (const m of on) {
      try {
        const r = await stick.push(c.primary, m, c);
        sum.ordner++; sum.fotos += r.fotos; sum.andere += r.andere; sum.fehler += r.fehler; sum.wartet += r.wartet;
        if (r.fehler) log('Stick ' + m + ': ' + r.fehler + ' Dateien nicht kopiert (' + r.grund + ')');
        if (app.isPackaged && await stick.pushExe(process.env.PORTABLE_EXECUTABLE_FILE, m)) { sum.exe = true; log('Zuchtbuch.exe auf dem Stick erneuert: ' + m); }
      } catch (e) { sum.fehler++; log('Stick ' + m + ': ' + (e && e.message)); }
    }
    const t = new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
    stickInfo = sum.fehler ? ' · Stick NICHT vollständig (siehe Log)' : sum.wartet ? ' · Stick: ' + sum.wartet + ' warten auf Entsperren' : ' · Stick aktuell ' + t;
    updateTitle();
    if (win && (neu.length || sum.fotos || sum.exe)) win.webContents.send('zb:flash', sum.fehler ? 'Stick nicht vollständig: ' + sum.fehler + ' Datei(en) fehlen noch. Ich versuche es in einer Minute nochmal.'
      : sum.wartet ? sum.wartet + ' neue Datei(en) sind noch offen und kommen erst auf den Stick, wenn du die Fotos entsperrst.' : 'Stick ist aktuell. ' + (sum.fotos ? sum.fotos + (sum.fotos === 1 ? ' neues Foto' : ' neue Fotos') + ' kopiert.' : 'Alle Fotos sind schon drauf.'));
  } catch (e) { log('Stick-Abgleich: ' + (e && e.message)); sum.fehler++; }
  finally { stickBusy = false; }
  return sum;
}
async function stickNow() {
  const r = await stickTick(true);
  if (!r) { dialog.showMessageBox(win, { message: 'Der Stick wird gerade schon aktualisiert.' }); return; }
  dialog.showMessageBox(win, r.fehler ? { type: 'warning', message: 'Nicht alles kopiert.', detail: r.fehler + ' Datei(en) fehlen. Details in Zuchtbuch-Log.txt.' }
    : r.wartet ? { message: r.wartet + ' Datei(en) warten.', detail: 'Sie sind noch nicht verschlüsselt. Zuerst die Fotos entsperren (Menü «Fotos»), dann kommen sie auf den Stick.' }
    : r.ordner ? { message: 'Stick ist aktuell.', detail: r.fotos + ' Foto(s) und ' + r.andere + ' andere Datei(en) kopiert.' }
      : { message: 'Kein Stick gefunden.', detail: 'Stick einstecken. Beim ersten Mal: Menü «Datei» → «Sicherungsordner hinzufügen» und das Laufwerk vom Stick wählen.' });
}
async function addMirror() {
  const r = await dialog.showOpenDialog(win, { title: 'Sicherungsordner wählen (z. B. OneDrive-Ordner oder Stick)', properties: ['openDirectory', 'createDirectory'] });
  if (r.canceled || !r.filePaths[0]) return;
  const p = r.filePaths[0];
  let entry = p;
  if (path.parse(p).root === p) {                       // ganzes Laufwerk gewählt = Stick
    fs.mkdirSync(path.join(p, 'Zuchtbuch-Daten'), { recursive: true });
    entry = '*:\\Zuchtbuch-Daten';                      // findet den Stick auch unter anderem Buchstaben
  }
  const list = cfg.settings.sicherungsordner;
  if (!list.includes(entry)) list.push(entry);
  saveSettings();
  await reloadAfterChange();
  dialog.showMessageBox(win, { message: 'Sicherungsordner hinzugefügt.', detail: entry === p ? p : 'Auf dem Stick liegt jetzt der Ordner «Zuchtbuch-Daten». Der Laufwerksbuchstabe darf wechseln.' });
}
async function removeMirror() {
  const list = cfg.settings.sicherungsordner;
  if (!list.length) { dialog.showMessageBox(win, { message: 'Es ist noch kein Sicherungsordner eingestellt.' }); return; }
  const r = await dialog.showMessageBox(win, { message: 'Welchen Sicherungsordner entfernen?', detail: 'Die Dateien darin bleiben erhalten.', buttons: list.concat(['Abbrechen']), cancelId: list.length });
  if (r.response >= list.length) return;
  list.splice(r.response, 1);
  saveSettings();
  await reloadAfterChange();
}

/* ---------- Menü und Fenster ---------- */
function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Datei', submenu: [
      { label: 'Sicherungsordner hinzufügen …', click: addMirror },
      { label: 'Sicherungsordner entfernen …', click: removeMirror },
      { label: 'Stick jetzt aktualisieren', click: () => stickNow().catch(e => fail('Stick', e)) },
      { type: 'separator' },
      { label: 'Datenordner öffnen', click: () => shell.openPath(cfg.primary) },
      { label: 'Einstellungen-Datei öffnen', click: () => shell.openPath(path.join(base, 'Zuchtbuch-Einstellungen.json')) },
      { type: 'separator' },
      { label: 'Nach neuer Version suchen …', click: () => update.check(win, { silent: false, log }) },
      { type: 'separator' },
      { role: 'quit', label: 'Beenden' }
    ] },
    { label: 'Fotos', submenu: [
      { label: 'Foto-Schutz einrichten …', click: setupVault },
      { label: 'Fotos mit Passwort entsperren …', click: unlockWithPassword },
      { label: 'Weiteren Stick als Schlüssel anlegen …', click: addKeyStick },
      { label: 'Passwort ändern …', click: changePw },
      { type: 'separator' },
      { label: 'Zuchtdaten auch verschlüsseln (an/aus) …', click: toggleDataEnc }
    ] },
    { label: 'Ansicht', submenu: [
      { role: 'zoomIn', label: 'Vergrössern' }, { role: 'zoomOut', label: 'Verkleinern' }, { role: 'resetZoom', label: 'Normale Grösse' },
      { type: 'separator' }, { role: 'togglefullscreen', label: 'Vollbild' }, { role: 'reload', label: 'Neu laden' },
      { type: 'separator' }, { role: 'toggleDevTools', label: 'Entwicklerwerkzeuge (F12)', accelerator: 'F12' }
    ] }
  ]));
}
function createWindow() {
  win = new BrowserWindow({
    show: false, width: 1400, height: 900, title: 'Canna-bank Zuchtbuch', icon: path.join(__dirname, 'icon.png'), backgroundColor: '#FAFAF7',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: false, nodeIntegration: false, sandbox: false }
  });
  win.on('page-title-updated', e => { e.preventDefault(); updateTitle(); });
  win.webContents.on('console-message', (...a) => {
    const d = (a[0] && a[0].message !== undefined) ? a[0] : { level: a[1], message: a[2] };
    if (d.level === 'error' || d.level >= 2) log('Seite meldet: ' + d.message);
  });
  win.webContents.on('did-fail-load', (e, code, desc) => log('Seite nicht geladen: ' + code + ' ' + desc));
  win.webContents.on('render-process-gone', (e, d) => log('Anzeige abgestürzt: ' + d.reason));
  win.webContents.on('preload-error', (e, p, err) => fail('Vorbereitung (' + path.basename(p) + ')', err));
  win.once('ready-to-show', () => { log('Fenster bereit'); win.show(); });
  setTimeout(() => { if (win && !win.isVisible()) { log('Fenster nach 4 s noch unsichtbar, erzwinge Anzeige'); win.show(); } }, 4000);
  win.webContents.on('did-finish-load', updateTitle);
  win.webContents.on('will-prevent-unload', e => {
    const c = dialog.showMessageBoxSync(win, { type: 'warning', message: 'Es wird gerade noch gespeichert.', detail: 'Kurz warten und nochmal schliessen, sonst kann die letzte Änderung fehlen.', buttons: ['Doch schliessen', 'Warten'], defaultId: 1, cancelId: 1 });
    if (c === 0) e.preventDefault();
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.loadFile(path.join(__dirname, 'app', 'Canna-bank_Zuchtbuch.html'));
  win.on('closed', () => { win = null; });
}

if (!app.requestSingleInstanceLock()) {
  try { dialog.showErrorBox('Zuchtbuch läuft schon', 'Das Zuchtbuch ist schon gestartet, vielleicht unsichtbar im Hintergrund.\n\nÖffne den Task-Manager (Strg+Umschalt+Esc), beende alle Einträge «Zuchtbuch» und «Electron» und starte neu.'); } catch (e) {}
  app.quit();
} else {
  try { app.setLoginItemSettings({ openAtLogin: false }); } catch (e) {} /* kein Autostart mit Windows */
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  ipcMain.on('zb:cfg', e => {
    e.returnValue = { primary: cfg.primary, mirrors: cfg.mirrors, raw: cfg.raw, vaultExists: cfg.vaultExists, dataEnc: !!cfg.dataEnc, natel: (cfg.vault && cfg.vault.natel) || null, master: cfg.master ? cfg.master.toString('hex') : null };
  });
  app.whenReady().then(async () => {
    try {
      loadCfg(); log('Start. Datenordner: ' + cfg.primary + ' | Sicherungsordner: ' + (cfg.mirrors.join('; ') || 'keine'));
      const info = startupSync(); if (info) log(info);
      await tryUnlock();
      if (cfg.dataEnc && !cfg.master) {
        log('Zuchtdaten geschützt, nicht entsperrt: Programm wird beendet.');
        dialog.showMessageBoxSync({ type: 'warning', title: 'Zuchtbuch gesperrt', message: 'Die Zuchtdaten sind geschützt.', detail: 'Stick mit der Schlüsseldatei einstecken und das Zuchtbuch neu starten. Ohne Stick geht es mit dem Passwort.', buttons: ['Beenden'] });
        app.quit(); return;
      }
      log('Foto-Schutz: ' + (cfg.vaultExists ? (cfg.master ? 'entsperrt' : 'gesperrt') : 'aus'));
      buildMenu(); createWindow(); log('Fenster angelegt (Version ' + app.getVersion() + ')');
      /* Nach dem Start still auf GitHub nach einer neuen Version schauen */
      setTimeout(() => update.check(win, { silent: true, log }), 8000);
      win.webContents.once('did-finish-load', () => setTimeout(() => stickTick(true), 1500));
      setInterval(() => stickTick(false), 4000);
      /* Gesperrt: alle 4 s nach dem Schlüssel-Stick schauen. Steckt er, gehen die Fotos von selbst auf. */
      setInterval(() => {
        try {
          if (!cfg || !cfg.vaultExists || cfg.master || !win || pwWin) return;
          for (const kf of vault.findKeyFiles(drives())) {
            const m = vault.unlockKey(cfg.vault, kf.data);
            if (m) { cfg.master = m; how = 'Stick'; log('Schlüssel-Stick erkannt, Fotos entsperrt'); win.reload(); return; }
          }
        } catch (e) {}
      }, 4000);
    } catch (e) { fail('Start', e); app.quit(); }
  });
  app.on('window-all-closed', () => app.quit());
}
