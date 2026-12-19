// Offline-Hülle für das Zuchtbuch. Bei jeder neuen Version VERSION hochzählen.
const VERSION = 'zb-v73'; // muss gleich sein wie APP_VERSION in Canna-bank_Zuchtbuch.html
const FILES = [
  './',
  './Canna-bank_Zuchtbuch.html',
  './Canna-bank_Duengerplan.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Seiten: sofort aus dem Cache (schneller Start, auch bei schlechtem Netz), im Hintergrund die neue Version holen.
// Ist sie anders, bekommt die Seite eine Nachricht und bietet «Neu laden» an. Ohne Cache: Netz.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).searchParams.has('chk')) return; // Update-Prüfung immer direkt übers Netz
  if (req.mode === 'navigate' || /\.html$/.test(req.url)) {
    const key = new URL(req.url); key.search = '';
    e.respondWith(caches.open(VERSION).then(async c => {
      const hit = await c.match(key.href) || (req.mode === 'navigate' ? await c.match('./Canna-bank_Zuchtbuch.html') : null);
      const net = fetch(req, { cache: 'no-cache' }).then(async r => {
        if (r && r.ok) {
          const old = hit ? hit.headers.get('etag') || hit.headers.get('last-modified') : null;
          const neu = r.headers.get('etag') || r.headers.get('last-modified');
          await c.put(key.href, r.clone());
          if (hit && old && neu && old !== neu) {
            const cl = await self.clients.matchAll({ type: 'window' });
            cl.forEach(x => x.postMessage({ type: 'zb-update' }));
          }
        }
        return r;
      });
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net.catch(() => caches.match('./Canna-bank_Zuchtbuch.html'));
    }));
  } else {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => { const cp = n.clone(); caches.open(VERSION).then(c => c.put(req, cp)); return n; })));
  }
});
