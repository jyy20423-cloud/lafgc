/**
 * LA 나성순복음교회 · 각 국 제직기도회 회의록
 * Google Sheets + Apps Script 웹앱 (GitHub Pages: jyy20423-cloud.github.io/lafgc/minutes/)
 *
 * 시트
 *   설정   — 담임목사 이메일 · 비밀번호 등 (B열 값만 바꾸면 됩니다)
 *   국     — 국 추가/삭제 · 회의록 작성 여부 · 비밀번호 · 국장 · 색상 · 알림 이메일
 *   회의록 — 모든 회의록 (직접 고치지 마세요)
 *   명단   — 국별 빠른 선택 이름
 *   주소   — 배포 주소를 넣으면 모든 페이지 주소가 나옵니다
 *   시스템 — 담임목사 서명 등 (숨김)
 */

var TZ = 'America/Los_Angeles';
var SH = { SET: '설정', DEPT: '국', MIN: '회의록', ROSTER: '명단', URL: '주소', SYS: '시스템' };
var DEPT_PW = '1750';      // 각 국 처음 비밀번호
var BOSS_PW = '4499';      // 관리자 · 담임목사 처음 비밀번호
var GH = 'https://jyy20423-cloud.github.io/lafgc/';
var APP_GH = GH + 'minutes/';
var LOGO_PNG = GH + 'minutes/logo-print.png';
var FONT = 'Noto Sans KR';

var MIN_COLS = ['ID', '국', '회의 날짜', '제목', '상태', '참석자', '불참자', '서기', '국장', '작성일시', '수정일시', '제출일시',
  '담임목사 서명일시', '코멘트 수', 'PDF', '토큰', '코멘트', '서기 서명', '국장 서명', '내용1', '내용2', '내용3', '내용4'];
var META_N = 16;
var ST = { DRAFT: '작성중', SUB: '제출', DONE: '서명완료', DEL: '삭제' };
// 홈 화면 앱 — GitHub minutes/app/<영문 이름>/ 폴더 (국을 새로 만들면 GitHub에 앱 폴더도 하나 더 만들어야 함)
var APP_SLUG = { '총무국': 'chongmu', '미디어국': 'media', '재정국': 'finance', '대외협력국': 'partners', '실버새가족국': 'silver', '교육국': 'edu', '예배국': 'worship', '선교국': 'mission', '관리국': 'facility' };
var BRAND = '#2A6FA8'; // LA 나성순복음교회 로고 파랑 (진하게)
var PALETTE = ['#2563EB', '#7C3AED', '#059669', '#64748B', '#EA580C', '#DB2777', '#0891B2', '#CA8A04', '#DC2626', '#0D9488', '#9333EA', '#B45309'];
var DEFAULT_DEPTS = [
  ['총무국', 'O', '#2563EB'], ['미디어국', 'O', '#7C3AED'], ['재정국', 'O', '#059669'], ['교무국', 'X', '#64748B'],
  ['대외협력국', 'O', '#EA580C'], ['실버새가족국', 'O', '#DB2777'], ['교육국', 'O', '#0891B2'], ['예배국', 'O', '#CA8A04'], ['선교국', 'O', '#DC2626'], ['관리국', 'O', '#65A30D']
];
var SETTINGS = [
  ['교회 이름', 'LA 나성순복음교회', '화면 · PDF · 이메일에 나오는 이름'],
  ['담임목사 이름', '진유철', '서명란에 나오는 이름'],
  ['담임목사 이메일', 'josephyang@lafgc.com', '제출된 회의록이 가는 주소 (여러 개는 쉼표로) — 테스트가 끝나면 담임목사님 주소로 바꾸세요'],
  ['참조 이메일 (CC)', '', '제출 메일을 같이 받을 주소 (없으면 비워 두기)'],
  ['서명 완료 알림 이메일', '', '담임목사님 서명이 끝나면 PDF를 받을 주소 (관리자 등, 없으면 비워 두기)'],
  ['관리자 비밀번호', BOSS_PW, '관리자 페이지 비밀번호'],
  ['담임목사 비밀번호', BOSS_PW, '담임목사 대시보드 비밀번호'],
  ['새 국 기본 비밀번호', DEPT_PW, '「국」 시트에 국을 추가하고 비밀번호를 비워 두면 이 번호로 들어갑니다'],
  ['PDF 폴더 ID', '', '자동으로 채워집니다 (내 드라이브 › 제직기도회 회의록)']
];

/* ───────────────────────── 공통 화면 코드 (서버 · 브라우저 같이 씀) ───────────────────────── */

function mtEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function mtDate(ymd, short) {
  var m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(ymd || '');
  var d = new Date(+m[1], +m[2] - 1, +m[3]);
  var w = '일월화수목금토'.charAt(d.getDay());
  return short ? (+m[2]) + '월 ' + (+m[3]) + '일 (' + w + ')' : m[1] + '년 ' + (+m[2]) + '월 ' + (+m[3]) + '일 (' + w + ')';
}

/** Quill 내용(Delta) → 줄 목록. 번호 목록은 1. → 가. → 1) → 가) → (1) → (가) */
function mtLines(delta) {
  var ops = (delta && delta.ops) || (Array.isArray(delta) ? delta : []);
  var lines = [], cur = [];
  var INL = ['bold', 'italic', 'underline', 'strike', 'color', 'background', 'size'];
  var BLK = ['header', 'list', 'indent', 'align'];
  function pick(a, keys) { var o = {}; keys.forEach(function (k) { if (a && a[k] != null && a[k] !== false) o[k] = a[k]; }); return o; }
  ops.forEach(function (op) {
    if (typeof op.insert !== 'string') return;
    var parts = op.insert.split('\n');
    parts.forEach(function (p, i) {
      if (p) cur.push({ t: p, a: pick(op.attributes, INL) });
      if (i < parts.length - 1) { lines.push({ segs: cur, b: pick(op.attributes, BLK) }); cur = []; }
    });
  });
  if (cur.length) lines.push({ segs: cur, b: {} });
  while (lines.length && !lines[lines.length - 1].segs.length && !lines[lines.length - 1].b.list) lines.pop();
  var HAN = '가나다라마바사아자차카타파하';
  function num(n, lv) {
    var k = lv % 6, h = HAN.charAt((n - 1) % HAN.length);
    return [n + '.', h + '.', n + ')', h + ')', '(' + n + ')', '(' + h + ')'][k];
  }
  var cnt = [];
  lines.forEach(function (L) {
    var lv = +L.b.indent || 0;
    if (L.b.list === 'ordered') { cnt.length = lv + 1; cnt[lv] = (cnt[lv] || 0) + 1; L.mk = num(cnt[lv], lv); }
    else if (L.b.list) { cnt.length = lv + 1; cnt[lv] = 0; L.mk = ['•', '◦', '▪'][lv % 3]; }
    else cnt = [];
  });
  return lines;
}

function mtSeg(s) {
  var a = s.a || {}, h = mtEsc(s.t), st = [];
  var col = /^#[0-9a-f]{3,8}$|^rgba?\([\d\s.,%]+\)$/i;
  if (a.color && col.test(a.color)) st.push('color:' + a.color);
  if (a.background && col.test(a.background)) st.push('background:' + a.background + ';padding:0 2px;border-radius:3px');
  if (a.size) st.push('font-size:' + ({ small: '0.85em', large: '1.25em', huge: '1.6em' }[a.size] || '1em'));
  if (a.bold) h = '<b>' + h + '</b>';
  if (a.italic) h = '<i>' + h + '</i>';
  if (a.underline) h = '<u>' + h + '</u>';
  if (a.strike) h = '<s>' + h + '</s>';
  return st.length ? '<span style="' + st.join(';') + '">' + h + '</span>' : h;
}

/** 줄 목록 → 메일 · 화면용 HTML (인라인 스타일). opt.wrap(i, html, line) 으로 줄마다 감쌀 수 있음 */
function mtHtml(src, opt) {
  opt = opt || {};
  var lines = Array.isArray(src) ? src : mtLines(src);
  var fs = opt.size || 15;
  return lines.map(function (L, i) {
    var b = L.b, lv = +b.indent || 0;
    var inner = L.segs.map(mtSeg).join('') || '&nbsp;';
    var st = ['margin:0 0 3px', 'line-height:1.7', 'font-size:' + fs + 'px', 'word-break:keep-all', 'overflow-wrap:anywhere'];
    if (b.align && /^(center|right|justify)$/.test(b.align)) st.push('text-align:' + b.align);
    if (b.header == 1) st.push('font-size:' + (fs + 5) + 'px', 'font-weight:700', 'margin:14px 0 6px', 'line-height:1.45');
    else if (b.header == 2) st.push('font-size:' + (fs + 2) + 'px', 'font-weight:700', 'margin:10px 0 4px', 'line-height:1.5');
    var h;
    if (L.mk) {
      st.push('padding-left:' + (lv * 24 + 26) + 'px', 'text-indent:-26px');
      h = '<div style="' + st.join(';') + '"><span style="display:inline-block;width:26px;text-indent:0;font-weight:600">' + mtEsc(L.mk) + '</span>' + inner + '</div>';
    } else {
      if (lv) st.push('padding-left:' + (lv * 24) + 'px');
      h = '<div style="' + st.join(';') + '">' + inner + '</div>';
    }
    return opt.wrap ? opt.wrap(i, h, L) : h;
  }).join('');
}

// 참석자 순서: 직분 (목사 → 전도사 → 장로 → 안수집사 → 권사 → 집사 → 성도 → 직분 없음), 같은 직분은 가나다순
function mtRank(n) {
  var m = String(n || '').trim().match(/\s(\S+?)님?$/), t = m ? m[1] : '';
  var R = { '담임목사': 0, '목사': 0, '강도사': 1, '전도사': 1, '장로': 2, '안수집사': 3, '권사': 4, '집사': 5, '서리집사': 5, '성도': 6, '형제': 6, '자매': 6 };
  return t in R ? R[t] : 7;
}
function mtSortNames(arr) {
  return (arr || []).slice().sort(function (a, b) {
    var d = mtRank(a) - mtRank(b); if (d) return d;
    return String(a).localeCompare(String(b), 'ko');
  });
}

var SHARED_FNS = [mtEsc, mtDate, mtLines, mtSeg, mtHtml, mtRank, mtSortNames];

/* ───────────────────────── 웹앱 ───────────────────────── */

function doGet(e) {
  var p = (e && e.parameter) || {};
  var boot = { page: p.page || '', id: p.id || '', tk: p.tk || '', dept: p.dept || '', app: p.app === '1', gh: GH };
  try {
    var s = settings_();
    boot.church = s['교회 이름'] || 'LA 나성순복음교회';
    boot.pastor = s['담임목사 이름'] || '';
    boot.depts = depts_().filter(function (d) { return d.on; }).map(function (d) { return { name: d.name, color: d.color }; });
  } catch (err) {
    boot.fatal = '스프레드시트 설치가 아직 안 되었습니다. 메뉴 「제직기도회 회의록 › 처음 설치」를 먼저 실행해 주세요. (' + err.message + ')';
  }
  var t = HtmlService.createTemplateFromFile('Index');
  t.boot = JSON.stringify(boot).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  t.shared = SHARED_FNS.map(function (f) { return f.toString(); }).join('\n');
  return t.evaluate()
    .setTitle('제직기도회 회의록 · LA 나성순복음교회')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setFaviconUrl(APP_GH + 'icon-64.png')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** 브라우저에서 부르는 단 하나의 입구 — 결과는 JSON 문자열 */
function api(action, token, data) {
  try {
    var fn = API[action];
    if (!fn) throw new Error('알 수 없는 요청입니다.');
    return JSON.stringify({ ok: true, data: fn(token, data || {}) });
  } catch (err) {
    return JSON.stringify({ ok: false, error: String((err && err.message) || err) });
  }
}

var API = {
  /* 로그인 · 계정 */
  login: function (tok, d) {
    var role = d.role, dept = d.dept || '';
    if (role === 'dept') {
      var dp = dept_(dept);
      if (!dp || !dp.on) throw new Error('국을 다시 선택해 주세요.');
    } else if (role !== 'admin' && role !== 'pastor') throw new Error('잘못된 요청입니다.');
    var pw = pwOf_(role, dept);
    if (String(d.pw || '').trim() !== pw) {
      Utilities.sleep(600);
      throw new Error('비밀번호가 맞지 않습니다.');
    }
    return { token: makeTok_(role, dept), who: whoInfo_(role, dept) };
  },
  whoami: function (tok) {
    var u = auth_(tok);
    return { who: whoInfo_(u.role, u.dept) };
  },
  changePw: function (tok, d) {
    var u = auth_(tok);
    var cur = pwOf_(u.role, u.dept), nw = String(d.nw || '').trim();
    if (String(d.old || '').trim() !== cur) throw new Error('지금 비밀번호가 맞지 않습니다.');
    if (!/^\S{4,20}$/.test(nw)) throw new Error('새 비밀번호는 띄어쓰기 없이 4~20자로 넣어 주세요.');
    withLock_(function () {
      if (u.role === 'dept') sheet_(SH.DEPT).getRange(dept_(u.dept).row, 4).setValue(nw);
      else setSetting_(u.role === 'admin' ? '관리자 비밀번호' : '담임목사 비밀번호', nw);
    });
    _S = null; _D = null;
    return { token: makeTok_(u.role, u.dept), who: whoInfo_(u.role, u.dept) };
  },

  /* 국 화면 */
  deptHome: function (tok) {
    var u = auth_(tok, ['dept']);
    var dp = dept_(u.dept);
    var list = metas_().filter(function (m) { return m.dept === u.dept && m.status !== ST.DEL; });
    sortMetas_(list);
    var last = list.filter(function (m) { return m.status !== ST.DRAFT; })[0] || list[0];
    return {
      dept: { name: dp.name, color: dp.color, chief: dp.chief, sec: dp.sec },
      saved: { sec: savedSig_(u.dept, 'sec', true), chief: savedSig_(u.dept, 'chief', true) },
      list: list, roster: roster_(u.dept),
      last: last ? { att: last.att, abs: last.abs } : null,
      defaultPw: dp.pw === (settings_()['새 국 기본 비밀번호'] || DEPT_PW)
    };
  },
  rosterRemove: function (tok, d) {
    var u = auth_(tok, ['dept', 'admin']);
    var dept = u.role === 'admin' ? d.dept : u.dept;
    withLock_(function () {
      var sh = sheet_(SH.ROSTER), v = sh.getDataRange().getValues();
      for (var i = v.length - 1; i >= 1; i--) if (v[i][0] === dept && v[i][1] === d.name) sh.deleteRow(i + 1);
    });
    return { roster: roster_(dept) };
  },

  /* 회의록 */
  getMinute: function (tok, d) {
    var u = access_(tok, d);
    var m = minute_(d.id, true);
    if (!m || m.status === ST.DEL) throw new Error('회의록을 찾을 수 없습니다.');
    if (u.role === 'dept' && m.dept !== u.dept) throw new Error('다른 국의 회의록은 볼 수 없습니다.');
    if (u.role === 'pastor' && m.status === ST.DRAFT) throw new Error('아직 제출되지 않은 회의록입니다.');
    m.color = (dept_(m.dept) || {}).color || PALETTE[0];
    m.pastorSig = (m.status === ST.DONE) ? getImg_(sys_('pastorSig')) : '';
    m.hasPastorSig = !!sys_('pastorSig');
    if ((u.role === 'pastor' || u.role === 'link') && m.status === ST.SUB) m.sigPreview = getImg_(sys_('pastorSig'));
    delete m.tk;
    m.pastorName = settings_()['담임목사 이름'] || '';
    return m;
  },
  saveMinute: function (tok, d) {
    var u = auth_(tok, ['dept', 'admin']);
    var warn = '';
    var res = withLock_(function () {
      var sh = sheet_(SH.MIN), now = new Date();
      var row = d.id ? findRow_(d.id) : 0, old = null;
      if (d.id && !row) throw new Error('회의록을 찾을 수 없습니다.');
      if (row) {
        old = sh.getRange(row, 1, 1, MIN_COLS.length).getValues()[0];
        if (u.role === 'dept' && old[1] !== u.dept) throw new Error('다른 국의 회의록입니다.');
        if (old[4] !== ST.DRAFT) throw new Error('이미 제출된 회의록은 고칠 수 없습니다. (관리자에게 「작성중으로 되돌리기」를 요청해 주세요)');
      }
      var dept = row ? old[1] : (u.role === 'dept' ? u.dept : d.dept);
      if (!dept_(dept)) throw new Error('국을 찾을 수 없습니다.');
      var date = String(d.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('회의 날짜를 넣어 주세요.');
      var att = mtSortNames(cleanNames_(d.att)), abs = cleanNames_(d.abs).filter(function (n) { return att.indexOf(n) < 0; });
      var delta = cleanDelta_(d.delta);
      var json = JSON.stringify(delta);
      if (json.length > 45000 * 4) throw new Error('회의 내용이 너무 깁니다. 조금 줄여 주세요.');
      var sec = clip_(d.sec, 30), chief = clip_(d.chief, 30), title = clip_(d.title, 80);
      var secSig = sigIn_(dept, 'sec', d.secSig, sec, old ? old[17] : '', old ? old[7] : '');
      var chiefSig = sigIn_(dept, 'chief', d.chiefSig, chief, old ? old[18] : '', old ? old[8] : '');
      if (d.submit) {
        var missing = [];
        if (!att.length) missing.push('참석자');
        if (!mtLines(delta).some(function (L) { return L.segs.length; })) missing.push('회의 내용');
        if (!sec) missing.push('서기 이름');
        if (!secSig) missing.push('서기 서명');
        if (!chief) missing.push('국장 이름'); // 국장 서명은 없어도 제출 가능
        if (missing.length) throw new Error('제출하려면 ' + missing.join(', ') + '이(가) 필요합니다.');
      }
      var id = row ? old[0] : newId_(date);
      var r = row ? old.slice() : new Array(MIN_COLS.length).join('.').split('.').map(function () { return ''; });
      r[0] = id; r[1] = dept; r[2] = date; r[3] = title; r[4] = d.submit ? ST.SUB : ST.DRAFT;
      r[5] = att.join(', '); r[6] = abs.join(', '); r[7] = sec; r[8] = chief;
      if (!row) r[9] = now;
      r[10] = now;
      if (d.submit) { r[11] = now; r[15] = r[15] || token_(); }
      r[17] = secSig; r[18] = chiefSig;
      for (var k = 0; k < 4; k++) r[19 + k] = json.slice(k * 45000, (k + 1) * 45000);
      if (!row) {
        row = Math.max(sh.getLastRow(), 1) + 1;
        sh.getRange(row, 1, 1, r.length).setNumberFormat('@');
        sh.getRange(row, 10, 1, 4).setNumberFormat('yyyy-mm-dd hh:mm');
      }
      sh.getRange(row, 1, 1, r.length).setValues([r]);
      touchRoster_(dept, att.concat(abs), d.submit ? date : '');
      var dp = dept_(dept), dsh = sheet_(SH.DEPT);
      if (chief && chief !== dp.chief) dsh.getRange(dp.row, 5).setValue(chief);
      if (sec && sec !== dp.sec) dsh.getRange(dp.row, 6).setValue(sec);
      // 새로 그린 서명은 그 이름과 함께 기억 (다음 회의록에서 「저장된 서명 넣기」)
      if (sec && secSig && d.secSig && d.secSig !== 'saved') setSys_('sig.sec.' + dept, JSON.stringify({ n: sec, v: secSig }));
      if (chief && chiefSig && d.chiefSig && d.chiefSig !== 'saved') setSys_('sig.chief.' + dept, JSON.stringify({ n: chief, v: chiefSig }));
      _D = null;
      return { id: id, status: r[4] };
    });
    if (d.submit) {
      try { sendSubmitMail_(res.id); } catch (err) { warn = '제출은 되었지만 이메일을 보내지 못했습니다: ' + err.message; }
    }
    res.warn = warn;
    return res;
  },
  deleteMinute: function (tok, d) {
    var u = auth_(tok, ['dept', 'admin']);
    withLock_(function () {
      var row = findRow_(d.id);
      if (!row) throw new Error('회의록을 찾을 수 없습니다.');
      var sh = sheet_(SH.MIN), v = sh.getRange(row, 1, 1, META_N).getValues()[0];
      if (u.role === 'dept' && (v[1] !== u.dept || v[4] !== ST.DRAFT)) throw new Error('작성중인 회의록만 지울 수 있습니다.');
      sh.getRange(row, 5).setValue(ST.DEL);
      sh.getRange(row, 11).setValue(new Date());
    });
    return true;
  },
  pdf: function (tok, d) {
    access_(tok, d);
    var m = minute_(d.id, true);
    if (!m || m.status === ST.DEL) throw new Error('회의록을 찾을 수 없습니다.');
    var u = d.tk ? null : auth_(tok);
    if (u && u.role === 'dept' && m.dept !== u.dept) throw new Error('다른 국의 회의록입니다.');
    var blob = null, url = '';
    if (m.status === ST.DONE && m.pdf) {
      try { var f = DriveApp.getFileById(fileId_(m.pdf)); if (!f.isTrashed()) { blob = f.getBlob(); url = m.pdf; } } catch (e) { blob = null; }
    }
    if (!blob) blob = buildPdf_(m);
    return { name: pdfName_(m), b64: Utilities.base64Encode(blob.getBytes()), url: url };
  },

  /* 담임목사 */
  pastorHome: function (tok) {
    auth_(tok, ['pastor']);
    var list = metas_().filter(function (m) { return m.status === ST.SUB || m.status === ST.DONE; });
    sortMetas_(list);
    return { list: list, depts: deptsLite_(), hasSig: !!sys_('pastorSig'), pastor: settings_()['담임목사 이름'] || '' };
  },
  sign: function (tok, d) {
    var u = access_(tok, d);
    if (u.role !== 'pastor' && u.role !== 'link') throw new Error('담임목사님만 서명할 수 있습니다.');
    if (d.sig) setPastorSig_(d.sig);
    var justSigned = false;
    withLock_(function () {
      var row = findRow_(d.id);
      if (!row) throw new Error('회의록을 찾을 수 없습니다.');
      var sh = sheet_(SH.MIN), v = sh.getRange(row, 1, 1, MIN_COLS.length).getValues()[0];
      if (v[4] !== ST.SUB && v[4] !== ST.DONE) throw new Error('제출된 회의록이 아닙니다.');
      if (d.comments) {
        var c = cleanComments_(d.comments);
        sh.getRange(row, 17).setValue(JSON.stringify(c));
        sh.getRange(row, 14).setValue(c.items.length + (c.g ? 1 : 0));
      }
      if (d.sign && v[4] === ST.SUB) {
        if (!sys_('pastorSig')) throw new Error('담임목사님 서명이 등록되어 있지 않습니다.');
        sh.getRange(row, 5).setValue(ST.DONE);
        sh.getRange(row, 13).setValue(new Date()).setNumberFormat('yyyy-mm-dd hh:mm');
        justSigned = true;
      }
    });
    var m = minute_(d.id, true);
    if (m.status === ST.DONE && (justSigned || d.comments)) {
      savePdf_(m);
      m = minute_(d.id, true);
    }
    if (justSigned) { try { sendSignedMail_(m); } catch (e) { } }
    return API.getMinute(tok, d);
  },
  setPastorSig: function (tok, d) {
    var u = auth_(tok, ['pastor', 'admin']);
    if (d.clear) { if (u.role !== 'admin') throw new Error('관리자만 지울 수 있습니다.'); setSys_('pastorSig', ''); return { sig: '' }; }
    setPastorSig_(d.sig);
    return { sig: getImg_(sys_('pastorSig')) };
  },
  getPastorSig: function (tok) {
    auth_(tok, ['pastor', 'admin']);
    return { sig: getImg_(sys_('pastorSig')) };
  },

  /* 관리자 */
  adminHome: function (tok) {
    auth_(tok, ['admin']);
    var list = metas_().filter(function (m) { return m.status !== ST.DEL; });
    sortMetas_(list);
    var s = settings_();
    return {
      list: list, depts: deptsLite_(true), hasSig: !!sys_('pastorSig'),
      pastorEmail: s['담임목사 이메일'] || '', folder: s['PDF 폴더 ID'] ? 'https://drive.google.com/drive/folders/' + s['PDF 폴더 ID'] : '',
      sheet: SpreadsheetApp.getActive().getUrl()
    };
  },
  adminAction: function (tok, d) {
    auth_(tok, ['admin']);
    var msg = '';
    if (d.act === 'reopen') {
      withLock_(function () {
        var row = findRow_(d.id); if (!row) throw new Error('회의록을 찾을 수 없습니다.');
        var sh = sheet_(SH.MIN);
        sh.getRange(row, 5).setValue(ST.DRAFT);
        sh.getRange(row, 13).setValue('');
        sh.getRange(row, 11).setValue(new Date());
      });
      msg = '작성중으로 되돌렸습니다. 해당 국에서 다시 고치고 제출할 수 있습니다.';
    } else if (d.act === 'resend') {
      var m0 = minute_(d.id, false);
      if (!m0 || m0.status !== ST.SUB) throw new Error('서명 대기 중인 회의록만 다시 보낼 수 있습니다.');
      sendSubmitMail_(d.id);
      msg = '담임목사님께 이메일을 다시 보냈습니다.';
    } else if (d.act === 'regen') {
      var m1 = minute_(d.id, true);
      if (!m1 || m1.status !== ST.DONE) throw new Error('서명이 끝난 회의록만 PDF를 다시 만들 수 있습니다.');
      savePdf_(m1);
      msg = 'PDF를 다시 만들어 드라이브에 저장했습니다.';
    } else if (d.act === 'delete') {
      API.deleteMinute(tok, d);
      msg = '삭제했습니다. (시트에는 「삭제」 상태로 남아 있습니다)';
    } else throw new Error('알 수 없는 작업입니다.');
    return { msg: msg };
  },
  adminResetPw: function (tok, d) {
    auth_(tok, ['admin']);
    var s = settings_();
    withLock_(function () {
      if (d.target === 'pastor') setSetting_('담임목사 비밀번호', BOSS_PW);
      else {
        var dp = dept_(d.target); if (!dp) throw new Error('국을 찾을 수 없습니다.');
        sheet_(SH.DEPT).getRange(dp.row, 4).setValue(s['새 국 기본 비밀번호'] || DEPT_PW);
      }
    });
    _S = null; _D = null;
    return { msg: (d.target === 'pastor' ? '담임목사' : d.target) + ' 비밀번호를 처음 번호(' + (d.target === 'pastor' ? BOSS_PW : (s['새 국 기본 비밀번호'] || DEPT_PW)) + ')로 바꿨습니다.' };
  }
};

/* ───────────────────────── 인증 ───────────────────────── */

function secret_() {
  var p = PropertiesService.getScriptProperties(), s = p.getProperty('SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SECRET', s); }
  return s;
}
function hmac_(s) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, secret_())).replace(/=+$/, '');
}
function pwOf_(role, dept) {
  var s = settings_();
  if (role === 'admin') return String(s['관리자 비밀번호'] || BOSS_PW).trim();
  if (role === 'pastor') return String(s['담임목사 비밀번호'] || BOSS_PW).trim();
  var d = dept_(dept);
  return d ? d.pw : '\u0000';
}
function makeTok_(role, dept) {
  var exp = Date.now() + 1000 * 60 * 60 * 24 * 60;
  var pl = [role, dept || '', exp].join('|');
  return Utilities.base64EncodeWebSafe(Utilities.newBlob(pl).getBytes()).replace(/=+$/, '') + '.' + hmac_(pl + '|' + pwOf_(role, dept));
}
function auth_(tok, roles) {
  var bad = new Error('로그인이 필요합니다. (다시 로그인해 주세요)');
  if (!tok || String(tok).indexOf('.') < 0) throw bad;
  var parts = String(tok).split('.'), b = parts[0];
  while (b.length % 4) b += '=';
  var pl;
  try { pl = Utilities.newBlob(Utilities.base64DecodeWebSafe(b)).getDataAsString(); } catch (e) { throw bad; }
  var f = pl.split('|');
  if (f.length !== 3 || +f[2] < Date.now()) throw bad;
  if (hmac_(pl + '|' + pwOf_(f[0], f[1])) !== parts[1]) throw bad;
  if (f[0] === 'dept') { var d = dept_(f[1]); if (!d || !d.on) throw bad; }
  if (roles && roles.indexOf(f[0]) < 0) throw new Error('이 화면을 볼 수 있는 권한이 없습니다.');
  return { role: f[0], dept: f[1] };
}
/** 로그인 토큰 또는 이메일 링크 토큰(id+tk) 둘 중 하나로 확인 */
function access_(tok, d) {
  if (d && d.id && d.tk) {
    var row = findRow_(d.id);
    if (row) {
      var v = sheet_(SH.MIN).getRange(row, 1, 1, META_N).getValues()[0];
      if (v[15] && String(v[15]) === String(d.tk) && (v[4] === ST.SUB || v[4] === ST.DONE)) return { role: 'link' };
    }
    throw new Error('링크가 만료되었거나 잘못되었습니다. 담임목사 대시보드에서 열어 주세요.');
  }
  return auth_(tok);
}
function whoInfo_(role, dept) {
  if (role === 'dept') { var d = dept_(dept); return { role: role, dept: dept, color: d.color, label: dept }; }
  return { role: role, dept: '', label: role === 'admin' ? '관리자' : '담임목사' };
}
function token_() { return Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8); }

/* ───────────────────────── 시트 읽고 쓰기 ───────────────────────── */

var _S = null, _D = null;
function ss_() { return SpreadsheetApp.getActive(); }
function sheet_(name) {
  var sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('「' + name + '」 시트가 없습니다. 메뉴 「제직기도회 회의록 › 처음 설치」를 실행해 주세요.');
  return sh;
}
function settings_() {
  if (_S) return _S;
  var v = sheet_(SH.SET).getDataRange().getValues(), o = {};
  v.forEach(function (r) { if (r[0]) o[String(r[0]).trim()] = String(r[1] == null ? '' : r[1]).trim(); });
  return (_S = o);
}
function setSetting_(key, val) {
  var sh = sheet_(SH.SET), v = sh.getDataRange().getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).trim() === key) { sh.getRange(i + 1, 2).setValue(val); _S = null; return; }
  sh.appendRow([key, val, '']); _S = null;
}
function depts_() {
  if (_D) return _D;
  var v = sheet_(SH.DEPT).getDataRange().getValues(), def = settings_()['새 국 기본 비밀번호'] || DEPT_PW;
  var list = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i], name = String(r[1] || '').trim();
    if (!name) continue;
    var col = String(r[6] || '').trim();
    list.push({
      row: i + 1, order: Number(r[0]) || i, name: name,
      on: !/^(x|아니오|아니요|no|n|false|0)$/i.test(String(r[2]).trim()),
      pw: String(r[3] == null ? '' : r[3]).trim() || def,
      chief: String(r[4] || '').trim(), sec: String(r[5] || '').trim(),
      color: /^#[0-9a-f]{6}$/i.test(col) ? col : PALETTE[(i - 1) % PALETTE.length],
      email: String(r[7] || '').trim()
    });
  }
  list.sort(function (a, b) { return a.order - b.order; });
  return (_D = list);
}
function dept_(name) { return depts_().filter(function (d) { return d.name === name; })[0] || null; }
function deptsLite_(all) {
  return depts_().filter(function (d) { return all || d.on; }).map(function (d) { return { name: d.name, color: d.color, on: d.on, chief: d.chief }; });
}
function sys_(key) {
  var sh = ss_().getSheetByName(SH.SYS); if (!sh) return '';
  var v = sh.getDataRange().getValues();
  for (var i = 0; i < v.length; i++) if (v[i][0] === key) return String(v[i][1] || '');
  return '';
}
function setSys_(key, val) {
  var sh = sheet_(SH.SYS), v = sh.getDataRange().getValues();
  for (var i = 0; i < v.length; i++) if (v[i][0] === key) { sh.getRange(i + 1, 2).setValue(val); return; }
  sh.appendRow([key, val]);
}
/* 서기 · 국장 저장된 서명 — 시스템 시트 sig.sec.<국> / sig.chief.<국> = {"n":이름,"v":서명} */
function savedSig_(dept, k, withImg) {
  try { var o = JSON.parse(sys_('sig.' + k + '.' + dept) || 'null'); } catch (e) { o = null; }
  if (!o || !o.n || !o.v) return null;
  return withImg ? { name: o.n, img: getImg_(o.v) } : { name: o.n, v: o.v };
}
// 회의록에 들어갈 서명 정하기: null=그대로, ''=지우기, 'saved'=저장된 서명, data:…=새 서명
function sigIn_(dept, k, inp, name, oldSig, oldName) {
  if (inp === 'saved') {
    var sv = savedSig_(dept, k, false);
    if (!sv || sv.n !== name) throw new Error((k === 'sec' ? '서기' : '국장') + ' 이름이 저장된 서명과 다릅니다. 새로 서명해 주세요.');
    return sv.v;
  }
  if (inp === null || inp === undefined) return oldName && oldName !== name ? '' : oldSig; // 이름이 바뀌면 예전 서명은 버림
  return putImg_(inp, k);
}
function setPastorSig_(dataUrl) {
  if (!/^data:image\/(png|jpeg);base64,/.test(String(dataUrl || ''))) throw new Error('서명 이미지가 올바르지 않습니다.');
  setSys_('pastorSig', putImg_(dataUrl, 'pastor'));
}
function withLock_(fn) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(25000)) throw new Error('다른 사람이 저장 중입니다. 잠시 후 다시 눌러 주세요.');
  try { return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); }
}
function findRow_(id) {
  if (!id) return 0;
  var sh = sheet_(SH.MIN), n = sh.getLastRow();
  if (n < 2) return 0;
  var ids = sh.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}
function newId_(date) {
  return 'M' + date.replace(/-/g, '').slice(2) + '-' + Utilities.getUuid().slice(0, 6).toUpperCase();
}
function ymd_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return String(v || '').slice(0, 10);
}
function ts_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm');
  return String(v || '');
}
function names_(s) { return String(s || '').split(/\s*,\s*/).filter(String); }
function clip_(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n); }
function rowToMin_(r, full) {
  var m = {
    id: String(r[0]), dept: String(r[1]), date: ymd_(r[2]), title: String(r[3] || ''), status: String(r[4] || ''),
    att: mtSortNames(names_(r[5])), abs: names_(r[6]), sec: String(r[7] || ''), chief: String(r[8] || ''),
    created: ts_(r[9]), updated: ts_(r[10]), submitted: ts_(r[11]), signed: ts_(r[12]),
    cmt: Number(r[13]) || 0, pdf: String(r[14] || '')
  };
  if (full) {
    m.comments = parseJson_(r[16], { items: [], g: '' });
    m.secSig = getImg_(r[17]); m.chiefSig = getImg_(r[18]);
    m.delta = parseJson_([r[19], r[20], r[21], r[22]].join(''), { ops: [{ insert: '\n' }] });
    m.tk = String(r[15] || '');
  }
  return m;
}
function metas_() {
  var sh = sheet_(SH.MIN), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, META_N).getValues().filter(function (r) { return r[0]; }).map(function (r) { return rowToMin_(r, false); });
}
function sortMetas_(list) {
  list.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.created < b.created ? 1 : -1); });
}
function minute_(id, full) {
  var row = findRow_(id); if (!row) return null;
  var r = sheet_(SH.MIN).getRange(row, 1, 1, full ? MIN_COLS.length : META_N).getValues()[0];
  return rowToMin_(r, full);
}
function parseJson_(s, dflt) { try { return s ? JSON.parse(s) : dflt; } catch (e) { return dflt; } }

/* 명단 */
function cleanNames_(arr) {
  var out = [];
  (Array.isArray(arr) ? arr : []).forEach(function (n) {
    n = clip_(n, 30).replace(/[,·]/g, ' ').trim();
    n = n.replace(/\s+/g, ' ').replace(/^(.{2,})님$/, '$1').trim(); // 직분은 그대로 두고 끝의 「님」만 뗌 (홍길동 집사님 → 홍길동 집사)
    if (n && out.indexOf(n) < 0) out.push(n);
  });
  return out.slice(0, 300);
}
/* 빠른 선택 명단 — 명단 시트: 국 · 이름 · 사용 횟수 · 최근 사용(회의 날짜) · 최근 넣은 날
   3개월 넘게 회의록에 들어가지 않은 이름은 명단에서 숨김 (시트에는 남음). 회의록에 다시 넣으면 다시 나옴. */
var ROSTER_MONTHS = 3;
function ymd_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return String(v || '').slice(0, 10);
}
function rosterCut_() { var d = new Date(); d.setMonth(d.getMonth() - ROSTER_MONTHS); return ymd_(d); }
function roster_(dept) {
  var sh = ss_().getSheetByName(SH.ROSTER); if (!sh) return [];
  var v = sh.getDataRange().getValues(), cut = rosterCut_(), today = ymd_(new Date()), fix = [];
  var out = [];
  for (var i = 1; i < v.length; i++) {
    var r = v[i]; if (r[0] !== dept || !r[1]) continue;
    var a = ymd_(r[3]), b = ymd_(r[4]);
    if (!a && !b) { b = today; fix.push(i + 1); } // 날짜 기록이 없던 예전 이름: 오늘부터 3개월 셈
    var last = a > b ? a : b;
    if (last >= cut) out.push(r);
  }
  if (fix.length) try { fix.forEach(function (row) { sh.getRange(row, 5).setNumberFormat('@').setValue(today); }); rosterHdr_(sh); } catch (e) { }
  return mtSortNames(out.map(function (r) { return String(r[1]); }));
}
function rosterHdr_(sh) {
  if (String(sh.getRange(1, 5).getValue()) === '') sh.getRange(1, 5).setValue('최근 넣은 날 (3개월 지나면 명단에서 숨김)').setFontWeight('bold');
}
function touchRoster_(dept, names, date) {
  if (!names.length) return;
  var sh = sheet_(SH.ROSTER), v = sh.getDataRange().getValues(), idx = {}, today = ymd_(new Date());
  for (var i = 1; i < v.length; i++) if (v[i][0] === dept) idx[v[i][1]] = i + 1;
  var add = [];
  names.forEach(function (n) {
    if (idx[n]) {
      if (date) { var c = sh.getRange(idx[n], 3); c.setValue((Number(c.getValue()) || 0) + 1); sh.getRange(idx[n], 4).setValue(date); }
      sh.getRange(idx[n], 5).setNumberFormat('@').setValue(today);
    }
    else add.push([dept, n, date ? 1 : 0, date || '', today]);
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, 5).setNumberFormat('@').setValues(add);
  rosterHdr_(sh);
}

/* 내용 · 코멘트 검사 */
function cleanDelta_(delta) {
  var ops = (delta && delta.ops) || [];
  var ok = { bold: 1, italic: 1, underline: 1, strike: 1, color: 1, background: 1, size: 1, header: 1, list: 1, indent: 1, align: 1 };
  var out = [];
  ops.forEach(function (op) {
    if (typeof op.insert !== 'string') return;
    var a = {}, has = false;
    Object.keys(op.attributes || {}).forEach(function (k) {
      var v = op.attributes[k];
      if (!ok[k] || v == null || v === false) return;
      if (k === 'header') v = Math.min(3, Math.max(1, parseInt(v, 10) || 1));
      else if (k === 'indent') v = Math.min(8, Math.max(0, parseInt(v, 10) || 0));
      else if (k === 'list') { if (!/^(ordered|bullet)$/.test(v)) return; }
      else if (k === 'size') { if (!/^(small|large|huge)$/.test(v)) return; }
      else if (k === 'align') { if (!/^(center|right|justify)$/.test(v)) return; }
      else if (k === 'color' || k === 'background') { if (!/^#[0-9a-f]{3,8}$|^rgba?\([\d\s.,%]+\)$/i.test(v)) return; }
      else v = true;
      a[k] = v; has = true;
    });
    var o = { insert: op.insert.replace(/\r/g, '') };
    if (has) o.attributes = a;
    out.push(o);
  });
  if (!out.length || !/\n$/.test(out[out.length - 1].insert)) out.push({ insert: '\n' });
  return { ops: out };
}
function cleanComments_(c) {
  var items = (c.items || []).filter(function (x) { return x && x.k && String(x.t || '').trim(); }).slice(0, 100).map(function (x) {
    return { k: String(x.k).slice(0, 20), q: String(x.q || '').slice(0, 200), t: String(x.t).trim().slice(0, 2000) };
  });
  return { items: items, g: String(c.g || '').trim().slice(0, 4000), at: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm') };
}

/* 서명 이미지 — 작은 것은 시트에, 큰 것은 드라이브에 */
function putImg_(dataUrl, name) {
  if (!dataUrl) return '';
  var m = String(dataUrl).match(/^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error('서명 이미지가 올바르지 않습니다.');
  if (dataUrl.length < 45000) return dataUrl;
  var f = folder_('서명').createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name + '-' + Date.now() + '.png'));
  return 'drive:' + f.getId();
}
function getImg_(v) {
  v = String(v || '');
  if (!v) return '';
  if (v.indexOf('drive:') === 0) {
    try { var b = DriveApp.getFileById(v.slice(6)).getBlob(); return 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()); }
    catch (e) { return ''; }
  }
  return v;
}
function imgBlob_(dataUrl, name) {
  var m = String(dataUrl || '').match(/^data:(image\/(?:png|jpeg));base64,(.+)$/);
  return m ? Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name) : null;
}

/* 드라이브 폴더: 내 드라이브 › 제직기도회 회의록 › (PDF/연도/국 · 서명) */
function rootFolder_() {
  var id = settings_()['PDF 폴더 ID'];
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) { if (f.getName() !== '제직기도회 회의록') f.setName('제직기도회 회의록'); return f; } } catch (e) { } }
  var it = DriveApp.getFoldersByName('제직기도회 회의록'), f2 = it.hasNext() ? it.next() : DriveApp.createFolder('제직기도회 회의록');
  setSetting_('PDF 폴더 ID', f2.getId());
  return f2;
}
function folder_() {
  var f = rootFolder_();
  for (var i = 0; i < arguments.length; i++) {
    var it = f.getFoldersByName(arguments[i]);
    f = it.hasNext() ? it.next() : f.createFolder(arguments[i]);
  }
  return f;
}
function fileId_(url) { var m = String(url).match(/[-\w]{25,}/); return m ? m[0] : ''; }
function pdfName_(m) { return m.date + ' ' + m.dept + ' 제직기도회 회의록.pdf'; }

/* ───────────────────────── PDF (Google 문서 → PDF, Noto Sans KR 글꼴 포함) ───────────────────────── */

function logoBlob_() {
  var c = CacheService.getScriptCache(), b64 = c.get('logo2');
  if (!b64) {
    try {
      var r = UrlFetchApp.fetch(LOGO_PNG, { muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) return null;
      b64 = Utilities.base64Encode(r.getContent());
      c.put('logo2', b64, 21600);
    } catch (e) { return null; }
  }
  return Utilities.newBlob(Utilities.base64Decode(b64), 'image/png', 'logo.png');
}
function pngSize_(blob) {
  var b = blob.getBytes();
  function u32(o) { return ((b[o] & 255) << 24) | ((b[o + 1] & 255) << 16) | ((b[o + 2] & 255) << 8) | (b[o + 3] & 255); }
  if (b.length > 24 && (b[1] & 255) === 0x50) return { w: u32(16), h: u32(20) };
  return { w: 3, h: 1 };
}
function hexMix_(hex, t) { // 흰색과 섞기 (t=0 원래색, 1 흰색)
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  function f(x) { return ('0' + Math.round(x + (255 - x) * t).toString(16)).slice(-2); }
  return '#' + f(r) + f(g) + f(b);
}

/* 한 장(US Letter)에 맞추기: 내용 양을 미리 계산해서 단계(0~3)를 고르고, 그래도 넘치면 한 단계 더 줄여서 다시 만듦 */
var PDF_LV = [
  { mt: 40, mb: 36, ml: 50, body: 10.5, lh: 1.15, after: 3, sec: 14, title: 20, dept: 10.5, logo: 32, sig: 44, pad: 5, info: 10.5 },
  { mt: 34, mb: 32, ml: 46, body: 10, lh: 1.08, after: 2, sec: 11, title: 18, dept: 10, logo: 28, sig: 38, pad: 4, info: 10 },
  { mt: 30, mb: 28, ml: 42, body: 9.5, lh: 1.0, after: 1.5, sec: 8, title: 16, dept: 9.5, logo: 24, sig: 32, pad: 3, info: 9.5 },
  { mt: 26, mb: 24, ml: 38, body: 9, lh: 1.0, after: 1, sec: 6, title: 15, dept: 9, logo: 22, sig: 28, pad: 2, info: 9 }
];
function textW_(s, size) { // 글자 폭 대략 계산 (한글 1em, 영문·숫자 0.56em)
  var w = 0; s = String(s || '');
  for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); w += c > 0x2E80 ? 1 : c === 32 ? 0.3 : 0.56; }
  return w * size;
}
function estHeight_(m, L) {
  var W = 612 - L.ml * 2, LH = 1.62; // Noto Sans KR 실제 줄 높이 ≈ 1.62em (PDF로 재어 봄)
  var lineH = function (size) { return size * LH * L.lh; };
  var h = L.logo + 10;                                         // 머리
  h += lineH(L.dept) + lineH(L.title) + lineH(L.body) + 10 + 6; // 제목 + 색 띠
  var infoW = W - 70;
  [mtDate(m.date), m.title, m.att.join(', ')].forEach(function (t, i) {
    if (i === 1 && !t) return;
    h += Math.max(1, Math.ceil(textW_(t || '—', L.info) / infoW)) * lineH(L.info) + L.pad * 2;
  });
  h += L.sec + lineH(11) + 4;                                  // 회의 내용 제목
  mtLines(m.delta).forEach(function (Ln) {
    var size = Ln.b.header == 1 ? L.body + 3.5 : Ln.b.header == 2 ? L.body + 1.5 : L.body;
    var ind = (+Ln.b.indent || 0) * 16 + (Ln.mk ? 16 : 0);
    var t = Ln.segs.map(function (x) { return x.t; }).join('');
    h += Math.max(1, Math.ceil(textW_(t, size) / (W - ind))) * lineH(size) + L.after + (Ln.b.header ? L.sec / 2 : 0);
  });
  var c = m.comments || {};
  if ((c.items && c.items.length) || c.g) {
    h += L.sec + lineH(11) + 4;
    (c.items || []).forEach(function (x) { h += lineH(8.5) + Math.ceil(textW_(x.t, L.body) / (W - 60)) * lineH(L.body) + L.pad * 2; });
    if (c.g) h += Math.ceil(textW_(c.g, L.body) / (W - 60)) * lineH(L.body) + L.pad * 2;
  }
  h += L.sec + lineH(11) + 4;                                  // 서명 제목
  h += lineH(8.5) + L.sig + 8 + lineH(10.5) + lineH(8) + L.pad * 8; // 서명 표
  return h;
}
function pdfPages_(blob) {
  var s = blob.getDataAsString('ISO-8859-1');
  var n = (s.match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
  var c = s.match(/\/Count\s+(\d+)/g) || [];
  c.forEach(function (x) { n = Math.max(n, +x.replace(/\D/g, '')); });
  return n || 1;
}
function buildPdf_(m) {
  var avail = function (L) { return 792 - L.mt - L.mb - 16; }; // 16 = 꼬리말
  var lv = 0;
  while (lv < PDF_LV.length - 1 && estHeight_(m, PDF_LV[lv]) > avail(PDF_LV[lv]) * 0.97) lv++;
  var blob = buildPdfAt_(m, PDF_LV[lv]), tries = 0;
  while (lv < PDF_LV.length - 1 && tries < 2 && pdfPages_(blob) > 1) { lv++; tries++; blob = buildPdfAt_(m, PDF_LV[lv]); }
  return blob;
}
function buildPdfAt_(m, L) {
  var s = settings_(), A = DocumentApp.Attribute, H = DocumentApp.HorizontalAlignment;
  var color = BRAND; // 교회 로고 색
  var name = pdfName_(m).replace(/\.pdf$/, '');
  var doc = DocumentApp.create(name);
  var file = DriveApp.getFileById(doc.getId());
  var at = function (o) { var r = {}; Object.keys(o).forEach(function (k) { r[A[k]] = o[k]; }); return r; };
  var LH = L.lh;
  try {
    var body = doc.getBody();
    body.setPageWidth(612).setPageHeight(792).setMarginTop(L.mt).setMarginBottom(L.mb).setMarginLeft(L.ml).setMarginRight(L.ml);
    body.setHeadingAttributes(DocumentApp.ParagraphHeading.NORMAL, at({ FONT_FAMILY: FONT, FONT_SIZE: L.body, FOREGROUND_COLOR: '#000000', LINE_SPACING: LH, SPACING_BEFORE: 0, SPACING_AFTER: 0 }));
    var W = 612 - L.ml * 2;
    var P0 = at({ SPACING_BEFORE: 0, SPACING_AFTER: 0, LINE_SPACING: LH, INDENT_FIRST_LINE: 0, INDENT_START: 0 });

    // ① 머리 — 로고 · 교회 이름
    var head = body.appendTable([['', '']]);
    head.setBorderWidth(0).setColumnWidth(0, W * 0.55).setColumnWidth(1, W * 0.45);
    var c0 = head.getCell(0, 0), c1 = head.getCell(0, 1);
    pad0_(c0); pad0_(c1); c1.setVerticalAlignment(DocumentApp.VerticalAlignment.CENTER);
    var lb = logoBlob_();
    if (lb) { var sz = pngSize_(lb); c0.getChild(0).asParagraph().appendInlineImage(lb).setHeight(L.logo).setWidth(Math.round(L.logo * sz.w / sz.h)); }
    else c0.getChild(0).asParagraph().appendText(s['교회 이름'] || 'LA 나성순복음교회');
    var hp = c1.getChild(0).asParagraph(); hp.setAlignment(H.RIGHT);
    hp.appendText('LA FULL GOSPEL CHURCH\n제직기도회 회의록 · Minutes').setAttributes(at({ FONT_SIZE: 7.5, FOREGROUND_COLOR: '#7A8494', BOLD: false }));

    // ② 제목
    var first = body.getChild(0);
    var t1 = body.appendParagraph(m.dept); t1.setAttributes(P0); t1.setSpacingBefore(L.sec);
    t1.editAsText().setAttributes(at({ FONT_SIZE: L.dept, BOLD: true, FOREGROUND_COLOR: color }));
    var t2 = body.appendParagraph('제직기도회 회의록'); t2.setAttributes(P0);
    t2.editAsText().setAttributes(at({ FONT_SIZE: L.title, BOLD: true, FOREGROUND_COLOR: '#000000' }));
    var t3 = body.appendParagraph(mtDate(m.date) + (m.title ? '   ·   ' + m.title : '')); t3.setAttributes(P0); t3.setSpacingAfter(6);
    t3.editAsText().setAttributes(at({ FONT_SIZE: L.body, FOREGROUND_COLOR: '#3D4757', BOLD: false }));
    var bar = body.appendTable([['']]); bar.setBorderWidth(0).setColumnWidth(0, W);
    var bc = bar.getCell(0, 0); bc.setBackgroundColor(color); pad0_(bc);
    var bp = bc.getChild(0).asParagraph(); bp.setAttributes(P0); bp.setLineSpacing(0.5); bp.editAsText().setText(' '); bp.editAsText().setFontSize(2);

    // ③ 회의 정보
    var info = [['회의 일시', mtDate(m.date)]];
    if (m.title) info.push(['회의 제목', m.title]);
    info.push(['참석 ' + m.att.length + '명', m.att.join(', ') || '—']);
    var gp = body.appendParagraph(' '); gp.setAttributes(P0); gp.editAsText().setFontSize(Math.max(2, L.pad));
    var it = body.appendTable(info);
    it.setBorderColor('#D5DBE3').setBorderWidth(0.5).setColumnWidth(0, 70).setColumnWidth(1, W - 70);
    var cm = commentMap_(m.comments);
    var LBL = at({ FONT_SIZE: L.info - 1.5, BOLD: true, FOREGROUND_COLOR: '#3D4757' }), VAL = at({ FONT_SIZE: L.info, BOLD: false, FOREGROUND_COLOR: '#000000' });
    for (var i = 0; i < info.length; i++) {
      var a = it.getCell(i, 0), b = it.getCell(i, 1);
      a.setBackgroundColor('#F2F4F7'); padC_(a, L.pad); padC_(b, L.pad);
      a.getChild(0).asParagraph().setAttributes(P0); b.getChild(0).asParagraph().setAttributes(P0);
      a.editAsText().setAttributes(LBL); b.editAsText().setAttributes(VAL);
      var key = /^참석/.test(info[i][0]) ? 'att' : '';
      if (key && cm[key]) supMark_(b.getChild(0).asParagraph(), cm[key].n);
    }

    // ④ 회의 내용
    sectionTitle_(body, '회의 내용', color, L, P0, at);
    var lines = mtLines(m.delta);
    if (!lines.length) body.appendParagraph('(내용 없음)').setAttributes(P0);
    var SZ = { small: L.body - 1.5, large: L.body + 2.5, huge: L.body + 5 };
    lines.forEach(function (Ln, idx) {
      var mk = Ln.mk ? Ln.mk + '  ' : '';
      var text = Ln.segs.map(function (x) { return x.t; }).join('');
      var p = body.appendParagraph(mk + text);
      var lv = +Ln.b.indent || 0;
      var pa = { SPACING_BEFORE: Ln.b.header ? L.sec / 2 : 0, SPACING_AFTER: L.after, LINE_SPACING: LH, INDENT_FIRST_LINE: lv * 16, INDENT_START: lv * 16 + (Ln.mk ? 16 : 0) };
      if (Ln.b.align === 'center') pa.HORIZONTAL_ALIGNMENT = H.CENTER;
      else if (Ln.b.align === 'right') pa.HORIZONTAL_ALIGNMENT = H.RIGHT;
      else if (Ln.b.align === 'justify') pa.HORIZONTAL_ALIGNMENT = H.JUSTIFY;
      p.setAttributes(at(pa));
      var tx = p.editAsText(), all = (mk + text).length;
      var base = Ln.b.header == 1 ? L.body + 3.5 : Ln.b.header == 2 ? L.body + 1.5 : L.body;
      if (all) tx.setAttributes(0, all - 1, at({ FONT_SIZE: base, FOREGROUND_COLOR: '#000000', BOLD: !!Ln.b.header }));
      if (mk) tx.setBold(0, mk.length - 1, true);
      var pos = mk.length;
      Ln.segs.forEach(function (sg) {
        var e = pos + sg.t.length - 1, a2 = sg.a || {}, o = {};
        if (a2.bold) o.BOLD = true;
        if (a2.italic) o.ITALIC = true;
        if (a2.underline) o.UNDERLINE = true;
        if (a2.strike) o.STRIKETHROUGH = true;
        if (a2.color && /^#[0-9a-f]{6}$/i.test(a2.color)) o.FOREGROUND_COLOR = a2.color;
        if (a2.background && /^#[0-9a-f]{6}$/i.test(a2.background)) o.BACKGROUND_COLOR = a2.background;
        if (a2.size && SZ[a2.size]) o.FONT_SIZE = SZ[a2.size];
        if (e >= pos && Object.keys(o).length) tx.setAttributes(pos, e, at(o));
        pos = e + 1;
      });
      if (cm['ln:' + idx]) supMark_(p, cm['ln:' + idx].n);
    });

    // ⑤ 담임목사 코멘트
    var cms = m.comments || { items: [] };
    if ((cms.items && cms.items.length) || cms.g) {
      sectionTitle_(body, '담임목사 코멘트', '#B7791F', L, P0, at);
      var rows = [];
      (cms.items || []).forEach(function (x, k) { rows.push([circled_(k + 1), (labelOf_(x.k) + (x.q ? '  “' + x.q + '”' : '')) + '\n' + x.t]); });
      if (cms.g) rows.push(['전체', cms.g]);
      var ct = body.appendTable(rows);
      ct.setBorderColor('#F0DFA8').setBorderWidth(0.5).setColumnWidth(0, 36).setColumnWidth(1, W - 36);
      rows.forEach(function (r, k) {
        var x0 = ct.getCell(k, 0), x1 = ct.getCell(k, 1);
        x0.setBackgroundColor('#FFF6DA'); x1.setBackgroundColor('#FFFBEF'); padC_(x0, L.pad); padC_(x1, L.pad);
        x0.getChild(0).asParagraph().setAttributes(P0); x0.getChild(0).asParagraph().setAlignment(H.CENTER);
        x0.editAsText().setAttributes(at({ FONT_SIZE: L.body - 1, BOLD: true, FOREGROUND_COLOR: '#8A5A00' }));
        for (var q = 0; q < x1.getNumChildren(); q++) x1.getChild(q).asParagraph().setAttributes(P0);
        var tx2 = x1.editAsText(); tx2.setAttributes(at({ FONT_SIZE: L.body, FOREGROUND_COLOR: '#000000', BOLD: false }));
        var nl = r[1].indexOf('\n');
        if (nl > 0) tx2.setAttributes(0, nl - 1, at({ FONT_SIZE: L.body - 2, FOREGROUND_COLOR: '#7A6A3A' }));
      });
    }

    // ⑥ 서명
    sectionTitle_(body, '서명', color, L, P0, at);
    var ps = m.status === ST.DONE ? getImg_(sys_('pastorSig')) : '';
    var sigs = [
      { role: '서기', name: m.sec, img: m.secSig, date: m.submitted ? m.submitted.slice(0, 10) : '' },
      { role: '국장', name: m.chief, img: m.chiefSig, date: m.submitted ? m.submitted.slice(0, 10) : '' },
      { role: '담임목사', name: s['담임목사 이름'] || '', img: ps, date: m.signed ? m.signed.slice(0, 10) : '' }
    ];
    var st = body.appendTable([sigs.map(function (x) { return x.role; }), ['', '', ''], sigs.map(function (x) { return x.name || ''; }), sigs.map(function (x) { return x.date ? '서명일 ' + x.date : ''; })]);
    st.setBorderColor('#D5DBE3').setBorderWidth(0.5);
    var CEN = at({ SPACING_BEFORE: 0, SPACING_AFTER: 0, LINE_SPACING: 1, HORIZONTAL_ALIGNMENT: H.CENTER });
    for (var c = 0; c < 3; c++) {
      st.setColumnWidth(c, W / 3);
      var r0 = st.getCell(0, c), r1 = st.getCell(1, c), r2 = st.getCell(2, c), r3 = st.getCell(3, c);
      r0.setBackgroundColor('#F2F4F7');
      [r0, r1, r2, r3].forEach(function (x) { padC_(x, Math.max(2, L.pad - 1)); x.getChild(0).asParagraph().setAttributes(CEN); });
      r0.editAsText().setAttributes(at({ FONT_SIZE: 8.5, BOLD: true, FOREGROUND_COLOR: '#3D4757' }));
      r2.editAsText().setAttributes(at({ FONT_SIZE: L.body + 0.5, BOLD: true, FOREGROUND_COLOR: '#000000' }));
      r3.editAsText().setAttributes(at({ FONT_SIZE: 7.5, FOREGROUND_COLOR: '#7A8494' }));
      var ib = imgBlob_(sigs[c].img, 'sig.png'), p1 = r1.getChild(0).asParagraph();
      if (ib) { var z = pngSize_(ib), hh = L.sig, ww = Math.round(hh * z.w / z.h); if (ww > W / 3 - 16) { ww = Math.round(W / 3 - 16); hh = Math.round(ww * z.h / z.w); } p1.appendInlineImage(ib).setWidth(ww).setHeight(hh); }
      else { p1.appendText(' ').setFontSize(Math.round(L.sig * 0.7)); }
    }

    // ⑦ 꼬리말
    var foot = doc.addFooter();
    var fp = foot.getChild(0).asParagraph();
    fp.appendText((s['교회 이름'] || 'LA 나성순복음교회') + '  ·  ' + m.dept + ' 제직기도회 회의록  ·  ' + mtDate(m.date)).setAttributes(at({ FONT_SIZE: 7, FOREGROUND_COLOR: '#8A93A3' }));
    fp.setAlignment(H.CENTER);

    if (first && first.getType() === DocumentApp.ElementType.PARAGRAPH && !first.asParagraph().getText()) { try { first.removeFromParent(); } catch (e) { } }
    var last = body.getChild(body.getNumChildren() - 1);
    if (last.getType() === DocumentApp.ElementType.PARAGRAPH && !last.asParagraph().getText()) { var lp = last.asParagraph(); lp.setAttributes(P0); lp.setLineSpacing(1); lp.editAsText().setText(' '); lp.editAsText().setFontSize(1); }
    body.editAsText().setFontFamily(FONT);
    for (var q2 = 0; q2 < body.getNumChildren(); q2++) { var ch = body.getChild(q2); if (ch.getType() === DocumentApp.ElementType.TABLE) ch.asTable().editAsText().setFontFamily(FONT); }
    foot.editAsText().setFontFamily(FONT);
    doc.saveAndClose();
    return file.getAs('application/pdf').setName(pdfName_(m));
  } finally {
    try { file.setTrashed(true); } catch (e) { }
  }
}
function pad0_(cell) { cell.setPaddingTop(0).setPaddingBottom(0).setPaddingLeft(0).setPaddingRight(0); }
function padC_(cell, p) { cell.setPaddingTop(p).setPaddingBottom(p).setPaddingLeft(p + 3).setPaddingRight(p + 3); }
function sectionTitle_(body, text, color, L, P0, at) {
  var p = body.appendParagraph('■  ' + text);
  p.setAttributes(P0); p.setSpacingBefore(L.sec).setSpacingAfter(Math.max(2, L.sec / 3));
  var t = p.editAsText();
  t.setAttributes(at({ FONT_SIZE: L.body + 1, BOLD: true, FOREGROUND_COLOR: '#000000' }));
  t.setAttributes(0, 0, at({ FOREGROUND_COLOR: color, FONT_SIZE: L.body - 2 }));
}
function circled_(n) { return n <= 20 ? String.fromCharCode(0x2460 + n - 1) : '(' + n + ')'; }
function supMark_(p, n) {
  var t = p.appendText(' ' + circled_(n));
  t.setForegroundColor('#B7791F').setBold(true).setFontSize(8.5);
}
function commentMap_(c) {
  var o = {};
  ((c && c.items) || []).forEach(function (x, i) { if (!o[x.k]) o[x.k] = { n: i + 1 }; });
  return o;
}
function labelOf_(k) {
  if (k === 'att') return '참석자';
  if (k === 'abs') return '불참자';
  var m = String(k).match(/^ln:(\d+)$/);
  return m ? '회의 내용 ' + (+m[1] + 1) + '번째 줄' : '';
}
function savePdf_(m) {
  var blob = buildPdf_(m);
  var f = folder_('PDF', m.date.slice(0, 4), m.dept);
  if (m.pdf) { try { DriveApp.getFileById(fileId_(m.pdf)).setTrashed(true); } catch (e) { } }
  var file = f.createFile(blob);
  var url = 'https://drive.google.com/file/d/' + file.getId() + '/view';
  var row = findRow_(m.id);
  if (row) sheet_(SH.MIN).getRange(row, 15).setValue(url);
  return url;
}

/* ───────────────────────── 이메일 ───────────────────────── */

function appUrl_() {
  try {
    var sh = ss_().getSheetByName(SH.URL);
    if (sh) {
      var gh = String(sh.getRange('B4').getValue() || '').trim(), ex = String(sh.getRange('B3').getValue() || '').trim();
      if (gh) return gh;
      if (ex) return ex;
    }
  } catch (e) { }
  return cleanExec_(ScriptApp.getService().getUrl());
}
/** 계정 번호(/u/1/)는 빼고, 교회 계정(lafgc.com) 주소 형식은 그대로 둠 — 여러 계정이 로그인된 브라우저에서도 열림 */
function cleanExec_(u) { return String(u || '').replace(/\/u\/\d+\//, '/').replace(/\/dev$/, '/exec'); }
function link_(base, q) { return base + (base.indexOf('?') < 0 ? '?' : '&') + q; }

function mailShell_(m, color, intro, btn, extra) {
  var s = settings_();
  var info = [['회의 일시', mtDate(m.date)]];
  if (m.title) info.push(['회의 제목', m.title]);
  info.push(['참석 ' + m.att.length + '명', m.att.join(', ') || '—']);
  var F = "font-family:'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif;word-break:keep-all";
  // btn: { href, label } 또는 [{ href, label, ghost }] — 버튼 여러 개
  var btns = !btn ? [] : Array.isArray(btn) ? btn : [btn];
  var one = function (b) {
    return '<td style="padding:0 8px 8px 0"><table cellpadding="0" cellspacing="0"><tr><td style="' + (b.ghost ? 'background:#ffffff;border:1.5px solid #B9CFE3' : 'background:' + BRAND) + ';border-radius:12px"><a href="' + b.href + '" style="display:inline-block;padding:14px 24px;color:' + (b.ghost ? BRAND : '#ffffff') + ';text-decoration:none;font-size:16px;font-weight:700;' + F + '">' + b.label + '</a></td></tr></table></td>';
  };
  var button = btns.length ? '<table cellpadding="0" cellspacing="0" style="margin:6px 0 2px"><tr>' + btns.map(one).join('') + '</tr></table>' : '';
  var sig = function (role, name, cid, date) {
    return '<td width="33%" style="padding:6px;text-align:center;vertical-align:top;border:1px solid #E3E7ED;border-radius:10px">' +
      '<div style="font-size:12px;color:#6B7585;font-weight:700">' + role + '</div>' +
      '<div style="height:60px;line-height:60px">' + (cid ? '<img src="cid:' + cid + '" style="max-height:54px;max-width:150px;vertical-align:middle" alt="서명">' : '&nbsp;') + '</div>' +
      '<div style="font-size:15px;font-weight:700;color:#111">' + mtEsc(name || '') + '</div>' +
      '<div style="font-size:11px;color:#8A93A3">' + (date || '&nbsp;') + '</div></td>';
  };
  return '<div style="background:#EEF1F5;padding:22px 10px;' + F + '">' +
    '<table width="100%" cellpadding="0" cellspacing="0" style="max-width:660px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden">' +
    '<tr><td style="height:6px;padding:0;font-size:0;line-height:0"><table width="100%" cellpadding="0" cellspacing="0"><tr><td width="50%" style="height:6px;background:#3A89C9"></td><td width="25%" style="height:6px;background:#95C93D"></td><td width="25%" style="height:6px;background:#FCB316"></td></tr></table></td></tr>' +
    '<tr><td style="padding:22px 26px 0"><img src="cid:logo" alt="' + mtEsc(s['교회 이름'] || '') + '" style="height:34px"></td></tr>' +
    '<tr><td style="padding:18px 26px 4px"><div style="font-size:14px;font-weight:700;color:' + color + '">' + mtEsc(m.dept) + '</div>' +
    '<div style="font-size:26px;font-weight:800;color:#111;letter-spacing:-0.5px">제직기도회 회의록</div>' +
    '<div style="font-size:15px;color:#4A5566;margin-top:2px">' + mtEsc(mtDate(m.date)) + (m.title ? ' · ' + mtEsc(m.title) : '') + '</div></td></tr>' +
    '<tr><td style="padding:14px 26px 4px;font-size:15px;color:#333;line-height:1.6">' + intro + '</td></tr>' +
    (button ? '<tr><td style="padding:6px 26px 10px">' + button + '</td></tr>' : '') +
    '<tr><td style="padding:10px 26px"><table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px">' +
    info.map(function (r) { return '<tr><td style="width:84px;padding:9px 10px;background:#F4F6F9;border:1px solid #E3E7ED;color:#4A5566;font-weight:700;font-size:13px">' + mtEsc(r[0]) + '</td><td style="padding:9px 12px;border:1px solid #E3E7ED;color:#111;line-height:1.6">' + mtEsc(r[1]) + '</td></tr>'; }).join('') +
    '</table></td></tr>' +
    '<tr><td style="padding:14px 26px 2px"><div style="font-size:16px;font-weight:800;color:#111;border-left:4px solid ' + color + ';padding-left:10px">회의 내용</div></td></tr>' +
    '<tr><td style="padding:8px 26px 6px;color:#111">' + (mtHtml(m.delta, { size: 15 }) || '(내용 없음)') + '</td></tr>' +
    (extra || '') +
    '<tr><td style="padding:14px 26px 2px"><div style="font-size:16px;font-weight:800;color:#111;border-left:4px solid ' + color + ';padding-left:10px">서명</div></td></tr>' +
    '<tr><td style="padding:8px 20px 6px"><table width="100%" cellpadding="0" cellspacing="6"><tr>' +
    sig('서기', m.sec, m.secSig ? 'sigsec' : '', m.submitted.slice(0, 10)) + sig('국장', m.chief, m.chiefSig ? 'sigchief' : '', m.submitted.slice(0, 10)) +
    sig('담임목사', s['담임목사 이름'], m.status === ST.DONE ? 'sigpastor' : '', m.signed ? m.signed.slice(0, 10) : '서명 대기') +
    '</tr></table></td></tr>' +
    (button ? '<tr><td style="padding:12px 26px 24px">' + button + '</td></tr>' : '<tr><td style="height:18px"></td></tr>') +
    '</table><div style="max-width:660px;margin:10px auto 0;text-align:center;font-size:11px;color:#98A1AF">' + mtEsc(s['교회 이름'] || '') + ' · 제직기도회 회의록</div></div>';
}
function mailImages_(m) {
  var o = {}, lb = logoBlob_();
  if (lb) o.logo = lb;
  var a = imgBlob_(m.secSig, 'sec.png'), b = imgBlob_(m.chiefSig, 'chief.png');
  if (a) o.sigsec = a; if (b) o.sigchief = b;
  if (m.status === ST.DONE) { var p = imgBlob_(getImg_(sys_('pastorSig')), 'pastor.png'); if (p) o.sigpastor = p; }
  return o;
}
function sendSubmitMail_(id) {
  var s = settings_(), m = minute_(id, true);
  var to = s['담임목사 이메일'];
  if (!to) throw new Error('「설정」 시트에 담임목사 이메일이 없습니다.');
  var color = BRAND;
  var q = 'id=' + encodeURIComponent(m.id) + '&tk=' + m.tk;
  var href = link_(appUrl_(), 'page=quick&' + q);           // 누르면 바로 서명
  var href2 = link_(appUrl_(), 'page=sign&' + q);           // 코멘트 남기기 화면
  var html = mailShell_(m, color,
    '<b>' + mtEsc(m.dept) + '</b> 제직기도회 회의록이 제출되었습니다.<br><b>「확인 및 서명」</b>을 누르시면 바로 서명이 들어갑니다. 코멘트를 남기시려면 <b>「코멘트 남기기」</b>를 눌러 주세요.',
    [{ href: href, label: '✓ 확인 및 서명' }, { href: href2, label: '코멘트 남기기', ghost: true }]);
  var opt = { htmlBody: html, inlineImages: mailImages_(m), name: '제직기도회 회의록 · ' + (s['교회 이름'] || '') };
  if (s['참조 이메일 (CC)']) opt.cc = s['참조 이메일 (CC)'];
  MailApp.sendEmail(to, '[제직기도회 회의록] ' + m.dept + ' · ' + mtDate(m.date) + ' — 확인 및 서명 요청', '이메일을 HTML로 볼 수 없는 경우 아래 주소에서 확인해 주세요.\n' + href, opt);
}
function sendSignedMail_(m) {
  var s = settings_(), dp = dept_(m.dept) || {};
  var to = [dp.email, s['서명 완료 알림 이메일']].filter(String).join(',');
  if (!to) return;
  var color = BRAND;
  var extra = '';
  if (m.cmt) extra = '<tr><td style="padding:6px 26px"><div style="background:#FFF7DC;border:1px solid #F0DFA8;border-radius:12px;padding:12px 14px;font-size:14px;color:#5C4400">💬 담임목사님 코멘트가 ' + m.cmt + '개 있습니다. 첨부된 PDF 또는 회의록 화면에서 확인해 주세요.</div></td></tr>';
  var html = mailShell_(m, color, '담임목사님 <b>확인 및 서명</b>이 끝났습니다. 서명된 PDF를 첨부합니다.', { href: link_(appUrl_(), 'dept=' + encodeURIComponent(m.dept)), label: '회의록 열기' }, extra);
  var att = [];
  try { att.push(DriveApp.getFileById(fileId_(m.pdf)).getBlob()); } catch (e) { }
  MailApp.sendEmail(to, '[제직기도회 회의록] ' + m.dept + ' · ' + mtDate(m.date) + ' — 서명 완료', '서명 완료', { htmlBody: html, inlineImages: mailImages_(m), attachments: att, name: '제직기도회 회의록 · ' + (s['교회 이름'] || '') });
}

/* ───────────────────────── 설치 · 메뉴 ───────────────────────── */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('제직기도회 회의록')
    .addItem('처음 설치 (시트 만들기)', 'setup')
    .addItem('주소 시트 새로고침', 'refreshUrls')
    .addItem('빠진 기본 국 추가하기', 'addMissingDepts')
    .addItem('PDF 폴더 열기 주소 보기', 'showFolder')
    .addToUi();
}

function setup() {
  var ss = ss_();
  ss.setSpreadsheetTimeZone(TZ);
  var hdr = function (sh, row, n, color) {
    sh.getRange(row, 1, 1, n).setFontWeight('bold').setBackground(color || '#1F2937').setFontColor('#FFFFFF').setVerticalAlignment('middle');
    sh.setFrozenRows(row);
  };

  // 설정
  var set = ss.getSheetByName(SH.SET) || ss.insertSheet(SH.SET, 0);
  if (set.getLastRow() < 2) {
    set.clear();
    set.getRange(1, 1, 1, 3).setValues([['항목', '값', '설명']]);
    set.getRange(2, 1, SETTINGS.length, 3).setNumberFormat('@').setValues(SETTINGS);
    hdr(set, 1, 3);
    set.setColumnWidth(1, 170).setColumnWidth(2, 300).setColumnWidth(3, 520);
    set.getRange(2, 1, SETTINGS.length, 1).setFontWeight('bold').setBackground('#F3F4F6');
    set.getRange(2, 2, SETTINGS.length, 1).setBackground('#FFFBEA');
    set.getRange(2, 3, SETTINGS.length, 1).setFontColor('#6B7280').setWrap(true);
  }

  // 국
  var dep = ss.getSheetByName(SH.DEPT) || ss.insertSheet(SH.DEPT, 1);
  if (dep.getLastRow() < 2) {
    dep.clear();
    var H = ['순서', '국 이름', '회의록 작성 (O/X)', '비밀번호', '국장 (자동)', '서기 (자동)', '색상', '서명 완료 알림 이메일', '메모'];
    dep.getRange(1, 1, 1, H.length).setValues([H]);
    dep.getRange(2, 1, 40, H.length).setNumberFormat('@');
    var rows = DEFAULT_DEPTS.map(function (d, i) { return [String(i + 1), d[0], d[1], DEPT_PW, '', '', d[2], '', d[1] === 'X' ? '회의록 따로 작성하지 않음' : '']; });
    dep.getRange(2, 1, rows.length, H.length).setValues(rows);
    hdr(dep, 1, H.length);
    [50, 130, 120, 90, 110, 110, 90, 230, 220].forEach(function (w, i) { dep.setColumnWidth(i + 1, w); });
    dep.getRange(2, 3, 40, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['O', 'X'], true).build());
    rows.forEach(function (r, i) { dep.getRange(i + 2, 7).setBackground(r[6]).setFontColor('#FFFFFF'); });
    dep.getRange(rows.length + 3, 1, 3, 1).setValues([['※ 국을 추가하려면 빈 줄에 순서 · 국 이름만 넣으면 됩니다. (비밀번호를 비워 두면 「설정」의 새 국 기본 비밀번호)'], ['※ 국 이름을 바꾸면 그 국의 지난 회의록과 연결이 끊기니, 이름은 바꾸지 말고 새 줄로 추가해 주세요.'], ['※ 국장 · 서기는 회의록을 저장할 때 자동으로 채워집니다. 색상은 #RRGGBB 형식.']]).setFontColor('#6B7280');
  }

  // 회의록
  var min = ss.getSheetByName(SH.MIN) || ss.insertSheet(SH.MIN, 2);
  if (min.getLastRow() < 1) {
    min.getRange(1, 1, 1, MIN_COLS.length).setValues([MIN_COLS]);
    hdr(min, 1, MIN_COLS.length, '#374151');
    min.getRange(2, 1, 1000, MIN_COLS.length).setNumberFormat('@');
    min.getRange(2, 10, 1000, 4).setNumberFormat('yyyy-mm-dd hh:mm');
    min.setColumnWidth(1, 120).setColumnWidth(6, 260).setColumnWidth(7, 200);
    min.getRange(1, 16, 1, 8).setBackground('#9CA3AF');
  }

  // 명단
  var ros = ss.getSheetByName(SH.ROSTER) || ss.insertSheet(SH.ROSTER, 3);
  if (ros.getLastRow() < 1) {
    ros.getRange(1, 1, 1, 5).setValues([['국', '이름', '사용 횟수', '최근 사용', '최근 넣은 날 (3개월 지나면 명단에서 숨김)']]);
    hdr(ros, 1, 5);
    ros.getRange(2, 1, 2000, 5).setNumberFormat('@');
    ros.setColumnWidth(1, 120).setColumnWidth(2, 140);
  }

  // 시스템 (숨김)
  var sys = ss.getSheetByName(SH.SYS) || ss.insertSheet(SH.SYS);
  if (sys.getLastRow() < 1) sys.getRange(1, 1, 1, 2).setValues([['키', '값 (고치지 마세요)']]);
  sys.hideSheet();

  // 주소
  buildUrlSheet_();
  ['Sheet1', '시트1'].forEach(function (n) { var x = ss.getSheetByName(n); if (x && x.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(x); });
  secret_();
  rootFolder_();
  folder_('PDF');
  SpreadsheetApp.flush();
  try { SpreadsheetApp.getUi().alert('설치가 끝났습니다.\n\n다음: 배포 › 새 배포 › 웹 앱 (실행: 나, 액세스: 모든 사용자) 후 「주소」 시트 B3 칸에 배포 주소를 넣으세요.'); } catch (e) { }
}

function buildUrlSheet_() {
  var ss = ss_();
  var sh = ss.getSheetByName(SH.URL) || ss.insertSheet(SH.URL);
  var keep3 = sh.getLastRow() >= 3 ? String(sh.getRange('B3').getValue() || '') : '';
  var keep4 = sh.getLastRow() >= 4 ? String(sh.getRange('B4').getValue() || '') : '';
  sh.clear();
  sh.getRange('A1').setValue('제직기도회 회의록 페이지 주소').setFontSize(15).setFontWeight('bold');
  sh.getRange('A2').setValue('노란 칸에 주소를 넣으면 아래에 모든 페이지 주소가 만들어집니다. 사람들에게는 GitHub 주소를 알려 주세요. (경고 띠 없음)').setFontColor('#6B7280');
  sh.getRange('A3:B4').setValues([['① Apps Script 배포 주소 (/exec)', keep3], ['② GitHub 주소', keep4 || APP_GH]]);
  sh.getRange('B3:B4').setBackground('#FFF3B0').setFontWeight('bold');
  sh.getRange('A3:A4').setFontWeight('bold');
  sh.getRange('A6:C6').setValues([['페이지', 'GitHub 주소 (이것을 쓰세요)', 'Apps Script 주소 (직접)']]);
  sh.getRange('A6:C6').setFontWeight('bold').setBackground('#1F2937').setFontColor('#FFFFFF');
  var rows = [
    ['각 국 로그인 (메인)', '=IF($B$4="","",$B$4)', '=IF($B$3="","",$B$3)'],
    ['관리자', '=IF($B$4="","",$B$4&"?page=admin")', '=IF($B$3="","",$B$3&"?page=admin")'],
    ['담임목사 대시보드', '=IF($B$4="","",$B$4&"?page=pastor")', '=IF($B$3="","",$B$3&"?page=pastor")']
  ];
  depts_().filter(function (d) { return d.on; }).forEach(function (d) {
    rows.push([d.name + ' 바로 로그인', '=IF($B$4="","",$B$4&"?dept="&ENCODEURL("' + d.name + '"))', '=IF($B$3="","",$B$3&"?dept="&ENCODEURL("' + d.name + '"))']);
  });
  rows.push(['담임목사 서명 링크', '(제출할 때마다 이메일로 자동 발송 — ?page=sign&id=…&tk=…)', '']);
  rows.push(['', '', '']);
  rows.push(['📱 홈 화면 앱 (모두 모아 보기)', '=IF($B$4="","",$B$4&"app/")', '핸드폰에서 이 주소를 열고 「홈 화면에 추가」하면 앱이 생깁니다']);
  rows.push(['📱 담임목사 앱', '=IF($B$4="","",$B$4&"app/pastor/")', '']);
  rows.push(['📱 관리자 앱', '=IF($B$4="","",$B$4&"app/admin/")', '']);
  depts_().filter(function (d) { return d.on; }).forEach(function (d) {
    rows.push(['📱 ' + d.name + ' 앱', APP_SLUG[d.name] ? '=IF($B$4="","",$B$4&"app/' + APP_SLUG[d.name] + '/")' : '(앱 폴더 없음 — GitHub에 만들어야 함)', '']);
  });
  sh.getRange(7, 1, rows.length, 3).setValues(rows);
  sh.setColumnWidth(1, 230).setColumnWidth(2, 520).setColumnWidth(3, 620);
  sh.getRange(7, 1, rows.length, 1).setFontWeight('bold');
}

// 기본 국 목록(DEFAULT_DEPTS)에 있는데 「국」 시트에 없는 국을 맨 아래에 추가 (이미 있는 국은 건드리지 않음)
function addMissingDepts() {
  var sh = sheet_(SH.DEPT), v = sh.getDataRange().getValues(), have = {}, maxO = 0;
  for (var i = 1; i < v.length; i++) { have[String(v[i][1] || '').trim()] = 1; maxO = Math.max(maxO, Number(v[i][0]) || 0); }
  var add = DEFAULT_DEPTS.filter(function (d) { return !have[d[0]]; });
  add.forEach(function (d) {
    var row = sh.getLastRow() + 1;
    sh.getRange(row, 1, 1, 9).setNumberFormat('@').setValues([[String(++maxO), d[0], d[1], DEPT_PW, '', '', d[2], '', '']]);
    sh.getRange(row, 7).setBackground(d[2]).setFontColor('#FFFFFF');
  });
  _D = null;
  buildUrlSheet_();
  return add.map(function (d) { return d[0]; });
}
function refreshUrls() {
  var sh = ss_().getSheetByName(SH.URL);
  var u = '';
  try { u = cleanExec_(ScriptApp.getService().getUrl()); } catch (e) { }
  buildUrlSheet_();
  sh = ss_().getSheetByName(SH.URL);
  if (u && !String(sh.getRange('B3').getValue())) sh.getRange('B3').setValue(u);
}

function showFolder() {
  var f = rootFolder_();
  SpreadsheetApp.getUi().alert('PDF 폴더: 내 드라이브 › 제직기도회 회의록\n' + f.getUrl());
}

/** 설치할 때 한 번: 권한 허용용 (드라이브 · 문서 · 메일 · 외부 주소) */
function authorize() {
  DriveApp.getRootFolder();
  DocumentApp.getActiveDocument;
  MailApp.getRemainingDailyQuota();
  UrlFetchApp.fetch(LOGO_PNG, { muteHttpExceptions: true });
  Logger.log('권한 확인 완료');
}
