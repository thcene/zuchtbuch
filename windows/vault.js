// Foto-Schutz: ein zufälliger Hauptschlüssel verschlüsselt die Fotos (AES-256-GCM).
// Den Hauptschlüssel kann man auf zwei Wegen öffnen: Schlüsseldatei auf einem Stick ODER Passwort.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const MAGIC = Buffer.from('ZBENC1');
const KDF = { N: 16384, r: 8, p: 1 };
const KEYFILE = 'Zuchtbuch-Schluessel.key';
const b64 = b => Buffer.from(b).toString('base64');
const unb = s => Buffer.from(s, 'base64');

function aesEnc(key, buf) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(buf), c.final()]);
  return { iv, tag: c.getAuthTag(), ct };
}
function aesDec(key, iv, tag, ct) {
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]);
}
const pack = w => ({ iv: b64(w.iv), tag: b64(w.tag), ct: b64(w.ct) });
const open = (key, o) => aesDec(key, unb(o.iv), unb(o.tag), unb(o.ct));

/* Fotos */
function isEnc(buf) { return !!buf && buf.length >= MAGIC.length + 28 && buf.subarray(0, MAGIC.length).equals(MAGIC); }
function encrypt(master, buf) { const e = aesEnc(master, buf); return Buffer.concat([MAGIC, e.iv, e.tag, e.ct]); }
function decrypt(master, buf) { const o = MAGIC.length; return aesDec(master, buf.subarray(o, o + 12), buf.subarray(o + 12, o + 28), buf.subarray(o + 28)); }

/* Fotos vom Natel: Das Natel kennt nur den öffentlichen Schlüssel und kann damit verschlüsseln, aber nicht öffnen.
   Der private Schlüssel liegt im Tresor, verschlüsselt mit dem Hauptschlüssel.
   Aufbau: ZBPUB1 | Länge (2 Bytes) | AES-Schlüssel (RSA-OAEP) | iv (12) | Daten + tag (16) */
const PMAGIC = Buffer.from('ZBPUB1');
function isPub(buf) { return !!buf && buf.length > PMAGIC.length + 2 + 28 && buf.subarray(0, PMAGIC.length).equals(PMAGIC); }
function addPhoneKey(vault, master) {
  const k = crypto.generateKeyPairSync('rsa', { modulusLength: 3072, publicKeyEncoding: { type: 'spki', format: 'der' }, privateKeyEncoding: { type: 'pkcs8', format: 'der' } });
  vault.natel = { pub: b64(k.publicKey), priv: pack(aesEnc(master, k.privateKey)) };
}
function decryptPub(natel, master, buf) {
  let o = PMAGIC.length; const n = buf.readUInt16BE(o); o += 2;
  const key = crypto.createPrivateKey({ key: open(master, natel.priv), format: 'der', type: 'pkcs8' });
  const aes = crypto.privateDecrypt({ key, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, buf.subarray(o, o + n)); o += n;
  return aesDec(aes, buf.subarray(o, o + 12), buf.subarray(buf.length - 16), buf.subarray(o + 12, buf.length - 16));
}

/* Hauptschlüssel zusätzlich so verpackt, dass ihn auch der Browser am Natel mit dem Passwort öffnen kann (PBKDF2 statt scrypt).
   Steckt in jeder Sicherungsdatei. Format wie im Zuchtbuch: ZBE1:iv:Daten+tag */
const WIT = 300000;
function wrapWeb(vault, master, pw) {
  const salt = crypto.randomBytes(16), e = aesEnc(crypto.pbkdf2Sync(String(pw), salt, WIT, 32, 'sha256'), Buffer.from(b64(master)));
  vault.web = { salt: b64(salt), it: WIT, mk: 'ZBE1:' + b64(e.iv) + ':' + b64(Buffer.concat([e.ct, e.tag])) };
}

/* Tresor */
const kdf = (pw, salt) => crypto.scryptSync(String(pw).normalize('NFKC'), salt, 32, KDF);
function wrapPw(master, pw) {
  const salt = crypto.randomBytes(16);
  return { salt: b64(salt), ...pack(aesEnc(kdf(pw, salt), master)) };
}
function createVault(password) {
  const master = crypto.randomBytes(32);
  const vault = { v: 1, kdf: KDF, pw: wrapPw(master, password), keys: [], data: true };
  wrapWeb(vault, master, password);
  return { master, vault };
}
function newKeyFile() { return { id: crypto.randomBytes(8).toString('hex'), secret: b64(crypto.randomBytes(32)) }; }
function addKey(vault, master, kf) {
  vault.keys = vault.keys.filter(k => k.id !== kf.id);
  vault.keys.push({ id: kf.id, ...pack(aesEnc(unb(kf.secret), master)) });
}
function unlockPassword(vault, pw) {
  try { return open(kdf(pw, unb(vault.pw.salt)), vault.pw); } catch (e) { return null; }
}
function unlockKey(vault, kf) {
  try { const k = vault.keys.find(x => x.id === kf.id); return k ? open(unb(kf.secret), k) : null; } catch (e) { return null; }
}
function changePassword(vault, master, newPw) { vault.pw = wrapPw(master, newPw); wrapWeb(vault, master, newPw); }

/* Schlüsseldateien auf Laufwerken / Ordnern suchen */
function findKeyFiles(roots) {
  const out = [];
  for (const r of roots) {
    try {
      const f = path.join(r, KEYFILE);
      if (fs.existsSync(f)) { const d = JSON.parse(fs.readFileSync(f, 'utf8')); if (d && d.id && d.secret) out.push({ file: f, data: d }); }
    } catch (e) {}
  }
  return out;
}

module.exports = { wrapWeb, isPub, addPhoneKey, decryptPub, KEYFILE, isEnc, encrypt, decrypt, createVault, newKeyFile, addKey, unlockPassword, unlockKey, changePassword, findKeyFiles };
