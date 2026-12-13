// Täuscht dem Zuchtbuch einen Browser-Ordner vor (File System Access API),
// in Wirklichkeit läuft alles über Node-Dateizugriffe (bridge).
(function (g) {
  function make(bridge, rootName) {
    const nf = n => new DOMException('«' + n + '» nicht gefunden', 'NotFoundError');
    const mime = n => /\.jpe?g$/i.test(n) ? 'image/jpeg' : /\.png$/i.test(n) ? 'image/png' : /\.webp$/i.test(n) ? 'image/webp' : /\.json$/i.test(n) ? 'application/json' : '';
    const j = (a, b) => a ? a + '/' + b : b;
    async function toBytes(d) {
      if (d && d.type === 'write' && 'data' in d) d = d.data;
      if (typeof d === 'string') return new TextEncoder().encode(d);
      if (d instanceof Blob) return new Uint8Array(await d.arrayBuffer());
      if (d instanceof ArrayBuffer) return new Uint8Array(d);
      if (ArrayBuffer.isView(d)) return new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
      throw new TypeError('Nicht unterstützte Daten');
    }
    class Base {
      async queryPermission() { return 'granted'; }
      async requestPermission() { return 'granted'; }
    }
    class FileH extends Base {
      constructor(rel, name) { super(); this.kind = 'file'; this.name = name; this._rel = rel; }
      async getFile() {
        const st = await bridge.stat(this._rel);
        if (!st || st.kind !== 'file') throw nf(this.name);
        const b = await bridge.read(this._rel);
        if (b == null) throw new DOMException('Foto gesperrt oder nicht lesbar', 'NotAllowedError');
        return new File([b], this.name, { lastModified: st.mtime, type: mime(this.name) });
      }
      async createWritable() {
        const rel = this._rel, parts = [];
        return {
          async write(d) { parts.push(await toBytes(d)); },
          async close() {
            let n = 0; parts.forEach(p => n += p.length);
            const all = new Uint8Array(n); let o = 0; parts.forEach(p => { all.set(p, o); o += p.length; });
            await bridge.write(rel, all);
          },
          async abort() { parts.length = 0; }
        };
      }
      async isSameEntry(o) { return !!o && o.kind === 'file' && o._rel === this._rel; }
    }
    class DirH extends Base {
      constructor(rel, name) { super(); this.kind = 'directory'; this._rel = rel; this.name = name; }
      async *entries() {
        for (const e of await bridge.list(this._rel)) {
          yield [e.name, e.kind === 'directory' ? new DirH(j(this._rel, e.name), e.name) : new FileH(j(this._rel, e.name), e.name)];
        }
      }
      [Symbol.asyncIterator]() { return this.entries(); }
      async *keys() { for await (const [n] of this.entries()) yield n; }
      async *values() { for await (const [, h] of this.entries()) yield h; }
      async getFileHandle(name, o) {
        const rel = j(this._rel, name), st = await bridge.stat(rel);
        if (st && st.kind === 'directory') throw new DOMException('TypeMismatch', 'TypeMismatchError');
        if (!st) { if (o && o.create) await bridge.write(rel, new Uint8Array(0)); else throw nf(name); }
        return new FileH(rel, name);
      }
      async getDirectoryHandle(name, o) {
        const rel = j(this._rel, name), st = await bridge.stat(rel);
        if (st && st.kind === 'file') throw new DOMException('TypeMismatch', 'TypeMismatchError');
        if (!st) { if (o && o.create) await bridge.mkdir(rel); else throw nf(name); }
        return new DirH(rel, name);
      }
      async removeEntry(name) {
        const rel = j(this._rel, name);
        if (!(await bridge.stat(rel))) throw nf(name);
        await bridge.remove(rel);
      }
      async isSameEntry(o) { return !!o && o.kind === 'directory' && o._rel === this._rel; }
    }
    return { showDirectoryPicker: async () => new DirH('', rootName) };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = make; else g.zbMakeShim = make;
})(typeof window !== 'undefined' ? window : globalThis);
