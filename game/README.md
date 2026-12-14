# game · LIFT 게임 모음

게임마다 폴더가 하나씩 있습니다.

## mafia · LIFT 마피아

| 화면 | 주소 |
| --- | --- |
| 시작 페이지 (버튼 3개) | https://jyy20423-cloud.github.io/lafgc/game/ |
| 플레이어 | https://jyy20423-cloud.github.io/lafgc/game/mafia/ |
| 진행자 | https://jyy20423-cloud.github.io/lafgc/game/mafia/host/ |
| 대시보드 (TV·스크린) | https://jyy20423-cloud.github.io/lafgc/game/mafia/tv/ |

- 화면은 이 저장소(GitHub Pages)에 있고, 게임 데이터와 설정은 구글 시트 + Apps Script 웹앱이 맡습니다.
- 서버 코드는 `mafia/server/Code.gs` 입니다. 시트의 Apps Script 편집기에 붙여 넣고 `setup`을 한 번 실행한 뒤 웹 앱으로 배포합니다 (실행: 나, 액세스: 모든 사용자).
- 배포 주소가 바뀌면 `mafia/assets/config.js`의 `api` 값만 바꾸면 됩니다.
- 진행자 비밀번호, 역할 인원, 게임 모드, 옵션은 시트의 `설정` 탭에서 바꿉니다.
- 글꼴(Pretendard, Hahmlet)은 `shared/fonts`에 함께 들어 있습니다.
