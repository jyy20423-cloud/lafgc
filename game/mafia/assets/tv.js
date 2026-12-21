/* 리프트 마피아 · 대시보드 (TV·스크린) */
(function () {
  'use strict';
  var M = window.M, t = M.t, esc = M.esc, $ = M.$;
  var T = { v: '', s: null, prevAlive: null, prevIds: {}, game: -1, flashQ: [], flashing: false };
  var JOIN_URL = new URL('../', location.href).href;
  var qrSvg = '';

  function makeQR(text) {
    try {
      var q = window.qrcode(0, 'M'); q.addData(text); q.make();
      var n = q.getModuleCount(), d = '';
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
      return '<svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="QR"><path fill="#0D0E18" d="' + d + '"/></svg>';
    } catch (e) { return ''; }
  }
  qrSvg = makeQR(JOIN_URL);

  function meter(n, total, label) {
    return '<div class="meter">' + esc(label) + '<div class="track"><div class="fill" style="width:' + (total ? Math.round(n / total * 100) : 0) + '%"></div></div></div>';
  }

  function leftHTML(s) {
    var tl = M.taleOf(s), html = '<p class="when">' + esc(tl.when) + '</p><h1 class="tale">' + esc(tl.tale) + '</h1>';
    if (s.status === 'lobby') {
      html += '<div class="tv-qr"><div class="code">' + qrSvg + '</div><p>' + esc(t('tv.join')) + '</p></div>';
    } else if (s.status === 'playing') {
      var news = s.intro ? '' : M.newsOf(s);
      html += M.timerHTML(s);
      if (news) html += '<p class="news">' + esc(news) + '</p>';
      var hl = M.hintLatest(s); html += hl;
      if (!hl) html += '<p class="sub">' + esc(s.intro ? t(s.mode === 'auto' ? 'sub.intro.tv' : 'sub.intro.tv.host') : t('sub.' + s.phase + '.' + (s.mode === 'auto' ? 'auto' : 'host'))) + '</p>';
      if (s.ready) html += meter(s.ready.n, s.ready.total, t(s.intro ? 'intro.progress' : 'ready.progress', { n: s.ready.n, t: s.ready.total }));
    } else {
      html += '<p class="sub">' + esc(t('sub.end')) + '</p>';
    }
    return html;
  }

  function gridHTML(s, compact) {
    var alive = s.players.filter(function (p) { return p.alive; }), dead = s.players.filter(function (p) { return !p.alive; });
    var n = s.players.length, cols = n <= 8 ? 2 : (n <= 18 ? 3 : (n <= 32 ? 4 : 5)), fs = n <= 8 ? 2.1 : (n <= 18 ? 1.7 : (n <= 32 ? 1.4 : 1.15));
    if (compact) { cols = Math.min(6, cols + 2); fs = Math.min(fs, n <= 18 ? 1.25 : 1.05); }
    var li = alive.concat(dead).map(function (p) {
      var st = (!p.alive && p.dr) ? t('died.' + p.dp, { n: p.dr }) : '';
      var deadtag = p.alive ? '' : '<span class="deadtag">' + esc(t('dead.badge')) + '</span>';
      return '<li class="' + (p.alive ? '' : 'dead') + (T.prevIds[p.id] ? '' : ' new') + '">' + M.avatar(p) + '<span class="nm">' + esc(p.name) + '</span>' +
        (p.role ? M.roleTag(p.role) : '') + deadtag + (st ? '<span class="st">' + esc(st) + '</span>' : '') + '</li>';
    }).join('');
    return '<ul class="tv-grid' + (compact ? ' compact' : '') + '" style="--cols:' + cols + ';--fs:' + fs + 'em">' + li + '</ul>';
  }

  function voteHTML(s) {
    var v = s.vote; if (!v) return '';
    var title = v.yn ? t('vote.h.yn', { name: M.nameOf(s, v.cands[0]) }) : t(v.open ? 'tv.voting' : 'vote.result');
    var html = '<div class="tv-vote"><h2>' + esc(title) + '</h2>';
    if (v.open) {
      html += '<p class="hint">' + esc(t(v.pub ? 'vote.pub' : 'vote.sec')) + '</p>';
      if (!v.auto && !v.yn) html += '<div class="cands">' + v.cands.map(function (id) { return '<span>' + esc(M.nameOf(s, id)) + '</span>'; }).join('') + '</div>';
      html += meter(v.voted, v.total, t('vote.progress', { n: v.voted, t: v.total }));
    } else {
      // 결과: 표를 받은 후보를 많은 순서로, 화면에 들어갈 만큼만
      var view = { players: s.players, vote: { yn: v.yn, skip: v.skip, cands: v.cands, tally: v.tally, ballots: v.ballots, voted: v.voted } };
      if (!v.yn) {
        var ids = v.cands.concat(v.skip ? ['none'] : []).filter(function (id) { return v.auto ? (v.tally[id] || 0) > 0 : true; });
        ids.sort(function (a, b) { return (v.tally[b] || 0) - (v.tally[a] || 0); });
        ids = ids.slice(0, 6);
        view.vote.cands = ids.filter(function (id) { return id !== 'none'; });
        view.vote.skip = ids.indexOf('none') >= 0;
      }
      html += M.voteBars(view);
      if (v.auto) html += '<p class="result-line">' + esc(v.exec ? t('vote.exec', { name: M.nameOf(s, v.exec) }) : t('vote.noexec')) + '</p>';
    }
    return html + '</div>';
  }

  function castHTML(s) {
    var n = s.players.length, cols = n <= 10 ? 5 : (n <= 18 ? 6 : (n <= 28 ? 7 : 9));
    var win = s.winner, order = { mafia: 0, police: 1, doctor: 2, vigilante: 3, lover: 4, citizen: 5 };
    var list = s.players.slice().sort(function (a, b) { return (order[a.role] || 0) - (order[b.role] || 0); });
    return '<div class="tv-cast" style="--cols:' + cols + '">' + list.map(function (p) {
      var won = win && (win === 'mafia' ? p.role === 'mafia' : (win === 'lover' ? p.role === 'lover' : p.role !== 'mafia'));
      return '<figure class="' + (won ? 'won' : '') + (p.alive ? '' : ' dead') + '" data-role="' + (p.role || 'citizen') + '" style="background-image:url(' + M.art(p.role || 'citizen') + ')"><figcaption><b>' + esc(p.name) + '</b><span>' + esc(t('role.' + (p.role || 'citizen'))) + '</span></figcaption></figure>';
    }).join('') + '</div>';
  }

  function rightHTML(s) {
    if (s.status === 'ended') return castHTML(s);
    var alive = s.players.filter(function (p) { return p.alive; }).length, dead = s.players.length - alive, html = '';
    if (s.status === 'lobby') {
      html += '<div class="tv-count"><span>' + esc(s.players.length ? t('tv.joined', { n: s.players.length }) : t('tv.waiting')) + '</span></div>' + gridHTML(s, false);
    } else {
      html += '<div class="tv-count"><span>' + esc(t('tv.alive')) + '<b>' + alive + '</b></span><span>' + esc(t('tv.dead')) + '<b>' + dead + '</b></span></div>';
      var vh = s.status === 'ended' ? '' : voteHTML(s);
      html += vh + gridHTML(s, !!vh);
    }
    return html;
  }

  function footHTML(s) {
    var c = s.comp, parts = [];
    if (c) {
      parts = M.ROLES.filter(function (k) { return c[k] > 0; }).map(function (k) { return '<span>' + esc(t('role.' + k)) + ' <b>' + c[k] + '</b></span>'; });
      if (c.citizen < 0) parts.push('<span class="warn">' + esc(t('comp.short', { n: -c.citizen })) + '</span>');
    }
    var cap = (c && s.compAt && parts.length) ? '<span class="cap">' + esc(s.compAt.live ? t('comp.live') : t('comp.asof', { r: s.compAt.r, n: s.compAt.next })) + '</span>' : '';
    /* 공개된 유언은 대시보드 아래쪽에 계속 남긴다 (최근 2개) */
    var ws = (s.wills || []).slice(-2).map(function (w) { return '<p><b>' + esc(w.n) + '</b>' + esc(w.t) + '</p>'; }).join('');
    return '<div class="comp">' + cap + parts.join('') + '</div>' + (ws ? '<div class="tv-wills"><span>' + esc(t('will.h')) + '</span><div>' + ws + '</div></div>' : '<span></span>');
  }

  function flashNext() {
    if (T.flashing || !T.flashQ.length) return;
    T.flashing = true;
    var el = $('#flash');
    el.querySelector('p').textContent = T.flashQ.shift();
    el.classList.add('show');
    setTimeout(function () { el.classList.remove('show'); setTimeout(function () { T.flashing = false; flashNext(); }, 600); }, 4200);
  }

  function render() {
    var s = T.s; if (!s) return;
    M.setPhase(s);
    M.scene(s); M.voteSound(s);
    M.syncAvatars(s, function () { $('#t-right').__html = null; render(); });
    M.TVSTATE = s;
    M.story(s, true);
    M.deaths(s, '', true);
    M.wills(s, true);
    M.patch($('#t-left'), leftHTML(s));
    M.patch($('#t-right'), rightHTML(s));
    M.patch($('#t-foot'), footHTML(s));
    T.game = s.game;
    T.prevIds = {}; s.players.forEach(function (p) { T.prevIds[p.id] = 1; });
  }

  var P = M.poller(function () {
    return M.api('poll', { v: T.v }).then(function (r) { if (r.same) return; T.v = r.v; T.s = r.s; render(); }, function (e) {
      if (!T.s) $('#t-left').innerHTML = '<p class="sub">' + esc(M.errText(e)) + '</p>';
      throw e;
    });
  }, function () { return 2000; });

  var idleTimer = null;
  function wake() { document.body.classList.remove('idle'); clearTimeout(idleTimer); idleTimer = setTimeout(function () { document.body.classList.add('idle'); }, 3500); }
  ['mousemove', 'pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, wake); });
  wake();
  $('#full').addEventListener('click', function () {
    var d = document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen().catch(function () {});
  });

  M.initLang(function () { ['#t-left', '#t-right', '#t-foot'].forEach(function (q) { $(q).__html = null; }); render(); });
  M.initSound();

  /* ── 배경음악 (대시보드 전용): music/bgm1~3.mp3 가운데 있는 것만 차례로 튼다. 🎵 로 켜고 끈다. ── */
  (function () {
    var btn = $('#bgm'), nextBtn = $('#bgmnext'), LS = M.LS, tracks = [], idx = 0, audio = null, unlocked = false, started = false;
    var on = LS.get('bgm') !== '0', BASE_VOL = 0.32, LOW_VOL = 0.09, vol = 0;
    function paint() {
      btn.textContent = on ? '🎵' : '🔇♪'; btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', M.t(on ? 'bgm.on' : 'bgm.off')); btn.title = M.t(on ? (unlocked ? 'bgm.on' : 'bgm.tap') : 'bgm.off');
      nextBtn.hidden = !(on && tracks.length > 1);
    }
    function play(i) {
      if (!tracks.length) return;
      idx = (i + tracks.length) % tracks.length;
      if (!audio) { audio = new Audio(); audio.preload = 'auto'; audio.addEventListener('ended', function () { play(idx + 1); }); audio.addEventListener('error', function () { if (tracks.length > 1) { tracks.splice(idx, 1); play(idx); } }); }
      audio.src = tracks[idx]; audio.volume = vol; started = true;
      var p = audio.play(); if (p && p.catch) p.catch(function () { started = false; });
    }
    function sync() {
      if (!tracks.length) return;
      var ended = false;   // 게임이 끝난 화면에서도 계속 튼다
      if (on && unlocked && !ended && !started) play(idx);
      if (audio && (!on || ended) && !audio.paused && vol < 0.02) { audio.pause(); started = false; }
      if (audio && on && !ended && started && audio.paused && unlocked) { var p = audio.play(); if (p && p.catch) p.catch(function () {}); }
    }
    /* 이야기 낭독·사망 알림 중에는 소리를 낮추고, 켜고 끌 때는 서서히 바꾼다 */
    setInterval(function () {
      var ended = false;   // 게임이 끝난 화면에서도 계속 튼다
      var want = (!on || ended) ? 0 : (M.busy() ? LOW_VOL : BASE_VOL);
      vol += Math.max(-0.03, Math.min(0.03, want - vol));
      if (audio) { try { audio.volume = Math.max(0, Math.min(1, vol)); } catch (e) {} }
      sync();
    }, 120);
    btn.addEventListener('click', function () { on = !on; LS.set('bgm', on ? null : '0'); unlocked = true; paint(); sync(); });
    nextBtn.addEventListener('click', function () { unlocked = true; play(idx + 1); });
    document.addEventListener('pointerdown', function () { if (!unlocked) { unlocked = true; paint(); sync(); } }, true);
    /* 폴더에 실제로 있는 곡만 목록에 넣는다 */
    var names = ['bgm1.mp3', 'bgm2.mp3', 'bgm3.mp3', 'bgm4.mp3', 'bgm5.mp3'], left = names.length, found = {};
    names.forEach(function (n) {
      var url = '../music/' + n;
      fetch(url, { method: 'HEAD', cache: 'no-cache' }).then(function (r) { if (r.ok) found[n] = url; }).catch(function () {}).then(function () {
        if (--left) return;
        tracks = names.filter(function (k) { return found[k]; }).map(function (k) { return found[k]; });
        if (!tracks.length) return;
        idx = Math.floor(Math.random() * tracks.length);
        btn.hidden = false; paint(); sync();
      });
    });
  })();
  P.start();
})();
