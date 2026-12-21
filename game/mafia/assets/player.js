/* 리프트 마피아 · 플레이어 화면 */
(function () {
  'use strict';
  var M = window.M, t = M.t, esc = M.esc, $ = M.$, LS = M.LS;
  var S = { pid: LS.get('pid') || '', key: LS.get('key') || '', v: '', pub: null, me: null, sel: '', selVote: 0, nsel: '', busy: false, idle: 0, kicked: false, takeover: false, booted: false };
  var installEvt = null;
  var EMOJI = ['🦊', '🐻', '🐼', '🐯', '🦁', '🐸', '🐵', '🐧', '🦉', '🐰', '🐱', '🐶', '🦄', '🐲', '🌙', '⭐', '🔥', '🎩', '🕶️', '🎭', '👑', '🍀', '🎲'];
  var AVS = { emoji: LS.get('av') || '', photo: LS.get('photo') || '' };
  var seen = {};

  function drawPick() {
    var h = EMOJI.map(function (e) { return '<button type="button" data-av="' + e + '" aria-pressed="' + (!AVS.photo && AVS.emoji === e) + '">' + e + '</button>'; }).join('');
    h += '<button type="button" class="photo" data-av="photo" aria-pressed="' + (!!AVS.photo) + '"' + (AVS.photo ? ' style="background-image:url(' + AVS.photo + ')"' : '') + '>' + (AVS.photo ? '' : esc(t('av.photo'))) + '</button>';
    M.patch($('#avpick'), h);
  }
  function shrink(file, cb) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var out = '', sizes = [[96, 0.7], [80, 0.6], [64, 0.5]];
      for (var i = 0; i < sizes.length; i++) {
        var z = sizes[i][0], c = document.createElement('canvas'); c.width = z; c.height = z;
        var m = Math.min(img.width, img.height);
        c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, z, z);
        out = c.toDataURL('image/jpeg', sizes[i][1]);
        if (out.length <= 8600) break;
      }
      URL.revokeObjectURL(url); cb(out.length <= 8600 ? out : '');
    };
    img.onerror = function () { URL.revokeObjectURL(url); cb(''); };
    img.src = url;
  }
  function sendAvatar() {
    if (!S.pid) return;
    var body = { pid: S.pid, key: S.key };
    if (AVS.photo) body.photo = AVS.photo; else body.emoji = AVS.emoji;
    M.api('avatar', body).then(function () { P.now(); }, function (e) { M.toast(M.errText(e)); });
  }

  function saveCreds(pid, key, name) { S.pid = pid; S.key = key; LS.set('pid', pid); LS.set('key', key); if (name) LS.set('name', name); }
  function clearCreds() { S.pid = ''; S.key = ''; LS.set('pid', null); LS.set('key', null); }

  function apply(r) {
    if (r.same) { S.idle++; return; }
    S.idle = 0; S.v = r.v; S.pub = r.s; S.me = r.me || null;
    if (r.gone) { clearCreds(); S.kicked = true; }
    render();
  }
  /* 누른 것이 서버에 다녀오는 동안에는 오래된 응답이 화면을 되돌리지 못하게 한다 */
  var seq = 0, pending = 0, chain = Promise.resolve();
  function poll() {
    var at = seq;
    return M.api('poll', { pid: S.pid, key: S.key, v: S.v }).then(function (r) { if (at === seq && !pending) apply(r); }, function (e) {
      if (!S.booted) { $('#boot').textContent = M.errText(e); }
      throw e;
    });
  }
  var P = M.poller(poll, function () {
    var s = S.pub;
    if (!s) return 2500;
    if ((s.vote && s.vote.open) || (s.mode === 'auto' && s.status === 'playing')) return 2200;
    return S.idle > 30 ? 5000 : 3200;
  });

  function send(action, data) {
    var body = { pid: S.pid, key: S.key };
    Object.keys(data || {}).forEach(function (k) { body[k] = data[k]; });
    seq++; pending++;
    var go = function () { return M.api(action, body); };
    var res = chain.then(go, go).then(function (r) { pending--; seq++; if (r.s && !pending) apply(r); return r; }, function (e) {
      pending--; seq++; M.toast(M.errText(e)); S.v = '';
      Array.prototype.forEach.call(document.querySelectorAll('.wait'), function (x) { x.classList.remove('wait'); x.disabled = false; });
      P.now(); throw e;
    });
    chain = res.catch(function () {});
    return res;
  }

  /* ── 그리기 ── */
  function heroHTML(s) {
    var tl = M.taleOf(s), sub, me = S.me;
    if (s.status === 'lobby') sub = t('sub.lobby');
    else if (s.status === 'ended') sub = t('sub.end');
    else if (s.intro) sub = t('sub.intro');
    else sub = t('sub.' + s.phase + '.' + (s.mode === 'auto' ? 'auto' : 'host'));
    var news = (s.status === 'playing' && !s.intro) ? M.newsOf(s) : '';
    var mine = (me && s.status === 'playing' && !me.alive) ? '<p class="mine"><b>' + esc(t('dead.badge')) + '</b>' + esc(t('dead.bar')) + '</p>' : '';
    return '<div class="hero"><div class="orb"><i></i></div><p class="when">' + esc(tl.when) + '</p><h1 class="tale">' + esc(tl.tale) + '</h1>' + M.timerHTML(s) +
      (news ? '<p class="news">' + esc(news) + '</p>' : '') + M.hintLatest(s) + '<p class="sub">' + esc(sub) + '</p>' + mine + '</div>';
  }

  function roleHTML(s) {
    var me = S.me;
    var back = '<span class="rc-face rc-back"><span class="seal"><i></i></span><span class="rc-hint">' + esc(t(me.role ? 'card.hint' : 'card.wait')) + '</span></span>';
    if (!me.role) return '<div class="rolecard"><span class="rc-inner">' + back + '</span></div>';
    var extra = '';
    if (me.role === 'mafia') extra = me.mates && me.mates.length ? t('card.mates', { names: M.list(me.mates) }) : (s.mode === 'auto' ? t('card.alone') : '');
    if (me.role === 'lover' && me.partner) extra = t('card.partner', { name: me.partner });
    if (me.role !== 'mafia' && me.role !== 'lover' && me.mates && me.mates.length) extra = t('card.team', { names: M.list(me.mates) });
    return '<button type="button" class="rolecard" id="rolecard" data-role="' + me.role + '" aria-label="' + esc(t('card.aria')) + '"><span class="rc-inner">' + back +
      '<span class="rc-face rc-front" style="background-image:url(' + M.art(me.role) + ')"><span class="rc-plate">' + M.icon(me.role) + '<strong>' + esc(t('role.' + me.role)) + '</strong><span class="desc">' + esc(t('desc.' + me.role)) + '</span>' +
      (extra ? '<span class="extra">' + esc(extra) + '</span>' : '') + '</span><span class="rc-shine"></span></span></span></button>';
  }

  function optRow(act, id, label, checked, disabled, cls, tag) {
    return '<button type="button" class="opt' + (cls ? ' ' + cls : '') + '" role="radio" aria-checked="' + (checked ? 'true' : 'false') + '" data-act="' + act + '" data-id="' + esc(id) + '"' + (disabled ? ' disabled' : '') + '>' +
      '<span class="mark"></span><span>' + esc(label) + '</span>' + (tag ? '<span class="tag">' + esc(tag) + '</span>' : '') + '</button>';
  }

  function nightHTML(s) {
    var me = S.me, a = me.act, html = '';
    if (a && s.status === 'playing' && s.phase === 'night') {
      var sel = (a.kind === 'inv' && !a.team) ? (a.pick || S.nsel) : a.pick;
      html += '<section class="panel"><h2>' + esc(t('night.h')) + '</h2><p class="hint">' + esc(t('night.' + a.kind + (a.team ? '.team' : ''))) + '</p><div class="opts" role="radiogroup">';
      html += a.targets.map(function (id) { return optRow('night', id, M.nameOf(s, id), sel === id, a.locked, '', id === me.id ? t('me') : ''); }).join('');
      if (a.kind === 'shoot') html += optRow('night', 'skip', t('night.skip'), sel === 'skip', false, 'plain');
      html += '</div>';
      if (a.kind === 'inv') {
        if (a.locked) {
          var last = (me.inv || []).filter(function (x) { return x.r === s.round; }).pop();
          if (last) html += '<p class="result-line ' + (last.m ? 'bad' : 'ok') + '">' + esc(t(last.m ? 'inv.yes' : 'inv.no', { name: last.n })) + '</p>';
        } else if (a.team) {
          if (a.pick) html += '<p class="progress">' + esc(t('night.inv.wait')) + '</p>';
        } else {
          html += '<div class="after-opts"><button type="button" class="btn" data-act="inv"' + (S.nsel ? '' : ' disabled') + '>' +
            esc(S.nsel ? t('night.inv.btn', { name: M.nameOf(s, S.nsel) }) : t('night.inv.pick')) + '</button></div>';
        }
      } else if (a.pick) {
        html += '<p class="progress">' + esc(t('night.saved')) + '</p>';
      }
      if (a.picks && a.picks.length) {
        html += '<p class="picks">' + a.picks.map(function (p) {
          return esc(p.g ? t('night.matepick', { name: p.n, target: M.nameOf(s, p.g) }) : t('night.matepick.none', { name: p.n }));
        }).join('<br>') + '</p>';
      }
      html += '</section>';
    }
    if (me.inv && me.inv.length && !(a && a.kind === 'inv' && me.inv.length === 1 && me.inv[0].r === s.round && s.phase === 'night' && s.status === 'playing')) {
      html += '<section class="panel"><h2>' + esc(t('inv.h')) + '</h2>' + me.inv.map(function (x) {
        return '<div class="hrow"><span class="meta">' + esc(t('when.night', { n: x.r })) + '</span><span>' + esc(t(x.m ? 'inv.yes' : 'inv.no', { name: x.n })) + '</span></div>';
      }).join('') + '</section>';
    }
    return html;
  }

  function voteHTML(s) {
    var v = s.vote, me = S.me;
    if (!v) return '';
    var title = v.yn ? t('vote.h.yn', { name: M.nameOf(s, v.cands[0]) }) : t(v.open ? 'vote.h' : 'vote.result');
    var html = '<section class="panel"><h2>' + esc(title) + '</h2>';
    if (!v.open) {
      html += M.voteBars(s);
      if (v.auto) html += '<p class="result-line">' + esc(v.exec ? t('vote.exec', { name: M.nameOf(s, v.exec) }) : t('vote.noexec')) + '</p>';
      return html + '</section>';
    }
    html += '<p class="hint">' + esc(t(v.pub ? 'vote.pub' : 'vote.sec')) + '</p>';
    var can = me.alive && s.status === 'playing';
    var my = me.vote || '', sel = (S.selVote === v.id && S.sel) ? S.sel : '';
    var shown = sel || my;
    var ch = M.voteChoices(s);
    if (can) {
      html += '<div class="opts" role="radiogroup">' + ch.map(function (c) { return optRow('pick', c.id, c.label, shown === c.id, false, c.plain ? 'plain' : ''); }).join('') + '</div>';
      var pending = sel && sel !== my;
      if (pending || !my) {
        var c0 = ch.filter(function (c) { return c.id === sel; })[0];
        var label = !sel ? t('vote.pick') : (my ? t('vote.change') : ((v.yn || (c0 && c0.plain)) ? t('vote.cast.plain') : t('vote.cast', { name: c0 ? c0.label : '' })));
        html += '<div class="after-opts"><button type="button" class="btn" data-act="cast"' + (sel ? '' : ' disabled') + '>' + esc(label) + '</button></div>';
      } else {
        html += '<p class="result-line ok">' + esc(t('vote.done')) + '</p>';
      }
    } else {
      html += '<p class="result-line">' + esc(t('vote.dead')) + '</p>';
    }
    html += '<p class="progress">' + esc(t('vote.progress', { n: v.voted, t: v.total })) + '</p>';
    return html + '</section>';
  }

  function chatHTML() {
    var c = S.me.chat || [];
    if (!c.length) return '<p class="hint">' + esc(t('chat.empty')) + '</p>';
    return c.map(function (m) { return '<div class="msg' + (m.me ? ' me' : '') + '">' + (m.me ? '' : '<b>' + esc(m.n) + '</b>') + esc(m.t) + '</div>'; }).join('');
  }

  function compHTML(s) { return M.compRows(s); }

  function rosterHTML(s) {
    var me = S.me, alive = s.players.filter(function (p) { return p.alive; }), dead = s.players.filter(function (p) { return !p.alive; });
    var count = s.status === 'lobby' ? t('players.count', { n: s.players.length }) : t('players.alive', { a: alive.length, d: dead.length });
    var gr = (me && me.ghost && me.ghost.roles) || {};       // 죽은 사람에게만: 모든 역할
    var li = alive.concat(dead).map(function (p) {
      var st = '', fresh = !seen[p.id]; seen[p.id] = 1;
      var deadtag = p.alive ? '' : '<span class="deadtag">' + esc(t('dead.badge')) + '</span>';
      if (!p.alive && p.dr) st = t('died.' + p.dp, { n: p.dr });
      else if (me && p.id === me.id) st = t('me');
      return '<li class="' + (p.alive ? '' : 'dead') + (me && p.id === me.id ? ' me' : '') + (fresh && S.rostered ? ' new' : '') + '">' + M.avatar(p) + '<span class="nm">' + esc(p.name) + '</span>' +
        ((p.role || gr[p.id]) ? M.roleTag(p.role || gr[p.id]) : '') + deadtag +
        (st ? '<span class="st">' + esc(st) + '</span>' : '') + '</li>';
    }).join('');
    return '<section class="sect"><h2>' + esc(t('players.h')) + '<span>' + esc(count) + '</span></h2>' + compHTML(s) + '<ul class="roster">' + li + '</ul></section>';
  }

  /* 유언: 죽은 뒤 한 번만 */
  function willHTML(s) {
    var w = S.me && S.me.will; if (!w || s.status !== 'playing') return '';
    if (w.can) return '<section class="panel willbox"><h2>' + esc(t('will.h')) + '</h2><p class="hint">' + esc(t('will.ask')) + '</p>' +
      '<textarea class="input" id="willin" maxlength="100" rows="3" placeholder="' + esc(t('will.ph')) + '">' + esc(S.willDraft || '') + '</textarea>' +
      '<div class="row2"><button type="button" class="btn ghost" data-act="willskip">' + esc(t('will.skip')) + '</button><button type="button" class="btn" data-act="willsend">' + esc(t('will.send')) + '</button></div></section>';
    return '<section class="panel willbox"><h2>' + esc(t('will.h')) + '</h2>' + (w.t ? '<p class="willtext">' + esc(w.t) + '</p>' : '') +
      '<p class="hint">' + esc(t(!w.t ? 'will.none' : (w.out ? 'will.out' : 'will.wait'))) + '</p></section>';
  }
  /* 죽은 사람의 관전 화면: 오늘 밤 누가 누구를 골랐는지 */
  function ghostHTML(s) {
    var me = S.me; if (!me || s.status !== 'playing') return '';
    if (!me.ghost) return '';
    var g = me.ghost, body = '';
    if (g.acts) body = g.acts.length ? g.acts.map(function (a) {
      return '<div class="hrow"><span>' + M.roleTag(a.role) + ' <b>' + esc(a.n) + '</b></span><span class="meta">' + esc(t('ghost.k.' + a.k)) + ' → ' + esc(a.skip ? t('ghost.skip') : a.t) + '</span></div>';
    }).join('') : '<p class="hint">' + esc(t('ghost.none')) + '</p>';
    return '<section class="panel ghostbox"><h2>' + esc(t(g.acts ? 'ghost.h' : 'ghost.h.day')) + '</h2><p class="hint">' + esc(t('ghost.note')) + '</p>' + body + '</section>';
  }

  function dockHTML(s) {
    var me = S.me;
    if ((s.mode !== 'auto' && !s.intro) || s.status !== 'playing' || me.ready === undefined || !s.ready) return '';
    var dis = !me.ready && !me.canReady;
    var wait = '';
    if (s.ready.wait && s.ready.wait.length && s.ready.wait.length <= 4) wait = '<br>' + esc(t('ready.wait', { names: M.list(s.ready.wait.map(function (id) { return M.nameOf(s, id); })) }));
    return '<div class="dock"><button type="button" class="btn' + (me.ready ? ' on' : '') + '" data-act="ready"' + (dis ? ' disabled' : '') + '>' + esc(me.ready ? t(s.intro ? 'ready.intro.on' : 'ready.on') : t(s.intro ? 'ready.intro' : 'ready.' + s.phase)) + '</button>' +
      '<p class="progress">' + (dis ? esc(t('ready.first.' + s.phase)) + ' ' : '') + esc(t(s.intro ? 'intro.progress' : 'ready.progress', { n: s.ready.n, t: s.ready.total })) + wait + '</p></div>';
  }

  function installHTML() {
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone;
    if (standalone) return '';
    var ua = navigator.userAgent || '';
    var ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var android = /android/i.test(ua);
    if (!ios && !android && !installEvt) return '';
    var body = installEvt ? '<button type="button" class="btn ghost sm" data-act="install">' + esc(t('install.btn')) + '</button>' : '<div>' + t(ios ? 'install.ios' : 'install.android') + '</div>';
    return '<div class="install"><b>' + esc(t('install.h')) + '</b>' + body + '</div>';
  }

  function footHTML(s) {
    if (s.status !== 'lobby') return '';
    return installHTML() + '<p style="text-align:center;margin-top:14px"><button type="button" class="linkbtn" data-act="leave">' + esc(t('leave')) + '</button></p>';
  }

  function render() {
    var s = S.pub;
    if (!s) return;
    S.booted = true; $('#boot').hidden = true;
    M.setPhase(s);
    syncAsk();
    M.scene(s);
    M.story(s, false);
    M.deaths(s, S.me ? S.me.id : '', false);
    document.body.classList.toggle('im-dead', !!(S.me && s.status === 'playing' && !S.me.alive));
    M.syncAvatars(s, function () { $('#roster').__html = null; render(); });
    var joined = !!S.me;
    $('#join').hidden = joined; $('#game').hidden = !joined;
    if (!joined) {
      $('#j-when').textContent = M.taleOf(s).when;
      $('#j-count').textContent = s.status === 'lobby' ? (s.players.length ? t('join.count', { n: s.players.length }) : t('join.count0')) : t('join.started');
      if (S.kicked) { $('#j-err').textContent = t('join.kicked'); S.kicked = false; }
      M.patch($('#install-a'), installHTML());
      return;
    }
    if (s.vote && S.selVote !== s.vote.id) { S.sel = ''; S.selVote = s.vote.id; }
    if (!(S.me.act && S.me.act.kind === 'inv' && !S.me.act.locked)) S.nsel = '';
    M.patch($('#hero'), heroHTML(s));
    if (M.patch($('#role'), roleHTML(s))) { bindCard(); var rc = $('#rolecard'); if (rc && S.dealt !== s.game) { S.dealt = s.game; rc.classList.add('deal'); } }
    M.patch($('#night'), nightHTML(s));
    var wi = $('#willin'); if (wi) S.willDraft = wi.value;            // 화면이 다시 그려져도 쓰던 글을 지키고
    if (!(wi && document.activeElement === wi)) M.patch($('#will'), willHTML(s));   // 쓰는 중에는 입력 칸을 건드리지 않는다
    M.patch($('#ghost'), ghostHTML(s));
    M.patch($('#hints'), M.hintList(s));
    M.patch($('#wills'), M.willList(s));
    M.wills(s, false);
    M.patch($('#vote'), voteHTML(s));
    // 비밀 대화: 역할이 드러나지 않도록 모두에게 같은 모양으로 보이고, 기본은 닫혀 있다
    var inGame = s.status === 'playing';
    $('#chatbox').hidden = !inGame;
    if (inGame) {
      var has = !!S.me.chat, msgs = S.me.chat || [], lastId = msgs.length ? msgs[msgs.length - 1].i : 0;
      if (S.chatGame !== s.game) { S.chatGame = s.game; S.chatSeen = 0; S.chatOpen = false; }
      if (S.chatOpen) S.chatSeen = lastId;
      $('#chatbody').hidden = !S.chatOpen;
      $('#chatcaret').textContent = S.chatOpen ? '−' : '+';
      $('#chattoggle').setAttribute('aria-expanded', S.chatOpen ? 'true' : 'false');
      $('#chatdot').hidden = !(has && !S.chatOpen && lastId > (S.chatSeen || 0) && !msgs[msgs.length - 1].me);
      if (S.chatOpen) {
        var others = (S.me.mates && S.me.mates.length) ? S.me.mates : (S.me.partner ? [S.me.partner] : []);
        $('#chathint').textContent = has ? t('chat.with', { names: M.list(others) }) : t('chat.none');
        $('#chatlog').hidden = !has;
        $('#chatform').hidden = !(has && S.me.canChat);
        if (has && M.patch($('#chatlog'), chatHTML())) { var cl = $('#chatlog'); cl.scrollTop = cl.scrollHeight; }
      }
    }
    // 전체 대화: 진행자가 켰을 때만 보인다
    var pub = S.me.pub, hasPub = !!pub;
    $('#pubbox').hidden = !hasPub;
    if (hasPub) {
      var pl = pub.length ? pub[pub.length - 1].i : 0;
      if (S.pubGame !== s.game) { S.pubGame = s.game; S.pubSeen = 0; }
      if (S.pubOpen) S.pubSeen = pl;
      $('#pubbody').hidden = !S.pubOpen;
      $('#pubcaret').textContent = S.pubOpen ? '−' : '+';
      $('#pubtoggle').setAttribute('aria-expanded', S.pubOpen ? 'true' : 'false');
      $('#pubdot').hidden = !(!S.pubOpen && pl > (S.pubSeen || 0) && !pub[pub.length - 1].me);
      if (S.pubOpen) {
        $('#pubhint').textContent = S.me.canPub ? t('pub.on') : t(S.me.pubWhy === 'dead' ? 'pub.dead' : 'pub.night');
        $('#pubform').hidden = !S.me.canPub;
        var ph = pub.length ? pub.map(function (m) { return '<div class="msg' + (m.me ? ' me' : '') + '">' + (m.me ? '' : '<b>' + esc(m.n) + '</b>') + esc(m.t) + '</div>'; }).join('') : '<p class="hint">' + esc(t('chat.empty')) + '</p>';
        if (M.patch($('#publog'), ph)) { var pg = $('#publog'); pg.scrollTop = pg.scrollHeight; }
      }
    }
    // 사망자 대화: 죽은 사람에게만
    var dc = S.me.dchat, hasDead = !!dc && s.status === 'playing';
    $('#deadbox').hidden = !hasDead;
    if (hasDead) {
      var dl = dc.length ? dc[dc.length - 1].i : 0;
      if (S.deadGame !== s.game) { S.deadGame = s.game; S.deadSeen = 0; }
      if (S.deadOpen) S.deadSeen = dl;
      $('#deadbody').hidden = !S.deadOpen;
      $('#deadcaret').textContent = S.deadOpen ? '−' : '+';
      $('#deadtoggle').setAttribute('aria-expanded', S.deadOpen ? 'true' : 'false');
      $('#deaddot').hidden = !(!S.deadOpen && dl > (S.deadSeen || 0) && !dc[dc.length - 1].me);
      if (S.deadOpen) {
        var dh = dc.length ? dc.map(function (m) { return '<div class="msg' + (m.me ? ' me' : '') + '">' + (m.me ? '' : '<b>' + esc(m.n) + '</b>') + esc(m.t) + '</div>'; }).join('') : '<p class="hint">' + esc(t('chat.empty')) + '</p>';
        if (M.patch($('#deadlog'), dh)) { var dg = $('#deadlog'); dg.scrollTop = dg.scrollHeight; }
      }
    }
    M.patch($('#roster'), rosterHTML(s)); S.rostered = true;
    M.patch($('#foot'), footHTML(s));
    M.patch($('#dock'), dockHTML(s));
  }

  function bindCard() {
    var c = $('#rolecard'); if (!c) return;
    var on = function () { if (!c.classList.contains('peek')) M.sfx('flip'); c.classList.add('peek'); }, off = function () { c.classList.remove('peek'); };
    var tilt = function (e) { var r = c.getBoundingClientRect(); c.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 22).toFixed(1) + 'deg'); c.style.setProperty('--rx', ((.5 - (e.clientY - r.top) / r.height) * 16).toFixed(1) + 'deg'); c.style.setProperty('--sx', ((e.clientX - r.left) / r.width * 100).toFixed(0) + '%'); };
    c.addEventListener('pointermove', tilt); c.addEventListener('pointerdown', tilt);
    c.addEventListener('pointerdown', on); c.addEventListener('pointerup', off); c.addEventListener('pointercancel', off); c.addEventListener('pointerleave', off);
    c.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); on(); } });
    c.addEventListener('keyup', off); c.addEventListener('blur', off);
    c.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  /* ── 고른 뒤 바로 묻기: 이번 낮/밤을 끝내는 데 동의할까요? ── */
  function setReady(on) {
    var s = S.pub, me = S.me; if (!s || !me || !!me.ready === on) return;
    me.ready = on;
    if (s.ready) s.ready.n = Math.max(0, Math.min(s.ready.total, s.ready.n + (on ? 1 : -1)));
    render(); send('ready', { on: on }).catch(function () {});
  }
  function closeAsk() { var el = $('#endask'); if (el) el.remove(); }
  function askEnd() {
    var s = S.pub, me = S.me;
    if (!s || !me || s.mode !== 'auto' || s.intro || s.status !== 'playing' || !s.ready || me.ready === undefined || me.ready) return;
    closeAsk();
    var ph = s.phase === 'night' ? 'night' : 'day', el = document.createElement('div');
    el.id = 'endask'; el.className = 'ask'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('data-phase', ph + ':' + s.round);
    el.innerHTML = '<div class="ask-card"><h3>' + esc(t('ask.' + ph)) + '</h3><p>' + esc(t('ask.note')) + '</p>' +
      '<button type="button" class="btn nofit" data-act="askyes">' + esc(t('ready.' + ph)) + '</button>' +
      '<button type="button" class="btn ghost nofit" data-act="askno">' + esc(t('ask.no')) + '</button></div>';
    document.body.appendChild(el);
    var y = el.querySelector('[data-act="askyes"]'); if (y) y.focus();
  }
  /* 물어보는 사이에 낮/밤이 넘어갔거나 내가 빠졌으면 창을 닫는다 */
  function syncAsk() {
    var el = $('#endask'); if (!el) return;
    var s = S.pub, me = S.me;
    if (!s || !me || s.status !== 'playing' || !s.ready || me.ready === undefined || me.ready || el.getAttribute('data-phase') !== (s.phase === 'night' ? 'night' : 'day') + ':' + s.round) closeAsk();
  }

  /* ── 누르기 ── */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    var act = b.getAttribute('data-act'), id = b.getAttribute('data-id'), s = S.pub, me = S.me;
    if (act === 'askyes') { closeAsk(); setReady(true); return; }
    if (act === 'askno') { closeAsk(); return; }
    if (act === 'install') { if (installEvt) { installEvt.prompt(); installEvt = null; render(); } return; }
    if (!s || !me) return;
    if (act === 'pick') { S.sel = id; S.selVote = s.vote ? s.vote.id : 0; render(); }
    else if (act === 'cast') { if (S.sel) { var ch = S.sel; me.vote = ch; S.sel = ''; render(); send('vote', { choice: ch }).catch(function () {}); me.canReady = true; askEnd(); } }
    else if (act === 'night') {
      if (me.act && me.act.kind === 'inv' && !me.act.team) { S.nsel = id; render(); }
      else { if (me.act) { me.act.pick = id; me.canReady = true; render(); } send('act', { target: id }).catch(function () {}); if (me.act) askEnd(); }
    }
    else if (act === 'willsend' || act === 'willskip') {
      var wi = $('#willin'), text = act === 'willsend' ? (wi ? wi.value.trim() : '') : '';
      if (act === 'willsend' && !text) { if (wi) wi.focus(); return; }
      if (wi) wi.blur();
      S.willDraft = ''; me.will = { sent: true, t: text, out: false }; render();      // 누른 즉시 반영
      send('will', { text: text }).catch(function () {});
    }
    else if (act === 'inv') { if (S.nsel) { b.disabled = true; b.classList.add('wait'); send('act', { target: S.nsel }).catch(function () {}); } }
    else if (act === 'ready') { setReady(!me.ready); }
    else if (act === 'leave') {
      if (window.confirm(t('leave.q'))) send('leave', {}).then(function () { clearCreds(); S.v = ''; S.me = null; P.now(); }, function () {});
    }
  });

  $('#chattoggle').addEventListener('click', function () { S.chatOpen = !S.chatOpen; render(); if (S.chatOpen) { var cl = $('#chatlog'); cl.scrollTop = cl.scrollHeight; } });
  $('#chatform').addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = $('#chatin'), text = inp.value.trim();
    if (!text) return;
    inp.value = '';
    send('chat', { text: text }).catch(function () { inp.value = text; });
  });

  $('#pubtoggle').addEventListener('click', function () { S.pubOpen = !S.pubOpen; render(); if (S.pubOpen) { var pg = $('#publog'); pg.scrollTop = pg.scrollHeight; } });
  $('#pubform').addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = $('#pubin'), text = inp.value.trim();
    if (!text || !S.me) return;
    inp.value = '';
    /* 보낸 말은 바로 화면에 올린다 */
    if (S.me.pub) { S.me.pub.push({ i: (S.me.pub.length ? S.me.pub[S.me.pub.length - 1].i : 0) + 0.5, n: S.me.name, t: text, me: true }); render(); }
    send('chat', { text: text, to: 'all' }).catch(function () { inp.value = text; });
  });

  $('#deadtoggle').addEventListener('click', function () { S.deadOpen = !S.deadOpen; render(); if (S.deadOpen) { var dg = $('#deadlog'); dg.scrollTop = dg.scrollHeight; } });
  $('#deadform').addEventListener('submit', function (e) {
    e.preventDefault();
    var inp = $('#deadin'), text = inp.value.trim();
    if (!text || !S.me) return;
    inp.value = '';
    if (S.me.dchat) { S.me.dchat.push({ i: (S.me.dchat.length ? S.me.dchat[S.me.dchat.length - 1].i : 0) + 0.5, n: S.me.name, t: text, me: true }); render(); }
    send('chat', { text: text, to: 'dead' }).catch(function () { inp.value = text; });
  });

  function doJoin() {
    var inp = $('#name'), name = inp.value.replace(/\s+/g, ' ').trim(), err = $('#j-err'), btn = $('#j-btn');
    err.textContent = '';
    if (!name) { err.textContent = t('e.NAME'); inp.focus(); return; }
    btn.disabled = true;
    M.api('join', { name: name, pid: S.pid, key: S.key, takeover: S.takeover, av: AVS.photo ? '' : AVS.emoji }).then(function (r) {
      btn.disabled = false; S.takeover = false; $('#j-taken').hidden = true; btn.hidden = false;
      saveCreds(r.pid, r.key, name); S.v = ''; P.now();
      if (AVS.photo || AVS.emoji) sendAvatar();
    }, function (e) {
      btn.disabled = false; S.takeover = false;
      if (e.code === 'NAME_TAKEN') { err.textContent = t('join.taken.q'); $('#j-taken').hidden = false; btn.hidden = true; }
      else err.textContent = M.errText(e);
    });
  }
  $('#joinform').addEventListener('submit', function (e) { e.preventDefault(); doJoin(); });
  $('#j-yes').addEventListener('click', function () { S.takeover = true; doJoin(); });
  $('#j-no').addEventListener('click', function () { $('#j-taken').hidden = true; $('#j-btn').hidden = false; $('#j-err').textContent = ''; $('#name').focus(); $('#name').select(); });
  $('#name').addEventListener('input', function () { if (!$('#j-taken').hidden) { $('#j-taken').hidden = true; $('#j-btn').hidden = false; $('#j-err').textContent = ''; } });
  $('#name').value = LS.get('name') || '';
  $('#avpick').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-av]'); if (!b) return;
    var v = b.getAttribute('data-av');
    if (v === 'photo') { $('#avfile').click(); return; }
    AVS.emoji = v; AVS.photo = ''; LS.set('av', v); LS.set('photo', null); drawPick();
  });
  $('#avfile').addEventListener('change', function () {
    var f = this.files && this.files[0]; this.value = '';
    if (!f) return;
    shrink(f, function (d) { if (!d) { M.toast(t('e.BAD_PHOTO')); return; } AVS.photo = d; LS.set('photo', d); drawPick(); });
  });
  drawPick();

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; render(); });

  M.initLang(function () {
    $('#avpick').__html = null; drawPick();
    ['#hero', '#role', '#night', '#vote', '#chatlog', '#roster', '#foot', '#dock', '#install-a'].forEach(function (q) { var el = $(q); if (el) el.__html = null; });
    render();
  });
  M.initSound(['flip']);
  P.start();
})();
