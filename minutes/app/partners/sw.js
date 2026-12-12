/* 제직기도회 회의록 홈 화면 앱 — 설치용 서비스 워커 (화면은 항상 인터넷에서 새로 받음) */
const V = 'mt-app-partners-1';
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(['./', './icon-192.png'])).catch(() => {}).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./'))));
});
