/* Update über GitHub: Bei jeder Änderung baut GitHub eine neue Zuchtbuch.exe (Releases von thcene/zuchtbuch).
   Beim Start schaut das Programm nach. Gibt es eine neuere Version, fragt es nach und tauscht die exe aus.
   Die Daten (Ordner «Zuchtbuch-Daten») werden dabei nicht angerührt. */
const { app, dialog, net } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');

const REPO = 'thcene/zuchtbuch';
const ASSET = 'Zuchtbuch.exe';

const parse = v => String(v || '').replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
function newer(a, b) { const x = parse(a), y = parse(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; }

async function latest() {
  const r = await net.fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'Zuchtbuch' } });
  if (!r.ok) throw new Error('GitHub antwortet mit ' + r.status);
  const j = await r.json();
  const a = (j.assets || []).find(x => x.name === ASSET);
  if (!a) throw new Error('Keine ' + ASSET + ' in der neusten Version');
  return { version: j.tag_name, url: a.browser_download_url, notes: j.body || '' };
}

/* Tauschen geht erst, wenn das Programm zu ist: ein kleines Skript wartet, ersetzt die exe und startet sie neu. */
function swapAndRestart(exe, neu, log) {
  const bat = path.join(os.tmpdir(), 'zuchtbuch-update.bat');
  fs.writeFileSync(bat, [
    '@echo off',
    'set n=0',
    ':warte',
    'timeout /t 2 /nobreak >nul',
    `move /y "${neu}" "${exe}" >nul 2>nul`,
    'if not errorlevel 1 goto fertig',
    'set /a n+=1',
    'if %n% lss 30 goto warte',
    'exit /b 1',
    ':fertig',
    `start "" "${exe}"`,
    'del "%~f0"'
  ].join('\r\n'));
  log('Update: tausche ' + exe);
  spawn('cmd.exe', ['/c', bat], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  app.quit();
}

async function check(win, opt) {
  const log = (opt && opt.log) || (() => {});
  const silent = !!(opt && opt.silent);
  const exe = process.env.PORTABLE_EXECUTABLE_FILE;
  try {
    if (!app.isPackaged || !exe) { if (!silent) dialog.showMessageBox(win, { message: 'Update geht nur in der fertigen Zuchtbuch.exe.' }); return; }
    const cur = app.getVersion(), l = await latest();
    log('Update: installiert ' + cur + ', auf GitHub ' + l.version);
    if (!newer(l.version, cur)) { if (!silent) dialog.showMessageBox(win, { message: 'Du hast die neuste Version (' + cur + ').' }); return; }
    const c = dialog.showMessageBoxSync(win, {
      type: 'question', title: 'Neue Version', message: 'Neue Version ' + l.version.replace(/^v/, '') + ' ist da (du hast ' + cur + ').',
      detail: (l.notes ? l.notes.slice(0, 600) + '\n\n' : '') + 'Das Programm lädt sie (ca. 75 MB), schliesst sich und startet neu. Deine Daten bleiben, wo sie sind.',
      buttons: ['Jetzt aktualisieren', 'Später'], defaultId: 0, cancelId: 1
    });
    if (c !== 0) return;
    const neu = path.join(path.dirname(exe), 'Zuchtbuch-neu.exe');
    if (win) win.setProgressBar(2);
    const r = await net.fetch(l.url, { headers: { 'User-Agent': 'Zuchtbuch' } });
    if (!r.ok) throw new Error('Download: ' + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 10 * 1024 * 1024) throw new Error('Download unvollständig (' + buf.length + ' Bytes)');
    fs.writeFileSync(neu, buf);
    if (win) win.setProgressBar(-1);
    swapAndRestart(exe, neu, log);
  } catch (e) {
    if (win) try { win.setProgressBar(-1); } catch (x) {}
    log('Update fehlgeschlagen: ' + (e && e.message));
    if (!silent) dialog.showMessageBox(win, { type: 'warning', message: 'Update hat nicht geklappt.', detail: String(e && e.message || e) + '\n\nOhne Internet geht es nicht. Später nochmal versuchen.' });
  }
}

module.exports = { check, newer };
