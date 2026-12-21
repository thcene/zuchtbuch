// Läuft vor der Seite. Gibt dem Zuchtbuch einen festen Datenordner (mit Sicherungskopien und Foto-Schutz).
const { ipcRenderer } = require('electron');
const path = require('path');
const store = require('./store');
const make = require('./shim');
const makeBridge = require('./bridge');

const cfg = ipcRenderer.sendSync('zb:cfg');
const master = cfg.master ? Buffer.from(cfg.master, 'hex') : null;
let last = store.mirrorText(cfg, []);
const bridge = makeBridge(cfg, master, t => { last = t; });
/* Stick eingesteckt oder abgezogen: neue Sicherungsordner gelten sofort, ohne Neustart */
ipcRenderer.on('zb:mirrors', (e, m) => { cfg.mirrors = m; last = store.mirrorText(cfg, []); });
ipcRenderer.on('zb:flash', (e, t) => { try { if (window.zbFlash) window.zbFlash(t); } catch (x) {} });
window.__ZB_DESKTOP = true;
window.__zbSaveBackup = (n, t) => ipcRenderer.invoke('zb:saveBackup', n, t);
window.__zbRefocus = () => ipcRenderer.send('zb:refocus');
window.__ZB_DATAENC = !!cfg.dataEnc;
window.__ZB_FOTOLOCK = !!cfg.vaultExists && !master;          // Fotos gesperrt = verschwommen anzeigen
window.__zbUnlockPhotos = () => ipcRenderer.send('zb:unlockPhotos');
window.__zbMirrorText = () => last + (cfg.vaultExists ? (master ? (cfg.dataEnc ? ' Daten und Fotos sind verschlüsselt (entsperrt).' : ' Fotos sind verschlüsselt (entsperrt).') : ' Fotos sind gesperrt (Menü «Fotos»).') : '');
window.showDirectoryPicker = make(bridge, path.basename(cfg.primary)).showDirectoryPicker;
