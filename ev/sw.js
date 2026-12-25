/* EV 충전 — 서비스 워커 (빠르게 열기 · 푸시 알림) */
const VER = 'ev-10';
const SHELL = ['./', './app.css?v=10', './app.js?v=10', './cars.js?v=10', './config.js?v=10', './manifest.webmanifest', './icons/icon-192.png', './img/home.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ev-') && x !== VER).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !r.url.startsWith(self.registration.scope) || /\/admin\/|\.pdf$/.test(u.pathname)) return;
  const put = res => { if (res.ok) { const c = res.clone(); caches.open(VER).then(x => x.put(r, c)); } return res; };
  if (/[?&]v=/.test(u.search) || /\/(icons|img)\//.test(u.pathname)) e.respondWith(caches.match(r).then(m => m || fetch(r).then(put)));
  else if (r.mode === 'navigate') { const n = fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) { const c = res.clone(); e.waitUntil(caches.open(VER).then(x => x.put('./', c))); } return res; }); n.catch(() => {}); e.waitUntil(n.catch(() => {})); e.respondWith(caches.match('./').then(m => m || n)); }   // 저장해 둔 화면을 바로 열고 뒤에서 새로 받음
  else e.respondWith(fetch(r, { cache: 'no-cache' }).then(put).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./'))));
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'EV 충전', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: 'ev', renotify: true, vibrate: [200, 90, 200], data: {} })
    .then(() => self.navigator.setAppBadge && self.navigator.setAppBadge(1)).catch(() => {})
    .then(() => self.clients.matchAll({ type: 'window' })).then(l => l.forEach(c => c.postMessage({ ev: 1 }))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l.find(x => x.url.startsWith(self.registration.scope) && !/\/admin\/|\.pdf$/.test(x.url)); if (c) { c.postMessage({ ev: 1 }); return c.focus(); } return self.clients.openWindow('./'); }));
});
