// Verbindung zwischen Zuchtbuch (Ordner-Ersatz) und Festplatte. Daten, Fotos und Logos werden hier ver- und entschlüsselt.
const store = require('./store');
const vault = require('./vault');

module.exports = function makeBridge(cfg, master, onStatus) {
  const famVon = r => { const p = String(r).split('/').filter(Boolean); return p.length > 1 ? store.famOf(p[0]) : ''; };
  const isPhoto = r => famVon(r) === 'bilder';
  /* immer verschlüsselt, ohne Ausnahme: Fotos, Logos und alle .json (Zuchtdaten, ältere Stände, Düngerplan). Nur der Tresor selbst nicht. */
  const geheim = r => { const f = famVon(r); return f === 'bilder' || f === 'logo' || (f !== 'tresor' && /\.json$/i.test(String(r))); };
  const locked = () => !!cfg.vaultExists && !master;
  return {
    list: async r => store.list(cfg.primary, r),
    stat: async r => store.stat(cfg.primary, r),
    read: async r => {
      let b = store.read(cfg.primary, r);
      if (!b || !geheim(r)) return b;
      const pub = isPhoto(r) && vault.isPub(b);             // vom Natel mit dem Foto-Schlüssel, noch nicht umgewandelt
      if (!pub && !vault.isEnc(b)) return b;                // noch offen: stick.sweep verschlüsselt es gleich
      if (!master) return null;
      try { return pub ? vault.decryptPub(cfg.natel, master, Buffer.from(b)) : vault.decrypt(master, b); } catch (e) { return null; }
    },
    mkdir: async r => { store.mkdir(cfg.primary, r); },
    remove: async r => { store.remove(cfg.primary, r); },
    write: async (r, bytes) => {
      let b = Buffer.from(bytes);
      if (geheim(r)) {
        if (!master) throw new DOMException('Das Zuchtbuch ist gesperrt', 'NotAllowedError');
        b = vault.encrypt(master, b);
      }
      const res = store.writeAll(cfg, r, b);
      if (onStatus) onStatus(store.mirrorText(cfg, res));
    },
    locked
  };
};
