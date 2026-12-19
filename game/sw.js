/* LIFT game — app shell cache. 화면 파일은 항상 새 것을 먼저 받고, 끊겼을 때만 저장본을 씁니다. */
var CACHE = 'lift-game-v28';
var HEAVY = /\/(fonts|art|sfx|icons|music)\//;

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.headers.has('range')) return;

  if (HEAVY.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          if (res.ok && res.status === 200) c.put(req, res.clone());
          return res;
        });
      });
    }));
    return;
  }

  /* 화면(HTML)은 브라우저 저장본을 거치지 않고 항상 서버에 새로 물어본다 */
  var fresh = req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req);
  e.respondWith(fresh.then(function (res) {
    if (res.ok && res.status === 200) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(function (hit) { return hit || Response.error(); });
  }));
});
