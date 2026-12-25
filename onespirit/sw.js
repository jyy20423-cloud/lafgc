/* ONE SPIRIT 2027 스텝 앱 — 서비스 워커 (오프라인 화면 · 푸시 알림) */
const VER = 'os-2026-12-25b';
const SHELL = ['./', './index.html', './app.css?v=33', './app.js?v=40', './config.js?v=1', './manifest.webmanifest',
  './icons/icon-180.png', './icons/icon-192.png', './icons/badge-96.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER && k !== 'os-book').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 화면(index.html)은 「인터넷 먼저」 — 단, 3초 안에 안 오면 저장본으로 바로 열기
// 버전이 붙은 파일(app.js?v=…)과 아이콘 · 소리는 바뀌지 않으므로 저장본을 바로 씀 (빠르게 열림)
const put = (r, res) => { if (res && res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put(r, cp)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    const net = fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => put(r, res));
    e.respondWith(new Promise(ok => {
      let done = false; const fin = x => { if (!done && x) { done = true; ok(x); } };
      const t = setTimeout(() => caches.match(r, { ignoreSearch: true }).then(m => m ? fin(m) : net.then(fin, () => caches.match('./').then(fin))), 3000);
      net.then(res => { clearTimeout(t); fin(res); }, () => { clearTimeout(t); caches.match(r, { ignoreSearch: true }).then(m => fin(m || caches.match('./'))); });
    }));
    return;
  }
  const fixed = /[?&]v=/.test(u.search) || /\/(icons|sounds|vendor)\//.test(u.pathname);
  if (fixed) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => put(r, res))));
    return;
  }
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => put(r, res)).catch(() => caches.match(r)));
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
