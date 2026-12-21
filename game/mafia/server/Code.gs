/**
 * 리프트 마피아 (LIFT Mafia) · Google Apps Script 서버
 *
 * 이 스크립트는 구글 시트에 붙어서 동작합니다. 화면(플레이어·진행자·대시보드)은
 * GitHub Pages(game/mafia)에 있고, 이 스크립트는 그 화면들이 부르는 서버 역할만 합니다.
 *
 * 처음 한 번만:
 *   1) setup 함수를 실행 (시트가 자동으로 만들어집니다)
 *   2) 배포 > 새 배포 > 웹 앱 (실행: 나, 액세스 권한: 모든 사용자)
 *
 * @OnlyCurrentDoc
 */

var SH = { SET: '설정', PLAYERS: '참가자', LOG: '기록', VOTES: '투표', LINKS: '링크' };
var SPECIAL = ['mafia', 'police', 'doctor', 'vigilante', 'lover'];
var ALL_ROLES = SPECIAL.concat(['citizen']);
var ROLE_KO = { mafia: '마피아', police: '경찰', doctor: '의사', vigilante: '비질란테', lover: '러버', citizen: '시민' };
var PHASE_KO = { night: '밤', day: '낮' };
var WIN_KO = { mafia: '마피아 승리', citizen: '시민 승리', lover: '러버 승리', '': '승패 없음' };
var SITE_URL = 'https://jyy20423-cloud.github.io/lafgc/game/mafia/';
var CHUNK = 2400;            // 속성 한 칸에 나눠 담는 글자 수
var HOST_ACTIVE_MS = 20000;  // 이 시간 안에 응답이 있으면 "진행자 접속 중"으로 봄
var MAX_PLAYERS = 120;
var CFG_TTL = 15;            // 설정 시트를 다시 읽는 간격(초)
var ST_TTL = 21600;

/* ───────────── 웹앱 입구 ───────────── */

function doGet(e) {
  return out_({ ok: true, app: 'LIFT Mafia', time: new Date().toISOString() });
}

function doPost(e) {
  var q;
  try { q = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (err) { return out_({ ok: false, err: 'BAD_REQUEST' }); }
  try { return out_(route_(q)); }
  catch (err) {
    return out_({ ok: false, err: (err && err.code) || 'SERVER', msg: String((err && err.message) || err) });
  }
}

function route_(q) {
  switch (q.a) {
    case 'ping': return { ok: true, t: Date.now() };
    case 'poll': return poll_(q);
    case 'join': return join_(q);
    case 'leave': return leave_(q);
    case 'vote': return vote_(q);
    case 'act': return act_(q);
    case 'ready': return ready_(q);
    case 'chat': return chat_(q);
    case 'story': return story_();
    case 'will': return will_(q);
    case 'avatar': return avatar_(q);
    case 'avatars': return avatars_(q);
    case 'hostLogin': return hostLogin_(q);
    case 'hostLogout': return hostLogout_(q);
    case 'hostPoll': return hostPoll_(q);
    case 'host': return hostOp_(q);
  }
  throw fail_('UNKNOWN');
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function fail_(code) { var e = new Error(code); e.code = code; return e; }

/* ───────────── 저장소 (속성 + 캐시) ───────────── */

function cache_() { return CacheService.getScriptCache(); }
function props_() { return PropertiesService.getScriptProperties(); }
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

function newState_(old) {
  return {
    v: (old && old.v) || 0, game: (old && old.game) || 0,
    status: 'lobby', mode: 'host', round: 0, phase: 'night', winner: '',
    players: [], vote: null, voteSeq: 0,
    night: newNight_(), ready: {}, inv: [], shot: {}, chat: [], chatSeq: 0
  };
}
var ADDED_SETTINGS = {
  nightLimit: ['밤 제한 시간 (분)', '0이면 제한 없음. 진행자 없는 모드에서는 시간이 끝나면 아직 고르지 않은 사람은 선택 없이 아침으로 넘어갑니다. 진행자 있는 모드에서는 남은 시간만 보여 줍니다.'],
  deadSee: ['죽은 사람에게 결과 공개', 'TRUE면 죽은 사람은 모든 참가자의 역할과 밤마다 누가 누구를 골랐는지 볼 수 있습니다. 유언을 켠 경우에는 유언을 남기거나 건너뛴 뒤에 보입니다.'],
  lastWords: ['유언', 'TRUE면 죽은 사람이 100자 이내의 유언을 한 번 남길 수 있습니다. 쓴 뒤 다음 밤(밤에 쓴 경우 다음 아침)이 시작될 때 모두에게 공개됩니다.'],
  story: ['스토리 모드', 'TRUE면 진행자 없는 모드에서 밤이 지날 때마다 추리소설풍 이야기를 들려주고 마지막에 희생자를 밝힙니다. 역할은 밝히지 않습니다.'],
  geminiKey: ['Gemini 키', 'Google AI Studio에서 만든 API 키를 붙여 넣으면 AI가 매번 새 이야기를 씁니다. 비워 두면 미리 써 둔 이야기를 씁니다. 이 키는 다른 사람에게 보여 주지 마세요.'],
  geminiModel: ['Gemini 모델', '비워 두면 쓸 수 있는 Flash 모델을 자동으로 고릅니다. 특정 모델을 쓰려면 이름을 적으세요.'],
  hintMode: ['마피아 힌트', '없음 / 매일 / 이틀마다 중 하나. 아침마다 "세 사람 중 마피아가 정확히 1명" 같은 힌트를 모두에게 보여 줍니다. 3판마다 한 번은 지난 밤·낮의 마피아 행동 힌트가 나옵니다.'],
  compMode: ['남은 역할 공개', '비공개 / 공개 / 3판마다 중 하나. 공개: 살아 있는 역할별 인원을 항상 보여 줍니다. 3판마다: 1·4·7번째 밤이 시작될 때의 인원만 알려 줍니다.'],
  allChat: ['전체 대화', '비워 두면 진행자 없는 모드에서만 켜집니다. TRUE면 참가자 모두가 쓰는 전체 대화창이 열립니다. 게임 중에는 낮에만 쓸 수 있고, 사망자는 읽기만 합니다.'],
  dayLimit: ['낮 제한 시간 (분)', '0이면 제한 없음. 진행자 없는 모드에서는 시간이 끝나면 투표를 자동으로 마감하고 밤으로 넘어갑니다. 진행자 있는 모드에서는 남은 시간만 보여 줍니다.']
};
function newNight_() { return { kill: {}, protect: {}, shoot: {}, guess: {}, inv: {} }; }

function loadState_() {
  var c = cache_().get('st');
  if (c) { try { return JSON.parse(c); } catch (e) {} }
  var p = props_().getProperties();
  var n = Number(p.st_n || 0), s = '';
  for (var i = 0; i < n; i++) s += (p['st_' + i] || '');
  var st = null;
  if (s) { try { st = JSON.parse(s); } catch (e) {} }
  if (!st) { st = newState_(); s = JSON.stringify(st); }
  try { cache_().putAll({ st: s, v: String(st.v), dl: String(autoDeadline_(st)), sw: storyPending_(st) ? '1' : '0' }, ST_TTL); } catch (e) {}
  return st;
}

/** 진행자 없는 모드에서 낮이 자동으로 끝나야 하는 시각(ms). 없으면 0. */
function autoDeadline_(st) {
  if (st.status !== 'playing' || st.mode !== 'auto' || st.intro) return 0;
  return st.phase === 'day' ? (st.dayEnd || 0) : (st.nightEnd || 0);
}
/** 지금 단계의 제한 시각(ms). 두 모드 공통, 화면 표시용. */
function phaseEnd_(st) { return (st.status === 'playing' && !st.intro) ? ((st.phase === 'day' ? st.dayEnd : st.nightEnd) || 0) : 0; }
function startNight_(st, cfg) { st.dayEnd = 0; st.nightEnd = cfg.nightLimit > 0 ? Date.now() + cfg.nightLimit * 60000 : 0; publishWills_(st); }
function startDay_(st, cfg) { st.nightEnd = 0; st.dayEnd = cfg.dayLimit > 0 ? Date.now() + cfg.dayLimit * 60000 : 0; publishWills_(st); }
/** 낮을 연다: 제한 시간, 힌트, (진행자 없는 모드) 자동 투표 */
function beginDay_(st, cfg, killPicks) {
  startDay_(st, cfg);
  if (!(st.hints || []).some(function (x) { return x.r === st.round; })) makeHint_(st, cfg, killPicks);
  if (st.mode === 'auto') {
    st.voteSeq = (st.voteSeq || 0) + 1;
    st.vote = {
      id: st.voteSeq, round: st.round, phase: 'day', open: true, pub: !!cfg.opts.autoPub, yn: false, skip: true, auto: true,
      cands: st.players.filter(function (p) { return p.alive; }).map(function (p) { return p.id; }), ballots: {}
    };
  }
}
/** 첫날 밤은 역할 확인만 한다. 모두 확인하면 아무도 죽지 않은 채 바로 1번째 낮이 된다. */
function endIntro_(st, cfg, logs) {
  st.intro = false; st.ready = {}; st.phase = 'day'; st.first = true;
  beginDay_(st, cfg, null);
  logs.push(log_(st, '역할 확인 끝 · 1번째 낮 시작'));
}
/** 낮 제한 시간이 지났으면 투표를 마감하고 넘어간다. (진행자 없는 모드) */
function expireDay_(cfg) {
  try {
    withLock_(function () {
      var st = loadState_(), dl = autoDeadline_(st);
      if (!dl || Date.now() < dl) return;
      var logs = [log_(st, (st.phase === 'day' ? '낮' : '밤') + ' 제한 시간 종료')];
      advanceAuto_(st, cfg, logs);
      saveState_(st); syncSheets_(st); appendLogs_(logs);
    });
  } catch (e) {}
}

/** 화면에 보이는 것이 바뀌지 않았을 때: 판 번호를 올리지 않고 저장한다. */
function saveQuiet_(st) { st.v = (st.v || 1) - 1; saveState_(st); }

function saveState_(st) {
  st.v = (st.v || 0) + 1;
  var s = JSON.stringify(st), obj = {}, n = Math.ceil(s.length / CHUNK);
  for (var i = 0; i < n; i++) obj['st_' + i] = s.substr(i * CHUNK, CHUNK);
  obj.st_n = String(n);
  props_().setProperties(obj);
  try { cache_().putAll({ st: s, v: String(st.v), dl: String(autoDeadline_(st)), sw: storyPending_(st) ? '1' : '0' }, ST_TTL); }
  catch (e) { cache_().removeAll(['st', 'v', 'dl', 'sw']); }
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw fail_('BUSY');
  try { return fn(); } finally { lock.releaseLock(); }
}

/* ───────────── 설정 시트 읽기·쓰기 ───────────── */

function readCfg_() {
  var c = cache_().get('cfg');
  if (c) { try { return JSON.parse(c); } catch (e) {} }
  return refreshCfg_();
}

function refreshCfg_() {
  var m = readSettingRows_();
  var cfg = {
    pw: String(m.pw == null ? '' : m.pw).trim(),
    mode: /없/.test(String(m.mode || '')) || String(m.mode) === 'auto' ? 'auto' : 'host',
    counts: {},
    opts: {
      reveal: bool_(m.reveal, false), mafiaKnow: bool_(m.mafiaKnow, true), showComp: bool_(m.showComp, true),
      autoPub: bool_(m.autoPub, true), loverDie: bool_(m.loverDie, true)
    },
    dayLimit: Math.min(60, int_(m.dayLimit)),
    nightLimit: Math.min(30, int_(m.nightLimit))
  };
  /* 남은 역할 공개: off(비공개) / on(공개) / every3(3판마다). 예전 시트에는 '역할 구성 공개' 체크만 있다 */
  var cm = String(m.compMode == null ? '' : m.compMode).trim();
  cfg.comp = /3|every/i.test(cm) ? 'every3' : (/비공개|off|숨/i.test(cm) ? 'off' : (cm ? 'on' : (cfg.opts.showComp ? 'on' : 'off')));
  /* 전체 대화: 시트에서 정한 적이 없으면 진행자 없는 모드는 켜짐, 진행자 있는 모드는 꺼짐 */
  cfg.opts.allChat = bool_(m.allChat, cfg.mode === 'auto');
  cfg.opts.deadSee = bool_(m.deadSee, false);       // 죽은 사람에게 모든 역할과 밤의 선택을 보여 준다
  cfg.opts.lastWords = bool_(m.lastWords, false);   // 죽은 사람이 유언 한 마디를 남긴다
  /* 스토리 모드(진행자 없는 모드): 밤이 지나면 추리소설풍 이야기를 들려주고 마지막에 희생자를 밝힌다 */
  cfg.opts.story = bool_(m.story, false);
  cfg.gk = String(m.geminiKey == null ? '' : m.geminiKey).trim();          // 화면으로는 절대 내려보내지 않는다
  cfg.gm = String(m.geminiModel == null ? '' : m.geminiModel).trim();
  /* 마피아 힌트: off(없음) / daily(매일 아침) / alt(이틀마다: 1·3·5번째 낮) */
  var hm = String(m.hintMode == null ? '' : m.hintMode).trim();
  cfg.hint = /이틀|alt|2/i.test(hm) ? 'alt' : (/매일|daily|every/i.test(hm) ? 'daily' : 'off');
  SPECIAL.forEach(function (k) { cfg.counts[k] = int_(m[k]); });
  cfg.h = hash_(JSON.stringify(cfg));
  try { cache_().put('cfg', JSON.stringify(cfg), CFG_TTL); } catch (e) {}
  return cfg;
}

function readSettingRows_() {
  var sh = ss_().getSheetByName(SH.SET), m = {};
  if (!sh) return m;
  var vals = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 4).getDisplayValues();
  vals.forEach(function (r) { var k = String(r[3] || '').trim(); if (k) m[k] = r[1]; });
  return m;
}

function writeSetting_(key, value) {
  var sh = ss_().getSheetByName(SH.SET);
  var keys = sh.getRange(1, 4, Math.max(sh.getLastRow(), 1), 1).getDisplayValues();
  for (var i = 0; i < keys.length; i++) {
    if (String(keys[i][0]).trim() === key) { sh.getRange(i + 1, 2).setValue(value); return; }
  }
  /* 나중에 생긴 설정은 시트에 줄이 없으면 맨 아래에 새로 만든다 */
  if (ADDED_SETTINGS[key]) {
    var row = sh.getLastRow() + 1, d = ADDED_SETTINGS[key];
    sh.getRange(row, 1, 1, 4).setValues([[d[0], value, d[1], key]]);
    sh.getRange(row, 1).setFontWeight('bold');
    sh.getRange(row, 2).setHorizontalAlignment('center').setFontWeight('bold');
    sh.getRange(row, 3).setFontColor('#6B6790').setFontSize(10);
    return;
  }
  throw fail_('NO_SETTING');
}

/** 설정 시트에 그 줄이 없을 때만 빈 칸으로 만들어 둔다. (이미 있으면 건드리지 않는다) */
function ensureSettingRow_(key) {
  var sh = ss_().getSheetByName(SH.SET);
  var keys = sh.getRange(1, 4, Math.max(sh.getLastRow(), 1), 1).getDisplayValues();
  for (var i = 0; i < keys.length; i++) if (String(keys[i][0]).trim() === key) return;
  writeSetting_(key, '');
}

function int_(v) { var n = parseInt(String(v == null ? '' : v).replace(/[^\d-]/g, ''), 10); return isNaN(n) || n < 0 ? 0 : n; }
function bool_(v, dflt) {
  if (v === true || v === false) return v;
  var s = String(v == null ? '' : v).trim().toUpperCase();
  if (s === 'TRUE') return true;
  if (s === 'FALSE') return false;
  return dflt;
}
function hash_(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

/** 시트를 직접 고치면 바로 반영되도록 설정 캐시를 비웁니다. */
function onEdit(e) {
  try { cache_().remove('cfg'); } catch (err) {}
}

/* ───────────── 공통 도우미 ───────────── */

function byId_(st, id) {
  for (var i = 0; i < st.players.length; i++) if (st.players[i].id === id) return st.players[i];
  return null;
}
function findPlayer_(st, pid, key) {
  var p = pid ? byId_(st, String(pid)) : null;
  return p && key && p.key === String(key) ? p : null;
}
function cleanName_(s) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}
function normName_(s) { return String(s).replace(/\s+/g, '').toLowerCase(); }
function rid_(n) { return Utilities.getUuid().replace(/-/g, '').slice(0, n); }
function names_(list) { return list.map(function (p) { return p.name; }).join(', '); }
function ver_(st, cfg) { return st.v + '.' + cfg.h; }

/** 진행자 모드에서 밤에 기록한 사망은 아침이 될 때까지 공개하지 않습니다. */
function isPending_(st, p) {
  return st.status === 'playing' && !p.alive && p.dr === st.round && p.dp === 'night' && st.phase === 'night';
}
function pubAlive_(st, p) { return p.alive || isPending_(st, p); }

function tally_(vt) {
  var t = {};
  (vt.yn ? ['yes', 'no'] : vt.cands.concat(vt.skip ? ['none'] : [])).forEach(function (c) { t[c] = 0; });
  Object.keys(vt.ballots).forEach(function (id) { var c = vt.ballots[id]; if (t[c] != null) t[c]++; });
  return t;
}

/* ───────────── 화면에 내려 주는 정보 ───────────── */

function aliveComp_(st) {
  var c = { mafia: 0, police: 0, doctor: 0, vigilante: 0, lover: 0, citizen: 0 };
  st.players.forEach(function (p) { if (pubAlive_(st, p) && c[p.role] != null) c[p.role]++; });
  return c;
}
/** 공개적으로 죽은 사람들의 역할별 인원 */
function deadComp_(st) {
  var c = { mafia: 0, police: 0, doctor: 0, vigilante: 0, lover: 0, citizen: 0 };
  st.players.forEach(function (p) { if (!pubAlive_(st, p) && c[p.role] != null) c[p.role]++; });
  return c;
}
/** 1·4·7…번째 밤이 시작될 때 남은 역할 인원을 적어 둔다. ('3판마다' 공개용) */
function snapComp_(st) {
  if (st.status === 'playing' && (st.round - 1) % 3 === 0 && !(st.compSnap && st.compSnap.r === st.round)) st.compSnap = { r: st.round, c: aliveComp_(st), d: deadComp_(st) };
}
function comp_(st, cfg) {
  var c = { mafia: 0, police: 0, doctor: 0, vigilante: 0, lover: 0, citizen: 0 };
  if (st.status === 'ended') { st.players.forEach(function (p) { if (c[p.role] != null) c[p.role]++; }); return c; }
  if (cfg.comp === 'off') return null;
  if (st.status === 'lobby') {
    var sum = 0;
    SPECIAL.forEach(function (k) { c[k] = cfg.counts[k]; sum += cfg.counts[k]; });
    c.citizen = st.players.length - sum;
    return c;
  }
  if (cfg.comp === 'every3') return st.compSnap ? st.compSnap.c : null;
  return aliveComp_(st);
}

function voteView_(st, host) {
  var vt = st.vote;
  if (!vt) return null;
  var elig = st.players.filter(function (p) { return pubAlive_(st, p); });
  var o = {
    id: vt.id, open: vt.open, pub: vt.pub, yn: vt.yn, skip: !!vt.skip, auto: !!vt.auto, cands: vt.cands,
    round: vt.round, phase: vt.phase,
    total: vt.open ? elig.length : (vt.total || elig.length),
    voted: Object.keys(vt.ballots).length,
    done: Object.keys(vt.ballots)
  };
  if (!vt.open) { o.tally = tally_(vt); o.exec = vt.exec || ''; }
  else if (host && !(st.mode === 'auto')) o.tally = tally_(vt);
  if (vt.pub && (!vt.open || (host && st.mode !== 'auto'))) o.ballots = vt.ballots;
  return o;
}

function news_(st) {
  if (st.status !== 'playing') return null;
  var list;
  if (st.phase === 'day') {
    list = st.players.filter(function (p) { return !p.alive && p.dr === st.round && p.dp === 'night'; });
    if (st.first && st.round === 1 && !list.length) return { t: 'first', dead: [] };
    return { t: 'night', dead: list.map(function (p) { return p.name; }) };
  }
  if (st.round > 1) {
    list = st.players.filter(function (p) { return !p.alive && p.dr === st.round - 1 && p.dp === 'day'; });
    return { t: 'day', dead: list.map(function (p) { return p.name; }) };
  }
  return null;
}

function publicView_(st, cfg) {
  var ended = st.status === 'ended';
  var mode = st.status === 'lobby' ? cfg.mode : st.mode;
  var players = st.players.map(function (p) {
    var alive = pubAlive_(st, p);
    var o = { id: p.id, name: p.name, alive: alive, av: p.av || '' };
    if (!alive) { o.dr = p.dr; o.dp = p.dp; }
    if (p.role && (ended || (!alive && cfg.opts.reveal && st.status === 'playing'))) {
      o.role = p.role; if (p.pair) o.pair = p.pair;
    }
    return o;
  });
  var o = {
    status: st.status, mode: mode, round: st.round, phase: st.phase, winner: st.winner || '', game: st.game || 0,
    players: players, comp: comp_(st, cfg), vote: voteView_(st, false), news: news_(st), reveal: cfg.opts.reveal
  };
  if (st.status === 'playing' && cfg.comp !== 'off' && o.comp) {
    o.compAt = cfg.comp === 'every3' ? { r: st.compSnap.r, next: st.compSnap.r + 3 } : { live: true };
    /* 남은 역할을 공개하는 판에서는 죽은 사람들의 역할별 인원도 함께 보여 준다 */
    o.compDead = cfg.comp === 'every3' ? (st.compSnap.d || null) : deadComp_(st);
  }
  var hv = hintsView_(st); if (hv) o.hints = hv;
  var sv = storyView_(st); if (sv) o.story = sv;
  var wv = willsView_(st); if (wv) o.wills = wv;
  if (cfg.gk && cfg.opts.story && (storyPending_(st) || preWanted_(st))) o.sgen = (st.game || 0) + ':' + st.round + ':' + st.phase;   // 화면이 story 요청을 한 번 보내라는 표시
  if (st.status === 'playing') {
    if (st.intro) o.intro = true;
    if (phaseEnd_(st)) { o.left = Math.max(0, phaseEnd_(st) - Date.now()); o.limit = st.phase === 'day' ? cfg.dayLimit : cfg.nightLimit; }
  }
  if ((mode === 'auto' || st.intro) && st.status === 'playing') {
    var alive = st.players.filter(function (p) { return p.alive; });
    o.ready = { n: alive.filter(function (p) { return st.ready[p.id]; }).length, total: alive.length };
    if (st.phase === 'day' || st.intro) o.ready.wait = alive.filter(function (p) { return !st.ready[p.id]; }).map(function (p) { return p.id; });
  }
  return o;
}

function actKind_(st, me) {
  if (me.role === 'mafia') return 'kill';
  if (me.role === 'police') return 'inv';
  if (me.role === 'doctor') return 'protect';
  if (me.role === 'vigilante' && !st.shot[me.id]) return 'shoot';
  return 'guess';
}
function actTargets_(st, me, kind) {
  return st.players.filter(function (p) {
    if (!p.alive) return false;
    if (kind === 'kill') return p.role !== 'mafia';
    if (kind === 'protect') return true;
    return p.id !== me.id;
  }).map(function (p) { return p.id; });
}
function actPick_(st, me, kind) {
  var N = st.night || newNight_();
  return (N[kind] || {})[me.id] || '';
}
function canReady_(st, me) {
  if (st.phase === 'night') {
    var kind = actKind_(st, me);
    return !!actPick_(st, me, kind) || actTargets_(st, me, kind).length === 0;
  }
  return !(st.vote && st.vote.open) || !!st.vote.ballots[me.id];
}

/** 같은 역할이 두 명 이상이면 그들끼리만 쓰는 대화방 이름을 돌려줍니다. 없으면 ''. */
function groupOf_(st, me, cfg) {
  if (st.status === 'lobby' || !me.role || me.role === 'citizen') return '';
  if (me.role === 'mafia' && st.mode !== 'auto' && !cfg.opts.mafiaKnow) return '';
  var g = me.role === 'lover' ? 'lover:' + me.pair : me.role;
  var n = st.players.filter(function (p) { return (p.role === 'lover' ? 'lover:' + p.pair : p.role) === g; }).length;
  return n >= 2 ? g : '';
}

function privateView_(st, me, cfg) {
  var o = { id: me.id, name: me.name, alive: pubAlive_(st, me), role: '', partner: '', mates: [] };
  if (st.status !== 'lobby' && me.role) {
    o.role = me.role;
    if (me.role === 'lover') {
      st.players.forEach(function (p) { if (p.id !== me.id && p.role === 'lover' && p.pair === me.pair) o.partner = p.name; });
    }
    if (me.role === 'mafia' && (cfg.opts.mafiaKnow || st.mode === 'auto')) {
      o.mates = st.players.filter(function (p) { return p.id !== me.id && p.role === 'mafia'; }).map(function (p) { return p.name; });
    }
  }
  if (st.vote) o.vote = st.vote.ballots[me.id] || '';
  var grp = groupOf_(st, me, cfg);
  if (grp) {
    if (me.role !== 'mafia' && me.role !== 'lover') {
      o.mates = st.players.filter(function (p) { return p.id !== me.id && p.role === me.role; }).map(function (p) { return p.name; });
    }
    o.chat = (st.chat || []).filter(function (c) { return (c.g || 'mafia') === grp; }).map(function (c) {
      var w = byId_(st, c.b); return { i: c.i, n: w ? w.name : '?', t: c.t, me: c.b === me.id };
    });
    o.canChat = st.status === 'playing' && !!me.alive;
  }
  if (st.mode === 'auto' && st.status !== 'lobby') {
    if (me.role === 'police') {
      o.inv = st.inv.filter(function (x) { return x.b === me.id; }).map(function (x) {
        var t = byId_(st, x.g); return { r: x.r, n: t ? t.name : '?', m: !!x.m };
      });
    }
    if (st.status === 'playing' && me.alive && !st.intro) {
      o.ready = !!st.ready[me.id];
      o.canReady = canReady_(st, me);
      if (st.phase === 'night') {
        var kind = actKind_(st, me);
        o.act = { kind: kind, targets: actTargets_(st, me, kind), pick: actPick_(st, me, kind), locked: kind === 'inv' && !!st.night.invDone };
        if (kind === 'kill' || kind === 'inv' || kind === 'protect') {
          /* 같은 역할의 동료가 지금 누구를 골랐는지 (서로 상의해서 한 사람으로 맞추도록) */
          o.act.picks = st.players.filter(function (p) { return p.alive && p.role === me.role && p.id !== me.id; })
            .map(function (p) { return { n: p.name, g: (st.night[kind] || {})[p.id] || '' }; });
          if (kind !== 'kill' && o.act.picks.length) o.act.team = true;
        }
      }
    }
  }
  if (st.status === 'playing' && st.intro && me.alive) { o.ready = !!st.ready[me.id]; o.canReady = true; }
  if (cfg.opts.lastWords && st.status === 'playing' && !pubAlive_(st, me)) o.will = me.lw == null ? { can: true } : { sent: true, t: me.lw, out: !!me.lwAt };
  var gv = ghostView_(st, me, cfg); if (gv) o.ghost = gv;
  if (canDead_(st, me, cfg)) o.dchat = (st.dchat || []).map(function (c) { var w = byId_(st, c.b); return { i: c.i, n: w ? w.name : '?', t: c.t, me: c.b === me.id }; });
  if (cfg.opts.allChat) {
    o.pub = (st.pub || []).map(function (c) { var w = byId_(st, c.b); return { i: c.i, n: w ? w.name : '?', t: c.t, me: c.b === me.id }; });
    o.canPub = canPub_(st, me);
    if (!o.canPub) o.pubWhy = (st.status === 'playing' && !me.alive) ? 'dead' : 'night';
  }
  return o;
}

function hostView_(st, cfg) {
  var hide = st.mode === 'auto' && st.status === 'playing';
  var o = {
    status: st.status, mode: st.status === 'lobby' ? cfg.mode : st.mode, round: st.round, phase: st.phase,
    winner: st.winner || '', game: st.game || 0, secret: hide,
    players: st.players.map(function (p) {
      return {
        id: p.id, name: p.name, av: p.av || '', role: hide ? '' : (p.role || ''), pair: hide ? 0 : (p.pair || 0),
        alive: !!p.alive, dr: p.dr || 0, dp: p.dp || '', dev: !!p.key && !p.open, pend: isPending_(st, p),
        ready: !!st.ready[p.id]
      };
    }),
    counts: cfg.counts, opts: cfg.opts, cfgMode: cfg.mode, vote: voteView_(st, true), news: news_(st),
    dayLimit: cfg.dayLimit, nightLimit: cfg.nightLimit, wills: willsView_(st), comp: cfg.comp, storyKey: !!cfg.gk, story: storyView_(st), hint: cfg.hint, hints: hintsView_(st), intro: st.status === 'playing' && !!st.intro
  };
  if (phaseEnd_(st)) o.left = Math.max(0, phaseEnd_(st) - Date.now());
  return o;
}

function pollResult_(st, me, cfg) {
  return { ok: true, v: ver_(st, cfg), s: publicView_(st, cfg), me: me ? privateView_(st, me, cfg) : null };
}

/* ───────────── 플레이어 ───────────── */

function poll_(q) {
  var c = cache_().getAll(['v', 'cfg', 'dl', 'sw']), cfg = null;
  if (c.cfg) { try { cfg = JSON.parse(c.cfg); } catch (e) {} }
  if (!cfg) cfg = refreshCfg_();
  var due = (Number(c.dl || 0) > 0 && Date.now() >= Number(c.dl)) || c.sw === '1';
  if (!due && q.v && c.v && String(q.v) === c.v + '.' + cfg.h) return { ok: true, same: true };
  var st = loadState_();
  if (autoDeadline_(st) && Date.now() >= autoDeadline_(st)) { expireDay_(cfg); st = loadState_(); }
  st = storyTick_(st, cfg);
  if (c.sw === '1' && q.v && String(q.v) === ver_(st, cfg)) return { ok: true, same: true };
  var me = q.pid ? findPlayer_(st, q.pid, q.key) : null;
  var r = pollResult_(st, me, cfg);
  r.gone = !!(q.pid && !me);
  return r;
}

function join_(q) {
  var name = cleanName_(q.name);
  if (!name) throw fail_('NAME');
  var cfg = readCfg_();
  return withLock_(function () {
    var st = loadState_();
    var me = findPlayer_(st, q.pid, q.key);
    var same = st.players.filter(function (p) { return normName_(p.name) === normName_(name); })[0];
    if (me) {
      if (st.status === 'lobby' && me.name !== name) {
        if (same && same.id !== me.id) throw fail_('NAME_TAKEN');
        me.name = name; saveState_(st); markDirty_();
      }
      return { ok: true, pid: me.id, key: me.key };
    }
    if (same) {
      // 진행자가 직접 넣은 이름이거나 재접속을 허용한 경우, 또는 대기실에서 본인이 다시 들어오는 경우
      if (same.open || (st.status === 'lobby' && q.takeover)) {
        same.key = rid_(16); same.open = false; saveState_(st); markDirty_();
        return { ok: true, pid: same.id, key: same.key };
      }
      throw fail_(st.status === 'lobby' ? 'NAME_TAKEN' : 'NAME_LOCKED');
    }
    if (st.status !== 'lobby') throw fail_('STARTED');
    if (st.players.length >= MAX_PLAYERS) throw fail_('FULL');
    var p = { id: rid_(8), key: rid_(16), name: name, av: cleanAv_(q.av), role: '', pair: 0, alive: true, dr: 0, dp: '', open: false };
    st.players.push(p);
    saveState_(st); markDirty_();
    return { ok: true, pid: p.id, key: p.key };
  });
}

function cleanAv_(s) { s = String(s == null ? '' : s); return s.length <= 8 && !/[<>&"'\\]/.test(s) ? s : ''; }

/** 참가자 아이콘: 이모티콘은 상태에, 사진(작게 줄인 JPEG)은 따로 저장합니다. */
function avatar_(q) {
  return withLock_(function () {
    var st = loadState_();
    var me = findPlayer_(st, q.pid, q.key);
    if (!me) throw fail_('NO_PLAYER');
    if (q.photo) {
      var d = String(q.photo);
      if (d.indexOf('data:image/jpeg;base64,') !== 0 || d.length > 9000 || /[^A-Za-z0-9+\/=:;,]/.test(d)) throw fail_('BAD_PHOTO');
      props_().setProperty('av_' + me.id, d);
      me.av = 'p:' + rid_(4);
    } else {
      me.av = cleanAv_(q.emoji);
      props_().deleteProperty('av_' + me.id);
    }
    saveState_(st);
    return { ok: true, av: me.av };
  });
}

function avatars_(q) {
  var p = props_().getProperties(), out = {};
  (q.ids || []).slice(0, 150).forEach(function (id) { var v = p['av_' + String(id)]; if (v) out[id] = v; });
  return { ok: true, av: out };
}

function leave_(q) {
  return withLock_(function () {
    var st = loadState_();
    var me = findPlayer_(st, q.pid, q.key);
    if (!me) return { ok: true };
    if (st.status !== 'lobby') throw fail_('STARTED');
    st.players = st.players.filter(function (p) { return p.id !== me.id; });
    props_().deleteProperty('av_' + me.id);
    saveState_(st); markDirty_();
    return { ok: true };
  });
}

function vote_(q) {
  var cfg = readCfg_();
  return withLock_(function () {
    var st = loadState_();
    var me = findPlayer_(st, q.pid, q.key);
    if (!me) throw fail_('NO_PLAYER');
    var vt = st.vote;
    if (st.status !== 'playing' || !vt || !vt.open) throw fail_('NO_VOTE');
    if (!pubAlive_(st, me)) throw fail_('DEAD');
    var ch = String(q.choice || '');
    var okc = vt.yn ? (ch === 'yes' || ch === 'no') : (vt.cands.indexOf(ch) >= 0 || (vt.skip && ch === 'none'));
    if (!okc) throw fail_('BAD_CHOICE');
    vt.ballots[me.id] = ch;
    saveState_(st);
    return pollResult_(st, me, cfg);
  });
}

/* ───────────── 진행자 없는 모드: 밤의 선택 · 동의 · 마피아 대화 ───────────── */

function act_(q) {
  var cfg = readCfg_();
  return withLock_(function () {
    var st = loadState_();
    var me = findPlayer_(st, q.pid, q.key);
    if (!me) throw fail_('NO_PLAYER');
    if (st.status !== 'playing' || st.mode !== 'auto' || st.phase !== 'night' || st.intro) throw fail_('NO_ACT');
    if (!me.alive) throw fail_('DEAD');
    var kind = actKind_(st, me), tg = String(q.target || ''), N = st.night;
    if (kind === 'shoot' && tg === 'skip') {
      N.shoot[me.id] = 'skip';
    } else {
      if (actTargets_(st, me, kind).indexOf(tg) < 0) throw fail_('BAD_CHOICE');
      if (kind === 'inv') {
        /* 경찰이 여럿이어도 하룻밤에 한 사람만 조사한다. 모두 같은 사람을 고르는 순간 바로 조사하고, 끝까지 갈리면 밤이 끝날 때 정한다. */
        if (N.invDone) throw fail_('LOCKED');
        N.inv[me.id] = tg;
        var pol = st.players.filter(function (p) { return p.alive && p.role === 'police'; });
        if (pol.every(function (p) { return N.inv[p.id] === tg; })) investigate_(st, tg);
      } else {
        N[kind][me.id] = tg;
      }
    }
    saveState_(st);
    return pollResult_(st, me, cfg);
  });
}

function ready_(q) {
  var cfg = readCfg_();
  return withLock_(function () {
    var st = loadState_();
    var me = findPlayer_(st, q.pid, q.key);
    if (!me) throw fail_('NO_PLAYER');
    if (st.status !== 'playing' || (st.mode !== 'auto' && !st.intro)) throw fail_('NO_ACT');
    if (!me.alive) throw fail_('DEAD');
    var logs = [], moved = false;
    if (q.on === false) {
      delete st.ready[me.id];
    } else if (st.intro) {
      st.ready[me.id] = 1;
      if (st.mode === 'auto' && allReady_(st)) { endIntro_(st, cfg, logs); moved = true; }
    } else {
      if (!canReady_(st, me)) throw fail_('ACT_FIRST');
      st.ready[me.id] = 1;
      if (allReady_(st)) { advanceAuto_(st, cfg, logs); moved = true; }
    }
    saveState_(st);
    if (moved) { syncSheets_(st); appendLogs_(logs); }
    return pollResult_(st, me, cfg);
  });
}

/** 전체 대화를 쓸 수 있는 때: 대기실·역할 확인·낮·게임 종료. 밤에는 잠기고, 사망자는 읽기만 한다. */
function canPub_(st, me) {
  if (st.status !== 'playing') return true;
  return !!me.alive && (!!st.intro || st.phase === 'day');
}
/** 죽은 사람끼리의 대화: 공개적으로 죽은 뒤에만. 유언을 켠 판에서는 유언을 남기거나 건너뛴 뒤에. (다른 사망자에게 들은 것을 유언에 쓰지 못하게) */
function canDead_(st, me, cfg) {
  return st.status === 'playing' && !pubAlive_(st, me) && !(cfg.opts.lastWords && me.lw == null);
}
function chat_(q) {
  var text = String(q.text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 140);
  if (!text) throw fail_('EMPTY');
  var cfg = readCfg_();
  return withLock_(function () {
    var st = loadState_();
    var me = findPlayer_(st, q.pid, q.key);
    if (!me) throw fail_('NO_PLAYER');
    if (q.to === 'all') {
      if (!cfg.opts.allChat || !canPub_(st, me)) throw fail_('NO_CHAT');
      st.chatSeq = (st.chatSeq || 0) + 1;
      if (!st.pub) st.pub = [];
      st.pub.push({ i: st.chatSeq, b: me.id, t: text });
      if (st.pub.length > 80) st.pub = st.pub.slice(-80);
      saveState_(st);
      return pollResult_(st, me, cfg);
    }
    if (q.to === 'dead') {
      if (!canDead_(st, me, cfg)) throw fail_('NO_CHAT');
      st.chatSeq = (st.chatSeq || 0) + 1;
      if (!st.dchat) st.dchat = [];
      st.dchat.push({ i: st.chatSeq, b: me.id, t: text });
      if (st.dchat.length > 80) st.dchat = st.dchat.slice(-80);
      saveState_(st);
      return pollResult_(st, me, cfg);
    }
    var grp = groupOf_(st, me, cfg);
    if (st.status !== 'playing' || !grp || !me.alive) throw fail_('NO_CHAT');
    st.chatSeq = (st.chatSeq || 0) + 1;
    if (!st.chat) st.chat = [];
    st.chat.push({ i: st.chatSeq, b: me.id, t: text, g: grp });
    if (st.chat.length > 120) st.chat = st.chat.slice(-120);
    saveState_(st);
    return pollResult_(st, me, cfg);
  });
}

function allReady_(st) {
  var alive = st.players.filter(function (p) { return p.alive; });
  return alive.length > 0 && alive.every(function (p) { return st.ready[p.id]; });
}

function die_(st, p, cfg, list) {
  if (!p || !p.alive) return;
  p.alive = false; p.dr = st.round; p.dp = st.phase;
  list.push(p);
  if (st.mode === 'auto' && cfg.opts.loverDie && p.role === 'lover') {
    st.players.forEach(function (o) { if (o.alive && o.role === 'lover' && o.pair === p.pair) die_(st, o, cfg, list); });
  }
}

/** 한 팀(같은 역할의 살아 있는 사람들)이 고른 것 가운데 가장 많이 고른 하나. 같으면 무작위. 아무도 안 골랐으면 ''. */
function teamPick_(st, role, picks) {
  var tally = {}, best = 0, tops = [];
  st.players.forEach(function (p) { var g = picks[p.id]; if (p.alive && p.role === role && g && g !== 'skip') tally[g] = (tally[g] || 0) + 1; });
  Object.keys(tally).forEach(function (k) { if (tally[k] > best) { best = tally[k]; tops = [k]; } else if (tally[k] === best) tops.push(k); });
  return tops.length ? tops[Math.floor(Math.random() * tops.length)] : '';
}
/** 오늘 밤의 조사 한 건. 결과는 살아 있는 경찰 모두의 기록에 남는다. */
function investigate_(st, tg) {
  var t = byId_(st, tg); if (!t) return;
  st.night.invDone = tg;
  st.players.forEach(function (p) { if (p.alive && p.role === 'police') st.inv.push({ b: p.id, g: tg, r: st.round, m: t.role === 'mafia' }); });
}

function resolveNight_(st, cfg) {
  var N = st.night || newNight_(), tally = {}, best = 0, tops = [], targets = [], prot = {}, dead = [];
  if (!N.invDone) { var it = teamPick_(st, 'police', N.inv || {}); if (it) investigate_(st, it); }   // 경찰끼리 끝까지 갈렸으면 여기서 한 사람으로
  st.players.forEach(function (p) {
    var g = N.kill[p.id];
    if (p.alive && p.role === 'mafia' && g) tally[g] = (tally[g] || 0) + 1;
  });
  Object.keys(tally).forEach(function (k) {
    if (tally[k] > best) { best = tally[k]; tops = [k]; } else if (tally[k] === best) tops.push(k);
  });
  if (tops.length) targets.push(tops[Math.floor(Math.random() * tops.length)]);
  st.players.forEach(function (p) {
    var s = N.shoot[p.id];
    if (p.alive && p.role === 'vigilante' && s && s !== 'skip' && !st.shot[p.id]) { st.shot[p.id] = 1; targets.push(s); }
  });
  var saved = teamPick_(st, 'doctor', N.protect || {});                    // 의사가 여럿이어도 한 사람만 살린다
  if (saved) prot[saved] = 1;
  targets.forEach(function (id) { if (!prot[id]) die_(st, byId_(st, id), cfg, dead); });
  return dead;
}

/* ───────────── 유언 · 죽은 사람의 관전 ───────────── */

/** 낮이나 밤이 새로 시작될 때, 그 전에 써 둔 유언을 모두에게 공개한다. */
function publishWills_(st) {
  st.players.forEach(function (p) {
    if (!p.alive && p.lw && !p.lwAt) { st.willSeq = (st.willSeq || 0) + 1; p.lwAt = st.willSeq; p.lwR = st.round; p.lwP = st.phase; }
  });
}
function willsView_(st) {
  if (st.status === 'lobby') return null;
  var w = st.players.filter(function (p) { return p.lwAt; }).sort(function (a, b) { return a.lwAt - b.lwAt; })
    .map(function (p) { return { i: p.lwAt, id: p.id, n: p.name, t: p.lw, r: p.lwR, p: p.lwP }; });
  return w.length ? w : null;
}
/** 유언을 남기거나(text) 건너뛴다(빈 글). 공개적으로 죽은 뒤 한 번만. */
function will_(q) {
  var cfg = readCfg_();
  return withLock_(function () {
    var st = loadState_(), me = findPlayer_(st, q.pid, q.key);
    if (!me) throw fail_('NO_PLAYER');
    if (!cfg.opts.lastWords || st.status !== 'playing' || pubAlive_(st, me) || me.lw != null) throw fail_('NO_WILL');
    me.lw = String(q.text == null ? '' : q.text).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 100);
    saveState_(st);
    return pollResult_(st, me, cfg);
  });
}
/** 죽은 사람에게만 보이는 것: 모든 역할과 오늘 밤의 선택 */
function ghostView_(st, me, cfg) {
  if (!cfg.opts.deadSee || st.status !== 'playing' || pubAlive_(st, me)) return null;
  if (cfg.opts.lastWords && me.lw == null) return null;                 // 유언을 먼저 남기거나 건너뛴 뒤에
  var g = { roles: {} }, nm = function (id) { var p = byId_(st, id); return p ? p.name : (id === 'skip' ? '' : '?'); };
  st.players.forEach(function (p) { g.roles[p.id] = p.role; });
  if (st.mode === 'auto' && st.phase === 'night' && !st.intro) {
    var N = st.night || newNight_(), acts = [];
    [['kill', 'kill'], ['protect', 'protect'], ['inv', 'inv'], ['shoot', 'shoot'], ['guess', 'guess']].forEach(function (kv) {
      var m = N[kv[0]] || {};
      Object.keys(m).forEach(function (id) { var a = byId_(st, id); if (a) acts.push({ n: a.name, role: a.role, k: kv[1], t: nm(m[id]), skip: m[id] === 'skip' }); });
    });
    g.acts = acts;
  }
  return g;
}

/* ───────────── 스토리 모드 ───────────── */

var STORY_MOTIFS = ['안개 낀 새벽 골목', '멈춰 선 괘종시계', '비에 젖은 가로등', '반쯤 열린 창문', '식어 버린 찻잔', '끊어진 전화선', '낡은 여관의 복도', '불 꺼진 서재', '발자국이 끊긴 눈길', '잠기지 않은 뒷문', '찢어진 편지 한 장', '꺼져 가는 벽난로'];
var STORY_FALLBACK = [
  { ko: ['자정이 지나자 골목의 가로등이 하나씩 꺼졌습니다.', '누군가의 발소리가 돌바닥 위에서 조용히 멈췄습니다.', '아침이 되어 문을 두드렸지만 안에서는 아무 대답이 없었습니다.', '식탁 위에는 식어 버린 찻잔 하나만 남아 있었습니다.'],
    en: ['After midnight the street lamps went out one by one.', 'Someone\'s footsteps stopped quietly on the cobblestones.', 'In the morning a knock at the door went unanswered.', 'Only a cold cup of tea was left on the table.'] },
  { ko: ['밤새 내린 비가 창틀을 두드렸습니다.', '새벽 세 시, 복도 끝 방의 불이 잠깐 켜졌다 꺼졌습니다.', '그 방의 창문은 아침까지 반쯤 열려 있었습니다.', '젖은 발자국은 문 앞에서 끊겨 있었습니다.'],
    en: ['Rain tapped on the window frames all night.', 'At three in the morning a light at the end of the hall flickered on and off.', 'That window stayed half open until dawn.', 'The wet footprints ended at the door.'] },
  { ko: ['괘종시계가 두 번 울리고는 멈춰 버렸습니다.', '마을 사람들은 그 소리를 꿈결에 들었다고 했습니다.', '아침 안개 속에서 한 집의 굴뚝만 연기가 오르지 않았습니다.', '현관에는 누군가 급히 떨어뜨린 장갑 한 짝이 있었습니다.'],
    en: ['The grandfather clock struck twice and then stopped.', 'The townsfolk said they heard it in their sleep.', 'In the morning fog one chimney alone gave no smoke.', 'A single glove lay dropped in the doorway.'] },
  { ko: ['그날 밤은 유난히 조용했습니다.', '개 한 마리가 어둠을 향해 오래 짖다가 뚝 그쳤습니다.', '아침 신문은 한 집 문 앞에 그대로 놓여 있었습니다.', '우편함에는 받는 이를 잃은 편지가 꽂혀 있었습니다.'],
    en: ['That night was strangely quiet.', 'A dog barked into the dark for a long time, then fell silent.', 'The morning paper lay untouched on one doorstep.', 'A letter sat in the mailbox with no one left to read it.'] },
  { ko: ['서재의 촛불이 바람도 없이 흔들렸습니다.', '책장 사이로 그림자 하나가 스쳐 지나갔습니다.', '날이 밝자 펼쳐진 책 위에 안경만 놓여 있었습니다.', '의자는 아직 따뜻했지만, 앉아 있던 사람은 없었습니다.'],
    en: ['The candle in the study wavered though there was no wind.', 'A shadow slipped between the bookshelves.', 'At daybreak only a pair of glasses lay on the open book.', 'The chair was still warm, but no one was sitting in it.'] },
  { ko: ['눈이 그친 새벽, 길 위에는 두 줄의 발자국이 있었습니다.', '하나는 마을 밖으로 이어졌고, 하나는 중간에서 사라졌습니다.', '사람들은 서로의 얼굴을 보며 아무 말도 하지 못했습니다.', '오늘 아침, 한 자리가 비어 있습니다.'],
    en: ['When the snow stopped before dawn, two trails of footprints marked the road.', 'One led out of town. The other simply ended.', 'People looked at each other and said nothing.', 'This morning one seat is empty.'] }
];
var STORY_FALLBACK_NONE = [
  { ko: ['자정이 지나자 골목에 낯선 발소리가 울렸습니다.', '어느 집 문고리가 천천히 돌아가다 멈췄습니다.', '안에서 불이 켜지자 그림자는 어둠 속으로 사라졌습니다.', '범인의 계획은 오늘 밤 어긋났습니다.'],
    en: ['After midnight strange footsteps echoed in the alley.', 'A doorknob turned slowly, then stopped.', 'When a light came on inside, the shadow slipped back into the dark.', 'Tonight the plan went wrong.'] },
  { ko: ['밤새 안개가 마을을 덮었습니다.', '누군가는 끝내 잠들지 못하고 창밖을 지켜보았습니다.', '새벽닭이 울 때까지 아무 문도 열리지 않았습니다.', '아침이 되자 모두가 무사히 광장에 모였습니다.'],
    en: ['Fog covered the town all night.', 'Someone stayed awake, watching from the window.', 'No door opened before the rooster crowed.', 'In the morning everyone gathered safely in the square.'] }
];

function storyPending_(st) { return !!(st.story && !st.story.ko && st.status !== 'lobby'); }
/** 밤 동안 다음 아침에 쓸 이야기(희생자 1명 기준)를 미리 받아 둔다. AI 응답이 느려도 아침에 바로 나오게 하기 위해서다. */
function preWanted_(st) {
  return st.status === 'playing' && st.mode === 'auto' && st.phase === 'night' && !st.intro && !!st.preWant && !(st.pre && st.pre.r === st.round);
}
function storyView_(st) {
  var y = st.story;
  if (!y || st.status === 'lobby') return null;
  return y.ko ? { id: y.id, r: y.r, names: y.names, ko: y.ko, en: y.en, ai: !!y.ai } : { id: y.id, r: y.r, wait: true };
}
function storyFallback_(n) { var a = n ? STORY_FALLBACK : STORY_FALLBACK_NONE; return a[Math.floor(Math.random() * a.length)]; }

/**
 * 화면을 받아 가는 요청(poll)에서는 AI를 부르지 않는다. 느린 AI 때문에 화면이 멈추면 안 되기 때문이다.
 * 여기서는 키가 없거나 너무 오래 기다렸을 때만 미리 써 둔 이야기를 채운다.
 */
function storyTick_(st, cfg) {
  if (!storyPending_(st)) return st;
  var y = st.story;
  if (cfg.gk && Date.now() - y.at <= 25000) return st;                       // AI가 쓰는 중 (story 요청이 따로 처리)
  return storyFill_(st, y, storyFallback_(y.names.length), false);
}
function storyFill_(st, y, txt, ai) {
  try { return withLock_(function () {
    var cur = loadState_();
    if (cur.story && cur.story.id === y.id && (cur.game || 0) === (st.game || 0) && !cur.story.ko) {
      cur.story.ko = txt.ko; cur.story.en = txt.en; cur.story.ai = ai;
      saveState_(cur);
    }
    return cur;
  }); } catch (e) { return st; }
}
/**
 * 화면들이 따로 보내는 "이야기 써 줘" 요청. 한 번에 한 요청만 AI를 부른다.
 * AI에게는 희생자 수와 분위기만 보낸다. 이름·역할은 보내지 않는다.
 */
function story_() {
  var cfg = readCfg_(), st = loadState_();
  if (preWanted_(st)) { storyAhead_(st, cfg); return { ok: true }; }
  if (!storyPending_(st) || !cfg.gk) return { ok: true };
  var y = st.story, c = cache_(), key = String(st.game) + ':' + y.id;
  if (c.get('sg') === key) return { ok: true };
  c.put('sg', key, 240);
  var txt = null;
  try { txt = geminiStory_(cfg, y.names.length); } catch (e) { txt = null; }
  storyFill_(st, y, txt || storyFallback_(y.names.length), !!txt);
  return { ok: true };
}

function storyAhead_(st, cfg) {
  var c = cache_(), key = String(st.game) + ':' + st.round;
  if (!cfg.gk || !cfg.opts.story) return st;
  if (c.get('sp') === key) return st;                  // 이미 받는 중이거나, 이번 밤에는 실패했다
  c.put('sp', key, 240);
  var txt = null;
  try { txt = geminiStory_(cfg, 1); } catch (e) { txt = null; }
  if (!txt) return st;
  try { return withLock_(function () {
    var cur = loadState_();
    if (cur.status === 'playing' && (cur.game || 0) === (st.game || 0) && cur.round === st.round && cur.phase === 'night') { cur.pre = { r: cur.round, ko: txt.ko, en: txt.en }; saveQuiet_(cur); }
    return cur;
  }); } catch (e) { return st; }
}

function geminiModel_(cfg) {
  if (cfg.gm) return cfg.gm.replace(/^models\//, '');
  var c = cache_(), hit = c.get('gmodel');
  if (hit) return hit;
  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { method: 'get', headers: { 'x-goog-api-key': cfg.gk }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('models ' + res.getResponseCode());
  var list = (JSON.parse(res.getContentText()).models || []).filter(function (m) {
    var ok = !m.supportedGenerationMethods || m.supportedGenerationMethods.indexOf('generateContent') >= 0;
    return ok && /gemini-[\d.]+-flash/.test(m.name) && !/image|tts|live|audio|embedding|robotics|computer/i.test(m.name);
  }).map(function (m) {
    var n = String(m.name).replace(/^models\//, ''), v = parseFloat((n.match(/gemini-([\d.]+)/) || [])[1]) || 0;
    /* 짧은 글이라 가장 빠른 것을 고른다: 정식 flash-lite → 정식 flash → 나머지 */
    return { n: n, v: v, plain: /^gemini-[\d.]+-flash-lite$/.test(n) ? 3 : (/^gemini-[\d.]+-flash$/.test(n) ? 2 : (/preview|exp/.test(n) ? 0 : 1)) };
  }).sort(function (a, b) { return (b.plain - a.plain) || (b.v - a.v); });
  if (!list.length) throw new Error('no flash model');
  c.put('gmodel', list[0].n, 21600);
  return list[0].n;
}

function geminiStory_(cfg, n) {
  var motif = STORY_MOTIFS[Math.floor(Math.random() * STORY_MOTIFS.length)];
  var prompt = '마피아 게임에서 밤이 지난 뒤 읽어 줄 내레이션을 고전 추리소설 문체로 써라.\n' +
    '- 오늘의 소재: ' + motif + '\n' +
    (n ? '- 지난밤 희생자는 ' + n + '명이다. 희생자가 누구인지는 끝까지 밝히지 말고 "그 사람"(여럿이면 "그들")으로만 불러라.\n' : '- 지난밤에는 아무도 희생되지 않았다. 범인의 계획이 어긋난 밤으로 써라.\n') +
    '- 사람 이름, 성별, 나이, 직업, 그리고 마피아·경찰·의사 같은 역할 이름을 절대 쓰지 마라.\n' +
    '- 피, 시신, 폭력 장면을 묘사하지 마라. 서늘한 분위기와 단서(소리, 빛, 물건)만으로 써라. 초등학생이 들어도 괜찮은 수준이어야 한다.\n' +
    '- 한국어 4문장, 그리고 같은 내용의 영어 4문장. 한국어는 문장마다 55자 이내, "~습니다" 체. 영어는 문장마다 110자 이내.\n' +
    (n ? '- 마지막 문장은 곧 희생자가 밝혀진다는 여운으로 끝내라.\n' : '') +
    '- 다른 말 없이 JSON만 출력: {"ko":["...","...","...","..."],"en":["...","...","...","..."]}';
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + geminiModel_(cfg) + ':generateContent';
  var call = function (think) {
    var gc = { temperature: 1, maxOutputTokens: 2048, responseMimeType: 'application/json' };
    if (think) gc.thinkingConfig = { thinkingLevel: 'low' };            // 오래 생각하지 않게 한다
    return UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': cfg.gk }, muteHttpExceptions: true,
      payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: gc }) });
  };
  var res = call(true);
  if (res.getResponseCode() === 400) res = call(false);                  // 그 설정을 모르는 모델이면 빼고 다시
  if (res.getResponseCode() !== 200) { cache_().remove('gmodel'); throw new Error('gemini ' + res.getResponseCode()); }
  var body = JSON.parse(res.getContentText()), parts = (((body.candidates || [])[0] || {}).content || {}).parts || [];
  var text = parts.map(function (p) { return p.text || ''; }).join('').replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trim();
  var j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  var clean = function (a, max) {
    if (!a || !a.length) return null;
    var out = a.map(function (x) { return String(x == null ? '' : x).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max); }).filter(function (x) { return x; }).slice(0, 5);
    return out.length >= 2 ? out : null;
  };
  var ko = clean(j.ko, 90), en = clean(j.en, 170);
  if (!ko) throw new Error('bad story');
  if (/마피아|경찰|의사|비질란테|러버/.test(ko.join(' '))) throw new Error('role word');
  return { ko: ko, en: en || ko };
}

/** 편집기에서 한 번 실행해 "외부 서비스 연결" 권한을 승인한다. (스토리 모드의 AI 이야기용) */
function authorizeStory() {
  ensureSettingRow_('story'); ensureSettingRow_('geminiKey'); ensureSettingRow_('geminiModel');
  var cfg = readCfg_();
  if (!cfg.gk) { Logger.log('설정 시트의 "Gemini 키" 칸이 비어 있습니다. 권한은 승인되었습니다. 키를 넣은 뒤 다시 실행하면 시험 이야기를 볼 수 있습니다.'); UrlFetchApp.getRequest('https://generativelanguage.googleapis.com/'); return; }
  cache_().remove('gmodel');
  var t0 = Date.now(), model = geminiModel_(cfg), t1 = Date.now(), s = geminiStory_(cfg, 1), t2 = Date.now();
  Logger.log('모델: ' + model + ' · 모델 고르기 ' + (t1 - t0) + 'ms · 이야기 쓰기 ' + (t2 - t1) + 'ms'); Logger.log(s.ko.join('\n'));
}

/* ───────────── 마피아 힌트 ───────────── */

/**
 * 낮이 시작될 때 힌트 하나를 만든다. 좁혀 주되 확정은 못 하게 한다.
 *  - 기본: 살아 있는 사람 몇 명을 묶어 "이 중 마피아가 정확히 1명"
 *  - 3·6·9번째 낮: 지난 밤(마피아의 선택이 같았는지)·지난 낮 투표(마피아의 표)에서 만든 행동 힌트. 만들 수 없으면 기본 힌트.
 */
function makeHint_(st, cfg, killPicks) {
  if (cfg.hint === 'off' || st.status !== 'playing') return;
  if (cfg.hint === 'alt' && st.round % 2 === 0) return;
  var alive = st.players.filter(function (p) { return p.alive; });
  var maf = alive.filter(function (p) { return p.role === 'mafia'; }), oth = alive.filter(function (p) { return p.role !== 'mafia'; });
  var h = null;
  if (st.round % 3 === 0) {
    var opts = [];
    if (killPicks && killPicks.length >= 2) {
      var same = killPicks.every(function (g) { return g === killPicks[0]; });
      opts.push({ k: 'kill', v: same ? 'same' : 'split' });
    }
    var lv = st.lastVote;
    if (lv && !lv.yn && lv.r === st.round - 1) {
      var mb = st.players.filter(function (p) { return p.role === 'mafia' && lv.b[p.id]; }).map(function (p) { return lv.b[p.id]; });
      if (mb.length >= 2) opts.push({ k: 'vote', v: mb.every(function (c) { return c === mb[0]; }) ? 'same' : 'split' });
      else if (mb.length === 1 && lv.top) opts.push({ k: 'votetop', v: mb[0] === lv.top ? 'yes' : 'no' });
    }
    if (opts.length) h = opts[Math.floor(Math.random() * opts.length)];
  }
  if (!h) {
    var size = alive.length >= 10 ? 4 : 3;
    if (!maf.length || oth.length < size - 1 || alive.length <= size) return;   // 너무 적게 남으면 힌트가 곧 정답이 된다
    var last = (st.hints || []).filter(function (x) { return x.k === 'group'; }).pop(), ids, tries = 0;
    do {
      ids = [shuffle_(maf.slice())[0].id].concat(shuffle_(oth.slice()).slice(0, size - 1).map(function (p) { return p.id; }));
      ids = shuffle_(ids);
    } while (last && ids.slice().sort().join() === last.ids.slice().sort().join() && ++tries < 6);
    h = { k: 'group', ids: ids, n: 1 };
  }
  h.r = st.round;
  if (!st.hints) st.hints = [];
  st.hints.push(h);
  if (st.hints.length > 12) st.hints = st.hints.slice(-12);
}
function hintsView_(st) {
  if (st.status === 'lobby' || !st.hints || !st.hints.length) return null;
  return st.hints.map(function (h) {
    var o = { r: h.r, k: h.k };
    if (h.k === 'group') { o.n = h.n; o.names = h.ids.map(function (id) { var p = byId_(st, id); return p ? p.name : '?'; }); } else o.v = h.v;
    return o;
  });
}

function closeVote_(st) {
  var vt = st.vote;
  vt.open = false;
  /* 힌트용: 마지막 투표의 표와 최다 득표자를 적어 둔다 */
  var tl = tally_(vt), best = 0, tops = [];
  Object.keys(tl).forEach(function (k) { if (tl[k] > best) { best = tl[k]; tops = [k]; } else if (tl[k] === best && best > 0) tops.push(k); });
  var bcopy = {}; Object.keys(vt.ballots).forEach(function (k) { bcopy[k] = vt.ballots[k]; });
  st.lastVote = { r: vt.round, yn: !!vt.yn, b: bcopy, top: tops.length === 1 && tops[0] !== 'none' ? tops[0] : '' };
  vt.total = st.players.filter(function (p) { return pubAlive_(st, p); }).length;
  return vt;
}

function resolveDay_(st, cfg) {
  var dead = [], vt = st.vote;
  if (!vt || !vt.open) return dead;
  closeVote_(st);
  var t = tally_(vt), best = 0, tops = [];
  Object.keys(t).forEach(function (k) {
    if (t[k] > best) { best = t[k]; tops = [k]; } else if (t[k] === best) tops.push(k);
  });
  vt.exec = (best > 0 && tops.length === 1 && tops[0] !== 'none') ? tops[0] : '';
  if (vt.exec) die_(st, byId_(st, vt.exec), cfg, dead);
  return dead;
}

function winCheck_(st, logs) {
  var m = 0, o = 0;
  st.players.forEach(function (p) { if (p.alive) { if (p.role === 'mafia') m++; else o++; } });
  var w = m === 0 ? 'citizen' : (m >= o ? 'mafia' : '');
  if (!w) return false;
  if (st.vote && st.vote.open) closeVote_(st);
  st.status = 'ended'; st.winner = w;
  logs.push(log_(st, '게임 종료: ' + WIN_KO[w]));
  logs.push(log_(st, '역할: ' + st.players.map(function (p) { return p.name + '=' + ROLE_KO[p.role]; }).join(', ')));
  return true;
}

function advanceAuto_(st, cfg, logs) {
  var dead;
  if (st.intro) { endIntro_(st, cfg, logs); return; }
  if (st.phase === 'night') {
    var kp = st.players.filter(function (p) { return p.alive && p.role === 'mafia' && (st.night.kill || {})[p.id]; }).map(function (p) { return st.night.kill[p.id]; });
    dead = resolveNight_(st, cfg);
    if (cfg.opts.story) { st.storySeq = (st.storySeq || 0) + 1; st.story = { id: st.storySeq, r: st.round, names: dead.map(function (p) { return p.name; }), at: Date.now() };
      if (dead.length === 1 && st.pre && st.pre.r === st.round) { st.story.ko = st.pre.ko; st.story.en = st.pre.en; st.story.ai = true; }
      st.pre = null; }
    else st.story = null;
    logs.push(log_(st, dead.length ? '밤사이 사망: ' + names_(dead) : '밤사이 사망자 없음'));
    st.phase = 'day'; st.ready = {}; st.dayEnd = 0; st.nightEnd = 0;
    if (!winCheck_(st, logs)) {
      beginDay_(st, cfg, kp);
    }
  } else {
    var vt = st.vote;
    dead = resolveDay_(st, cfg);
    if (vt) { appendVotes_(st, vt); }
    logs.push(log_(st, dead.length ? '투표로 처형: ' + names_(dead) : '투표 결과 처형 없음'));
    st.ready = {}; st.dayEnd = 0;
    if (!winCheck_(st, logs)) { st.round++; st.phase = 'night'; st.night = newNight_(); snapComp_(st); st.preWant = !!(cfg.opts.story && cfg.gk); st.pre = null; startNight_(st, cfg); }
  }
}

/* ───────────── 진행자 로그인 (동시에 한 곳만) ───────────── */

function getHost_() {
  var c = cache_().get('host');
  if (c) { try { return JSON.parse(c); } catch (e) {} }
  var p = props_().getProperty('host');
  if (!p) return null;
  try { cache_().put('host', p, ST_TTL); return JSON.parse(p); } catch (e) { return null; }
}
function setHost_(h) {
  if (h) { var s = JSON.stringify(h); props_().setProperty('host', s); cache_().put('host', s, ST_TTL); }
  else { props_().deleteProperty('host'); cache_().remove('host'); }
}

function hostLogin_(q) {
  var cfg = refreshCfg_();
  if (!cfg.pw) throw fail_('NO_PW');
  if (String(q.pw == null ? '' : q.pw).trim() !== cfg.pw) { Utilities.sleep(700); throw fail_('BAD_PW'); }
  return withLock_(function () {
    var h = getHost_(), seen = Number(cache_().get('hostSeen') || 0);
    if (h && !q.force && Date.now() - seen < HOST_ACTIVE_MS) throw fail_('ACTIVE');
    var t = rid_(24);
    setHost_({ t: t, pw: cfg.pw, at: Date.now() });
    cache_().put('hostSeen', String(Date.now()), 600);
    return { ok: true, token: t };
  });
}

function hostAuth_(q, cfg) {
  var h = getHost_();
  if (!h || !q.token || h.t !== String(q.token)) throw fail_('SESSION');
  if (h.pw !== cfg.pw) { setHost_(null); throw fail_('SESSION'); }
  cache_().put('hostSeen', String(Date.now()), 600);
}

function hostLogout_(q) {
  var h = getHost_();
  if (h && q.token && h.t === String(q.token)) { setHost_(null); cache_().remove('hostSeen'); }
  return { ok: true };
}

function hostPoll_(q) {
  var cfg = readCfg_();
  hostAuth_(q, cfg);
  if (cache_().get('dirty')) {
    var lock = LockService.getScriptLock();
    if (lock.tryLock(1500)) { try { syncSheets_(loadState_()); } finally { lock.releaseLock(); } }
  }
  var hc = cache_().getAll(['v', 'dl', 'sw']), cv = hc.v;
  var due = (Number(hc.dl || 0) > 0 && Date.now() >= Number(hc.dl)) || hc.sw === '1';
  if (!due && q.v && cv && String(q.v) === cv + '.' + cfg.h) return { ok: true, same: true };
  var st = loadState_();
  if (autoDeadline_(st) && Date.now() >= autoDeadline_(st)) { expireDay_(cfg); st = loadState_(); }
  st = storyTick_(st, cfg);
  if (hc.sw === '1' && q.v && String(q.v) === ver_(st, cfg)) return { ok: true, same: true };
  return { ok: true, v: ver_(st, cfg), s: hostView_(st, cfg) };
}

/* ───────────── 진행자 조작 ───────────── */

function hostOp_(q) {
  var cfg = readCfg_();
  hostAuth_(q, cfg);
  var op = String(q.op || '');

  if (op === 'cfg') {
    var key = String(q.key || ''), val = q.value;
    if (SPECIAL.indexOf(key) >= 0) {
      val = int_(val);
      if (key === 'lover' && val % 2) throw fail_('PAIR');
      writeSetting_(key, val);
    } else if (['reveal', 'mafiaKnow', 'showComp', 'autoPub', 'loverDie'].indexOf(key) >= 0) {
      writeSetting_(key, !!val);
    } else if (key === 'compMode') {
      writeSetting_('compMode', val === 'every3' ? '3판마다' : (val === 'off' ? '비공개' : '공개'));
    } else if (key === 'hintMode') {
      writeSetting_('hintMode', val === 'daily' ? '매일' : (val === 'alt' ? '이틀마다' : '없음'));
    } else if (key === 'allChat' || key === 'story' || key === 'deadSee' || key === 'lastWords') {
      writeSetting_(key, !!val);
      if (key === 'story') { ensureSettingRow_('geminiKey'); ensureSettingRow_('geminiModel'); }   // 키를 넣을 칸을 미리 만들어 둔다
    } else if (key === 'dayLimit') {
      writeSetting_('dayLimit', Math.min(60, int_(val)));
    } else if (key === 'nightLimit') {
      writeSetting_('nightLimit', Math.min(30, int_(val)));
    } else if (key === 'mode') {
      writeSetting_('mode', val === 'auto' ? '진행자 없음' : '진행자 있음');
    } else throw fail_('NO_SETTING');
    cfg = refreshCfg_();
    var s0 = loadState_();
    return { ok: true, v: ver_(s0, cfg), s: hostView_(s0, cfg) };
  }

  return withLock_(function () {
    var st = loadState_(), logs = [], sync = false, p, i;
    switch (op) {
      case 'add':
        if (st.status !== 'lobby') throw fail_('STATE');
        var nm = cleanName_(q.name);
        if (!nm) throw fail_('NAME');
        if (st.players.some(function (x) { return normName_(x.name) === normName_(nm); })) throw fail_('NAME_TAKEN');
        if (st.players.length >= MAX_PLAYERS) throw fail_('FULL');
        st.players.push({ id: rid_(8), key: '', name: nm, role: '', pair: 0, alive: true, dr: 0, dp: '', open: true });
        sync = true; break;

      case 'kick':
        p = byId_(st, q.pid); if (!p) throw fail_('NO_PLAYER');
        st.players = st.players.filter(function (x) { return x.id !== p.id; });
        delete st.ready[p.id];
        props_().deleteProperty('av_' + p.id);
        if (st.vote) { delete st.vote.ballots[p.id]; }
        logs.push(log_(st, '내보냄: ' + p.name));
        if (st.mode === 'auto' && st.status === 'playing') { if (!winCheck_(st, logs) && allReady_(st)) advanceAuto_(st, cfg, logs); }
        sync = true; break;

      case 'reopen':
        p = byId_(st, q.pid); if (!p) throw fail_('NO_PLAYER');
        p.open = true; p.key = ''; sync = true; break;

      case 'start':
        if (st.status !== 'lobby') throw fail_('STATE');
        if (st.players.length < 3) throw fail_('FEW');
        st.mode = cfg.mode;
        if (q.random || st.mode === 'auto') randomRoles_(st, cfg);
        else manualRoles_(st, q.roles || {});
        if (st.mode === 'auto') {
          var mc = st.players.filter(function (x) { return x.role === 'mafia'; }).length;
          if (mc < 1 || mc * 2 >= st.players.length) throw fail_('BALANCE');
        }
        st.status = 'playing'; st.round = 1; st.phase = 'night'; st.winner = ''; st.vote = null;
        st.intro = true; st.first = false; st.nightEnd = 0; st.willSeq = 0; st.dchat = []; st.story = null; st.dayEnd = 0; st.pub = []; st.hints = []; st.lastVote = null; st.compSnap = null; snapComp_(st);
        st.game = (st.game || 0) + 1;
        st.night = newNight_(); st.ready = {}; st.inv = []; st.shot = {}; st.chat = []; st.chatSeq = 0;
        logs.push(log_(st, '게임 시작 (' + (st.mode === 'auto' ? '진행자 없음' : '진행자 있음') + ', ' + st.players.length + '명)'));
        if (st.mode !== 'auto') logs.push(log_(st, '역할: ' + st.players.map(function (x) { return x.name + '=' + ROLE_KO[x.role]; }).join(', ')));
        sync = true; break;

      case 'alive':
        if (st.status !== 'playing') throw fail_('STATE');
        var ids = q.pids || (q.pid ? [q.pid] : []), alive = !!q.alive;
        ids.forEach(function (id) {
          var x = byId_(st, id);
          if (!x || x.alive === alive) return;
          x.alive = alive; x.dr = alive ? 0 : st.round; x.dp = alive ? '' : st.phase;
          if (!alive) delete st.ready[x.id];
          if (alive) { delete x.lw; delete x.lwAt; delete x.lwR; delete x.lwP; }
          logs.push(log_(st, (alive ? '되살림: ' : '사망: ') + x.name));
        });
        if (st.mode === 'auto') { if (!winCheck_(st, logs) && allReady_(st)) advanceAuto_(st, cfg, logs); }
        sync = true; break;

      case 'next':
        if (st.status !== 'playing') throw fail_('STATE');
        if (st.mode === 'auto') { advanceAuto_(st, cfg, logs); sync = true; break; }
        if (st.intro) { endIntro_(st, cfg, logs); break; }
        if (st.phase === 'night') { st.phase = 'day'; beginDay_(st, cfg, null); } else { st.round++; st.phase = 'night'; snapComp_(st); startNight_(st, cfg); }
        if (st.vote && !st.vote.open) st.vote = null;
        logs.push(log_(st, st.round + '번째 ' + PHASE_KO[st.phase] + ' 시작'));
        break;

      case 'prev':
        if (st.status !== 'playing' || st.mode === 'auto' || st.intro) throw fail_('STATE');
        if (st.phase === 'day') { st.phase = 'night'; startNight_(st, cfg); }
        else if (st.round > 1) { st.round--; st.phase = 'day'; startDay_(st, cfg); }
        break;

      case 'openVote':
        if (st.status !== 'playing' || st.mode === 'auto') throw fail_('STATE');
        if (st.vote && st.vote.open) throw fail_('VOTE_OPEN');
        var cands = [];
        (q.cands || []).forEach(function (id) { if (byId_(st, id) && cands.indexOf(id) < 0) cands.push(id); });
        if (!cands.length) throw fail_('NO_CAND');
        st.voteSeq = (st.voteSeq || 0) + 1;
        st.vote = { id: st.voteSeq, round: st.round, phase: st.phase, open: true, pub: !!q.pub, yn: cands.length === 1, cands: cands, ballots: {} };
        logs.push(log_(st, '투표 시작 (' + (q.pub ? '공개' : '비공개') + '): ' + cands.map(function (id) { return byId_(st, id).name; }).join(', ')));
        break;

      case 'closeVote':
        if (!st.vote || !st.vote.open || st.mode === 'auto') throw fail_('NO_VOTE');
        closeVote_(st);
        appendVotes_(st, st.vote);
        var tl = tally_(st.vote);
        logs.push(log_(st, '투표 마감: ' + Object.keys(tl).map(function (k) { return voteLabel_(st, k) + ' ' + tl[k] + '표'; }).join(', ')));
        break;

      case 'clearVote':
        if (st.vote && st.vote.open) throw fail_('VOTE_OPEN');
        st.vote = null; break;

      case 'end':
        if (st.status !== 'playing') throw fail_('STATE');
        if (st.vote && st.vote.open) closeVote_(st);
        st.status = 'ended';
        st.winner = ['mafia', 'citizen', 'lover'].indexOf(q.winner) >= 0 ? q.winner : '';
        logs.push(log_(st, '게임 종료: ' + WIN_KO[st.winner]));
        if (st.mode === 'auto') logs.push(log_(st, '역할: ' + st.players.map(function (x) { return x.name + '=' + ROLE_KO[x.role]; }).join(', ')));
        sync = true; break;

      case 'newGame':
        st.status = 'lobby'; st.round = 0; st.phase = 'night'; st.winner = ''; st.vote = null;
        st.night = newNight_(); st.ready = {}; st.inv = []; st.shot = {}; st.chat = [];
        st.players.forEach(function (x) { x.role = ''; x.pair = 0; x.alive = true; x.dr = 0; x.dp = ''; delete x.lw; delete x.lwAt; delete x.lwR; delete x.lwP; });
        sync = true; break;

      case 'resetAll':
        st.players.forEach(function (x) { props_().deleteProperty('av_' + x.id); });
        var keep = { v: st.v, game: st.game };
        st = newState_(keep);
        sync = true; break;

      default: throw fail_('UNKNOWN');
    }
    saveState_(st);
    if (sync) syncSheets_(st);
    appendLogs_(logs);
    return { ok: true, v: ver_(st, cfg), s: hostView_(st, cfg) };
  });
}

function voteLabel_(st, k) {
  if (k === 'yes') return '찬성';
  if (k === 'no') return '반대';
  if (k === 'none') return '처형 안 함';
  var p = byId_(st, k);
  return p ? p.name : '?';
}

function shuffle_(a) {
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function randomRoles_(st, cfg) {
  var n = st.players.length, bag = [], sum = 0;
  SPECIAL.forEach(function (k) { sum += cfg.counts[k]; for (var i = 0; i < cfg.counts[k]; i++) bag.push(k); });
  if (cfg.counts.lover % 2) throw fail_('PAIR');
  if (sum > n) throw fail_('TOO_MANY');
  while (bag.length < n) bag.push('citizen');
  shuffle_(bag);
  var lv = 0;
  st.players.forEach(function (p, i) {
    p.role = bag[i]; p.pair = 0; p.alive = true; p.dr = 0; p.dp = ''; delete p.lw; delete p.lwAt; delete p.lwR; delete p.lwP;
    if (p.role === 'lover') { p.pair = Math.floor(lv / 2) + 1; lv++; }
  });
}

function manualRoles_(st, roles) {
  var pairs = {};
  st.players.forEach(function (p) {
    var r = roles[p.id] || {};
    p.role = ALL_ROLES.indexOf(r.role) >= 0 ? r.role : 'citizen';
    p.pair = p.role === 'lover' ? Math.max(1, int_(r.pair)) : 0;
    p.alive = true; p.dr = 0; p.dp = ''; delete p.lw; delete p.lwAt; delete p.lwR; delete p.lwP;
    if (p.pair) pairs[p.pair] = (pairs[p.pair] || 0) + 1;
  });
  Object.keys(pairs).forEach(function (k) { if (pairs[k] !== 2) throw fail_('PAIR'); });
}

/* ───────────── 시트에 기록 남기기 ───────────── */

function markDirty_() { try { cache_().put('dirty', '1', 600); } catch (e) {} }

function log_(st, text) {
  return [new Date(), st.game || 0, st.round || '', st.round ? PHASE_KO[st.phase] : '', text];
}

function appendLogs_(rows) {
  if (!rows || !rows.length) return;
  try {
    var sh = ss_().getSheetByName(SH.LOG);
    if (sh) sh.getRange(sh.getLastRow() + 1, 1, rows.length, 5).setValues(rows);
  } catch (e) {}
}

function appendVotes_(st, vt) {
  try {
    var sh = ss_().getSheetByName(SH.VOTES);
    if (!sh) return;
    var now = new Date(), rows = [], t = tally_(vt), kind = vt.pub ? '공개' : '비공개';
    if (vt.pub) {
      Object.keys(vt.ballots).forEach(function (id) {
        var w = byId_(st, id);
        rows.push([now, st.game || 0, vt.round, PHASE_KO[vt.phase], kind, w ? w.name : '?', voteLabel_(st, vt.ballots[id]), '']);
      });
    }
    Object.keys(t).forEach(function (k) {
      rows.push([now, st.game || 0, vt.round, PHASE_KO[vt.phase], kind, '(합계)', voteLabel_(st, k), t[k]]);
    });
    if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, 8).setValues(rows);
  } catch (e) {}
}

function syncSheets_(st) {
  try {
    var sh = ss_().getSheetByName(SH.PLAYERS);
    if (!sh) return;
    var hide = st.mode === 'auto' && st.status === 'playing';
    var rows = st.players.map(function (p, i) {
      var role = '';
      if (st.status !== 'lobby' && p.role) role = hide ? '비공개 (게임 중)' : ROLE_KO[p.role] + (p.pair ? ' ' + p.pair + '조' : '');
      return [i + 1, p.name, role, st.status === 'lobby' ? '대기' : (p.alive ? '생존' : '사망'),
        p.alive || !p.dr ? '' : p.dr + '번째 ' + PHASE_KO[p.dp], p.key && !p.open ? '연결됨' : '기기 없음'];
    });
    var last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, 6).clearContent();
    if (rows.length) sh.getRange(2, 1, rows.length, 6).setValues(rows);
    cache_().remove('dirty');
  } catch (e) {}
}

/* ───────────── 처음 한 번: 시트 만들기 ───────────── */

function setup() {
  var ss = ss_();
  var FONT = 'Noto Sans KR', INK = '#171231', LAMP = '#FFCB5C', PAPER = '#FFF8E1', SOFT = '#F3F1FA';

  function sheet(name) { return ss.getSheetByName(name) || ss.insertSheet(name); }
  function head(sh, cols) {
    sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground(INK).setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, sh.getMaxRows(), cols.length).setFontFamily(FONT).setVerticalAlignment('middle');
  }

  [SH.SET, SH.PLAYERS, SH.LOG, SH.VOTES, SH.LINKS].forEach(sheet);

  // 설정
  var s = sheet(SH.SET);
  var has = readSettingRows_();
  if (has.pw == null) {
    s.clear();
    var rows = [
      ['리프트 마피아 설정', '', '', ''],
      ['노란 칸만 바꾸면 됩니다. 바꾼 내용은 몇 초 안에 게임에 반영됩니다.', '', '', ''],
      ['', '', '', ''],
      ['진행자 비밀번호', '0000', '진행자 페이지에 로그인할 때 쓰는 비밀번호입니다. 꼭 바꿔 주세요.', 'pw'],
      ['게임 모드', '진행자 있음', '진행자 있음: 진행자가 밤·낮과 사망을 직접 진행 / 진행자 없음: 앱이 밤의 선택과 투표를 자동으로 진행', 'mode'],
      ['', '', '', ''],
      ['역할', '인원', '설명', ''],
      ['마피아 Mafia', 2, '밤마다 한 명을 제거합니다.', 'mafia'],
      ['경찰 Police', 1, '밤마다 한 명이 마피아인지 확인합니다.', 'police'],
      ['의사 Doctor', 1, '밤마다 한 명을 살립니다.', 'doctor'],
      ['비질란테 Vigilante', 0, '게임 중 한 번, 밤에 한 명을 처단할 수 있습니다.', 'vigilante'],
      ['러버 Lover', 0, '2의 배수로 입력합니다 (0, 2, 4 …). 두 명씩 짝이 됩니다.', 'lover'],
      ['참가자 (자동)', "=COUNTA('" + SH.PLAYERS + "'!B2:B)", '지금 참가한 인원입니다.', ''],
      ['시민 Citizen (자동)', '=B13-SUM(B8:B12)', '참가자에서 위 역할 인원을 뺀 나머지가 시민이 됩니다.', ''],
      ['', '', '', ''],
      ['옵션', '', '', ''],
      ['사망자 역할 공개', false, '체크하면 죽은 사람의 역할이 모두에게 보입니다.', 'reveal'],
      ['마피아끼리 서로 확인', true, '체크하면 마피아가 자기 화면에서 동료 마피아를 볼 수 있습니다. (진행자 없는 모드에서는 항상 보입니다)', 'mafiaKnow'],
      ['역할 구성 공개', true, '체크하면 마피아 몇 명, 경찰 몇 명인지 모두에게 보입니다.', 'showComp'],
      ['진행자 없는 모드: 낮 투표 공개', true, '체크하면 누가 누구에게 투표했는지 결과에 보입니다. 해제하면 득표수만 보입니다.', 'autoPub'],
      ['진행자 없는 모드: 러버 함께 죽음', true, '체크하면 러버 한 명이 죽을 때 짝도 함께 죽습니다.', 'loverDie'],
      [ADDED_SETTINGS.dayLimit[0], 0, ADDED_SETTINGS.dayLimit[1], 'dayLimit'],
      [ADDED_SETTINGS.compMode[0], '공개', ADDED_SETTINGS.compMode[1], 'compMode'],
      [ADDED_SETTINGS.allChat[0], false, ADDED_SETTINGS.allChat[1], 'allChat'],
      [ADDED_SETTINGS.hintMode[0], '없음', ADDED_SETTINGS.hintMode[1], 'hintMode'],
      [ADDED_SETTINGS.story[0], false, ADDED_SETTINGS.story[1], 'story'],
      [ADDED_SETTINGS.geminiKey[0], '', ADDED_SETTINGS.geminiKey[1], 'geminiKey'],
      [ADDED_SETTINGS.geminiModel[0], '', ADDED_SETTINGS.geminiModel[1], 'geminiModel']
    ];
    s.getRange(1, 1, rows.length, 4).setValues(rows);
    s.getRange(1, 1, s.getMaxRows(), 4).setFontFamily(FONT).setVerticalAlignment('middle').setWrap(true);
    s.getRange('A1').setFontSize(18).setFontWeight('bold').setFontColor(INK);
    s.getRange('A2').setFontColor('#6B6790');
    s.getRange('A1:C1').merge(); s.getRange('A2:C2').merge();
    [7, 16].forEach(function (r) { s.getRange(r, 1, 1, 3).setFontWeight('bold').setBackground(INK).setFontColor('#FFFFFF'); });
    s.getRange('A4:A5').setFontWeight('bold'); s.getRange('A8:A14').setFontWeight('bold'); s.getRange('A17:A28').setFontWeight('bold');
    s.getRange('B4').setNumberFormat('@').setValue('0000');
    s.getRange('B4:B5').setBackground(PAPER).setHorizontalAlignment('center').setFontWeight('bold');
    s.getRange('B8:B12').setBackground(PAPER).setHorizontalAlignment('center').setFontWeight('bold').setFontSize(13);
    s.getRange('B13:B14').setBackground(SOFT).setHorizontalAlignment('center').setFontWeight('bold').setFontSize(13);
    s.getRange('B17:B21').insertCheckboxes().setBackground(PAPER).setHorizontalAlignment('center');
    s.getRange('B22:B28').setBackground(PAPER).setHorizontalAlignment('center').setFontWeight('bold');
    s.getRange('C4:C28').setFontColor('#6B6790').setFontSize(10);
    s.getRange('B5').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['진행자 있음', '진행자 없음'], true).setAllowInvalid(false).build());
    s.getRange('B8:B11').setDataValidation(SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false).setHelpText('0 이상의 숫자를 입력하세요.').build());
    s.getRange('B12').setDataValidation(SpreadsheetApp.newDataValidation().requireFormulaSatisfied('=AND(ISNUMBER(B12),B12>=0,MOD(B12,2)=0)').setAllowInvalid(false).setHelpText('러버는 2의 배수로 입력하세요 (0, 2, 4 …).').build());
    s.setConditionalFormatRules([SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0).setBackground('#FFD6DC').setFontColor('#B00020').setRanges([s.getRange('B14')]).build()]);
    s.setColumnWidth(1, 250); s.setColumnWidth(2, 130); s.setColumnWidth(3, 560);
    s.hideColumns(4);
    s.setRowHeights(4, 18, 34);
    s.setFrozenRows(0);
  }

  // 참가자 · 기록 · 투표
  var p = sheet(SH.PLAYERS);
  head(p, ['번호', '이름', '역할', '상태', '사망 시점', '기기']);
  p.getRange('H1').setValue('이 시트는 게임이 자동으로 채웁니다. 참가자 관리는 진행자 페이지에서 하세요.').setFontColor('#6B6790').setFontFamily(FONT);
  p.setColumnWidth(1, 60); p.setColumnWidth(2, 160); p.setColumnWidth(3, 150); p.setColumnWidth(4, 90); p.setColumnWidth(5, 120); p.setColumnWidth(6, 100);

  var l = sheet(SH.LOG);
  head(l, ['시각', '게임', '라운드', '단계', '내용']);
  l.getRange('A2:A').setNumberFormat('MM/dd HH:mm:ss');
  l.setColumnWidth(1, 130); l.setColumnWidth(2, 60); l.setColumnWidth(3, 70); l.setColumnWidth(4, 60); l.setColumnWidth(5, 640);

  var v = sheet(SH.VOTES);
  head(v, ['시각', '게임', '라운드', '단계', '방식', '투표자', '선택', '득표']);
  v.getRange('A2:A').setNumberFormat('MM/dd HH:mm:ss');
  v.setColumnWidth(1, 130); v.setColumnWidth(6, 140); v.setColumnWidth(7, 140);

  // 링크
  var k = sheet(SH.LINKS);
  if (!k.getRange('A4').getValue()) {
    k.clear();
    k.getRange(1, 1, 10, 2).setValues([
      ['리프트 마피아 링크', ''],
      ['웹앱 배포 주소를 노란 칸에 붙여 넣으면 아래에 모든 페이지의 전체 주소가 나옵니다.', ''],
      ['', ''],
      ['웹앱 배포 주소 (…/exec)', ''],
      ['게임 주소 (GitHub Pages)', SITE_URL],
      ['', ''],
      ['페이지', '전체 주소'],
      ['플레이어 (참가자가 여는 주소)', '=IF(B5="","",B5)'],
      ['진행자', '=IF(B5="","",B5&"host/")'],
      ['대시보드 (TV·스크린)', '=IF(B5="","",B5&"tv/")']
    ]);
    k.getRange('A11:B11').setValues([['서버 연결 확인', '=IF(B4="","배포 주소를 넣어 주세요",B4&"?a=ping")']]);
    k.getRange(1, 1, k.getMaxRows(), 2).setFontFamily(FONT).setVerticalAlignment('middle');
    k.getRange('A1').setFontSize(18).setFontWeight('bold').setFontColor(INK);
    k.getRange('A2').setFontColor('#6B6790');
    k.getRange('A7:B7').setFontWeight('bold').setBackground(INK).setFontColor('#FFFFFF');
    k.getRange('A4:A5').setFontWeight('bold'); k.getRange('A8:A11').setFontWeight('bold');
    k.getRange('B4:B5').setBackground(PAPER);
    k.setColumnWidth(1, 280); k.setColumnWidth(2, 640);
    k.setRowHeights(4, 8, 34);
  }

  var first = ss.getSheetByName('시트1') || ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);
  ss.setActiveSheet(s); ss.moveActiveSheet(1);
  if (/^(제목 없는|Untitled)/.test(ss.getName())) ss.rename('리프트 마피아 (LIFT Mafia)');
  try { cache_().remove('cfg'); } catch (e) {}
}
