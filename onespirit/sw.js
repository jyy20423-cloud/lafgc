/* ONE SPIRIT 2027 스텝 앱 — 서비스 워커 (오프라인 화면 · 푸시 알림) */
const VER = 'os-2026-12-19a';
const SHELL = ['./', './index.html', './app.css?v=31', './app.js?v=38', './config.js?v=1', './manifest.webmanifest',
  './icons/icon-180.png', './icons/icon-192.png', './icons/badge-96.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER && k !== 'os-book').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 앱 파일은 「인터넷 먼저, 안 되면 저장본」 — 고친 내용이 바로 보이고 끊겨도 열림
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  e.respondWith(
    // 저장본(HTTP 캐시)을 쓰지 말고 매번 새 파일인지 확인
    fetch(r.mode === 'navigate' ? r.url : r, r.mode === 'navigate' ? { cache: 'no-cache', credentials: 'same-origin' } : { cache: 'no-cache' }).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: r.mode === 'navigate' }).then(m => m || caches.match('./')))
  );
});

self.addEventListener('push', e => {
  let j = {};
  try { j = e.data ? e.data.json() : {}; } catch (err) { j = { data: { body: e.data && e.data.text() } }; }
  const d = j.data || {}, n = j.notification || {};
  const title = d.title || n.title || 'ONE SPIRIT 2027';
  const tag = d.tag || n.tag || '';
  const opt = {
    body: d.body || n.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',
    data: { url: d.url || './' },
    timestamp: Date.now(),
    silent: false,
    vibrate: [180, 80, 180]
  };
  if (tag) { opt.tag = tag; opt.renotify = true; }
  e.waitUntil(self.registration.showNotification(title, opt).then(setBadge));
});

function setBadge() {
  return self.registration.getNotifications().then(ns => {
    try { if (self.navigator.setAppBadge) return ns.length ? self.navigator.setAppBadge(ns.length) : self.navigator.clearAppBadge(); } catch (e) {}
  });
}

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if (c.url.startsWith(self.registration.scope)) {
        c.postMessage({ nav: url });
        return c.focus();
      }
    }
    return self.clients.openWindow(url);
  }).then(setBadge));
});
