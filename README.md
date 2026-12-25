# lafgc

나성순복음교회(LA Full Gospel Church) 일회성 행사 · 모임용 Google Apps Script 웹앱을 모아 두는 곳입니다.
Apps Script 화면을 이 페이지 안에 띄워서, 주소창에는 `jyy20423-cloud.github.io/lafgc/…` 주소만 보이고
위쪽 「Google Apps Script 사용자가 만든 앱」 경고 띠도 보이지 않습니다. 홈 화면에 추가하면 교회 로고 아이콘이 붙습니다.

이 저장소에는 화면을 이어 주는 파일과 아이콘만 있고, 명단 · 신청 내용 같은 행사 정보는 들어 있지 않습니다.

## 여는 방법

### 1) 폴더 없이 바로 — 아무 웹앱이나

```
https://jyy20423-cloud.github.io/lafgc/#x=배포ID&t=행사이름
```

| 값 | 뜻 |
|---|---|
| `x` | Apps Script 배포 ID (`/macros/s/` 와 `/exec` 사이 글자). 전체 주소를 넣어도 됩니다. |
| `t` | 로딩 화면 · 홈 화면 아이콘 아래에 보일 이름 (없어도 됨) |
| 그 밖의 값 | `&page=admin` 처럼 붙이면 웹앱에 그대로 넘깁니다. |

행사 폴더(`exec`를 넣어 둔 폴더)에서는 `t` 도 웹앱에 그대로 넘깁니다. (관리자 로그인 값 등)

`#` 뒤의 값은 GitHub로 전달되지 않습니다.

### 2) 행사 폴더 — 짧고 고정된 주소

1. `_template` 폴더를 복사해서 행사 이름으로 바꿉니다. (예: `liftoff`)
2. 그 폴더의 `index.html` 안 `LAFGC` 설정에 `exec`(배포 주소) · `title`(이름)을 넣습니다.
3. `https://jyy20423-cloud.github.io/lafgc/liftoff/` 로 엽니다. `?page=admin` 같은 값은 웹앱에 그대로 넘깁니다.

웹앱을 새로 배포해서 주소가 바뀌면 그 폴더의 `exec` 한 줄만 바꾸면 됩니다.

## 웹앱 쪽 (선택)

화면이 다 그려졌을 때 아래 한 줄을 보내면 로딩 화면이 바로 사라집니다. 안 보내도 1초쯤 뒤에 넘어갑니다.

```js
window.top.postMessage({ lafgc: 'ready' }, '*');
```

Apps Script `doGet`에서는 iframe 안에 뜰 수 있게
`HtmlService…setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)` 을 꼭 넣어 주세요.

## 행사 목록

| 폴더 | 행사 | 주소 |
|---|---|---|
| `meal2027` | 2027 사랑의 교제식사 헌금 — 주일 신청 | [신청](https://jyy20423-cloud.github.io/lafgc/meal2027/) · [현황 이미지](https://jyy20423-cloud.github.io/lafgc/meal2027/?page=board) · [관리](https://jyy20423-cloud.github.io/lafgc/meal2027/?page=admin) |
| `meeting2027` | 2027년을 위한 정기공동의회 — 출석 · 임직 투표 · 제직시무 서약서 | [출석](https://jyy20423-cloud.github.io/lafgc/meeting2027/) · [서약서](https://jyy20423-cloud.github.io/lafgc/meeting2027/?page=pledge) · [결과 화면](https://jyy20423-cloud.github.io/lafgc/meeting2027/?page=results) · [관리](https://jyy20423-cloud.github.io/lafgc/meeting2027/?page=admin) |
| `minutes` | 각 국 제직기도회 회의록 — 작성 · 출석 · 서명 · 담임목사 확인/서명 · PDF (계속 쓰는 앱) | [각 국](https://jyy20423-cloud.github.io/lafgc/minutes/) · [담임목사](https://jyy20423-cloud.github.io/lafgc/minutes/?page=pastor) · [관리](https://jyy20423-cloud.github.io/lafgc/minutes/?page=admin) |
| `onespirit` | 2026 청소년 연합수련회 ONE SPIRIT 2027 — 스텝 채팅 · 할 일 · 일정 (홈 화면 앱 · 푸시 알림) | [스텝 앱](https://jyy20423-cloud.github.io/lafgc/onespirit/) · [설치 안내](https://jyy20423-cloud.github.io/lafgc/onespirit/?page=install) |
| `ev` | EV 충전 — 체크인 · 대기 · 차주 연락 · 3시간 권장 알림 (홈 화면 앱 · 푸시 알림, 계속 쓰는 앱) | [앱](https://jyy20423-cloud.github.io/lafgc/ev/) · [관리](https://jyy20423-cloud.github.io/lafgc/ev/admin/) · [안내판 PDF](https://jyy20423-cloud.github.io/lafgc/ev/sign.pdf) |

`onespirit` 은 Apps Script 화면을 띄우는 폴더가 아니라, 화면이 저장소 안에 있고 Apps Script와 데이터만 주고받는 앱입니다. (푸시 알림을 받으려면 화면이 이 주소에 있어야 합니다) 서버 주소는 `onespirit/config.js` 한 줄입니다.

## 파일

| 파일 | 하는 일 |
|---|---|
| `index.html` | `#x=…` 로 아무 웹앱이나 여는 시작 화면 |
| `_template/` | 행사 폴더 견본 |
| `wrap.js` · `wrap.css` | 모든 페이지가 같이 쓰는 화면 틀 |
| `logo.svg` · `mark.svg` | 교회 로고 (전체 · 심볼만) |
| `icons/` | 교회 로고 아이콘 (32 · 64 · 180 · 192 · 512) |

`minutes/gas/` 에는 제직기도회 회의록 Apps Script 코드(`Code.gs` · `Index.html`)가 있습니다. 서명 이미지 · 비밀번호 · 회의 내용은 구글 시트에만 있고 이 저장소에는 없습니다.
