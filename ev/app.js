/* EV 충전 · LA 나성순복음교회 — 화면 */
'use strict';
const $ = s => document.querySelector(s);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('ev.' + k)); } catch (e) { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('ev.' + k) : localStorage.setItem('ev.' + k, JSON.stringify(v)); } catch (e) { } }
};
const DEMO = window.EV_DEMO || null;
const BASE = window.EV_BASE || '';
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let auth = store.get('auth'), lang = store.get('lang') || (/^ko/i.test(navigator.language || 'ko') ? 'ko' : 'en');
let S = null, off = 0, scr = 'home', draft = null, intent = 'checkin', here = null, busy = false, outTok = null, outInfo = null, sig = '', installEvt = null, neterr = false;
const L = (k, e) => lang === 'en' ? e : k;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const now = () => Date.now() + off;
const TZ = 'America/Los_Angeles';
const clock = t => {
  const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(new Date(t)).forEach(x => p[x.type] = x.value);
  return lang === 'en' ? `${p.hour}:${p.minute} ${p.dayPeriod}` : `${p.dayPeriod === 'AM' ? '오전' : '오후'} ${p.hour}:${p.minute}`;
};
const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, z = n => String(n).padStart(2, '0'); return `${h}:${z(m)}:${z(s % 60)}`; };
const ms2 = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const span = ms => { const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60), r = m % 60; return L(((h ? h + '시간 ' : '') + (r || !h ? r + '분' : '')).trim(), ((h ? h + ' hr ' : '') + (r || !h ? r + ' min' : '')).trim()); };

const COLORS = [['white', '흰색', 'White', '#F4F6F8'], ['silver', '은색', 'Silver', '#B4BEC5'], ['gray', '회색', 'Gray', '#59656E'], ['black', '검정', 'Black', '#1B2228'], ['blue', '파랑', 'Blue', '#2A5DB8'], ['red', '빨강', 'Red', '#B3261E']];
// 나이트 모드가 색을 뒤집지 못하도록 색을 배경색이 아니라 그림으로 그림
const dot = h => `<img class="dot" alt="" src="data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60'><defs><radialGradient id='g' cx='.36' cy='.28' r='.9'><stop offset='0' stop-color='#fff' stop-opacity='.55'/><stop offset='.45' stop-color='#fff' stop-opacity='0'/><stop offset='1' stop-color='#000' stop-opacity='.22'/></radialGradient></defs><circle cx='30' cy='30' r='29' fill='${h}' stroke='#8397A5' stroke-width='1.500'/><circle cx='30' cy='30' r='29' fill='url(#g)'/></svg>`)}">`;
const cname = c => { const x = COLORS.find(y => y[0] === c) || COLORS[0]; return L(x[1], x[2]); };
const pic = (type, k, c) => `${BASE}img/${type}-${k || 'cuv'}-${c || 'white'}.webp`;

const ERR = {
  BUSY: ['서버가 잠시 바쁩니다. 1~2분 뒤에 다시 눌러 주세요.', 'The server is busy. Please try again in a minute or two.'], AUTH: ['내 정보를 다시 등록해 주세요.', 'Please register again.'],
  NAME: ['이름을 입력해 주세요.', 'Enter your name.'], PHONE: ['전화번호 10자리를 입력해 주세요.', 'Enter a 10-digit phone number.'], EMAIL: ['이메일 주소를 확인해 주세요.', 'Check your email address.'],
  PLATE: ['차 번호판 번호를 입력해 주세요.', 'Enter your license plate number.'], CAR: ['차량 모델을 입력해 주세요.', 'Enter your car model.'],
  NOLOC: ['충전기 위치가 아직 설정되지 않았습니다. 교회 사무실에 알려 주세요.', 'The charger location is not set yet. Please tell the church office.'],
  GPS: ['위치를 확인할 수 없습니다. 위치 권한을 허용해 주세요.', 'We could not get your location. Please allow location access.'],
  ACC: ['위치가 정확하지 않습니다. 충전기 앞 야외에서 다시 눌러 주세요.', 'Your location is not accurate enough. Try again outdoors by the charger.'],
  SUNDAY: ['주일 사용 제한 시간입니다.', 'The charger is closed for Sunday worship.'], TAKEN: ['방금 다른 분이 체크인했습니다.', 'Someone just checked in.'], ALREADY: ['이미 충전 중입니다.', 'You are already charging.'],
  VERIFY: ['이메일로 확인한 뒤에 할 수 있습니다.', 'Please confirm by email first.'],
  TURN: ['먼저 기다리신 분의 차례입니다.', 'Someone ahead of you is up first.'], QUEUE: ['기다리는 분이 있어 연장할 수 없습니다.', 'Someone is waiting, so you cannot extend.'], EARLY: ['아직 권장 시간이 지나지 않았습니다.', 'The recommended time is not over yet.'],
  NOTMINE: ['이 번호로 충전 중인 차가 없습니다. 번호를 확인해 주세요.', 'No car is charging under this number. Please check it.'],
  QFULL: ['대기 자리가 모두 찼습니다.', 'The waitlist is full.'], FREE: ['충전기가 비었습니다. 바로 체크인해 주세요.', 'The charger is free. You can check in now.'], WAIT: ['조금 뒤에 다시 시도해 주세요. (10분)', 'Please try again in 10 minutes.'],
  CODE: ['번호가 맞지 않거나 시간이 지났습니다.', 'That code is wrong or has expired.'], INUSE: ['체크아웃한 뒤에 삭제할 수 있습니다.', 'Check out first, then delete.'], NONE: ['이미 끝난 충전입니다.', 'This session has already ended.'],
  SETUP: ['서버 준비가 끝나지 않았습니다.', 'The server is not ready yet.'], NET: ['연결할 수 없습니다. 인터넷을 확인해 주세요.', 'Could not connect. Check your internet.'], SERVER: ['오류가 났습니다. 다시 시도해 주세요.', 'Something went wrong. Please try again.']
};
const say = e => { if (e.code === 'FAR') return L(`충전기에서 약 ${e.info.m > 2000 ? (e.info.m / 1609).toFixed(1) + '마일' : e.info.m + 'm'} 떨어져 있습니다. ${e.info.r}m 안에서만 할 수 있습니다.`, `You are about ${e.info.m > 2000 ? (e.info.m / 1609).toFixed(1) + ' miles' : e.info.m + ' m'} away. You need to be within ${e.info.r} m of the charger.`); const m = ERR[e.code] || ERR.SERVER; return L(m[0], m[1]); };
const fail = (code, info) => Object.assign(new Error(code), { code, info });

async function api(a, body) {
  const p = Object.assign({ a }, auth ? { id: auth.id, key: auth.key } : {}, body || {});
  let j;
  for (let go = 0; ; go++) {
  if (DEMO) j = await DEMO.call(p);
  else {
    if (!window.EV_API) throw fail('SETUP');
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 30000);
    try { const r = await fetch(window.EV_API, { method: 'POST', body: JSON.stringify(p), redirect: 'follow', cache: 'no-store', signal: ctl.signal }); j = await r.json(); }
    catch (e) { throw fail('NET'); } finally { clearTimeout(tm); }
  }
  if (j.err !== 'BUSY' || go > 1) break;   // 서버가 바쁘면 알아서 다시 시도
  await new Promise(r => setTimeout(r, 1500));
  }
  if (j.more) { if (DEMO) DEMO.call({ a: 'send' }); else fetch(window.EV_API, { method: 'POST', body: '{"a":"send"}', keepalive: true, cache: 'no-store' }).catch(() => { }); }
  if (!j.ok) throw fail(j.err, j.info);
  return j;
}
function take(j) {
  S = j; off = j.now - Date.now(); neterr = false; stale = false; document.body.classList.remove('stale');
  if (!DEMO) store.set('last', { t: Date.now(), off, S: Object.assign({}, j, { me: undefined, cur: j.cur && Object.assign({}, j.cur, { phone: undefined, call: false }) }) });
  if (auth && 'me' in j) { if (j.me) { me = j.me; store.set('me', me); } else { auth = null; me = null; store.set('auth', null); store.set('me', null); } }
}
let me = store.get('me'), stale = false;
// 아이폰: 사파리에서 홈 화면에 추가할 때 등록 정보를 잠깐(30분) 이어 줌
const HOP = 'ev_hop', hopEnd = `; path=${location.pathname}; samesite=strict${location.protocol === 'https:' ? '; secure' : ''}`;
const hopSet = () => { if (!DEMO && ios && !app && auth) document.cookie = `${HOP}=${auth.id}.${auth.key}; max-age=1800${hopEnd}`; };
function hopGet() { const m = document.cookie.match(/(?:^|; )ev_hop=([\w-]+)\.([\w-]+)/); if (!m || DEMO || !app) return; if (!auth) { auth = { id: m[1], key: m[2] }; store.set('auth', auth); } document.cookie = `${HOP}=; max-age=0${hopEnd}`; }
// 지난번 화면을 먼저 보여 주고 바로 새로 확인 (10분 안의 것만)
function warm() { const l = DEMO ? null : store.get('last'); if (l && l.S && l.S.cfg && Date.now() - l.t < 6e5 && Date.now() >= l.t) { S = l.S; off = l.off; stale = true; document.body.classList.add('stale'); } }

let polling = false;
async function poll() {
  if (polling || busy || document.hidden) return;
  polling = true;
  try { const j = await api('state'); if (!busy) { take(j); refresh(); } }
  catch (e) { if (stale) { stale = false; S = null; document.body.classList.remove('stale'); neterr = false; } if (!neterr) { neterr = true; if (!S) draw(); } }
  finally { polling = false; }
}

/* ───────── 도구 ───────── */
let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), Math.max(3200, m.length * 90)); }
function ask(title, body, yes, danger) {
  return new Promise(ok => {
    const d = document.createElement('dialog');
    d.innerHTML = `<h2 class="mid">${esc(title)}</h2><p>${esc(body)}</p><button class="btn ${danger ? 'o' : 'p'}" value="1">${esc(yes)}</button><button class="btn s" value="">${L('취소', 'Cancel')}</button>`;
    d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) d.close(b.value); });
    d.addEventListener('close', () => { d.remove(); ok(!!d.returnValue); });
    document.body.append(d); d.showModal();
  });
}
// 화면을 여는 순간 미리 재기 시작하고, 1분 안의 값은 다시 씀 (서버로는 체크인 · 대기 · 찾기를 누를 때만 보냄)
let posP = null, posT = 0;
function locate() {
  if (posP && Date.now() - posT < 60000) return posP;
  posT = Date.now(); const p = posP = locateNow(); p.catch(() => { if (posP === p) posP = null; }); return p;
}
function locateNow() {
  if (DEMO) return Promise.resolve(DEMO.at);
  return new Promise((ok, no) => {
    if (!navigator.geolocation) return no(fail('GPS'));
    let best = null, id, done = false;
    const end = () => { if (done) return; done = true; navigator.geolocation.clearWatch(id); clearTimeout(tm); best ? ok(best) : no(fail('GPS')); };
    const tm = setTimeout(end, 25000);
    id = navigator.geolocation.watchPosition(p => {
      const c = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy };
      if (!best || c.acc < best.acc) best = c;
      if (best.acc <= 40) end(); else if (!best.t) { best.t = 1; setTimeout(end, 3500); }
    }, e => { if (e.code === 1) best = null; if (e.code !== 2) end(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 13000 });
  });
}
const dist = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2); return 12742000 * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y)); };
const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

async function act(btn, fn) {
  if (busy) return;
  busy = true; if (btn) btn.classList.add('busy');
  try { await fn(); } catch (e) {
    if (e.code === 'AUTH') { auth = null; me = null; store.set('auth', null); store.set('me', null); }
    if (['FAR', 'ACC', 'GPS', 'NOLOC'].includes(e.code)) posP = null;
    toast(e.code ? say(e) : (console.error(e), say(fail('SERVER'))));
    if (['TAKEN', 'NONE', 'QFULL', 'FREE', 'TURN', 'SUNDAY', 'ALREADY', 'AUTH'].includes(e.code)) { try { take(await api('state')); } catch (x) { } if (!FORM[scr] || e.code !== 'AUTH') go('home', true); }
  } finally { busy = false; if (btn) btn.classList.remove('busy'); }
}

// 화면을 먼저 바꾸고 서버에 보냄. 안 되면 원래대로 되돌리고 알림
async function quick(change, a, msg) {
  if (busy) return; busy = true;
  const old = S; S = JSON.parse(JSON.stringify(S)); change(); scr = 'home'; draw(); scrollTo(0, 0);
  try { take(await api(a)); refresh(); toast(msg); }
  catch (e) { S = old; draw(); toast(e.code ? say(e) : say(fail('SERVER'))); busy = false; poll(); } finally { busy = false; }
}

/* ───────── 푸시 ───────── */
const keyBytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function subscribe(test) {
  const reg = await navigator.serviceWorker.ready, k = keyBytes(S.cfg.vapid);
  let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options && sub.options.applicationServerKey && b64u(sub.options.applicationServerKey) !== S.cfg.vapid) { await sub.unsubscribe(); sub = null; }
  sub = sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  await api('push', { test: test ? 1 : 0, sub: { endpoint: sub.endpoint, p256dh: b64u(sub.getKey('p256dh')), auth: b64u(sub.getKey('auth')) } });
  store.set('push', sub.endpoint + auth.id);
}
// 체크인 · 대기 등록을 누르는 순간 알림을 자동으로 연결 (휴대폰이 처음 한 번만 허용 여부를 물어봄)
function askPush() {
  try { if (!DEMO && canPush && Notification.permission === 'default' && (!ios || app)) return Notification.requestPermission().catch(() => { }); } catch (e) { }
  return Promise.resolve();
}
// 홈 화면에서 열 때마다 구독이 살아 있는지 조용히 확인
async function resub() { try { if (!DEMO && auth && S && S.cfg.vapid && canPush && Notification.permission === 'granted' && (!ios || app)) { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (!sub || store.get('push') !== sub.endpoint + auth.id || !(me && me.push)) await subscribe(false); } } catch (e) { console.warn(e); } }

/* ───────── 화면 조각 ───────── */
const I = (d, s) => `<svg aria-hidden="true" width="${s || 24}" height="${s || 24}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const IC = { back: 'M15 5l-7 7 7 7', tel: 'M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2', msg: 'M4 5h16v11H10l-5 4v-4H4z', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.500-6 8-6s8 2 8 6', share: 'M12 15V3m0 0L8 7m4-4l4 4M6 11H5v10h14V11h-1', plus: 'M4 4h16v16H4zM12 8v8M8 12h8', dots: 'M12 5h.01M12 12h.01M12 19h.01' };
const btn = (t, a, k, x) => `<button class="btn ${k || 'p'}" data-a="${a}" ${x || ''}>${t}</button>`;
const top_ = () => `<header class="top"><div><h1>${L('EV 충전', 'EV Charging')}</h1><div class="sub">${L('LA 나성순복음교회', 'LA Full Gospel Church')}</div></div><div class="r"><button class="sq" data-a="lang">${lang === 'en' ? '한국어' : 'EN'}</button><button class="sq" data-a="me" aria-label="${L('내 정보', 'My info')}">${I(IC.user, 22)}</button></div></header>`;
const head = (t, chip, back) => `<header class="top"><div class="l">${back === false ? '' : `<button class="ib back" data-a="back" aria-label="${L('뒤로', 'Back')}">${I(IC.back)}</button>`}<h1>${t}</h1></div>${chip || ''}</header>`;
const chip = (t, c) => `<span class="chip ${c}">${t}</span>`;
const rows = a => `<div class="card">${a.map(([k, v]) => `<div class="row"><span>${k}</span><span>${v}</span></div>`).join('')}</div>`;
const stage = (cls, src, alt) => `<div class="stage ${cls}"><img src="${src}" alt="${esc(alt)}"></div>`;
const act_ = h => `<div class="act">${h}</div>`;
const carCard = (m, edit) => `<div class="card mycar"><img src="${pic('car', m.kind, m.color)}" alt=""><div class="t"><b>${esc(m.car)}</b><span>${cname(m.color)}</span></div>${edit ? `<button class="lk" data-a="car">${L('변경', 'Edit')}</button>` : ''}</div>`;
const queue = () => `<div class="ttl"><h2>${L('대기 순서', 'Waitlist')}</h2><span>${L(`${S.cfg.queueMax}명까지`, `Up to ${S.cfg.queueMax}`)}</span></div><div class="card">${Array.from({ length: Math.max(S.cfg.queueMax, S.q.length) }, (_, i) => { const x = S.q[i]; return x ? `<div class="q ${x.mine ? 'me' : ''}"><i>${i + 1}</i><b>${esc(x.name)}${x.mine ? L(' (나)', ' (you)') : ''}</b><span>${x.until ? L('체크인 차례', 'Checking in') : x.mine ? L('내 순서', 'Your spot') : L('대기 중', 'Waiting')}</span></div>` : `<div class="q no"><i>${i + 1}</i><b>${L('비어 있음', 'Open')}</b></div>`; }).join('')}</div>`;
// 누구나 보는 화면: 지금 체크인한 차
const curShot = (x, late) => stage('plug', pic(late ? 'late' : 'plug', x.kind, x.color), L('체크인한 차', 'Checked-in car'));
const idCard = x => `<div class="card idc"><span>${L('지금 충전 중인 분', 'Charging now')}</span><div><b>${esc(L(x.name + ' 님', x.name))}</b></div><div class="c2"><b>${esc(x.car)}</b>${dot((COLORS.find(c => c[0] === x.color) || COLORS[0])[3])}${cname(x.color)}</div><div class="c2 tot"><span>${L('누적 충전 시간', 'Total charging time')}</span><b data-tot="${x.tot || 0},${x.start}"></b></div></div><p class="note warn">${L('다른 차가 있다면 체크인하지 않은 차입니다.', 'If a different car is at the charger, it has not checked in.')}</p>`;
const vacantNote = () => S.cur.end < now() ? `<p class="note">${L('차가 이미 없나요?', 'Is the spot already empty?')} <button class="lk" data-a="vacant">${L('자리가 비어 있어요', 'The spot is empty')}</button></p>` : '';

const LIVE = {
  home() {
    if (S.cur && S.cur.mine) return LIVE.mine();
    const w = S.q.find(x => x.mine);
    if (w) return w.until ? LIVE.turn(w) : LIVE.waiting();
    if (S.blocked) return top_() + stage('box', BASE + 'img/closed.webp', '') + `<div class="mt">${chip(L('사용 제한', 'Closed'), 'gy')}</div><h2 class="big">${L(`주일은 ${clock(S.blocked)}부터<br>충전할 수 있습니다`, `Opens at ${clock(S.blocked)} today`)}</h2><div class="card pad" style="font-size:18px;font-weight:500;line-height:1.6">${esc(L(S.cfg.sunMsg, S.cfg.sunMsgEn))}</div>` + mineLink() + act_(btn(L(`${clock(S.blocked)}에 체크인 열림`, `Check-in opens at ${clock(S.blocked)}`), '', 's', 'disabled'));
    if (S.cur) return LIVE.inuse();
    if (S.q.length) return top_() + stage('box', BASE + 'img/home.webp', '') + `<div class="mt">${chip(L('다음 분 차례', 'Reserved'), 'bl')}</div><h2 class="big">${L('다음 분을 기다리고 있습니다', 'Waiting for the next person')}</h2><p class="sm">${esc(L(`${S.q[0].name} 님이 ${clock(S.q[0].until)}까지 체크인할 수 있습니다`, `${S.q[0].name} has until ${clock(S.q[0].until)} to check in`))}</p>` + queue() + joinAct();
    return top_() + stage('box', BASE + 'img/home.webp', L('비어 있는 충전기', 'Available charger')) + `<div class="mt">${chip(L('사용 가능', 'Available'), 'gr')}</div><h2 class="big">${L('지금 충전할 수 있습니다', 'Ready to charge')}</h2><p class="sm">${L(`다음 분을 위해 ${S.cfg.hours}시간 사용을 권장합니다. 기다리는 분이 없으면 더 쓰셔도 됩니다.`, `Please keep it to about ${S.cfg.hours} hours, unless no one is waiting.`)}</p><p class="note warn">${L('차가 꽂혀 있다면 체크인하지 않은 차입니다. 본인이 사용하실 때에는 서로의 편리한 사용을 위해 체크인해 주세요.', 'If a car is plugged in right now, it has not checked in. When you use the charger, please check in so charging is easy for everyone.')}</p>`
      + (me ? carCard(me, true) : '') + act_(btn(L('체크인하기', 'Check in'), 'startIn') + (me ? '' : `<p class="note c" style="margin:0">${L('등록은 처음 한 번만 하면 됩니다. 다음부터는 바로 체크인합니다.', 'You only register once. Next time, just check in.')}</p>`) + addLink());
  },
  inuse() {
    const x = S.cur, late = x.end < now();
    return top_() + curShot(x, late) + `<div class="mt">${late ? chip(L('권장 시간 지남', 'Over suggested time'), 'or') : chip(L('사용 중', 'In use'), 'bl')}</div><h2 class="big">${late ? L('곧 자리가 날 예정입니다', 'Should be free soon') : L(`${clock(x.end)}에 끝날 예정입니다`, `Expected to end at ${clock(x.end)}`)}</h2><p class="sm"><span data-left="${x.end}"></span></p>` + idCard(x) + mineLink() + queue() + vacantNote() + joinAct();
  },
  mine() {
    const x = S.cur, over = x.end <= now(), hurry = S.q.length || S.blocked, late = over && hurry, free = over && !hurry;
    return head(L('내 충전', 'My charge'), late ? chip(L('권장 시간 지남', 'Time is up'), 'or') : free ? chip(L('계속 충전 가능', 'OK to stay'), 'gr') : chip(L('충전 중', 'Charging'), 'bl'), false) + stage('plug', pic(late ? 'late' : 'plug', x.kind, x.color), L('충전 중인 내 차', 'Your car charging'))
      + `<p class="sm mt" style="font-weight:500">${over ? L('권장 시간이 지난 지', 'Past suggested time') : L('남은 권장 시간', 'Suggested time left')}</p><div class="time" data-${over ? 'up' : 'down'}="${x.end}" role="timer"></div><div class="bar ${late ? 'late' : ''}"><i data-bar="${x.start},${x.end}"></i></div><div class="ends"><span>${L(clock(x.start) + ' 시작', 'Started ' + clock(x.start))}</span><span>${L(clock(x.end) + ' 권장 종료', 'Ends ' + clock(x.end))}</span></div>`
      + (late ? `<h2 class="mid mt">${S.blocked ? L('주일 사용 제한 시간입니다. 차를 옮겨 주세요', 'Closed for Sunday worship. Please move your car') : L('다음 분을 위해 차를 옮겨 주세요', 'Please move your car for the next person')}</h2><p class="sm">${S.q.length ? L(`${S.q.length}명이 기다리고 있습니다. `, `${S.q.length} waiting. `) : ''}${L(`옮길 때까지 ${S.cfg.repeatMin}분마다 알려 드립니다.`, `We will remind you every ${S.cfg.repeatMin} minutes until you check out.`)}</p>` : free ? `<h2 class="mid mt">${L('기다리는 분이 없어 계속 충전하셔도 됩니다', 'No one is waiting, so you can keep charging')}</h2><p class="sm">${L('기다리는 분이 생기면 알려 드립니다.', 'We will tell you when someone joins the waitlist.')}</p>` : '')
      + rows([[L('차량', 'Car'), `${esc(x.car)} · ${cname(x.color)}`], [L('대기', 'Waiting'), S.q.length ? L(`${S.q.length}명`, String(S.q.length)) : L('없음', 'None')], [L('누적 충전 시간', 'Total charging time'), `<span data-tot="${x.tot || 0},${x.start}"></span>`], [L('다음 알림', 'Next alert'), x.next ? clock(x.next) : L('기다리는 분이 생기면', 'When someone is waiting')]])
      + addCard()
      + act_(btn(L('차 뺐어요, 체크아웃', 'I moved my car'), 'checkout', late ? 'o' : 'p'));
  },
  waiting() {
    const i = S.q.findIndex(x => x.mine), x = S.cur, late = x && x.end < now(), tel = x && x.phone ? x.phone.replace(/[^\d+]/g, '') : '';
    const hot = x && x.nudged && now() - x.nudged < 6e5;
    return head(L('내 대기', 'My spot'), chip(L(`${i + 1}번째`, `No. ${i + 1}`), 'bl'), false) + (x ? `<div class="card own"><span class="sm">${L('지금 충전 중인 분', 'Charging now')}</span><img src="${pic('car', x.kind, x.color)}" alt=""><div class="n"><b>${esc(L(x.name + ' 님', x.name))}</b><span>${late ? L('권장 시간 지남', 'Time is up') : L(clock(x.end) + ' 종료 예정', 'Until ' + clock(x.end))}</span></div><p class="sm">${cname(x.color)} ${esc(x.car)}${x.phone ? '<br>' + esc(x.phone) : ''}</p>${x.phone ? `<div class="tri"><a href="tel:${tel}">${I(IC.tel, 22)}${L('전화하기', 'Call')}</a><a href="sms:${tel}">${I(IC.msg, 22)}${L('문자', 'Text')}</a><button class="m" data-a="nudge" ${hot ? 'disabled' : ''}>${I(IC.bell, 22)}${hot ? L('알림 보냄', 'Sent') : L('차 빼 주세요', 'Please move')}</button></div>` : `<p class="note" style="margin:12px 0 0">${late ? L('다음 순서가 되면 연락 버튼이 나옵니다.', 'You can contact the driver when you are next in line.') : L(`${clock(x.end)}이 지나도 차가 있으면, 다음 순서인 분께 연락 버튼이 나옵니다.`, `If the car is still here after ${clock(x.end)}, the next person in line can contact the driver.`)}</p>`}</div>` : `<div class="card pad"><h2 class="mid">${L('앞 분의 체크인을 기다리고 있습니다', 'Waiting for the person ahead to check in')}</h2></div>`)
      + queue() + (x ? vacantNote() : '') + `<p class="note">${L(`차례가 되면 알려 드립니다. ${S.cfg.turnMin}분 안에 체크인해 주세요.`, `We will tell you when it is your turn. You will have ${S.cfg.turnMin} minutes to check in.`)}</p>` + addCard() + act_(btn(L('대기 취소', 'Leave waitlist'), 'leave', 's'));
  },
  turn(w) {
    const C = 2 * Math.PI * 118;
    return head(L('내 대기', 'My spot'), chip(L('내 차례', 'Your turn'), 'gr'), false) + `<h2 class="big c" style="margin-top:24px">${L('충전할 차례입니다', 'It is your turn')}</h2><p class="sm c">${L('충전기로 오셔서 체크인해 주세요', 'Come to the charger and check in')}</p><div class="ring"><svg aria-hidden="true" viewBox="0 0 270 270"><circle cx="135" cy="135" r="118" fill="#fff" stroke="#CFD9DF" stroke-width="14"/><circle data-ring="${w.until}" cx="135" cy="135" r="118" fill="none" stroke="#1450E0" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C} ${C}" transform="rotate(-90 135 135)"/></svg><div><span>${L('남은 시간', 'Time left')}</span><b data-short="${w.until}" role="timer"></b></div></div><p class="sm c" style="margin-top:26px">${L('시간이 지나면 다음 분께 넘어갑니다', 'After that, the next person gets the spot')}</p>` + act_(btn(L('다음 분께 넘기기', 'Pass to the next person'), 'leave', 's') + btn(L('체크인하기', 'Check in'), 'turnIn'));
  }
};
const addable = () => !DEMO && !app && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
const addLink = () => addable() ? `<button class="lk" data-a="install0">${L('홈 화면에 앱 추가하기', 'Add the app to your home screen')}</button>` : '';
const addCard = () => (addable() ? `<div class="card addc"><img src="${BASE}icons/icon-192.png" alt=""><div class="t"><b>${L('홈 화면에 앱 추가', 'Add to Home Screen')}</b><span>${ios ? L('추가하면 앱 알림이 옵니다', 'Needed for app notifications') : L('한 번에 열고 알림도 받습니다', 'One tap to open, with alerts')}</span></div><button class="lk" data-a="install0">${L('추가하기', 'Add')}</button></div>` : '') + (!DEMO && canPush && (!ios || app) && Notification.permission === 'denied' ? `<p class="note">${L('휴대폰에서 이 앱의 알림이 막혀 있어 이메일로만 알려 드립니다.', 'Notifications are blocked on this phone, so we will email you instead.')}</p>` : '');
// 이 휴대폰이 기억하지 못하는 분도 (다른 브라우저, 새로 설치한 앱) 어디서나 체크아웃할 수 있게
const mineLink = () => S.cur && !me ? `<p class="note">${L('충전 중인 분이 본인인가요?', 'Is this your car?')} <button class="lk" data-a="outMine">${L('체크아웃하기', 'Check out')}</button></p>` : '';
const joinAct = () => act_(S.blocked ? '' : S.q.length >= S.cfg.queueMax ? btn(L('대기 자리가 찼습니다', 'Waitlist is full'), '', 's', 'disabled') : btn(L(`${S.q.length + 1}번으로 대기하기`, `Join as No. ${S.q.length + 1}`), 'startJoin') + (me ? '' : `<p class="note c" style="margin:0">${L('등록은 처음 한 번만 하면 됩니다. 다음부터는 바로 체크인합니다.', 'You only register once. Next time, just check in.')}</p>`));

const fld = (id, label, v, x) => `<div class="f"><label for="${id}">${label}</label><input id="${id}" value="${esc(v)}" ${x || ''}></div>`;
const FORM = {
  phone() {
    if (intent === 'out') return head(L('체크아웃', 'Check out')) + `<h2 class="big">${L('전화번호를 입력해 주세요', 'Enter your phone number')}</h2><p class="sm">${L('체크인할 때 쓴 번호를 넣어 주세요. 충전기에서 멀리 있어도 됩니다.', 'Use the number you checked in with. You can check out from anywhere.')}</p>`
      + fld('tel', L('전화번호', 'Phone'), draft.phone, 'type="tel" inputmode="tel" maxlength="20" autocomplete="tel" style="font-size:22px;height:60px"') + act_(btn(L('다음', 'Next'), 'find'));
    return head(intent === 'join' ? L('대기 등록', 'Join waitlist') : intent === 'edit' ? L('내 정보', 'My info') : L('체크인', 'Check in')) + `<h2 class="big">${L('전화번호를 입력해 주세요', 'Enter your phone number')}</h2><p class="sm">${L('등록한 번호면 이름과 차를 바로 불러옵니다. 처음이면 한 번만 등록하면 됩니다.', 'If you have registered, we will load your name and car. If not, you only register once.')}</p>`
      + fld('tel', L('전화번호', 'Phone'), draft.phone, 'type="tel" inputmode="tel" maxlength="20" autocomplete="tel" style="font-size:22px;height:60px"') + act_(btn(L('다음', 'Next'), 'find') + `<button class="lk" data-a="restore">${L('전화번호가 바뀌었어요', 'My number changed')}</button>`);
  },
  car() {
    const d = draft, mk = CARS[d.make] || null, other = d.make === '기타';
    return head(L('내 차 등록', 'My car')) + stage('car', pic('car', d.kind, d.color), L('선택한 차', 'Selected car'))
      + `<div class="ttl" style="margin-top:14px"><h2 style="font-size:21px">${esc(d.car || L('차를 골라 주세요', 'Choose your car'))}</h2><span>${cname(d.color)}</span></div>
      <div class="two"><div class="f"><label for="mk">${L('제조사', 'Make')}</label><select id="mk"><option value="">${L('선택', 'Select')}</option>${Object.keys(CARS).map(k => `<option value="${k}" ${k === d.make ? 'selected' : ''}>${L(k, CARS[k].en)}</option>`).join('')}<option value="기타" ${other ? 'selected' : ''}>${L('기타', 'Other')}</option></select></div>
      ${other ? `<div class="f"><label for="kd">${L('차종', 'Body type')}</label><select id="kd">${KINDS.map(k => `<option value="${k[0]}" ${k[0] === d.kind ? 'selected' : ''}>${L(k[1], k[2])}</option>`).join('')}</select></div>` : `<div class="f"><label for="md">${L('모델', 'Model')}</label><select id="md" ${mk ? '' : 'disabled'}><option value="">${L('선택', 'Select')}</option>${mk ? mk.m.map(m => `<option ${m[0] === d.model ? 'selected' : ''} value="${esc(m[0])}">${esc(L(m[0], m[2] || m[0]))}</option>`).join('') : ''}</select></div>`}</div>
      ${other ? fld('cn', L('차 이름', 'Car name'), d.car, `maxlength="30" autocomplete="off" placeholder="${L('예: 폴스타 2', 'e.g. Polestar 2')}"`) : ''}
      <div class="lab" style="margin-top:16px">${L('색상', 'Color')}</div><div class="sw">${COLORS.map(c => `<button data-a="color" data-v="${c[0]}" aria-pressed="${c[0] === d.color}">${dot(c[3])}<span>${L(c[1], c[2])}</span></button>`).join('')}</div>
      ${fld('pl', L('차 번호판 번호', 'License plate'), d.plate || '', 'maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" style="text-transform:uppercase" placeholder="' + L('예: 8ABC123', 'e.g. 8ABC123') + '"')}<p class="note" style="margin-top:6px">${L('번호판 번호는 관리자만 봅니다. 다른 이용자에게는 보이지 않습니다.', 'Only the church admin can see your plate number.')}</p>
      <p class="note">${L('이름과 차 정보는 충전하는 동안 누구에게나 보입니다.', 'Anyone can see your name and car while you charge.')}</p>` + act_(btn(me ? L('저장', 'Save') : L('다음', 'Next'), 'carNext'));
  },
  info() {
    const d = draft, j = intent === 'join', edit = intent === 'edit';
    return head(edit ? L('내 정보', 'My info') : j ? L('대기 등록', 'Join waitlist') : L('체크인', 'Check in')) + carCard(d, true)
      + fld('nm', L('이름', 'Name'), d.name, 'maxlength="30" autocomplete="name"') + fld('tel', L('전화번호', 'Phone'), d.phone, 'type="tel" maxlength="20" autocomplete="tel"' + (me && me.lim ? ' disabled' : '')) + fld('em', L('이메일', 'Email'), d.email, 'type="email" maxlength="80" autocomplete="email" autocapitalize="off"' + (me && me.lim && me.email ? ' disabled' : ''))
      + (edit && me ? rows([[L('누적 충전 시간', 'Total charging time'), `${span((me.tot || 0) * 6e4)}${me.cnt ? L(` (${me.cnt}회)`, ` (${me.cnt} times)`) : ''}`]]) : '')
      + (edit || j ? '' : rows([[L('시작', 'Start'), L('지금', 'Now')], [L('권장 종료', 'Suggested end'), `${clock(S.planEnd)} (${span(S.planEnd - now())})`]]) + (S.planEnd - now() < S.cfg.hours * 36e5 - 9e4 ? `<p class="note" style="color:#A83406;font-weight:600">${L('주일 사용 제한 때문에 이 시각 전에 차를 빼 주세요.', 'Please move your car by then. The charger closes for Sunday worship.')}</p>` : ''))
      + `<p class="note">${L(`${S ? S.cfg.hours : 3}시간이 지나도 차가 있으면, 다음 대기자가 연락할 수 있도록 전화번호가 보일 수 있습니다. 이메일은 알림에만 쓰입니다.`, `If your car is still here after ${S ? S.cfg.hours : 3} hours, the next person in line may see your phone number so they can reach you.`)}</p>`
      + act_(edit ? btn(L('저장', 'Save'), 'saveInfo') + `${addable() ? `<button class="lk" data-a="install0">${L('홈 화면에 앱 추가하기', 'Add the app to your home screen')}</button>` : ''}${me && me.lim ? `<button class="lk" data-a="restore">${L('이메일 · 전화번호 변경, 정보 삭제', 'Change contact or delete info')}</button>` : `<button class="lk" style="color:#A83406" data-a="forget">${L('내 정보 삭제', 'Delete my info')}</button>`}` : btn(j ? L('대기 등록', 'Join waitlist') : L('충전 시작', 'Start charging'), 'submit'));
  },
  restore() {
    return head(L('이메일로 확인', 'Confirm by email')) + `<p class="sm mt">${L('등록할 때 쓴 이메일로 6자리 번호를 보내 드립니다.', 'We will email you a 6-digit code.')}</p>` + fld('em', L('이메일', 'Email'), (draft && draft.re) || '', 'type="email" autocomplete="email" autocapitalize="off"') + (draft && draft.sent ? fld('cd', L('6자리 번호', '6-digit code'), '', 'inputmode="numeric" autocomplete="one-time-code" maxlength="6"') : '') + act_(draft && draft.sent ? btn(L('확인', 'Confirm'), 'codeOk') : btn(L('번호 받기', 'Send code'), 'codeGo'));
  },
  install() {
    hopSet();
    const st = ios ? [L(`Safari 화면 아래의 공유 버튼 ${I(IC.share, 20)}을 누릅니다`, `Tap the share button ${I(IC.share, 20)} in Safari`), L(`「홈 화면에 추가」 ${I(IC.plus, 20)}를 누릅니다`, `Tap “Add to Home Screen” ${I(IC.plus, 20)}`), L('홈 화면의 EV 충전 아이콘으로 다시 엽니다', 'Open EV Charging from your Home Screen'), L('알림을 허용할지 물으면 「허용」을 누릅니다. 내 정보가 안 보이면 체크인할 때 전화번호만 넣으면 됩니다', 'When asked about notifications, tap “Allow”. If your info is missing, just enter your phone number at check-in')]
      : [L(`브라우저 메뉴 ${I(IC.dots, 20)}를 누릅니다`, `Open the browser menu ${I(IC.dots, 20)}`), L('「홈 화면에 추가」 또는 「앱 설치」를 누릅니다', 'Tap “Add to Home screen” or “Install app”'), L('홈 화면의 EV 충전 아이콘으로 엽니다', 'Open EV Charging from your home screen'), L('알림을 허용할지 물으면 「허용」을 누릅니다', 'When asked about notifications, tap “Allow”')];
    return head(L('앱으로 설치하기', 'Install the app')) + `<div style="text-align:center;margin-top:22px"><img src="${BASE}icons/icon-192.png" width="104" height="104" alt="" style="border-radius:24px;box-shadow:0 14px 28px rgba(16,32,44,.24)"></div><h2 class="big c">${L('홈 화면에 추가하면<br>앱 알림을 받을 수 있습니다', 'Add it to your Home Screen to get notifications')}</h2><div class="card"><ol class="steps">${st.map(x => `<li><span>${x}</span></li>`).join('')}</ol></div>` + act_(installEvt ? btn(L('지금 설치', 'Install now'), 'install') : btn(L('확인', 'OK'), 'back'));
  },
  out() {
    if (!outInfo) return `<div class="boot">${L('확인하고 있습니다…', 'Checking…')}</div>`;
    if (outInfo.done || !outInfo.live) return head(L('체크아웃', 'Check out'), '', false) + stage('box', BASE + 'img/home.webp', '') + `<h2 class="big">${outInfo.done ? L('체크아웃되었습니다', 'You are checked out') : L('이미 끝난 충전입니다', 'This session has already ended')}</h2><p class="sm">${outInfo.done ? L('다음 분을 위해 차를 옮겨 주셔서 감사합니다.', 'Thank you for making room for the next person.') : ''}</p>` + act_(btn(L('처음으로', 'Home'), 'home', 's'));
    return head(L('체크아웃', 'Check out'), '', false) + stage('plug', pic(outInfo.end < now() ? 'late' : 'plug', outInfo.kind, outInfo.color), '') + `<h2 class="big">${L('차를 옮기셨나요?', 'Did you move your car?')}</h2><p class="sm">${esc(L(outInfo.name + ' 님 · ', outInfo.name + ' · ') + outInfo.car)} · ${L(clock(outInfo.start) + ' 시작', 'Started ' + clock(outInfo.start))}</p>` + act_(btn(L('차 뺐어요, 체크아웃', 'Yes, I moved my car'), 'outGo', 'o') + btn(L('앱으로 가기', 'Open the app'), 'home', 's'));
  }
};

/* ───────── 그리기 ───────── */
function draw() {
  const el = $('#app'), old = {}; el.querySelectorAll('img').forEach(i => { old[i.src] = i; });
  document.documentElement.lang = lang;
  if (FORM[scr]) { el.innerHTML = FORM[scr](); }
  else if (!S) { el.innerHTML = `<div class="boot"><img src="${BASE}icons/icon-192.png" alt=""><p>${neterr ? say(fail(window.EV_API || DEMO ? 'NET' : 'SETUP')) : L('불러오고 있습니다…', 'Loading…')}</p>${neterr ? `<button class="lk" data-a="retry">${L('다시 시도', 'Try again')}</button>` : ''}</div>`; }
  else { el.innerHTML = LIVE.home(); sig = sign(); }
  // 같은 그림은 다시 만들지 않고 그대로 써서 깜빡이지 않게
  el.querySelectorAll('img').forEach(i => { const o = old[i.src]; if (o && o.complete && o.className === i.className && o.getAttribute('style') === i.getAttribute('style')) { delete old[i.src]; o.alt = i.alt; i.replaceWith(o); } });
  second();
}
const sign = () => JSON.stringify([S.cur, S.q, S.blocked, S.cfg, me, lang, S.cur && S.cur.end <= now(), here]);
function refresh() { if (FORM[scr]) return; if (sign() !== sig) { const y = scrollY; draw(); scrollTo(0, y); } }
function second() {
  const t = now();
  document.querySelectorAll('[data-down]').forEach(e => { const l = e.dataset.down - t; if (l <= 0) return setTimeout(() => { sig = ''; refresh(); poll(); }, 0); e.textContent = hms(l); });
  document.querySelectorAll('[data-up]').forEach(e => e.textContent = hms(t - e.dataset.up));
  document.querySelectorAll('[data-short]').forEach(e => { const l = e.dataset.short - t; e.textContent = ms2(l); if (l <= 0 && !e.dataset.z) { e.dataset.z = 1; poll(); } });
  document.querySelectorAll('[data-ring]').forEach(e => { const C = 2 * Math.PI * 118; e.setAttribute('stroke-dasharray', Math.max(0, Math.min(1, (e.dataset.ring - t) / (S.cfg.turnMin * 6e4))) * C + ' ' + C); });
  document.querySelectorAll('[data-bar]').forEach(e => { const [a, b] = e.dataset.bar.split(',').map(Number); e.style.width = Math.max(2, Math.min(100, (t - a) / (b - a) * 100)) + '%'; });
  document.querySelectorAll('[data-tot]').forEach(e => { const [a, b] = e.dataset.tot.split(',').map(Number), s = span(a * 6e4 + Math.max(0, t - b)); if (e.textContent !== s) e.textContent = s; });
  document.querySelectorAll('[data-left]').forEach(e => { const l = e.dataset.left - t; e.textContent = l > 0 ? L(span(l) + ' 남음', span(l) + ' left') : L(span(-l) + ' 지남', span(-l) + ' over'); });
}
function go(s, rep) {
  if (FORM[s] && scr !== s) { rep ? history.replaceState({ s }, '') : history.pushState({ s }, ''); }
  else if (s === 'home') history.replaceState({ s: 'home' }, '', location.pathname + location.search);
  scr = s; draw(); scrollTo(0, 0);
}
addEventListener('popstate', e => { scr = (e.state && e.state.s) || 'home'; if (FORM[scr] && !draft && scr !== 'install') scr = 'home'; draw(); });

const carKo = (k, x) => k.includes('/') ? x[0] : k + ' ' + x[0], carEn = (k, x) => k.includes('/') ? x[2] || x[0] : CARS[k].en + ' ' + (x[2] || x[0]);
function mkDraft() {
  const m = me || {}; let make = '', model = '';
  for (const k in CARS) for (const x of CARS[k].m) if (m.car && (m.car === carKo(k, x) || m.car === carEn(k, x))) { make = k; model = x[0]; }
  if (m.car && !make) make = '기타';
  draft = { make, model, car: m.car || '', kind: m.kind || 'cuv', color: m.color || 'white', name: m.name || '', phone: m.phone || '', email: m.email || '', plate: m.plate || '' };
}
const read = () => { const g = (i, k) => { const e = $('#' + i); if (e) draft[k] = e.value.trim(); }; g('nm', 'name'); g('tel', 'phone'); g('em', scr === 'restore' ? 're' : 'email'); g('cn', 'car'); g('pl', 'plate'); };
const bad = (id, code) => { const e = $('#' + id); if (e) { e.setAttribute('aria-invalid', 'true'); e.focus(); } throw fail(code); };
function chkCar() { if (!draft.car) { toast(say(fail('CAR'))); return false; } if ((draft.plate || '').replace(/[\s-]/g, '').length < 2) { if (scr !== 'car') go('car'); toast(say(fail('PLATE'))); const e = $('#pl'); if (e) { e.setAttribute('aria-invalid', 'true'); e.focus(); } return false; } return true; }
const same = b => me && ['name', 'phone', 'email', 'car', 'kind', 'color', 'plate'].every(k => me[k] === b[k]) && store.get('slang') === lang;
const setMe = j => { if (j.key) { auth = { id: j.me.id, key: j.key }; store.set('auth', auth); } me = j.me; store.set('me', me); store.set('slang', lang); };
// then 을 주면 저장과 체크인(대기)을 한 번에 보냄
async function saveMe(then, loc) {
  read();
  if (!draft.name) bad('nm', 'NAME'); if (draft.phone.replace(/\D/g, '').length < 10) bad('tel', 'PHONE'); if (!/^\S+@\S+\.\S{2,}$/.test(draft.email)) bad('em', 'EMAIL');
  const b = { name: draft.name, phone: draft.phone, email: draft.email, car: draft.car, kind: draft.kind, color: draft.color, plate: draft.plate, lang };
  if (then) {
    const p = await loc; here = p;
    if (same(b)) return take(await api(then, p));
    const j = await api('save', Object.assign(b, p, { then }));
    setMe(j.saved || j); if (j.bad) throw fail(j.bad.code, j.bad.info); return take(j);
  }
  if (!same(b)) setMe(await api('save', b));
}

/* ───────── 누르기 ───────── */
const DO = {
  back() { if (scr === 'car' && !me && intent) { } history.length > 1 && history.state && history.state.s !== 'home' ? history.back() : go('home', true); },
  home() { outTok = null; scr = 'home'; go('home', true); poll(); },
  retry() { neterr = false; draw(); poll(); },
  lang() { lang = lang === 'en' ? 'ko' : 'en'; store.set('lang', lang); draw(); if (me) { mkDraft(); api('save', { name: me.name, phone: me.phone, email: me.email, car: me.car, kind: me.kind, color: me.color, plate: me.plate, lang }).catch(() => { }); } },
  me() { intent = 'edit'; mkDraft(); go(me ? 'info' : 'phone'); },
  outMine() { intent = 'out'; mkDraft(); go('phone'); },
  startIn() { intent = 'checkin'; mkDraft(); locate().catch(() => { }); go(me ? 'info' : 'phone'); },
  // 차례가 된 분: 한 번만 눌러 바로 체크인
  turnIn(b) { if (!me) return DO.startIn(); const ap = askPush(); act(b, async () => { const p = await locate(); here = p; take(await api('checkin', p)); ap.then(resub); draw(); scrollTo(0, 0); toast(L('체크인했습니다. 이제 플러그를 꽂아 주세요.', 'Checked in. You can plug in now.')); }); },
  startJoin(b) { intent = 'join'; mkDraft(); if (!me) { locate().catch(() => { }); return go('phone'); } const ap = askPush(); act(b, async () => { const p = await locate(); here = p; take(await api('join', p)); ap.then(resub); draw(); scrollTo(0, 0); toast(L('대기 등록했습니다.', 'You are on the waitlist.')); }); },
  car() { read(); go('car'); },
  color(b) { read(); draft.color = b.dataset.v; draw(); const e = document.querySelector(`[data-v="${b.dataset.v}"]`); if (e) e.focus({ preventScroll: true }); },
  carNext(b) { read(); if (!chkCar()) return; if (me && intent === 'edit') return act(b, async () => { await saveMe(); toast(L('저장했습니다.', 'Saved.')); history.back(); }); if (me) return history.state && history.length > 1 ? history.back() : go('info'); go('info'); },
  submit(b) {
    const ap = askPush();
    act(b, async () => {
      read(); if (!chkCar()) return;
      const loc = locate(); loc.catch(() => { });
      await saveMe(intent === 'join' ? 'join' : 'checkin', loc);
      ap.then(resub);
      go('home', true); toast(intent === 'join' ? L('대기 등록했습니다.', 'You are on the waitlist.') : L('체크인했습니다. 이제 플러그를 꽂아 주세요.', 'Checked in. You can plug in now.'));
    });
  },
  saveInfo(b) { act(b, async () => { if (!chkCar()) return; await saveMe(); toast(L('저장했습니다.', 'Saved.')); go('home', true); }); },
  async checkout(b) { if (await ask(L('차를 옮기셨나요?', 'Did you move your car?'), L('체크아웃하면 다음 분이 충전할 수 있습니다.', 'After you check out, the next person can charge.'), L('네, 체크아웃', 'Yes, check out'))) quick(() => { S.cur = null; }, 'checkout', L('체크아웃했습니다. 감사합니다.', 'Checked out. Thank you.')); },
  extend(b) { act(b, async () => { take(await api('extend')); draw(); toast(L(`${clock(S.cur.end)}까지 연장했습니다.`, `Extended to ${clock(S.cur.end)}.`)); }); },
  async leave(b) { if (await ask(L('대기를 취소할까요?', 'Leave the waitlist?'), L('다시 등록하면 맨 뒤 순서가 됩니다.', 'If you rejoin, you go to the end.'), L('대기 취소', 'Leave'))) quick(() => { S.q = S.q.filter(x => !x.mine); }, 'leave', L('대기를 취소했습니다.', 'You left the waitlist.')); },
  nudge(b) { act(b, async () => { take(await api('nudge')); draw(); toast(L('차주에게 앱과 이메일로 알렸습니다.', 'We sent the driver a notification and an email.')); }); },
  async vacant(b) {
    if (!me) { intent = 'join'; mkDraft(); return go('phone'); }
    if (await ask(L('자리가 비어 있나요?', 'Is the spot empty?'), L('충전기 앞에 차가 없을 때만 눌러 주세요. 앞 분은 체크아웃 처리됩니다.', 'Only tap this if no car is at the charger. The previous driver will be checked out.'), L('네, 비어 있어요', 'Yes, it is empty'))) act(null, async () => { const p = await locate(); take(await api('vacant', p)); draw(); });
  },
  install0() { go('install'); },
  // 전화번호로 찾기: 있으면 이름과 차를 불러오고, 없으면 새 등록으로
  find(b) {
    act(b, async () => {
      read(); if (draft.phone.replace(/\D/g, '').length < 10) bad('tel', 'PHONE');
      const out = intent === 'out', p = out ? { out: 1 } : await locate(); if (!out) here = p;
      const dg = draft.phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, ''), num = draft.phone = dg.length === 10 ? `(${dg.slice(0, 3)}) ${dg.slice(3, 6)}-${dg.slice(6)}` : draft.phone, j = await api('find', Object.assign({ phone: num }, p));
      if (!j.found) { go('car', true); return toast(L('처음 오셨네요. 차를 한 번만 등록해 주세요.', 'Welcome! Please register your car once.')); }
      auth = { id: j.me.id, key: j.key }; me = j.me; store.set('auth', auth); store.set('me', me);
      if (out) { take(await api('state')); go('home', true); return setTimeout(() => DO.checkout(), 0); }
      mkDraft(); go('info', true); toast(L(me.name + ' 님, 반갑습니다. 등록된 차를 불러왔습니다.', 'Welcome back, ' + me.name + '. We found your car.'));
    });
  },
  restore() { draft = { re: '' }; go('restore'); },
  codeGo(b) { act(b, async () => { read(); if (!/^\S+@\S+\.\S{2,}$/.test(draft.re)) bad('em', 'EMAIL'); await api('code', { email: draft.re }); draft.sent = 1; draw(); toast(L('등록된 이메일이면 번호가 도착합니다. 스팸함도 확인해 주세요.', 'If that email is registered, a code is on its way. Check spam too.')); $('#cd').focus(); }); },
  codeOk(b) { const ap = askPush(); act(b, async () => { read(); const j = await api('restore', { email: draft.re, code: $('#cd').value }); auth = { id: j.me.id, key: j.key }; me = j.me; store.set('auth', auth); store.set('me', me); take(await api('state')); ap.then(resub); go('home', true); toast(L(me.name + ' 님, 다시 오셨네요.', 'Welcome back, ' + me.name + '.')); }); },
  async forget(b) { if (await ask(L('내 정보를 삭제할까요?', 'Delete your info?'), L('이름, 연락처, 차 정보가 지워집니다. 지난 이용기록의 연락처는 보관 기간이 지나면 지워집니다.', 'Your name, contact and car are removed. Contacts in past records are cleared after the retention period.'), L('삭제', 'Delete'), true)) act(b, async () => { await api('forget'); auth = me = null; ['auth', 'me', 'push'].forEach(k => store.set(k, null)); take(await api('state')); go('home', true); }); },
  async install() { if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; DO.back(); } },
  outGo(b) { act(b, async () => { const j = await api('outByLink', { tok: outTok }); outInfo = j.done ? { done: 1 } : { live: false }; draw(); }); }
};
// 이미 등록한 분이 설치한 앱을 처음 누를 때 알림을 자동으로 연결
let asked = false;
document.addEventListener('click', () => { if (asked || !auth || DEMO || !(app || (S && ((S.cur && S.cur.mine) || S.q.some(x => x.mine))))) return; asked = true; askPush().then(resub); }, true);
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && DO[b.dataset.a]) DO[b.dataset.a](b); });
document.addEventListener('change', e => {
  const t = e.target; if (!draft) return;
  if (t.id === 'mk') { read(); draft.make = t.value; draft.model = ''; draft.car = ''; draw(); }
  if (t.id === 'md') { read(); const c = CARS[draft.make], x = c.m.find(m => m[0] === t.value); draft.model = t.value; draft.car = x ? L(carKo(draft.make, x), carEn(draft.make, x)) : ''; if (x) draft.kind = x[1]; draw(); }
  if (t.id === 'kd') { read(); draft.kind = t.value; draw(); }
});
document.addEventListener('input', e => e.target.removeAttribute && e.target.removeAttribute('aria-invalid'));
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { const b = document.querySelector('.act .btn.p'); if (b) { e.preventDefault(); b.click(); } } });

/* ───────── 시작 ───────── */
function hash() {
  const m = location.hash.match(/^#out=(\w{20,64})$/); if (!m) return false;
  outTok = m[1]; outInfo = null; scr = 'out'; history.replaceState({ s: 'home' }, '', location.pathname); draw();
  api('outInfo', { tok: outTok }).then(j => { outInfo = j; draw(); }).catch(e => { outInfo = { live: false }; toast(say(e)); draw(); }); return true;
}
addEventListener('hashchange', hash);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { poll(); clearBadge(); } });
function clearBadge() { try { navigator.clearAppBadge && navigator.clearAppBadge(); navigator.serviceWorker && navigator.serviceWorker.ready.then(r => r.getNotifications && r.getNotifications().then(n => n.forEach(x => x.close()))); } catch (e) { } }
if ('serviceWorker' in navigator && !DEMO) { navigator.serviceWorker.register('sw.js').catch(() => { }); navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.ev) { scr = FORM[scr] && scr !== 'out' ? scr : 'home'; poll(); } }); clearBadge(); }
hopGet(); warm();
if (!hash()) { history.replaceState({ s: 'home' }, ''); draw(); }
setInterval(second, 1000);
let beat = 0; setInterval(() => { beat++; const hot = S && ((S.cur && S.cur.mine) || S.q.some(x => x.mine)); if (beat % (hot || DEMO ? 3 : 6) === 0) poll(); if (S) refresh(); }, 5000);
poll().then(() => { resub(); preload(); });
store.set('photo', null);
// 다음에 볼 그림을 한가할 때 미리 받아 둠
function preload() { const l = [BASE + 'img/home.webp']; if (me) l.push(pic('car', me.kind, me.color), pic('plug', me.kind, me.color)); (window.requestIdleCallback || setTimeout)(() => l.forEach(u => { new Image().src = u; })); }
// 새 버전이 받아지면 처음 화면에서만 조용히 바꿔 끼움
if ('serviceWorker' in navigator && navigator.serviceWorker.controller && !DEMO) navigator.serviceWorker.addEventListener('controllerchange', () => { if (scr === 'home' && !busy && !document.querySelector('dialog')) location.reload(); });
