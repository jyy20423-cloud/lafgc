# 제직기도회 회의록 — 홈 화면 앱(국별 · 담임목사 · 관리자) 폴더 만들기
#   python3 build.py   →  app/<slug>/ (index.html · manifest · sw.js · 아이콘) + app/index.html(모아 보기)
# 국을 새로 만들면 APPS에 한 줄 넣고 다시 실행하세요. (Code.gs 의 APP_SLUG 에도 같은 이름을 넣기)
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
W = 'stroke="#fff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" fill="none"'
G = '#FFD25A'  # 금색 포인트

# slug, 앱 이름(홈 화면), 짧은 이름, 색1, 색2, 그림, 열 때 넘길 값
APPS = [
 ('chongmu', '총무국', '총무국', '#3B82F6', '#1E40AF',
  f'<rect x="164" y="154" width="184" height="222" rx="30" {W}/><rect x="206" y="128" width="100" height="52" rx="18" fill="#fff"/>'
  f'<path d="M210 274l34 34 62-70" stroke="{G}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" fill="none"/>', {'dept': '총무국'}),
 ('media', '미디어국', '미디어국', '#8B5CF6', '#5B21B6',
  f'<rect x="132" y="160" width="248" height="176" rx="38" {W}/><path d="M236 208 L312 248 L236 288 Z" fill="{G}" stroke="{G}" stroke-width="14" stroke-linejoin="round"/>'
  f'<path d="M206 380h100" {W}/>', {'dept': '미디어국'}),
 ('finance', '재정국', '재정국', '#10B981', '#047857',
  f'<ellipse cx="256" cy="176" rx="96" ry="38" fill="{G}" stroke="#fff" stroke-width="26"/>'
  f'<path d="M160 176v150c0 21 43 38 96 38s96-17 96-38V176" {W}/><path d="M160 226c0 21 43 38 96 38s96-17 96-38M160 276c0 21 43 38 96 38s96-17 96-38" {W}/>', {'dept': '재정국'}),
 ('partners', '대외협력국', '대외협력국', '#F97316', '#C2410C',
  f'<circle cx="212" cy="256" r="82" {W}/><circle cx="300" cy="256" r="82" stroke="{G}" stroke-width="30" fill="none"/>'
  , {'dept': '대외협력국'}),
 ('silver', '실버새가족국', '실버새가족', '#EC4899', '#9D174D',
  f'<path d="M144 246 L256 150 L368 246" {W}/><path d="M174 226v150h164V226" {W}/>'
  f'<path d="M256 352c-40-28-60-50-60-74 0-18 14-32 31-32 12 0 22 6 29 16 7-10 17-16 29-16 17 0 31 14 31 32 0 24-20 46-60 74z" fill="{G}"/>', {'dept': '실버새가족국'}),
 ('edu', '교육국', '교육국', '#06B6D4', '#0E7490',
  f'<path d="M256 190c-34-24-76-30-118-24v178c42-6 84 0 118 24" {W}/><path d="M256 190c34-24 76-30 118-24v178c-42-6-84 0-118 24" {W}/>'
  f'<path d="M256 190v178" {W}/><path d="M318 164v74l22-16 22 16v-82" fill="{G}"/>', {'dept': '교육국'}),
 ('worship', '예배국', '예배국', '#EAB308', '#A16207',
  f'<path d="M218 330V170l126-26v160" {W}/><path d="M218 210l126-26" stroke="#fff" stroke-width="30" stroke-linecap="round"/>'
  f'<ellipse cx="184" cy="334" rx="42" ry="34" fill="#fff"/><ellipse cx="310" cy="308" rx="42" ry="34" fill="{G}" stroke="#fff" stroke-width="10"/>', {'dept': '예배국'}),
 ('mission', '선교국', '선교국', '#EF4444', '#B91C1C',
  f'<circle cx="256" cy="256" r="112" {W}/><ellipse cx="256" cy="256" rx="48" ry="112" {W}/><path d="M152 256h208" stroke="{G}" stroke-width="30" stroke-linecap="round"/>'
  f'<path d="M166 196h180M166 316h180" stroke="#fff" stroke-width="22" stroke-linecap="round"/>', {'dept': '선교국'}),
 ('facility', '관리국', '관리국', '#84CC16', '#3F6212',
  f'<g transform="translate(112 124) scale(11.5)"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>'
  f'<circle cx="166" cy="346" r="15" fill="{G}"/>', {'dept': '관리국'}),
 ('pastor', '담임목사', '담임목사', '#1E5A8C', '#0B2A47',
  f'<path d="M256 126 L336 238 L284 360 H228 L176 238 Z" {W}/><path d="M256 182v88" stroke="#fff" stroke-width="22" stroke-linecap="round"/>'
  f'<circle cx="256" cy="282" r="18" fill="{G}"/><path d="M210 394h92" stroke="{G}" stroke-width="26" stroke-linecap="round"/>', {'page': 'pastor'}),
 ('admin', '관리자', '관리자', '#64748B', '#1E293B',
  f'<path d="M150 190h212M150 256h212M150 322h212" {W}/>'
  f'<circle cx="214" cy="190" r="28" fill="{G}" stroke="#fff" stroke-width="14"/><circle cx="306" cy="256" r="28" fill="{G}" stroke="#fff" stroke-width="14"/><circle cx="236" cy="322" r="28" fill="{G}" stroke="#fff" stroke-width="14"/>', {'page': 'admin'}),
]

def svg(c1, c2, art, mode):
    # mode: 'full' (꽉 찬 네모 — iOS · maskable)  'round' (둥근 네모 — 안드로이드 · 파비콘)
    scale = 0.78 if mode == 'mask' else 1.0
    bg = f'<rect width="512" height="512" fill="url(#g)"/>' if mode in ('full', 'mask') else f'<rect width="512" height="512" rx="116" fill="url(#g)"/>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'
            f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>'
            f'<radialGradient id="h" cx=".25" cy=".1" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient>'
            f'<filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".22"/></filter></defs>'
            f'{bg}<rect width="512" height="512" {"rx=\"116\"" if mode=="round" else ""} fill="url(#h)"/>'
            f'<g filter="url(#s)" transform="translate(256 256) scale({scale}) translate(-256 -256)">{art}</g></svg>')

def render(jobs):
    from playwright.sync_api import sync_playwright
    exe = os.environ.get('CHROME', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome')
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=exe)
        pg = b.new_page(viewport={'width': 512, 'height': 512})
        for s, size, out in jobs:
            pg.set_viewport_size({'width': size, 'height': size})
            pg.set_content(f'<html><body style="margin:0;background:transparent">{s.replace("width=\"512\" height=\"512\"", f"width=\"{size}\" height=\"{size}\"", 1)}</body></html>')
            pg.screenshot(path=out, omit_background=True, clip={'x': 0, 'y': 0, 'width': size, 'height': size})
        b.close()

def main():
    tpl = open(os.path.join(HERE, 'template.html'), encoding='utf-8').read()
    jobs = []
    for slug, name, short, c1, c2, art, params in APPS:
        d = os.path.join(HERE, slug); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'icon.svg'), 'w').write(svg(c1, c2, art, 'round'))
        jobs += [(svg(c1, c2, art, 'full'), 180, os.path.join(d, 'icon-180.png')),
                 (svg(c1, c2, art, 'round'), 192, os.path.join(d, 'icon-192.png')),
                 (svg(c1, c2, art, 'round'), 512, os.path.join(d, 'icon-512.png')),
                 (svg(c1, c2, art, 'mask'), 512, os.path.join(d, 'maskable-512.png')),
                 (svg(c1, c2, art, 'round'), 64, os.path.join(d, 'icon-64.png'))]
        man = {'id': f'/lafgc/minutes/app/{slug}/', 'name': name + ' · 제직기도회 회의록',
               'short_name': short, 'description': f'LA 나성순복음교회 {name} 제직기도회 회의록', 'lang': 'ko',
               'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'any',
               'background_color': '#F6F8FA', 'theme_color': '#FFFFFF',
               'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
                         {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
                         {'src': 'maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
        json.dump(man, open(os.path.join(d, 'manifest.webmanifest'), 'w'), ensure_ascii=False, indent=2)
        open(os.path.join(d, 'sw.js'), 'w').write(SW.replace('__V__', slug))
        cfg = {'page': params.get('page', ''), 'params': dict({k: v for k, v in params.items() if k != 'page'}, app='1')}
        html = (tpl.replace('__NAME__', name).replace('__SHORT__', short).replace('__C1__', c1)
                   .replace('__CFG__', json.dumps(cfg, ensure_ascii=False)))
        open(os.path.join(d, 'index.html'), 'w').write(html)
    # 모아 보기 페이지
    cards = ''.join(f'<a class="ap" href="{slug}/"><img src="{slug}/icon-192.png" alt=""><b>{short}</b></a>' for slug, name, short, *_ in APPS)
    hub = open(os.path.join(HERE, 'hub.html'), encoding='utf-8').read().replace('__CARDS__', cards)
    open(os.path.join(HERE, 'index.html'), 'w').write(hub)
    if '--no-png' not in sys.argv: render(jobs)
    print('ok', len(APPS), 'apps')

SW = """/* 제직기도회 회의록 홈 화면 앱 — 설치용 서비스 워커 (화면은 항상 인터넷에서 새로 받음) */
const V = 'mt-app-__V__-1';
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(['./', './icon-192.png'])).catch(() => {}).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('./'))));
});
"""

if __name__ == '__main__':
    main()
