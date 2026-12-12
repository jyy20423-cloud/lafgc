/* 나성순복음교회 행사 페이지 — GitHub Pages 껍데기
   Apps Script 웹앱 화면을 이 페이지 안에 띄워서, 주소창에는 …github.io/lafgc/… 주소만 보이고
   위쪽 「Google Apps Script 사용자가 만든 앱」 경고 띠도 보이지 않게 합니다.

   열기 방법 두 가지
   1) 아무 웹앱이나:  …/lafgc/#x=배포ID&t=제목        (& 뒤에 붙인 다른 값은 웹앱에 그대로 넘김)
   2) 행사 폴더:      …/lafgc/행사이름/                (그 폴더 index.html 안의 LAFGC 설정에 배포 주소)

   웹앱 쪽에서 화면이 다 그려졌을 때
     window.top.postMessage({ lafgc: 'ready' }, '*');
   를 보내 주면 로딩 화면이 바로 사라집니다. (안 보내도 1초 안에 넘어갑니다.) */
(function () {
  var C = window.LAFGC || {};
  var frame = document.getElementById('app'), splash = document.getElementById('splash');
  var msg = document.getElementById('msg'), bar = document.getElementById('bar'), ttl = document.getElementById('ttl');
  // x · t 는 「#x=…&t=…」로 아무 웹앱이나 열 때만 쓰는 값 — 행사 폴더(exec 고정)에서는 웹앱에 그대로 넘김 (예: 관리자 로그인 t)
  var RESERVED = C.exec ? {} : { x: 1, t: 1 };

  function params() {
    // 「#x=…&page=…」 · 「?x=…」 둘 다 읽음 (? 와 & 가 섞여 있어도 읽음)
    var raw = [location.search.replace(/^\?/, ''), location.hash.replace(/^#/, '')].join('&').replace(/\?/g, '&');
    var o = {}, order = [];
    raw.split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      var k = decodeURIComponent(i < 0 ? kv : kv.slice(0, i));
      var v = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' '));
      if (!(k in o)) order.push(k);
      o[k] = v;
    });
    o.__order = order;
    return o;
  }

  function execUrl(p) {
    if (C.exec) return C.exec;                                   // 행사 폴더에 박아 둔 주소
    var x = String(p.x || '').trim();
    var m = x.match(/\/macros\/s\/([\w-]+)/);                    // 전체 주소를 붙여 넣어도 됨
    if (m) x = m[1];
    return /^[\w-]{20,120}$/.test(x) ? 'https://script.google.com/macros/s/' + x + '/exec' : '';
  }

  function setTitle(t) {
    if (!t) return;
    document.title = t;
    ttl.textContent = t;
    ttl.hidden = false;
    var a = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (a && !C.appTitle) a.setAttribute('content', t);   // 홈 화면 앱 폴더는 짧은 앱 이름을 그대로 둠
  }

  var seq = 0, ready = false;
  function reveal() {
    if (ready) return;
    ready = true;
    frame.classList.add('on');
    splash.classList.add('off');
  }

  function show() {
    var p = params();
    var base = execUrl(p);
    setTitle(C.title || p.t || '');

    if (!base) {
      splash.classList.remove('off');
      bar.style.display = 'none';
      msg.innerHTML = '<b>열 페이지 주소가 없습니다</b><br>행사 안내에서 받은 링크로 다시 열어 주세요.';
      return;
    }

    var q = [];
    if (C.page) q.push('page=' + encodeURIComponent(C.page));
    // 앱 폴더에 고정해 둔 값 (예: { dept: '미디어국', app: '1' }) — 주소에 같은 이름이 있으면 주소 값을 씀
    var FIX = C.params || {};
    Object.keys(FIX).forEach(function (k) { if (!(k in p)) q.push(encodeURIComponent(k) + '=' + encodeURIComponent(FIX[k])); });
    // 구글 웹앱은 「c」 같은 일부 이름의 값을 받으면 400 오류(「Sorry, unable to open the file」)를 냄
    // → 행사 폴더 설정 rename 으로 이름을 바꿔서 넘김 (예: { c: 'card' })
    var REN = C.rename || {};
    p.__order.forEach(function (k) {
      if (RESERVED[k] || k === '__order' || (C.page && k === 'page')) return;
      var name = REN[k] || k;
      if (name !== k && name in p) return;                       // 새 이름이 이미 있으면 그것을 씀
      q.push(encodeURIComponent(name) + (p[k] === '' ? '' : '=' + encodeURIComponent(p[k])));
    });
    var src = base + (q.length ? '?' + q.join('&') : '');
    if (frame.getAttribute('src') === src) return;

    var gen = ++seq;
    ready = false;
    bar.style.display = '';
    msg.textContent = '';
    splash.classList.remove('off');
    frame.classList.remove('on');
    frame.onload = function () { setTimeout(function () { if (gen === seq) reveal(); }, 900); };
    frame.src = src;
    setTimeout(function () {
      if (gen === seq && !ready) msg.textContent = '불러오는 중… 인터넷 연결을 확인해 주세요.';
    }, 12000);
  }

  addEventListener('message', function (e) {
    var host = String(e.origin).replace(/^https:\/\//, '');
    if (e.data && e.data.lafgc === 'ready' && /(^|\.)googleusercontent\.com$|^script\.google\.com$/.test(host)) reveal();
  });
  addEventListener('hashchange', show);
  show();
})();
