/**
 * EV 충전 (LA 나성순복음교회) · Google Apps Script 서버
 *
 * 구글 시트에 붙어서 동작합니다. 화면은 GitHub Pages(lafgc/ev)에 있고,
 * 이 스크립트는 기록 · 알림(앱 푸시 + 이메일) · 대기 순서를 맡습니다.
 *
 * 처음 한 번만:
 *   1) setup 함수를 실행하고 권한을 허용합니다. (시트와 1분 타이머가 만들어집니다)
 *   2) 배포 › 새 배포 › 웹 앱 (실행: 나, 액세스 권한: 모든 사용자)
 *   3) 「주소」 시트 B3 칸에 배포 주소(…/exec)를 붙여 넣습니다.
 *
 * @OnlyCurrentDoc
 */

var SITE = 'https://jyy20423-cloud.github.io/lafgc/ev/';
var TZ = 'America/Los_Angeles';
var SH = { SET: '설정', LINK: '주소', LOG: '이용기록', USER: '회원' };
var MIN = 60000;
var KINDS = ['cuv', 'sedan', 'suv', 'truck', 'van'];
var COLORS = { white: ['흰색', 'White'], silver: ['은색', 'Silver'], gray: ['회색', 'Gray'], black: ['검정', 'Black'], blue: ['파랑', 'Blue'], red: ['빨강', 'Red'] };

var SET_ROWS = [
  ['adminPw', '관리자 비밀번호', '', '관리자 페이지에 들어갈 때 씁니다'],
  ['hours', '권장 사용 시간 (시간)', 3, '이 시간이 지나면 앱과 이메일로 알립니다'],
  ['repeatMin', '반복 알림 간격 (분)', 30, '권장 시간이 지난 뒤, 기다리는 분이 있으면 체크아웃할 때까지 이 간격으로 알립니다'],
  ['preMin', '미리 알림 (분 전)', 15, '권장 시간이 끝나기 전에 한 번 알립니다. 0이면 보내지 않습니다'],
  ['extendMin', '연장 시간 (분)', 30, '대기자가 없을 때만 연장할 수 있습니다'],
  ['queueMax', '대기 인원', 3, '최대 대기 인원'],
  ['turnMin', '차례 유지 시간 (분)', 10, '차례가 된 분이 이 시간 안에 체크인하지 않으면 다음 분께 넘어갑니다'],
  ['radius', '허용 거리 (m)', 100, '충전기에서 이 거리 안에서만 체크인과 대기 등록을 할 수 있습니다'],
  ['lat', '충전기 위도', '', '관리자 페이지의 「현재 위치 저장」을 누르면 자동으로 들어갑니다'],
  ['lng', '충전기 경도', '', '위와 같음'],
  ['sunBlock', '주일 사용 제한', '예', '예 / 아니오'],
  ['sunFrom', '주일 제한 시작', '00:00', '24시간 형식 (예: 06:00)'],
  ['sunTo', '주일 제한 끝', '13:30', '24시간 형식 (예: 13:30)'],
  ['sunMsg', '주일 안내 문구', '주일예배 영아부 아기들의 안전한 이동과 주차장 질서를 위해 전기차 충전기를 사용할 수 없습니다.', ''],
  ['sunMsgEn', '주일 안내 문구 (영어)', 'The EV charger is closed during Sunday worship to keep our Infant Department babies safe and the parking lot orderly.', ''],
  ['keepDays', '연락처 보관 기간 (일)', 90, '이 기간이 지난 이용기록에서 전화번호와 이메일을 지웁니다'],
  ['stillH', '오래 충전 확인 (시간)', 5, '체크인하고 이 시간이 지나면 「아직 충전 중이신가요?」를 한 번 보냅니다. 0이면 보내지 않습니다']
];

/* ───────── 웹앱 입구 ───────── */

function doGet(e) {
  if (e && e.parameter && e.parameter.a === 'ping') return out_({ ok: true, app: 'lafgc-ev', ready: !!prop_('vapid'), time: new Date().toISOString() });
  return HtmlService.createHtmlOutput('<meta name="viewport" content="width=device-width"><p style="font:18px sans-serif;padding:24px"><a target="_top" href="' + SITE + '">EV 충전 앱 열기</a></p>');
}

function doPost(e) {
  var q;
  try { q = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return out_({ ok: false, err: 'BAD' }); }
  MORE = false; MEMO = null;
  try { var r = route_(q); if (MORE) r.more = 1; return out_(r); }
  catch (err) {
    if (err && err.code) return out_({ ok: false, err: err.code, info: err.info, more: MORE ? 1 : undefined });
    console.error(err && err.stack || err);
    return out_({ ok: false, err: 'SERVER' });
  }
}

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(code, info) { var e = new Error(code); e.code = code; e.info = info; throw e; }

function route_(q) {
  if (!prop_('mig')) locked_(function () { });   // 처음 한 번: 시트의 회원을 가져옴
  switch (q.a) {
    case 'state': return state_(q);
    case 'send': sendLater_(); toSheet_(); MORE = false; return { ok: true };
    case 'save': return locked_(function () { return saveGo_(q); }, true);
    case 'checkin': return locked_(function () { return checkin_(q); }, true);
    case 'checkout': return locked_(function () { return checkout_(q); }, true);
    case 'extend': return locked_(function () { return extend_(q); }, true);
    case 'join': return locked_(function () { return join_(q); }, true);
    case 'leave': return locked_(function () { return leave_(q); }, true);
    case 'vacant': return locked_(function () { return vacant_(q); }, true);
    case 'nudge': return locked_(function () { return nudge_(q); }, true);
    case 'push': return locked_(function () { return pushSave_(q); }, true);
    case 'find': return locked_(function () { return find_(q); }, true);
    case 'code': return locked_(function () { return code_(q); }, true);
    case 'restore': return locked_(function () { return restore_(q); });
    case 'forget': return locked_(function () { return forget_(q); }, true);
    case 'outInfo': return outInfo_(q);
    case 'outByLink': return locked_(function () { return outByLink_(q); }, true);
    case 'adminLogin': return adminLogin_(q);
    case 'admin': var ar = locked_(function () { return admin_(q); }); ar.log = logView_(); return ar;
  }
  fail_('BAD');
}

// 자물쇠를 잡고 일하고, 푸시 · 이메일은 자물쇠를 푼 뒤에 보냅니다 (다른 사람이 기다리지 않게)
var OUTBOX = [], MORE = false;
function locked_(fn, later) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) fail_('BUSY');
  var r, bad = null;
  try {
    MEMO = null; OUTBOX = [];
    if (!prop_('mig')) importUsers();
    advance_();
    try { r = fn(); } catch (x) { bad = x; }   // 거절되어도 그 사이 생긴 알림(차례 등)은 꼭 보냄
    if (later && OUTBOX.length) stash_();
  } finally { lock.releaseLock(); }
  flush_();
  if (bad) throw bad;
  return r;
}
// 누른 분이 기다리지 않게, 알림은 적어 두고 화면이 먼저 답을 받은 뒤 보냄 (앱이 바로 부르고, 못 부르면 1분 안에 tick 이 보냄)
function stash_() {
  var o = prop_('ob'), s = JSON.stringify((o ? JSON.parse(o) : []).concat(OUTBOX));
  if (s.length > 2900) return;   // 너무 길면 지금 바로 보냄
  setP_('ob', s); OUTBOX = []; MORE = true;
}
function sendLater_() {
  MEMO = null;
  if (!prop_('ob')) return;
  var lock = LockService.getScriptLock(), o; if (!lock.tryLock(10000)) return;
  try { MEMO = null; o = prop_('ob'); if (o) setP_('ob', ''); } finally { lock.releaseLock(); }
  if (o) { OUTBOX = JSON.parse(o); flush_(); }
}
// 시트에서 설정이나 회원을 고치면 바로 반영
function onEdit(e) {
  var n = e && e.range ? e.range.getSheet().getName() : SH.SET;
  if (n === SH.SET) readCfg_();
  if (n === SH.USER) {
    var v = e.range.getSheet().getRange(e.range.getRow(), 1, e.range.getNumRows(), UH.length).getValues();
    v.forEach(function (x) { var u = x[0] && userById_(String(x[0])); if (!u) return; var m = rowU_(x); ['name', 'phone', 'email', 'car', 'plate'].forEach(function (k) { u[k] = m[k]; }); setP_('U_' + u.id, pack_(u)); });
  }
}

/* ───────── 저장소 ───────── */

function props_() { return PropertiesService.getScriptProperties(); }
// 회원 · 상태 · 설정은 모두 스크립트 속성에 있음. 구글 시트가 멈춰도 체크인이 되도록, 시트에는 나중에 옮겨 적기만 함
var MEMO = null;
function all_() { return MEMO || (MEMO = props_().getProperties()); }
function prop_(k) { var v = all_()[k]; return v === undefined ? null : v; }
function setP_(k, v) { props_().setProperty(k, v); if (MEMO) MEMO[k] = String(v); }
function delP_(k) { props_().deleteProperty(k); if (MEMO) delete MEMO[k]; }
// 시트에 옮겨 적을 일 하나를 적어 둠
var QN = 0;
function later_(op) { setP_('Q_' + Date.now() + '_' + ('00' + (++QN % 1000)).slice(-3) + '_' + Utilities.getUuid().slice(0, 4), JSON.stringify(op)); MORE = true; }
// 적어 둔 일을 시트에 옮김. 체크인과 다른 자물쇠를 써서, 시트가 느려도 앱은 기다리지 않음
function toSheet_() {
  MEMO = null;
  if (!Object.keys(all_()).some(function (k) { return k.indexOf('Q_') === 0; })) return true;
  var lock = LockService.getUserLock(); if (!lock.tryLock(500)) return false;   // 다른 쪽에서 옮기는 중이거나 시트가 멈춤
  try {
    MEMO = null;
    var ks = Object.keys(all_()).filter(function (k) { return k.indexOf('Q_') === 0; }).sort(), seen = {};
    ks.forEach(function (k) {
      var o = JSON.parse(all_()[k]);
      if (o[0] === 'u') { if (!seen[o[1]]) { seen[o[1]] = 1; rowPut_(o[1]); } }
      else if (o[0] === 's') { var sh = sheet_(SH.LOG); if (!rowOf_(sh, 10, o[1][9])) sh.getRange(sh.getLastRow() + 1, 1, 1, 10).setNumberFormat('@').setValues([o[1]]); }
      else if (o[0] === 'e') { var lg = sheet_(SH.LOG), n = rowOf_(lg, 10, o[1]); if (n) { lg.getRange(n, 2).setValue(o[2]); lg.getRange(n, 7, 1, 3).setValues([o[3]]); } }
      else if (o[0] === 'c') { var st = sheet_(SH.SET), m = rowOf_(st, 1, o[1]); if (m) st.getRange(m, 2).setValue(o[2]); }
    });
    SpreadsheetApp.flush();
    ks.forEach(delP_);
    return true;
  } finally { lock.releaseLock(); }
}
function rowOf_(sh, col, val) {
  var v = sh.getRange(1, col, Math.max(1, sh.getLastRow()), 1).getValues();
  for (var i = v.length - 1; i >= 0; i--) if (String(v[i][0]).trim() === String(val)) return i + 1;
  return 0;
}
function rowPut_(id) {
  var sh = sheet_(SH.USER), n = rowOf_(sh, 1, id), u = userById_(id);
  if (!u) { if (n > 1) sh.deleteRow(n); return; }
  sh.getRange(n || sh.getLastRow() + 1, 1, 1, UH.length).setNumberFormat('@').setValues([[u.id, u.key, u.name, u.phone, u.email, u.car, u.kind, u.color, u.lang, JSON.stringify(u.push), u.last || '', '', String(u.tot || 0), String(u.cnt || 0), u.plate || '']]);
  heads_(sh);
}
// 시트의 회원과 설정을 스크립트로 가져옴 (이미 있는 회원은 그대로 둠)
function importUsers() {
  var v = sheet_(SH.USER).getDataRange().getValues(), n = 0;
  for (var i = 1; i < v.length; i++) if (v[i][0] && !prop_('U_' + v[i][0])) { setP_('U_' + v[i][0], pack_(rowU_(v[i]))); n++; }
  readCfg_(); setP_('mig', '1');
  console.log('가져온 회원 ' + n + '명, 모두 ' + users_().length + '명');
}
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function sheet_(n) { var s = ss_().getSheetByName(n); if (!s) fail_('SETUP'); return s; }
function getSt_() { var s = prop_('st'); return s ? JSON.parse(s) : { cur: null, q: [], v: 0 }; }
function putSt_(st) { st.v = (st.v || 0) + 1; setP_('st', JSON.stringify(st)); }

function cfg_() { var s = prop_('cfg'); return s ? JSON.parse(s) : readCfg_(); }
function readCfg_() {
  var rows = sheet_(SH.SET).getDataRange().getValues(), byLabel = {}, o = {};
  rows.forEach(function (r) { byLabel[String(r[0]).trim()] = r[1]; });
  SET_ROWS.forEach(function (d) {
    var v = byLabel[d[1]];
    if (d[0] === 'sunFrom' || d[0] === 'sunTo') v = hm_(v, d[2]);
    else if (d[0] === 'lat' || d[0] === 'lng') v = (v === '' || v == null || isNaN(Number(v))) ? null : Number(v);
    else if (typeof d[2] === 'number') v = (v === '' || v == null || isNaN(Number(v)) || Number(v) < 0) ? d[2] : Number(v);
    else v = (v === '' || v == null) ? d[2] : String(v).trim();
    o[d[0]] = v;
  });
  if (!(o.hours > 0)) o.hours = 3;
  if (!(o.repeatMin >= 5)) o.repeatMin = 30;
  o.vapid = prop_('vapidPub');
  var j = JSON.stringify(o); if (prop_('cfg') !== j) setP_('cfg', j);
  return o;
}
// 시트가 "13:30"을 시각으로 바꿔 놓아도 읽을 수 있게
function hm_(v, d) {
  if (v instanceof Date) return Utilities.formatDate(v, ss_().getSpreadsheetTimeZone(), 'HH:mm');
  var m = String(v == null ? '' : v).match(/^\s*(\d{1,2}):(\d{2})/);
  return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : d;
}
function setCfg_(k, v) {
  var label = SET_ROWS.filter(function (d) { return d[0] === k; })[0][1];
  var c = cfg_(); c[k] = v; setP_('cfg', JSON.stringify(c)); later_(['c', label, safe_(v)]);
}
// 시트 수식으로 읽히는 글자 막기
function safe_(v) { return typeof v === 'string' ? v.replace(/^[=\s]+/, '') : v; }
function str_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n); }

/* ───────── 시간 ───────── */

function local_(t) {
  var p = Utilities.formatDate(new Date(t), TZ, 'u,HH,mm,yyyy-MM-dd').split(',');
  return { dow: Number(p[0]) % 7, min: Number(p[1]) * 60 + Number(p[2]), ymd: p[3] };
}
function mins_(hm) { var a = hm.split(':'); return Number(a[0]) * 60 + Number(a[1]); }
// 지금 주일 제한 중인가 → 끝나는 시각, 아니면 0
function blockEnd_(t, c) {
  if (c.sunBlock !== '예') return 0;
  var l = local_(t), f = mins_(c.sunFrom), e = mins_(c.sunTo);
  if (l.dow !== 0 || l.min < f || l.min >= e) return 0;
  return Math.floor(t / MIN) * MIN + (e - l.min) * MIN;
}
// 다음 제한이 시작하는 시각 (하루 안에 없으면 0)
function nextBlock_(t, c) {
  var f = mins_(c.sunFrom);
  if (c.sunBlock !== '예' || mins_(c.sunTo) <= f) return 0;
  var l = local_(t), d = l.dow === 6 ? 1440 - l.min + f : l.dow === 0 && l.min < f ? f - l.min : 0;
  if (!d) return 0;
  var b = Math.floor(t / MIN) * MIN + d * MIN, off = local_(b).min - f;   // 서머타임이 바뀌는 날 보정
  if (off > 720) off -= 1440; if (off < -720) off += 1440;
  return b - off * MIN;
}
function endFor_(start, len, c) { var b = nextBlock_(start, c), e = start + len; return b && b < e ? b : e; }
function clock_(t, en) {
  if (en) return Utilities.formatDate(new Date(t), TZ, 'h:mm a');
  var l = local_(t), h = Math.floor(l.min / 60), m = l.min % 60;
  return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + ('0' + m).slice(-2);
}

/* ───────── 회원 ───────── */
// A id · B 열쇠(해시) · C 이름 · D 전화 · E 이메일 · F 차 · G 차종 · H 색 · I 언어 · J 푸시 · K 마지막 사용 · L (쓰지 않음)
var UH = ['ID', '열쇠', '이름', '전화번호', '이메일', '차량', '차종', '색상', '언어', '푸시', '마지막 사용', '-', '누적 충전 (분)', '충전 횟수', '번호판'];

function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function rowU_(r) {
  return { id: String(r[0]), key: String(r[1]), name: String(r[2]), phone: String(r[3]), email: String(r[4]), car: String(r[5]), kind: String(r[6]), color: String(r[7]), lang: String(r[8]), push: r[9] ? JSON.parse(r[9]) : [], last: String(r[10] || ''), tot: Number(r[12]) || 0, cnt: Number(r[13]) || 0, plate: String(r[14] || '') };
}
function userById_(id) { var s = id && prop_('U_' + id); return s ? JSON.parse(s) : null; }
function users_() { var a = all_(); return Object.keys(a).filter(function (k) { return k.indexOf('U_') === 0; }).map(function (k) { return JSON.parse(a[k]); }).sort(function (x, y) { return x.last < y.last ? 1 : x.last > y.last ? -1 : 0; }); }   // 최근에 쓴 분부터
function pack_(u) { return JSON.stringify({ id: u.id, key: u.key, name: u.name, phone: u.phone, email: u.email, car: u.car, kind: u.kind, color: u.color, lang: u.lang, push: u.push || [], last: u.last || '', tot: u.tot || 0, cnt: u.cnt || 0, plate: u.plate || '' }); }
function putUser_(u) { setP_('U_' + u.id, pack_(u)); later_(['u', u.id]); }
// 기기마다 열쇠 하나 (최근 6대). 'p'가 붙은 열쇠는 전화번호로 불러온 기기: 이메일은 가리고 연락처 변경 · 삭제는 이메일 확인 뒤에만
function keyOk_(u, h) {
  if (!u) return false;
  var l = u.key.split(','); if (l.indexOf(h) >= 0) { u.lim = 0; return true; }
  if (l.indexOf('p' + h) >= 0) { u.lim = 1; return true; }
  return false;
}
function addKey_(u, lim) {
  var key = Utilities.getUuid() + Utilities.getUuid();
  u.key = u.key.split(',').concat([(lim ? 'p' : '') + hash_(key)]).slice(-6).join(','); u.lim = lim ? 1 : 0;
  putUser_(u);
  return key;
}
// 나중에 늘어난 칸의 제목
function heads_(sh) { if (!sh.getRange(1, UH.length).getValue()) sh.getRange(1, 1, 1, UH.length).setValues([UH]); }
// 번호판: 관리자와 본인만 봄. 글자와 숫자만 남김
function plate_(v) { return str_(v, 16).toUpperCase().replace(/[^A-Z0-9가-힣]/g, ''); }
function mask_(e) { return e.replace(/^(.)[^@]*/, '$1***'); }
// 체크인하기 → 전화번호: 등록한 분이면 이름과 차를 불러옴. 충전기 근처에서만
function find_(q) {
  var d = str_(q.phone, 24).replace(/\D/g, ''); if (d.length < 10) fail_('PHONE'); d = d.slice(-10);
  if (!q.out) near_(q, cfg_());   // 체크아웃하려는 분은 거리와 상관없음
  var c = CacheService.getScriptCache(), k = 'fd' + d, n = Number(c.get(k) || 0), a = Number(c.get('fdall') || 0);
  if (n >= 6 || a >= 60) fail_('WAIT');
  c.put(k, String(n + 1), 600); c.put('fdall', String(a + 1), 600);
  var hit = users_().filter(function (u) { return u.phone.replace(/\D/g, '').slice(-10) === d; })[0];
  if (q.out) { var st = getSt_(); if (!hit || !st.cur || st.cur.uid !== hit.id) fail_('NOTMINE'); }   // 지금 충전 중인 분의 번호일 때만 열림
  if (hit) { var key = addKey_(hit, true); return { ok: true, found: 1, me: mine_(hit), key: key }; }
  return { ok: true, found: 0 };
}
function look_(q) {
  if (!q.id || !q.key) return null;
  var u = userById_(String(q.id));
  return keyOk_(u, hash_(String(q.key))) ? u : null;
}
function auth_(q, soft) {
  var u = q.id && q.key ? userById_(String(q.id)) : null;
  if (u && keyOk_(u, hash_(String(q.key)))) return u;
  if (soft) return null;
  fail_('AUTH');
}
function mine_(u) { return { id: u.id, name: u.name, phone: u.phone, email: u.lim ? mask_(u.email) : u.email, car: u.car, kind: u.kind, color: u.color, push: u.push.length, lim: u.lim ? 1 : 0, tot: u.tot || 0, cnt: u.cnt || 0, plate: u.lim && u.plate ? u.plate.charAt(0) + '***' : u.plate || '' }; }

function save_(q) {
  var name = safe_(str_(q.name, 30)), phone = str_(q.phone, 24), email = str_(q.email, 80).toLowerCase(), car = safe_(str_(q.car, 40));
  var u = auth_(q, true); if (u && u.lim) { phone = u.phone; email = u.email || email; }   // 관리자가 이메일 없이 등록한 분은 본인이 넣을 수 있음
  if (!name) fail_('NAME');
  if (phone.replace(/\D/g, '').length < 10 || /[^\d\s()+.\-]/.test(phone)) fail_('PHONE');
  if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(email)) fail_('EMAIL');
  if (!car) fail_('CAR');
  var plate = u && u.plate && /\*/.test(String(q.plate || '')) ? u.plate : plate_(q.plate);   // 가려진 채로 오면 그대로 둠
  if (plate.length < 2 || plate.length > 8) fail_('PLATE');
  var kind = KINDS.indexOf(q.kind) < 0 ? 'cuv' : q.kind, color = COLORS[q.color] ? q.color : 'white', lang = q.lang === 'en' ? 'en' : 'ko';
  var key = null;
  if (!u) {
    if (JSON.stringify(all_()).length > 420000) fail_('FULL');   // 약 500명
    key = Utilities.getUuid() + Utilities.getUuid();
    u = { id: Utilities.getUuid().slice(0, 13), key: hash_(key), push: [], tot: 0, cnt: 0 };
  }
  u.name = safe_(name); u.phone = safe_(phone); u.email = safe_(email); u.car = safe_(car); u.kind = kind; u.color = color; u.lang = lang; u.plate = plate; u.last = now_();
  putUser_(u);
  // 지금 충전 중이거나 대기 중이면 바뀐 정보를 바로 반영
  var st = getSt_(), hit = false;
  [st.cur].concat(st.q).forEach(function (x) { if (x && x.uid === u.id) { x.name = name; x.car = car; x.kind = kind; x.color = color; hit = true; } });
  if (hit) putSt_(st);
  return { ok: true, me: mine_(u), key: key };
}
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }

// 저장과 체크인(대기)을 한 번에: 두 번 오가지 않게
function saveGo_(q) {
  var r = save_(q);
  if (q.then !== 'checkin' && q.then !== 'join') return r;
  q.id = r.me.id; q.key = r.key || q.key;
  try { var s = q.then === 'join' ? join_(q) : checkin_(q); s.saved = { me: r.me, key: r.key }; return s; }
  catch (x) { if (!x || !x.code) throw x; r.bad = { code: x.code, info: x.info }; return r; }
}

// 정보 삭제
function forget_(q) {
  var u = auth_(q), st = getSt_();
  if (u.lim) fail_('VERIFY');
  if (st.cur && st.cur.uid === u.id) fail_('INUSE');
  if (inQ_(st, u.id)) { st.q = st.q.filter(function (x) { return x.uid !== u.id; }); promote_(st); putSt_(st); }
  delP_('U_' + u.id); later_(['u', u.id]);
  return { ok: true };
}

// 다른 기기 · 홈 화면 앱에서 이어 쓰기: 이메일로 6자리 번호
function code_(q) {
  var email = str_(q.email, 80).toLowerCase(), c = CacheService.getScriptCache();
  var k = 'cd' + hash_(email).slice(0, 20), n = Number(c.get(k + 'n') || 0);
  if (n >= 3) fail_('WAIT');
  c.put(k + 'n', String(n + 1), 600);
  var u = users_().filter(function (x) { return x.email.toLowerCase() === email; })[0];
  if (u) {
    var num = String(parseInt(hash_(Utilities.getUuid()).slice(0, 10), 16) % 1000000); while (num.length < 6) num = '0' + num;
    c.put(k, u.id + '|' + num + '|0', 600);
    var en = u.lang === 'en';
    mail_(u, en ? 'EV Charging code: ' + num : 'EV 충전 확인 번호 ' + num, en ? 'Your code is ' + num : '확인 번호는 ' + num + '입니다', en ? 'Enter it in the app within 10 minutes. If you did not ask for this, ignore this email.' : '10분 안에 앱에 입력해 주세요. 요청하지 않으셨다면 이 메일은 무시하셔도 됩니다.', null);
  }
  return { ok: true };   // 등록된 이메일인지 아닌지는 알려 주지 않음
}
function restore_(q) {
  var email = str_(q.email, 80).toLowerCase(), c = CacheService.getScriptCache(), k = 'cd' + hash_(email).slice(0, 20);
  var p = (c.get(k) || '').split('|');
  if (p.length < 3) fail_('CODE');
  if (Number(p[2]) >= 5) { c.remove(k); fail_('CODE'); }
  if (p[1] !== String(q.code || '').trim()) { c.put(k, p[0] + '|' + p[1] + '|' + (Number(p[2]) + 1), 600); fail_('CODE'); }
  c.remove(k);
  var u = userById_(p[0]); if (!u) fail_('CODE');
  u.key = u.key.split(',').filter(function (x) { return x && x.charAt(0) !== 'p'; }).join(',') || 'x';   // 이메일로 확인하면 전화번호로만 불러온 기기는 풀림
  var key = addKey_(u, false);
  return { ok: true, me: mine_(u), key: key };
}

function pushSave_(q) {
  var u = auth_(q), s = q.sub || {};
  if (!pushOk_(s.endpoint) || !/^[\w\-]{80,100}$/.test(s.p256dh || '') || !/^[\w\-]{20,30}$/.test(s.auth || '')) fail_('BAD');
  var list = u.push.filter(function (x) { return x.endpoint !== s.endpoint; });
  list.push({ endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth });
  list = list.slice(-3);
  u.push = list; putUser_(u);
  if (q.test) OUTBOX.push({ kind: 'push', uid: u.id, subs: list.slice(-1), title: u.lang === 'en' ? 'Notifications are on' : '알림이 켜졌습니다', body: u.lang === 'en' ? 'We will tell you when your time is up or your turn comes.' : '권장 시간이 끝나거나 차례가 되면 알려 드립니다.' });
  return { ok: true };
}
function pushOk_(u) { return /^https:\/\/([\w\-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//.test(String(u || '')); }

/* ───────── 위치 ───────── */

function dist_(a, b, c, d) {
  var R = 6371000, r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2);
  return 2 * R * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y));
}
function near_(q, c) {
  if (c.lat == null || c.lng == null) fail_('NOLOC');
  var la = Number(q.lat), ln = Number(q.lng), acc = Math.max(0, Number(q.acc) || 0);
  if (q.lat == null || q.lng == null || isNaN(la) || isNaN(ln)) fail_('GPS');
  if (acc > 500) fail_('ACC');
  var m = dist_(c.lat, c.lng, la, ln);
  if (m - Math.min(acc, 50) > c.radius) fail_('FAR', { m: Math.round(m), r: c.radius });
}

/* ───────── 상태 ───────── */

function inQ_(st, uid) { return st.q.some(function (x) { return x.uid === uid; }); }

function state_(q) {
  var st = getSt_();
  if (due_(st)) { try { locked_(function () { }); } catch (e) { if (e.code !== 'BUSY') throw e; } st = getSt_(); }
  var c = cfg_(), t = Date.now(), u = look_(q), uid = u && u.id, member = uid && inQ_(st, uid), cur = null;
  if (st.cur) {
    var x = st.cur;
    cur = { start: x.start, end: x.end, name: x.name, car: x.car, kind: x.kind, color: x.color, tot: x.tot || 0, mine: x.uid === uid };
    if (cur.mine) { var na = nextAlert_(x, c, st), sa = stillAt_(x, c); cur.next = na && sa ? Math.min(na, sa) : na || sa; }
    if (member) {
      var o = userById_(x.uid);
      // 전화번호는 권장 시간이 지난 뒤, 바로 다음 순서인 분에게만
      cur.call = t >= x.end && st.q[0].uid === uid;
      if (o && cur.call) cur.phone = o.phone;
      cur.nudged = x.nudge || 0;
    }
  }
  var r = {
    ok: true, now: t, cur: cur, blocked: blockEnd_(t, c),
    q: st.q.map(function (x) { return { name: x.name, mine: x.uid === uid, until: x.until || 0 }; }),
    cfg: { hours: c.hours, queueMax: c.queueMax, radius: c.radius, turnMin: c.turnMin, extendMin: c.extendMin, repeatMin: c.repeatMin, lat: c.lat, lng: c.lng, sunMsg: c.sunMsg, sunMsgEn: c.sunMsgEn, sunTo: c.sunTo, vapid: c.vapid },
    planEnd: endFor_(t, c.hours * 60 * MIN, c)
  };
  if (q.id) r.me = u ? mine_(u) : null;
  return r;
}
// 다음에 알릴 시각. 권장 시간이 지난 뒤에는 기다리는 분이 있거나 주일 제한 중일 때만 알림 (아니면 0)
// 오래 충전 확인을 보낼 시각 (이미 보냈거나 끄면 0)
function stillAt_(x, c) { return c.stillH > 0 && !x.still ? x.start + c.stillH * 60 * MIN : 0; }
function nextAlert_(x, c, st) {
  if (!x.pre && c.preMin > 0 && Date.now() < x.end) return x.end - c.preMin * MIN;
  if (!st.q.length && !blockEnd_(Date.now(), c)) return 0;
  return x.n ? x.last + c.repeatMin * MIN : x.end;
}

/* ───────── 충전 ───────── */

function person_(u) { return { uid: u.id, name: u.name, car: u.car, kind: u.kind, color: u.color }; }

function checkin_(q) {
  var u = auth_(q), c = cfg_(), st = getSt_(), t = Date.now();
  if (blockEnd_(t, c)) fail_('SUNDAY');
  if (st.cur) fail_(st.cur.uid === u.id ? 'ALREADY' : 'TAKEN');
  if (st.q.length && st.q[0].uid !== u.id) fail_('TURN');
  near_(q, c);
  start_(st, u, c, t);
  return state_(q);
}
function start_(st, u, c, t) {
  st.q = st.q.filter(function (x) { return x.uid !== u.id; });
  var s = person_(u);
  s.sid = Utilities.getUuid().slice(0, 13); s.start = t; s.end = endFor_(t, c.hours * 60 * MIN, c); s.n = 0; s.tok = Utilities.getUuid().replace(/-/g, '');
  s.tot = u.tot;   // 오늘 전까지의 누적 (분)
  // 끝나는 시각이 너무 가까우면 미리 알림은 건너뜀
  s.pre = s.end - t <= c.preMin * MIN ? 1 : 0;
  st.cur = s;
  logStart_(u, s);
  putSt_(st);
  touch_(u);
}
function touch_(u) { u.last = now_(); putUser_(u); }

function finish_(st, how, hold) {   // hold: 바로 다른 분이 들어오므로 차례를 알리지 않음
  var x = st.cur; if (!x) return;
  logEnd_(x, how);
  var u = userById_(x.uid);   // 누적 충전 시간 (체크인부터 체크아웃까지)
  if (u) {
    u.tot = (u.tot || 0) + Math.max(0, Math.round((Date.now() - x.start) / MIN)); u.cnt = (u.cnt || 0) + 1; putUser_(u);
  }
  st.cur = null;
  if (!hold) promote_(st);
}
function checkout_(q) {
  var u = auth_(q), st = getSt_();
  if (!st.cur || st.cur.uid !== u.id) fail_('NONE');
  finish_(st, '체크아웃'); putSt_(st);
  return state_(q);
}
function extend_(q) {
  var u = auth_(q), c = cfg_(), st = getSt_(), t = Date.now(), x = st.cur;
  if (!x || x.uid !== u.id) fail_('NONE');
  if (st.q.length) fail_('QUEUE');
  if (x.end - t > 30 * MIN) fail_('EARLY');
  if (blockEnd_(t, c)) fail_('SUNDAY');
  var from = Math.max(x.end, t), e = endFor_(from, c.extendMin * MIN, c);
  if (e <= from) fail_('SUNDAY');
  x.end = e; x.n = 0; x.pre = x.end - t <= c.preMin * MIN ? 1 : 0; x.ext = (x.ext || 0) + 1;
  putSt_(st);
  return state_(q);
}

// 권장 시간이 지났는데 자리가 실제로 비어 있을 때: 근처에 있는 분이 정리
function vacant_(q) {
  var u = auth_(q), c = cfg_(), st = getSt_(), x = st.cur;
  if (!x) return state_(q);
  if (Date.now() < x.end) fail_('EARLY');
  if (st.q.length && !inQ_(st, u.id)) fail_('TURN');
  near_(q, c);
  tell_(x.uid, function (en) {
    return en ? ['You were checked out', 'Someone at the charger said the spot is empty, so we checked you out.'] : ['체크아웃 처리되었습니다', '충전기 앞에 계신 분이 자리가 비어 있다고 알려 주셔서 체크아웃으로 처리했습니다.'];
  });
  finish_(st, '자리 비어 있음 (' + u.name + ')'); putSt_(st);
  return state_(q);
}

/* ───────── 대기 ───────── */

function join_(q) {
  var u = auth_(q), c = cfg_(), st = getSt_(), t = Date.now();
  if (blockEnd_(t, c)) fail_('SUNDAY');
  if (st.cur && st.cur.uid === u.id) fail_('ALREADY');
  if (inQ_(st, u.id)) return state_(q);
  if (!st.cur && !st.q.length) fail_('FREE');
  if (st.q.length >= c.queueMax) fail_('QFULL');
  near_(q, c);
  st.q.push(person_(u));
  putSt_(st); touch_(u);
  advance_();   // 이미 권장 시간이 지난 차가 있으면 바로 알림
  return state_(q);
}
function leave_(q) {
  var u = auth_(q), st = getSt_();
  if (inQ_(st, u.id)) { st.q = st.q.filter(function (x) { return x.uid !== u.id; }); promote_(st); putSt_(st); }
  return state_(q);
}
// 자리가 비었으면 맨 앞 분께 차례를 알림
function promote_(st) {
  var c = cfg_(), t = Date.now();
  if (st.cur || !st.q.length || st.q[0].until || blockEnd_(t, c)) return;
  st.q[0].until = t + c.turnMin * MIN;
  var by = st.q[0].until;
  tell_(st.q[0].uid, function (en) {
    return en ? ['It is your turn to charge', 'The charger is free. Please check in by ' + clock_(by, true) + '.'] : ['충전할 차례입니다', '자리가 비었습니다. ' + clock_(by) + '까지 충전기에서 체크인해 주세요.'];
  });
}
function nudge_(q) {
  var u = auth_(q), c = cfg_(), st = getSt_(), x = st.cur, t = Date.now();
  if (!x) fail_('NONE');
  if (!st.q.length || st.q[0].uid !== u.id) fail_('TURN');
  if (t < x.end) fail_('EARLY');
  if (x.nudge && t - x.nudge < 10 * MIN) fail_('WAIT');
  x.nudge = t; putSt_(st);
  tell_(x.uid, function (en) {
    return en ? [u.name + ' is waiting for the charger', 'When you can, please move your car so the next person can charge.'] : [u.name + ' 님이 기다리고 있습니다', '가능하실 때 다음 분을 위해 차를 옮겨 주세요.'];
  }, x);
  return state_(q);
}

/* ───────── 1분 타이머 ───────── */

function due_(st) {
  var c = cfg_(), t = Date.now(), x = st.cur;
  if (x) { var nx = nextAlert_(x, c, st); if (nx && nx <= t) return true; var sa = stillAt_(x, c); if (sa && sa <= t) return true; }
  if (st.q.length && ((st.q[0].until && st.q[0].until <= t) || blockEnd_(t, c) || (!x && !st.q[0].until))) return true;
  return false;
}
function tick() {
  MEMO = null;
  if (due_(getSt_())) locked_(function () { }, true);
  sendLater_();
  // 여기부터는 구글 시트를 씀: 느리거나 멈춰도 위의 일은 이미 끝난 뒤
  if (!toSheet_()) return;
  if (new Date().getMinutes() % 10 === 0) readCfg_();
  var day = local_(Date.now()).ymd;
  if (prop_('purge') !== day) { setP_('purge', day); purge_(); }
}
// 시간이 되어 해야 할 일 (자물쇠 안에서만)
function advance_() {
  var st = getSt_(), c = cfg_(), t = Date.now(), ch = false, x = st.cur;
  if (st.q.length && blockEnd_(t, c)) {
    st.q.forEach(function (w) {
      tell_(w.uid, function (en) { return en ? ['Waitlist closed for Sunday', c.sunMsgEn] : ['주일 사용 제한으로 대기가 취소되었습니다', c.sunMsg]; });
    });
    st.q = []; ch = true;
  }
  while (st.q.length && st.q[0].until && st.q[0].until <= t) {
    var gone = st.q.shift(); ch = true;
    tell_(gone.uid, function (en) { return en ? ['Your turn has passed', 'You did not check in within ' + c.turnMin + ' minutes, so we moved on to the next person.'] : ['차례가 지나갔습니다', c.turnMin + '분 안에 체크인하지 않아 다음 분께 넘어갔습니다.']; });
    promote_(st);
  }
  if (!x && st.q.length && !st.q[0].until) { promote_(st); ch = true; }
  if (x) {
    if (!x.pre && c.preMin > 0 && t >= x.end - c.preMin * MIN && t < x.end) {
      x.pre = 1; ch = true;
      var nb = nextBlock_(t, c), nbk = nb ? ' 단, 주일 사용 제한이 시작되는 ' + clock_(nb) + ' 전에는 꼭 차를 빼 주세요.' : '', nbe = nb ? ' Please move your car before ' + clock_(nb, true) + ', when the charger closes for Sunday worship.' : '';
      tell_(x.uid, function (en) {
        return en ? [c.preMin + ' minutes left', 'Your recommended time ends at ' + clock_(x.end, true) + '.' + (st.q.length ? wait_(st, true) : ' If no one is waiting then, you can keep charging.') + nbe] : ['권장 시간이 ' + c.preMin + '분 남았습니다', clock_(x.end) + '에 권장 시간이 끝납니다.' + (st.q.length ? wait_(st) : ' 그때 기다리는 분이 없으면 계속 충전하셔도 됩니다.') + nbk];
      }, x);
    }
    var nx = t >= x.end ? nextAlert_(x, c, st) : 0;
    var sa = stillAt_(x, c), late1 = nx && nx <= t;
    if (sa && sa <= t) {   // 체크인하고 5시간: 한 번만. 같은 때의 반복 알림은 이것으로 대신함
      x.still = 1; ch = true;
      if (late1) { x.pre = 1; x.n = (x.n || 0) + 1; x.last = nx > t - MIN * 2 ? nx : t; }
      var hrs = c.stillH, blk = blockEnd_(t, c), must = st.q.length || blk;
      tell_(x.uid, function (en) {
        return en ? ['Are you still charging?', 'It has been ' + hrs + ' hours since you checked in. If you are done, please move your car and check out.' + (blk ? ' ' + c.sunMsgEn : '') + (st.q.length ? wait_(st, true) : '') + (must ? '' : ' If you are still charging, you can stay.')]
          : ['아직 충전 중이신가요?', '체크인하신 지 ' + hrs + '시간이 지났습니다. 충전이 끝났다면 차를 옮기고 체크아웃해 주세요.' + (blk ? ' ' + c.sunMsg : '') + (st.q.length ? wait_(st) : '') + (must ? '' : ' 아직 충전 중이시면 그대로 계셔도 됩니다.')];
      }, x);
    } else if (late1) {
      var sun = blockEnd_(t, c), late = Math.floor((t - x.end) / MIN);
      x.pre = 1; x.n = (x.n || 0) + 1; ch = true;
      // 30분 간격을 지키되, 타이머가 멈췄다 돌아와도 밀린 알림을 한꺼번에 보내지 않음
      x.last = nx > t - MIN * 2 ? nx : t;
      tell_(x.uid, function (en) {
        return [late < 1 ? (en ? 'Your recommended time is up' : '권장 시간이 끝났습니다') : (en ? 'Your recommended time ended ' + dur_(late, true) + ' ago' : '권장 시간이 ' + dur_(late) + ' 지났습니다'),
          (sun ? (en ? c.sunMsgEn : c.sunMsg) + ' ' : '') + (en ? 'Please move your car for the next person.' : '다음 분을 위해 차를 옮겨 주세요.') + wait_(st, en)];
      }, x);
    }
  }
  if (ch) putSt_(st);
}
function dur_(m, en) {
  var h = Math.floor(m / 60), r = Math.round(m % 60);
  return en ? ((h ? h + ' hr ' : '') + (r ? r + ' min' : '')).trim() : ((h ? h + '시간 ' : '') + (r ? r + '분' : '')).trim();
}
function wait_(st, en) { var n = st.q.length; return !n ? '' : en ? ' ' + n + (n > 1 ? ' people are' : ' person is') + ' waiting.' : ' ' + n + '명이 기다리고 있습니다.'; }

function purge_() {
  var c = cfg_(), sh = sheet_(SH.LOG), v = sh.getDataRange().getValues(), lim = Utilities.formatDate(new Date(Date.now() - c.keepDays * 24 * 60 * MIN), TZ, 'yyyy-MM-dd');
  for (var i = 1; i < v.length; i++) if (v[i][3] && String(v[i][0]).slice(0, 10) < lim) sh.getRange(i + 1, 4, 1, 2).setValues([['', '']]);
}

/* ───────── 이메일 속 체크아웃 버튼 ───────── */

function outInfo_(q) {
  var x = getSt_().cur;
  if (!x || !q.tok || x.tok !== q.tok) return { ok: true, live: false };
  return { ok: true, live: true, name: x.name, car: x.car, kind: x.kind, color: x.color, start: x.start, end: x.end };
}
function outByLink_(q) {
  var st = getSt_();
  if (!st.cur || !q.tok || st.cur.tok !== q.tok) return { ok: true, live: false };
  finish_(st, '체크아웃 (이메일)'); putSt_(st);
  return { ok: true, done: true };
}

/* ───────── 이용기록 ───────── */

function logStart_(u, s) {
  later_(['s', [Utilities.formatDate(new Date(s.start), TZ, 'yyyy-MM-dd HH:mm'), '', safe_(u.name), safe_(u.phone), safe_(u.email), safe_(u.car + ' · ' + COLORS[u.color][0]), '', '', '', s.sid]]);
}
function logEnd_(x, how) {
  var t = Date.now();
  later_(['e', x.sid, Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd HH:mm'), [dur_(Math.round((t - x.start) / MIN)) || '0분', String(x.n || 0), how]]);
}

/* ───────── 알림 ───────── */

function tell_(uid, text, cur) {
  var u = userById_(uid); if (!u) return;
  var en = u.lang === 'en', m = text(en), info = null, img = 'home';
  if (u.push.length) OUTBOX.push({ kind: 'push', uid: uid, subs: u.push, title: m[0], body: m[1] });
  if (cur) {
    var n = getSt_().q.length, late = Date.now() >= cur.end;
    img = (late ? 'late-' : 'plug-') + cur.kind + '-' + cur.color;
    info = en ? [['Car', cur.car + ' · ' + COLORS[cur.color][1]], ['Checked in', clock_(cur.start, true)], ['Recommended until', clock_(cur.end, true)], ['Waiting', n ? String(n) : 'No one']]
      : [['차량', cur.car + ' · ' + COLORS[cur.color][0]], ['체크인', clock_(cur.start)], ['권장 종료', clock_(cur.end)], ['대기', n ? n + '명' : '없음']];
  }
  mail_(u, m[0], m[0], m[1], cur ? [en ? 'I moved my car' : '차 뺐어요, 체크아웃', SITE + '#out=' + cur.tok] : [en ? 'Open the app' : '앱 열기', SITE], { info: info, img: img, late: !!cur && Date.now() >= cur.end });
}
function mail_(u, subj, head, body, btn, x) { x = x || {}; if (u.email) OUTBOX.push({ kind: 'mail', to: u.email, en: u.lang === 'en', subj: subj, head: head, body: body, btn: btn, info: x.info, img: x.img, late: x.late }); }

function flush_() {
  var box = OUTBOX; OUTBOX = [];
  box.forEach(function (m) {
    try { if (m.kind === 'mail') sendMail_(m); else sendPush_(m); }
    catch (e) { console.error(m.kind + ': ' + (e && e.message || e)); }
  });
}
function esc_(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
// 메일은 lift@lafgc.com 계정의 발송 스크립트(Mail.gs)로 보내고, 안 되면 이 계정으로 보냄
var MAIL_URL = 'https://script.google.com/macros/s/AKfycbzLWFgSrCo-kvsIjNTFcRmEHTFKZUgwhRIFWoRoUSloIYyRM1JLPfMhxNQqAjgnfqhV/exec';
function sendMail_(m) {
  var x = { to: m.to, subject: '[EV] ' + m.subj, body: m.head + '\n\n' + m.body + (m.info ? '\n\n' + m.info.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') : '') + (m.btn ? '\n\n' + m.btn[0] + ': ' + m.btn[1] : ''), htmlBody: mailHtml_(m), name: m.en ? 'LA Full Gospel Church EV Charging' : 'LA 나성순복음교회 EV 충전' };
  var key = MAIL_URL && prop_('mailKey');
  if (key) {
    try { if (relay_({ key: key, to: x.to, subject: x.subject, body: x.body, html: x.htmlBody, name: x.name }).ok) return 'relay'; console.error('메일 발송 계정이 거절함'); }
    catch (e) { console.error('메일 발송 계정 연결 안 됨: ' + (e && e.message || e)); }
  }
  if (MailApp.getRemainingDailyQuota() < 1) { console.error('오늘 보낼 수 있는 이메일을 모두 썼습니다'); return ''; }
  MailApp.sendEmail(x); return 'self';
}
function relay_(o) {
  return JSON.parse(UrlFetchApp.fetch(MAIL_URL, { method: 'post', contentType: 'application/json', payload: JSON.stringify(o), muteHttpExceptions: true }).getContentText());
}
// 발송 계정과 처음 한 번 연결 (열쇠는 이때 한 번만 받아 이 스크립트에 보관)
function linkMail() {
  if (!prop_('mailKey')) { var r = relay_({ a: 'claim' }); if (!r.ok) throw new Error('연결 안 됨: ' + r.err); setP_('mailKey', r.key); }
  testMail();
}
function mailHtml_(m) {
  var F = "font-family:'IBM Plex Sans KR',Pretendard,-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif;", main = m.late ? '#B93A08' : '#1450E0';
  var T = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"', KA = 'word-break:keep-all;overflow-wrap:break-word;';
  var rows = (m.info || []).map(function (r, i) {
    var b = i ? 'border-top:1px solid #E1E7EB;' : '';
    return '<tr><td style="' + F + b + 'padding:12px 0;font-size:16px;color:#475966;white-space:nowrap">' + esc_(r[0]) + '</td><td align="right" style="' + F + b + KA + 'padding:12px 0 12px 16px;font-size:16px;font-weight:700;color:#10202C">' + esc_(r[1]) + '</td></tr>';
  }).join('');
  return '<!DOCTYPE html><html lang="' + (m.en ? 'en' : 'ko') + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"></head><body style="margin:0;padding:0;background:#E6ECF0">' +
    '<div style="display:none;max-height:0;overflow:hidden">' + esc_(m.body) + '</div>' + T + ' bgcolor="#E6ECF0"><tr><td align="center" style="padding:24px 12px 32px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px">' +
    '<tr><td style="padding:0 6px 16px">' + '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td><img src="' + SITE + 'icons/icon-192.png" width="46" height="46" alt="" style="display:block;border-radius:11px"></td><td style="' + F + 'padding-left:12px"><div style="font-size:18px;line-height:1.3;font-weight:700;color:#10202C">' + (m.en ? 'EV Charging' : 'EV 충전') + '</div><div style="font-size:14px;line-height:1.4;color:#475966">' + (m.en ? 'LA Full Gospel Church' : 'LA 나성순복음교회') + '</div></td></tr></table></td></tr>' +
    '<tr><td bgcolor="#FFFFFF" style="background:#FFFFFF;border-radius:22px;overflow:hidden">' +
    (m.img ? '<img src="' + SITE + 'img/mail/' + m.img + '.jpg" width="520" alt="" style="display:block;width:100%;height:auto;border-radius:22px 22px 0 0">' : '') +
    '<div style="height:6px;line-height:6px;font-size:0;background:' + main + '">&nbsp;</div>' +
    '<div style="padding:26px 26px 28px">' +
    '<h1 style="' + F + KA + 'margin:0;font-size:25px;line-height:1.35;font-weight:700;color:' + (m.late ? '#A83406' : '#10202C') + '">' + esc_(m.head) + '</h1>' +
    '<p style="' + F + KA + 'margin:10px 0 0;font-size:17px;line-height:1.65;color:#2B3C48">' + esc_(m.body) + '</p>' +
    (rows ? T + ' style="margin-top:18px;border-top:2px solid #10202C;border-bottom:1px solid #E1E7EB">' + rows + '</table>' : '') +
    (m.btn ? T + ' style="margin-top:24px"><tr><td align="center" bgcolor="' + main + '" style="border-radius:14px;background:' + main + '"><a href="' + esc_(m.btn[1]) + '" style="' + F + 'display:block;padding:17px 12px;font-size:18px;font-weight:700;color:#FFFFFF;text-decoration:none">' + esc_(m.btn[0]) + '</a></td></tr></table>' : '') +
    '</div></td></tr><tr><td align="center" style="' + F + KA + 'padding:18px 14px 0;font-size:14px;line-height:1.6;color:#475966">' + (m.en ? 'Thank you for making charging easy for everyone.' : '서로의 편리한 사용을 위해 함께해 주셔서 감사합니다.') + '</td></tr></table></td></tr></table></body></html>';
}

/* ───────── 관리자 ───────── */

function adminLogin_(q) {
  var c = CacheService.getScriptCache(), n = Number(c.get('af') || 0);
  if (n >= 8) fail_('WAIT');
  var pw = cfg_().adminPw;
  if (!pw || String(q.pw || '').trim() !== pw) { c.put('af', String(n + 1), 600); fail_('PW'); }
  var tok = Utilities.getUuid() + Utilities.getUuid();
  c.put('ad' + hash_(tok).slice(0, 30), '1', 21600);
  return { ok: true, tok: tok };
}
// 기록은 자물쇠 밖에서 읽음. 시트가 안 되면 기록만 비움
function logView_() {
  try {
    if (!toSheet_()) return [];
    return sheet_(SH.LOG).getDataRange().getValues().slice(1).slice(-30).reverse().map(function (r) { return { s: String(r[0]), e: String(r[1]), name: String(r[2]), car: String(r[5]), dur: String(r[6]), how: String(r[8]) }; });
  } catch (e) { console.error('기록 읽기: ' + (e && e.message || e)); return []; }
}
// 관리자가 대신 체크인: 대기 중인 분(i, name) · 등록된 분(id) · 새로운 분(v)
function adminIn_(q) {
  var st = getSt_(), c = cfg_(), t = Date.now(), u = null;
  if (blockEnd_(t, c)) fail_('SUNDAY');
  // 화면을 연 뒤 충전 중인 분이 바뀌었으면 멈춤. 충전 중인 분이 있으면 그분을 체크아웃하기로 확인한 경우에만 진행
  if ((st.cur ? st.cur.start : 0) !== Number(q.cur || 0)) fail_('CHANGED');
  if (q.v) {
    var v = q.v, d = str_(v.phone, 24).replace(/\D/g, '').slice(-10), email = str_(v.email, 80).toLowerCase();
    u = { id: Utilities.getUuid().slice(0, 13), key: 'x', name: safe_(str_(v.name, 30)), phone: safe_(str_(v.phone, 24)), email: safe_(email), car: safe_(str_(v.car, 40)), kind: KINDS.indexOf(v.kind) < 0 ? 'cuv' : v.kind, color: COLORS[v.color] ? v.color : 'white', lang: 'ko', push: [], tot: 0, cnt: 0, plate: plate_(v.plate) };
    if (!u.name) fail_('NAME');
    if (d.length < 10 || /[^\d\s()+.\-]/.test(u.phone)) fail_('PHONE');
    if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(email)) fail_('EMAIL');
    if (!u.car) fail_('CAR');
    if (u.plate.length < 2 || u.plate.length > 8) fail_('PLATE');
    var old = users_().filter(function (x) { return x.phone.replace(/\D/g, '').slice(-10) === d; });
    if (old.length) return old.slice(0, 5);   // 이미 등록된 번호: 덮어쓰지 않고 그분을 보여 줌
    if (JSON.stringify(all_()).length > 420000) fail_('FULL');
  } else if (q.id) u = userById_(String(q.id));
  else { var w = st.q[Number(q.i)]; if (w && w.name === q.name) u = userById_(w.uid); }
  if (!u) fail_('CHANGED');
  if (st.cur) {
    if (st.cur.uid === u.id) fail_('ALREADY');
    tell_(st.cur.uid, function (en) { return en ? ['You were checked out', 'The church office checked you out.'] : ['체크아웃 처리되었습니다', '관리자가 체크아웃으로 처리했습니다.']; });
    finish_(st, '관리자 종료', true);
  }
  start_(st, u, c, t);
  st.q.forEach(function (x) { x.until = 0; }); putSt_(st);   // 차례였던 분은 순서를 그대로 지킴
  tell_(u.id, function (en) {
    return en ? ['You are checked in', 'The church office checked you in. Please check out when you move your car.'] : ['체크인되었습니다', '관리자가 대신 체크인했습니다. 차를 옮기실 때 체크아웃해 주세요.'];
  }, st.cur);
  return null;
}
function admin_(q) {
  var cc = CacheService.getScriptCache();
  if (!q.tok || !cc.get('ad' + hash_(String(q.tok)).slice(0, 30))) fail_('PW');
  var st = getSt_();
  if (q.op === 'out' && st.cur) {
    tell_(st.cur.uid, function (en) { return en ? ['You were checked out', 'The church office checked you out.'] : ['체크아웃 처리되었습니다', '관리자가 체크아웃으로 처리했습니다.']; });
    finish_(st, '관리자 종료'); putSt_(st);
  }
  if (q.op === 'kick') { var w = st.q[Number(q.i)]; if (w && w.name === q.name) { st.q.splice(Number(q.i), 1); promote_(st); putSt_(st); } }
  if (q.op === 'here') {
    var la = Number(q.lat), ln = Number(q.lng);
    if (isNaN(la) || isNaN(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180 || q.lat == null) fail_('GPS');
    setCfg_('lat', Math.round(la * 1e6) / 1e6); setCfg_('lng', Math.round(ln * 1e6) / 1e6);
  }
  if (q.op === 'set') {
    var ok = { hours: [0.5, 12], radius: [20, 1000], turnMin: [3, 60], repeatMin: [10, 120], queueMax: [1, 10] };
    for (var k in ok) if (q.v && q.v[k] != null) { var n = Number(q.v[k]); if (isNaN(n) || n < ok[k][0] || n > ok[k][1]) fail_('RANGE', { k: k }); setCfg_(k, n); }
    if (q.v && q.v.sunBlock != null) setCfg_('sunBlock', q.v.sunBlock ? '예' : '아니오');
    ['sunFrom', 'sunTo'].forEach(function (k) { if (q.v && q.v[k] != null) { if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(q.v[k])) fail_('RANGE', { k: k }); setCfg_(k, q.v[k]); } });
  }
  var found = null, exist = 0;
  if (q.op === 'in') { found = adminIn_(q); exist = found ? 1 : 0; }
  if (q.op === 'find') {   // 번호판(일부도 됨) · 이름 · 전화번호로 차주 찾기
    var pk = plate_(q.k), nk = str_(q.k, 30).toLowerCase(), dk = /[^\d\s()+.\-]/.test(nk) ? '' : nk.replace(/\D/g, '');
    found = nk.length < 2 ? [] : users_().filter(function (f) { return (pk.length >= 2 && f.plate.indexOf(pk) >= 0) || f.name.toLowerCase().indexOf(nk) >= 0 || (dk.length >= 4 && f.phone.replace(/\D/g, '').indexOf(dk) >= 0); }).slice(0, 20);
  }
  if (found) found = found.map(function (f) { return { id: f.id, name: f.name, phone: f.phone, email: f.email, car: f.car, color: (COLORS[f.color] || [''])[0], plate: f.plate, last: f.last.slice(0, 10) }; });
  st = getSt_();
  var c = cfg_(), cur = null;
  if (st.cur) { var o = userById_(st.cur.uid) || {}; cur = { name: st.cur.name, car: st.cur.car, kind: st.cur.kind, color: st.cur.color, start: st.cur.start, end: st.cur.end, tot: st.cur.tot || 0, plate: o.plate, phone: o.phone, email: o.email }; }
  return { ok: true, found: found, exist: exist, now: Date.now(), cur: cur, blocked: blockEnd_(Date.now(), c), q: st.q.map(function (x) { var o = userById_(x.uid) || {}; return { name: x.name, phone: o.phone, car: x.car, plate: o.plate, until: x.until || 0 }; }), mail: MailApp.getRemainingDailyQuota(),
    cfg: { hours: c.hours, radius: c.radius, turnMin: c.turnMin, repeatMin: c.repeatMin, queueMax: c.queueMax, lat: c.lat, lng: c.lng, sunBlock: c.sunBlock === '예', sunFrom: c.sunFrom, sunTo: c.sunTo } };
}

/* ───────── 처음 설치 ───────── */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('EV 충전').addItem('처음 설치 / 고치기', 'setup').addItem('나에게 시험 메일 보내기', 'testMail').addToUi();
}
function testMail() {
  var via = sendMail_({ to: Session.getEffectiveUser().getEmail(), en: false, subj: '시험 메일', head: '권장 시간이 30분 지났습니다', body: '(시험 메일입니다) 다음 분을 위해 차를 옮겨 주세요. 2명이 기다리고 있습니다.', btn: ['차 뺐어요, 체크아웃', SITE], img: 'late-cuv-white', late: true, info: [['차량', '현대 아이오닉 5 · 흰색'], ['체크인', '오전 10:05'], ['권장 종료', '오후 1:05'], ['대기', '2명']] });
  console.log(via === 'relay' ? '발송 계정으로 보냈습니다' : '이 계정으로 보냈습니다');
}

function setup() {
  var ss = ss_(), P = props_(), F = 'Noto Sans KR';
  ss.setSpreadsheetTimeZone(TZ);
  function mk(n, color) { var s = ss.getSheetByName(n) || ss.insertSheet(n); s.setTabColor(color); return s; }
  // 설정: 이미 적어 둔 값은 그대로 둡니다
  var s = mk(SH.SET, '#1450E0'), old = {};
  s.getDataRange().getValues().forEach(function (r) { old[String(r[0]).trim()] = r[1]; });
  var rows = [['항목', '값', '설명']];
  SET_ROWS.forEach(function (d) {
    var v = old[d[1]];
    if (v === undefined || v === '') v = d[0] === 'adminPw' ? String(100000 + parseInt(hash_(Utilities.getUuid()).slice(0, 8), 16) % 900000) : d[2];
    if (d[0] === 'sunFrom' || d[0] === 'sunTo') v = hm_(v, d[2]);
    rows.push([d[1], v, d[3]]);
  });
  s.getRange(1, 1, rows.length, 3).setNumberFormat('@').setFontFamily(F).setFontSize(11).setVerticalAlignment('middle').setWrap(true).setValues(rows);
  s.getRange(1, 1, 1, 3).setBackground('#10202C').setFontColor('#FFFFFF').setFontWeight('bold');
  s.getRange(2, 2, rows.length - 1, 1).setBackground('#FFF8DB').setFontWeight('bold');
  s.setColumnWidth(1, 190); s.setColumnWidth(2, 320); s.setColumnWidth(3, 430); s.setFrozenRows(1);
  // 주소
  var a = mk(SH.LINK, '#F0591A'), keep = a.getRange('B3').getValue();
  a.getRange('A1:B9').setValues([
    ['주소 모음', ''],
    ['① 노란 칸에 웹앱 배포 주소(…/exec)를 붙여 넣으세요. ② 아래 주소를 모두 쓸 수 있습니다.', ''],
    ['웹앱 배포 주소 (…/exec)', keep || ''],
    ['', ''],
    ['앱 (QR 주소)', SITE],
    ['관리자 페이지', SITE + 'admin/'],
    ['충전기 안내판 (인쇄용)', SITE + 'sign.pdf'],
    ['서버 연결 확인', ''],
    ['화면에 넣을 값 (config.js)', '']
  ]);
  a.getRange('B8').setFormula('=IF(B3="","배포 주소를 넣어 주세요",REGEXREPLACE(B3,"/u/[0-9]+/","/")&"?a=ping")');
  a.getRange('B9').setFormula('=IF(B3="","배포 주소를 넣어 주세요",REGEXREPLACE(B3,"/u/[0-9]+/","/"))');
  a.getRange('A1:B9').setFontFamily(F).setFontSize(11).setVerticalAlignment('middle').setWrap(true);
  a.getRange('A1').setFontSize(16).setFontWeight('bold'); a.getRange('B3').setBackground('#FFF2A8'); a.getRange('A3:A9').setFontWeight('bold');
  a.setColumnWidth(1, 260); a.setColumnWidth(2, 620);
  // 기록 · 회원
  function head(n, color, h) {
    var x = mk(n, color); x.getRange(1, 1, 1, h.length).setValues([h]).setFontFamily(F).setFontWeight('bold').setBackground('#10202C').setFontColor('#FFFFFF'); x.setFrozenRows(1); return x;
  }
  var lg = head(SH.LOG, '#086B42', ['시작', '종료', '이름', '전화번호', '이메일', '차량', '사용 시간', '알림 횟수', '종료 방법', 'ID']); lg.hideColumns(10);
  var us = head(SH.USER, '#475966', UH); us.hideColumns(1, 2); us.hideColumns(10);
  var first = ss.getSheets().filter(function (x) { return /^(Sheet1|시트1)$/.test(x.getName()) && x.getLastRow() === 0; })[0]; if (first) ss.deleteSheet(first);
  // 푸시 열쇠는 한 번만 만듭니다 (바뀌면 모두 다시 알림을 켜야 함)
  if (!P.getProperty('vapid')) { var k = newKey_(); P.setProperty('vapidPub', b64u_(k.pub)); P.setProperty('vapid', hex_(k.d)); }
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'tick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(1).create();
  MEMO = null; importUsers();
  ss.setActiveSheet(a);
  try { SpreadsheetApp.getUi().alert('설치가 끝났습니다.\n\n다음: 배포 › 새 배포 › 웹 앱 (실행: 나, 액세스 권한: 모든 사용자)\n그다음 「주소」 시트 노란 칸에 배포 주소를 붙여 넣으세요.'); } catch (e) { }
}

/* ───────── 웹 푸시 (RFC 8291 · 8292) — 외부 서비스 가입 없이 바로 보냄 ───────── */

var B = function (h) { return BigInt('0x' + h); };
var EC = null;
function ec_() {
  return EC || (EC = {
    p: B('ffffffff00000001000000000000000000000000ffffffffffffffffffffffff'), n: B('ffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
    G: [B('6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), B('4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5'), BigInt(1)],
    b: B('5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b'), o: BigInt(0), i: BigInt(1), t: BigInt(2), th: BigInt(3), f: BigInt(4), e: BigInt(8)
  });
}
function mod_(a, m) { var r = a % m; return r < BigInt(0) ? r + m : r; }
function inv_(a, m) {
  var z = BigInt(0), lm = BigInt(1), hm = z, lo = mod_(a, m), hi = m;
  while (lo > BigInt(1)) { var r = hi / lo, nm = hm - lm * r, nw = hi - lo * r; hm = lm; hi = lo; lm = nm; lo = nw; }
  return mod_(lm, m);
}
function dbl_(P) {
  var C = ec_(), p = C.p; if (P[2] === C.o) return P;
  var zz = mod_(P[2] * P[2], p), yy = mod_(P[1] * P[1], p), s = mod_(C.f * P[0] * yy, p), m = mod_(C.th * (P[0] - zz) * (P[0] + zz), p), x = mod_(m * m - C.t * s, p);
  return [x, mod_(m * (s - x) - C.e * yy * yy, p), mod_(C.t * P[1] * P[2], p)];
}
function add_(P, Q) {
  var C = ec_(), p = C.p; if (P[2] === C.o) return Q; if (Q[2] === C.o) return P;
  var z1 = mod_(P[2] * P[2], p), z2 = mod_(Q[2] * Q[2], p), u1 = mod_(P[0] * z2, p), u2 = mod_(Q[0] * z1, p), s1 = mod_(P[1] * z2 * Q[2], p), s2 = mod_(Q[1] * z1 * P[2], p);
  if (u1 === u2) return s1 === s2 ? dbl_(P) : [C.i, C.i, C.o];
  var h = mod_(u2 - u1, p), r = mod_(s2 - s1, p), hh = mod_(h * h, p), hc = mod_(hh * h, p), v = mod_(u1 * hh, p), x = mod_(r * r - hc - C.t * v, p);
  return [x, mod_(r * (v - x) - s1 * hc, p), mod_(P[2] * Q[2] * h, p)];
}
function mul_(k, P) {
  var C = ec_(), R = [C.i, C.i, C.o], s = k.toString(2);
  for (var i = 0; i < s.length; i++) { R = dbl_(R); if (s[i] === '1') R = add_(R, P); }
  var z = inv_(R[2], C.p), zz = mod_(z * z, C.p);
  return [mod_(R[0] * zz, C.p), mod_(R[1] * zz * z, C.p)];
}
function big_(a) { return B(a.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('') || '0'); }
function b32_(n) { var h = n.toString(16); while (h.length < 64) h = '0' + h; return h.match(/../g).map(function (x) { return parseInt(x, 16); }); }
function hex_(n) { return b32_(n).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
function u8_(a) { return a.map(function (b) { return b & 255; }); }
function s8_(a) { return a.map(function (b) { b = b & 255; return b > 127 ? b - 256 : b; }); }
function utf_(s) { return u8_(Utilities.newBlob(s).getBytes()); }
function hmac_(key, data) { return u8_(Utilities.computeHmacSha256Signature(s8_(data), s8_(key))); }
function sha_(data) { return u8_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s8_(data))); }
function rnd_() { return sha_(utf_(Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid())); }
function b64u_(a) { return Utilities.base64EncodeWebSafe(s8_(a)).replace(/=+$/, ''); }
function unb64_(s) { while (s.length % 4) s += '='; return u8_(Utilities.base64DecodeWebSafe(s)); }
function scalar_() { var C = ec_(); return mod_(big_(rnd_()), C.n - C.i) + C.i; }
function newKey_() { var d = scalar_(), Q = mul_(d, ec_().G); return { d: d, pub: [4].concat(b32_(Q[0]), b32_(Q[1])) }; }

function jwt_(aud) {
  var c = CacheService.getScriptCache(), k = 'jw' + aud, hit = c.get(k); if (hit) return hit;
  var C = ec_(), d = B(prop_('vapid'));
  var m = b64u_(utf_('{"typ":"JWT","alg":"ES256"}')) + '.' + b64u_(utf_(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'mailto:' + (Session.getEffectiveUser().getEmail() || 'edu@lafgc.com') })));
  var z = big_(sha_(utf_(m))), r, s;
  do { var n = scalar_(); r = mod_(mul_(n, C.G)[0], C.n); s = mod_(inv_(n, C.n) * (z + r * d), C.n); } while (r === C.o || s === C.o);
  var t = m + '.' + b64u_(b32_(r).concat(b32_(s)));
  c.put(k, t, 21600);
  return t;
}

function encrypt_(sub, text) {
  var C = ec_(), ua = unb64_(sub.p256dh), au = unb64_(sub.auth), salt = rnd_().slice(0, 16), me = newKey_();
  if (ua.length !== 65 || ua[0] !== 4) throw new Error('bad key');
  var x = big_(ua.slice(1, 33)), y = big_(ua.slice(33)), p = C.p;
  if (mod_(y * y - (x * x * x - C.th * x + C.b), p) !== C.o) throw new Error('bad point');
  var sh = b32_(mul_(me.d, [x, y, C.i])[0]);
  var ikm = hmac_(hmac_(au, sh), utf_('WebPush: info').concat([0], ua, me.pub, [1]));
  var prk = hmac_(salt, ikm);
  var cek = hmac_(prk, utf_('Content-Encoding: aes128gcm').concat([0, 1])).slice(0, 16), iv = hmac_(prk, utf_('Content-Encoding: nonce').concat([0, 1])).slice(0, 12);
  return salt.concat([0, 0, 16, 0, 65], me.pub, gcm_(cek, iv, utf_(text).concat([2])));
}
var SB = null;
function sbox_() {
  if (SB) return SB;
  var s = [], p = 1, q = 1;
  do {
    p = (p ^ (p << 1) ^ (p & 128 ? 0x11b : 0)) & 255;
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 128) q ^= 9;
    var x = q ^ (q << 1 | q >> 7) ^ (q << 2 | q >> 6) ^ (q << 3 | q >> 5) ^ (q << 4 | q >> 4);
    s[p] = (x ^ 99) & 255;
  } while (p !== 1);
  s[0] = 99; return SB = s;
}
function aesKey_(k) {
  var S = sbox_(), w = k.slice(), rc = 1;
  for (var i = 16; i < 176; i += 4) {
    var t = w.slice(i - 4, i);
    if (i % 16 === 0) { t = [S[t[1]] ^ rc, S[t[2]], S[t[3]], S[t[0]]]; rc = (rc << 1) ^ (rc & 128 ? 0x11b : 0); }
    for (var j = 0; j < 4; j++) w[i + j] = w[i - 16 + j] ^ t[j];
  }
  return w;
}
function aes_(w, b) {
  var S = sbox_(), s = b.map(function (v, i) { return v ^ w[i]; });
  function x2(v) { return ((v << 1) ^ (v & 128 ? 0x11b : 0)) & 255; }
  for (var r = 1; r <= 10; r++) {
    var t = [], i;
    for (i = 0; i < 16; i++) t[i] = S[s[(i + 4 * (i % 4)) % 16]];
    if (r < 10) for (i = 0; i < 16; i += 4) {
      var a = t.slice(i, i + 4), e = a[0] ^ a[1] ^ a[2] ^ a[3];
      for (var j = 0; j < 4; j++) t[i + j] = a[j] ^ e ^ x2(a[j] ^ a[(j + 1) % 4]);
    }
    for (i = 0; i < 16; i++) s[i] = t[i] ^ w[r * 16 + i];
  }
  return s;
}
function gcm_(key, iv, data) {
  var w = aesKey_(key), H = aes_(w, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  function ctr(n) { return aes_(w, iv.concat([n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255])); }
  function gm(X) {
    var Z = [], V = H.slice(), i; for (i = 0; i < 16; i++) Z[i] = 0;
    for (i = 0; i < 128; i++) {
      if (X[i >> 3] >> (7 - i % 8) & 1) for (var j = 0; j < 16; j++) Z[j] ^= V[j];
      var lsb = V[15] & 1; for (j = 15; j > 0; j--) V[j] = V[j] >> 1 | (V[j - 1] & 1) << 7; V[0] >>= 1; if (lsb) V[0] ^= 0xe1;
    }
    return Z;
  }
  var c = [], i;
  for (i = 0; i < data.length; i += 16) { var ks = ctr(2 + i / 16); for (var j = 0; j < 16 && i + j < data.length; j++) c.push(data[i + j] ^ ks[j]); }
  var g = c.slice(); while (g.length % 16) g.push(0);
  var bits = c.length * 8; g = g.concat([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, bits >>> 24 & 255, bits >>> 16 & 255, bits >>> 8 & 255, bits & 255]);
  var Y = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (i = 0; i < g.length; i += 16) Y = gm(Y.map(function (v, j) { return v ^ g[i + j]; }));
  var e = ctr(1);
  return c.concat(Y.map(function (v, j) { return v ^ e[j]; }));
}

function sendPush_(m) {
  var text = JSON.stringify({ title: m.title, body: m.body }), dead = [];
  m.subs.forEach(function (s) {
    if (!pushOk_(s.endpoint)) return;
    try {
      var aud = s.endpoint.match(/^https:\/\/[^\/]+/)[0];
      var r = UrlFetchApp.fetch(s.endpoint, { method: 'post', contentType: 'application/octet-stream', payload: s8_(encrypt_(s, text)), muteHttpExceptions: true, headers: { 'Content-Encoding': 'aes128gcm', TTL: '3600', Urgency: 'high', Authorization: 'vapid t=' + jwt_(aud) + ', k=' + prop_('vapidPub') } });
      var code = r.getResponseCode();
      if (code === 404 || code === 410) dead.push(s.endpoint);
      else if (code >= 300) console.error('push ' + code + ' ' + r.getContentText().slice(0, 200));
    } catch (e) { console.error('push ' + (e && e.message || e)); }
  });
  if (!dead.length) return;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return;
  try {
    MEMO = null; var u = userById_(m.uid);
    if (u) { u.push = u.push.filter(function (x) { return dead.indexOf(x.endpoint) < 0; }); putUser_(u); }
  } finally { lock.releaseLock(); }
}
