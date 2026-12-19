// Service worker du site public : les pages restent utilisables sans réseau (atelier, téléphone sans données).
// Pages : réseau d'abord, copie en cache si le réseau manque. Polices : cache d'abord.
// VERSION est remplacé par build.js (empreinte des pages) : un nouveau déploiement vide l'ancien cache.
const CACHE = 'simu-cnc-25a942047fd8';
const PAGES = ['./', './vmc', './tour', './carvera', './manifest.webmanifest', './icone-192.png', './icone-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PAGES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET') return;
  const u = new URL(q.url);
  if (u.origin === location.origin) {
    e.respondWith(fetch(q).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(q, c)); }
      return r;
    }).catch(() => caches.match(q, { ignoreSearch: true }).then(r => r || caches.match(u.pathname.replace(/\.html$/, '')))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.match(q).then(r => r || fetch(q).then(n => { const c = n.clone(); caches.open(CACHE).then(k => k.put(q, c)); return n; })));
  }
});
