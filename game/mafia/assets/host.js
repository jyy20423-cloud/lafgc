/* 리프트 마피아 · 진행자 화면 */
(function () {
  'use strict';
  var M = window.M, t = M.t, esc = M.esc, $ = M.$, LS = M.LS;
  var SPECIAL = ['mafia', 'police', 'doctor', 'vigilante', 'lover'];
  var OPTS = ['reveal', 'mafiaKnow', 'allChat', 'story', 'deadSee', 'lastWords', 'autoPub', 'loverDie'];
  var H = { token: LS.get('host') || '', v: '', s: null, draft: {}, draftGame: -1, vc: {}, vpub: true, endOpen: false, optsOpen: false, busy: false };

  try { var d0 = JSON.parse(LS.get('draft') || 'null'); if (d0) { H.draft = d0.map || {}; H.draftGame = d0.game; } } catch (e) {}
  function saveDraft() { LS.set('draft', JSON.stringify({ game: H.s ? H.s.game : -1, map: H.draft })); }

  function showLogin(msg) {
    H.token = ''; LS.set('host', null); H.s = null; H.v = '';
    $('#console').hidden = true; $('#login').hidden = false; $('#logout').hidden = true;
    $('#l-err').textContent = msg || ''; $('#l-active').hidden = true; $('#l-btn').hidden = false;
    M.setPhase(null);
  }

  function apply(r) {
    if (r.same) return;
    H.v = r.v; H.s = r.s;
    Object.keys(cq).forEach(function (k) { if (k === 'dayLimit' || k === 'nightLimit') H.s[k] = cq[k]; else if (H.s.counts[k] != null) H.s.counts[k] = cq[k]; });
    if (H.draftGame !== H.s.game) { H.draft = {}; H.draftGame = H.s.game; saveDraft(); }
    render();
  }
  function poll() {
    if (!H.token) return Promise.resolve();
    var at = seq;
    return M.api('hostPoll', { token: H.token, v: H.v }).then(function (r) { if (at === seq && !pending) apply(r); }, function (e) {
      if (e.code === 'SESSION') { showLogin(M.errText(e)); return; }
      throw e;
    });
  }
  var P = M.poller(poll, function () { return 2300; });

  /* 누른 순서대로 줄 세워 보낸다. 다녀오는 동안 오래된 응답이 화면을 되돌리지 못하게 한다 */
  var seq = 0, pending = 0, chain = Promise.resolve();
  function op(name, data) {
    var body = { token: H.token, op: name };
    Object.keys(data || {}).forEach(function (k) { body[k] = data[k]; });
    seq++; pending++; H.busy = true;
    var go = function () { return M.api('host', body); };
    var res = chain.then(go, go).then(function (r) { pending--; seq++; H.busy = pending > 0; if (!pending) apply(r); return r; }, function (e) {
      pending--; seq++; H.busy = pending > 0;
      if (e.code === 'SESSION') showLogin(M.errText(e)); else { M.toast(M.errText(e)); H.v = ''; P.now(); }
      throw e;
    });
    chain = res.catch(function () {});
    return res;
  }
  function unmark() { Array.prototype.forEach.call(document.querySelectorAll('.wait'), function (x) { x.classList.remove('wait'); }); }
  var ONCE = { next: 1, prev: 1, force: 1, start: 1, newgame: 1, openvote: 1, closevote: 1, clearvote: 1, end: 1, reset: 1, kick: 1 };
  function run(name, data) { return op(name, data).then(unmark, unmark); }
  function mark(b) { if (b && b.classList) b.classList.add('wait'); }

  /* 인원 버튼을 빠르게 눌러도 마지막 값이 꼭 저장되도록 모아서 보낸다 */
  var cq = {}, cqTimer = null;
  function queueCfg(key, val) { cq[key] = val; clearTimeout(cqTimer); cqTimer = setTimeout(flushCfg, 350); }
  function flushCfg() {
    var keys = Object.keys(cq);
    if (!keys.length) return;
    var k = keys[0], v = cq[k];
    delete cq[k];
    op('cfg', { key: k, value: v }).then(flushCfg, flushCfg);
  }

  /* ── 계산 ── */
  function pubAlive(p) { return p.alive || p.pend; }
  function partnerOf(s, p) { return s.players.filter(function (o) { return o.id !== p.id && o.role === 'lover' && o.pair === p.pair; })[0]; }
  function draftCounts(s) {
    var c = { mafia: 0, police: 0, doctor: 0, vigilante: 0, lover: 0 }, pairs = {};
    s.players.forEach(function (p) {
      var v = H.draft[p.id] || '', role = v.split(':')[0];
      if (c[role] != null) c[role]++;
      if (role === 'lover') { var k = v.split(':')[1] || '1'; pairs[k] = (pairs[k] || 0) + 1; }
    });
    var sum = SPECIAL.reduce(function (a, k) { return a + c[k]; }, 0);
    return { c: c, pairs: pairs, sum: sum };
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

  /* ── 그리기 ── */
  function heroHTML(s) {
    var tl = M.taleOf(s), html = '<div class="hero"><div class="orb"><i></i></div><p class="when">' + esc(tl.when) + '</p><h1 class="tale">' + esc(tl.tale) + '</h1>';
    if (s.status === 'playing' && s.intro) {
      var ia = s.players.filter(function (p) { return p.alive; });
      html += '<p class="sub">' + esc(t('h.intro')) + '</p><div class="statline"><span>' + esc(t('intro.progress', { n: ia.filter(function (p) { return p.ready; }).length, t: ia.length })) + '</span></div>';
      html += '<div style="margin-top:18px"><button type="button" class="btn' + (s.mode === 'auto' ? ' ghost' : '') + '" data-act="next">' + esc(t('h.next.first')) + '</button></div>';
    } else if (s.status === 'playing') {
      html += M.timerHTML(s);
      var news = M.newsOf(s); if (news) html += '<p class="news">' + esc(news) + '</p>';
      html += M.hintLatest(s);
      if (s.mode === 'auto') {
        var al = s.players.filter(function (p) { return p.alive; });
        html += '<p class="sub">' + esc(t('h.secret')) + '</p><div class="statline"><span>' + esc(t('ready.progress', { n: al.filter(function (p) { return p.ready; }).length, t: al.length })) + '</span></div>';
        html += '<div class="btn-row" style="margin-top:18px"><button type="button" class="btn ghost" data-act="force">' + esc(t('h.force')) + '</button></div>';
      } else {
        var m = 0, o = 0;
        s.players.forEach(function (p) { if (p.alive) { if (p.role === 'mafia') m++; else o++; } });
        var win = m === 0 ? t('h.win.citizen') : (m >= o ? t('h.win.mafia') : '');
        html += '<div class="statline"><span>' + esc(t('h.alive.stat', { m: m, o: o })) + '</span>' + (win ? '<span class="hl">' + esc(win) + '</span>' : '') + '</div>';
        html += '<div style="margin-top:18px"><button type="button" class="btn" data-act="next">' + esc(s.phase === 'night' ? t('h.next.day') : t('h.next.night', { n: s.round + 1 })) + '</button>' +
          (s.round > 1 || s.phase === 'day' ? '<p style="text-align:center"><button type="button" class="linkbtn" data-act="prev">' + esc(t('h.prev')) + '</button></p>' : '') + '</div>';
      }
    } else if (s.status === 'ended') {
      html += '<p class="sub">' + esc(t('sub.end')) + '</p>';
    }
    return html + '</div>';
  }

  function modeHTML(s) {
    if (s.status !== 'lobby') return '';
    var auto = s.mode === 'auto';
    return '<section class="panel"><div class="setrow stack"><div class="lbl">' + esc(t('h.mode')) + '<small>' + esc(t(auto ? 'h.mode.auto.d' : 'h.mode.host.d')) + '</small></div>' +
      '<div class="seg" role="group"><button type="button" data-act="mode" data-id="host" aria-pressed="' + (!auto) + '">' + esc(t('h.mode.host')) + '</button><button type="button" data-act="mode" data-id="auto" aria-pressed="' + auto + '">' + esc(t('h.mode.auto')) + '</button></div></div></section>';
  }
  function setupHTML(s) {
    if (s.status !== 'lobby') return '';
    var auto = s.mode === 'auto', n = s.players.length, sum = SPECIAL.reduce(function (a, k) { return a + s.counts[k]; }, 0), cit = n - sum;
    var html = '';
    html += '<section class="panel"><h2>' + esc(t('h.counts')) + '</h2>';
    SPECIAL.forEach(function (k) {
      html += '<div class="setrow"><div class="lbl">' + M.roleTag(k) + (k === 'lover' ? ' <small style="display:inline">' + esc(t('h.lover.note')) + '</small>' : '') + '</div>' +
        '<div class="stepper"><button type="button" data-act="dec" data-id="' + k + '" aria-label="-"' + (s.counts[k] <= 0 ? ' disabled' : '') + '>−</button><output>' + s.counts[k] + '</output><button type="button" data-act="inc" data-id="' + k + '" aria-label="+">+</button></div></div>';
    });
    html += '<div class="setrow"><div class="lbl">' + esc(t('h.citizen')) + '<small>' + esc(t('h.players.total', { n: n })) + '</small></div><div class="stepper"><output' + (cit < 0 ? ' style="color:var(--danger)"' : '') + '>' + cit + '</output></div></div>';
    if (cit < 0) html += '<p class="err">' + esc(t('comp.short', { n: -cit })) + '</p>';
    return html + '</section>';
  }

  function roleSelect(s, p) {
    var pairs = Math.max(Math.floor((s.counts.lover || 0) / 2), 0), cur = H.draft[p.id] || '';
    var curPair = cur.indexOf('lover:') === 0 ? parseInt(cur.split(':')[1], 10) : 0;
    pairs = Math.max(pairs, curPair);
    var o = '<option value="">' + esc(t('role.citizen')) + '</option>';
    ['mafia', 'police', 'doctor', 'vigilante'].forEach(function (k) { o += '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + esc(t('role.' + k)) + '</option>'; });
    for (var i = 1; i <= pairs; i++) o += '<option value="lover:' + i + '"' + (cur === 'lover:' + i ? ' selected' : '') + '>' + esc(pairs > 1 ? t('h.pairN', { n: i }) : t('role.lover')) + '</option>';
    return '<select class="sel" data-role-for="' + p.id + '" aria-label="' + esc(p.name) + '">' + o + '</select>';
  }

  function playersHTML(s) {
    var n = s.players.length, auto = s.mode === 'auto';
    var alive = s.players.filter(pubAlive).length;
    var head = '<section class="sect"><h2>' + esc(t('players.h')) + '<span>' + esc(s.status === 'lobby' ? t('players.count', { n: n }) : t('players.alive', { a: alive, d: n - alive })) + '</span></h2>';
    var rows = s.players.map(function (p) {
      var dot = '<span class="dot' + (p.dev ? '' : ' off') + '" title="' + esc(p.dev ? '' : t('h.dev.none')) + '"></span>';
      var name = M.avatar(p) + '<span class="nm">' + esc(p.name) + '</span>';
      var right = '';
      if (s.status === 'lobby') {
        right = (auto ? '' : roleSelect(s, p)) + '<button type="button" class="iconbtn" data-act="kick" data-id="' + p.id + '" aria-label="remove">×</button>';
        return '<div class="hrow">' + dot + name + '<span class="sp">' + right + '</span></div>';
      }
      var tag = p.role ? M.roleTag(p.role, p.pair && s.players.filter(function (x) { return x.role === 'lover'; }).length > 2 ? ' ' + p.pair : '') : '';
      var meta = '';
      if (!p.alive && p.pend) meta = t('h.pending');
      else if (!p.alive && p.dr) meta = t('died.' + p.dp, { n: p.dr });
      else if (auto && s.status === 'playing') meta = t(p.ready ? 'h.ready' : 'h.notready');
      if (s.status === 'playing') {
        if (auto) right = p.alive ? '<button type="button" class="btn xs ghost" data-act="drop" data-id="' + p.id + '">' + esc(t('h.drop')) + '</button>' : '';
        else right = p.alive ? '<button type="button" class="btn xs danger" data-act="kill" data-id="' + p.id + '">' + esc(t('h.kill')) + '</button>' : '<button type="button" class="btn xs ghost" data-act="revive" data-id="' + p.id + '">' + esc(t('h.revive')) + '</button>';
        right += '<button type="button" class="iconbtn" data-act="reopen" data-id="' + p.id + '" title="' + esc(t('h.reopen')) + '" aria-label="' + esc(t('h.reopen')) + '">↻</button>';
      }
      return '<div class="hrow' + (p.alive ? '' : ' dead') + '">' + dot + name + tag + (meta ? '<span class="meta">' + esc(meta) + '</span>' : '') + '<span class="sp">' + right + '</span></div>';
    }).join('');
    return head + '<div class="panel" style="margin-top:12px;padding-top:8px;padding-bottom:8px">' + (rows || '<p class="hint" style="padding:10px 0">' + esc(t('tv.waiting')) + '</p>') + '</div></section>';
  }

  function startHTML(s) {
    if (s.status !== 'lobby') return '';
    var html = '<section class="panel"><h2>' + esc(t('h.assign')) + '</h2>';
    if (s.mode === 'auto') {
      html += '<p class="hint">' + esc(t('h.assign.auto')) + '</p>';
    } else {
      var dc = draftCounts(s), n = s.players.length;
      html += '<p class="hint">' + esc(t('h.assign.hint')) + '</p><div class="statline">' + SPECIAL.filter(function (k) { return s.counts[k] > 0 || dc.c[k] > 0; }).map(function (k) {
        return '<span' + (dc.c[k] !== s.counts[k] ? ' class="hl"' : '') + '>' + esc(t('h.need', { role: t('role.' + k), a: dc.c[k], b: s.counts[k] })) + '</span>';
      }).join('') + '<span>' + esc(t('role.citizen')) + ' ' + (n - dc.sum) + '</span></div>';
      html += '<div class="btn-row" style="margin-top:14px"><button type="button" class="btn ghost sm" data-act="random">' + esc(t('h.random')) + '</button><button type="button" class="btn ghost sm" data-act="cleardraft">' + esc(t('h.clear')) + '</button></div>';
    }
    return html + '<div style="margin-top:14px"><button type="button" class="btn" data-act="start"' + (s.players.length < 3 ? ' disabled' : '') + '>' + esc(t('h.start')) + '</button>' +
      (s.players.length < 3 ? '<p class="progress">' + esc(t('e.FEW')) + '</p>' : '') + '</div></section>';
  }

  function voteHTML(s) {
    var v = s.vote, html;
    if (s.status === 'playing' && s.intro) return '';
    if (s.status !== 'playing' || s.mode === 'auto') {
      if (!v || s.status === 'lobby') return '';
      if (v.open) return '<section class="panel"><h2>' + esc(t('h.vote.live')) + '</h2><p class="progress">' + esc(t('vote.progress', { n: v.voted, t: v.total })) + '</p></section>';
      return '<section class="panel"><h2>' + esc(t('vote.result')) + '</h2>' + M.voteBars(s) +
        (v.auto ? '<p class="result-line">' + esc(v.exec ? t('vote.exec', { name: M.nameOf(s, v.exec) }) : t('vote.noexec')) + '</p>' : '') + '</section>';
    }
    if (!v) {
      var cands = s.players.filter(pubAlive);
      var picked = cands.filter(function (p) { return H.vc[p.id]; }).length;
      html = '<section class="panel"><h2>' + esc(t('h.vote.h')) + '</h2><p class="hint">' + esc(t('h.vote.hint')) + '</p><div class="chips">' +
        cands.map(function (p) { return '<button type="button" class="chip" data-act="vc" data-id="' + p.id + '" aria-pressed="' + (!!H.vc[p.id]) + '">' + esc(p.name) + '</button>'; }).join('') + '</div>' +
        '<div class="btn-row" style="margin-top:12px;justify-content:flex-start"><button type="button" class="btn xs ghost" style="flex:none" data-act="vcall">' + esc(t('h.vote.all')) + '</button><button type="button" class="btn xs ghost" style="flex:none" data-act="vcnone">' + esc(t('h.vote.none')) + '</button></div>' +
        '<div class="setrow" style="margin-top:14px;border-top:1px solid var(--line)"><div class="lbl">' + esc(t('h.vote.kind')) + '<small>' + esc(t(H.vpub ? 'h.vote.pub.d' : 'h.vote.sec.d')) + '</small></div>' +
        '<div class="seg" role="group"><button type="button" data-act="vpub" data-id="1" aria-pressed="' + H.vpub + '">' + esc(t('h.vote.pub')) + '</button><button type="button" data-act="vpub" data-id="0" aria-pressed="' + (!H.vpub) + '">' + esc(t('h.vote.sec')) + '</button></div></div>' +
        '<div style="margin-top:12px"><button type="button" class="btn" data-act="openvote"' + (picked ? '' : ' disabled') + '>' + esc(t('h.vote.open')) + '</button></div></section>';
      return html;
    }
    var title = v.yn ? t('vote.h.yn', { name: M.nameOf(s, v.cands[0]) }) : t(v.open ? 'h.vote.live' : 'vote.result');
    html = '<section class="panel"><h2>' + esc(title) + '</h2><p class="hint">' + esc(t(v.pub ? 'vote.pub' : 'vote.sec')) + '</p>' + M.voteBars(s);
    if (v.open) {
      var waiting = s.players.filter(function (p) { return pubAlive(p) && v.done.indexOf(p.id) < 0; }).map(function (p) { return p.name; });
      html += '<p class="progress">' + esc(t('vote.progress', { n: v.voted, t: v.total })) + (waiting.length ? '<br>' + esc(t('h.vote.waiting', { names: M.list(waiting) })) : '') + '</p>' +
        '<div style="margin-top:12px"><button type="button" class="btn" data-act="closevote">' + esc(t('h.vote.close')) + '</button></div>';
    } else {
      var tops = [];
      if (v.yn) { if ((v.tally.yes || 0) > (v.tally.no || 0)) tops = [v.cands[0]]; }
      else { var max = 0; v.cands.forEach(function (id) { if (v.tally[id] > max) max = v.tally[id]; }); if (max > 0) tops = v.cands.filter(function (id) { return v.tally[id] === max; }); }
      var btns = tops.map(function (id) { var p = s.players.filter(function (x) { return x.id === id; })[0]; return p && p.alive ? '<button type="button" class="btn danger sm" data-act="kill" data-id="' + id + '">' + esc(p.name) + ' ' + esc(t('h.kill')) + '</button>' : ''; }).join('');
      html += '<div class="btn-row" style="margin-top:14px">' + btns + '<button type="button" class="btn ghost sm" data-act="clearvote">' + esc(t('h.vote.clear')) + '</button></div>';
    }
    return html + '</section>';
  }

  function endHTML(s) {
    if (s.status === 'playing') {
      if (!H.endOpen) return '<div style="margin-top:22px"><button type="button" class="btn ghost" data-act="endopen">' + esc(t('h.end')) + '</button></div>';
      var hasLover = s.players.some(function (p) { return p.role === 'lover'; });
      return '<section class="panel"><h2>' + esc(t('h.end.h')) + '</h2><div class="opts">' +
        '<button type="button" class="btn" data-act="end" data-id="citizen">' + esc(t('h.end.citizen')) + '</button>' +
        '<button type="button" class="btn danger" data-act="end" data-id="mafia">' + esc(t('h.end.mafia')) + '</button>' +
        (hasLover ? '<button type="button" class="btn ghost" data-act="end" data-id="lover">' + esc(t('h.end.lover')) + '</button>' : '') +
        '<button type="button" class="btn ghost" data-act="end" data-id="">' + esc(t('h.end.none')) + '</button>' +
        '<button type="button" class="linkbtn" data-act="endopen">' + esc(t('cancel')) + '</button></div></section>';
    }
    if (s.status === 'ended') return '<div class="opts" style="margin-top:22px"><button type="button" class="btn" data-act="newgame">' + esc(t('h.new')) + '</button><button type="button" class="btn ghost" data-act="reset">' + esc(t('h.reset')) + '</button></div>';
    return s.players.length ? '<p style="text-align:center;margin-top:10px"><button type="button" class="linkbtn" data-act="reset">' + esc(t('h.reset')) + '</button></p>' : '';
  }

  function linksHTML() {
    var player = new URL('../', location.href).href, tv = new URL('../tv/', location.href).href;
    function row(label, url) { return '<div class="linkrow"><div><b>' + esc(label) + '</b></div><button type="button" class="btn sm ghost" style="width:auto" data-act="copy" data-id="' + esc(url) + '">' + esc(t('h.copy.addr')) + '</button></div>'; }
    return '<section class="panel"><h2>' + esc(t('h.links')) + '</h2>' + row(t('h.link.player'), player) + row(t('h.link.tv'), tv) + '</section>';
  }

  function optsHTML(s) {
    return '<details class="panel" id="optsbox"' + (H.optsOpen ? ' open' : '') + '><summary>' + esc(t('h.opts')) + '</summary>' +
      '<div class="setrow"><div class="lbl">' + esc(t('h.opt.dayLimit')) + '<small>' + esc(t('h.opt.dayLimit.note')) + '</small></div>' +
      '<div class="stepper"><button type="button" data-act="tdec" aria-label="-"' + (!(s.dayLimit > 0) ? ' disabled' : '') + '>−</button><output style="min-width:3.4em">' + esc(s.dayLimit > 0 ? t('h.min', { n: s.dayLimit }) : t('h.nolimit')) + '</output><button type="button" data-act="tinc" aria-label="+"' + (s.dayLimit >= 60 ? ' disabled' : '') + '>+</button></div></div>' +
      '<div class="setrow"><div class="lbl">' + esc(t('h.opt.nightLimit')) + '<small>' + esc(t('h.opt.nightLimit.note')) + '</small></div>' +
      '<div class="stepper"><button type="button" data-act="ndec" aria-label="-"' + (!(s.nightLimit > 0) ? ' disabled' : '') + '>−</button><output style="min-width:3.4em">' + esc(s.nightLimit > 0 ? t('h.min', { n: s.nightLimit }) : t('h.nolimit')) + '</output><button type="button" data-act="ninc" aria-label="+"' + (s.nightLimit >= 30 ? ' disabled' : '') + '>+</button></div></div>' +
      '<div class="setrow stack"><div class="lbl">' + esc(t('h.comp')) + '<small>' + esc(t('h.comp.note')) + '</small></div><div class="seg" role="group">' +
      ['off', 'every3', 'on'].map(function (k) { return '<button type="button" data-act="comp" data-id="' + k + '" aria-pressed="' + (s.comp === k) + '">' + esc(t('h.comp.' + k)) + '</button>'; }).join('') + '</div></div>' +
      '<div class="setrow stack"><div class="lbl">' + esc(t('h.hint')) + '<small>' + esc(t('h.hint.note')) + '</small></div><div class="seg" role="group">' +
      ['off', 'alt', 'daily'].map(function (k) { return '<button type="button" data-act="hintmode" data-id="' + k + '" aria-pressed="' + (s.hint === k) + '">' + esc(t('h.hint.' + k)) + '</button>'; }).join('') + '</div></div>' +
      OPTS.map(function (k) {
      return '<div class="setrow"><div class="lbl">' + esc(t('h.opt.' + k)) + (k === 'story' ? '<small>' + esc(t(s.storyKey ? 'h.story.ai' : 'h.story.noai')) + '</small>' : '') + '</div><label class="switch"><input type="checkbox" data-opt="' + k + '"' + (s.opts[k] ? ' checked' : '') + ' aria-label="' + esc(t('h.opt.' + k)) + '"><i></i></label></div>';
    }).join('') + '</details>';
  }

  function render() {
    var s = H.s;
    if (!s) return;
    $('#login').hidden = true; $('#console').hidden = false; $('#logout').hidden = false;
    M.setPhase(s);
    M.scene(s); M.voteSound(s); M.story(s, false); M.deaths(s, '', false); M.wills(s, false);
    M.syncAvatars(s, function () { $('#c-players').__html = null; render(); });
    if (s.status !== 'playing') H.endOpen = false;
    if (H.lastStatus !== s.status) { H.lastStatus = s.status; H.optsOpen = s.status === 'lobby'; }   // 대기실에서는 옵션을 펼쳐 둔다
    M.patch($('#c-hero'), heroHTML(s));
    M.patch($('#c-mode'), modeHTML(s));
    M.patch($('#c-setup'), setupHTML(s));
    M.patch($('#c-vote'), voteHTML(s));
    M.patch($('#c-players'), playersHTML(s));
    $('#addform').hidden = s.status !== 'lobby';
    M.patch($('#c-start'), startHTML(s));
    M.patch($('#c-end'), endHTML(s));
    M.patch($('#c-links'), linksHTML());
    if (M.patch($('#c-opts'), optsHTML(s))) {
      var box = $('#optsbox'); if (box) box.addEventListener('toggle', function () { H.optsOpen = box.open; });
    }
  }

  /* ── 누르기 ── */
  function startGame() {
    var s = H.s;
    if (s.mode === 'auto') return run('start', {});
    var dc = draftCounts(s), bad = Object.keys(dc.pairs).some(function (k) { return dc.pairs[k] !== 2; });
    if (bad) return M.toast(t('e.PAIR'));
    var want = SPECIAL.reduce(function (a, k) { return a + s.counts[k]; }, 0);
    if (dc.sum === 0 && want > 0) { if (window.confirm(t('h.start.none'))) run('start', { random: true }); return; }
    var mismatch = SPECIAL.some(function (k) { return dc.c[k] !== s.counts[k]; });
    if (mismatch && !window.confirm(t('h.start.mismatch'))) return;
    var roles = {};
    s.players.forEach(function (p) { var v = H.draft[p.id] || ''; if (v) roles[p.id] = { role: v.split(':')[0], pair: parseInt(v.split(':')[1] || '0', 10) || 0 }; });
    run('start', { roles: roles });
  }

  function randomDraft() {
    var s = H.s, bag = [], sum = 0;
    SPECIAL.forEach(function (k) { sum += s.counts[k]; for (var i = 0; i < s.counts[k]; i++) bag.push(k); });
    if (s.counts.lover % 2) return M.toast(t('e.PAIR'));
    if (sum > s.players.length) return M.toast(t('e.TOO_MANY'));
    while (bag.length < s.players.length) bag.push('');
    shuffle(bag);
    var lv = 0; H.draft = {};
    s.players.forEach(function (p, i) { var r = bag[i]; if (r === 'lover') { r = 'lover:' + (Math.floor(lv / 2) + 1); lv++; } if (r) H.draft[p.id] = r; });
    saveDraft(); $('#c-players').__html = null; render();
  }

  function copy(text) {
    var done = function () { M.toast(t('copied')); };
    /* 주소는 화면에 보여 주지 않는다. 복사가 막힌 브라우저에서는 보이지 않는 칸으로 복사한다 */
    var old = function () {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove(); M.toast(t(ok ? 'copied' : 'copy.fail'));
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, old); else old();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act]');
    if (!b || b.disabled || !H.s) return;
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), s = H.s;
    var p = id ? s.players.filter(function (x) { return x.id === id; })[0] : null;
    /* 한 번만 가야 하는 동작은 다녀오는 동안 다시 눌러도 겹치지 않게 한다 */
    if (pending && ONCE[act]) return;
    setTimeout(function () { if (!pending) unmark(); }, 0);
    switch (act) {
      case 'mode': if (s.mode !== id) { s.mode = id; if (!H.chatSet) s.opts.allChat = id === 'auto'; render(); run('cfg', { key: 'mode', value: id }); } break;
      case 'inc': case 'dec':
        var step = id === 'lover' ? 2 : 1, val = Math.max(0, s.counts[id] + (act === 'inc' ? step : -step));
        s.counts[id] = val; render();
        queueCfg(id, val); break;
      case 'hintmode': if (s.hint !== id) { s.hint = id; render(); run('cfg', { key: 'hintMode', value: id }); } break;
      case 'comp': if (s.comp !== id) { s.comp = id; render(); run('cfg', { key: 'compMode', value: id }); } break;
      case 'ninc': case 'ndec':
        var nl = Math.max(0, Math.min(30, (s.nightLimit || 0) + (act === 'ninc' ? 1 : -1)));
        s.nightLimit = nl; render(); queueCfg('nightLimit', nl); break;
      case 'tinc': case 'tdec':
        var lim = Math.max(0, Math.min(60, (s.dayLimit || 0) + (act === 'tinc' ? 1 : -1)));
        s.dayLimit = lim; render(); queueCfg('dayLimit', lim); break;
      case 'kick': if (p && window.confirm(t('h.remove.q', { name: p.name }))) { delete H.draft[id]; saveDraft(); run('kick', { pid: id }); } break;
      case 'random': randomDraft(); break;
      case 'cleardraft': H.draft = {}; saveDraft(); $('#c-players').__html = null; render(); break;
      case 'start': mark(b); startGame(); break;
      case 'next':
        if (s.status === 'playing' && s.intro) { s.intro = false; render(); }
        else if (s.mode !== 'auto' && s.status === 'playing') { if (s.phase === 'night') s.phase = 'day'; else { s.phase = 'night'; s.round++; } delete s.left; render(); }
        else mark(b);
        run('next', {}); break;
      case 'prev': mark(b); run('prev', {}); break;
      case 'force': if (window.confirm(t('h.force.q'))) run('next', {}); break;
      case 'kill':
        if (!p) break;
        var ids = [id], mate = p.role === 'lover' ? partnerOf(s, p) : null;
        if (mate && mate.alive && window.confirm(t('h.kill.lover', { name: p.name, mate: mate.name }))) ids.push(mate.id);
        s.players.forEach(function (x) { if (ids.indexOf(x.id) >= 0) { x.alive = false; if (s.phase === 'night') x.pend = true; } }); render();
        run('alive', { pids: ids, alive: false }); break;
      case 'revive': if (p) { p.alive = true; p.pend = false; render(); } run('alive', { pids: [id], alive: true }); break;
      case 'drop': if (p && window.confirm(t('h.drop.q', { name: p.name }))) run('alive', { pids: [id], alive: false }); break;
      case 'reopen': if (p) op('reopen', { pid: id }).then(function () { M.toast(t('h.reopen.done', { name: p.name })); }, function () {}); break;
      case 'vc': H.vc[id] = !H.vc[id]; render(); break;
      case 'vcall': s.players.filter(pubAlive).forEach(function (x) { H.vc[x.id] = true; }); render(); break;
      case 'vcnone': H.vc = {}; render(); break;
      case 'vpub': H.vpub = id === '1'; render(); break;
      case 'openvote':
        var cands = s.players.filter(function (x) { return pubAlive(x) && H.vc[x.id]; }).map(function (x) { return x.id; });
        mark(b); op('openVote', { cands: cands, pub: H.vpub }).then(function () { H.vc = {}; }, function () {}); break;
      case 'closevote': mark(b); run('closeVote', {}); break;
      case 'clearvote': mark(b); run('clearVote', {}); break;
      case 'endopen': H.endOpen = !H.endOpen; render(); break;
      case 'end': H.endOpen = false; run('end', { winner: id || '' }); break;
      case 'newgame': mark(b); run('newGame', {}); break;
      case 'reset': if (window.confirm(t('h.reset.q'))) { H.draft = {}; saveDraft(); run('resetAll', {}); } break;
      case 'copy': copy(id); break;
    }
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.matches && el.matches('select[data-role-for]')) {
      var pid = el.getAttribute('data-role-for');
      if (el.value) H.draft[pid] = el.value; else delete H.draft[pid];
      saveDraft(); $('#c-players').__html = null; render();
    } else if (el.matches && el.matches('input[data-opt]')) {
      if (H.s && H.s.opts) H.s.opts[el.getAttribute('data-opt')] = el.checked;
      if (el.getAttribute('data-opt') === 'allChat') H.chatSet = true;
      run('cfg', { key: el.getAttribute('data-opt'), value: el.checked });
    }
  });

  $('#addform').addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = $('#addname'), name = inp.value.trim();
    if (!name) return;
    op('add', { name: name }).then(function () { inp.value = ''; inp.focus(); }, function () {});
  });

  function login(force) {
    var pw = $('#pw').value, err = $('#l-err'), btn = $('#l-btn');
    err.textContent = '';
    if (!pw) { $('#pw').focus(); return; }
    btn.disabled = true;
    M.api('hostLogin', { pw: pw, force: !!force }).then(function (r) {
      btn.disabled = false; $('#pw').value = '';
      H.token = r.token; LS.set('host', r.token); H.v = '';
      $('#l-active').hidden = true; btn.hidden = false;
      P.now();
    }, function (e) {
      btn.disabled = false;
      if (e.code === 'ACTIVE') { err.textContent = t('h.active.q'); $('#l-active').hidden = false; btn.hidden = true; }
      else err.textContent = M.errText(e);
    });
  }
  $('#loginform').addEventListener('submit', function (e) { e.preventDefault(); login(false); });
  $('#l-force').addEventListener('click', function () { login(true); });
  $('#l-cancel').addEventListener('click', function () { $('#l-active').hidden = true; $('#l-btn').hidden = false; $('#l-err').textContent = ''; });
  $('#logout').addEventListener('click', function () {
    var tk = H.token; showLogin('');
    if (tk) M.api('hostLogout', { token: tk }).catch(function () {});
  });

  M.initLang(function () {
    ['#c-hero', '#c-setup', '#c-vote', '#c-players', '#c-start', '#c-end', '#c-links', '#c-opts'].forEach(function (q) { var el = $(q); if (el) el.__html = null; });
    render();
  });
  M.initSound();
  if (H.token) P.start(); else showLogin('');
})();
