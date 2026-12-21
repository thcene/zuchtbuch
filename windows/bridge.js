// Verbindung zwischen Zuchtbuch (Ordner-Ersatz) und Festplatte. Fotos werden hier ver- und entschlüsselt.
const store = require('./store');
const vault = require('./vault');

module.exports = function makeBridge(cfg, master, onStatus) {
  const isPhoto = r => /^bilder?\//i.test(String(r));
  const isData = r => /^speicher\/[^/]*\.json$/i.test(String(r));
  const locked = () => !!cfg.vaultExists && !master;
  /* Mini-Vorschau (32 px, unverschlüsselt) für die verschwommene Anzeige, wenn die Fotos gesperrt sind */
  const prevRel = r => 'Tresor/Vorschau/' + String(r).split('/').pop() + '.jpg';
  function makePrev(r, plain) {
    try {
      const { nativeImage } = require('electron');
      const img = nativeImage.createFromBuffer(Buffer.from(plain));
      if (!img.isEmpty()) { store.writeAll(cfg, prevRel(r), img.resize({ width: 32, quality: 'good' }).toJPEG(55)); return; }
    } catch (e) {}
    /* WebP (Fotos vom Natel): über die Bild-Engine des Fensters verkleinern */
    try {
      if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas !== 'function') return;
      (async () => {
        const bmp = await createImageBitmap(new Blob([plain]));
        const w = 32, h = Math.max(1, Math.round(bmp.height * 32 / bmp.width));
        const c = new OffscreenCanvas(w, h); c.getContext('2d').drawImage(bmp, 0, 0, w, h);
        const jb = await c.convertToBlob({ type: 'image/jpeg', quality: 0.55 });
        store.writeAll(cfg, prevRel(r), Buffer.from(await jb.arrayBuffer()));
      })().catch(() => {});
    } catch (e) {}
  }
  return {
    list: async r => store.list(cfg.primary, r),
    stat: async r => store.stat(cfg.primary, r),
    read: async r => {
      let b = store.read(cfg.primary, r);
      if (b && isPhoto(r) && vault.isPub(b)) {              // vom Natel verschlüsselt, noch nicht umgewandelt
        if (!master || !cfg.natel) return store.read(cfg.primary, prevRel(r));
        try { b = vault.decryptPub(cfg.natel, master, Buffer.from(b)); } catch (e) { return null; }
        return b;
      }
      if (b && (isPhoto(r) || isData(r)) && vault.isEnc(b)) {
        if (!master) return isPhoto(r) ? store.read(cfg.primary, prevRel(r)) : null;
        try { b = vault.decrypt(master, b); } catch (e) { return null; }
        if (isPhoto(r) && !store.stat(cfg.primary, prevRel(r))) makePrev(r, b);
      }
      return b;
    },
    mkdir: async r => { store.mkdir(cfg.primary, r); },
    remove: async r => { store.remove(cfg.primary, r); if (isPhoto(r)) store.remove(cfg.primary, prevRel(r)); },
    write: async (r, bytes) => {
      let b = Buffer.from(bytes);
      if (isPhoto(r) && cfg.vaultExists) {
        if (!master) throw new DOMException('Fotos sind gesperrt', 'NotAllowedError');
        if (b.length) makePrev(r, b);
        b = vault.encrypt(master, b);
      } else if (isData(r) && cfg.dataEnc) {
        if (!master) throw new DOMException('Zuchtdaten sind gesperrt', 'NotAllowedError');
        b = vault.encrypt(master, b);
      }
      const res = store.writeAll(cfg, r, b);
      if (onStatus) onStatus(store.mirrorText(cfg, res));
    },
    locked
  };
};
