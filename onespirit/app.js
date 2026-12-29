/* ONE SPIRIT 2027 스텝 앱 — 채팅 · 할 일 · 일정 · 스텝
   화면은 GitHub Pages, 데이터는 Apps Script(구글 시트), 알림은 Firebase Cloud Messaging */
(() => {
'use strict';

const VERSION = '2026.12.29a';
const FB = 'https://www.gstatic.com/firebasejs/10.14.1/';
const LS = { auth: 'os.auth', lang: 'os.lang', read: 'os.read', cache: 'os.cache', ptok: 'os.ptok' };
const WD = { ko: ['주일', '월', '화', '수', '목', '금', '토'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
const STATUS = ['할 일', '진행 중', '완료'];
const CATS = ['준비', '현장', '정리'];
const COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16', '#06B6D4'];

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

/* ───────── 아이콘 ───────── */
const IC = {
  chat: '<path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.6L3 20.5l1.5-5A8.5 8.5 0 1 1 21 11.5Z"/>',
  tasks: '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="m8 12.2 2.8 2.8L16.2 9"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-6 6.5-6s5.9 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2 .8 3.2 2.9 3.5 5.7"/>',
  more: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10.5 5-3v9l-5-3"/>',
  playc: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  send: '<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/>',
  img: '<rect x="3" y="4" width="18" height="16" rx="3.5"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z"/>',
  phone: '<path d="M5 4h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.1 6.1l1.4-2.3L20 15.5V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
  sms: '<path d="M20 15.5a2.5 2.5 0 0 1-2.5 2.5H9l-5 3.5V6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5Z"/>',
  bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
  belloff: '<path d="M6 16v-5a6 6 0 0 1 9.5-4.9M18 11v5l1.5 2H8"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0M3 3l18 18"/>',
  reply: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a2.5 2.5 0 0 0 3 4M16 6h3a2.5 2.5 0 0 1-3 4M12 13v4M8.5 20h7M9.5 17h5"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  pray: '<path d="M12 3c-1.6 2.4-3 5-3 7.6V15l-4 3.2V21h5l2-2.6"/><path d="M12 3c1.6 2.4 3 5 3 7.6V15l4 3.2V21h-5l-2-2.6"/><path d="M12 3v15.4"/>',
  camera: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.4-2h5l1.4 2h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.3" r="3.4"/>',
  team: '<circle cx="12" cy="8" r="3.3"/><path d="M5.5 20c.6-3.5 3.3-5.8 6.5-5.8s5.9 2.3 6.5 5.8"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.8-3.6M4 4v4h4M4 13a8 8 0 0 0 14.8 3.6M20 20v-4h-4"/>',
  out: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l-4 4 4 4M6 12h10"/>',
  sheet: '<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M4 9h16M4 14.5h16M10 9v11.5"/>',
  lang: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.5 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.5-3.5-8.5s1-5.9 3.5-8.5Z"/>',
  share: '<path d="M12 15V3.5M8 7.5l4-4 4 4"/><path d="M8 11H6.5A2.5 2.5 0 0 0 4 13.5v5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-5A2.5 2.5 0 0 0 17.5 11H16"/>',
  addbox: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  dots: '<circle cx="12" cy="5.5" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="18.5" r="1.3" fill="currentColor"/>',
  test: '<path d="M4 12h3.5l2-5 4 10 2-5H20"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>',
  down: '<path d="M12 4v15M5.5 12.5 12 19l6.5-6.5"/>',
  minus: '<path d="M5 12h14"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  shrink: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  book: '<path d="M12 6.5C10 5 7 4.6 3.5 5v13.2c3.5-.4 6.5 0 8.5 1.5 2-1.5 5-1.9 8.5-1.5V5C17 4.6 14 5 12 6.5Z"/><path d="M12 6.5v13.2"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/>',
  note: '<path d="M7 3.5h7l4.5 4.5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13.5a2 2 0 0 1 2-2Z"/><path d="M14 3.5V8h4.5M8.5 12.5h7M8.5 16h5"/>',
  pdf: '<path d="M7 3.5h7l4.5 4.5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13.5a2 2 0 0 1 2-2Z"/><path d="M14 3.5V8h4.5"/><path d="M8 16.5h8"/>',
  clip: '<path d="m20 11.5-7.8 7.8a5 5 0 0 1-7.1-7.1l8-8a3.4 3.4 0 0 1 4.8 4.8l-8 8a1.7 1.7 0 0 1-2.4-2.4l7.3-7.3"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
  up: '<path d="M12 20V5M5.5 11.5 12 5l6.5 6.5"/>'
};
const ic = (n, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;

/* ───────── 상태 ───────── */
const S = {
  api: String(window.OS_API || '').trim(),
  auth: store.get(LS.auth, null),
  tr: store.get('os.tr', '') || '',
  rd: {},
  lang: store.get(LS.lang, /^ko/i.test(navigator.language || 'ko') ? 'ko' : 'en'),
  app: null, names: [],
  meta: null, tasks: [], msgs: {}, vers: {}, notes: [], note: null,
  read: store.get(LS.read, {}),
  tab: '', ch: null, roomPushed: false,
  taskF: 'mine', taskCat: '', showDone: false, day: null, q: '',
  pend: [], seq: 0, reply: null, online: true, older: {}, installEvt: null
};
const L = (ko, en) => (S.lang === 'en' && en != null ? en : ko);
const me = () => (S.auth && S.auth.name) || '';
const isAdmin = () => !!(S.meta && S.meta.me && S.meta.me.a);
const canPlan = () => !!(S.meta && S.meta.me && (S.meta.me.pl || S.meta.me.a));
const canNote = () => !!(S.meta && S.meta.me && (S.meta.me.nw || S.meta.me.a));
const UA = navigator.userAgent;
const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const ANDROID = /Android/i.test(UA);
const STANDALONE = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const WIDE = () => window.matchMedia('(min-width: 860px)').matches;
const MOBILE = IOS || ANDROID;
// 앱 화면은 확대 · 축소되지 않게 (안내책자 · 사진 보기는 자체 확대 기능을 씀)
(() => {
  const own = e => e.target && e.target.closest && e.target.closest('.bk-scroll, #viewer');
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => { if (!own(e)) e.preventDefault(); }, { passive: false }));
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 && !own(e)) e.preventDefault(); }, { passive: false });
  let last = 0;
  document.addEventListener('touchend', e => {   // 두 번 탭 확대 막기 (입력칸은 그대로)
    const now = Date.now();
    if (now - last < 300 && !own(e) && !(e.target.closest && e.target.closest('input, textarea, [contenteditable], select'))) e.preventDefault();
    last = now;
  }, { passive: false });
  document.addEventListener('wheel', e => { if (e.ctrlKey && !own(e)) e.preventDefault(); }, { passive: false });
})();

/* ───────── 서버 ───────── */
async function api(a, body, opt) {
  body = body || {}; opt = opt || {};
  if (!S.api) throw new Error(L('서버 주소가 아직 설정되지 않았습니다.', 'The server address is not set yet.'));
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), opt.timeout || 30000);
  try {
    const p = Object.assign({ a }, body);
    if (opt.auth !== false && S.auth) { p.name = S.auth.name; p.token = S.auth.token; }
    const r = await fetch(S.api, { method: 'POST', body: JSON.stringify(p), signal: ctl.signal, redirect: 'follow', cache: 'no-store' });
    let j;
    try { j = await r.json(); } catch (e) { throw new Error(L('서버 응답을 읽지 못했습니다.', 'Could not read the server response.')); }
    if (!j.ok) { const e = new Error(j.err || L('오류가 났습니다.', 'Something went wrong.')); e.code = j.code; e.server = true; throw e; }
    // 시트에서 내 이름이 바뀌었으면 새 이름 · 새 열쇠로 갈아 끼움 (다시 로그인할 필요 없음)
    if (j.renamed && S.auth && j.renamed.name) {
      S.auth = Object.assign({}, S.auth, { name: j.renamed.name, token: j.renamed.token });
      store.set(LS.auth, S.auth); store.set('os.lastName', j.renamed.name);
    }
    return j;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error(L('응답이 늦습니다. 인터넷 연결을 확인해 주세요.', 'The server is slow. Check your connection.'));
    if (!e.server && !e.message) e.message = L('연결할 수 없습니다.', 'Could not connect.');
    throw e;
  } finally { clearTimeout(tm); }
}

/* ───────── 날짜 · 글 ───────── */
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
function fmtTime(ms) {
  const d = new Date(ms), h = d.getHours(), m = pad(d.getMinutes());
  if (S.lang === 'en') return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
  return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${m}`;
}
function fmtDay(ms, withYear) {
  const d = new Date(ms), w = WD[S.lang][d.getDay()];
  if (S.lang === 'en') return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: withYear ? 'numeric' : undefined })} (${w})`;
  return `${withYear ? d.getFullYear() + '년 ' : ''}${d.getMonth() + 1}월 ${d.getDate()}일 (${w})`;
}
function fmtMD(k) { const d = parseKey(k); return `${d.getMonth() + 1}/${d.getDate()} (${WD[S.lang][d.getDay()]})`; }
function dayDiff(ms) { const a = new Date(); a.setHours(0, 0, 0, 0); const b = new Date(ms); b.setHours(0, 0, 0, 0); return Math.round((b - a) / 864e5); }
function fmtWhen(ms) {
  const dd = dayDiff(ms);
  if (dd === 0) return fmtTime(ms);
  if (dd === -1) return L('어제', 'Yesterday');
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
function fmtDue(ms) {
  const d = new Date(ms), dd = dayDiff(ms);
  const t = (d.getHours() === 23 && d.getMinutes() === 59) ? '' : ' ' + fmtTime(ms);
  if (dd === 0) return L('오늘', 'Today') + t;
  if (dd === 1) return L('내일', 'Tomorrow') + t;
  if (dd === -1) return L('어제', 'Yesterday') + t;
  return `${d.getMonth() + 1}/${d.getDate()} (${WD[S.lang][d.getDay()]})${t}`;
}
function color(name) { let h = 0; for (const c of String(name)) h = (h * 31 + c.codePointAt(0)) >>> 0; return COLORS[h % COLORS.length]; }
const TITLES = /(담임목사|부목사|목사님|목사|강도사|전도사님|전도사|간사님|간사|선교사|장로|권사|집사|사모님|사모|선생님|선생|교수님|교수|형제|자매|님)$/;
function initial(name) {
  const s = String(name || '?').trim();
  if (/^[A-Za-z]/.test(s)) return s[0].toUpperCase();
  let n = s.split(/\s+/)[0];
  const t = n.replace(TITLES, '');
  if (t.length >= 2) n = t;
  return n.length > 2 ? n.slice(-2) : n;
}
let phMap = null, phFor = null;
function photoOf(name) {
  const st = S.meta && S.meta.staff;
  if (phFor !== st) { phFor = st; phMap = {}; (st || []).forEach(p => { if (p.ph) phMap[p.n] = p.ph; }); }
  return phMap[name] || '';
}
// 네모 프로필: 사진이 있으면 사진, 없거나 못 불러오면 이름
function avatar(name, cls) {
  const ph = photoOf(name);
  return `<div class="av${cls ? ' ' + cls : ''}${ph ? ' ph' : ''}" style="background:${color(name)}">${esc(initial(name))}${ph ? `<img src="${imgUrl(ph, 240)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</div>`;
}
function splitEmoji(n) {
  const m = String(n || '').match(/^(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)\s*(.*)$/u);
  return m ? { e: m[1], n: m[2] || m[1] } : { e: '', n: String(n || '') };
}
function tok(v) { return String(v || '').split(/[,，、/\n]+/).map(x => x.trim()).filter(Boolean); }
const ALL = /^(전체|모두|all)$/i;
function teams() {
  const out = [];
  ((S.meta && S.meta.staff) || []).forEach(p => (p.tms || []).forEach(t => { if (!out.includes(t)) out.push(t); }));
  return out;
}
function expand(v) {
  const staff = (S.meta && S.meta.staff) || [], out = new Set();
  tok(v).forEach(t => {
    if (ALL.test(t)) staff.forEach(p => out.add(p.n));
    else {
      staff.forEach(p => { if ((p.tms || []).includes(t)) out.add(p.n); });
      if (staff.some(p => p.n === t)) out.add(t);
    }
  });
  return Array.from(out);
}
function fmtText(x) {
  let h = esc(x);
  h = h.replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
  const names = ((S.meta && S.meta.staff) || []).map(p => p.n).sort((a, b) => b.length - a.length);
  names.forEach(n => {
    const e = esc(n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    h = h.replace(new RegExp('@' + e, 'g'), `<span class="men">@${esc(n)}</span>`);
  });
  return h;
}
function imgUrl(id, w) {
  if (String(id).startsWith('data:')) return id;
  return `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w${w || 800}`;
}
/* 채팅 PDF: 사진 칸에 「pdf:파일ID|크기|이름」 */
const isPdf = i => /^pdf:/.test(i || '');
function pdfInfo(i) { const p = String(i).slice(4).split('|'); return { id: p[0], size: Number(p[1]) || 0, n: p.slice(2).join('|') || 'PDF' }; }
const fmtSize = b => b >= 1048576 ? (b / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB';
/* 채팅 체크리스트: 「[ ] 할 일」 · 체크한 줄은 「[x|이름] 할 일」 */
const CHK_RE = /^(\s*)\[( |x|X|v|V|✓)(?:\|([^\]]*))?\]\s?(.*)$/;
const hasChk = x => !!x && x.split('\n').some(l => CHK_RE.test(l));
const chkPlain = x => String(x || '').replace(/\[(?: |x|X|v|V|✓)(?:\|[^\]]*)?\]\s?/g, m => /^\[ /.test(m) ? '☐ ' : '☑ ');
function msgPreview(m) { return m.x ? chkPlain(m.x).replace(/\s+/g, ' ') : isPdf(m.i) ? '📄 ' + pdfInfo(m.i).n : m.i ? '📷 ' + L('사진', 'Photo') : ''; }
function chkHtml(m) {
  const lines = m.x.split('\n'); let n = 0, done = 0;
  const body = lines.map((l, k) => {
    const mm = l.match(CHK_RE);
    if (!mm) return l.trim() ? `<div class="ckx">${fmtText(l)}</div>` : '<div class="ckx sp"></div>';
    n++; const on = mm[2] !== ' '; if (on) done++;
    return `<div class="ckr${on ? ' on' : ''}"><button class="ckb" data-ck="${k}" data-mid="${m.id}" aria-pressed="${on}" aria-label="${L('체크', 'Check')}">${ic('check')}</button><span class="ckt">${fmtText(mm[4])}${on && mm[3] ? `<small>${esc(mm[3])}</small>` : ''}</span></div>`;
  }).join('');
  return `<div class="ckl">${body}<div class="ckp"><i style="width:${n ? Math.round(done / n * 100) : 0}%"></i><span>${done}/${n}</span></div></div>`;
}
async function toggleChk(id, k) {
  const m = findMsg(id); if (!m || m.state || m.d) return;
  const lines = m.x.split('\n'), mm = lines[k] && lines[k].match(CHK_RE); if (!mm) return;
  const on = mm[2] === ' ', old = m.x;
  lines[k] = mm[1] + (on ? `[x|${me()}] ` : '[ ] ') + mm[4];
  m.x = lines.join('\n'); renderMsgs();
  try { const r = await api('chk', { id: m.id, k, on: on ? 1 : 0 }); mergeMsgs([r.msg]); saveCache(); renderMsgs(); }
  catch (e) { m.x = old; renderMsgs(); toast(e.message, true); }
}
async function openChatPdf(m, download) {
  const info = pdfInfo(m.i);
  if (String(m.id).startsWith('p')) return;
  const box = docViewer(info.n), load = $('.bk-load', box), msg = $('.bk-msg', box), bar = $('.bk-bar i', box);
  const alive = () => box.isConnected;
  try {
    const r = await fetchDoc('msg_file', { id: m.id }, 'm' + m.id, p => { msg.textContent = L(`받는 중… ${Math.round(p * 100)}%`, `Downloading… ${Math.round(p * 100)}%`); bar.style.width = Math.round(p * 100) + '%'; });
    if (!alive()) return;
    if (download) {
      box.remove(); if (history.state && history.state.dv) history.back();
      const url = URL.createObjectURL(new Blob([r.buf], { type: 'application/pdf' }));
      const a = document.createElement('a'); a.href = url; a.download = info.n; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000); return;
    }
    await showPdf(box, r.buf, alive, {});
  } catch (e) { if (alive()) load.innerHTML = `<div class="bk-msg">${esc(e.message || String(e))}</div>`; }
}
function openChecklist() {
  const body = `<label class="fl2">${L('제목 (없어도 돼요)', 'Title (optional)')}<input id="ckT" maxlength="80" placeholder="${L('예: 수련회 준비물', 'e.g. Packing list')}"></label>
    <label class="fl2">${L('항목 — 한 줄에 하나씩', 'Items — one per line')}<textarea id="ckI" rows="6" placeholder="${L('물\n간식\n명찰', 'Water\nSnacks\nName tags')}"></textarea></label>`;
  const pn = openSheet({ title: L('체크리스트 보내기', 'Send a checklist'), body, foot: `<button class="btn pri wide" data-ok disabled>${ic('send')} ${L('보내기', 'Send')}</button>` });
  const ti = $('#ckT', pn), it = $('#ckI', pn), ok = $('[data-ok]', pn);
  const items = () => it.value.split('\n').map(x => x.replace(/^\s*(?:[-*•☐☑]|\[[ xX]?\])\s*/, '').trim()).filter(Boolean);
  it.oninput = () => { ok.disabled = !items().length; };
  setTimeout(() => it.focus(), 300);
  ok.onclick = () => {
    const list = items(); if (!list.length) return;
    const t = ti.value.trim();
    closeSheet(); sendMsg((t ? t + '\n' : '') + list.map(x => '[ ] ' + x).join('\n'), '', S.reply || 0);
  };
}
function pickPdf() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,.pdf';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) { toast(L('PDF 파일만 올릴 수 있어요', 'PDF files only'), true); return; }
    if (f.size > 15 * 1048576) { toast(L('15MB 이하 PDF만 올릴 수 있어요', 'Max 15MB'), true); return; }
    const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
    sendMsg('', '', S.reply || 0, { n: f.name, data, size: f.size });
  };
  inp.click();
}
function imgTag(id, cls, w) {
  const fb = `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w || 800}`;
  return `<img class="${cls}" src="${imgUrl(id, w)}" alt="" loading="lazy" data-img="${esc(id)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${fb}'">`;
}

/* ───────── 알림 문구 · 토스트 · 시트 ───────── */
let toastT = 0;
function toast(msg, err) {
  const t = $('#toast');
  t.textContent = msg; t.className = 'on' + (err ? ' err' : '');
  clearTimeout(toastT); toastT = setTimeout(() => { t.className = err ? 'err' : ''; }, err ? 3600 : 2200);
}
let sheetClose = null;
function openSheet(o) {
  const sh = $('#sheet'), pn = $('.pn', sh);
  pn.innerHTML = `<div class="grab"></div>${o.title != null ? `<div class="sh"><h2>${esc(o.title)}</h2><button class="x" data-x aria-label="${L('닫기', 'Close')}">${ic('x')}</button></div>` : ''}
    <div class="sb">${o.body || ''}</div>${o.foot ? `<div class="sf">${o.foot}</div>` : ''}`;
  sh.hidden = false;
  sheetClose = o.onClose || null;
  requestAnimationFrame(() => requestAnimationFrame(() => sh.classList.add('open')));
  $$('[data-x]', pn).forEach(b => b.onclick = closeSheet);
  return pn;
}
function closeSheet() {
  const sh = $('#sheet');
  if (sh.hidden) return;
  sh.classList.remove('open');
  const f = sheetClose; sheetClose = null;
  setTimeout(() => { if (!sh.classList.contains('open')) { sh.hidden = true; $('.pn', sh).innerHTML = ''; } }, 260);
  if (f) f();
}
function ask(title, msg, okLabel, danger) {
  return new Promise(res => {
    let done = false;
    const pn = openSheet({
      title, body: msg ? `<p style="margin:2px 0 6px;color:var(--ink2)">${esc(msg)}</p>` : '',
      foot: `<button class="btn ghost" data-no>${L('취소', 'Cancel')}</button><button class="btn ${danger ? 'danger' : 'pri'}" data-ok>${esc(okLabel || L('확인', 'OK'))}</button>`,
      onClose: () => { if (!done) { done = true; res(false); } }
    });
    $('[data-ok]', pn).onclick = () => { done = true; closeSheet(); res(true); };
    $('[data-no]', pn).onclick = () => closeSheet();
  });
}
function viewer(id) {
  const v = $('#viewer');
  v.innerHTML = `<a href="${imgUrl(id, 2400)}" target="_blank" rel="noopener">${L('원본 열기', 'Open original')}</a><button aria-label="${L('닫기', 'Close')}">${ic('x')}</button>${imgTag(id, '', 2000)}`;
  v.hidden = false;
  // 사진은 두 손가락 · 두 번 탭으로 확대 (앱 화면 확대는 막아 두었으므로 직접 처리)
  const im = $('img', v); let z = 1, x = 0, y = 0, d0 = 0, z0 = 1, p0 = null, moved = false, lastTap = 0;
  const set = () => { if (im) { im.style.transform = `translate(${x}px,${y}px) scale(${z})`; im.style.transition = 'none'; } };
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  v.ontouchstart = e => {
    moved = false;
    if (e.touches.length === 2) { d0 = dist(e.touches); z0 = z; }
    else if (e.touches.length === 1) {
      p0 = { x: e.touches[0].clientX - x, y: e.touches[0].clientY - y };
      const now = Date.now();
      if (now - lastTap < 300 && e.target === im) { e.preventDefault(); z = z > 1 ? 1 : 2.5; if (z === 1) { x = y = 0; } if (im) im.style.transition = 'transform .2s'; im.style.transform = `translate(${x}px,${y}px) scale(${z})`; moved = true; lastTap = 0; return; }
      lastTap = now;
    }
  };
  v.ontouchmove = e => {
    e.preventDefault(); moved = true;
    if (e.touches.length === 2 && d0) { z = Math.max(1, Math.min(5, z0 * dist(e.touches) / d0)); if (z === 1) { x = y = 0; } set(); }
    else if (e.touches.length === 1 && z > 1 && p0) { x = e.touches[0].clientX - p0.x; y = e.touches[0].clientY - p0.y; set(); }
  };
  v.ontouchend = e => { if (e.touches.length < 2) d0 = 0; };
  v.onclick = e => { if (moved || z > 1 && e.target === im) return; if (e.target.tagName !== 'A') { v.hidden = true; v.innerHTML = ''; } };
}

/* ───────── 저장본 (껐다 켜도 바로 보이게) ───────── */
function cacheKey() { return LS.cache + ':' + me(); }
let saveT = 0;
function saveCache() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const msgs = {};
    Object.keys(S.msgs).forEach(c => { msgs[c] = S.msgs[c].slice(-120); });
    store.set(cacheKey(), { meta: S.meta, tasks: S.tasks, msgs, notes: S.notes, rd: S.rd, grp: S.grp, vers: S.vers, at: Date.now() });
  }, 600);
}
function loadCache() {
  const c = store.get(cacheKey(), null);
  if (!c) return false;
  S.meta = c.meta; S.app = c.meta && c.meta.app; S.tasks = c.tasks || []; S.msgs = c.msgs || {}; S.notes = c.notes || []; S.rd = c.rd || {}; S.grp = c.grp || null; S.vers = Object.assign({}, c.vers || {}, c.rd ? {} : { r: 0 }, c.grp && c.grp.fast ? {} : { g: 0 });
  return true;
}

/* ───────── 동기화 ───────── */
let syncing = false, syncT = 0, fails = 0, again = false, idle = 0;
function poke() { if (idle >= 4) { idle = 0; if (!syncing) plan(); } else idle = 0; }
async function sync(full) {
  if (!S.auth) return;
  if (syncing) { again = true; return; }
  syncing = true; clearTimeout(syncT);
  try {
    const r = await api('sync', { since: full ? {} : S.vers, visible: document.visibilityState === 'visible', full: !!full });
    idle = apply(r) ? 0 : idle + 1;
    S.soundReady = true;
    fails = 0; setOnline(true);
  } catch (e) {
    if (e.code === 'AUTH') { logout(true); return; }
    fails++; setOnline(false);
  } finally {
    syncing = false;
    if (again) { again = false; setTimeout(() => sync(), 50); } else plan();
  }
}
function plan() {
  clearTimeout(syncT);
  if (!S.auth || document.visibilityState !== 'visible') return;
  // 아무 변화가 없으면 조금씩 천천히 확인 (배터리 · 발열 줄이기). 누르거나 새 소식이 오면 다시 빠르게
  const d = fails ? Math.min(30000, 2500 * Math.pow(2, Math.min(fails, 4)))
    : S.ch ? (idle < 8 ? 1500 : idle < 30 ? 3000 : 5000) : (idle < 4 ? 4000 : idle < 15 ? 7000 : 10000);
  syncT = setTimeout(() => sync(), d);
}
function setOnline(on) {
  if (S.online === on) return;
  S.online = on;
  let b = $('.offline');
  if (on) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.className = 'offline'; document.body.appendChild(b); }
  b.textContent = L('연결이 끊겼어요 · 다시 연결하는 중', 'Offline · reconnecting');
}
function apply(r) {
  let metaCh = false, taskCh = false, msgCh = false, noteCh = false;
  if (r.meta) { S.meta = r.meta; S.app = r.meta.app; metaCh = true; setTimeout(() => { const sig = JSON.stringify((S.app && S.app.books) || []); checkBooks(sig !== bookSig); bookSig = sig; }, 1500); }
  if (r.tasks) { S.tasks = r.tasks; taskCh = true; }
  if (r.notes) { S.notes = r.notes; noteCh = true; seenNotesInit(); }
  if (r.msgs && r.msgs.length) msgCh = mergeMsgs(r.msgs);
  const rdCh = !!r.rd && applyRd(r.rd);
  const grpCh = !!r.grp; if (grpCh) S.grp = r.grp;
  if (r.v) S.vers = r.v;
  if (metaCh || taskCh || msgCh || noteCh || rdCh || grpCh) {
    saveCache();
    refresh({ meta: metaCh, tasks: taskCh, msgs: msgCh || rdCh, notes: noteCh });
    if (grpCh && (S.tab === 'groups' || S.tab === 'album' || S.tab === 'fast') && !metaCh) renderView(false);
    if (grpCh || taskCh || noteCh) updateBadges();
  }
  return metaCh || taskCh || msgCh || noteCh || rdCh || grpCh;
}
function mergeMsgs(list) {
  const touched = new Set(), fresh = [];
  list.forEach(m => {
    const a = S.msgs[m.c] || (S.msgs[m.c] = []);
    const i = a.findIndex(x => x.id === m.id);
    // 흔적 없이 지운 메시지(d=2)는 목록에서 아예 뺌
    if (m.d === 2) { if (i >= 0) { a.splice(i, 1); touched.add(m.c); } return; }
    if (i >= 0) { if (a[i].v === m.v) return; a[i] = m; } else { a.push(m); if (m.u !== me() && !m.d && S.read[m.c] != null && m.id > (S.read[m.c] || 0)) fresh.push(m); }
    touched.add(m.c);
    if (m.u === me()) {
      const pi = S.pend.findIndex(p => p.c === m.c && p.x === m.x && !!p.i === !!m.i && p.state === 'send' && m.t >= p.t - 15000);
      if (pi >= 0) S.pend.splice(pi, 1);
    }
  });
  touched.forEach(c => {
    const a = S.msgs[c];
    a.sort((x, y) => x.id - y.id);
    if (a.length > 600) a.splice(0, a.length - 600);
    if (S.read[c] == null) { S.read[c] = a.length ? a[a.length - 1].id : 0; store.set(LS.read, S.read); }
  });
  dingFor(fresh);
  return touched.size > 0;
}

/* ───────── 화면 모드: 자동(폰 설정) · 밝게 · 어둡게 ───────── */
const themeMode = () => { const t = store.get('os.theme', 'auto'); return t === 'light' || t === 'dark' ? t : 'auto'; };
function applyTheme(t) {
  t = t || themeMode();
  const root = document.documentElement;
  if (t === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  const metas = document.querySelectorAll('meta[name=theme-color]');
  metas.forEach((m, i) => {
    if (t === 'auto') { m.setAttribute('media', i === 0 ? '(prefers-color-scheme: light)' : '(prefers-color-scheme: dark)'); m.setAttribute('content', i === 0 ? '#F4F5FA' : '#0D0F21'); }
    else { m.removeAttribute('media'); m.setAttribute('content', t === 'dark' ? '#0D0F21' : '#F4F5FA'); }
  });
}
function setTheme(t) { store.set('os.theme', t); applyTheme(t); }

/* ───────── 앱을 보고 있을 때 알림 소리 ─────────
   앱을 닫아 두었을 때는 폰 알림(푸시)이 소리를 냅니다. 앱을 보고 있을 때는 푸시 대신 이 소리.
   message = 다른 방 새 메시지 · alert = @나 · 공지 */
const SNDS = {
  bell: { n: () => L('맑은 종', 'Glass bell'), msg: ['sounds/bell-msg.mp3', 0.9], alert: ['sounds/bell-alert.mp3', 0.9] },
  harp: { n: () => L('하프', 'Harp'), msg: ['sounds/harp-msg.mp3', 0.9], alert: ['sounds/harp-alert.mp3', 0.9] },
  marimba: { n: () => L('마림바', 'Marimba'), msg: ['sounds/marimba-msg.mp3', 0.9], alert: ['sounds/marimba-alert.mp3', 0.9] },
  pop: { n: () => L('톡 (짧게)', 'Pop (short)'), msg: ['sounds/message.wav', 0.5], alert: ['sounds/alert.wav', 0.6] }
};
const sfx = {};
let sndUnlocked = false, lastSnd = 0;
const sndOn = () => store.get('os.snd', true);
const sndSet = () => { const k = store.get('os.sndset', 'bell'); return SNDS[k] ? k : 'bell'; };
function loadSnd() {
  const set = SNDS[sndSet()];
  ['msg', 'alert'].forEach(k => {
    if (sfx[k] && sfx[k]._src === set[k][0]) return;
    const a = new Audio(set[k][0]); a.preload = 'auto'; a.volume = set[k][1]; a._src = set[k][0]; sfx[k] = a;
  });
}
// 아이폰은 화면을 한 번 만진 뒤에야 소리를 낼 수 있어서, 첫 터치 때 소리를 「풀어 둠」
function unlockSnd() {
  if (sndUnlocked) return;
  sndUnlocked = true; loadSnd();
  Object.values(sfx).forEach(a => { a.muted = true; const p = a.play(); if (p) p.then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; sndUnlocked = false; }); });
}
function ding(kind, force) {
  if (!force && (!sndOn() || document.visibilityState !== 'visible')) return;
  const now = Date.now();
  if (!force && now - lastSnd < 1500) return;
  lastSnd = now; loadSnd();
  const a = sfx[kind] || sfx.msg;
  try { a.muted = false; a.currentTime = 0; const p = a.play(); if (p) p.catch(() => {}); } catch (e) {}
  if (kind === 'alert' && navigator.vibrate) { try { navigator.vibrate([120, 60, 120]); } catch (e) {} }
}
function dingFor(list) {
  if (!S.soundReady || !list.length) return;
  const mine = '@' + me();
  let kind = '';
  list.forEach(m => {
    const c = chObj(m.c);
    if (S.ch === m.c && !$('#room').hidden) return;
    if ((c && c.ann) || (m.x && m.x.includes(mine))) kind = 'alert';
    else if (!kind && !muted(m.c)) kind = 'msg';
  });
  if (kind) ding(kind);
}

/* ───────── 안 읽은 수 · 배지 ───────── */
function muted(c) { return !!(S.meta && S.meta.me && (S.meta.me.mute || []).includes(c)); }
function unread(c) {
  const r = S.read[c] || 0;
  return (S.msgs[c] || []).filter(m => m.id > r && m.u !== me() && !m.d).length;
}
function markRead(c) {
  const a = S.msgs[c] || [];
  if (!a.length) return;
  const last = a[a.length - 1].id;
  if ((S.read[c] || 0) < last) { S.read[c] = last; store.set(LS.read, S.read); updateBadges(); }
  sendRead(c, last);
}
/* 읽음 표시 (카톡처럼): 서버에 내가 어디까지 읽었는지 알리고, 방 사람들 읽은 위치를 받아 옴 */
const rdSent = {}, rdTm = {};
function sendRead(c, id) {
  const on = ((S.rd || {})[c] || {})[me()] || 0;
  if (id <= Math.max(on, rdSent[c] || 0)) return;
  clearTimeout(rdTm[c]);
  rdTm[c] = setTimeout(async () => {
    if (id <= (rdSent[c] || 0)) return;
    rdSent[c] = id;
    try { const r = await api('read', { c, id }); if (r.rd && applyRd(r.rd)) { saveCache(); if (S.ch) renderMsgs(); } }
    catch (e) { rdSent[c] = 0; }
  }, 400);
}
// 서버 읽음 정보 반영 · 다른 폰에서 읽은 것도 여기서 읽음 처리
function applyRd(rd) {
  const old = JSON.stringify(S.rd || {});
  S.rd = rd || {};
  let mine = false;
  Object.keys(S.rd).forEach(c => { const v = S.rd[c][me()] || 0; if (v > (S.read[c] || 0)) { S.read[c] = v; mine = true; } });
  if (mine) { store.set(LS.read, S.read); updateBadges(); }
  return mine || old !== JSON.stringify(S.rd);
}
// 이 메시지를 아직 안 읽은 사람 (그 방 사람 기준, 보낸 사람 빼고)
function unreadNames(c, m) {
  const ch = chObj(c); if (!ch || !ch.mb || !m.id || m.d) return [];
  const rd = (S.rd || {})[c] || {};
  return ch.mb.filter(n => n !== m.u && Math.max(rd[n] || 0, n === me() ? (S.read[c] || 0) : 0) < m.id);
}
function unreadBy(c, m) { return unreadNames(c, m).length; }
function shortNames(list, max) {
  const nm = n => n.split(/\s+/)[0];
  return list.length <= max ? list.map(nm).join(', ') : list.slice(0, max).map(nm).join(', ') + L(` 외 ${list.length - max}명`, ` +${list.length - max}`);
}
function openUnread(m) {
  const list = unreadNames(S.ch, m);
  if (!list.length) return;
  openSheet({
    title: L(`안 읽은 사람 ${list.length}명`, `${list.length} haven't read`),
    body: `<p class="mem-t">${esc(msgPreview(m).slice(0, 80))}</p><div class="mem">${list.map(n => `<div class="mem-r">${avatar(n)}<div class="tx"><b>${esc(n)}</b></div><span class="rd">${L('안 읽음', 'Unread')}</span></div>`).join('')}</div>`
  });
}
function myOpenTasks() {
  const n = me();
  return S.tasks.filter(t => t.st !== '완료' && expand(t.as).includes(n));
}
/* 새 댓글 · 새 미션 사진: 내가 아직 안 본 것만 숫자로 (다른 사람이 단 것) */
let SEEN = store.get('os.seen2', null);
if (!SEEN) { SEEN = { at: Date.now(), cm: {}, gph: Date.now() }; store.set('os.seen2', SEEN); }
function newCm(kind, it) {
  if (!it || !it.cm) return 0;
  const since = Math.max(SEEN.at, SEEN.cm[kind + ':' + it.id] || 0);
  return it.cm.filter(c => c.u !== me() && c.t > since).length;
}
function seeCm(kind, it) {
  if (!it || !it.cm || !it.cm.length) return;
  const t = Math.max(...it.cm.map(c => c.t || 0));
  if (t > (SEEN.cm[kind + ':' + it.id] || 0)) { SEEN.cm[kind + ':' + it.id] = t; store.set('os.seen2', SEEN); updateBadges(); }
}
function newPhotos() { return ((S.grp && S.grp.photos) || []).filter(p => p.u !== me() && p.t > SEEN.gph).length; }
function seePhotos() { const ts = ((S.grp && S.grp.photos) || []).map(p => p.t || 0); const t = Math.max(Date.now() - 1000, ...ts); if (t > SEEN.gph) { SEEN.gph = t; store.set('os.seen2', SEEN); updateBadges(); } }
function newAlbum() { const since = SEEN.alb || SEEN.at; return ((S.grp && S.grp.album) || []).filter(p => p.u !== me() && p.t > since).length; }
function seeAlbum() { const ts = ((S.grp && S.grp.album) || []).map(p => p.t || 0); const t = Math.max(Date.now() - 1000, ...ts); if (t > (SEEN.alb || 0)) { SEEN.alb = t; store.set('os.seen2', SEEN); updateBadges(); } }
function updateBadges() {
  const chs = (S.meta && S.meta.chs) || [];
  let total = 0;
  chs.forEach(c => { if (!muted(c.id) || c.ann) total += unread(c.id); });
  const due = myOpenTasks().length;   // 내가 맡은, 아직 안 끝난 할 일 개수
  const set = (tab, n) => { const b = $(`#tabs [data-tab="${tab}"] .bd`); if (b) { b.textContent = n > 99 ? '99+' : n; b.hidden = !n; } };
  const set2 = (tab, n) => { const b = $(`#tabs [data-tab="${tab}"] .bd2`); if (b) { b.textContent = n > 99 ? '99+' : n; b.hidden = !n; } };
  const tc = (S.tasks || []).reduce((a, t) => a + newCm('t', t), 0), nc = (S.notes || []).reduce((a, n) => a + newCm('n', n), 0);
  set('chat', total); set('tasks', due); set('notes', newNotes().length);
  set2('tasks', tc); set2('notes', nc); set2('groups', S.tab === 'groups' ? 0 : newPhotos()); set2('album', S.tab === 'album' ? 0 : newAlbum());
  const bb = $('#tabs [data-tab="book"] .bd'); if (bb) { const nb = newBooks(); bb.textContent = 'NEW'; bb.hidden = !nb; bb.classList.add('nw'); }
  try {
    if (navigator.setAppBadge) { total ? navigator.setAppBadge(total) : navigator.clearAppBadge(); }
  } catch (e) {}
}

/* ───────── 로그인 ───────── */
function showLogin() {
  $('#boot').classList.add('off');
  $('#shell').hidden = true;
  const el = $('#login'); el.hidden = false;
  const a = S.app || {};
  el.innerHTML = `<div class="lg">
    <div class="lg-top"><div class="seg" id="lgLang"><button data-l="ko" class="${S.lang === 'ko' ? 'on' : ''}">한국어</button><button data-l="en" class="${S.lang === 'en' ? 'on' : ''}">English</button></div></div>
    <div class="lg-hero">
      <img src="icons/icon-180.png" alt="">
      <div class="lg-kick">STAFF ONLY</div>
      <h1 class="lg-title">ONE SPIRIT<br>2027</h1>
      <div class="lg-sub">${esc(L(a.event || '2026 청소년 연합수련회', a.eventEn || 'Joint Youth Retreat'))}<br>${L('스텝 채팅 · 할 일 · 일정', 'Staff chat · tasks · schedule')}</div>
    </div>
    ${installNote()}
    <label class="field"><span>${L('이름', 'Name')}</span>
      <select class="sel" id="lgName"><option value="">${S.names.length ? L('이름을 고르세요', 'Choose your name') : L('명단 불러오는 중…', 'Loading…')}</option>${nameOptions()}</select></label>
    <label class="field"><span>${L('스텝 입장 코드', 'Staff code')}</span>
      <input class="inp" id="lgCode" type="password" inputmode="numeric" autocomplete="off" enterkeyhint="go" placeholder="${L('담당자에게 받은 코드', 'Code from the coordinator')}"></label>
    <div class="lg-err" id="lgErr">${S.api ? '' : esc(L('서버 주소가 아직 설정되지 않았습니다. 관리자에게 알려 주세요.', 'The server address is not set. Please tell the coordinator.'))}</div>
    <button class="btn pri wide" id="lgGo">${L('들어가기', 'Sign in')}</button>
    <div class="lg-foot">${L('나성순복음교회 교육국', 'LA Full Gospel Church · Education')}</div>
  </div>`;
  $$('#lgLang button').forEach(b => b.onclick = () => { setLang(b.dataset.l); showLogin(); });
  const go = $('#lgGo');
  go.onclick = doLogin;
  $('#lgCode').onkeydown = e => { if (e.key === 'Enter') doLogin(); };
  const ib = $('[data-install]', el); if (ib) ib.onclick = openInstall;
  const last = store.get('os.lastName', '');
  if (last) $('#lgName').value = last;
}
function nameOptions() {
  const groups = {};
  S.names.forEach(p => { const t = tok(p.tm)[0] || L('기타', 'Other'); (groups[t] = groups[t] || []).push(p.n); });
  return Object.keys(groups).map(t => `<optgroup label="${esc(t)}">${groups[t].map(n => `<option>${esc(n)}</option>`).join('')}</optgroup>`).join('');
}
async function loadBoot() {
  if (!S.api) return;
  try {
    const r = await api('boot', {}, { auth: false });
    S.app = r.app; S.names = r.names || [];
    if (!S.auth) {
      const sel = $('#lgName');
      if (sel) { const v = sel.value; sel.innerHTML = `<option value="">${L('이름을 고르세요', 'Choose your name')}</option>${nameOptions()}`; sel.value = v || store.get('os.lastName', ''); }
      const sub = $('.lg-sub:not(.gate-sub)'); if (sub) sub.innerHTML = `${esc(L(S.app.event, S.app.eventEn))}<br>${L('스텝 채팅 · 할 일 · 일정', 'Staff chat · tasks · schedule')}`;
    }
  } catch (e) {
    const er = $('#lgErr'); if (er) er.textContent = e.message;
  }
}
async function doLogin() {
  const name = $('#lgName').value, code = $('#lgCode').value.trim(), er = $('#lgErr'), go = $('#lgGo');
  if (!name) { er.textContent = L('이름을 골라 주세요.', 'Please choose your name.'); return; }
  if (!code) { er.textContent = L('입장 코드를 넣어 주세요.', 'Please enter the staff code.'); return; }
  go.disabled = true; go.innerHTML = '<span class="spin"></span>'; er.textContent = '';
  try {
    const r = await api('login', { name, code }, { auth: false });
    S.auth = { name: r.name, token: r.token };
    store.set(LS.auth, S.auth); store.set('os.lastName', r.name);
    $('#login').hidden = true; $('#login').innerHTML = '';
    loadCache();
    showShell();
    route();
    await sync();
    afterLogin();
    if (STANDALONE()) setTimeout(askPushOnce, 600);
  } catch (e) {
    er.textContent = e.message;
    go.disabled = false; go.textContent = L('들어가기', 'Sign in');
  }
}
async function logout(expired) {
  if (!expired && !(await ask(L('로그아웃할까요?', 'Sign out?'), L('이 기기에서는 알림도 더 이상 오지 않습니다.', 'This device will stop receiving notifications.'), L('로그아웃', 'Sign out'), true))) return;
  const pt = store.get(LS.ptok, '');
  if (pt && !expired) { try { await api('push_unregister', { tok: pt }, { timeout: 8000 }); } catch (e) {} }
  store.del(cacheKey()); store.del(LS.auth); store.del(LS.ptok); store.del(LS.read);
  S.auth = null; S.meta = null; S.tasks = []; S.msgs = {}; S.notes = []; S.note = null; S.vers = {}; S.read = {}; S.ch = null;
  clearTimeout(syncT);
  try { navigator.clearAppBadge && navigator.clearAppBadge(); } catch (e) {}
  if (expired) toast(L('다시 로그인해 주세요.', 'Please sign in again.'), true);
  closeSheet();
  history.replaceState(null, '', location.pathname);
  showLogin(); loadBoot();
}
function setLang(l) { S.lang = l; store.set(LS.lang, l); document.documentElement.lang = l; }

/* ───────── 앱 틀 · 탭 ───────── */
const TABS = [
  ['chat', 'chat', () => L('채팅', 'Chat')],
  ['tasks', 'tasks', () => L('할 일', 'Tasks')],
  ['schedule', 'cal', () => L('일정', 'Schedule')],
  ['fast', 'pray', () => L('릴레이 금식', 'Relay fast'), 'm'],
  ['groups', 'flag', () => L('조', 'Groups')],
  ['album', 'img', () => L('사진', 'Photos')],
  ['notes', 'note', () => L('회의록', 'Minutes')],
  ['book', 'book', () => L('안내책자', 'Guide')],
  ['staff', 'users', () => L('스텝', 'Staff'), 'm'],
  ['bonus', 'trophy', () => L('점수 주기 · 고치기', 'Give / fix points'), 'm', 'link'],
  ['more', 'more', () => L('더보기', 'More')]
];
function showShell() {
  $('#boot').classList.add('off');
  $('#login').hidden = true;
  $('#shell').hidden = false;
  $('#tabs').innerHTML = TABS.filter(x => !x[3]).map(([k, i, t]) => `<button data-tab="${k}" class="${tabHL(S.tab) === k ? 'on' : ''}">${ic(i)}<span>${t()}</span><span class="bd" hidden></span><span class="bd2" hidden></span></button>`).join('');
  $$('#tabs button').forEach(b => b.onclick = () => {
    if (b.dataset.tab === 'more' && tabHL(S.tab) === 'more' && S.tab !== 'more') { nav('#tab/more', true); return; }
    if (b.dataset.tab === S.tab && !S.ch) { $('#view').scrollTo({ top: 0, behavior: 'smooth' }); return; }
    nav('#tab/' + b.dataset.tab, true);
  });
  const fab = $('#fab'); fab.innerHTML = ic('plus'); fab.onclick = () => { if (S.tab === 'schedule') openEvent(null); else if (S.tab === 'notes') openNoteEdit(null); else openTask(null); };
  $('#roomEmpty').innerHTML = `<div><img src="icons/icon-180.png" alt=""><div>${L('왼쪽에서 채팅방을 고르세요', 'Pick a chat on the left')}</div></div>`;
}
function nav(hash, replace) {
  if (replace) { history.replaceState(null, '', hash); route(); }
  else if (location.hash === hash) route();
  else location.hash = hash;
}
// 더보기 안에 들어 있는 메뉴(금식 · 스텝)는 아래 탭에서 「더보기」가 켜져 보이게
function tabHL(t) { const x = TABS.find(y => y[0] === t); return x && x[3] ? 'more' : t; }
function toMore() { nav('#tab/more', true); }
function setTab(t) {
  if (t === 'docs') t = 'notes';
  if (!TABS.some(x => x[0] === t)) t = 'chat';
  const changed = S.tab !== t;
  S.tab = t;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tabHL(t)));
  document.body.classList.toggle('split', t === 'chat' && WIDE());
  $('#roomEmpty').hidden = !(t === 'chat' && WIDE() && !S.ch);
  renderView(changed);
  if (changed) $('#view').scrollTop = 0;
}
function route() {
  if (!S.auth) return;
  const h = decodeURIComponent(location.hash.replace(/^#/, ''));
  let m;
  if ((m = h.match(/^c\/(.+)$/))) { setTab('chat'); openRoom(m[1]); }
  else if ((m = h.match(/^t\/(.+)$/))) { closeRoom(true); history.replaceState(null, '', '#tab/tasks'); setTab('tasks'); openTask(m[1]); }
  else if ((m = h.match(/^s\/(.+)$/))) { closeRoom(true); S.day = m[1]; history.replaceState(null, '', '#tab/schedule'); setTab('schedule'); }
  else if ((m = h.match(/^n\/(.+)$/))) { closeRoom(true); S.note = m[1]; setTab('notes'); renderView(true); }
  else if (h === 'fast') { closeRoom(true); history.replaceState(null, '', '#tab/fast'); setTab('fast'); }
  else if ((m = h.match(/^tab\/(\w+)$/))) { closeRoom(true); if (m[1] === 'docs' || m[1] === 'notes') S.note = null; setTab(m[1]); }
  else { closeRoom(true); setTab(S.tab || 'chat'); }
  if (new URLSearchParams(location.search).get('page') === 'install' && !route.did) { route.did = true; setTimeout(openInstall, 300); }
}

/* ───────── 번역 (한국어 ↔ English) ─────────
   S.tr: '' 꺼짐 · 'ko' 한국어로 · 'en' 영어로. 글은 바뀐 것만 서버에서 번역하고 폰에 기억해 둠 */
const TRK = 'os.tr', TRC = 'os.trc';
let trMem = store.get(TRC, {}) || {}, trQ = new Map(), trTm = 0, trBusy = false;
const HANGUL = /[ㄱ-ㆎ가-힣]/, LATIN = /[A-Za-z]{2}/;
function trNeed(x, to) {
  const t = String(x || '').replace(/https?:\/\/\S+/g, '').replace(/@\S+/g, '');
  if (!t.trim()) return false;
  return to === 'en' ? HANGUL.test(t) : LATIN.test(t) && (t.match(/[A-Za-z]/g) || []).length > (t.match(/[가-힣]/g) || []).length;
}
// 번역문이 있으면 돌려주고, 없으면 원문을 그대로 돌려주면서 번역을 부탁해 둠
function T(x, html) {
  const to = S.tr; if (!to || !trNeed(html ? String(x).replace(/<[^>]+>/g, ' ') : x, to)) return null;
  const k = to + (html ? '|h|' : '|') + x;
  if (trMem[k] != null) return trMem[k];
  trQ.set(k, { x, h: !!html }); clearTimeout(trTm); trTm = setTimeout(trFlush, 60);
  return null;
}
// 회의록 본문(HTML)은 모양을 살려서 번역
function trBody(html) {
  const y = T(html, true);
  return y == null ? html : cleanHtml(y) + `<p class="trm-p"><span class="trm">${ic('lang')}${L('번역', 'Translated')}</span></p>`;
}
function trHtml(x, cls) {
  const y = T(x);
  return y == null ? fmtText(x) : `${fmtText(y)}<span class="trm${cls ? ' ' + cls : ''}">${ic('lang')}${L('번역', 'Translated')}</span>`;
}
function trPlain(x) { const y = T(x); return y == null ? x : y; }
async function trFlush() {
  if (trBusy || !trQ.size || !S.tr) return;
  trBusy = true;
  const to = S.tr, all = Array.from(trQ.entries()).filter(([k]) => k.startsWith(to + '|'));
  const h = all.length ? all[0][1].h : false;
  const items = all.filter(([, v]) => v.h === h).slice(0, h ? 3 : 40);
  trQ = new Map(Array.from(trQ.entries()).filter(([k]) => k.startsWith(to + '|') && !items.some(i => i[0] === k)));
  try {
    const r = await api('tr', { t: to, x: items.map(i => i[1].x), h: h ? 1 : 0 });
    items.forEach(([k, x], i) => { const y = r.x && r.x[i]; if (y != null) trMem[k] = y; });
    const ks = Object.keys(trMem); if (ks.length > 600) ks.slice(0, ks.length - 500).forEach(k => delete trMem[k]);
    // 회의록 본문처럼 긴 번역은 폰에 저장하지 않고 이번에만 기억 (저장 공간 아끼기)
    const keep = {}; Object.keys(trMem).forEach(k => { if (k.length + String(trMem[k]).length < 4000) keep[k] = trMem[k]; });
    store.set(TRC, keep);
    trRedraw();
  } catch (e) { toast(e.message, true); }
  trBusy = false;
  if (trQ.size) trTm = setTimeout(trFlush, 60);
}
function trRedraw() {
  if (S.ch && !$('#room').hidden) renderMsgs();
  if (S.tab === 'tasks' || S.tab === 'schedule' || S.tab === 'notes') renderView(false);
  $$('.cms').forEach(sec => sec._redraw && sec._redraw());
}
function trBtn() {
  const on = S.tr;
  return `<button class="trb${on ? ' on' : ''}" data-tr aria-label="${L('번역', 'Translate')}">${ic('lang')}<span>${on === 'ko' ? '한국어' : on === 'en' ? 'English' : L('번역', 'Translate')}</span></button>`;
}
// 누를 때마다: 꺼짐 → (앱 언어) → (다른 언어) → 꺼짐
function trCycle() {
  const first = S.lang === 'en' ? 'en' : 'ko', second = first === 'ko' ? 'en' : 'ko';
  S.tr = !S.tr ? first : S.tr === first ? second : '';
  store.set(TRK, S.tr);
  toast(S.tr === 'ko' ? '한국어로 번역해서 보여 줘요' : S.tr === 'en' ? 'Showing English translations' : L('원문으로 보여 줘요', 'Showing original text'));
  $$('[data-tr]').forEach(b => { const t = document.createElement('div'); t.innerHTML = trBtn(); b.replaceWith(t.firstElementChild); });
  wireTr();
  if (S.ch && !$('#room').hidden) renderMsgs();
  renderView(false);
}
function wireTr() { $$('[data-tr]').forEach(b => b.onclick = trCycle); }
function header(title, extra, back) {
  const dd = dday();
  $('#hd').innerHTML = `<div class="hd-kick">ONE SPIRIT 2027${dd ? `<span class="dd">${esc(dd)}</span>` : ''}</div>
    <div class="hd-row">${back ? `<button class="hd-back" data-back aria-label="${L('뒤로', 'Back')}">${ic('back')}</button>` : ''}<h1>${esc(title)}</h1>${extra || ''}</div>`;
  const b = $('#hd [data-back]'); if (b) b.onclick = back;
  wireTr();
}
function retreatDays() {
  const s = (S.app && S.app.dates) || '';
  const m = s.match(/(20\d\d)-(\d{1,2})-(\d{1,2})(?:\D+(?:(20\d\d)-)?(\d{1,2})-(\d{1,2}))?/);
  if (!m) return [];
  const a = new Date(+m[1], +m[2] - 1, +m[3]);
  const b = m[5] ? new Date(+(m[4] || m[1]), +m[5] - 1, +m[6]) : a;
  const out = [];
  for (let d = new Date(a); d <= b && out.length < 10; d.setDate(d.getDate() + 1)) out.push(dkey(d));
  return out;
}
function dday() {
  const days = retreatDays();
  if (!days.length) return '';
  const today = dkey(new Date()), i = days.indexOf(today);
  if (i >= 0) return L(`${i + 1}일차`, `Day ${i + 1}`);
  const diff = Math.round((parseKey(days[0]) - parseKey(today)) / 864e5);
  return diff > 0 ? `D-${diff}` : '';
}

function refresh(what) {
  updateBadges();
  if (S.ch && S.meta && $('#room').hidden) { const c = S.ch; S.ch = null; openRoom(c); }
  if (what.meta || what.tasks || (what.msgs && S.tab === 'chat') || (what.notes && S.tab === 'notes')) renderView(false);
  if (S.ch && (what.msgs || what.meta)) renderMsgs();
}
function renderView(fresh) {
  const t = S.tab;
  if (t === 'chat') vChat();
  else if (t === 'tasks') vTasks();
  else if (t === 'schedule') vSched();
  else if (t === 'fast') vFast();
  else if (t === 'groups') vGroups();
  else if (t === 'album') vAlbum();
  else if (t === 'staff') vStaff(fresh);
  else if (t === 'notes') { bookKey = ''; if (S.note) vNote(S.note); else vNotes(); }
  else if (t === 'book') vBook(fresh);
  else if (t === 'more') vMore();
  $('#fab').hidden = !(((t === 'tasks' || t === 'schedule') && canPlan()) || (t === 'notes' && !S.note && canNote()));
  updateBadges();
}

/* ───────── 설치 · 알림 안내 ───────── */
function installNote() {
  if (STANDALONE() || !MOBILE) return '';
  return `<div class="note"><div class="ic">${ic('addbox')}</div><div><b>${L('홈 화면에 추가하세요', 'Add to your Home Screen')}</b>
    <p>${L('앱처럼 열리고 새 메시지 · 할 일 알림을 받을 수 있어요.', 'It opens like an app and can receive notifications.')}</p>
    <div class="act"><button class="btn sec sm" data-install>${L('추가하는 방법', 'How to add')}</button></div></div></div>`;
}
function pushState() {
  const a = S.app || {};
  const sup = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (!a.fb || !a.vapid) return 'nocfg';
  if (IOS && !STANDALONE()) return 'install';
  if (!sup) return 'nosup';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission === 'granted' && store.get(LS.ptok, '')) return 'on';
  return 'off';
}
function pushNote() {
  const st = pushState();
  if (st !== 'off') return '';
  return `<div class="note"><div class="ic or">${ic('bell')}</div><div><b>${L('알림을 켜 주세요', 'Turn on notifications')}</b>
    <p>${L('새 메시지, 맡은 할 일, 일정 알림을 폰으로 받아요.', 'Get new messages, task assignments and schedule reminders.')}</p>
    <div class="act"><button class="btn pri sm" data-push>${L('알림 켜기', 'Turn on')}</button></div></div></div>`;
}
function openInstall() {
  const os = IOS ? 'ios' : ANDROID ? 'android' : 'ios';
  const steps = {
    ios: `<ol class="steps">
      <li>${L('<b>Safari</b>로 이 주소를 엽니다. 카카오톡 · 문자 안에서 열렸다면 오른쪽 아래 <b>⋯</b> 또는 <span class="k">' + ic('share') + '</span> → <b>Safari로 열기</b>를 누르세요.', 'Open this page in <b>Safari</b>. If it opened inside another app, choose <b>Open in Safari</b>.')}</li>
      <li>${L('아래쪽(또는 주소창 옆) <span class="k">' + ic('share') + '</span> 공유 버튼을 누릅니다.', 'Tap the <span class="k">' + ic('share') + '</span> Share button.')}</li>
      <li>${L('목록을 내려서 <span class="k">' + ic('addbox') + '</span> <b>홈 화면에 추가</b> → <b>추가</b>.', 'Scroll and tap <span class="k">' + ic('addbox') + '</span> <b>Add to Home Screen</b> → <b>Add</b>.')}</li>
      <li>${L('홈 화면에 생긴 <b>ONE SPIRIT</b> 아이콘으로 엽니다.', 'Open the <b>ONE SPIRIT</b> icon on your Home Screen.')}</li>
      <li>${L('로그인 → <b>더보기 → 알림 켜기</b> → <b>허용</b>. (iOS 16.4 이상)', 'Sign in → <b>More → Turn on notifications</b> → <b>Allow</b>. (iOS 16.4+)')}</li></ol>`,
    android: `<ol class="steps">
      <li>${L('<b>Chrome</b>으로 이 주소를 엽니다.', 'Open this page in <b>Chrome</b>.')}</li>
      <li>${L('오른쪽 위 <b>⋮</b> → <b>홈 화면에 추가</b> 또는 <b>앱 설치</b>.', 'Tap <b>⋮</b> → <b>Add to Home screen</b> or <b>Install app</b>.')}</li>
      <li>${L('홈 화면의 <b>ONE SPIRIT</b> 아이콘으로 엽니다.', 'Open the <b>ONE SPIRIT</b> icon.')}</li>
      <li>${L('로그인 → <b>더보기 → 알림 켜기</b> → <b>허용</b>.', 'Sign in → <b>More → Turn on notifications</b> → <b>Allow</b>.')}</li></ol>`
  };
  const body = (o) => `<div class="os seg"><button data-os="ios" class="${o === 'ios' ? 'on' : ''}">iPhone · iPad</button><button data-os="android" class="${o === 'android' ? 'on' : ''}">Android</button></div>
    ${S.installEvt && o === 'android' ? `<button class="btn pri wide" data-inst style="margin-bottom:16px">${ic('addbox')} ${L('바로 설치', 'Install now')}</button>` : ''}
    ${steps[o]}
    <button class="btn ghost wide" data-copy>${ic('link')} ${L('앱 주소 복사', 'Copy app link')}</button>`;
  const pn = openSheet({ title: L('홈 화면에 추가하기', 'Add to Home Screen'), body: body(os) });
  const wire = () => {
    $$('[data-os]', pn).forEach(b => b.onclick = () => { $('.sb', pn).innerHTML = body(b.dataset.os); wire(); });
    const c = $('[data-copy]', pn);
    if (c) c.onclick = async () => {
      const url = location.origin + location.pathname;
      try { await navigator.clipboard.writeText(url); toast(L('주소를 복사했어요', 'Link copied')); } catch (e) { prompt(L('주소', 'Link'), url); }
    };
    const i = $('[data-inst]', pn);
    if (i) i.onclick = async () => { S.installEvt.prompt(); S.installEvt = null; closeSheet(); };
  };
  wire();
}

/* ───────── 푸시 켜기 ───────── */
let fbMsg = null;
async function fbToken() {
  const a = S.app;
  const reg = await navigator.serviceWorker.ready;
  const [{ initializeApp, getApps }, m] = await Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-messaging.js')]);
  if (!(await m.isSupported())) throw new Error(L('이 브라우저는 알림을 지원하지 않아요.', 'This browser does not support notifications.'));
  if (!fbMsg) fbMsg = m.getMessaging(getApps()[0] || initializeApp(a.fb));
  return m.getToken(fbMsg, { vapidKey: a.vapid, serviceWorkerRegistration: reg });
}
function deviceName() {
  const d = /iPad/.test(UA) || (IOS && !/iPhone/.test(UA)) ? 'iPad' : /iPhone/.test(UA) ? 'iPhone' : ANDROID ? 'Android' : /Mac/.test(UA) ? 'Mac' : /Windows/.test(UA) ? 'Windows' : 'Web';
  return d + (STANDALONE() ? ' · app' : ' · browser');
}
async function enablePush(btn) {
  const st = pushState();
  if (st === 'nocfg') { toast(L('관리자가 아직 알림 설정을 마치지 않았어요.', 'Notifications are not set up yet.'), true); return; }
  if (st === 'install') { openInstall(); return; }
  if (st === 'nosup') { toast(L('이 브라우저는 알림을 지원하지 않아요.', 'This browser does not support notifications.'), true); return; }
  if (btn) { btn.disabled = true; btn.dataset.t = btn.innerHTML; btn.innerHTML = '<span class="spin"></span>'; }
  try {
    const p = await Notification.requestPermission();
    if (p !== 'granted') throw new Error(L('알림이 허용되지 않았어요. 폰 설정에서 ONE SPIRIT 알림을 허용해 주세요.', 'Notifications were not allowed. Please allow them in Settings.'));
    const t = await fbToken();
    if (!t) throw new Error(L('알림 등록 값을 받지 못했어요.', 'Could not get a notification token.'));
    await api('push_register', { tok: t, dev: deviceName() });
    store.set(LS.ptok, t);
    toast(L('알림을 켰어요', 'Notifications are on'));
  } catch (e) {
    toast(e.message || String(e), true);
  } finally {
    if (btn && btn.isConnected) { btn.disabled = false; btn.innerHTML = btn.dataset.t; }
    renderView(false);
  }
}
async function refreshPushToken() {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || !S.app || !S.app.fb || !S.app.vapid) return;
  if (IOS && !STANDALONE()) return;
  try {
    const t = await fbToken();
    if (t && t !== store.get(LS.ptok, '')) {
      const old = store.get(LS.ptok, '');
      await api('push_register', { tok: t, dev: deviceName() });
      store.set(LS.ptok, t);
      if (old) api('push_unregister', { tok: old }).catch(() => {});
    } else if (t) {
      api('push_register', { tok: t, dev: deviceName() }).catch(() => {});
    }
  } catch (e) {}
}
function afterLogin() {
  setTimeout(() => { if (typeof Notification !== 'undefined' && Notification.permission === 'granted') refreshPushToken(); }, 2500);
}

/* ───────── 채팅 목록 ───────── */
function vChat() {
  header(L('채팅', 'Chat'));
  const chs = (S.meta && S.meta.chs) || [];
  const v = $('#view');
  if (!S.meta) { v.innerHTML = `<div class="empty"><span class="spin"></span></div>`; return; }
  const rows = chs.map(c => {
    const a = (S.msgs[c.id] || []).filter(m => !m.d);
    const last = a[a.length - 1];
    const u = unread(c.id), mu = muted(c.id) && !c.ann;
    const e = splitEmoji(c.n);
    const prev = last ? `${last.u === me() ? L('나', 'Me') : esc(last.u)}: ${esc(msgPreview(last))}` : esc(c.de || L('아직 메시지가 없어요', 'No messages yet'));
    return `<button class="chr${S.ch === c.id ? ' on' : ''}" data-ch="${esc(c.id)}">
      ${e.e ? `<div class="av em">${e.e}</div>` : avatar(e.n)}
      <div class="mid"><div class="t"><span class="n">${esc(e.n)}</span>${mu ? ic('belloff') : ''}</div><div class="p">${prev}</div></div>
      <div class="rt">${last ? `<span class="tm">${fmtWhen(last.t)}</span>` : ''}${u ? `<span class="ub${mu ? ' mu' : ''}">${u > 99 ? '99+' : u}</span>` : ''}</div></button>`;
  }).join('');
  v.innerHTML = `<div class="wrap">${installNote()}${pushNote()}
    ${chs.length ? `<div class="card chl">${rows}</div>` : `<div class="empty">${ic('chat')}<div>${L('볼 수 있는 채팅방이 없어요', 'No chats yet')}</div></div>`}</div>`;
  $$('[data-ch]', v).forEach(b => b.onclick = () => { S.roomPushed = true; nav('#c/' + b.dataset.ch); });
  const ib = $('[data-install]', v); if (ib) ib.onclick = openInstall;
  const pb = $('[data-push]', v); if (pb) pb.onclick = () => enablePush(pb);
}

/* ───────── 대화방 ───────── */
function chObj(id) { return ((S.meta && S.meta.chs) || []).find(c => c.id === id); }
function openRoom(id) {
  if (!S.meta) { S.ch = id; return; }
  const c = chObj(id);
  if (!c) { toast(L('볼 수 없는 채팅방이에요', 'Chat not available'), true); nav('#tab/chat', true); return; }
  const wasOpen = S.ch === id && !$('#room').hidden;
  S.ch = id;
  if (!wasOpen) { S.reply = null; renderRoom(); }
  $('#roomEmpty').hidden = true;
  $$('.chr').forEach(b => b.classList.toggle('on', b.dataset.ch === id));
  markRead(id);
  closeNotis('c-' + id);
  plan();
}
function closeRoom(silent) {
  const r = $('#room');
  if (r.hidden) { S.ch = null; return; }
  S.ch = null; S.reply = null;
  if (WIDE() && S.tab === 'chat') { r.hidden = true; r.innerHTML = ''; $('#roomEmpty').hidden = false; }
  else {
    r.classList.add('enter');
    setTimeout(() => { if (!S.ch) { r.hidden = true; r.innerHTML = ''; } }, 260);
  }
  $$('.chr').forEach(b => b.classList.remove('on'));
  if (!silent) renderView(false);
}
function roomBack() {
  if (S.roomPushed) { S.roomPushed = false; history.back(); }
  else nav('#tab/chat', true);
}
// 이 방 사람 목록 · 마지막 메시지를 읽었는지
function openMembers(c) {
  const mb = (c.mb || []).slice(), rd = (S.rd || {})[c.id] || {};
  const a = (S.msgs[c.id] || []).filter(m => !m.state && !m.d), last = a.length ? a[a.length - 1] : null;
  const seen = n => !last || n === last.u || Math.max(rd[n] || 0, n === me() ? (S.read[c.id] || 0) : 0) >= last.id;
  const staff = {}; (S.meta.staff || []).forEach(p => staff[p.n] = p);
  mb.sort((x, y) => (seen(x) - seen(y)) || (x === me() ? -1 : y === me() ? 1 : x.localeCompare(y, 'ko')));
  const un = mb.filter(n => !seen(n)).length;
  openSheet({
    title: `${c.n} · ${mb.length}${L('명', '')}`,
    body: `${last ? `<p class="mem-t">${un ? L(`마지막 메시지를 <b>${un}명</b>이 아직 안 읽었어요`, `<b>${un}</b> haven't read the last message`) : L('모두 마지막 메시지를 읽었어요', 'Everyone has read the last message')}</p>` : ''}
      <div class="mem">${mb.map(n => { const p = staff[n] || {}; return `<div class="mem-r">${avatar(n)}<div class="tx"><b>${esc(n)}${n === me() ? ` <small>${L('나', 'me')}</small>` : ''}</b><span>${esc([p.tm, p.r].filter(Boolean).join(' · '))}</span></div>${last ? (seen(n) ? `<span class="rd ok">${L('읽음', 'Read')}</span>` : `<span class="rd">${L('안 읽음', 'Unread')}</span>`) : ''}</div>`; }).join('')}</div>`
  });
}
function renderRoom() {
  const c = chObj(S.ch); if (!c) return;
  const r = $('#room');
  const e = splitEmoji(c.n);
  r.innerHTML = `<div class="rh"><button class="back" aria-label="${L('뒤로', 'Back')}">${ic('back')}</button>
      <button class="ttl" data-mem aria-label="${L('이 방 사람 보기', 'See who is in this room')}"><b><span class="tn">${esc(c.n)}</span>${c.mc ? `<em class="mc">${c.mc}</em>` : ''}</b><span>${esc(c.de || (c.mc ? L(`${c.mc}명`, `${c.mc} people`) : ''))}</span></button>
      ${trBtn()}<button class="rb" data-mute aria-label="${L('알림', 'Notifications')}">${ic(muted(c.id) && !c.ann ? 'belloff' : 'bell')}</button></div>
    <div id="msgs"></div>
    <div class="cmp" id="cmp" style="position:relative"></div>`;
  r.hidden = false;
  if (!WIDE() || S.tab !== 'chat') { r.classList.add('enter'); requestAnimationFrame(() => requestAnimationFrame(() => r.classList.remove('enter'))); }
  else r.classList.remove('enter');
  $('.back', r).onclick = roomBack;
  $('[data-mem]', r).onclick = () => openMembers(c);
  $('[data-mute]', r).onclick = () => {
    if (c.ann) { toast(L('공지 알림은 끌 수 없어요', 'Announcements are always on')); return; }
    toggleMute(c.id, !muted(c.id));
  };
  wireTr();
  renderComposer();
  renderMsgs(true);
  fitRoom();
}
function renderComposer() {
  const c = chObj(S.ch), box = $('#cmp'); if (!c || !box) return;
  if (!c.w) { box.innerHTML = `<div class="ro">${c.ann ? L('공지는 관리자만 쓸 수 있어요', 'Only coordinators can post here') : L('이 방에는 쓸 수 없어요', 'Read only')}</div>`; return; }
  const rp = S.reply && (S.msgs[S.ch] || []).find(m => m.id === S.reply);
  box.innerHTML = `${rp ? `<div class="rpl"><div><b>${esc(rp.u)}${L('에게 답장', '')}</b>${esc(msgPreview(rp))}</div><button data-rx aria-label="${L('취소', 'Cancel')}">${ic('x')}</button></div>` : ''}
    <div class="bar"><button class="ib" data-add aria-label="${L('더 보내기', 'More')}">${ic('plus')}</button><button class="ib" data-pic aria-label="${L('사진', 'Photo')}">${ic('img')}</button>
    <textarea id="ta" rows="1" placeholder="${L('메시지', 'Message')}" enterkeyhint="${MOBILE ? 'enter' : 'send'}"></textarea>
    <button class="send" id="sendBtn" disabled aria-label="${L('보내기', 'Send')}">${ic('send')}</button></div>
    <input type="file" id="file" accept="image/*" hidden>`;
  const ta = $('#ta'), sb = $('#sendBtn');
  const draft = store.get('os.draft:' + S.ch, '');
  if (draft) { ta.value = draft; sb.disabled = false; }
  const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.min(140, ta.scrollHeight + 2) + 'px'; };
  fit();
  ta.oninput = () => { fit(); sb.disabled = !ta.value.trim(); store.set('os.draft:' + S.ch, ta.value); mentionBox(); };
  ta.onkeydown = e => {
    const mb = $('.ment');
    if (mb && (e.key === 'Enter' || e.key === 'Tab')) { const on = $('.ment button.on') || $('.ment button'); if (on) { e.preventDefault(); on.click(); return; } }
    if (e.key === 'Enter' && !e.shiftKey && !MOBILE && !e.isComposing) { e.preventDefault(); sendText(); }
  };
  ta.onfocus = () => setTimeout(() => scrollBottom(), 300);
  sb.onmousedown = e => e.preventDefault();
  sb.onclick = sendText;
  $('[data-pic]', box).onclick = () => $('#file').click();
  $('[data-add]', box).onclick = () => {
    const pn = openSheet({ body: `<div class="acts"><button data-a="pic">${ic('img')} ${L('사진', 'Photo')}</button><button data-a="pdf">${ic('pdf')} ${L('PDF 파일', 'PDF file')}</button><button data-a="chk">${ic('check')} ${L('체크리스트', 'Checklist')}</button></div>` });
    $$('[data-a]', pn).forEach(b => b.onclick = () => { const a = b.dataset.a; closeSheet(); if (a === 'pic') $('#file').click(); if (a === 'pdf') pickPdf(); if (a === 'chk') setTimeout(openChecklist, 260); });
  };
  $('#file').onchange = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try { const data = await resize(f); sendMsg('', data); } catch (err) { toast(L('사진을 읽지 못했어요', 'Could not read the photo'), true); }
  };
  const rx = $('[data-rx]', box); if (rx) rx.onclick = () => { S.reply = null; renderComposer(); };
}
function mentionBox() {
  const ta = $('#ta'), box = $('#cmp');
  let mb = $('.ment', box);
  const before = ta.value.slice(0, ta.selectionStart);
  const m = before.match(/(^|\s)@([^\s@]*)$/);
  if (!m) { if (mb) mb.remove(); return; }
  const q = m[2];
  const list = ((S.meta && S.meta.staff) || []).filter(p => p.n !== me() && (!q || p.n.includes(q))).slice(0, 8);
  if (!list.length) { if (mb) mb.remove(); return; }
  if (!mb) { mb = document.createElement('div'); mb.className = 'ment'; box.appendChild(mb); }
  mb.innerHTML = list.map((p, i) => `<button data-n="${esc(p.n)}" class="${i === 0 ? 'on' : ''}">${avatar(p.n, 'sm')}${esc(p.n)} <span>${esc(p.tm)}</span></button>`).join('');
  $$('button', mb).forEach(b => {
    b.onmousedown = e => e.preventDefault();
    b.onclick = () => {
      const start = before.length - q.length - 1;
      ta.value = ta.value.slice(0, start) + '@' + b.dataset.n + ' ' + ta.value.slice(ta.selectionStart);
      const pos = start + b.dataset.n.length + 2;
      ta.setSelectionRange(pos, pos); ta.focus(); mb.remove();
      ta.dispatchEvent(new Event('input'));
    };
  });
}
function nearBottom() { const l = $('#msgs'); return !l || l.scrollHeight - l.scrollTop - l.clientHeight < 120; }
function scrollBottom() { const l = $('#msgs'); if (l) l.scrollTop = l.scrollHeight; }
function renderMsgs(forceBottom) {
  const l = $('#msgs'); if (!l || !S.ch) return;
  const atBottom = forceBottom || nearBottom();
  const prevH = l.scrollHeight, prevTop = l.scrollTop;
  const real = S.msgs[S.ch] || [];
  const list = real.concat(S.pend.filter(p => p.c === S.ch));
  const byId = {}; real.forEach(m => { byId[m.id] = m; });
  const parts = []; let h = '';
  const cut = () => { if (h) { parts.push(h.trim()); h = ''; } };
  if (real.length >= 20 && S.older[S.ch] !== false) h += `<button class="more-old" data-old>${L('이전 메시지 보기', 'Load earlier messages')}</button>`;
  if (!list.length) h += `<div class="empty">${ic('chat')}<div>${L('첫 메시지를 남겨 보세요', 'Say hello to the team')}</div></div>`;
  let prev = null;
  list.forEach((m, i) => {
    const next = list[i + 1];
    const dk = dkey(new Date(m.t));
    if (!prev || dkey(new Date(prev.t)) !== dk) { cut(); h += `<div class="day"><span>${fmtDay(m.t)}</span></div>`; prev = null; }
    cut();
    const mine = m.u === me();
    const first = !prev || prev.u !== m.u || m.t - prev.t > 5 * 60000;
    const lastInRun = !next || next.u !== m.u || next.t - m.t > 60000 || dkey(new Date(next.t)) !== dk || fmtTime(next.t) !== fmtTime(m.t);
    const p = ((S.meta && S.meta.staff) || []).find(x => x.n === m.u);
    let inner;
    if (m.d) inner = `<div class="bb">${L('삭제된 메시지입니다', 'Message deleted')}</div>`;
    else {
      const q = m.r && byId[m.r];
      const rq = m.r ? `<span class="rq" data-goto="${m.r}"><b>${esc(q ? q.u : '')}</b>${q ? (q.d ? L('삭제된 메시지', 'Deleted') : esc(msgPreview(q))) : L('이전 메시지', 'Earlier message')}</span>` : '';
      if (isPdf(m.i)) { const pi = pdfInfo(m.i); inner = `<div class="bb pdfb">${rq}<button class="pdfc" data-pdf="${m.id}"><span class="pdfi">${ic('pdf')}<b>PDF</b></span><span class="pdft"><b>${esc(pi.n)}</b><small>${pi.size ? fmtSize(pi.size) + ' · ' : ''}${m.state === 'send' ? L('보내는 중…', 'Sending…') : L('눌러서 보기', 'Tap to view')}</small></span></button>${m.x ? `<div class="tx">${fmtText(m.x)}</div>` : ''}</div>`; }
      else if (m.x && hasChk(m.x) && !m.i) inner = `<div class="bb ckbb">${rq}${chkHtml(m)}</div>`;
      else if (m.i) inner = `<div class="bb img${m.x || rq ? ' hasx' : ''}">${rq ? `<div style="padding:6px 8px 0">${rq}</div>` : ''}${imgTag(m.i, 'pic', 800)}${m.x ? `<div class="tx">${mine ? fmtText(m.x) : trHtml(m.x)}</div>` : ''}</div>`;
      else inner = `<div class="bb">${rq}${mine ? fmtText(m.x) : trHtml(m.x)}</div>`;
    }
    const ur = m.state ? 0 : unreadBy(S.ch, m);
    const st = m.state === 'fail' ? `<span class="st">!</span>` : m.state === 'send' ? `<span class="tm">…</span>` : (lastInRun || ur ? `<span class="mm">${ur ? `<b class="urc" data-ur="${m.id}">${ur}</b>` : ''}${lastInRun ? `<span class="tm">${fmtTime(m.t)}</span>` : ''}</span>` : '');
    // 메시지마다 밑에 안 읽은 사람 이름
    const urn = ur ? `<button class="urn" data-ur="${m.id}">${L('안 읽음', 'Unread')} · ${esc(shortNames(unreadNames(S.ch, m), 4))}</button>` : '';
    h += `<div class="m${mine ? ' me' : ''}${first ? ' first' : ''}${m.d ? ' del' : ''}${m.state === 'send' ? ' pend' : ''}${m.state === 'fail' ? ' fail' : ''}" data-id="${m.id}">
      ${mine ? '' : (first ? avatar(m.u) : '<div class="sp"></div>')}
      <div class="col">${!mine && first ? `<div class="who">${esc(m.u)}${p && p.tm ? `<em>${esc(p.tm)}</em>` : ''}</div>` : ''}
      <div class="row">${inner}${st}</div>${urn}</div></div>`;
    prev = m;
  });
  cut();
  // 바뀐 메시지만 다시 그림 (전체를 새로 그리면 폰에서 버벅임)
  const old = l._parts && l.children.length === l._parts.length ? l._parts : null, fresh = [];
  if (!old) { l.innerHTML = parts.join(''); fresh.push(...l.children); }
  else {
    let a = 0; while (a < old.length && a < parts.length && old[a] === parts[a]) a++;
    let z = 0; while (z < old.length - a && z < parts.length - a && old[old.length - 1 - z] === parts[parts.length - 1 - z]) z++;
    if (a < old.length - z || a < parts.length - z) {
      const kids = l.children, end = kids[old.length - z] || null;
      for (let i = old.length - z - 1; i >= a; i--) kids[i].remove();
      const tp = document.createElement('template'); tp.innerHTML = parts.slice(a, parts.length - z).join('');
      fresh.push(...tp.content.children); l.insertBefore(tp.content, end);
    }
  }
  l._parts = parts;
  if (atBottom) scrollBottom();
  else l.scrollTop = prevTop;
  fresh.forEach(el => $$('img.pic', el).forEach(im => { im.onload = () => { if (nearBottom()) scrollBottom(); }; }));
  wireMsgs(l, fresh);
  if (document.visibilityState === 'visible' && atBottom) markRead(S.ch);
}
function wireMsgs(l, fresh) {
  const ob = $('[data-old]', l); if (ob) ob.onclick = () => loadOlder(ob);
  const all = q => fresh.flatMap(el => (el.matches(q) ? [el] : []).concat($$(q, el)));
  all('[data-ck]').forEach(b => b.onclick = e => { e.stopPropagation(); toggleChk(b.dataset.mid, Number(b.dataset.ck)); });
  all('[data-pdf]').forEach(b => b.onclick = e => { e.stopPropagation(); const m = findMsg(b.dataset.pdf); if (m) openChatPdf(m); });
  all('[data-ur]').forEach(b => b.onclick = e => { e.stopPropagation(); const m = (S.msgs[S.ch] || []).find(x => String(x.id) === b.dataset.ur); if (m) openUnread(m); });
  l.onscroll = () => { if (nearBottom()) markRead(S.ch); };
  all('.m').forEach(el => {
    const bb = $('.bb', el); if (!bb) return;
    let t = 0, sx = 0, sy = 0, fired = false;
    bb.addEventListener('pointerdown', e => {
      fired = false; sx = e.clientX; sy = e.clientY;
      t = setTimeout(() => { fired = true; if (navigator.vibrate) navigator.vibrate(8); msgMenu(el.dataset.id); }, 450);
    });
    bb.addEventListener('pointermove', e => { if (Math.abs(e.clientX - sx) > 8 || Math.abs(e.clientY - sy) > 8) clearTimeout(t); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => bb.addEventListener(n, () => clearTimeout(t)));
    bb.addEventListener('contextmenu', e => { e.preventDefault(); clearTimeout(t); if (!fired) msgMenu(el.dataset.id); });
    bb.addEventListener('click', e => {
      if (fired) { e.preventDefault(); return; }
      const g = e.target.closest('[data-goto]');
      if (g) { flash(g.dataset.goto); return; }
      const im = e.target.closest('img[data-img]');
      if (im) { viewer(im.dataset.img); return; }
      if (el.classList.contains('fail')) msgMenu(el.dataset.id);
    });
  });
}
function flash(id) {
  const el = $(`#msgs .m[data-id="${id}"]`);
  if (!el) { toast(L('더 이전 메시지예요', 'That message is further back')); return; }
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
}
async function loadOlder(btn) {
  const a = S.msgs[S.ch] || []; if (!a.length) return;
  btn.innerHTML = '<span class="spin" style="width:16px;height:16px"></span>';
  try {
    const r = await api('history', { ch: S.ch, before: a[0].id });
    const l = $('#msgs'), h0 = l.scrollHeight, t0 = l.scrollTop;
    const have = new Set(a.map(m => m.id));
    S.msgs[S.ch] = r.msgs.filter(m => !have.has(m.id)).concat(a);
    if (!r.more) S.older[S.ch] = false;
    renderMsgs(false);
    l.scrollTop = t0 + (l.scrollHeight - h0);
  } catch (e) { toast(e.message, true); btn.textContent = L('이전 메시지 보기', 'Load earlier messages'); }
}
function findMsg(id) {
  const a = (S.msgs[S.ch] || []).concat(S.pend);
  return a.find(m => String(m.id) === String(id));
}
function msgMenu(id) {
  const m = findMsg(id); if (!m) return;
  const c = chObj(m.c);
  if (m.state === 'fail') {
    const pn = openSheet({ body: `<div class="acts"><button data-a="retry">${ic('refresh')} ${L('다시 보내기', 'Retry')}</button><button data-a="drop" class="red">${ic('trash')} ${L('지우기', 'Discard')}</button></div>` });
    $('[data-a=retry]', pn).onclick = () => { closeSheet(); S.pend = S.pend.filter(p => p !== m); sendMsg(m.x, m.i && m.i.startsWith('data:') ? m.i : '', m.r, m.file); };
    $('[data-a=drop]', pn).onclick = () => { closeSheet(); S.pend = S.pend.filter(p => p !== m); renderMsgs(); };
    return;
  }
  if (m.state || (m.d && !isAdmin())) return;
  const acts = [];
  if (m.d) acts.push(['hide', 'trash', L('흔적 없이 지우기', 'Remove completely'), 'red']);
  else {
  if (c && c.w) acts.push(['reply', 'reply', L('답장', 'Reply')]);
  if (m.x) acts.push(['copy', 'copy', L('복사', 'Copy')]);
  if (isPdf(m.i)) acts.push(['view', 'pdf', L('PDF 보기', 'View PDF')], ['save', 'down', L('PDF 받기', 'Download PDF')]);
  else if (m.i) acts.push(['view', 'img', L('사진 크게 보기', 'View photo')]);
  if (m.u === me() || isAdmin()) acts.push(['del', 'trash', L('삭제', 'Delete'), 'red']);
  if (isAdmin()) acts.push(['hide', 'trash', L('흔적 없이 지우기', 'Remove completely'), 'red']);
  }
  const pn = openSheet({
    body: `<div style="padding:6px 4px 10px;color:var(--mut);font-size:13.5px">${esc(m.u)} · ${fmtDay(m.t)} ${fmtTime(m.t)}</div><div class="acts">${acts.map(a => `<button data-a="${a[0]}" class="${a[3] || ''}">${ic(a[1])} ${a[2]}</button>`).join('')}</div>`
  });
  $$('[data-a]', pn).forEach(b => b.onclick = async () => {
    const a = b.dataset.a;
    closeSheet();
    if (a === 'reply') { S.reply = m.id; renderComposer(); setTimeout(() => $('#ta') && $('#ta').focus(), 280); }
    if (a === 'copy') { try { await navigator.clipboard.writeText(chkPlain(m.x)); toast(L('복사했어요', 'Copied')); } catch (e) { toast(L('복사하지 못했어요', 'Could not copy'), true); } }
    if (a === 'view') { if (isPdf(m.i)) openChatPdf(m); else viewer(m.i); }
    if (a === 'save') openChatPdf(m, true);
    if (a === 'del') {
      await new Promise(r => setTimeout(r, 280));
      if (!(await ask(L('메시지를 삭제할까요?', 'Delete this message?'), L('모든 스텝의 화면에서 지워집니다.', 'It will be removed for everyone.'), L('삭제', 'Delete'), true))) return;
      try { await api('del', { id: m.id }); m.d = 1; m.x = ''; m.i = ''; renderMsgs(); sync(); } catch (e) { toast(e.message, true); }
    }
    if (a === 'hide') {
      await new Promise(r => setTimeout(r, 280));
      if (!(await ask(L('흔적 없이 지울까요?', 'Remove completely?'), L('「삭제된 메시지」 표시도 남지 않고 모든 스텝의 화면에서 사라집니다.', 'It disappears for everyone, with no “deleted” note.'), L('지우기', 'Remove'), true))) return;
      try { await api('del', { id: m.id, hide: 1 }); const a2 = S.msgs[m.c] || []; const k = a2.indexOf(m); if (k >= 0) a2.splice(k, 1); saveCache(); renderMsgs(); renderView(false); sync(); toast(L('지웠어요', 'Removed')); } catch (e) { toast(e.message, true); }
    }
  });
}
function sendText() {
  const ta = $('#ta'); if (!ta) return;
  const x = ta.value.replace(/\s+$/, '');
  if (!x.trim()) return;
  ta.value = ''; store.del('os.draft:' + S.ch);
  ta.dispatchEvent(new Event('input'));
  ta.focus();
  sendMsg(x, '', S.reply);
}
async function sendMsg(x, img, reply, file) {
  const c = S.ch;
  const p = { id: 'p' + (++S.seq), c, u: me(), x: x || '', i: file ? `pdf:|${file.size}|${file.n}` : img || '', r: reply || 0, t: Date.now(), state: 'send', file };
  S.pend.push(p);
  if (S.reply) { S.reply = null; renderComposer(); }
  renderMsgs(true);
  try {
    const r = await api('send', { ch: c, text: x, img: img || undefined, file: file ? { n: file.n, data: file.data } : undefined, reply: reply || undefined }, { timeout: file ? 180000 : img ? 60000 : 30000 });
    S.pend = S.pend.filter(q => q !== p);
    mergeMsgs([r.msg]);
    S.read[c] = Math.max(S.read[c] || 0, r.msg.id); store.set(LS.read, S.read);
    saveCache();
    if (S.ch === c) renderMsgs(true);
    sync();
  } catch (e) {
    p.state = 'fail';
    if (S.ch === c) renderMsgs();
    toast(e.message, true);
  }
}
// 프로필용: 가운데를 정사각형으로 잘라 작게
async function squareImg(file, side) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const w = img.naturalWidth, h = img.naturalHeight, m = Math.min(w, h), out = Math.min(side || 400, m);
    const cv = document.createElement('canvas'); cv.width = cv.height = out;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, out, out);
    g.drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, out, out);
    return cv.toDataURL('image/jpeg', 0.85);
  } finally { URL.revokeObjectURL(url); }
}
function openAvatar(who) {
  who = typeof who === 'string' && who ? who : me();
  const other = who !== me(), extra = other ? { who } : {};
  const has = !!photoOf(who);
  const pn = openSheet({
    title: other ? L(`${who} · 프로필 사진`, `${who} · Profile photo`) : L('프로필 사진', 'Profile photo'),
    body: `<div class="avp">${avatar(who, 'xl')}</div><p class="avp-t">${other ? L('관리자로서 이 스텝의 사진을 바꿔요. 채팅 · 스텝 목록에 보여요.', 'As a coordinator you are changing this person\'s photo.') : L('채팅 · 스텝 목록에서 내 이름 앞 네모에 보여요.', 'Shown next to your name in chats and the staff list.')}</p>
      <input type="file" accept="image/*" id="avF" hidden>`,
    foot: `${has ? `<button class="btn danger" data-rm style="flex:0 0 auto;padding:0 16px">${L('지우기', 'Remove')}</button>` : ''}<button class="btn pri" data-pick>${ic('img')} ${has ? L('사진 바꾸기', 'Change photo') : L('사진 고르기', 'Choose photo')}</button>`
  });
  const done = r => { S.meta = r.meta; phFor = null; saveCache(); closeSheet(); renderView(false); if (S.ch && !$('#room').hidden) renderMsgs(); };
  const f = $('#avF', pn), pick = $('[data-pick]', pn);
  pick.onclick = () => f.click();
  f.onchange = async () => {
    const file = f.files && f.files[0]; if (!file) return;
    pick.disabled = true; pick.innerHTML = '<span class="spin"></span>';
    try { done(await api('avatar', Object.assign({ img: await squareImg(file, 400) }, extra), { timeout: 60000 })); toast(L('프로필 사진을 바꿨어요', 'Profile photo updated')); }
    catch (e) { toast(e.message, true); pick.disabled = false; pick.innerHTML = `${ic('img')} ${L('사진 고르기', 'Choose photo')}`; }
  };
  const rm = $('[data-rm]', pn);
  if (rm) rm.onclick = async () => {
    rm.disabled = true;
    try { done(await api('avatar', Object.assign({ del: 1 }, extra))); toast(L('사진을 지웠어요', 'Photo removed')); } catch (e) { toast(e.message, true); rm.disabled = false; }
  };
}
async function resize(file, maxSide) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const max = maxSide || 1600, w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, max / Math.max(w, h));
    const cv = document.createElement('canvas');
    cv.width = Math.round(w * s); cv.height = Math.round(h * s);
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}
async function toggleMute(id, on) {
  const meM = S.meta.me;
  const list = new Set(meM.mute || []);
  on ? list.add(id) : list.delete(id);
  meM.mute = Array.from(list);
  if (S.ch === id) { const b = $('#room [data-mute]'); if (b) b.innerHTML = ic(on ? 'belloff' : 'bell'); }
  renderView(false);
  toast(on ? L('이 방 알림을 껐어요 (나를 부르면 와요)', 'Muted (mentions still notify you)') : L('이 방 알림을 켰어요', 'Notifications on for this chat'));
  try { await api('prefs', { mute: meM.mute }); } catch (e) { toast(e.message, true); }
}
function fitRoom() {
  const vv = window.visualViewport, r = $('#room');
  if (!vv || !r || r.hidden || WIDE()) { if (r) { r.style.height = ''; r.style.top = ''; r.style.bottom = ''; } return; }
  const wasBottom = nearBottom();
  r.style.top = vv.offsetTop + 'px';
  r.style.height = vv.height + 'px';
  r.style.bottom = 'auto';
  if (wasBottom) scrollBottom();
}
async function closeNotis(tag) {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return;
    const ns = await reg.getNotifications(tag ? { tag } : undefined);
    ns.forEach(n => n.close());
  } catch (e) {}
}

/* ───────── 할 일 ───────── */
function taskScope(t) {
  if (S.taskF !== 'all') S.taskF = 'mine';
  const n = me();
  const who = expand(t.as);
  if (S.taskF === 'mine') return who.includes(n) || (!t.as && t.by === n);
  if (S.taskF === 'team') {
    const my = (S.meta && S.meta.me && S.meta.me.tms) || [];
    const mates = ((S.meta && S.meta.staff) || []).filter(p => (p.tms || []).some(x => my.includes(x))).map(p => p.n);
    return tok(t.as).some(x => my.includes(x)) || who.some(x => mates.includes(x));
  }
  return true;
}
function vTasks() {
  header(L('할 일', 'Tasks'), trBtn());
  const v = $('#view');
  if (!S.meta) { v.innerHTML = `<div class="empty"><span class="spin"></span></div>`; return; }
  const scope = S.tasks.filter(taskScope);
  const done = scope.filter(t => t.st === '완료'), open = scope.filter(t => t.st !== '완료');
  const now = Date.now(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const endToday = d0.getTime() + 864e5 - 1, endTom = endToday + 864e5;
  const g = { late: [], today: [], tom: [], later: [], none: [] };
  open.forEach(t => {
    if (!t.due) g.none.push(t);
    else if (t.due < now) g.late.push(t);
    else if (t.due <= endToday) g.today.push(t);
    else if (t.due <= endTom) g.tom.push(t);
    else g.later.push(t);
  });
  const byDue = (a, b) => (b.im - a.im) || (a.due - b.due) || a.ti.localeCompare(b.ti);
  Object.values(g).forEach(a => a.sort(byDue));
  g.none.sort((a, b) => (b.im - a.im) || (a.at - b.at));
  done.sort((a, b) => b.up - a.up);
  const pct = scope.length ? Math.round(done.length / scope.length * 100) : 0;
  const prog = scope.filter(t => t.st === '진행 중').length;
  const sec = (title, list, cls) => list.length ? `<div class="sec-t"><span style="${cls ? `color:var(--${cls})` : ''}">${title}</span><span class="c">${list.length}</span></div><div class="card">${list.map(taskRow).join('')}</div>` : '';
  v.innerHTML = `<div class="wrap">
    <div class="tbar"><div class="seg" id="tf">
      <button data-f="all" class="${S.taskF === 'all' ? 'on' : ''}">${L('전체', 'All')}</button>
      <button data-f="mine" class="${S.taskF !== 'all' ? 'on' : ''}">${L('내 할 일', 'Mine')}</button></div></div>
    <div class="card prog" style="margin-top:14px"><div class="top"><span class="big num">${done.length}</span><span class="of num">/ ${scope.length} ${L('완료', 'done')}</span><span class="pct num">${pct}%</span></div>
      <div class="tr"><i style="width:${pct}%"></i></div>
      <div class="lg2"><span>${L('남은 일', 'Open')} <b class="num">${open.length}</b></span><span>${L('진행 중', 'In progress')} <b class="num">${prog}</b></span>${g.late.length ? `<span style="color:var(--danger)">${L('마감 지남', 'Overdue')} <b class="num">${g.late.length}</b></span>` : ''}</div></div>
    ${!scope.length ? `<div class="empty">${ic('tasks')}<div>${S.taskF === 'mine' ? L('맡은 할 일이 없어요', 'Nothing assigned to you') : L('할 일이 없어요', 'No tasks')}</div>${canPlan() ? `<div style="margin-top:14px"><button class="btn sec sm" data-new>${ic('plus')} ${L('할 일 추가', 'Add task')}</button></div>` : ''}</div>` : ''}
    ${sec(L('마감 지남', 'Overdue'), g.late, 'danger')}${sec(L('오늘', 'Today'), g.today)}${sec(L('내일', 'Tomorrow'), g.tom)}${sec(L('다가오는 일', 'Upcoming'), g.later)}${sec(L('마감 없음', 'No due date'), g.none)}
    ${done.length ? `<div class="sec-t"><span>${L('완료', 'Done')}</span><span class="c">${done.length}</span><span class="grow"></span><button style="color:var(--brand);font-weight:700;font-size:13.5px" data-sd>${S.showDone ? L('접기', 'Hide') : L('보기', 'Show')}</button></div>${S.showDone ? `<div class="card">${done.map(taskRow).join('')}</div>` : ''}` : ''}
    <div style="height:70px"></div></div>`;
  $$('#tf button', v).forEach(b => b.onclick = () => { S.taskF = b.dataset.f; vTasks(); });
  const sd = $('[data-sd]', v); if (sd) sd.onclick = () => { S.showDone = !S.showDone; vTasks(); };
  const nw = $('[data-new]', v); if (nw) nw.onclick = () => openTask(null);
  $$('.tk', v).forEach(el => {
    el.onclick = e => {
      if (e.target.closest('.ck')) { quickToggle(el.dataset.id); return; }
      openTask(el.dataset.id);
    };
  });
}
function catName(c) { return { '준비': L('준비', 'Prep'), '현장': L('현장', 'On-site'), '정리': L('정리', 'Wrap-up') }[c] || c; }
function stName(s) { return { '할 일': L('할 일', 'To do'), '진행 중': L('진행 중', 'In progress'), '완료': L('완료', 'Done') }[s] || s; }
/* 댓글 (할 일 · 회의록) */
const cmtDraft = {};
function cmtList(it) {
  const cm = (it && it.cm) || [];
  if (!cm.length) return `<div class="cm-none">${L('아직 댓글이 없어요', 'No comments yet')}</div>`;
  return cm.map(c => `<div class="cm">${avatar(c.u, 'xs')}<div class="cb"><div class="ch"><b>${esc(c.u)}</b><span>${esc(fmtWhen(c.t))}</span>${c.u === me() || isAdmin() ? `<button class="cx" data-cdel="${esc(c.i)}" aria-label="${L('댓글 지우기', 'Delete comment')}">${ic('trash')}</button>` : ''}</div><div class="ct">${c.u === me() ? fmtText(c.x) : trHtml(c.x)}</div></div></div>`).join('');
}
function cmtBlock(k, it) {
  const n = ((it && it.cm) || []).length;
  return `<section class="cms" data-k="${k}" data-id="${esc(it.id)}"><div class="cms-h">${ic('chat')}<span>${L('댓글', 'Comments')}</span><b class="n">${n || ''}</b></div>
    <div class="cms-l">${cmtList(it)}</div>
    <div class="cms-f"><textarea class="inp" rows="1" maxlength="2000" placeholder="${L('댓글 쓰기 · @이름 쓰면 알림', 'Write a comment · @name to notify')}">${esc(cmtDraft[k + it.id] || '')}</textarea><button class="btn pri" data-csend aria-label="${L('보내기', 'Send')}">${ic('send')}</button></div></section>`;
}
function wireCmts(root) {
  const sec = $('.cms', root); if (!sec) return;
  const k = sec.dataset.k, id = sec.dataset.id, key = k + id;
  const ta = $('textarea', sec), send = $('[data-csend]', sec);
  const find = () => ((k === 't' ? S.tasks : S.notes) || []).find(x => x.id === id);
  const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 150) + 'px'; };
  const bindDel = () => $$('[data-cdel]', sec).forEach(b => b.onclick = async () => {
    if (!(await ask(L('댓글을 지울까요?', 'Delete this comment?'), '', L('지우기', 'Delete'), true))) return;
    try { apply(await api('cmt_del', { cid: b.dataset.cdel, k })); toast(L('지웠어요', 'Deleted')); } catch (e) { toast(e.message, true); }
  });
  const redraw = () => { const it = find() || { cm: [] }; $('.cms-l', sec).innerHTML = cmtList(it); $('.cms-h .n', sec).textContent = (it.cm || []).length || ''; bindDel(); };
  sec._redraw = redraw;
  const apply = r => { if (r.tasks) S.tasks = r.tasks; if (r.notes) S.notes = r.notes; saveCache(); redraw(); };
  ta.oninput = () => { cmtDraft[key] = ta.value; fit(); };
  if (ta.value) fit();
  send.onclick = async () => {
    const x = ta.value.trim(); if (!x) { ta.focus(); return; }
    send.disabled = true; send.innerHTML = '<span class="spin"></span>';
    try {
      apply(await api('cmt_add', { k, id, x }));
      const it = find(); if (it) seeCm(k, it);
      ta.value = ''; delete cmtDraft[key]; fit();
      const l = $('.cms-l', sec); if (l.lastElementChild) l.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch (e) { toast(e.message, true); }
    send.disabled = false; send.innerHTML = ic('send');
  };
  bindDel();
}
function taskRow(t) {
  const now = Date.now(), done = t.st === '완료';
  let due = '';
  if (t.due) {
    const cls = done ? '' : t.due < now ? 'r' : t.due - now < 864e5 ? 'o' : '';
    due = `<span class="chip ${cls}">${ic('clock')}${esc(fmtDue(t.due))}</span>`;
  }
  const as = tok(t.as).slice(0, 3).map(a => `<span class="chip${a === me() ? ' b' : ''}">${esc(a)}</span>`).join('') + (tok(t.as).length > 3 ? `<span class="chip">+${tok(t.as).length - 3}</span>` : '');
  return `<div class="tk${done ? ' done' : ''}" data-id="${esc(t.id)}" role="button" tabindex="0">
    <button class="ck ${done ? 'done' : t.st === '진행 중' ? 'ing' : ''}" aria-label="${L('완료 표시', 'Mark done')}">${ic('check')}</button>
    <div class="mid"><div class="tt">${t.im ? ic('star', 'star') : ''}<span>${esc(trPlain(t.ti))}</span></div>
      ${t.de && !done ? `<div class="ds">${esc(trPlain(t.de))}</div>` : ''}
      <div class="mt">${t.st === '진행 중' ? `<span class="chip b">${stName('진행 중')}</span>` : ''}${due}${as}${done && t.dn ? `<span class="chip g">${ic('check')}${esc(t.dn)}</span>` : ''}${t.cm && t.cm.length ? (newCm('t', t) ? `<span class="chip nc">${ic('chat')}${L(`새 댓글 ${newCm('t', t)}`, `${newCm('t', t)} new`)}</span>` : `<span class="chip">${ic('chat')}${t.cm.length}</span>`) : ''}</div></div></div>`;
}
function canEdit(t) { return !t || isAdmin() || t.by === me() || expand(t.as).includes(me()); }
async function quickToggle(id) {
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  if (!canEdit(t)) { toast(L('만든 사람 · 담당자 · 관리자만 바꿀 수 있어요', 'Only the creator, assignees or coordinators can change this'), true); return; }
  const old = t.st;
  t.st = old === '완료' ? '할 일' : '완료';
  t.dn = t.st === '완료' ? me() : ''; t.up = Date.now();
  renderView(false);
  if (t.st === '완료') toast(L('완료했어요 👏', 'Done 👏'));
  try { const r = await api('task_status', { id, st: t.st }); S.tasks = r.tasks; saveCache(); renderView(false); }
  catch (e) { t.st = old; renderView(false); toast(e.message, true); }
}
function openTask(id) {
  if (!S.meta) return;
  if (!id && !canPlan()) { toast(L('할 일은 관리자와 진행팀만 올릴 수 있어요', 'Only coordinators and the program team can add tasks'), true); return; }
  const t = id ? S.tasks.find(x => x.id === id) : null;
  if (id && !t) { toast(L('할 일을 찾을 수 없어요', 'Task not found'), true); return; }
  const ok = canEdit(t), dis = ok ? '' : ' disabled';
  const ed = {
    ti: t ? t.ti : '', de: t ? t.de : '', as: new Set(t ? tok(t.as) : (S.taskF === 'mine' ? [me()] : [])),
    date: t && t.due ? dkey(new Date(t.due)) : '', time: t && t.due ? (() => { const d = new Date(t.due); return d.getHours() === 23 && d.getMinutes() === 59 ? '' : `${pad(d.getHours())}:${pad(d.getMinutes())}`; })() : '',
    st: t ? t.st : '할 일', ca: t ? t.ca : '', im: t ? !!t.im : false
  };
  const tms = teams(), staff = (S.meta.staff || []);
  const today = dkey(new Date()), tom = dkey(new Date(Date.now() + 864e5));
  const quick = [[today, L('오늘', 'Today')], [tom, L('내일', 'Tomorrow')]].concat(retreatDays().filter(d => d > tom).map(d => [d, fmtMD(d)]));
  const body = `
    <label class="lbl">${L('할 일', 'Task')}</label>
    <input class="inp" id="eTi" maxlength="200" placeholder="${L('예: 개회 예배 순서지 인쇄', 'e.g. Print the opening service program')}" value="${esc(ed.ti)}"${dis}>
    <label class="lbl">${L('내용', 'Details')}</label>
    <textarea class="inp" id="eDe" rows="3" placeholder="${L('자세한 내용 (선택)', 'Details (optional)')}"${dis}>${esc(ed.de)}</textarea>
    <label class="lbl">${L('담당 — 팀', 'Assign — team')}</label>
    <div class="pick" id="eTm"><button class="t${ed.as.has('전체') ? ' on' : ''}" data-v="전체"${dis}>${L('전체', 'Everyone')}</button>${tms.map(x => `<button class="t${ed.as.has(x) ? ' on' : ''}" data-v="${esc(x)}"${dis}>${esc(x)}</button>`).join('')}</div>
    <label class="lbl">${L('담당 — 사람', 'Assign — people')}</label>
    <div class="pick" id="ePp">${staff.map(p => `<button class="${ed.as.has(p.n) ? 'on' : ''}" data-v="${esc(p.n)}"${dis}>${esc(p.n)}${p.n === me() ? ` <span class="tg">${L('나', 'me')}</span>` : ''}</button>`).join('')}</div>
    <label class="lbl">${L('마감', 'Due')}</label>
    <div class="pick" id="eQd" style="margin-bottom:8px">${quick.map(([k, n]) => `<button data-d="${k}" class="${ed.date === k ? 'on' : ''}"${dis}>${n}</button>`).join('')}<button data-d=""${dis} class="${!ed.date ? 'on' : ''}">${L('없음', 'None')}</button></div>
    <div class="two"><input class="inp" type="date" id="eDt" value="${ed.date}"${dis}><input class="inp" type="time" id="eTm2" value="${ed.time}" step="300"${dis}></div>
    <label class="lbl">${L('상태', 'Status')}</label>
    <div class="seg" id="eSt">${STATUS.map(s => `<button data-s="${s}" class="${ed.st === s ? 'on' : ''}"${dis}>${stName(s)}</button>`).join('')}</div>
    <label class="li" style="padding:14px 2px;margin-top:8px;border:0"><span class="tx" style="font-weight:600">${ic('star')} ${L('중요', 'Important')}</span><span class="sw"><input type="checkbox" id="eIm" ${ed.im ? 'checked' : ''}${dis}><i></i></span></label>
    ${t ? `<div class="meta">${L('만든 사람', 'Created by')} ${esc(t.by)} · ${t.at ? fmtDay(t.at) + ' ' + fmtTime(t.at) : ''}${t.dn ? `<br>${L('완료', 'Done by')} ${esc(t.dn)}` : ''}${!ok ? `<br>${L('만든 사람 · 담당자 · 관리자만 고칠 수 있어요.', 'Only the creator, assignees or coordinators can edit.')}` : ''}</div>` : ''}
    ${t ? cmtBlock('t', t) : ''}`;
  const canDel = t && (isAdmin() || t.by === me());
  const foot = ok ? `${canDel ? `<button class="btn danger" data-del style="flex:0 0 auto;width:52px;padding:0" aria-label="${L('삭제', 'Delete')}">${ic('trash')}</button>` : ''}<button class="btn pri" data-save>${t ? L('저장', 'Save') : L('추가', 'Add')}</button>` : `<button class="btn ghost" data-x>${L('닫기', 'Close')}</button>`;
  const pn = openSheet({ title: t ? L('할 일', 'Task') : L('새 할 일', 'New task'), body, foot });
  wireCmts(pn);
  if (t) seeCm('t', t);
  if (!ok) return;
  const pickToggle = (box) => $$('button', box).forEach(b => b.onclick = () => {
    const v = b.dataset.v;
    if (ed.as.has(v)) ed.as.delete(v); else ed.as.add(v);
    b.classList.toggle('on', ed.as.has(v));
  });
  pickToggle($('#eTm', pn)); pickToggle($('#ePp', pn));
  $$('#eQd button', pn).forEach(b => b.onclick = () => {
    ed.date = b.dataset.d; $('#eDt', pn).value = ed.date;
    if (!ed.date) { ed.time = ''; $('#eTm2', pn).value = ''; }
    $$('#eQd button', pn).forEach(x => x.classList.toggle('on', x === b));
  });
  $('#eDt', pn).onchange = e => { ed.date = e.target.value; $$('#eQd button', pn).forEach(x => x.classList.toggle('on', x.dataset.d === ed.date)); };
  $('#eTm2', pn).onchange = e => { ed.time = e.target.value; };
  $$('#eSt button', pn).forEach(b => b.onclick = () => { ed.st = b.dataset.s; $$('#eSt button', pn).forEach(x => x.classList.toggle('on', x === b)); });
  if (!t) setTimeout(() => $('#eTi', pn) && $('#eTi', pn).focus(), 320);
  $('[data-save]', pn).onclick = async (e) => {
    const btn = e.currentTarget;
    const ti = $('#eTi', pn).value.trim();
    if (!ti) { toast(L('할 일 제목을 적어 주세요', 'Please enter a title'), true); $('#eTi', pn).focus(); return; }
    let due = '';
    if (ed.date) { const d = new Date(`${ed.date}T${ed.time || '23:59'}:00`); if (!isNaN(d)) due = d.toISOString(); }
    const task = { id: t ? t.id : '', ti, de: $('#eDe', pn).value.trim(), as: Array.from(ed.as).join(', '), due, st: ed.st, ca: ed.ca, im: $('#eIm', pn).checked };
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const r = await api('task_save', { task });
      S.tasks = r.tasks; saveCache();
      closeSheet(); renderView(false);
      toast(t ? L('저장했어요', 'Saved') : L('할 일을 추가했어요', 'Task added'));
    } catch (err) { toast(err.message, true); btn.disabled = false; btn.textContent = t ? L('저장', 'Save') : L('추가', 'Add'); }
  };
  const del = $('[data-del]', pn);
  if (del) del.onclick = async () => {
    closeSheet();
    await new Promise(r => setTimeout(r, 280));
    if (!(await ask(L('할 일을 삭제할까요?', 'Delete this task?'), t.ti, L('삭제', 'Delete'), true))) return;
    try { const r = await api('task_del', { id: t.id }); S.tasks = r.tasks; saveCache(); renderView(false); toast(L('삭제했어요', 'Deleted')); }
    catch (e) { toast(e.message, true); }
  };
}

/* ───────── 일정 ───────── */
/* ───────── 조 · 사진 미션 · 점수판 ───────── */
const SECS = { '수련회 기간 내내': 'Throughout the retreat', '유니버설 스튜디오': 'At Universal Studios' };
let gUp = {};   // 올리는 중인 미션: { '1|3': '1/3' }
function grpOf(no) { return ((S.grp && S.grp.groups) || []).find(g => g.no === String(no)); }
function gPhotos(g, m) { return ((S.grp && S.grp.photos) || []).filter(p => p.g === String(g) && (m == null || p.m === String(m))).sort((a, b) => b.t - a.t); }
function gAuto(g, m) { const x = ((S.grp && S.grp.scores) || []).find(s => s.g === String(g) && s.m === String(m)); return !!(x && x.a); }
function gScore(g, m) { const x = ((S.grp && S.grp.scores) || []).find(s => s.g === String(g) && s.m === String(m)); return x ? x.p : null; }
function gTotal(g) { return ((S.grp && S.grp.scores) || []).filter(s => s.g === String(g)).reduce((a, s) => a + s.p, 0) + gBonus(g); }
// 사진 없이 준 추가 점수 (bonus.html)
function gBonus(g) { return ((S.grp && S.grp.bonus) || []).filter(s => s.g === String(g)).reduce((a, s) => a + s.p, 0); }
function gDone(g) { const ms = (S.grp && S.grp.missions) || []; return ms.filter(m => gPhotos(g, m.id).length).length; }
function gLabel(g) { return `${g.no}${L('조', '')}`; }
function ptText(m) {
  if (!m.pt) return L('점수 미정', 'TBD');
  if (m.kind === 'v') return m.max ? L(`영상 하나 ${m.pt}점 · 최대 ${m.max}점`, `${m.pt} each · max ${m.max}`) : L(`영상 하나 ${m.pt}점`, `${m.pt} pts each`);
  return m.note ? L(`${m.pt}점씩`, `${m.pt} pts each`) : L(`${m.pt}점`, `${m.pt} pts`);
}
// 자동으로 들어갈 점수 (사진 미션: 책자 점수 · 영상 미션: 영상 수 × 점수, 최대 점수까지)
function autoPt(m, n) { const pt = Number(String(m.pt).replace(/[^\d.-]/g, '')) || 0; if (!pt || !n) return ''; if (m.kind === 'v') return m.max ? Math.min(n * pt, m.max) : n * pt; return m.note ? '' : pt; }
function vGroups() {
  header(L('조', 'Groups'));
  const v = $('#view');
  if (!S.grp) { v.innerHTML = `<div class="empty"><span class="spin"></span></div>`; return; }
  const gs = S.grp.groups || [];
  if (S.gsel == null) {
    const mine = gs.find(g => g.t && tok(g.t.replace(/\s+/g, ' ')).some(x => x === me() || x.split(' ')[0] === me().split(' ')[0]));
    S.gsel = store.get('os.gsel', '') || (mine ? mine.no : 'board');
  }
  if (S.gsel !== 'board' && !grpOf(S.gsel)) S.gsel = 'board';
  const keep = v.scrollTop, same = v._gsel === S.gsel;
  v.innerHTML = `<div class="wrap grp"><div class="fchips gsel"><button data-g="board" class="${S.gsel === 'board' ? 'on' : ''}">${ic('trophy')} ${L('점수판', 'Scores')}</button>${gs.map(g => `<button data-g="${esc(g.no)}" class="${S.gsel === g.no ? 'on' : ''}">${esc(gLabel(g))}</button>`).join('')}</div>
    ${S.gsel === 'board' ? boardHtml() : groupHtml(grpOf(S.gsel))}</div>`;
  v.scrollTop = same ? keep : 0; v._gsel = S.gsel;
  $$('[data-g]', v).forEach(b => b.onclick = () => { S.gsel = b.dataset.g; store.set('os.gsel', S.gsel); vGroups(); });
  seePhotos();
  if (S.gsel === 'board') wireBoard(v); else wireGroup(v, grpOf(S.gsel));
}
function boardHtml() {
  const gs = S.grp.groups || [], ms = S.grp.missions || [];
  const rows = gs.map(g => ({ g, p: gTotal(g.no), d: gDone(g.no), n: gPhotos(g.no).length })).sort((a, b) => b.p - a.p || a.g.no - b.g.no);
  const max = Math.max(1, ...rows.map(r => r.p));
  let rank = 0, last = null;
  const sk = S.meta && S.meta.me && S.meta.me.sk;
  return `<div class="brd">${rows.map((r, i) => { if (r.p !== last) { rank = i + 1; last = r.p; } return `<button class="brow card" data-go="${esc(r.g.no)}">
      <span class="rk r${rank}">${rank}</span>
      <div class="bi"><b>${esc(gLabel(r.g))}${r.g.n ? ` · ${esc(r.g.n)}` : ''}</b><span>${r.g.t ? esc(r.g.t) + ' · ' : ''}${L(`미션 ${r.d}/${ms.length} · 사진 ${r.n}장`, `${r.d}/${ms.length} missions · ${r.n} photos`)}</span>
        <i class="gbar"><i style="width:${Math.round(r.p / max * 100)}%"></i></i></div>
      <span class="tp">${r.p}<small>${L('점', 'pts')}</small></span></button>`; }).join('')}</div>
    <button class="btn pri bns-go" data-bonus>${ic('plus')} ${L('추가 점수 주기 (사진 없이)', 'Give bonus points (no photo)')}</button>
    <h3 class="sec-h">${L('미션별 점수', 'Points by mission')}</h3>
    <div class="card bt-wrap"><table class="bt"><thead><tr><th>${L('미션', 'Mission')}</th>${gs.map(g => `<th>${esc(gLabel(g))}</th>`).join('')}</tr></thead><tbody>
      ${ms.map(m => `<tr><td><b>${esc(m.id)}</b> ${esc(trPlain(m.ko))}</td>${gs.map(g => { const p = gScore(g.no, m.id), n = gPhotos(g.no, m.id).length; return `<td class="${p != null ? 'got' : n ? 'ph' : ''}">${p != null ? p : n ? ic('camera') : '·'}</td>`; }).join('')}</tr>`).join('')}
      ${((S.grp && S.grp.bonus) || []).length ? `<tr><td><b>+</b> ${L('추가 점수 (사진 없이)', 'Bonus (no photo)')}</td>${gs.map(g => { const p = gBonus(g.no); return `<td class="${p ? 'got' : ''}">${p || '·'}</td>`; }).join('')}</tr>` : ''}
      <tr class="sum"><td>${L('합계', 'Total')}</td>${gs.map(g => `<td>${gTotal(g.no)}</td>`).join('')}</tr></tbody></table></div>
    <p class="hint">${ic('camera')} ${L('사진은 올렸지만 아직 점수를 안 준 미션', 'Photo uploaded, not scored yet')}</p>
    ${sk ? `<div class="card sl-card"><b>${L('사진 슬라이드 (Yodeck)', 'Photo slides (Yodeck)')}</b><p>${L('올라온 미션 사진이 조 이름 · 미션과 함께 자동으로 넘어가요. Yodeck에 「웹 페이지」로 이 주소를 넣으세요.', 'Mission photos play automatically. Add this address to Yodeck as a web page.')}</p>
      <div class="act"><button class="btn sec sm" data-sl="1">${ic('ext')} ${L('열어 보기', 'Open')}</button><button class="btn sec sm" data-sl="2">${ic('copy')} ${L('주소 복사', 'Copy link')}</button><button class="btn sec sm" data-sl="3">${ic('trophy')} ${L('점수판 포함 주소', 'With scores')}</button></div></div>` : ''}`;
}
function slideUrl(score) { const k = S.meta.me.sk; return new URL('slides.html?k=' + encodeURIComponent(k) + (score ? '&score=1' : ''), location.href).href; }
function wireBoard(v) {
  const bb = $('[data-bonus]', v); if (bb) bb.onclick = () => S.scoreCode ? openBonus() : askScoreCode(openBonus);
  $$('[data-go]', v).forEach(b => b.onclick = () => { S.gsel = b.dataset.go; store.set('os.gsel', S.gsel); vGroups(); });
  $$('[data-sl]', v).forEach(b => b.onclick = async () => {
    const t = b.dataset.sl;
    if (t === '1') { window.open(slideUrl(false), '_blank'); return; }
    try { await navigator.clipboard.writeText(slideUrl(t === '3')); toast(L('주소를 복사했어요', 'Link copied')); } catch (e) { prompt('', slideUrl(t === '3')); }
  });
}
function groupHtml(g) {
  const ms = S.grp.missions || [], code = S.scoreCode;
  const secs = []; ms.forEach(m => { if (!secs.includes(m.sec)) secs.push(m.sec); });
  const canDel = p => p.u === me() || isAdmin() || canPlan();
  return `<div class="card gi">
      <div class="gh"><span class="gno">${esc(gLabel(g))}</span><div class="gn"><b>${g.n ? esc(g.n) : `<em>${L('조 이름 미정', 'Name TBD')}</em>`}</b><span>${ic('team')} ${L('담당 교사', 'Leader')} · ${g.t ? esc(g.t) : `<em>${L('미정', 'TBD')}</em>`}</span></div>
        ${canPlan() ? `<button class="btn sec sm" data-ged>${ic('edit')} ${L('고치기', 'Edit')}</button>` : ''}</div>
      <div class="gm-h">${L('조원', 'Members')} <b>${g.mb.length || ''}</b></div>
      ${g.mb.length ? `<div class="gm">${g.mb.map(x => `<div class="gmr">${avatar(x.n, 'sm')}<div><b>${esc(x.n)}</b><span>${x.c ? esc(x.c) : '&nbsp;'}</span></div></div>`).join('')}</div>`
        : `<div class="gm-empty">${L('아직 조원이 정해지지 않았어요. 이름과 교회가 여기 들어가요.', 'Members not set yet. Names and churches will appear here.')}</div>`}
    </div>
    <div class="gsum card"><div><span>${L('점수', 'Score')}</span><b>${gTotal(g.no)}<small>${L('점', 'pts')}</small></b></div><div><span>${L('미션', 'Missions')}</span><b>${gDone(g.no)}<small>/ ${ms.length}</small></b></div><div><span>${L('사진', 'Photos')}</span><b>${gPhotos(g.no).length}<small>${L('장', '')}</small></b></div>
      <button class="btn ${code ? 'pri' : 'sec'} sm" data-score>${ic(code ? 'check' : 'lock')} ${code ? L('점수 주는 중', 'Scoring on') : L('점수 주기', 'Give points')}</button></div>
    <p class="hint mrule">${ic('camera')} ${L('조별로 사진을 찍어 미션을 완성하세요. 조원 모두가 사진에 나와야 점수를 받습니다.', 'Complete the missions as a group. Everyone must be in the photo to earn points.')}${code ? `<br><b>${L('사진을 올리면 책자 점수가 자동으로 들어가요. 규칙에 안 맞으면 점수를 0으로 고쳐 저장하세요.', 'Uploading a photo adds the booklet points automatically. If it doesn’t qualify, change it to 0 and save.')}</b>` : ''}</p>
    ${secs.map(sec => `<h3 class="sec-h">${esc(sec)}${SECS[sec] ? `<small>${SECS[sec]}</small>` : ''}</h3>
      <div class="mis">${ms.filter(m => m.sec === sec).map(m => { const ph = gPhotos(g.no, m.id), sc = gScore(g.no, m.id), up = gUp[g.no + '|' + m.id];
        return `<div class="card mi${ph.length ? ' has' : ''}" data-m="${esc(m.id)}">
        <div class="mh"><span class="no">${esc(m.id)}</span><div class="mt"><b>${esc(trPlain(m.ko))}</b>${m.en ? `<small>${esc(m.en)}</small>` : ''}${m.note ? `<em>${esc(m.note)}</em>` : ''}</div><span class="pt">${esc(ptText(m))}</span></div>
        <div class="ths">${ph.map(p => `<div class="th${m.kind === 'v' ? ' vd' : ''}">${m.kind === 'v' ? `<button class="vth" data-vid="${esc(p.ph)}" aria-label="${L('영상 보기', 'Play video')}"><img class="vimg" src="${imgUrl(p.ph, 360)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="if(!this.dataset.t){this.dataset.t=1;this.src='https://drive.google.com/thumbnail?id=${encodeURIComponent(p.ph)}&sz=w360'}else this.remove()"><span class="pl">${ic('playc')}</span><small>${esc(p.u || '')}</small></button>` : imgTag(p.ph, 'gth', 360)}${canDel(p) ? `<button class="tx" data-pdel="${esc(p.i)}" data-kind="${m.kind || ''}" aria-label="${L('지우기', 'Delete')}">${ic('x')}</button>` : ''}</div>`).join('')}
          <button class="th up" data-up ${up ? 'disabled' : ''}>${up ? `<span class="spin"></span><small>${esc(up)}</small>` : m.kind === 'v' ? `${ic('video')}<small>${L('영상 올리기', 'Add video')}</small>` : `${ic('camera')}<small>${L('사진 올리기', 'Add photo')}</small>`}</button></div>
        ${m.kind === 'v' ? `<div class="vcount">${L(`영상 ${ph.length}개`, `${ph.length} video(s)`)}${ph.length ? ` · ${autoPt(m, ph.length)}${L('점', ' pts')}` : ''}${m.max && autoPt(m, ph.length) >= m.max ? ` · ${L('최대 점수', 'Max reached')}` : ''}</div>` : ''}
        ${code ? `<div class="sc"><span>${L('점수', 'Points')}</span><input class="inp" type="number" inputmode="numeric" data-sv value="${sc != null ? sc : ''}" placeholder="${autoPt(m, ph.length)}"><button class="btn pri sm" data-ss>${L('저장', 'Save')}</button></div>`
          : sc != null ? `<div class="got">${ic('check')} ${sc}${L('점', ' pts')}${gAuto(g.no, m.id) ? `<small>${L('자동', 'Auto')}</small>` : ''}</div>` : ''}
      </div>`; }).join('')}</div>`).join('')}
    <input type="file" accept="image/*" multiple hidden id="gF"><input type="file" accept="video/*" multiple hidden id="gV">`;
}
function wireGroup(v, g) {
  const ed = $('[data-ged]', v); if (ed) ed.onclick = () => openGroupEdit(g);
  $('[data-score]', v).onclick = () => { if (S.scoreCode) { S.scoreCode = ''; vGroups(); } else askScoreCode(); };
  const f = $('#gF', v), fv = $('#gV', v); let cur = null;
  const isV = id => ((S.grp.missions || []).find(x => x.id === id) || {}).kind === 'v';
  $$('[data-up]', v).forEach(b => b.onclick = () => { cur = b.closest('[data-m]').dataset.m; const el = isV(cur) ? fv : f; el.value = ''; el.click(); });
  f.onchange = () => { const files = Array.from(f.files || []); if (files.length && cur) uploadMission(g.no, cur, files); };
  fv.onchange = () => { const files = Array.from(fv.files || []); if (files.length && cur) uploadVideos(g.no, cur, files); };
  $$('.gth', v).forEach(im => im.onclick = () => viewer(im.dataset.img));
  $$('[data-vid]', v).forEach(b => b.onclick = () => playVideo(b.dataset.vid));
  $$('[data-pdel]', v).forEach(b => b.onclick = async e => {
    e.stopPropagation();
    const vk = b.dataset.kind === 'v';
    if (!(await ask(vk ? L('이 영상을 지울까요?', 'Delete this video?') : L('이 사진을 지울까요?', 'Delete this photo?'), vk ? L('점수에서도 빠져요.', 'Its points are removed too.') : L('슬라이드에서도 빠져요.', 'It will also leave the slideshow.'), L('지우기', 'Delete'), true))) return;
    try { S.grp = (await api('gph_del', { id: b.dataset.pdel })).grp; saveCache(); vGroups(); toast(L('지웠어요', 'Deleted')); } catch (err) { toast(err.message, true); }
  });
  $$('[data-ss]', v).forEach(b => b.onclick = async () => {
    const box = b.closest('[data-m]'), inp = $('[data-sv]', box), m = box.dataset.m;
    const val = inp.value.trim() === '' && inp.placeholder ? inp.placeholder : inp.value.trim();
    b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    try { S.grp = (await api('score_set', { g: g.no, m, p: val, code: S.scoreCode })).grp; saveCache(); vGroups(); toast(val === '' ? L('점수를 지웠어요', 'Points cleared') : L(`${gLabel(g)}에 ${val}점`, `${val} pts to ${gLabel(g)}`)); }
    catch (err) { toast(err.message, true); if (err.code === 'code') { S.scoreCode = ''; vGroups(); } else { b.disabled = false; b.textContent = L('저장', 'Save'); } }
  });
}
async function uploadMission(g, m, files) {
  const key = g + '|' + m;
  for (let i = 0; i < files.length; i++) {
    gUp[key] = `${i + 1}/${files.length}`; if (S.tab === 'groups') vGroups();
    try { const data = await resize(files[i], 1800); S.grp = (await api('gph_add', { g, m, img: data }, { timeout: 90000 })).grp; saveCache(); }
    catch (err) { toast(err.message || L('사진을 올리지 못했어요', 'Upload failed'), true); }
  }
  delete gUp[key];
  if (S.tab === 'groups') vGroups();
  toast(L(`사진 ${files.length}장을 올렸어요`, `Uploaded ${files.length} photo(s)`));
}
/* 영상 미션: 앱에서 구글 드라이브로 바로 이어 올리기 (큰 영상도 8MB씩 나눠서) */
const VCHUNK = 8 * 1024 * 1024;
async function uploadVideos(g, m, files) {
  const key = g + '|' + m; let ok = 0;
  toast(L('영상을 올리는 동안 앱을 닫지 마세요', 'Keep the app open while uploading'));
  for (let i = 0; i < files.length; i++) {
    const file = files[i], tag = files.length > 1 ? `${i + 1}/${files.length} · ` : '';
    const show = pc => { gUp[key] = tag + pc + '%'; if (S.tab === 'groups') { const b = $(`[data-m="${m}"] [data-up] small`); if (b) b.textContent = gUp[key]; else vGroups(); } };
    try {
      show(0);
      const st = await api('vid_start', { g, m, size: file.size, mime: file.type || 'video/mp4', fname: file.name, origin: location.origin }, { timeout: 60000 });
      let at = 0, done = null, tries = 0;
      while (!done) {
        const end = Math.min(at + VCHUNK, file.size);
        let r;
        try { r = await fetch(st.url, { method: 'PUT', headers: { 'Content-Range': `bytes ${at}-${end - 1}/${file.size}` }, body: file.slice(at, end) }); }
        catch (e) { if (++tries > 4) throw e; await new Promise(z => setTimeout(z, 1500 * tries)); continue; }
        if (r.status === 308) { const rg = r.headers.get('Range'); at = rg ? Number(rg.split('-')[1]) + 1 : end; tries = 0; show(Math.floor(at / file.size * 100)); continue; }
        if (r.ok) { done = await r.json(); break; }
        if (r.status >= 500 && ++tries <= 4) { await new Promise(z => setTimeout(z, 1500 * tries)); continue; }
        throw new Error(L('영상을 올리지 못했어요', 'Upload failed') + ` (${r.status})`);
      }
      show(100);
      S.grp = (await api('vid_done', { g, m, id: done.id }, { timeout: 60000 })).grp; saveCache(); ok++;
    } catch (err) { toast((err && err.message) || L('영상을 올리지 못했어요', 'Upload failed'), true); }
  }
  delete gUp[key];
  if (S.tab === 'groups') vGroups();
  if (ok) toast(L(`영상 ${ok}개를 올렸어요`, `Uploaded ${ok} video(s)`));
}
function playVideo(id) {
  const v = $('#viewer');
  v.innerHTML = `<a href="https://drive.google.com/file/d/${encodeURIComponent(id)}/view" target="_blank" rel="noopener">${L('드라이브에서 열기', 'Open in Drive')}</a><button aria-label="${L('닫기', 'Close')}">${ic('x')}</button><iframe class="vplay" src="https://drive.google.com/file/d/${encodeURIComponent(id)}/preview" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
  v.hidden = false;
  v.onclick = e => { if (e.target.tagName !== 'A' && e.target.tagName !== 'IFRAME') { v.hidden = true; v.innerHTML = ''; } };
}
function askScoreCode(then) {
  const pn = openSheet({
    title: L('점수 주기', 'Give points'),
    body: `<p style="margin:0 0 10px;color:var(--ink2);font-size:14px;line-height:1.6;word-break:keep-all">${L('점수 입력 코드를 넣으면 미션마다 점수를 줄 수 있어요. 앱을 닫으면 다시 잠겨요.', 'Enter the scoring code to give points. It locks again when you close the app.')}</p>
      <input class="inp" id="scC" type="password" inputmode="numeric" autocomplete="off" placeholder="${L('점수 입력 코드', 'Scoring code')}">`,
    foot: `<button class="btn pri" data-ok>${L('확인', 'OK')}</button>`
  });
  const inp = $('#scC', pn), ok = $('[data-ok]', pn);
  setTimeout(() => inp.focus(), 300);
  const go = async () => {
    const code = inp.value.trim(); if (!code) return;
    ok.disabled = true; ok.innerHTML = '<span class="spin"></span>';
    try { await api('score_check', { code }); S.scoreCode = code; closeSheet(); vGroups(); if (then) setTimeout(then, 360); else toast(L('점수를 줄 수 있어요', 'Scoring unlocked')); }
    catch (e) { toast(e.message, true); ok.disabled = false; ok.textContent = L('확인', 'OK'); inp.select(); }
  };
  ok.onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
}
// 사진 없이 추가 점수 주기 (bonus.html 과 같은 「추가점수」 시트)
function openBonus() {
  const gs = (S.grp && S.grp.groups) || [];
  let g = '', sign = 1, pts = 0;
  const pn = openSheet({
    title: L('추가 점수 주기', 'Give bonus points'),
    body: `<label class="lbl">${L('조', 'Group')}</label><div class="bns-g">${gs.map(x => `<button data-bg="${esc(x.no)}"><b>${esc(gLabel(x))}</b><span>${esc(x.n || '')}</span><em>${gTotal(x.no)}${L('점', ' pts')}</em></button>`).join('')}</div>
      <label class="lbl">${L('점수', 'Points')}</label><div class="bns-p"><button data-sg>+</button>${[5, 10, 20, 30, 50].map(n => `<button data-bp="${n}">${n}</button>`).join('')}<input class="inp" id="bnP" type="number" inputmode="numeric" placeholder="${L('직접', 'Other')}"></div>
      <label class="lbl">${L('내용 (선택)', 'Reason (optional)')}</label><input class="inp" id="bnR" maxlength="80" placeholder="${L('예: 레크리에이션 1등', 'e.g. Rec game 1st place')}">
      <h3 class="sec-h" style="margin-top:18px">${L('최근 추가 점수', 'Recent bonus points')}</h3><div class="bns-l"></div>`,
    foot: `<button class="btn pri" data-ok disabled>${L('조와 점수를 고르세요', 'Pick a group and points')}</button>`
  });
  const ok = $('[data-ok]', pn), cp = $('#bnP', pn), sg = $('[data-sg]', pn);
  const upd = () => {
    $$('[data-bg]', pn).forEach(b => b.classList.toggle('on', b.dataset.bg === g));
    $$('[data-bp]', pn).forEach(b => b.classList.toggle('on', +b.dataset.bp === pts && !cp.value));
    sg.textContent = sign > 0 ? '+' : '−'; sg.classList.toggle('neg', sign < 0);
    const p = sign * pts, gg = grpOf(g);
    ok.disabled = !g || !pts;
    ok.textContent = ok.disabled ? L('조와 점수를 고르세요', 'Pick a group and points') : L(`${gLabel(gg)}에 ${p > 0 ? '+' : ''}${p}점 주기`, `Give ${p > 0 ? '+' : ''}${p} to ${gLabel(gg)}`);
  };
  const list = () => {
    const bs = ((S.grp && S.grp.bonus) || []).slice().sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, 30);
    $('.bns-l', pn).innerHTML = bs.length ? bs.map(x => { const gg = grpOf(x.g); return `<div class="bns-i"><b class="${x.p < 0 ? 'neg' : ''}">${x.p > 0 ? '+' : ''}${x.p}</b><div><span>${esc(gg ? gLabel(gg) : x.g + '조')}${x.r ? ' · ' + esc(x.r) : ''}</span><small>${esc(x.u || '')}${x.t ? ' · ' + esc(fmtWhen(x.t)) : ''}</small></div><button data-bd="${esc(x.i)}" aria-label="${L('지우기', 'Delete')}">${ic('x')}</button></div>`; }).join('') : `<p class="hint">${L('아직 없어요', 'None yet')}</p>`;
    $$('[data-bd]', pn).forEach(b => b.onclick = async () => {
      if (!(await ask(L('이 추가 점수를 지울까요?', 'Delete these points?'), '', L('지우기', 'Delete'), true))) return;
      try { S.grp = (await api('bonus_del', { code: S.scoreCode, i: b.dataset.bd })).grp; saveCache(); list(); refreshGroupTotals(); toast(L('지웠어요', 'Deleted')); } catch (e) { toast(e.message, true); }
    });
  };
  const refreshGroupTotals = () => { $$('[data-bg] em', pn).forEach(e => { e.textContent = gTotal(e.parentNode.dataset.bg) + L('점', ' pts'); }); if (S.tab === 'groups') vGroups(); };
  $$('[data-bg]', pn).forEach(b => b.onclick = () => { g = b.dataset.bg; upd(); });
  $$('[data-bp]', pn).forEach(b => b.onclick = () => { pts = +b.dataset.bp; cp.value = ''; upd(); });
  cp.oninput = () => { const n = Math.abs(parseInt(cp.value, 10) || 0); pts = Math.min(n, 1000); upd(); };
  sg.onclick = () => { sign = -sign; upd(); };
  ok.onclick = async () => {
    const p = sign * pts; if (!g || !p) return;
    ok.disabled = true; ok.innerHTML = '<span class="spin"></span>';
    try {
      S.grp = (await api('bonus_add', { code: S.scoreCode, g, p, r: $('#bnR', pn).value.trim() })).grp; saveCache();
      toast(L(`${gLabel(grpOf(g))}에 ${p > 0 ? '+' : ''}${p}점`, `${p > 0 ? '+' : ''}${p} to ${gLabel(grpOf(g))}`));
      pts = 0; sign = 1; cp.value = ''; $('#bnR', pn).value = ''; list(); refreshGroupTotals(); upd();
    } catch (e) { if (e.code === 'code') S.scoreCode = ''; toast(e.message, true); upd(); }
  };
  list(); upd();
}
function openGroupEdit(g) {
  const pn = openSheet({
    title: L(`${gLabel(g)} 정보`, `${gLabel(g)} info`),
    body: `<label class="lbl">${L('조 이름', 'Group name')}</label><input class="inp" id="gN" maxlength="40" value="${esc(g.n)}" placeholder="${L('예: 빛의 자녀', 'e.g. Children of Light')}">
      <label class="lbl">${L('담당 교사', 'Leader')}</label><input class="inp" id="gT" maxlength="80" value="${esc(g.t)}" placeholder="${L('예: 박새롬 선생님', 'e.g. Ms. Park')}">
      <label class="lbl">${L('조원 · 한 줄에 한 명 (이름 / 교회)', 'Members · one per line (name / church)')}</label>
      <textarea class="inp" id="gM" rows="9" placeholder="${L('김하늘 / 나성순복음교회\n이요한 / 호프웰 순복음교회', 'Name / Church')}">${esc(g.mb.map(x => x.n + (x.c ? ' / ' + x.c : '')).join('\n'))}</textarea>`,
    foot: `<button class="btn pri" data-save>${L('저장', 'Save')}</button>`
  });
  $('[data-save]', pn).onclick = async e => {
    const b = e.currentTarget, mb = $('#gM', pn).value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const x = l.split(/\s*[\/·|,]\s*/); return { n: x[0], c: x.slice(1).join(' ') }; });
    b.disabled = true; b.innerHTML = '<span class="spin"></span>';
    try { S.grp = (await api('grp_save', { no: g.no, n: $('#gN', pn).value.trim(), t: $('#gT', pn).value.trim(), mb })).grp; saveCache(); closeSheet(); vGroups(); toast(L('저장했어요', 'Saved')); }
    catch (err) { toast(err.message, true); b.disabled = false; b.textContent = L('저장', 'Save'); }
  };
}
/* ───────── 행사 사진 (여러 장 올리기 → 구글 드라이브) ───────── */
let albUp = null, albEdit = false;
function vAlbum() {
  const me_ = S.meta && S.meta.me, af = me_ && me_.af;
  header(L('사진', 'Photos'), `${(isAdmin() || ((S.grp && S.grp.album) || []).some(p => p.u === me())) ? `<button class="btn sec sm${albEdit ? ' on' : ''}" data-aed>${albEdit ? L('완료', 'Done') : L('지우기', 'Delete')}</button>` : ''}<button class="btn pri sm" data-aup>${ic('plus')} ${L('올리기', 'Upload')}</button>`);
  const v = $('#view');
  if (!S.grp) { v.innerHTML = `<div class="empty"><span class="spin"></span></div>`; return; }
  const list = (S.grp.album || []).slice().sort((a, b) => b.t - a.t);
  const days = []; list.forEach(p => { const k = dkey(new Date(p.t)); let d = days.find(x => x.k === k); if (!d) days.push(d = { k, t: p.t, a: [] }); d.a.push(p); });
  const keep = v.scrollTop, same = v._alb;
  v.innerHTML = `<div class="wrap alb">
    ${albUp ? `<div class="card aup"><div><b>${L(`사진 올리는 중 ${albUp.done}/${albUp.total}`, `Uploading ${albUp.done}/${albUp.total}`)}</b>${albUp.fail ? `<span>${L(`${albUp.fail}장 실패`, `${albUp.fail} failed`)}</span>` : ''}</div><i class="abar"><i style="width:${Math.round(albUp.done / albUp.total * 100)}%"></i></i><small>${L('다른 화면으로 가도 계속 올라가요. 앱은 닫지 마세요.', 'Keeps uploading on other screens. Keep the app open.')}</small></div>` : ''}
    ${!list.length ? `<div class="empty">${ic('img')}<b>${L('아직 올린 사진이 없어요', 'No photos yet')}</b><span>${L('「올리기」로 이번 행사 사진을 여러 장 한 번에 올려 주세요. 모두 구글 드라이브에 모여요.', 'Tap Upload to add many photos at once. They are saved to Google Drive.')}</span></div>`
      : days.map(d => `<h3 class="sec-h">${esc(fmtDay(d.t))}<small>${L(`${d.a.length}장`, `${d.a.length} photos`)}</small></h3>
        <div class="agrid">${d.a.map(p => `<div class="ath">${imgTag(p.ph, 'ati', 400)}${albEdit && (p.u === me() || isAdmin()) ? `<button class="tx" data-adel="${esc(p.i)}" aria-label="${L('지우기', 'Delete')}">${ic('x')}</button>` : ''}<span class="by">${esc(p.u.split(' ')[0])}</span></div>`).join('')}</div>`).join('')}
    ${af ? `<a class="btn sec wide drv" href="${esc(af)}" target="_blank" rel="noopener">${ic('ext')} ${L('구글 드라이브 폴더 열기', 'Open Google Drive folder')}</a>` : ''}
    <input type="file" accept="image/*" multiple hidden id="aF"></div>`;
  v.scrollTop = same ? keep : 0; v._alb = true;
  const f = $('#aF', v);
  $('#hd [data-aup]').onclick = () => { if (albUp) { toast(L('올리는 중이에요. 끝나면 다시 눌러 주세요.', 'Upload in progress')); return; } f.value = ''; f.click(); };
  f.onchange = () => { const files = Array.from(f.files || []); if (files.length) uploadAlbum(files); };
  const ed = $('#hd [data-aed]'); if (ed) ed.onclick = () => { albEdit = !albEdit; vAlbum(); };
  $$('.ati', v).forEach(im => im.onclick = () => { if (!albEdit) viewer(im.dataset.img); });
  $$('[data-adel]', v).forEach(b => b.onclick = async e => {
    e.stopPropagation();
    if (!(await ask(L('이 사진을 지울까요?', 'Delete this photo?'), L('구글 드라이브에서도 휴지통으로 가요.', 'It also moves to the Drive trash.'), L('지우기', 'Delete'), true))) return;
    try { S.grp = (await api('alb_del', { id: b.dataset.adel })).grp; saveCache(); vAlbum(); } catch (err) { toast(err.message, true); }
  });
  seeAlbum();
}
// 원본에 가깝게: 9MB 이하 JPG · PNG · WebP는 그대로, 그 밖(큰 사진 · HEIC 등)은 긴 쪽 3200px JPG로
function fileData(file) {
  if (/^image\/(jpeg|png|webp)$/.test(file.type) && file.size <= 9 * 1024 * 1024)
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  return resize(file, 3200);
}
async function uploadAlbum(files) {
  albUp = { total: files.length, done: 0, fail: 0 };
  const redraw = () => { if (S.tab === 'album') vAlbum(); };
  redraw();
  let next = 0;
  const work = async () => {
    while (next < files.length) {
      const file = files[next++];
      try { const img = await fileData(file); const r = await api('alb_add', { img, fn: file.name || '' }, { timeout: 180000 }); S.grp = r.grp; }
      catch (e) { albUp.fail++; }
      albUp.done++; redraw();
    }
  };
  await Promise.all([work(), work()]);   // 두 장씩 동시에
  const { total, fail } = albUp; albUp = null;
  saveCache(); redraw(); updateBadges();
  toast(fail ? L(`${total - fail}장 올림 · ${fail}장 실패`, `${total - fail} uploaded, ${fail} failed`) : L(`사진 ${total}장을 올렸어요`, `Uploaded ${total} photos`), !!fail);
}
/* ───────── 릴레이 금식 (하루 오전 · 오후) ───────── */
function fastInfo() { return S.grp && S.grp.fast; }
function myFast() { const f = fastInfo(); return f ? f.list.filter(x => x.n === me()) : []; }
function fastCard() {
  const f = fastInfo(); if (!f || !f.days.length) return '';
  const today = dkey(new Date()); if (today > f.days[f.days.length - 1]) return '';
  const total = f.days.length * f.slots.length, filled = new Set(f.list.map(x => x.d + x.s)).size;
  const mine = myFast().sort((a, b) => (a.d + a.s).localeCompare(b.d + b.s));
  const sn = k => (f.slots.find(x => x.k === k) || {}).n || k;
  return `<button class="card fastc" data-fast><span class="fi">🙏</span><div class="ft"><b>${L('릴레이 금식', 'Relay fast')} · ${fmtMD(f.days[0])} – ${fmtMD(f.days[f.days.length - 1])}</b>
    <span>${mine.length ? L(`내 금식: ${mine.map(x => fmtMD(x.d) + ' ' + sn(x.s)).join(', ')}`, `Mine: ${mine.map(x => fmtMD(x.d) + ' ' + sn(x.s)).join(', ')}`) : L('아직 신청하지 않았어요 · 눌러서 신청', 'Tap to sign up')}</span></div>
    <span class="fp"><b>${filled}</b>/${total}</span></button>`;
}
function vFast() {
  header(L('릴레이 금식', 'Relay fast'), '', toMore);
  const v = $('#view'), f = fastInfo();
  if (!f) { v.innerHTML = `<div class="empty"><span class="spin"></span></div>`; if (!vFast.ask) { vFast.ask = 1; S.vers.g = 0; sync(); } return; }
  const total = f.days.length * f.slots.length, filled = new Set(f.list.map(x => x.d + x.s)).size, today = dkey(new Date());
  const keep = v.scrollTop, same = v._fast; v._fast = true;
  v.innerHTML = `<div class="wrap fast">
    <div class="card fsum"><div><b>${filled}<small>/${total}</small></b><span>${L('채운 시간', 'Slots filled')}</span></div><div><b>${new Set(f.list.map(x => x.n)).size}<small>${L('명', '')}</small></b><span>${L('참여', 'People')}</span></div><div><b>${myFast().length}</b><span>${L('내 신청', 'Mine')}</span></div></div>
    <p class="fhint">${L('하고 싶은 시간을 눌러 신청하세요. 한 시간에 여러 명이 함께해도 돼요.', 'Tap a slot to join. Several people can share a slot.')}</p>
    ${f.days.map(d => `<div class="fday${d === today ? ' today' : ''}${d < today ? ' past' : ''}"><h3>${esc(fmtMD(d))}${d === today ? `<em>${L('오늘', 'Today')}</em>` : ''}</h3>
      ${f.slots.map(sl => { const who = f.list.filter(x => x.d === d && x.s === sl.k).map(x => x.n), mine = who.includes(me());
        return `<div class="fslot${mine ? ' mine' : ''}${who.length ? '' : ' empty'}"><div class="fl"><b>${esc(sl.n)}</b><span>${esc(sl.d)}</span></div>
          <div class="fw">${who.length ? who.map(n => `<span class="fn${n === me() ? ' me' : ''}">${avatar(n, 'xs')}${esc(n)}${isAdmin() && n !== me() ? `<button data-rm="${esc(n)}" data-d="${d}" data-s="${sl.k}" aria-label="${L('빼기', 'Remove')}">${ic('x')}</button>` : ''}</span>`).join('') : `<span class="none">${L('아직 없음', 'Open')}</span>`}</div>
          ${d < today ? '' : `<button class="btn ${mine ? 'sec' : 'pri'} sm" data-tg="${d}|${sl.k}|${mine ? 0 : 1}">${mine ? L('취소', 'Cancel') : L('신청', 'Join')}</button>`}</div>`; }).join('')}</div>`).join('')}
    <div style="height:60px"></div></div>`;
  v.scrollTop = same ? keep : 0;
  // 누르자마자 화면에 반영하고, 서버 저장은 뒤에서 (실패하면 되돌림)
  const run = async (b, body, msg) => {
    const who = body.who || me(), before = f.list.slice();
    f.list = body.on ? (f.list.some(x => x.d === body.d && x.s === body.s && x.n === who) ? f.list : f.list.concat([{ d: body.d, s: body.s, n: who }]))
      : f.list.filter(x => !(x.d === body.d && x.s === body.s && x.n === who));
    vFast(); if (msg) toast(msg);
    try { S.grp = (await api('fast_set', body)).grp; saveCache(); if (S.tab === 'fast') vFast(); }
    catch (e) { f.list = before; if (S.tab === 'fast') vFast(); toast(e.message, true); }
  };
  $$('[data-tg]', v).forEach(b => b.onclick = () => { const [d, k, on] = b.dataset.tg.split('|'); const sl = f.slots.find(x => x.k === k); run(b, { d, s: k, on: on === '1' ? 1 : 0 }, on === '1' ? L(`${fmtMD(d)} ${sl.n} 금식을 신청했어요 🙏`, 'Signed up 🙏') : L('신청을 취소했어요', 'Cancelled')); });
  $$('[data-rm]', v).forEach(b => b.onclick = async () => { if (!(await ask(L(`${b.dataset.rm} 님 신청을 뺄까요?`, `Remove ${b.dataset.rm}?`), '', L('빼기', 'Remove'), true))) return; run(b, { d: b.dataset.d, s: b.dataset.s, on: 0, who: b.dataset.rm }); });
}
/* ───────── 일정 달력 (한 달) ───────── */
const CALK = 'os.cal';
function calHtml(ev, days, today) {
  const open = store.get(CALK, true) !== false;
  if (!open) return `<button class="calbar" data-calt>${ic('cal')}<span>${L('달력 보기', 'Show calendar')}</span>${ic('down')}</button>`;
  const ym = S.calM || S.day.slice(0, 7), [y, m] = ym.split('-').map(Number);
  const first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate(), lead = first.getDay();
  const cnt = {}; ev.forEach(e => { cnt[e.d] = (cnt[e.d] || 0) + 1; });
  const rd = retreatDays(), f = S.grp && S.grp.fast, fd = f ? f.days : [], p2 = x => String(x).padStart(2, '0');
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span></span>';
  for (let d = 1; d <= n; d++) {
    const k = `${y}-${p2(m)}-${p2(d)}`, c = cnt[k] || 0, wd = (lead + d - 1) % 7;
    cells += `<button data-cd="${k}" class="${k === S.day ? 'on ' : ''}${k === today ? 'td ' : ''}${rd.includes(k) ? 'rt ' : ''}${wd === 0 ? 'sun ' : ''}${c ? 'has' : ''}"><b>${d}</b>${fd.includes(k) ? '<i class="fs">🙏</i>' : ''}<em>${c ? '<s></s>'.repeat(Math.min(c, 3)) : ''}</em></button>`;
  }
  return `<div class="card cal"><div class="calh"><button data-cm="-1" aria-label="${L('이전 달', 'Previous month')}">${ic('back')}</button>
    <b>${S.lang === 'en' ? first.toLocaleString('en', { month: 'long', year: 'numeric' }) : `${y}년 ${m}월`}</b>
    <button data-cm="1" class="nx" aria-label="${L('다음 달', 'Next month')}">${ic('back')}</button><button class="calx" data-calt aria-label="${L('달력 접기', 'Hide calendar')}">${ic('up')}</button></div>
    <div class="calw">${WD[S.lang].map((w, i) => `<span class="${i === 0 ? 'sun' : ''}">${w}</span>`).join('')}</div>
    <div class="calg">${cells}</div>
    <div class="call">${rd.length ? `<span><i class="clk rt"></i>${L('수련회', 'Retreat')}</span>` : ''}<span><i class="clk dot"></i>${L('일정 있음', 'Has items')}</span>${fd.length ? `<span>🙏 ${L('릴레이 금식', 'Relay fast')}</span>` : ''}</div></div>`;
}
function wireCal(v) {
  $$('[data-calt]', v).forEach(b => b.onclick = () => { store.set(CALK, store.get(CALK, true) === false); vSched(); });
  $$('[data-cm]', v).forEach(b => b.onclick = () => {
    const [y, m] = (S.calM || S.day.slice(0, 7)).split('-').map(Number), d = new Date(y, m - 1 + Number(b.dataset.cm), 1);
    S.calM = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; vSched();
  });
  $$('[data-cd]', v).forEach(b => b.onclick = () => { S.day = b.dataset.cd; S.dayFree = true; S.calM = S.day.slice(0, 7); vSched(); });
}
function vSched() {
  header(L('일정', 'Schedule'), trBtn());
  const v = $('#view');
  const ev = (S.meta && S.meta.sched) || [];
  if (!S.meta) { v.innerHTML = `<div class="empty"><span class="spin"></span></div>`; return; }
  if (!ev.length) {
    v.innerHTML = `<div class="wrap"><div class="empty">${ic('cal')}<div>${canPlan() ? L('아직 일정이 없어요.', 'No schedule yet.') : L('아직 일정이 없어요.<br>진행팀이 올리면 여기 보여요.', 'No schedule yet.')}</div>${canPlan() ? `<div style="margin-top:14px"><button class="btn sec sm" data-new>${ic('plus')} ${L('일정 추가', 'Add item')}</button></div>` : ''}</div></div>`;
    const nb = $('[data-new]', v); if (nb) nb.onclick = () => openEvent(null);
    return;
  }
  const days = Array.from(new Set(ev.map(e => e.d))).sort();
  const today = dkey(new Date());
  if (!S.day || (!days.includes(S.day) && !S.dayFree)) S.day = days.includes(today) ? today : (days.find(d => d > today) || days[0]);
  const rd = retreatDays();
  const now = Date.now();
  const list = ev.filter(e => e.d === S.day);
  const at = (e, hm) => hm ? new Date(`${e.d}T${hm}:00`).getTime() : 0;
  let nextFound = false;
  const items = list.map(e => {
    const s = at(e, e.s), en = at(e, e.e) || (s ? s + 60 * 60000 : 0);
    let st = '';
    if (s && now >= en) st = 'past';
    else if (s && now >= s && now < en) st = 'now';
    else if (s && now < s && !nextFound) { st = 'next'; nextFound = true; }
    const tag = st === 'now' ? `<span class="tag">${L('지금', 'NOW')}</span>` : st === 'next' ? `<span class="tag">${L('다음', 'NEXT')}</span>` : '';
    return `<div class="ev ${st}${canPlan() ? ' ed' : ''}" data-k="${e.k}"><div class="tc"><b class="num">${esc(e.s || '')}</b><span class="num">${esc(e.e || '')}</span></div>
      <div class="bx">${tag}<h3>${esc(trPlain(e.ti))}</h3>
      <div class="mt">${e.pl ? `<span>${ic('pin')}${esc(e.pl)}</span>` : ''}${e.tm ? `<span>${ic('team')}${esc(e.tm)}</span>` : ''}${e.al ? `<span>${ic('bell')}${L(`${e.al}분 전 알림`, `${e.al} min reminder`)}</span>` : ''}</div>
      ${e.me ? `<div class="me">${esc(trPlain(e.me))}</div>` : ''}</div></div>`;
  }).join('');
  const emptyDay = !list.length ? `<div class="empty sm">${ic('cal')}<div>${L(`${fmtMD(S.day)} · 일정이 없어요`, `Nothing on ${fmtMD(S.day)}`)}</div></div>` : '';
  v.innerHTML = `<div class="wrap">${calHtml(ev, days, today)}<div class="days" id="days">${days.map(d => {
    const i = rd.indexOf(d);
    const sub = i >= 0 ? L(`${i + 1}일차`, `Day ${i + 1}`) : d === today ? L('오늘', 'Today') : rd.length && d > rd[rd.length - 1] ? L('정리', 'Wrap-up') : L('준비', 'Prep');
    return `<button data-d="${d}" class="${d === S.day ? 'on' : ''}"><b>${fmtMD(d)}</b><span>${sub}</span></button>`;
  }).join('')}</div><div class="tl">${items}${emptyDay}</div>${canPlan() ? `<div class="ed-hint">${L('일정을 누르면 고칠 수 있어요 · 오른쪽 아래 +로 추가', 'Tap an item to edit · + to add')}</div>` : ''}<div style="height:80px"></div></div>`;
  $$('#days button', v).forEach(b => b.onclick = () => { S.day = b.dataset.d; S.dayFree = false; S.calM = ''; vSched(); });
  wireCal(v);
  if (canPlan()) $$('.ev[data-k]', v).forEach(el => el.onclick = () => openEvent(Number(el.dataset.k)));
  const on = $('#days .on', v); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  const cur = $('.ev.now, .ev.next', v); if (cur && S.day === today) setTimeout(() => cur.scrollIntoView({ block: 'center' }), 50);
}

/* ───────── 일정 넣기 · 고치기 (관리자 · 진행팀) ───────── */
function openEvent(k) {
  if (!canPlan()) return;
  const list = (S.meta && S.meta.sched) || [];
  const e = k ? list.find(x => x.k === k) : null;
  if (k && !e) { toast(L('일정을 찾을 수 없어요', 'Item not found'), true); return; }
  const ed = { d: e ? e.d : (S.day || retreatDays()[0] || dkey(new Date())), s: e ? e.s : '', en: e ? e.e : '', tm: new Set(e ? tok(e.tm) : []), al: e ? e.al : 0 };
  const days = Array.from(new Set(retreatDays().concat(list.map(x => x.d)))).sort();
  const tms = teams();
  const ALS = [0, 10, 15, 30, 60];
  const body = `
    <label class="lbl">${L('날짜', 'Date')}</label>
    <div class="pick" id="vD" style="margin-bottom:8px">${days.map(d => `<button data-d="${d}" class="${ed.d === d ? 'on' : ''}">${fmtMD(d)}</button>`).join('')}</div>
    <input class="inp" type="date" id="vDt" value="${ed.d}">
    <label class="lbl">${L('시간 (시작 · 끝)', 'Time (start · end)')}</label>
    <div class="two"><input class="inp" type="time" id="vS" value="${ed.s}" step="300" aria-label="${L('시작', 'Start')}"><input class="inp" type="time" id="vE" value="${ed.en}" step="300" aria-label="${L('끝', 'End')}"></div>
    <label class="lbl">${L('프로그램', 'Program')}</label>
    <input class="inp" id="vTi" maxlength="200" placeholder="${L('예: 개회 예배', 'e.g. Opening service')}" value="${esc(e ? e.ti : '')}">
    <label class="lbl">${L('장소', 'Place')}</label>
    <input class="inp" id="vPl" maxlength="100" placeholder="${L('예: 본당', 'e.g. Main sanctuary')}" value="${esc(e ? e.pl : '')}">
    <label class="lbl">${L('담당 (알림 받을 팀)', 'Team (gets the reminder)')}</label>
    <div class="pick" id="vTm"><button class="t${ed.tm.has('전체') ? ' on' : ''}" data-v="전체">${L('전체', 'Everyone')}</button>${tms.map(x => `<button class="t${ed.tm.has(x) ? ' on' : ''}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <label class="lbl">${L('메모', 'Notes')}</label>
    <textarea class="inp" id="vMe" rows="2" placeholder="${L('준비물 · 순서 등 (선택)', 'Optional')}">${esc(e ? e.me : '')}</textarea>
    <label class="lbl">${L('미리 알림', 'Reminder')}</label>
    <div class="pick" id="vAl">${ALS.map(a => `<button data-a="${a}" class="${ed.al === a ? 'on' : ''}">${a ? L(`${a}분 전`, `${a} min`) : L('없음', 'None')}</button>`).join('')}</div>`;
  const foot = `${e ? `<button class="btn danger" data-del style="flex:0 0 auto;width:52px;padding:0" aria-label="${L('삭제', 'Delete')}">${ic('trash')}</button>` : ''}<button class="btn pri" data-save>${e ? L('저장', 'Save') : L('추가', 'Add')}</button>`;
  const pn = openSheet({ title: e ? L('일정 고치기', 'Edit item') : L('새 일정', 'New item'), body, foot });
  $$('#vD button', pn).forEach(b => b.onclick = () => { ed.d = b.dataset.d; $('#vDt', pn).value = ed.d; $$('#vD button', pn).forEach(x => x.classList.toggle('on', x === b)); });
  $('#vDt', pn).onchange = ev => { ed.d = ev.target.value; $$('#vD button', pn).forEach(x => x.classList.toggle('on', x.dataset.d === ed.d)); };
  $$('#vTm button', pn).forEach(b => b.onclick = () => { const v = b.dataset.v; if (ed.tm.has(v)) ed.tm.delete(v); else ed.tm.add(v); b.classList.toggle('on', ed.tm.has(v)); });
  $$('#vAl button', pn).forEach(b => b.onclick = () => { ed.al = Number(b.dataset.a); $$('#vAl button', pn).forEach(x => x.classList.toggle('on', x === b)); });
  if (!e) setTimeout(() => $('#vTi', pn) && $('#vTi', pn).focus(), 320);
  $('[data-save]', pn).onclick = async ev => {
    const btn = ev.currentTarget;
    const ti = $('#vTi', pn).value.trim();
    if (!ed.d) { toast(L('날짜를 골라 주세요', 'Pick a date'), true); return; }
    if (!ti) { toast(L('프로그램 이름을 적어 주세요', 'Enter a program name'), true); $('#vTi', pn).focus(); return; }
    const data = { k: e ? e.k : 0, was: e ? e.ti : '', d: ed.d, s: $('#vS', pn).value, e: $('#vE', pn).value, ti, pl: $('#vPl', pn).value.trim(), tm: Array.from(ed.tm).join(', '), me: $('#vMe', pn).value.trim(), al: ed.al };
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const r = await api('sched_save', { ev: data });
      S.meta.sched = r.sched; S.day = ed.d; saveCache();
      closeSheet(); renderView(false); sync();
      toast(e ? L('저장했어요', 'Saved') : L('일정을 추가했어요', 'Added'));
    } catch (err) { toast(err.message, true); btn.disabled = false; btn.textContent = e ? L('저장', 'Save') : L('추가', 'Add'); }
  };
  const del = $('[data-del]', pn);
  if (del) del.onclick = async () => {
    closeSheet();
    await new Promise(r => setTimeout(r, 280));
    if (!(await ask(L('일정을 삭제할까요?', 'Delete this item?'), e.ti, L('삭제', 'Delete'), true))) return;
    try { const r = await api('sched_del', { k: e.k, was: e.ti }); S.meta.sched = r.sched; saveCache(); renderView(false); sync(); toast(L('삭제했어요', 'Deleted')); }
    catch (err) { toast(err.message, true); }
  };
}

/* ───────── 안내책자 (앱 안에서 바로 보기 · 폰에 저장) ───────── */
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'vendor/pdf.min.js';
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; res(window.pdfjsLib); };
    s.onerror = () => rej(new Error(L('보기 도구를 불러오지 못했어요', 'Could not load the viewer')));
    document.head.appendChild(s);
  });
}
const BOOK_CACHE = 'os-book';
async function bookCached(key) {
  try { const c = await caches.open(BOOK_CACHE); const r = await c.match(new Request('./__book/' + key)); return r ? await r.arrayBuffer() : null; } catch (e) { return null; }
}
async function bookStore(key, id, bytes, mime) {
  try {
    const c = await caches.open(BOOK_CACHE);
    for (const k of await c.keys()) if (k.url.includes('/__book/' + id + '-')) await c.delete(k);
    await c.put(new Request('./__book/' + key), new Response(bytes, { headers: { 'content-type': mime || 'application/pdf' } }));
  } catch (e) {}
}
// 서버가 드라이브 파일을 조각으로 보내 주는 것을 받아 폰에 저장 (안내책자 · 회의록 첨부 공통)
async function fetchDoc(act, params, tag, prog) {
  let meta;
  const last = store.get('os.doc.' + tag, null);
  try { meta = await api(act, Object.assign({ meta: true }, params), { timeout: 60000 }); }
  catch (e) {
    const buf = last && await bookCached(last.key);
    if (buf) return { buf, key: last.key, mime: last.mime, name: last.name };
    throw e;
  }
  if (meta.ext) return { ext: true, u: meta.u };
  const key = meta.id + '-' + meta.mod, info = { key, mime: meta.mime || 'application/pdf', name: meta.name || '' };
  const hit = await bookCached(key);
  if (hit) { store.set('os.doc.' + tag, info); return Object.assign({ buf: hit }, info); }
  const out = new Uint8Array(meta.size);
  let off = 0;
  for (let p = 0; p < meta.parts; p++) {
    const r = await api(act, Object.assign({ part: p }, params), { timeout: 120000 });
    const bin = atob(r.data || '');
    for (let j = 0; j < bin.length; j++) out[off + j] = bin.charCodeAt(j);
    off += bin.length;
    if (prog) prog((p + 1) / meta.parts);
  }
  await bookStore(key, meta.id, out, info.mime);
  store.set('os.doc.' + tag, info);
  return Object.assign({ buf: out.buffer }, info);
}
function getBook(i, prog) { return fetchDoc('book', { i }, 'b' + i, prog); }
/* 안내책자 NEW: 새 판이 올라오면 한 번 열어 볼 때까지 탭에 NEW 표시 */
const BKS = 'os.bookseen';
let bookSeen = store.get(BKS, {}) || {}, bookNow = {}, bookChk = 0, bookSig = '';
async function checkBooks(force) {
  const books = (S.app && S.app.books) || [];
  if (!S.auth || !books.length || (!force && Date.now() - bookChk < 10 * 60000)) return;
  bookChk = Date.now();
  for (let i = 0; i < books.length; i++) {
    try {
      const m = await api('book', { i, meta: true }, { timeout: 60000 });
      bookNow[books[i].u] = m.ext ? 'ext' : m.id + '-' + m.mod;
    } catch (e) {}
  }
  updateBadges();
  if (S.tab === 'book' && $('#bk')) $$('#bk button').forEach(b => { const x = books[Number(b.dataset.i)]; b.classList.toggle('nw', !!x && bookNew(x.u)); });
}
function bookNew(u) { return !!bookNow[u] && bookSeen[u] !== bookNow[u]; }
function newBooks() { return ((S.app && S.app.books) || []).filter(b => bookNew(b.u)).length; }
function markBookSeen(u, key) {
  bookNow[u] = key; bookSeen[u] = key; store.set(BKS, bookSeen);
  updateBadges();
  const x = $(`#bk button[data-i="${bookIdx}"]`); if (x) x.classList.remove('nw');
}
let bookIdx = 0, bookKey = '';
function vBook(fresh) {
  const hasBook = ((S.app && S.app.books) || []).length > 0;
  header(L('안내책자', 'Guide'), hasBook ? `<button class="btn sec sm" data-bdl>${ic('down')} ${L('다운로드', 'Download')}</button>` : '');
  const dl = $('#hd [data-bdl]'); if (dl) dl.onclick = () => downloadBook(bookIdx, dl);
  const v = $('#view');
  const books = (S.app && S.app.books) || [];
  if (!books.length) {
    bookKey = '';
    v.innerHTML = `<div class="wrap"><div class="empty">${ic('book')}<div>${L('아직 안내책자가 올라오지 않았어요.', 'The guidebook isn’t posted yet.')}</div>
      ${isAdmin() ? `<div style="margin-top:10px;font-size:13.5px;line-height:1.6">${L('관리 시트 「설정」 탭의 <b>안내책자</b> 칸에 구글 드라이브 PDF 링크를 넣으면 여기 바로 보여요.', 'Paste a Google Drive PDF link in the 안내책자 row of the settings sheet.')}</div>` : ''}</div></div>`;
    return;
  }
  if (bookIdx >= books.length) bookIdx = 0;
  const b = books[bookIdx], want = bookIdx + '|' + b.u;
  if (!fresh && bookKey === want && $('.bk-box', v)) return;
  bookKey = want;
  v.innerHTML = `<div class="bk">
    ${books.length > 1 ? `<div class="fchips" id="bk">${books.map((x, i) => `<button data-i="${i}" class="${i === bookIdx ? 'on' : ''}${bookNew(x.u) ? ' nw' : ''}">${esc(x.n)}</button>`).join('')}</div>` : ''}
    <div class="bk-box pager"><div class="dv-h bk-top"><button data-close aria-label="${L('작게 보기', 'Exit full screen')}">${ic('x')}</button><b>${esc(b.n)}</b></div>
      <div class="bk-scroll"><div class="bk-pages"></div></div>
      <div class="bk-load"><span class="spin"></span><div class="bk-msg">${L('안내책자 여는 중…', 'Opening…')}</div><div class="bk-bar"><i></i></div></div>
      <div class="bk-ui" hidden><button data-prev aria-label="${L('앞 쪽', 'Previous page')}">${ic('back')}</button><span class="bk-pn">1 / 1</span><button data-next class="nx" aria-label="${L('다음 쪽', 'Next page')}">${ic('back')}</button>
        <button data-z="-1" aria-label="${L('작게', 'Zoom out')}">${ic('minus')}</button><button data-z="1" aria-label="${L('크게', 'Zoom in')}">${ic('plus')}</button></div>
    </div></div>`;
  $$('#bk button', v).forEach(x => x.onclick = () => { bookIdx = Number(x.dataset.i); vBook(true); });
  const box = $('.bk-box', v);
  $('[data-close]', box).onclick = () => bookFs(box, false);
  fitBook();
  openBook(box, bookIdx, want);
}
// 안내책자 전체 화면: 들어가면 바로 전체 화면 · ✕ 나 뒤로 가기로 작게
function bookFs(box, on) {
  box.classList.toggle('fs', on);
  const fs = $('[data-fs]', box); if (fs) fs.innerHTML = ic(on ? 'shrink' : 'expand');
  if (on) {
    if (!(history.state && history.state.bk)) history.pushState({ bk: 1 }, '', location.hash || '#');
    const el = document.documentElement;
    if (!IOS && el.requestFullscreen && !document.fullscreenElement) { try { const p = el.requestFullscreen({ navigationUI: 'hide' }); if (p) p.catch(() => {}); } catch (e) {} }
  } else {
    if (history.state && history.state.bk) { box._noPop = 1; history.back(); }
    if (document.fullscreenElement && document.exitFullscreen) { try { document.exitFullscreen().catch(() => {}); } catch (e) {} }
    requestAnimationFrame(fitBook);
  }
}
addEventListener('popstate', () => {
  const box = $('#view .bk-box');
  if (!box) return;
  if (box._noPop) { box._noPop = 0; return; }
  if (box.classList.contains('fs')) bookFs(box, false);
});
function fitBook() {
  const box = $('.bk-box'); if (!box || box.classList.contains('fs')) return;
  const tabs = $('#tabs').getBoundingClientRect();
  const bottom = WIDE() ? window.innerHeight : tabs.top;
  box.style.height = Math.max(320, bottom - box.getBoundingClientRect().top - 10) + 'px';
}
let bookConv = '';
async function convertBook(i, key, doc, got, box) {
  if (bookConv === key) return;
  bookConv = key;
  const N = doc.numPages, have = new Set(got || []);
  let chip = null;
  const show = t => { if (!box.isConnected) return; if (!chip) { chip = document.createElement('div'); chip.className = 'bk-conv'; box.appendChild(chip); } chip.textContent = t; };
  try {
    const p1 = await doc.getPage(1), v1 = p1.getViewport({ scale: 1 }), ratio = v1.width / v1.height;
    for (let p = 1; p <= N; p++) {
      if (have.has(p)) continue;
      show(L(`다른 스텝용으로 그림 만드는 중 ${p}/${N}`, `Preparing fast view ${p}/${N}`));
      const page = await doc.getPage(p), vp0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: 1600 / vp0.width });
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
      await page.render({ canvasContext: g, viewport: vp }).promise;
      const img = cv.toDataURL('image/jpeg', 0.84); cv.width = cv.height = 0;
      await api('book_pg', { i, key, n: N, p, r: ratio, img }, { timeout: 120000 });
    }
    show(L('✓ 다른 스텝은 이제 빠르게 볼 수 있어요', '✓ Fast view ready for everyone'));
    setTimeout(() => chip && chip.remove(), 5000);
  } catch (e) {
    bookConv = '';
    if (chip) chip.remove();
    if (e && e.code !== 'stale') toast(L('책자 그림을 만들다 멈췄어요. 다시 열면 이어서 해요.', 'Paused preparing the fast view. It will resume next time.'), true);
  }
}
function driveIdOf(u) { const m = String(u || '').match(/\/d\/([\w-]{20,})|[?&]id=([\w-]{20,})/); return m ? (m[1] || m[2]) : ''; }
// 안내책자 PDF 저장: 폰은 공유 시트(「파일에 저장」 등), 컴퓨터는 바로 내려받기
async function downloadBook(i, btn) {
  const b = ((S.app && S.app.books) || [])[i]; if (!b) return;
  const label = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  try {
    // 폰에 받아 둔 PDF가 없으면 구글 드라이브에서 바로 내려받기 (큰 파일도 빠름)
    const info = store.get('os.doc.b' + i, null), cached = info && await bookCached(info.key);
    const did = driveIdOf(b.u);
    if (!cached && did) { window.open(`https://drive.google.com/uc?export=download&id=${did}`, '_blank'); return; }
    const r = cached ? Object.assign({ buf: cached }, info) : await getBook(i, p => { btn.innerHTML = `<span class="spin"></span> ${Math.round(p * 100)}%`; });
    if (r.ext) { window.open(b.u, '_blank'); return; }
    let name = (r.name || b.n || 'ONE SPIRIT 2027 안내책자').replace(/[\\/:*?"<>|]+/g, ' ').trim();
    if (!/\.pdf$/i.test(name)) name += '.pdf';
    const blob = new Blob([r.buf], { type: r.mime || 'application/pdf' });
    const file = typeof File === 'function' ? new File([blob], name, { type: blob.type }) : null;
    if (MOBILE && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: b.n }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(L('안내책자를 내려받았어요', 'Guidebook downloaded'));
  } catch (e) { toast(e.message || L('내려받지 못했어요', 'Download failed'), true); }
  finally { btn.disabled = false; btn.innerHTML = label; }
}
async function openBook(box, i, want) {
  const load = $('.bk-load', box), msg = $('.bk-msg', box), bar = $('.bk-bar i', box);
  try {
    // 쪽 그림이 준비돼 있으면 PDF를 받지 않고 그림으로 바로 보여 줌
    let meta = null;
    try { meta = await api('book', { i, meta: true }, { timeout: 60000 }); } catch (e) {}
    if (bookKey !== want || !box.isConnected) return;
    if (meta && meta.pg) {
      markBookSeen(S.app.books[i].u, meta.id + '-' + meta.mod);
      if (load) load.remove();
      pagerInit(box, { numPages: meta.pg.n, imgs: meta.pg.ids }, { width: (meta.pg.r || 0.707) * 1000, height: 1000 });
      return;
    }
    if (meta && meta.size > 8e6) msg.textContent = L(`책자 파일이 커서(${Math.round(meta.size / 1e6)}MB) 처음 한 번은 오래 걸려요…`, `Large file (${Math.round(meta.size / 1e6)}MB), first load takes a while…`);
    const r = await getBook(i, p => { msg.textContent = L(`안내책자 받는 중… ${Math.round(p * 100)}%`, `Downloading… ${Math.round(p * 100)}%`); bar.style.width = Math.round(p * 100) + '%'; });
    if (bookKey !== want || !box.isConnected) return;
    markBookSeen(S.app.books[i].u, r.ext ? 'ext' : r.key);
    if (r.ext) {
      load.remove();
      const b = S.app.books[i];
      $('.bk-scroll', box).innerHTML = `<iframe class="bk-frame" src="${esc(embedUrl(b.u))}" title="${esc(b.n)}" allow="fullscreen"></iframe>`;
      return;
    }
    await showPdf(box, r.buf, () => bookKey === want && box.isConnected, { pager: true });
    // 관리자 · 진행팀 폰에서 한 번: 쪽마다 그림으로 바꿔 올려 두면 다른 스텝은 빠르게 봄
    if ((isAdmin() || canPlan()) && box._doc && !box._doc.imgs) convertBook(i, r.key, box._doc, (meta && meta.pgPart && meta.pgPart.got) || [], box);
  } catch (e) {
    if (!box.isConnected) return;
    load.innerHTML = `<div class="bk-msg">${esc(e.message || String(e))}</div><button class="btn sec sm" style="margin-top:12px">${L('다시 시도', 'Retry')}</button>`;
    $('button', load).onclick = () => vBook(true);
  }
}
// PDF를 페이지 그림으로 (보이는 곳만 그림) · 확대 · 전체 화면
async function showPdf(box, buf, alive, opt) {
  opt = opt || {};
  const load = $('.bk-load', box), msg = $('.bk-msg', box);
  if (msg) msg.textContent = L('페이지 준비 중…', 'Preparing pages…');
  const lib = await loadPdfJs();
  const doc = await lib.getDocument({ data: new Uint8Array(buf.slice ? buf.slice(0) : buf) }).promise;
  if (!alive()) return;
  const first = await doc.getPage(1), vp = first.getViewport({ scale: 1 });
  if (opt.pager) { if (load) load.remove(); pagerInit(box, doc, vp); return; }
  const pages = $('.bk-pages', box);
  pages.innerHTML = Array.from({ length: doc.numPages }, (_, k) => `<div class="pg" data-p="${k + 1}" style="aspect-ratio:${vp.width}/${vp.height}"><span>${k + 1}</span></div>`).join('');
  if (load) load.remove();
  const ui = viewerUi(box, opt);
  const pn = $('.bk-pn', ui), scroller = $('.bk-scroll', box);
  // 넓은 화면(펼친 듀오 · 가로)에서는 처음부터 한 쪽이 다 보이게
  const autoFit = () => {
    if (!box.isConnected) return;
    const fp = Math.min(1, fitPageZ(box)), z = box._z || 1;
    if (z >= 1 && scroller.clientWidth > scroller.clientHeight * 0.9) setZoom(box, fp);
    else if (z < 1 && Math.abs(z - fp) > 0.01) setZoom(box, fp);
  };
  requestAnimationFrame(autoFit);
  if (!box._ro) { let tm; box._ro = new ResizeObserver(() => { clearTimeout(tm); tm = setTimeout(autoFit, 150); }); box._ro.observe(scroller); }
  pn.textContent = `1 / ${doc.numPages}`;
  if (box._obs) box._obs.disconnect();
  const done = new Set();
  box._obs = new IntersectionObserver(ents => ents.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target, p = Number(el.dataset.p);
    if (done.has(p)) return;
    done.add(p);
    renderPage(doc, p, el).catch(() => done.delete(p));
  }), { root: scroller, rootMargin: '1200px 0px' });
  $$('.pg', pages).forEach(el => box._obs.observe(el));
  scroller.onscroll = () => {
    const h = pages.firstElementChild ? pages.firstElementChild.getBoundingClientRect().height + 8 : 1;
    pn.textContent = `${Math.min(doc.numPages, Math.floor((scroller.scrollTop + scroller.clientHeight / 3) / h) + 1)} / ${doc.numPages}`;
  };
}
function viewerUi(box, opt) {
  const ui = $('.bk-ui', box); ui.hidden = false;
  box._z = 1;
  $$('[data-z]', ui).forEach(btn => btn.onclick = () => setZoom(box, box._z + Number(btn.dataset.z) * 0.5));
  const fs = $('[data-fs]', ui);
  if (fs) fs.onclick = () => bookFs(box, !box.classList.contains('fs'));
  // 맞추기: 폭에 맞춤 ↔ 한 쪽이 화면에 다 보이게
  const fit = $('[data-fit]', ui);
  if (fit) fit.onclick = () => {
    const fp = fitPageZ(box), z = box._z || 1;
    const to = Math.abs(z - fp) < 0.02 ? 1 : fp;
    const sc = $('.bk-scroll', box), pg = $('.pg', box);
    const top = pg ? Math.floor(sc.scrollTop / (pg.getBoundingClientRect().height + 8)) : 0;
    setZoom(box, to);
    const pg2 = $$('.pg', box)[top]; if (pg2) sc.scrollTop = pg2.offsetTop - 8;
    sc.scrollLeft = 0;
    fit.innerHTML = ic(to < 1 ? 'expand' : 'shrink');
  };
  pinchZoom(box);
  return ui;
}
async function renderPage(doc, p, el) {
  if (doc.imgs) {   // 미리 만들어 둔 쪽 그림 (화면 크기에 맞는 크기로 받음)
    const w = Math.min(2400, Math.round(el.clientWidth * Math.min(window.devicePixelRatio || 1, 2) * 1.15)) || 1200;
    if ((el._rw || 0) >= w) return;
    el._rw = w;
    const img = new Image();
    img.alt = L(`${p}쪽`, `Page ${p}`); img.draggable = false; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    img.src = imgUrl(doc.imgs[p - 1], Math.ceil(w / 100) * 100);
    await img.decode().catch(() => {});
    el.innerHTML = ''; el.appendChild(img);
    return;
  }
  const page = await doc.getPage(p);
  const w = Math.min(3200, Math.round(el.clientWidth * Math.min(window.devicePixelRatio || 1, 2) * 1.3)) || 1200;
  el._rw = w;
  const vp0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: w / vp0.width });
  const cv = document.createElement('canvas');
  cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
  await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
  const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.88));
  cv.width = cv.height = 0;
  const img = new Image();
  img.alt = L(`${p}쪽`, `Page ${p}`);
  img.src = URL.createObjectURL(blob);
  img.draggable = false;
  el.innerHTML = '';
  el.appendChild(img);
}
// 한 쪽 전체가 화면 높이에 들어가는 배율 (폭 맞춤 = 1)
function fitPageZ(box) {
  const sc = $('.bk-scroll', box), pg = $('.pg', box);
  if (!sc || !pg) return 1;
  const h1 = pg.getBoundingClientRect().height / (box._z || 1);
  const bottomPad = parseFloat(getComputedStyle($('.bk-pages', box)).paddingBottom) || 0;
  return Math.max(0.3, Math.min(1, (sc.clientHeight - 16 - Math.min(bottomPad, 70)) / (h1 || 1)));
}
/* 안내책자: 책처럼 옆으로 넘기기 (한 쪽씩 · 넓은 화면은 두 쪽씩) */
function pagerInit(box, doc, vp) {
  const N = doc.numPages, ratio = vp.width / vp.height;
  const sc = $('.bk-scroll', box), pages = $('.bk-pages', box), ui = $('.bk-ui', box), pn = $('.bk-pn', ui);
  pages.innerHTML = Array.from({ length: N }, (_, k) => `<div class="sl"><div class="pg" data-p="${k + 1}"><span>${k + 1}</span></div></div>`).join('');
  ui.hidden = false;
  box._z = 1; box._cur = 0;
  const slides = () => $$('.sl', pages);
  const sw = () => sc.clientWidth / (box._per || 1);
  const label = () => { const a = box._cur + 1, b = Math.min(N, a + (box._per || 1) - 1); pn.textContent = `${a === b ? a : a + '–' + b} / ${N}`; };
  const size = (pg, z) => { pg.style.width = Math.round(box._pw * z) + 'px'; pg.style.height = Math.round(box._ph * z) + 'px'; };
  const layout = () => {
    if (!box.isConnected) return;
    const per = sc.clientWidth > sc.clientHeight * 1.15 && N > 1 ? 2 : 1;
    box._per = per;
    const w0 = sc.clientWidth / per - (per > 1 ? 8 : 16), h0 = sc.clientHeight - 72;
    let w = w0, h = w / ratio; if (h > h0) { h = h0; w = h * ratio; }
    box._pw = Math.max(40, w); box._ph = Math.max(40, h);
    box.classList.toggle('two', per > 1);
    if (per > 1) box._cur -= box._cur % 2;
    slides().forEach((s, i) => { s.style.width = sw() + 'px'; size($('.pg', s), i === box._cur ? box._z : 1); });
    sc.scrollLeft = box._cur * sw();
    label();
  };
  box._go = (i, smooth) => {
    const per = box._per || 1;
    i = Math.max(0, Math.min(N - 1, i)); if (per > 1) i -= i % 2;
    if (box._z > 1) pagerZoom(box, 1);
    box._cur = i;
    sc.scrollTo({ left: i * sw(), behavior: smooth ? 'smooth' : 'auto' });
    label();
  };
  let st;
  sc.onscroll = () => { if (box._z > 1) return; clearTimeout(st); st = setTimeout(() => { box._cur = Math.round(sc.scrollLeft / sw()); if ((box._per || 1) > 1) box._cur -= box._cur % 2; label(); }, 60); };
  $('[data-prev]', ui).onclick = () => box._go(box._cur - (box._per || 1), true);
  $('[data-next]', ui).onclick = () => box._go(box._cur + (box._per || 1), true);
  $$('[data-z]', ui).forEach(btn => btn.onclick = () => pagerZoom(box, box._z + Number(btn.dataset.z) * 0.5));
  // 화면 왼쪽 · 오른쪽 끝을 누르면 넘김
  sc.onclick = e => {
    if (box._z > 1) return;
    const r = sc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    if (x < 0.22) box._go(box._cur - (box._per || 1), true);
    else if (x > 0.78) box._go(box._cur + (box._per || 1), true);
  };
  if (!box._kb) { box._kb = e => { if (!box.isConnected) { removeEventListener('keydown', box._kb); return; } if (e.key === 'ArrowLeft') box._go(box._cur - (box._per || 1), true); if (e.key === 'ArrowRight') box._go(box._cur + (box._per || 1), true); }; addEventListener('keydown', box._kb); }
  pinchZoom(box);
  if (box._obs) box._obs.disconnect();
  const done = new Set();
  box._doc = doc; box._done = done;
  box._obs = new IntersectionObserver(ents => ents.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target, p = Number(el.dataset.p);
    if (done.has(p)) return;
    done.add(p);
    renderPage(doc, p, el).catch(() => done.delete(p));
  }), { root: sc, rootMargin: '0px 200%' });
  layout();
  $$('.pg', pages).forEach(el => box._obs.observe(el));
  if (box._ro) box._ro.disconnect();
  let tm; box._ro = new ResizeObserver(() => { clearTimeout(tm); tm = setTimeout(layout, 120); }); box._ro.observe(sc);
}
// 넘기기 화면에서 확대: 보고 있는 쪽만 키우고, 키운 동안은 그 쪽 안에서 움직임
function pagerZoom(box, z, cx, cy) {
  const sc = $('.bk-scroll', box), s = $$('.sl', box)[box._cur]; if (!s) return;
  const pg = $('.pg', s);
  z = Math.max(1, Math.min(4, z));
  const old = box._z || 1; if (Math.abs(z - old) < 0.01) return;
  cx = cx == null ? s.clientWidth / 2 : cx; cy = cy == null ? s.clientHeight / 2 : cy;
  const fx = (s.scrollLeft + cx) / (pg.offsetWidth || 1), fy = (s.scrollTop + cy) / (pg.offsetHeight || 1);
  box._z = z;
  pg.style.width = Math.round(box._pw * z) + 'px'; pg.style.height = Math.round(box._ph * z) + 'px';
  s.classList.toggle('zm', z > 1);
  sc.classList.toggle('lock', z > 1);
  if (z > 1) { s.scrollLeft = fx * pg.offsetWidth - cx; s.scrollTop = fy * pg.offsetHeight - cy; }
  else { s.scrollLeft = 0; s.scrollTop = 0; }
  // 크게 볼 때는 더 선명하게 다시 그림
  clearTimeout(box._rz);
  box._rz = setTimeout(() => {
    const p = Number(pg.dataset.p), need = pg.clientWidth * Math.min(window.devicePixelRatio || 1, 2);
    if (box._doc && (pg._rw || 0) < need * 0.9) renderPage(box._doc, p, pg).catch(() => {});
  }, 350);
}
function setZoom(box, z, cx, cy) {
  if (box.classList.contains('pager')) { pagerZoom(box, z, cx, cy); return; }
  const sc = $('.bk-scroll', box), pages = $('.bk-pages', box);
  z = Math.max(Math.min(1, fitPageZ(box)), Math.min(4, z));
  const old = box._z || 1;
  if (z === old) return;
  cx = cx == null ? sc.clientWidth / 2 : cx; cy = cy == null ? sc.clientHeight / 2 : cy;
  const px = (sc.scrollLeft + cx) / old, py = (sc.scrollTop + cy) / old;
  box._z = z;
  pages.style.width = (z * 100) + '%';
  pages.classList.toggle('sm', z < 1);
  const ft = $('[data-fit]', box); if (ft) ft.innerHTML = ic(z < 1 ? 'expand' : 'shrink');
  sc.scrollLeft = px * z - cx; sc.scrollTop = py * z - cy;
}
function pinchZoom(box) {
  const sc = $('.bk-scroll', box);
  if (sc._pz) return; sc._pz = 1;
  let d0 = 0, z0 = 1, cx = 0, cy = 0, lastTap = 0;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  sc.addEventListener('touchstart', e => {
    if (e.touches.length === 2) {
      d0 = dist(e.touches); z0 = box._z || 1;
      const r = sc.getBoundingClientRect();
      cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - r.left; cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - r.top;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTap < 280) {
        const r = sc.getBoundingClientRect();
        setZoom(box, (box._z || 1) > 1 ? 1 : 2, e.touches[0].clientX - r.left, e.touches[0].clientY - r.top);
        e.preventDefault(); lastTap = 0; return;
      }
      lastTap = now;
    }
  }, { passive: false });
  sc.addEventListener('touchmove', e => {
    if (e.touches.length === 2 && d0) { e.preventDefault(); setZoom(box, z0 * dist(e.touches) / d0, cx, cy); }
  }, { passive: false });
  sc.addEventListener('touchend', e => { if (e.touches.length < 2) d0 = 0; });
  sc.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); const r = sc.getBoundingClientRect(); setZoom(box, (box._z || 1) * (e.deltaY < 0 ? 1.1 : 0.9), e.clientX - r.left, e.clientY - r.top); } }, { passive: false });
}
function embedUrl(u) {
  const m = u.match(/canva\.com\/design\/([\w-]+)\/([\w-]+)/);
  if (m) return `https://www.canva.com/design/${m[1]}/${m[2]}/view?embed`;
  return u;
}

/* ───────── 자료: 회의록 · 안내책자 ───────── */
// 새 회의록 표시: 마지막으로 목록을 본 뒤에 다른 사람이 올린 것
function seenNotesInit() { if (S.read.__n == null) { S.read.__n = Math.max(0, ...S.notes.map(n => n.c || 0)); store.set(LS.read, S.read); } }
function newNotes() { const t = S.read.__n || 0; return (S.notes || []).filter(n => n.c > t && n.by !== me()); }
function markNotesSeen() {
  const mx = Math.max(S.read.__n || 0, ...(S.notes || []).map(n => n.c || 0));
  if (mx !== S.read.__n) { S.read.__n = mx; store.set(LS.read, S.read); updateBadges(); }
}
function noteDay(k) { if (!k) return { d: '', w: '', m: '' }; const d = parseKey(k); return { d: d.getDate(), w: WD[S.lang][d.getDay()], m: L(`${d.getFullYear()}년 ${d.getMonth() + 1}월`, d.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })) }; }
function noteSnippet(x) { return noteText(x).replace(/^\s*(#+|[-•*]|\d+[.)])\s+/gm, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 140); }
function teamLabel(tms) { return !tms || !tms.length || tms.some(t => ALL.test(t)) ? '' : tms.join(' · '); }
function vNotes() {
  header(L('회의록', 'Minutes'), trBtn());
  const v = $('#view');
  if (!S.meta) { v.innerHTML = `<div class="empty"><span class="spin"></span></div>`; return; }
  const all = S.notes || [];
  if (!all.length) {
    v.innerHTML = `<div class="wrap"><div class="empty">${ic('note')}<div>${L('아직 회의록이 없어요.', 'No meeting minutes yet.')}</div>${canNote() ? `<div style="margin-top:14px"><button class="btn sec sm" data-new>${ic('plus')} ${L('회의록 쓰기', 'Write minutes')}</button></div>` : `<div style="margin-top:6px;font-size:13.5px">${L('진행팀이 올리면 여기 보여요.', 'They will show up here.')}</div>`}</div></div>`;
    const nb = $('[data-new]', v); if (nb) nb.onclick = () => openNoteEdit(null);
    return;
  }
  const fresh = new Set(newNotes().map(n => n.id));
  const q = (S.nq || '').toLowerCase();
  const list = all.filter(n => !q || [n.ti, noteText(n.x), n.at, n.by].join(' ').toLowerCase().includes(q));
  let lastM = '';
  const rows = list.map(n => {
    const dd = noteDay(n.d), tl = teamLabel(n.tms), nf = (n.f || []).length;
    const head = dd.m !== lastM ? `<div class="sec-t">${esc(dd.m)}</div>` : '';
    lastM = dd.m;
    return `${head}<button class="nt" data-id="${esc(n.id)}"><div class="nd${fresh.has(n.id) ? ' new' : ''}"><b class="num">${dd.d}</b><span>${esc(dd.w)}</span></div>
      <div class="mid"><div class="tt"><span>${esc(trPlain(n.ti))}</span>${fresh.has(n.id) ? '<i class="nw" aria-label="new"></i>' : ''}</div>
      ${n.x ? `<div class="ds">${esc(trPlain(noteSnippet(n.x)))}</div>` : ''}
      <div class="mt"><span>${esc(n.by)}</span>${nf ? `<span>${ic('clip')}${nf}</span>` : ''}${n.cm && n.cm.length ? (newCm('n', n) ? `<span class="chip nc">${ic('chat')}${L(`새 댓글 ${newCm('n', n)}`, `${newCm('n', n)} new`)}</span>` : `<span>${ic('chat')}${n.cm.length}</span>`) : ''}${tl ? `<span class="chip o">${ic('lock')}${esc(tl)}</span>` : ''}</div></div></button>`;
  }).join('');
  v.innerHTML = `<div class="wrap">${all.length > 5 ? `<div class="srch">${ic('search')}<input id="nQ" type="search" placeholder="${L('제목 · 내용 찾기', 'Search')}" value="${esc(S.nq || '')}"></div>` : ''}
    <div class="nts">${rows || `<div class="empty">${L('찾는 회의록이 없어요', 'No match')}</div>`}</div><div style="height:72px"></div></div>`;
  const qi = $('#nQ', v);
  if (qi) qi.oninput = e => { S.nq = e.target.value.trim(); const pos = e.target.selectionStart; vNotes(); const ni = $('#nQ'); ni.focus(); try { ni.setSelectionRange(pos, pos); } catch (er) {} };
  $$('.nt', v).forEach(b => b.onclick = () => nav('#n/' + b.dataset.id));
  markNotesSeen();
}
// 간단한 서식: # 제목 · - 목록 · 1. 번호 · **굵게** · 링크
function mdLite(x) {
  const inl = t => fmtText(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const out = []; let list = null;
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  String(x || '').split(/\r?\n/).forEach(line => {
    let m;
    if ((m = line.match(/^\s*#{1,3}\s+(.*)$/))) { close(); out.push(`<h3>${inl(m[1])}</h3>`); }
    else if ((m = line.match(/^\s*[-•*·]\s+(.*)$/))) { if (list !== 'ul') { close(); out.push('<ul>'); list = 'ul'; } out.push(`<li>${inl(m[1])}</li>`); }
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { if (list !== 'ol') { close(); out.push('<ol>'); list = 'ol'; } out.push(`<li>${inl(m[1])}</li>`); }
    else if (!line.trim()) { close(); out.push('<div class="gap"></div>'); }
    else { close(); out.push(`<p>${inl(line)}</p>`); }
  });
  close();
  return out.join('');
}
function vNote(id) {
  const n = (S.notes || []).find(x => x.id === id);
  const back = () => { S.note = null; if (location.hash.startsWith('#n/')) history.replaceState(null, '', '#tab/notes'); renderView(true); };
  const canEd = n && canNote();
  const canDel = n && (n.by === me() || isAdmin());
  header(L('회의록', 'Minutes'), trBtn() + (canEd ? `<button class="btn sec sm" data-ed>${ic('edit')} ${L('고치기', 'Edit')}</button>` : ''), back);
  const v = $('#view');
  if (!n) {
    v.innerHTML = `<div class="wrap"><div class="empty">${S.notes && S.notes.length ? L('회의록을 찾을 수 없어요.<br>지워졌거나 볼 수 없는 회의록이에요.', 'Not found.') : '<span class="spin"></span>'}</div></div>`;
    return;
  }
  const dd = n.d ? parseKey(n.d) : null, tl = teamLabel(n.tms);
  const when = dd ? L(`${dd.getFullYear()}년 ${dd.getMonth() + 1}월 ${dd.getDate()}일 (${WD.ko[dd.getDay()]})`, dd.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })) : '';
  const imgs = [], files = [];
  (n.f || []).forEach((a, i) => (a.k === 'img' ? imgs : files).push(Object.assign({ i }, a)));
  const keepTop = v.scrollTop;
  v.innerHTML = `<div class="wrap"><article class="nv card">
    <div class="nv-k">${esc(when)}${tl ? `<span class="chip o">${ic('lock')}${esc(tl)}</span>` : `<span class="chip">${L('전체 스텝', 'All staff')}</span>`}</div>
    <h2>${esc(trPlain(n.ti))}</h2>
    <div class="nv-m">${L('작성', 'By')} ${esc(n.by)}${n.ub && (n.ub !== n.by || n.up - n.c > 60000) ? ` · ${L('수정', 'Edited')} ${esc(n.ub)} ${esc(fmtWhen(n.up))}` : ''}</div>
    ${n.at ? `<div class="nv-at"><b>${L('참석', 'Present')}</b><span>${esc(n.at)}</span></div>` : ''}
    ${n.x ? `<div class="md">${trBody(noteBody(n.x))}</div>` : ''}
    ${imgs.length ? `<div class="nv-imgs">${imgs.map(a => `<button class="nv-img" data-i="${a.i}" aria-label="${esc(a.n)}"><span class="spin"></span></button>`).join('')}</div>` : ''}
    ${files.length ? `<div class="nv-files">${files.map(a => `<button class="nv-file" data-i="${a.i}"><span class="fi ${a.k}">${ic(a.k === 'pdf' ? 'pdf' : a.k === 'link' ? 'link' : 'clip')}</span><span class="fn">${esc(a.n)}</span><span class="fa">${a.k === 'pdf' ? L('보기', 'View') : a.k === 'link' ? L('열기', 'Open') : L('받기', 'Get')}</span></button>`).join('')}</div>` : ''}
  </article>
  ${cmtBlock('n', n)}
  ${canDel ? `<button class="btn danger wide" data-del style="margin-top:14px">${ic('trash')} ${L('회의록 지우기', 'Delete')}</button>` : ''}
  <div style="height:24px"></div></div>`;
  const eb = $('#hd [data-ed]'); if (eb) eb.onclick = () => openNoteEdit(n.id);
  wireCmts(v);
  if (n) seeCm('n', n);
  $$('.nv-file', v).forEach(b => b.onclick = () => openAttachment(n, Number(b.dataset.i)));
  $$('.nv-img', v).forEach(b => { b.onclick = () => openAttachment(n, Number(b.dataset.i)); loadThumb(n, Number(b.dataset.i), b); });
  const db = $('[data-del]', v);
  if (db) db.onclick = async () => {
    if (!(await ask(L('회의록을 지울까요?', 'Delete these minutes?'), n.ti, L('지우기', 'Delete'), true))) return;
    try { const r = await api('note_del', { id: n.id }); S.notes = r.notes; saveCache(); back(); toast(L('지웠어요', 'Deleted')); }
    catch (e) { toast(e.message, true); }
  };
  v.scrollTop = v._nid === n.id ? keepTop : 0;
  v._nid = n.id;
}
const thumbUrls = {};
async function loadThumb(n, i, el) {
  const tag = 'n' + n.id + '-' + i;
  try {
    if (!thumbUrls[tag]) {
      const r = await fetchDoc('note_file', { id: n.id, i }, tag);
      if (r.ext) { el.innerHTML = ic('img'); return; }
      thumbUrls[tag] = URL.createObjectURL(new Blob([r.buf], { type: r.mime || 'image/jpeg' }));
    }
    if (!el.isConnected) return;
    el.innerHTML = `<img src="${thumbUrls[tag]}" alt="">`;
  } catch (e) { if (el.isConnected) el.innerHTML = `<small>${esc(e.message)}</small>`; }
}
// 첨부 열기: PDF · 사진은 앱 안에서 크게, 다른 파일은 받기, 링크는 새 창
async function openAttachment(n, i) {
  const a = (n.f || [])[i]; if (!a) return;
  if (a.k === 'link') { window.open(a.u, '_blank', 'noopener'); return; }
  const box = docViewer(a.n);
  const load = $('.bk-load', box), msg = $('.bk-msg', box), bar = $('.bk-bar i', box);
  const alive = () => box.isConnected;
  try {
    const r = await fetchDoc('note_file', { id: n.id, i }, 'n' + n.id + '-' + i, p => { msg.textContent = L(`받는 중… ${Math.round(p * 100)}%`, `Downloading… ${Math.round(p * 100)}%`); bar.style.width = Math.round(p * 100) + '%'; });
    if (!alive()) return;
    if (r.ext) { box.remove(); window.open(r.u || a.u, '_blank', 'noopener'); return; }
    const mime = r.mime || '';
    if (mime === 'application/pdf') { await showPdf(box, r.buf, alive, {}); return; }
    if (/^image\//.test(mime)) {
      const url = URL.createObjectURL(new Blob([r.buf], { type: mime }));
      $('.bk-pages', box).innerHTML = `<div class="pg im"><img src="${url}" alt="${esc(a.n)}" draggable="false"></div>`;
      load.remove(); viewerUi(box, {}); $('.bk-pn', box).textContent = '';
      return;
    }
    box.remove();
    const url = URL.createObjectURL(new Blob([r.buf], { type: mime || 'application/octet-stream' }));
    const link = document.createElement('a'); link.href = url; link.download = r.name || a.n; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) {
    if (!alive()) return;
    load.innerHTML = `<div class="bk-msg">${esc(e.message || String(e))}</div>`;
  }
}
function docViewer(title) {
  const box = document.createElement('div');
  box.className = 'bk-box fs dv';
  box.innerHTML = `<div class="dv-h"><button data-close aria-label="${L('닫기', 'Close')}">${ic('x')}</button><b>${esc(title)}</b></div>
    <div class="bk-scroll"><div class="bk-pages"></div></div>
    <div class="bk-load"><span class="spin"></span><div class="bk-msg">${L('여는 중…', 'Opening…')}</div><div class="bk-bar"><i></i></div></div>
    <div class="bk-ui" hidden><span class="bk-pn"></span><button data-z="-1" aria-label="${L('작게', 'Zoom out')}">${ic('minus')}</button><button data-z="1" aria-label="${L('크게', 'Zoom in')}">${ic('plus')}</button></div>`;
  document.body.appendChild(box);
  const close = () => { box.remove(); window.removeEventListener('popstate', close); };
  $('[data-close]', box).onclick = () => { if (history.state && history.state.dv) history.back(); else close(); };
  history.pushState({ dv: 1 }, '', location.hash || '#');
  window.addEventListener('popstate', close);
  return box;
}

/* ───────── 회의록 서식 (제목 · 크기 · 글꼴 · 굵게 · 색 · 형광펜 · 목록 · 체크) ─────────
   편집기는 contenteditable. 저장할 때와 보여 줄 때 모두 cleanHtml 로 허용된 태그 · 클래스만 남깁니다. */
const RTE_COLORS = [['red', '#D7373F', '빨강'], ['orange', '#C2410C', '주황'], ['green', '#0F7A3D', '초록'], ['blue', '#2563EB', '파랑'], ['purple', '#7C3AED', '보라'], ['gray', '#6B7190', '회색']];
const RTE_HL = [['y', '#FFF0A0', '노랑'], ['g', '#C8F0D4', '연두'], ['p', '#FFD3E4', '분홍'], ['b', '#CFE6FF', '하늘']];
const RTE_FACES = [['', '기본 고딕', ''], ['serif', '명조', 'Noto Serif KR'], ['pen', '손글씨', 'Nanum Pen Script']];
const RTE_SIZES = [['s', '작게', 2], ['', '보통', 3], ['l', '크게', 5], ['xl', '아주 크게', 6]];
function loadNoteFonts() {
  if (document.getElementById('noteFonts')) return;
  const l = document.createElement('link'); l.id = 'noteFonts'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&family=Noto+Serif+KR:wght@400;700&display=swap';
  document.head.appendChild(l);
}
const isHtmlNote = x => /^\s*</.test(String(x || ''));
function rgbOf(c) {
  c = String(c || '').trim().toLowerCase();
  let m = c.match(/^#([0-9a-f]{3})$/); if (m) c = '#' + m[1].split('').map(h => h + h).join('');
  if ((m = c.match(/^#([0-9a-f]{6})$/))) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  if ((m = c.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,\s/]+([\d.]+))?/))) return m[4] !== undefined && Number(m[4]) === 0 ? null : [+m[1], +m[2], +m[3]];
  return null;
}
function nearest(c, list) {
  const v = rgbOf(c); if (!v) return '';
  let best = '', bd = 1e9;
  list.forEach(([k, hex]) => { const w = rgbOf(hex), d = (v[0] - w[0]) ** 2 + (v[1] - w[1]) ** 2 + (v[2] - w[2]) ** 2; if (d < bd) { bd = d; best = k; } });
  const dark = v[0] + v[1] + v[2] < 140;   // 거의 검정 = 기본색
  return list === RTE_COLORS && dark ? '' : best;
}
function styleClasses(el) {
  const cls = [], st = el.style || {};
  const col = el.getAttribute && (el.getAttribute('color') || st.color);
  const bg = st.backgroundColor || st.background;
  const size = el.getAttribute && el.getAttribute('size'), fsz = st.fontSize;
  const face = (el.getAttribute && el.getAttribute('face')) || st.fontFamily || '';
  let c;
  (el.className && typeof el.className === 'string' ? el.className.split(/\s+/) : []).forEach(k => { if (/^(c|hl|fs|ff)-[a-z]+$/.test(k)) cls.push(k); });
  if (col && (c = nearest(col, RTE_COLORS))) cls.push('c-' + c);
  if (bg && (c = nearest(bg, RTE_HL))) cls.push('hl-' + c);
  if (size) { const n = +size; if (n <= 2) cls.push('fs-s'); else if (n >= 6) cls.push('fs-xl'); else if (n >= 4) cls.push('fs-l'); }
  else if (fsz) { const px = parseFloat(fsz) * (/em|rem/.test(fsz) ? 16 : 1) || ({ 'x-small': 10, small: 13, large: 18, 'x-large': 24, 'xx-large': 32 })[fsz] || 0; if (px && px < 14) cls.push('fs-s'); else if (px >= 22) cls.push('fs-xl'); else if (px >= 17) cls.push('fs-l'); }
  if (/serif kr|myeongjo|명조/i.test(face)) cls.push('ff-serif'); else if (/pen script|손글씨/i.test(face)) cls.push('ff-pen');
  const seen = {}; return cls.filter(k => { const g = k.split('-')[0]; if (seen[g]) return false; seen[g] = 1; return true; });
}
function cleanHtml(html) {
  const doc = new DOMParser().parseFromString('<body>' + String(html || '') + '</body>', 'text/html');
  const out = document.createElement('div');
  const MAP = { STRONG: 'B', EM: 'I', STRIKE: 'S', DEL: 'S', H1: 'H2', H4: 'H3', H5: 'H3', H6: 'H3', DIV: 'P' };
  const KEEP = new Set(['P', 'BR', 'B', 'I', 'U', 'S', 'H2', 'H3', 'UL', 'OL', 'LI', 'HR', 'BLOCKQUOTE', 'A', 'SPAN', 'FONT']);
  const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'TITLE', 'SVG', 'MATH', 'TEMPLATE', 'IMG', 'VIDEO', 'AUDIO', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT']);
  const walk = (src, dst) => {
    src.childNodes.forEach(n => {
      if (n.nodeType === 3) { dst.appendChild(document.createTextNode(n.nodeValue)); return; }
      if (n.nodeType !== 1) return;
      let tag = n.tagName.toUpperCase();
      if (DROP.has(tag)) return;
      // 안에 목록 · 문단 같은 덩어리가 있는 DIV/P 는 껍데기만 벗김
      if ((tag === 'DIV' || tag === 'P') && Array.from(n.children).some(c => /^(DIV|P|UL|OL|H[1-6]|BLOCKQUOTE|HR|TABLE)$/.test(c.tagName))) { walk(n, dst); return; }
      tag = MAP[tag] || tag;
      // 블록 안의 블록(P 안의 P 등)은 펼침
      if (tag === 'P' && dst.closest && dst.closest('p,h2,h3,li') && dst !== out) { walk(n, dst); if (!dst.lastChild || dst.lastChild.nodeName !== 'BR') dst.appendChild(document.createElement('br')); return; }
      if (!KEEP.has(tag)) { walk(n, dst); return; }
      const cls = styleClasses(n);
      if (tag === 'SPAN' || tag === 'FONT') {
        if (!cls.length) { walk(n, dst); return; }
        const sp = document.createElement('span'); sp.className = cls.join(' '); walk(n, sp); if (sp.childNodes.length) dst.appendChild(sp); return;
      }
      const el = document.createElement(tag);
      if (tag === 'A') {
        const h = String(n.getAttribute('href') || '');
        if (!/^https?:\/\//i.test(h)) { walk(n, dst); return; }
        el.setAttribute('href', h); el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer');
      }
      if (tag === 'UL' && n.classList.contains('chk')) el.className = 'chk';
      if (tag === 'LI' && n.classList.contains('done')) el.className = 'done';
      let target = el;
      if (cls.length && tag !== 'BR' && tag !== 'HR') { const sp = document.createElement('span'); sp.className = cls.join(' '); el.appendChild(sp); target = sp; }
      if (tag !== 'BR' && tag !== 'HR') walk(n, target);
      dst.appendChild(el);
    });
  };
  walk(doc.body, out);
  // 맨 바깥에 흩어진 글자 · 굵게 등은 문단으로 묶음
  let run = null;
  Array.from(out.childNodes).forEach(n => {
    const inline = n.nodeType === 3 || /^(B|I|U|S|SPAN|A|BR)$/.test(n.nodeName);
    if (inline) { if (n.nodeType === 3 && !n.nodeValue.trim() && !run) { n.remove(); return; } if (!run) { run = document.createElement('p'); n.replaceWith(run); } run.appendChild(n); }
    else run = null;
  });
  // 맨 끝 빈 줄 정리
  while (out.lastChild && ((out.lastChild.nodeName === 'P' && !out.lastChild.textContent.trim() && !out.lastChild.querySelector('hr')) || out.lastChild.nodeName === 'BR')) out.removeChild(out.lastChild);
  return out.innerHTML;
}
function noteText(x) {
  if (!isHtmlNote(x)) return String(x || '');
  const d = new DOMParser().parseFromString('<body>' + String(x).replace(/<\/(p|h2|h3|li|div)>|<br\s*\/?>/gi, m => m + '\n') + '</body>', 'text/html');
  return d.body.textContent || '';
}
function noteBody(x) {
  if (!x) return '';
  if (isHtmlNote(x)) { if (/ff-(serif|pen)/.test(x)) loadNoteFonts(); return cleanHtml(x); }
  return mdLite(x);
}
// 편집기 안에서는 문단을 <div>로 (크롬이 <p> 안에 목록을 넣는 문제를 피함). 저장할 때 다시 <p>
function noteToEditor(x) {
  if (!x) return '';
  const h = isHtmlNote(x) ? cleanHtml(x) : cleanHtml(mdLite(x));
  const d = document.createElement('div'); d.innerHTML = h;
  d.querySelectorAll('p').forEach(p => { const v = document.createElement('div'); while (p.firstChild) v.appendChild(p.firstChild); if (!v.firstChild) v.appendChild(document.createElement('br')); p.replaceWith(v); });
  return d.innerHTML;
}

// 편집기 도구 막대
function rteBar() {
  const b = (cmd, label, title, extra) => `<button type="button" class="rb-b ${extra || ''}" data-cmd="${cmd}" title="${title}" aria-label="${title}">${label}</button>`;
  const svg = p => `<svg viewBox="0 0 24 24" class="i" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  return `<div class="rte-bar" role="toolbar" aria-label="${L('서식', 'Formatting')}">
    ${b('menu:block', `<span class="rb-t">${L('제목', 'Style')}</span>`, L('제목 · 본문', 'Heading'))}
    ${b('menu:size', `<span class="rb-t">${L('크기', 'Size')}</span>`, L('글자 크기', 'Text size'))}
    ${b('menu:face', `<span class="rb-t">${L('글꼴', 'Font')}</span>`, L('글꼴', 'Font'))}
    <i class="rb-sep"></i>
    ${b('bold', '<b>B</b>', L('굵게', 'Bold'))}${b('italic', '<i style="font-family:Georgia,serif">I</i>', L('기울임', 'Italic'))}${b('underline', '<u>U</u>', L('밑줄', 'Underline'))}${b('strikeThrough', '<s>S</s>', L('취소선', 'Strikethrough'))}
    <i class="rb-sep"></i>
    ${b('menu:color', '<span class="rb-a">A<i></i></span>', L('글자색', 'Text color'))}${b('menu:hl', '<span class="rb-h">A</span>', L('형광펜', 'Highlight'))}
    <i class="rb-sep"></i>
    ${b('insertUnorderedList', svg('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/>'), L('글머리 목록', 'Bullets'))}
    ${b('insertOrderedList', svg('<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 5h1.5v4M3.5 9h3M3.5 14.5c.4-.6 1-1 1.6-1 .8 0 1.4.5 1.4 1.2 0 1.2-3 2-3 3.3h3"/>'), L('번호 목록', 'Numbers'))}
    ${b('check', svg('<rect x="3" y="4" width="7" height="7" rx="1.5"/><path d="m4.8 7.6 1.4 1.4 2.4-2.6M13 7.5h8M3 17.5h7M13 17.5h8"/>'), L('체크 목록', 'Checklist'))}
    ${b('outdent', svg('<path d="M21 6H11M21 12H11M21 18H11M7 8l-4 4 4 4"/>'), L('내어쓰기', 'Outdent'))}${b('indent', svg('<path d="M21 6H11M21 12H11M21 18H11M3 8l4 4-4 4"/>'), L('들여쓰기', 'Indent'))}
    ${b('insertHorizontalRule', svg('<path d="M3 12h18"/>'), L('구분선', 'Divider'))}
    <i class="rb-sep"></i>
    ${b('removeFormat', svg('<path d="M6 5h12M12 5l-3 14M4 20l16-16"/>'), L('서식 지우기', 'Clear formatting'))}
    ${b('undo', svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'), L('되돌리기', 'Undo'))}${b('redo', svg('<path d="m15 14 5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'), L('다시 하기', 'Redo'))}
  </div><div class="rte-sub" hidden></div>`;
}
function rteMenu(kind) {
  if (kind === 'block') return [['p', L('본문', 'Normal'), ''], ['h2', L('큰 제목', 'Heading'), 'fs-xl'], ['h3', L('작은 제목', 'Subheading'), 'fs-l'], ['blockquote', L('인용 · 강조 상자', 'Quote box'), '']].map(([k, t, c]) => `<button type="button" data-v="${k}"><span class="${c}" style="font-weight:${k === 'p' ? 500 : 800}">${t}</span></button>`).join('');
  if (kind === 'size') return RTE_SIZES.map(([k, t]) => `<button type="button" data-v="${k}"><span class="${k ? 'fs-' + k : ''}">${L(t, t)}</span></button>`).join('');
  if (kind === 'face') return RTE_FACES.map(([k, t]) => `<button type="button" data-v="${k}"><span class="${k ? 'ff-' + k : ''}">${L(t, t)}</span></button>`).join('');
  if (kind === 'color') return `<button type="button" data-v="" class="sw0"><span>${L('기본', 'Default')}</span></button>` + RTE_COLORS.map(([k, hex, t]) => `<button type="button" data-v="${k}" aria-label="${t}"><i class="dot" style="background:${hex}"></i><span class="c-${k}">${t}</span></button>`).join('');
  if (kind === 'hl') return `<button type="button" data-v="" class="sw0"><span>${L('없음', 'None')}</span></button>` + RTE_HL.map(([k, hex, t]) => `<button type="button" data-v="${k}" aria-label="${t}"><span class="hl-${k}" style="color:#141833;padding:0 4px">${t}</span></button>`).join('');
  return '';
}
function initRte(root) {
  const ed = $('.rte-ed', root), bar = $('.rte-bar', root), sub = $('.rte-sub', root);
  let saved = null, open = '';
  try { document.execCommand('styleWithCSS', false, false); document.execCommand('defaultParagraphSeparator', false, 'div'); } catch (e) {}
  const keep = () => { const s = getSelection(); if (s.rangeCount && ed.contains(s.getRangeAt(0).commonAncestorContainer)) saved = s.getRangeAt(0).cloneRange(); };
  const restore = () => { ed.focus({ preventScroll: true }); if (saved) { const s = getSelection(); s.removeAllRanges(); s.addRange(saved); } };
  document.addEventListener('selectionchange', keep);
  const exec = (c, v) => { restore(); try { document.execCommand(c, false, v == null ? null : v); } catch (e) {} keep(); state(); };
  const blockOf = () => { const s = getSelection(); let n = s.rangeCount ? s.getRangeAt(0).startContainer : null; while (n && n !== ed) { if (n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName)) return n; n = n.parentNode; } return null; };
  const state = () => {
    $$('[data-cmd]', bar).forEach(x => { const c = x.dataset.cmd; if (/^(bold|italic|underline|strikeThrough|insertUnorderedList|insertOrderedList)$/.test(c)) { let on = false; try { on = document.queryCommandState(c); } catch (e) {} x.classList.toggle('on', on && !(c === 'insertUnorderedList' && blockOf() && blockOf().classList.contains('chk'))); } });
    const l = blockOf(); const ck = $('[data-cmd="check"]', bar); if (ck) ck.classList.toggle('on', !!(l && l.classList.contains('chk')));
  };
  ed.addEventListener('keyup', state); ed.addEventListener('mouseup', state);
  // 빈 편집기는 문단(<p>) 하나로 시작해야 목록 · 제목이 문단 안에 섞이지 않음
  const isEmpty = () => !ed.textContent.trim() && !ed.querySelector('hr,li');
  const ph = () => ed.classList.toggle('ph', isEmpty());
  const ensure = () => {
    if (!ed.firstChild || isEmpty() && !ed.querySelector('div,p,h2,h3,blockquote')) {
      ed.innerHTML = '<div><br></div>';
      const r = document.createRange(); r.setStart(ed.firstChild, 0); r.collapse(true); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r);
    } else Array.from(ed.childNodes).forEach(n => { if (n.nodeType === 3 && n.nodeValue.trim()) { const p = document.createElement('div'); n.replaceWith(p); p.appendChild(n); } });
  };
  ed.addEventListener('focus', () => { ensure(); keep(); });
  ed.addEventListener('input', ph); ph();
  // 체크 목록: 네모를 누르면 체크
  ed.addEventListener('click', e => {
    const li = e.target.closest && e.target.closest('ul.chk > li'); if (!li) return;
    if (e.clientX - li.getBoundingClientRect().left < 26) { li.classList.toggle('done'); e.preventDefault(); }
  });
  // 붙여 넣기는 글자만 (다른 곳 서식이 섞이지 않게)
  ed.addEventListener('paste', e => {
    const t = (e.clipboardData || window.clipboardData).getData('text/plain'); if (t == null) return;
    e.preventDefault(); document.execCommand('insertText', false, t);
  });
  const wrapSel = (cls, group, silent) => {
    restore();
    const s = getSelection(); if (!s.rangeCount) return;
    const r = s.getRangeAt(0);
    if (r.collapsed) { if (!silent) toast(L('바꿀 글자를 먼저 길게 눌러 선택해 주세요', 'Select some text first')); return; }
    // 같은 종류 클래스는 걷어 내고 새로 감쌈
    const frag = r.extractContents();
    frag.querySelectorAll && frag.querySelectorAll('span').forEach(sp => { sp.classList.forEach(k => { if (k.startsWith(group + '-')) sp.classList.remove(k); }); if (!sp.className) sp.replaceWith(...sp.childNodes); });
    if (cls) { const sp = document.createElement('span'); sp.className = cls; sp.appendChild(frag); r.insertNode(sp); r.selectNodeContents(sp); }
    else { const tmp = document.createElement('span'); tmp.appendChild(frag); const nodes = Array.from(tmp.childNodes); r.insertNode(tmp); tmp.replaceWith(...nodes); if (nodes.length) { r.setStartBefore(nodes[0]); r.setEndAfter(nodes[nodes.length - 1]); } }
    s.removeAllRanges(); s.addRange(r); keep();
  };
  const pick = (kind, v) => {
    if (kind === 'block') { exec('formatBlock', '<' + v + '>'); }
    else if (kind === 'size') wrapSel(v ? 'fs-' + v : '', 'fs');
    else if (kind === 'face') { if (v) loadNoteFonts(); wrapSel(v ? 'ff-' + v : '', 'ff'); }
    else if (kind === 'color') wrapSel(v ? 'c-' + v : '', 'c');
    else if (kind === 'hl') wrapSel(v ? 'hl-' + v : '', 'hl');
    sub.hidden = true; open = ''; $$('[data-cmd^="menu:"]', bar).forEach(x => x.classList.remove('on'));
  };
  $$('button', bar).forEach(btn => {
    btn.addEventListener('pointerdown', e => e.preventDefault());
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.onclick = () => {
      const c = btn.dataset.cmd;
      if (c.startsWith('menu:')) {
        const k = c.slice(5);
        if (open === k) { sub.hidden = true; open = ''; btn.classList.remove('on'); return; }
        open = k; $$('[data-cmd^="menu:"]', bar).forEach(x => x.classList.toggle('on', x === btn));
        sub.innerHTML = rteMenu(k); sub.hidden = false;
        $$('button', sub).forEach(o => { o.addEventListener('pointerdown', e => e.preventDefault()); o.addEventListener('mousedown', e => e.preventDefault()); o.onclick = () => pick(k, o.dataset.v); });
        return;
      }
      sub.hidden = true; open = ''; $$('[data-cmd^="menu:"]', bar).forEach(x => x.classList.remove('on'));
      if (c === 'check') {
        restore();
        let l = blockOf();
        if (!l) {
          // 지금 줄을 체크 목록으로 (옆 목록과 합쳐지지 않게 직접 만듦)
          const sel = getSelection(); let n = sel.rangeCount ? sel.getRangeAt(0).startContainer : null;
          while (n && n !== ed && !(n.nodeType === 1 && /^(P|DIV|H2|H3)$/.test(n.tagName))) n = n.parentNode;
          if (n === ed) n = null;
          const ul = document.createElement('ul'), li = document.createElement('li'); ul.className = 'chk'; ul.appendChild(li);
          if (n && n.nodeType === 1 && /^(P|DIV|H2|H3)$/.test(n.tagName)) { while (n.firstChild) li.appendChild(n.firstChild); n.replaceWith(ul); }
          else if (n) { n.replaceWith(ul); li.appendChild(n); }
          else ed.appendChild(ul);
          if (!li.firstChild) li.appendChild(document.createElement('br'));
          const r = document.createRange(); r.selectNodeContents(li); r.collapse(false); sel.removeAllRanges(); sel.addRange(r); keep();
        }
        else if (l.tagName !== 'UL') { exec('insertUnorderedList'); l = blockOf(); if (l) l.classList.add('chk'); }
        else if (l.classList.contains('chk')) exec('insertUnorderedList');
        else l.classList.add('chk');
        state(); return;
      }
      if (c === 'insertUnorderedList') { const l = blockOf(); if (l && l.classList.contains('chk')) { l.classList.remove('chk'); state(); return; } }
      if (c === 'removeFormat') { exec('removeFormat'); ['c', 'hl', 'fs', 'ff'].forEach(g => wrapSel('', g, true)); return; }
      exec(c);
    };
  });
  return { html: () => cleanHtml(ed.innerHTML), text: () => ed.textContent.trim(), done: () => document.removeEventListener('selectionchange', keep) };
}

/* 회의록 쓰기 · 고치기 (관리자 · 진행팀) */
function readB64(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).replace(/^data:[^,]*,/, '')); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
}
function openNoteEdit(id) {
  if (!canNote()) return;
  const n = id ? (S.notes || []).find(x => x.id === id) : null;
  if (id && !n) return;
  const tms = teams();
  const defT = ['총괄', '진행'].filter(t => tms.includes(t));
  const ed = { f: n ? (n.f || []).map(a => Object.assign({}, a)) : [], tms: new Set(n ? (n.tms && n.tms.length ? n.tms : ['전체']) : (defT.length ? defT : ['전체'])), busy: 0 };
  const body = `
    <label class="lbl">${L('회의 날짜', 'Date')}</label>
    <input class="inp" type="date" id="nD" value="${esc(n ? n.d : dkey(new Date()))}">
    <label class="lbl">${L('제목', 'Title')}</label>
    <input class="inp" id="nT" maxlength="200" placeholder="${L('예: 진행팀 3차 회의', 'e.g. Team meeting #3')}" value="${esc(n ? n.ti : '')}">
    <label class="lbl">${L('참석 (선택)', 'Present (optional)')}</label>
    <input class="inp" id="nA" maxlength="300" placeholder="${L('예: 양주열, 남궁예찬, 박새롬', 'Names')}" value="${esc(n ? n.at : '')}">
    <label class="lbl">${L('내용', 'Notes')}</label>
    <div class="rte">${rteBar()}<div class="rte-ed md" id="nX" contenteditable="true" role="textbox" aria-multiline="true" data-ph="${L('회의 내용을 적어 주세요. 위 도구로 제목 · 굵게 · 색 · 목록을 넣을 수 있어요.', 'Write the notes. Use the toolbar for headings, bold, colors and lists.')}">${n ? noteToEditor(n.x) : ''}</div></div>
    <label class="lbl">${L('첨부 (사진 · PDF · 파일)', 'Attachments')}</label>
    <div id="nF" class="nf-list"></div>
    <div class="nf-add"><label class="btn sec sm">${ic('img')} ${L('사진 · 파일 올리기', 'Upload')}<input type="file" id="nUp" multiple accept="image/*,application/pdf,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.hwp,.hwpx,.txt" hidden></label>
      <button class="btn ghost sm" data-ln>${ic('link')} ${L('링크 붙이기', 'Add link')}</button></div>
    <div class="nf-ln" hidden><input class="inp" id="nL" type="url" inputmode="url" placeholder="${L('구글 드라이브 · 문서 링크', 'Google Drive / Docs link')}"><button class="btn pri sm" data-lnok>${L('추가', 'Add')}</button></div>
    <label class="lbl">${L('볼 수 있는 사람', 'Who can see')}</label>
    <div class="pick" id="nV"><button class="t" data-v="전체">${L('전체 스텝', 'All staff')}</button>${tms.map(t => `<button class="t" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="nf-tip" id="nVt"></div>`;
  const pn = openSheet({ title: n ? L('회의록 고치기', 'Edit minutes') : L('새 회의록', 'New minutes'), body, foot: `<button class="btn pri" data-save>${n ? L('저장', 'Save') : L('올리기', 'Post')}</button>` });
  const drawF = () => {
    $('#nF', pn).innerHTML = ed.f.map((a, i) => `<div class="nf${a.up ? ' up' : ''}"><span class="fi ${a.k || ''}">${a.up ? '<span class="spin"></span>' : ic(a.k === 'img' ? 'img' : a.k === 'pdf' ? 'pdf' : a.k === 'link' ? 'link' : 'clip')}</span><span class="fn">${esc(a.n)}</span>${a.up ? '' : `<button data-rm="${i}" aria-label="${L('빼기', 'Remove')}">${ic('x')}</button>`}</div>`).join('');
    $$('[data-rm]', pn).forEach(b => b.onclick = () => { ed.f.splice(Number(b.dataset.rm), 1); drawF(); });
  };
  const drawV = () => {
    $$('#nV button', pn).forEach(b => b.classList.toggle('on', ed.tms.has(b.dataset.v)));
    $('#nVt', pn).textContent = ed.tms.has('전체') ? L('모든 스텝 (교사 포함)이 볼 수 있어요.', 'Everyone on staff can see this.') : L(`${Array.from(ed.tms).join(', ')} 팀만 볼 수 있어요 (관리자 · 쓴 사람 포함).`, `Only ${Array.from(ed.tms).join(', ')} can see this.`);
  };
  drawF(); drawV();
  if (n && /ff-(serif|pen)/.test(n.x || '')) loadNoteFonts();
  const rte = initRte(pn);
  $$('#nV button', pn).forEach(b => b.onclick = () => {
    const v = b.dataset.v;
    if (v === '전체') ed.tms = new Set(['전체']);
    else { ed.tms.delete('전체'); if (ed.tms.has(v)) ed.tms.delete(v); else ed.tms.add(v); if (!ed.tms.size) ed.tms.add('전체'); }
    drawV();
  });
  $('#nUp', pn).onchange = async e => {
    const list = Array.from(e.target.files || []); e.target.value = '';
    for (const file of list) {
      if (file.size > 15 * 1024 * 1024 && !/^image\//.test(file.type)) { toast(L(`${file.name}: 15MB 이하 파일만 올릴 수 있어요`, 'Max 15MB'), true); continue; }
      const item = { n: file.name, k: /^image\//.test(file.type) ? 'img' : /pdf/.test(file.type) ? 'pdf' : 'file', up: 1 };
      ed.f.push(item); ed.busy++; drawF();
      try {
        let data, mime = file.type || 'application/octet-stream', name = file.name;
        if (item.k === 'img') { data = (await resize(file, 2000)).replace(/^data:[^,]*,/, ''); mime = 'image/jpeg'; name = name.replace(/\.\w+$/, '') + '.jpg'; }
        else data = await readB64(file);
        const r = await api('note_up', { n: name, mime, data }, { timeout: 120000 });
        Object.assign(item, { n: r.n, u: r.u, k: r.k, up: 0 });
      } catch (err) { ed.f.splice(ed.f.indexOf(item), 1); toast(`${file.name}: ${err.message}`, true); }
      ed.busy--; if (pn.isConnected) drawF();
    }
  };
  $('[data-ln]', pn).onclick = () => { const b = $('.nf-ln', pn); b.hidden = !b.hidden; if (!b.hidden) $('#nL', pn).focus(); };
  $('[data-lnok]', pn).onclick = () => {
    const u = $('#nL', pn).value.trim();
    if (!/^https:\/\/\S+$/.test(u)) { toast(L('https:// 로 시작하는 링크를 넣어 주세요', 'Enter an https:// link'), true); return; }
    const gd = /docs\.google\.com|drive\.google\.com/.test(u);
    ed.f.push({ n: gd ? '' : u.replace(/^https:\/\/(www\.)?/, '').slice(0, 60), u, k: /docs\.google\.com\/(document|presentation|spreadsheets)/.test(u) ? 'pdf' : gd ? '' : 'link', lbl: 1 });
    ed.f[ed.f.length - 1].n = ed.f[ed.f.length - 1].n || L('구글 드라이브 링크', 'Drive link');
    $('#nL', pn).value = ''; $('.nf-ln', pn).hidden = true; drawF();
  };
  if (!n) setTimeout(() => $('#nT', pn) && $('#nT', pn).focus(), 320);
  $('[data-save]', pn).onclick = async ev => {
    const btn = ev.currentTarget;
    const ti = $('#nT', pn).value.trim();
    if (!ti) { toast(L('제목을 적어 주세요', 'Enter a title'), true); $('#nT', pn).focus(); return; }
    if (ed.busy) { toast(L('파일을 올리는 중이에요. 잠시만요', 'Still uploading…'), true); return; }
    const data = {
      id: n ? n.id : '', d: $('#nD', pn).value, ti, at: $('#nA', pn).value.trim(), x: rte.text() || $('#nX', pn).querySelector('hr,li') ? rte.html() : '',
      f: ed.f.map(a => ({ n: a.lbl ? (/^(구글 드라이브 링크|Drive link)$/.test(a.n) ? '' : a.n) : a.n, u: a.u, k: a.k || '' })), tms: Array.from(ed.tms)
    };
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
    try {
      const r = await api('note_save', { note: data }, { timeout: 60000 });
      S.notes = r.notes; markNotesSeen(); saveCache();
      rte.done(); closeSheet();
      if (n) renderView(true); else nav('#n/' + r.id);
      toast(n ? L('저장했어요', 'Saved') : L('회의록을 올렸어요', 'Posted'));
    } catch (err) { toast(err.message, true); btn.disabled = false; btn.textContent = n ? L('저장', 'Save') : L('올리기', 'Post'); }
  };
}

/* ───────── 스텝 ───────── */
function vStaff(fresh) {
  header(L('스텝', 'Staff'), canPlan() ? `<button class="btn pri sm" data-addp>${ic('plus')} ${isAdmin() ? L('스텝 추가', 'Add') : L('교사 추가', 'Add teacher')}</button>` : '', toMore);
  const ab = $('#hd [data-addp]'); if (ab) ab.onclick = () => openPerson(null);
  const v = $('#view');
  if (!S.meta) { v.innerHTML = `<div class="empty"><span class="spin"></span></div>`; return; }
  if (fresh || !$('#sList', v)) {
    v.innerHTML = `<div class="wrap"><div class="srch">${ic('search')}<input id="sQ" type="search" placeholder="${L('이름 · 팀 · 역할 찾기', 'Search name, team, role')}" value="${esc(S.q)}"></div><div id="sList"></div></div>`;
    $('#sQ', v).oninput = e => { S.q = e.target.value.trim(); staffList(); };
  }
  staffList();
}
function staffList() {
  const box = $('#sList'); if (!box) return;
  const q = S.q.toLowerCase();
  const staff = (S.meta.staff || []).filter(p => !q || [p.n, p.tm, p.r].join(' ').toLowerCase().includes(q));
  const groups = new Map();
  staff.forEach(p => { (p.tms && p.tms.length ? p.tms : [L('기타', 'Other')]).forEach(t => { if (!groups.has(t)) groups.set(t, []); groups.get(t).push(p); }); });
  if (!staff.length) { box.innerHTML = `<div class="empty">${L('찾는 사람이 없어요', 'No match')}</div>`; return; }
  box.innerHTML = Array.from(groups.entries()).map(([t, ps]) => `<div class="sec-t"><span>${esc(t)}</span><span class="c">${ps.length}</span></div><div class="card">${ps.map(p => {
    const tel = String(p.p || '').replace(/[^\d+]/g, '');
    const editable = canPlan() && p.n !== me() && (isAdmin() || (p.tms || []).join(',') === '교사');
    return `<div class="pr${editable ? ' ed' : ''}" ${editable ? `data-n="${esc(p.n)}"` : ''}>${avatar(p.n)}<div class="mid"><div class="nm">${esc(p.n)}${p.n === me() ? `<span class="chip b">${L('나', 'Me')}</span>` : ''}${p.a ? `<span class="chip a">${L('관리자', 'Coordinator')}</span>` : ''}</div><div class="rl">${esc(p.r || p.tm)}</div></div>
      ${tel && p.n !== me() ? `<div class="ac"><a href="tel:${tel}" aria-label="${L('전화', 'Call')}">${ic('phone')}</a><a href="sms:${tel}" aria-label="${L('문자', 'Text')}">${ic('sms')}</a></div>` : ''}</div>`;
  }).join('')}</div>`).join('');
  $$('.pr.ed', box).forEach(el => el.onclick = e => { if (!e.target.closest('a')) openPerson(el.dataset.n); });
}
function openPerson(name) {
  if (!canPlan()) return;
  const p = name ? ((S.meta && S.meta.staff) || []).find(x => x.n === name) : null;
  if (name && !p) return;
  const adm = isAdmin();
  const body = `
    ${adm && p ? `<div class="pav">${avatar(p.n)}<button class="btn sec sm" data-av>${ic('img')} ${L('프로필 사진', 'Profile photo')}</button></div>` : ''}
    ${!adm ? `<p style="margin:0 0 6px;color:var(--ink2);font-size:14px;line-height:1.6">${L('<b>교사</b> 팀으로 들어가요. 들어올 때는 <b>교사 입장 코드</b>를 알려 주세요.', 'Added to the <b>교사</b> team. Share the teacher code with them.')}</p>` : ''}
    <label class="lbl">${L('이름', 'Name')}</label>
    <input class="inp" id="pN" maxlength="40" placeholder="${L('예: 김민수', 'e.g. Minsu Kim')}" value="${esc(p ? p.n : '')}">
    ${adm ? `<label class="lbl">${L('팀 (여러 팀이면 쉼표로)', 'Team (comma-separated)')}</label>
    <input class="inp" id="pT" maxlength="60" value="${esc(p ? p.tm : '교사')}">
    <div class="pick" style="margin-top:8px">${teams().concat(teams().includes('교사') ? [] : ['교사']).map(t => `<button data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
    <label class="lbl">${L('역할 (선택)', 'Role (optional)')}</label>
    <input class="inp" id="pR" maxlength="60" placeholder="${L('예: 중등부 1반 교사', 'e.g. Grade 7 teacher')}" value="${esc(p ? p.r : '')}">
    <label class="lbl">${L('연락처 (선택)', 'Phone (optional)')}</label>
    <input class="inp" id="pP" type="tel" inputmode="tel" maxlength="30" placeholder="213-000-0000" value="${esc(p ? p.p : '')}">
    ${p ? `<button class="btn danger wide" data-off style="margin-top:22px">${ic('out')} ${L('스텝에서 빼기 (로그인 · 알림 막기)', 'Remove from staff')}</button>` : ''}`;
  const pn = openSheet({ title: p ? L('스텝 정보', 'Staff info') : (adm ? L('스텝 추가', 'Add staff') : L('교사 추가', 'Add teacher')), body, foot: `<button class="btn pri" data-save>${p ? L('저장', 'Save') : L('추가', 'Add')}</button>` });
  const avb = $('[data-av]', pn); if (avb) avb.onclick = () => { closeSheet(); setTimeout(() => openAvatar(p.n), 300); };
  $$('[data-t]', pn).forEach(b => b.onclick = () => {
    const inp = $('#pT', pn), list = tok(inp.value), t = b.dataset.t;
    inp.value = (list.includes(t) ? list.filter(x => x !== t) : list.concat(t)).join(', ');
  });
  if (!p) setTimeout(() => $('#pN', pn) && $('#pN', pn).focus(), 320);
  const send = async (extra, btn) => {
    const data = Object.assign({ was: p ? p.n : '', n: $('#pN', pn).value.trim(), r: $('#pR', pn).value.trim(), p: $('#pP', pn).value.trim(), tm: adm ? $('#pT', pn).value.trim() : '' }, extra || {});
    if (!data.n) { toast(L('이름을 적어 주세요', 'Enter a name'), true); return; }
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; }
    try {
      await api('staff_save', { p: data });
      closeSheet(); await sync(); renderView(true);
      toast(extra && extra.off ? L('스텝에서 뺐어요', 'Removed') : p ? L('저장했어요', 'Saved') : L(`${data.n}님을 추가했어요`, `Added ${data.n}`));
    } catch (e) { toast(e.message, true); if (btn) { btn.disabled = false; btn.textContent = p ? L('저장', 'Save') : L('추가', 'Add'); } }
  };
  $('[data-save]', pn).onclick = e => send(null, e.currentTarget);
  const off = $('[data-off]', pn);
  if (off) off.onclick = async () => {
    closeSheet();
    await new Promise(r => setTimeout(r, 280));
    if (!(await ask(L(`${p.n}님을 스텝에서 뺄까요?`, `Remove ${p.n}?`), L('이 사람은 더 이상 로그인하거나 알림을 받을 수 없어요. 시트에서 「사용」을 Y로 바꾸면 되돌릴 수 있어요.', 'They will no longer be able to sign in.'), L('빼기', 'Remove'), true))) return;
    try { await api('staff_save', { p: { was: p.n, n: p.n, r: p.r, p: p.p, off: true } }); await sync(); renderView(true); toast(L('스텝에서 뺐어요', 'Removed')); }
    catch (e) { toast(e.message, true); }
  };
}

/* ───────── 더보기 ───────── */
function moreMenu() {
  const f = S.grp && S.grp.fast, mine = f ? f.list.filter(x => x.n === me()).length : 0;
  const total = f ? f.days.length * f.slots.length : 0, filled = f ? new Set(f.list.map(x => x.d + x.s)).size : 0;
  const ppl = ((S.meta && S.meta.staff) || []).length;
  const sub = {
    fast: f ? (mine ? L(`내 금식 ${mine}번 · ${filled}/${total}칸 찼어요`, `You: ${mine} · ${filled}/${total} filled`) : L(`${filled}/${total}칸 찼어요 · 신청해 주세요`, `${filled}/${total} filled`)) : L('오전 · 오후로 나눠 신청', 'Sign up by half-day'),
    bonus: L('사진 없이 점수 주기 · 잘못 들어간 점수 고치기 · 점수 입력 코드 필요', 'Bonus points · fix wrong scores · needs the scoring code'),
    staff: ppl ? L(`${ppl}명 · 연락처 · 역할`, `${ppl} people · contacts · roles`) : L('연락처 · 역할', 'Contacts · roles')
  };
  return TABS.filter(x => x[3] && (x[4] !== 'link' || bonusUrl())).map(([k, i, t, , lk]) => `<button class="li" ${lk ? `data-lnk="${k}"` : `data-go="${k}"`}>${ic(i)}<div class="tx">${t()}<small>${sub[k] || ''}</small></div><span class="chev">${ic(lk ? 'ext' : 'back')}</span></button>`).join('');
}
// 추가 점수 페이지 주소 (bonus.html · 스프레드시트 「주소」 시트에 있는 것과 같음)
function bonusUrl() {
  const k = S.meta && S.meta.me && (S.meta.me.bk || S.meta.me.sk);
  return k ? new URL('bonus.html?k=' + encodeURIComponent(k) + '&v=' + Date.now().toString(36), location.href).href : '';  // v= 로 늘 새 페이지
}
function vMore() {
  header(L('더보기', 'More'));
  const v = $('#view');
  if (!S.meta) { v.innerHTML = `<div class="empty"><span class="spin"></span></div>`; return; }
  const m = S.meta.me || {};
  const ps = pushState();
  const stTxt = {
    on: `<span class="dot" style="background:var(--ok)"></span>${L('이 기기에서 알림을 받고 있어요', 'This device receives notifications')}`,
    off: `<span class="dot" style="background:var(--mut)"></span>${L('꺼져 있어요', 'Off')}`,
    denied: `<span class="dot" style="background:var(--danger)"></span>${L('차단돼 있어요 — 폰 설정 → 알림 → ONE SPIRIT 에서 허용해 주세요', 'Blocked — allow it in Settings → Notifications')}`,
    install: `<span class="dot" style="background:var(--warn)"></span>${L('홈 화면에 추가한 앱에서 켤 수 있어요', 'Add to Home Screen first')}`,
    nosup: `<span class="dot" style="background:var(--mut)"></span>${L('이 브라우저는 알림을 지원하지 않아요', 'Not supported in this browser')}`,
    nocfg: `<span class="dot" style="background:var(--mut)"></span>${L('관리자가 알림 설정을 마치면 켤 수 있어요', 'Not set up by the coordinator yet')}`
  }[ps];
  const chs = S.meta.chs || [];
  v.innerHTML = `<div class="wrap">
    <div class="card me-card"><button class="av-btn" data-av aria-label="${L('프로필 사진 바꾸기', 'Change profile photo')}">${avatar(m.n)}<span class="av-cam">${ic('img')}</span></button><div><b>${esc(m.n)}</b><span>${esc([m.tm, m.r].filter(Boolean).join(' · '))}${m.a ? ' · ' + L('관리자', 'Coordinator') : ''}</span></div></div>
    <div class="sec-t">${L('메뉴', 'Menu')}</div>
    <div class="card">${moreMenu()}</div>
    <div class="sec-t">${L('알림', 'Notifications')}</div>
    <div class="card">
      <div class="li">${ic('bell')}<div class="tx">${L('푸시 알림', 'Push notifications')}<small>${stTxt}</small></div>
        ${ps === 'off' ? `<button class="btn pri sm" data-push>${L('켜기', 'Turn on')}</button>` : ps === 'install' ? `<button class="btn sec sm" data-install>${L('방법', 'How')}</button>` : ps === 'on' ? `<button class="btn sec sm" data-test>${L('시험', 'Test')}</button>` : ''}</div>
    </div>
    <div class="card" style="margin-top:8px">
      <label class="li">${ic('bell')}<div class="tx">${L('앱을 볼 때 알림 소리', 'Sound while using the app')}<small>${L('다른 방 새 메시지 · @나 · 공지', 'New messages, @mentions, announcements')}</small></div><span class="sw"><input type="checkbox" id="sndOn" ${sndOn() ? 'checked' : ''}><i></i></span></label>
      <div class="li snd-pick"><div class="tx">${L('소리 고르기', 'Sound')}<small>${L('누르면 새 메시지 → @나 · 공지 순서로 들려요', 'Tap to hear message, then mention')}</small>
        <div class="pick" id="sndSet">${Object.keys(SNDS).map(k => `<button data-k="${k}" class="${sndSet() === k ? 'on' : ''}">${esc(SNDS[k].n())}</button>`).join('')}</div></div></div>
      <button class="li" data-sndh>${ic('info')}<div class="tx">${L('앱을 닫았을 때 알림 소리가 안 나면', 'No sound when the app is closed?')}<small>${L('폰 설정에서 켜는 방법', 'How to turn it on in phone settings')}</small></div></button>
    </div>
    <div class="sec-t">${L('채팅방별 알림', 'Per-chat notifications')}</div>
    <div class="card">${chs.map(c => `<label class="li"><div class="tx">${esc(c.n)}<small>${c.ann ? L('공지는 항상 알림이 와요', 'Always on') : ''}</small></div><span class="sw"><input type="checkbox" data-mu="${esc(c.id)}" ${c.ann || !muted(c.id) ? 'checked' : ''} ${c.ann ? 'disabled' : ''}><i></i></span></label>`).join('')}</div>
    <div style="margin:8px 4px 0;font-size:13px;color:var(--mut)">${L('알림을 끈 방이라도 @이름으로 나를 부르면 알림이 와요. 앱을 보고 있을 때는 알림이 오지 않아요.', 'Mentions (@name) always notify you. No push while you are using the app.')}</div>
    <div class="sec-t">${L('앱', 'App')}</div>
    <div class="card">
      <div class="li">${ic('moon')}<div class="tx">${L('화면 모드', 'Appearance')}</div><div class="seg" id="thm">${[['auto', L('자동', 'Auto')], ['light', L('밝게', 'Light')], ['dark', L('어둡게', 'Dark')]].map(([k, t]) => `<button data-t="${k}" class="${themeMode() === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <div class="li">${ic('lang')}<div class="tx">${L('언어', 'Language')}</div><div class="seg" id="lng"><button data-l="ko" class="${S.lang === 'ko' ? 'on' : ''}">한국어</button><button data-l="en" class="${S.lang === 'en' ? 'on' : ''}">English</button></div></div>
      <button class="li" data-install>${ic('addbox')}<div class="tx">${L('홈 화면에 추가하는 방법', 'Add to Home Screen')}<small>${L('다른 스텝에게 알려 줄 때도 보세요', 'Share with other staff')}</small></div></button>
      <button class="li" data-share>${ic('share')}<div class="tx">${L('앱 주소 보내기', 'Share app link')}</div></button>
      <button class="li" data-reload>${ic('refresh')}<div class="tx">${L('새로 고침', 'Refresh')}<small>${L('시트를 고쳤는데 안 보일 때', 'If sheet edits are not showing')}</small></div></button>
      ${m.a && S.meta.sheet ? `<a class="li" href="${esc(S.meta.sheet)}" target="_blank" rel="noopener">${ic('sheet')}<div class="tx">${L('관리 시트 열기', 'Open admin sheet')}<small>${L('스텝 · 채널 · 일정 · 할 일', 'Staff, chats, schedule, tasks')}</small></div></a>` : ''}
      <button class="li red" data-out>${ic('out')}<div class="tx">${L('로그아웃', 'Sign out')}</div></button>
    </div>
    <div class="ver">ONE SPIRIT 2027 · ${esc(L(S.app ? S.app.event : '', S.app ? S.app.eventEn : ''))}<br>${L('나성순복음교회 교육국', 'LA Full Gospel Church · Education')} · v${VERSION}</div>
  </div>`;
  const avb = $('[data-av]', v); if (avb) avb.onclick = openAvatar;
  const pb = $('[data-push]', v); if (pb) pb.onclick = () => enablePush(pb);
  $$('[data-install]', v).forEach(b => b.onclick = openInstall);
  const tb = $('[data-test]', v); if (tb) tb.onclick = async () => {
    tb.disabled = true;
    try { const r = await api('push_test'); toast(r.sent ? L('보냈어요 — 잠시 뒤 알림이 와요 (앱을 잠깐 나가 보세요)', 'Sent — check your notifications') : L('보낼 기기가 없어요. 알림을 다시 켜 주세요.', 'No device found. Turn notifications on again.'), !r.sent); if (!r.sent) { store.del(LS.ptok); vMore(); } }
    catch (e) { toast(e.message, true); } finally { tb.disabled = false; }
  };
  $$('[data-go]', v).forEach(b => b.onclick = () => nav('#tab/' + b.dataset.go, true));
  $$('[data-lnk="bonus"]', v).forEach(b => b.onclick = () => window.open(bonusUrl(), '_blank'));
  $$('[data-mu]', v).forEach(i => i.onchange = () => toggleMute(i.dataset.mu, !i.checked));
  $$('#thm button', v).forEach(b => b.onclick = () => { setTheme(b.dataset.t); $$('#thm button', v).forEach(x => x.classList.toggle('on', x === b)); });
  $('#sndOn', v).onchange = e => { store.set('os.snd', e.target.checked); if (e.target.checked) ding('msg', true); };
  $$('#sndSet button', v).forEach(b => b.onclick = () => {
    store.set('os.sndset', b.dataset.k);
    $$('#sndSet button', v).forEach(x => x.classList.toggle('on', x === b));
    loadSnd(); clearTimeout(ding._t);
    const al = sfx.alert; al.muted = true; const pr = al.play(); if (pr) pr.then(() => { al.pause(); al.currentTime = 0; al.muted = false; }).catch(() => { al.muted = false; });
    ding('msg', true); ding._t = setTimeout(() => ding('alert', true), 1300);
  });
  $('[data-sndh]', v).onclick = soundHelp;
  $$('#lng button', v).forEach(b => b.onclick = () => { setLang(b.dataset.l); showShell(); setTab('more'); if (S.ch) renderRoom(); });
  $('[data-share]', v).onclick = async () => {
    const url = location.origin + location.pathname;
    const text = L('ONE SPIRIT 2027 스텝 앱이에요. 링크를 눌러 설치해 주세요. (입장 코드는 따로 알려 드려요)', 'ONE SPIRIT 2027 staff app — tap the link to install.');
    try { if (navigator.share) await navigator.share({ title: 'ONE SPIRIT 2027 스텝', text, url }); else { await navigator.clipboard.writeText(text + '\n' + url); toast(L('주소를 복사했어요', 'Link copied')); } } catch (e) {}
  };
  $('[data-reload]', v).onclick = async e => {
    const b = e.currentTarget; b.disabled = true;
    await sync(true);
    b.disabled = false;
    toast(L('새로 고쳤어요', 'Refreshed'));
  };
  $('[data-out]', v).onclick = () => logout(false);
}


function soundHelp() {
  const ios = IOS || !ANDROID;
  const iosSteps = `<ol class="steps"><li>${L('아이폰 <b>설정</b> 앱 → <b>알림</b>', 'Settings → Notifications')}</li><li>${L('목록에서 <b>ONE SPIRIT</b> 누르기', 'Tap ONE SPIRIT')}</li><li>${L('<b>알림 허용</b> · <b>사운드</b> 켜기', 'Turn on Allow Notifications and Sounds')}</li><li>${L('무음 모드(옆 버튼 · 집중 모드)면 소리 대신 진동만 와요', 'Silent mode or Focus will mute it')}</li></ol>`;
  const andSteps = `<ol class="steps"><li>${L('알림이 왔을 때 알림을 <b>길게 누르기</b> → ⚙ 설정', 'Long-press a notification → settings')}</li><li>${L('<b>소리 및 진동</b> (또는 「알림 표시 방식: 소리」) 켜기', 'Turn on Sound and vibration')}</li><li>${L('또는 <b>설정 → 애플리케이션 → Chrome → 알림</b> → <b>jyy20423-cloud.github.io</b> → 소리', 'Or Settings → Apps → Chrome → Notifications → the site → Sound')}</li><li>${L('방해 금지 · 무음 모드면 소리가 안 나요', 'Do Not Disturb mutes it')}</li></ol>`;
  openSheet({ title: L('알림 소리 켜기', 'Notification sound'), body: `<p style="margin:0 0 12px;color:var(--ink2);font-size:14.5px;line-height:1.6">${L('앱을 닫아 두었을 때 오는 알림 소리는 앱이 아니라 <b>폰 설정</b>이 정해요.', 'When the app is closed, the phone decides the sound.')}</p>
    <div class="sec-t" style="margin-top:4px">${ios ? L('아이폰', 'iPhone') : L('안드로이드', 'Android')}</div>${ios ? iosSteps : andSteps}
    <div class="sec-t">${ios ? L('안드로이드', 'Android') : L('아이폰', 'iPhone')}</div>${ios ? andSteps : iosSteps}` });
}

/* ───────── 링크 하나로 설치 (카톡 → Safari/Chrome, 설치 안내) ───────── */
const INAPP = /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|Line\/|NAVER\(inapp|BAND\/|DaumApps|KAKAOSTORY|everytimeApp|; wv\)/i;
const SAFARI_VER = +((UA.match(/Version\/(\d+)/) || [])[1] || 0);
const IPAD = /iPad/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
function escapeInApp() {
  if (!INAPP.test(UA)) return false;
  let tried = false;
  try { tried = sessionStorage.getItem('os.esc') === '1'; sessionStorage.setItem('os.esc', '1'); } catch (e) {}
  if (tried) return false;
  const url = location.href;
  if (/KAKAOTALK/i.test(UA)) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url); return true; }
  if (ANDROID) { location.href = 'intent://' + location.host + location.pathname + location.search + location.hash + '#Intent;scheme=https;package=com.android.chrome;end'; return true; }
  return false;
}
function skipGate() { try { return sessionStorage.getItem('os.browser') === '1'; } catch (e) { return false; } }
function needGate() { return MOBILE && !STANDALONE() && !skipGate(); }
function appUrl() { return location.origin + location.pathname; }
async function copyLink(btn) {
  const url = appUrl();
  try { await navigator.clipboard.writeText(url); toast(L('주소를 복사했어요', 'Link copied')); }
  catch (e) { prompt(L('이 주소를 복사하세요', 'Copy this link'), url); }
  if (btn) btn.blur();
}
let gateMode = '';
function showGate(mode) {
  gateMode = mode || (INAPP.test(UA) ? 'inapp' : IOS ? 'ios' : 'android');
  $('#boot').classList.add('off');
  $('#shell').hidden = true;
  const el = $('#login'); el.hidden = false;
  const icon = n => `<span class="k">${ic(n)}</span>`;
  const head = (t, sub) => `<div class="lg-hero gate-hero"><img src="icons/icon-180.png" alt=""><div class="lg-kick">ONE SPIRIT 2027 · STAFF</div>
    <h1 class="lg-title gate-title">${t}</h1><div class="lg-sub gate-sub">${sub}</div></div>`;
  let body = '', ptr = '';
  if (gateMode === 'inapp') {
    body = head(L('Safari · Chrome에서<br>열어 주세요', 'Open in Safari<br>or Chrome'), L('메시지 앱 안에서는 설치할 수 없어요.', 'Apps can’t be installed from inside a messenger.')) +
      `<ol class="steps">
        <li>${IOS ? L('오른쪽 아래(또는 위) <b>⋯</b> 나 ' + icon('share') + ' 버튼을 누릅니다.', 'Tap <b>⋯</b> or ' + icon('share') + '.') : L('오른쪽 위 <b>⋮</b> 버튼을 누릅니다.', 'Tap <b>⋮</b>.')}</li>
        <li>${IOS ? L('<b>Safari로 열기</b> (또는 기본 브라우저로 열기)를 누릅니다.', 'Choose <b>Open in Safari</b>.') : L('<b>다른 브라우저로 열기</b> → <b>Chrome</b>을 고릅니다.', 'Choose <b>Open in browser</b> → <b>Chrome</b>.')}</li>
      </ol>
      <p class="gate-or">${L('잘 안 되면 주소를 복사해서 ' + (IOS ? 'Safari' : 'Chrome') + ' 주소창에 붙여 넣으세요.', 'Or copy the link and paste it into ' + (IOS ? 'Safari' : 'Chrome') + '.')}</p>
      <button class="btn pri wide" data-copy>${ic('link')} ${L('앱 주소 복사', 'Copy link')}</button>`;
  } else if (gateMode === 'ios') {
    const chrome = /CriOS/.test(UA), other = /FxiOS|EdgiOS|OPiOS/.test(UA);
    const s26 = !chrome && SAFARI_VER >= 26;
    // Safari 주소창 모양은 폰 설정마다 달라서 직접 고르게 함 (iOS 26: 아래 ⋯ / 아래 버튼줄 / 위)
    const guess = IPAD || chrome ? 'top' : s26 ? 'compact' : 'bottom';
    const bar = ['compact', 'bottom', 'top'].includes(store.get('os.iosbar', '')) ? store.get('os.iosbar') : guess;
    const dot = '<i class="hot"></i>';
    const mock = {
      compact: `<div class="sbar"><span class="sb-ic">‹</span><span class="sb-url">jyy20423-cloud.github.io</span><span class="sb-ic on">⋯${dot}</span></div>`,
      bottom: `<div class="sbar two"><span class="sb-url w">jyy20423-cloud.github.io</span><div class="sb-row"><span class="sb-ic">‹</span><span class="sb-ic">›</span><span class="sb-ic on">${ic('share')}${dot}</span><span class="sb-ic">${ic('book')}</span><span class="sb-ic">⧉</span></div></div>`,
      top: `<div class="sbar top"><span class="sb-url">jyy20423-cloud.github.io</span><span class="sb-ic on">${chrome ? ic('share') : '⋯'}${dot}</span></div>`
    };
    const names = { compact: L('주소창 아래 · 오른쪽 ⋯', 'Bottom bar with ⋯'), bottom: L('주소창 아래 · 버튼 한 줄 더', 'Bottom with buttons'), top: L('주소창이 위', 'Address bar on top') };
    const first = {
      compact: L('화면 <b>아래 오른쪽 ⋯</b> 버튼을 누르고 → ' + icon('share') + ' <b>공유</b>를 누릅니다.', 'Tap <b>⋯</b> at the bottom right → ' + icon('share') + ' <b>Share</b>.'),
      bottom: L('화면 <b>아래 가운데</b> ' + icon('share') + ' <b>공유</b> 버튼을 누릅니다.', 'Tap ' + icon('share') + ' <b>Share</b> at the bottom center.'),
      top: L('<b>위쪽 주소창 오른쪽</b>의 ' + (chrome ? icon('share') : '<b>⋯</b>') + ' 버튼 → ' + icon('share') + ' <b>공유</b>를 누릅니다.', 'Tap the button at the right of the top address bar → ' + icon('share') + ' <b>Share</b>.')
    }[bar];
    ptr = bar === 'compact' ? 'br' : bar === 'bottom' ? 'bc' : 'tr';
    if (s26 && ptr !== 'tr') ptr += ' lift';
    body = head(L('홈 화면에 추가하면<br>앱처럼 써요', 'Add it to your<br>Home Screen'), L('설치는 30초면 끝나요. 알림도 이렇게 설치해야 받을 수 있어요.', 'Takes 30 seconds — and it’s needed for notifications.')) +
      (other ? `<p class="gate-or">${L('이 브라우저에서 안 되면 <b>Safari</b>로 열어 주세요.', 'If this doesn’t work, open in <b>Safari</b>.')}</p>` : '') +
      `<div class="sb-pick-t">${L('내 화면 아래 · 위 모양과 같은 것을 눌러 주세요', 'Tap the one that looks like your screen')}</div>
      <div class="sb-pick">${['compact', 'bottom', 'top'].map(k => `<button data-bar="${k}" class="${k === bar ? 'on' : ''}">${mock[k]}<span class="sb-n">${names[k]}</span></button>`).join('')}</div>
      <ol class="steps">
        <li>${first}</li>
        <li>${L('목록을 위로 올려 ' + icon('addbox') + ' <b>홈 화면에 추가</b>를 누릅니다. (안 보이면 <b>더 보기</b> 안에 있어요)', 'Scroll and tap ' + icon('addbox') + ' <b>Add to Home Screen</b> (under <b>More</b> if hidden).')}</li>
        <li>${L('<b>웹 앱으로 열기</b>가 켜져 있으면 그대로 두고 오른쪽 위 <b>추가</b>.', 'Keep <b>Open as Web App</b> on and tap <b>Add</b>.')}</li>
        <li>${L('홈 화면에 생긴 <img class="mini" src="icons/icon-180.png" alt=""> <b>ONE SPIRIT</b> 아이콘으로 엽니다.', 'Open the <img class="mini" src="icons/icon-180.png" alt=""> <b>ONE SPIRIT</b> icon.')}</li>
      </ol>`;
  } else if (gateMode === 'android-done') {
    body = head(L('설치됐어요 🎉', 'Installed 🎉'), L('홈 화면(또는 앱 목록)의 ONE SPIRIT 아이콘으로 열어 주세요. 이 창은 닫아도 돼요.', 'Open ONE SPIRIT from your home screen. You can close this tab.'));
  } else {
    body = head(L('ONE SPIRIT 스텝 앱<br>설치하기', 'Install the<br>ONE SPIRIT app'), L('한 번 누르면 홈 화면에 앱이 생겨요. 알림도 받을 수 있어요.', 'One tap adds it to your home screen.')) +
      (S.installEvt ? `<button class="btn pri wide gate-big" data-inst>${ic('addbox')} ${L('앱 설치', 'Install app')}</button>`
        : `<ol class="steps">
            <li>${L('오른쪽 위 <b>⋮</b> 메뉴를 누릅니다.', 'Tap the <b>⋮</b> menu.')}</li>
            <li>${L('<b>앱 설치</b> 또는 <b>홈 화면에 추가</b> → <b>설치</b>.', 'Tap <b>Install app</b> or <b>Add to Home screen</b>.')}</li>
            <li>${L('홈 화면의 <img class="mini" src="icons/icon-180.png" alt=""> <b>ONE SPIRIT</b> 아이콘으로 엽니다.', 'Open the <b>ONE SPIRIT</b> icon.')}</li></ol>`);
  }
  el.innerHTML = `<div class="lg gate">
    <div class="lg-top"><div class="seg" id="lgLang"><button data-l="ko" class="${S.lang === 'ko' ? 'on' : ''}">한국어</button><button data-l="en" class="${S.lang === 'en' ? 'on' : ''}">English</button></div></div>
    ${body}
    <div class="lg-foot"><button class="gate-skip" data-skip>${L('설치하지 않고 브라우저에서 쓰기', 'Continue in the browser')}</button></div>
  </div>${ptr ? `<div class="ptr ${ptr}" aria-hidden="true">${ic(/^(bc|br)/.test(ptr) ? 'down' : 'up')}</div>` : ''}`;
  $$('#lgLang button', el).forEach(b => b.onclick = () => { setLang(b.dataset.l); showGate(gateMode); });
  $$('[data-bar]', el).forEach(b => b.onclick = () => { store.set('os.iosbar', b.dataset.bar); showGate(gateMode); });
  const c = $('[data-copy]', el); if (c) c.onclick = () => copyLink(c);
  const i = $('[data-inst]', el);
  if (i) i.onclick = async () => {
    const ev = S.installEvt; if (!ev) return;
    ev.prompt();
    try { const r = await ev.userChoice; if (r && r.outcome === 'accepted') { S.installEvt = null; showGate('android-done'); } } catch (e) {}
  };
  $('[data-skip]', el).onclick = () => { try { sessionStorage.setItem('os.browser', '1'); } catch (e) {} showLogin(); loadBoot(); };
}
function askPushOnce() {
  if (store.get('os.pushAsked', false) || pushState() !== 'off') return;
  store.set('os.pushAsked', true);
  const pn = openSheet({
    title: L('알림을 켜 주세요', 'Turn on notifications'),
    body: `<p style="margin:0 0 6px;color:var(--ink2);line-height:1.6">${L('새 메시지, 나에게 맡겨진 할 일, 일정 시작 알림을 폰으로 받아요. 다음 화면에서 <b>허용</b>을 눌러 주세요.', 'Get messages, task assignments and schedule reminders. Tap <b>Allow</b> on the next screen.')}</p>`,
    foot: `<button class="btn ghost" data-x>${L('나중에', 'Later')}</button><button class="btn pri" data-on>${ic('bell')} ${L('알림 켜기', 'Turn on')}</button>`
  });
  $('[data-on]', pn).onclick = e => { const b = e.currentTarget; closeSheet(); enablePush(b); };
}

/* ───────── 시작 ───────── */
function setupSW() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { setupSW.reg = r; r.update().catch(() => {}); }).catch(() => {});
  // 새 버전이 깔리면 한 번 새로 고침 (처음 설치 때는 안 함)
  const had = !!navigator.serviceWorker.controller; let done = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had || done) return; done = true;
    const busy = !$('#sheet').hidden || document.querySelector('textarea:focus, input:focus');
    if (busy) toast(L('새 버전이 있어요 · 앱을 다시 열면 적용돼요', 'Update ready — reopen the app')); else location.reload();
  });
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data && e.data.nav) {
      try { const u = new URL(e.data.nav); if (u.hash) nav(u.hash, false); } catch (err) {}
      sync();
    }
  });
}
function onVis() {
  if (document.visibilityState === 'visible') {
    idle = 0;
    sync();
    if (setupSW.reg) setupSW.reg.update().catch(() => {});
    checkBooks();
    if (S.ch) { markRead(S.ch); closeNotis('c-' + S.ch); }
  } else {
    clearTimeout(syncT); S.soundReady = false;
    if (S.auth) api('sync', { since: S.vers, visible: false }).catch(() => {});
  }
}
function start() {
  applyTheme();
  document.addEventListener('pointerdown', unlockSnd, true);
  document.addEventListener('pointerdown', poke, true);
  document.addEventListener('keydown', poke, true);
  document.addEventListener('keydown', unlockSnd, true);
  document.documentElement.lang = S.lang;
  setupSW();
  addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', onVis);
  addEventListener('online', () => sync());
  addEventListener('resize', () => { if (S.tab === 'book') fitBook(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.installEvt = e; if (gateMode === 'android' && !$('#login').hidden) showGate('android'); });
  addEventListener('appinstalled', () => { S.installEvt = null; if (gateMode && !$('#login').hidden) showGate('android-done'); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#viewer').hidden) { $('#viewer').hidden = true; return; } closeSheet(); } });
  $('#sheet .bk').onclick = closeSheet;
  if (window.visualViewport) { visualViewport.addEventListener('resize', fitRoom); visualViewport.addEventListener('scroll', fitRoom); }
  matchMedia('(min-width: 860px)').addEventListener('change', () => { if (S.auth && !$('#shell').hidden) { const c = S.ch; setTab(S.tab); if (c) { S.ch = null; $('#room').hidden = true; openRoom(c); } fitRoom(); } });
  // 1분마다 「지금 · 다음」 일정과 마감 색을 새로
  setInterval(() => { if (S.auth && (S.tab === 'schedule' || S.tab === 'tasks') && document.visibilityState === 'visible' && $('#sheet').hidden) renderView(false); }, 60000);

  if (escapeInApp()) { setTimeout(() => showGate('inapp'), 1500); return; }
  if (!S.auth && needGate()) { showGate(); loadBoot(); return; }
  if (!S.auth) { showLogin(); loadBoot(); if (new URLSearchParams(location.search).get('page') === 'install') setTimeout(openInstall, 300); return; }
  loadCache();
  showShell();
  route();
  sync();
  afterLogin();
  if (STANDALONE()) setTimeout(askPushOnce, 1800);
}
start();
})();
