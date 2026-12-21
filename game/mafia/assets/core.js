/* 리프트 마피아 · 세 화면(플레이어·진행자·대시보드)이 함께 쓰는 코드 */
(function () {
  'use strict';

  var CFG = window.MAFIA_CONFIG || {};
  var ART = (function () { try { return new URL('../art/', document.currentScript.src).href; } catch (e) { return 'art/'; } })();
  document.documentElement.style.setProperty('--town', 'url(' + ART + 'town.jpg)');
  function art(role, small) { return ART + (ROLES.indexOf(role) >= 0 ? role : 'citizen') + (small ? '-s' : '') + '.jpg'; }

  var LS = {
    get: function (k) { try { return localStorage.getItem('mafia.' + k); } catch (e) { return null; } },
    set: function (k, v) { try { if (v == null) localStorage.removeItem('mafia.' + k); else localStorage.setItem('mafia.' + k, v); } catch (e) {} }
  };

  /* ── 한국어 / English ── */
  var STR = {
    ko: {
      title: 'LIFT 마피아', hostTag: '진행자', langBtn: 'EN',
      'tale.lobby': '곧 밤이 찾아옵니다.', 'tale.night': '밤이 되었습니다.', 'tale.day': '아침이 밝았습니다.',
      'tale.end.citizen': '시민이 이겼습니다.', 'tale.end.mafia': '마피아가 이겼습니다.', 'tale.end.lover': '러버가 이겼습니다.', 'tale.end.': '게임이 끝났습니다.',
      'when.lobby': '대기실', 'when.intro': '게임 시작', 'tale.intro': '내 역할을 확인하세요.', 'sub.intro': '카드를 꾹 눌러 내 역할을 확인한 뒤, 아래 버튼을 눌러 주세요.', 'sub.intro.tv': '각자 휴대폰에서 카드를 꾹 눌러 역할을 확인하세요. 모두 확인하면 첫날 아침이 시작됩니다.', 'sub.intro.tv.host': '각자 휴대폰에서 카드를 꾹 눌러 역할을 확인하세요. 진행자가 첫날 아침을 시작합니다.', 'ready.intro': '역할 확인했습니다', 'ready.intro.on': '확인했습니다 (누르면 취소)', 'intro.progress': '{t}명 중 {n}명 확인', 'h.next.first': '1번째 낮 시작', 'h.intro': '참가자들이 역할을 확인하는 중입니다.', 'timer.left': '남은 시간 {t}', 'timer.over': '시간 종료', 'h.opt.dayLimit': '낮 제한 시간', 'h.opt.dayLimit.note': '진행자 없는 모드는 시간이 끝나면 투표를 자동 마감', 'h.min': '{n}분', 'h.nolimit': '없음', 'when.night': '{n}번째 밤', 'when.day': '{n}번째 낮', 'when.end': '게임 종료',
      'sub.lobby': '게임이 시작되면 이 화면에 내 역할이 나타납니다.',
      'sub.night.host': '모두 눈을 감고 진행자의 안내를 기다려 주세요.',
      'sub.day.host': '이야기를 나누고 마피아를 찾아내세요.',
      'sub.night.auto': '각자 밤의 선택을 마치고 동의를 눌러 주세요.',
      'sub.day.auto': '이야기를 나누고 투표하세요. 모두 동의하면 밤이 됩니다.',
      'sub.end': '모든 역할이 공개되었습니다.',
      'news.night': '지난밤 {names} 님이 사망했습니다.', 'news.night.none': '지난밤에는 아무도 죽지 않았습니다.',
      'news.day': '낮 투표로 {names} 님이 처형되었습니다.', 'news.day.none': '낮에는 아무도 처형되지 않았습니다.',
      'you.dead': '당신은 사망했습니다. 남은 게임은 조용히 지켜봐 주세요.',
      'role.mafia': '마피아', 'role.police': '경찰', 'role.doctor': '의사', 'role.vigilante': '비질란테', 'role.lover': '러버', 'role.citizen': '시민',
      'desc.mafia': '밤마다 한 명을 골라 제거합니다. 정체를 들키지 마세요.',
      'desc.police': '밤마다 한 명을 조사해 마피아인지 알아냅니다.',
      'desc.doctor': '밤마다 한 명을 골라 공격에서 살립니다.',
      'desc.vigilante': '게임 중 한 번, 밤에 의심되는 사람을 처단할 수 있습니다.',
      'desc.lover': '당신에게는 짝이 있습니다. 서로를 지키며 끝까지 살아남으세요.',
      'desc.citizen': '특별한 능력은 없습니다. 토론과 투표로 마피아를 찾아내세요.',
      'card.hint': '꾹 누르고 있으면 내 역할이 보입니다', 'card.wait': '게임이 시작되면 역할 카드가 도착합니다',
      'card.mates': '동료 마피아: {names}', 'card.alone': '마피아는 당신 혼자입니다.', 'card.partner': '나의 짝: {name}', 'card.aria': '내 역할 카드. 누르고 있는 동안 역할이 보입니다.',
      'av.label': '아이콘을 고르세요', 'av.photo': '사진', 'e.BAD_PHOTO': '사진을 쓸 수 없습니다. 다른 사진을 골라 주세요.',
      'join.h': '이름을 알려 주세요', 'join.label': '게임에서 쓸 이름', 'join.ph': '예: 주열', 'join.btn': '참가하기',
      'join.count': '지금 {n}명이 기다리고 있습니다.', 'join.count0': '아직 아무도 없습니다. 첫 번째로 들어오세요.',
      'join.started': '게임이 진행 중입니다. 다음 판에 참가할 수 있습니다.',
      'join.taken.q': '이미 참가한 이름입니다. 본인이 맞나요?', 'join.taken.yes': '네, 이어서 접속', 'join.taken.no': '다른 이름 쓰기',
      'join.kicked': '다른 기기에서 같은 이름으로 접속했거나 진행자가 내보냈습니다.',
      'leave': '대기실에서 나가기', 'leave.q': '대기실에서 나갈까요?',
      'install.h': '홈 화면에 추가해 두면 앱처럼 열립니다.',
      'install.ios': '아래 공유 버튼을 누른 뒤 <b>홈 화면에 추가</b>를 고르세요. 추가한 뒤에는 같은 이름으로 다시 참가하면 이어집니다.',
      'install.android': '브라우저 메뉴(⋮)에서 <b>홈 화면에 추가</b>를 고르세요.', 'install.btn': '앱으로 설치',
      'players.h': '참가자', 'players.count': '{n}명', 'players.alive': '{a}명 생존, {d}명 사망', 'me': '나',
      'died.night': '{n}밤', 'died.day': '{n}낮',
      'comp.h': '역할 구성', 'comp.short': '역할 인원이 참가자보다 {n}명 많습니다.',
      'vote.h': '투표', 'vote.h.yn': '{name} 님을 처형할까요?', 'vote.pub': '공개 투표입니다. 결과에 누가 누구를 골랐는지 보입니다.', 'vote.sec': '비공개 투표입니다. 득표수만 공개됩니다.',
      'vote.yes': '찬성 (처형)', 'vote.no': '반대 (살림)', 'vote.none': '아무도 처형하지 않기',
      'vote.cast': '{name}에게 투표', 'vote.cast.plain': '투표하기', 'vote.change': '이 선택으로 바꾸기', 'vote.pick': '한 명을 고르세요',
      'vote.done': '투표했습니다. 마감 전까지 바꿀 수 있습니다.', 'vote.progress': '{t}명 중 {n}명 투표',
      'vote.dead': '사망자는 투표할 수 없습니다.', 'vote.result': '투표 결과', 'vote.count': '{n}표',
      'vote.exec': '{name} 님이 처형되었습니다.', 'vote.noexec': '동점이거나 표가 모이지 않아 아무도 처형되지 않았습니다.',
      'night.h': '밤의 선택',
      'night.kill': '오늘 밤 제거할 사람을 고르세요. 마피아끼리 표가 갈리면 많이 고른 쪽, 같으면 무작위로 정해집니다.',
      'night.inv': '조사할 사람을 고르세요. 한 번 조사하면 바꿀 수 없습니다.',
      'night.protect': '오늘 밤 살릴 사람을 고르세요. 자신도 고를 수 있습니다.',
      'night.shoot': '처단할 사람을 고르세요. 기회는 게임 중 한 번뿐입니다.',
      'night.guess': '가장 수상한 사람을 골라 두세요. 게임에 영향은 없고, 모두가 화면을 누르게 해서 역할을 감춰 줍니다.',
      'night.inv.team': '경찰끼리 상의해서 조사할 한 사람을 고르세요. 모두 같은 사람을 고르면 바로 조사합니다. 밤이 끝날 때까지 갈리면 많이 고른 쪽(같으면 무작위)을 조사합니다.', 'night.protect.team': '의사끼리 상의해서 살릴 한 사람을 고르세요. 갈리면 많이 고른 쪽(같으면 무작위) 한 사람만 살립니다. 자신도 고를 수 있습니다.', 'night.inv.wait': '동료 경찰이 같은 사람을 고르면 조사 결과가 나옵니다.', 'night.skip': '이번 밤은 쏘지 않기', 'night.inv.btn': '{name} 조사하기', 'night.inv.pick': '조사할 사람을 고르세요',
      'night.saved': '선택했습니다. 밤이 끝나기 전까지 바꿀 수 있습니다.',
      'night.matepick': '{name}: {target}', 'night.matepick.none': '{name}: 고르는 중',
      'inv.h': '조사 기록', 'inv.yes': '{name} 님은 마피아입니다.', 'inv.no': '{name} 님은 마피아가 아닙니다.',
      'chat.h': '비밀 대화', 'pub.h': '전체 대화', 'dead.chat.h': '사망자 대화', 'dead.chat.hint': '죽은 사람끼리만 보입니다. 살아 있는 사람에게는 보이지 않습니다.', 'will.h': '유언', 'will.of': '{name} 님의 유언', 'will.ask': '마지막으로 한 마디를 남길 수 있습니다. 한 번 보내면 고칠 수 없습니다.', 'will.ph': '100자 이내', 'will.send': '유언 남기기', 'will.skip': '남기지 않기', 'will.wait': '유언을 남겼습니다. 다음 밤이나 아침이 시작될 때 모두에게 공개됩니다.', 'will.out': '유언이 모두에게 공개되었습니다.', 'will.none': '유언을 남기지 않았습니다.', 'will.when.night': '{n}번째 밤', 'will.when.day': '{n}번째 낮', 'ghost.h': '관전 · 오늘 밤의 선택', 'ghost.h.day': '관전', 'ghost.h.day': '관전', 'ghost.note': '죽은 사람에게만 보입니다. 모든 참가자의 역할은 아래 목록에 표시됩니다.', 'ghost.none': '아직 아무도 고르지 않았습니다.', 'ghost.lock': '유언을 남기거나 건너뛰면 모든 역할이 공개됩니다.', 'ghost.k.kill': '죽일 사람', 'ghost.k.protect': '살릴 사람', 'ghost.k.inv': '조사', 'ghost.k.shoot': '저격', 'ghost.k.guess': '지목', 'ghost.skip': '선택 안 함', 'h.opt.nightLimit': '밤 제한 시간', 'h.opt.nightLimit.note': '진행자 없는 모드는 시간이 끝나면 그때까지 고른 것만 반영하고 아침으로', 'h.opt.deadSee': '죽은 사람에게 결과 공개 (모든 역할, 밤의 선택)', 'h.opt.lastWords': '유언 (죽은 사람이 한 마디, 다음 밤·아침에 공개)', 'bgm.on': '배경음악 켜짐 (누르면 끔)', 'bgm.off': '배경음악 꺼짐 (누르면 켬)', 'bgm.tap': '화면을 한 번 누르면 배경음악이 시작됩니다', 'story.h': '{n}번째 밤의 이야기', 'story.wait': '지난밤의 일을 되짚고 있습니다…', 'story.rev': '희생자는 {names} 님입니다.', 'story.rev.none': '지난밤에는 아무도 죽지 않았습니다.', 'story.close': '화면을 누르면 닫힙니다', 'h.opt.story': '스토리 모드 (진행자 없는 모드)', 'h.story.ai': '밤이 지나면 AI(Gemini)가 추리소설풍 이야기를 쓰고 대시보드가 읽어 줍니다.', 'h.story.noai': '밤이 지나면 미리 써 둔 추리소설풍 이야기를 대시보드가 읽어 줍니다. 시트 설정의 "Gemini 키" 칸에 키를 넣으면 AI가 매번 새로 씁니다.', 'news.first.none': '첫날입니다. 아직 아무 일도 일어나지 않았습니다.', 'hint.h': '힌트', 'hint.when': '{n}번째 낮', 'hint.group': '{names} 중 마피아가 정확히 {n}명 있습니다.', 'hint.kill.same': '어젯밤 마피아들은 모두 같은 사람을 골랐습니다.', 'hint.kill.split': '어젯밤 마피아들의 선택이 서로 갈렸습니다.', 'hint.vote.same': '어제 낮 투표에서 마피아들은 모두 같은 곳에 투표했습니다.', 'hint.vote.split': '어제 낮 투표에서 마피아들의 표가 서로 갈렸습니다.', 'hint.votetop.yes': '어제 낮 투표에서 마피아는 가장 많은 표를 받은 사람에게 투표했습니다.', 'hint.votetop.no': '어제 낮 투표에서 마피아는 가장 많은 표를 받은 사람에게 투표하지 않았습니다.', 'h.hint': '마피아 힌트', 'h.hint.note': '아침마다 "세 사람 중 마피아가 정확히 1명" 같은 힌트를 모두에게 공개', 'h.hint.off': '없음', 'h.hint.daily': '매일', 'h.hint.alt': '이틀마다', 'pub.on': '모든 참가자에게 보입니다.', 'pub.night': '밤에는 전체 대화가 잠깁니다. 낮이 되면 다시 열립니다.', 'pub.dead': '사망자는 읽기만 할 수 있습니다.', 'comp.live': '남은 역할', 'comp.both': '역할 현황', 'comp.alive': '생존', 'comp.dead': '사망', 'comp.dead.none': '없음', 'comp.asof': '{r}번째 밤 기준 (다음 공개: {n}번째 밤)', 'h.comp': '남은 역할 공개', 'h.comp.note': '3판마다: 1·4·7번째 밤이 시작될 때의 인원만 공개', 'h.comp.off': '비공개', 'h.comp.every3': '3판마다', 'h.comp.on': '공개', 'h.opt.allChat': '전체 대화 (낮에만, 사망자는 읽기만)', 'chat.with': '같은 역할끼리만 보입니다. 상대: {names}', 'chat.none': '지금은 대화할 상대가 없습니다.', 'card.team': '같은 역할: {names}', 'chat.ph': '메시지', 'chat.send': '보내기', 'chat.empty': '아직 대화가 없습니다.',
      'ask.day': '이번 낮을 마칠까요?', 'ask.night': '이번 밤을 마칠까요?', 'ask.note': '살아 있는 모두가 동의하면 바로 넘어갑니다. 동의한 뒤에도 아래 버튼으로 취소할 수 있습니다.', 'ask.no': '아직이요',
      'ready.night': '밤 끝내기에 동의', 'ready.day': '낮 끝내기에 동의', 'ready.on': '동의했습니다 (누르면 취소)',
      'ready.progress': '{t}명 중 {n}명 동의', 'ready.first.night': '먼저 밤의 선택을 해 주세요.', 'ready.first.day': '먼저 투표해 주세요.',
      'ready.wait': '기다리는 중: {names}',
      'dead.night': '밤사이 사망', 'dead.day': '투표로 처형', 'dead.stamp.night': '사망', 'dead.stamp.day': '처형', 'dead.you': '당신은 사망했습니다', 'dead.you.sub': '남은 게임은 조용히 지켜봐 주세요. 화면을 누르면 닫힙니다.', 'dead.badge': '사망', 'dead.bar': '사망했습니다. 관전 중입니다.',
      'snd.on': '소리 켜짐', 'snd.off': '소리 꺼짐', 'snd.enable': '소리 켜기', 'win.team': '승리',
      'net.down': '연결이 끊겼습니다. 다시 연결하는 중…', 'copied': '복사했습니다', 'copy.fail': '복사하지 못했습니다. 다시 눌러 주세요.', 'ok': '확인', 'cancel': '취소',
      'e.NAME': '이름을 입력해 주세요.', 'e.NAME_TAKEN': '이미 쓰고 있는 이름입니다.', 'e.NAME_LOCKED': '이미 참가한 이름입니다. 진행자에게 "재접속 허용"을 부탁하세요.',
      'e.STARTED': '게임이 이미 시작되었습니다. 다음 판에 참가해 주세요.', 'e.FULL': '참가 인원이 가득 찼습니다.', 'e.BUSY': '잠시 후 다시 시도해 주세요.',
      'e.NO_PLAYER': '참가 정보를 찾을 수 없습니다. 다시 참가해 주세요.', 'e.NO_VOTE': '지금은 투표가 열려 있지 않습니다.', 'e.DEAD': '사망자는 할 수 없습니다.',
      'e.BAD_CHOICE': '고를 수 없는 대상입니다.', 'e.BAD_PW': '비밀번호가 맞지 않습니다.', 'e.NO_PW': '시트의 설정에 비밀번호가 비어 있습니다.',
      'e.SESSION': '다른 기기에서 로그인했거나 비밀번호가 바뀌어 로그아웃되었습니다.', 'e.STATE': '지금 단계에서는 할 수 없습니다.',
      'e.FEW': '세 명 이상 모여야 시작할 수 있습니다.', 'e.PAIR': '러버는 두 명씩 짝이 맞아야 합니다.', 'e.TOO_MANY': '역할 인원이 참가자보다 많습니다. 인원을 줄여 주세요.',
      'e.BALANCE': '진행자 없는 모드는 마피아가 1명 이상이고 전체의 절반보다 적어야 합니다.', 'e.VOTE_OPEN': '진행 중인 투표를 먼저 마감해 주세요.',
      'e.NO_CAND': '투표 대상을 한 명 이상 고르세요.', 'e.ACT_FIRST': '먼저 선택을 마쳐 주세요.', 'e.LOCKED': '이미 조사했습니다.', 'e.NO_ACT': '지금은 할 수 없습니다.',
      'e.NO_CHAT': '지금은 대화할 수 없습니다.', 'e.NET': '연결이 원활하지 않습니다. 다시 시도해 주세요.', 'e.SERVER': '문제가 생겼습니다. 다시 시도해 주세요.', 'e.NO_API': '서버 주소가 아직 설정되지 않았습니다.',
      /* 진행자 */
      'h.login.h': '진행자 로그인', 'h.login.sub': '비밀번호는 구글 시트의 설정 탭에서 바꿀 수 있습니다.', 'h.login.pw': '비밀번호', 'h.login.btn': '로그인', 'h.logout': '로그아웃',
      'h.active.q': '다른 기기에서 진행자로 접속 중입니다. 그 기기를 로그아웃시키고 여기서 진행할까요?', 'h.active.yes': '여기서 진행하기',
      'h.mode': '게임 모드', 'h.mode.host': '진행자 있음', 'h.mode.auto': '진행자 없음',
      'h.mode.host.d': '진행자가 밤과 낮을 넘기고 사망자를 직접 기록합니다.',
      'h.mode.auto.d': '앱이 진행합니다. 역할은 자동 배정되고 이 화면에도 보이지 않으므로 진행자도 함께 참가할 수 있습니다.',
      'h.counts': '역할 인원', 'h.citizen': '시민 (자동)', 'h.lover.note': '두 명씩 짝', 'h.players.total': '참가자 {n}명',
      'h.add.ph': '이름을 직접 추가', 'h.add': '추가', 'h.remove.q': '{name} 님을 내보낼까요?',
      'h.assign': '역할 배정', 'h.random': '랜덤으로 배정', 'h.clear': '배정 지우기', 'h.start': '게임 시작',
      'h.assign.hint': '랜덤으로 배정한 뒤 고치거나, 한 명씩 직접 골라도 됩니다. 고르지 않은 사람은 시민이 됩니다.',
      'h.assign.auto': '시작하면 역할이 자동으로 배정됩니다.',
      'h.start.mismatch': '배정한 인원이 설정과 다릅니다. 이대로 시작할까요?', 'h.start.none': '역할을 배정하지 않았습니다. 랜덤으로 배정하고 시작할까요?',
      'h.pairN': '러버 {n}조', 'h.need': '{role} {a}/{b}',
      'h.next.day': '아침으로 넘기기', 'h.next.night': '{n}번째 밤으로 넘기기', 'h.prev': '이전 단계로', 'h.force': '모두의 동의 없이 넘기기',
      'h.force.q': '아직 동의하지 않은 사람이 있습니다. 그래도 다음 단계로 넘길까요?',
      'h.kill': '사망 처리', 'h.revive': '되살리기', 'h.pending': '아침에 공개', 'h.kill.lover': '{name} 님은 러버입니다. 짝 {mate} 님도 함께 사망 처리할까요?',
      'h.kill.q': '{name} 님을 사망 처리할까요?', 'h.dev.none': '기기 없음', 'h.reopen': '재접속 허용', 'h.reopen.done': '{name} 님이 같은 이름으로 다시 들어올 수 있습니다.',
      'h.alive.stat': '생존: 마피아 {m}명, 그 외 {o}명', 'h.win.mafia': '마피아 승리 조건입니다.', 'h.win.citizen': '마피아가 모두 사라졌습니다. 시민 승리 조건입니다.',
      'h.vote.h': '투표 열기', 'h.vote.hint': '의심 대상을 고르세요. 한 명만 고르면 찬반 투표가 됩니다.', 'h.vote.all': '생존자 전체', 'h.vote.none': '선택 해제',
      'h.vote.kind': '결과 공개 방식', 'h.vote.pub': '공개', 'h.vote.sec': '비공개', 'h.vote.pub.d': '누가 누구를 골랐는지 모두에게 보입니다.', 'h.vote.sec.d': '득표수만 보입니다.',
      'h.vote.open': '투표 시작', 'h.vote.close': '투표 마감', 'h.vote.clear': '결과 닫기', 'h.vote.live': '투표 진행 중', 'h.vote.waiting': '아직 투표하지 않음: {names}',
      'h.end': '게임 끝내기', 'h.end.h': '누가 이겼나요?', 'h.end.citizen': '시민 승리', 'h.end.mafia': '마피아 승리', 'h.end.lover': '러버 승리', 'h.end.none': '승패 없이 끝내기',
      'h.new': '같은 멤버로 새 게임', 'h.reset': '참가자까지 모두 초기화', 'h.reset.q': '참가자 명단까지 모두 지울까요?',
      'h.links': '주소', 'h.link.player': '참가자가 여는 주소', 'h.link.tv': '대시보드 (TV·스크린)', 'h.copy': '복사', 'h.copy.addr': '주소 복사',
      'h.opts': '옵션', 'h.opt.reveal': '사망자 역할 공개', 'h.opt.mafiaKnow': '마피아끼리 서로 확인', 'h.opt.showComp': '역할 구성 공개',
      'h.opt.autoPub': '진행자 없는 모드: 낮 투표 공개', 'h.opt.loverDie': '진행자 없는 모드: 러버 함께 죽음',
      'h.secret': '진행자 없는 모드에서는 게임이 끝날 때까지 역할이 보이지 않습니다.', 'h.ready': '동의', 'h.notready': '대기',
      'h.drop': '탈락 처리', 'h.drop.q': '{name} 님을 탈락(사망) 처리할까요?',
      /* 대시보드 */
      'tv.join': '휴대폰으로 QR을 찍고 이름을 입력하세요', 'tv.joined': '{n}명 참가', 'tv.waiting': '첫 번째 참가자를 기다리는 중', 'tv.alive': '생존', 'tv.dead': '사망',
      'tv.voting': '투표가 진행 중입니다', 'tv.full': '전체 화면', 'tv.died': '{name} 님이 사망했습니다'
    },
    en: {
      title: 'LIFT Mafia', hostTag: 'Host', langBtn: '한국어',
      'tale.lobby': 'Night is coming.', 'tale.night': 'Night has fallen.', 'tale.day': 'Morning has come.',
      'tale.end.citizen': 'The citizens win.', 'tale.end.mafia': 'The Mafia wins.', 'tale.end.lover': 'The lovers win.', 'tale.end.': 'The game is over.',
      'when.lobby': 'Lobby', 'when.intro': 'Game start', 'tale.intro': 'Check your role.', 'sub.intro': 'Press and hold the card to see your role, then tap the button below.', 'sub.intro.tv': 'Press and hold the card on your phone to see your role. Day 1 starts when everyone has checked.', 'sub.intro.tv.host': 'Press and hold the card on your phone to see your role. The host will start day 1.', 'ready.intro': 'I checked my role', 'ready.intro.on': 'Checked (tap to undo)', 'intro.progress': '{n} of {t} checked', 'h.next.first': 'Start day 1', 'h.intro': 'Players are checking their roles.', 'timer.left': '{t} left', 'timer.over': 'Time is up', 'h.opt.dayLimit': 'Day time limit', 'h.opt.dayLimit.note': 'Hostless mode closes the vote when time runs out', 'h.min': '{n} min', 'h.nolimit': 'Off', 'when.night': 'Night {n}', 'when.day': 'Day {n}', 'when.end': 'Game over',
      'sub.lobby': 'Your role will appear here when the game starts.',
      'sub.night.host': 'Close your eyes and wait for the host.',
      'sub.day.host': 'Talk it over and find the Mafia.',
      'sub.night.auto': 'Make your night choice, then tap agree.',
      'sub.day.auto': 'Talk it over and vote. Night falls once everyone agrees.',
      'sub.end': 'All roles are now revealed.',
      'news.night': 'Died last night: {names}.', 'news.night.none': 'No one died last night.',
      'news.day': 'Voted out today: {names}.', 'news.day.none': 'No one was voted out today.',
      'you.dead': 'You have died. Please watch the rest of the game quietly.',
      'role.mafia': 'Mafia', 'role.police': 'Police', 'role.doctor': 'Doctor', 'role.vigilante': 'Vigilante', 'role.lover': 'Lover', 'role.citizen': 'Citizen',
      'desc.mafia': 'Each night, pick one person to eliminate. Don’t get caught.',
      'desc.police': 'Each night, investigate one person to learn whether they are Mafia.',
      'desc.doctor': 'Each night, choose one person to save from attack.',
      'desc.vigilante': 'Once per game, you may take out a suspect at night.',
      'desc.lover': 'You have a partner. Protect each other and survive to the end.',
      'desc.citizen': 'No special power. Find the Mafia through discussion and votes.',
      'card.hint': 'Press and hold to see your role', 'card.wait': 'Your role card arrives when the game starts',
      'card.mates': 'Fellow Mafia: {names}', 'card.alone': 'You are the only Mafia.', 'card.partner': 'Your partner: {name}', 'card.aria': 'Your role card. Your role shows while you hold it.',
      'av.label': 'Pick your icon', 'av.photo': 'Photo', 'e.BAD_PHOTO': 'That photo can\u2019t be used. Try another one.',
      'join.h': 'What should we call you?', 'join.label': 'Your name in the game', 'join.ph': 'e.g. Joseph', 'join.btn': 'Join the game',
      'join.count': '{n} waiting in the lobby.', 'join.count0': 'No one is here yet. Be the first.',
      'join.started': 'A game is in progress. You can join the next one.',
      'join.taken.q': 'That name has already joined. Is it you?', 'join.taken.yes': 'Yes, continue as me', 'join.taken.no': 'Use another name',
      'join.kicked': 'This name was opened on another device, or the host removed you.',
      'leave': 'Leave the lobby', 'leave.q': 'Leave the lobby?',
      'install.h': 'Add it to your home screen to open it like an app.',
      'install.ios': 'Tap the Share button, then choose <b>Add to Home Screen</b>. After adding, join again with the same name to continue.',
      'install.android': 'Open the browser menu (⋮) and choose <b>Add to Home screen</b>.', 'install.btn': 'Install app',
      'players.h': 'Players', 'players.count': '{n}', 'players.alive': '{a} alive, {d} dead', 'me': 'me',
      'died.night': 'N{n}', 'died.day': 'D{n}',
      'comp.h': 'Roles in play', 'comp.short': 'Role counts exceed players by {n}.',
      'vote.h': 'Vote', 'vote.h.yn': 'Execute {name}?', 'vote.pub': 'Open vote. Results show who chose whom.', 'vote.sec': 'Secret vote. Only totals are shown.',
      'vote.yes': 'Yes (execute)', 'vote.no': 'No (spare)', 'vote.none': 'Execute no one',
      'vote.cast': 'Vote for {name}', 'vote.cast.plain': 'Cast vote', 'vote.change': 'Change to this choice', 'vote.pick': 'Pick one',
      'vote.done': 'Vote cast. You can change it until voting closes.', 'vote.progress': '{n} of {t} voted',
      'vote.dead': 'Dead players cannot vote.', 'vote.result': 'Vote result', 'vote.count': '{n}',
      'vote.exec': '{name} was executed.', 'vote.noexec': 'A tie or no votes: no one was executed.',
      'night.h': 'Night choice',
      'night.kill': 'Choose who to eliminate tonight. If the Mafia split, the majority wins; ties are broken at random.',
      'night.inv': 'Choose who to investigate. You can’t change it once you check.',
      'night.protect': 'Choose who to save tonight. You may choose yourself.',
      'night.shoot': 'Choose who to take out. You only get one shot per game.',
      'night.guess': 'Pick who seems most suspicious. It doesn’t affect the game; it keeps everyone tapping so roles stay hidden.',
      'night.inv.team': 'Agree with the other police on one person to investigate. If you all pick the same person, the check happens at once. If you still differ when the night ends, the majority (or a random tie-break) is checked.', 'night.protect.team': 'Agree with the other doctors on one person to save. If you differ, only the majority pick (or a random tie-break) is saved. You may choose yourself.', 'night.inv.wait': 'The result appears once the other police pick the same person.', 'night.skip': 'Hold fire tonight', 'night.inv.btn': 'Investigate {name}', 'night.inv.pick': 'Pick someone to investigate',
      'night.saved': 'Saved. You can change it until the night ends.',
      'night.matepick': '{name}: {target}', 'night.matepick.none': '{name}: choosing',
      'inv.h': 'Investigation log', 'inv.yes': '{name} is Mafia.', 'inv.no': '{name} is not Mafia.',
      'chat.h': 'Private chat', 'pub.h': 'Everyone chat', 'dead.chat.h': 'Chat for players who are out', 'dead.chat.hint': 'Only players who are out can see this. The living cannot.', 'will.h': 'Last words', 'will.of': 'Last words of {name}', 'will.ask': 'You may leave one last message. It cannot be changed once sent.', 'will.ph': 'Up to 100 characters', 'will.send': 'Leave last words', 'will.skip': 'Leave nothing', 'will.wait': 'Your last words are saved. Everyone will see them when the next night or morning begins.', 'will.out': 'Your last words have been shown to everyone.', 'will.none': 'You left no last words.', 'will.when.night': 'Night {n}', 'will.when.day': 'Day {n}', 'ghost.h': 'Watching · tonight\'s picks', 'ghost.h.day': 'Watching', 'ghost.h.day': 'Watching', 'ghost.note': 'Only players who are out can see this. Everyone\'s role is shown in the list below.', 'ghost.none': 'No one has picked yet.', 'ghost.lock': 'Leave or skip your last words to see every role.', 'ghost.k.kill': 'To kill', 'ghost.k.protect': 'To save', 'ghost.k.inv': 'Investigate', 'ghost.k.shoot': 'Shoot', 'ghost.k.guess': 'Names', 'ghost.skip': 'No pick', 'h.opt.nightLimit': 'Night time limit', 'h.opt.nightLimit.note': 'Hostless mode moves on to morning when time runs out', 'h.opt.deadSee': 'Show results to players who are out (all roles, night picks)', 'h.opt.lastWords': 'Last words (one message, shown at the next night or morning)', 'bgm.on': 'Music on (tap to turn off)', 'bgm.off': 'Music off (tap to turn on)', 'bgm.tap': 'Tap the screen once to start the music', 'story.h': 'The story of night {n}', 'story.wait': 'Piecing together what happened last night…', 'story.rev': 'The victim is {names}.', 'story.rev.none': 'No one died last night.', 'story.close': 'Tap to close', 'h.opt.story': 'Story mode (hostless)', 'h.story.ai': 'After each night, AI (Gemini) writes a mystery-style story and the dashboard reads it aloud.', 'h.story.noai': 'After each night the dashboard reads a built-in mystery-style story. Put a key in the "Gemini 키" row of the settings sheet to have AI write a new one each time.', 'news.first.none': 'It is the first day. Nothing has happened yet.', 'hint.h': 'Hints', 'hint.when': 'Day {n}', 'hint.group': 'Exactly {n} of {names} is mafia.', 'hint.kill.same': 'Last night the mafia all picked the same person.', 'hint.kill.split': 'Last night the mafia disagreed on who to pick.', 'hint.vote.same': 'In yesterday\'s vote the mafia all voted the same way.', 'hint.vote.split': 'In yesterday\'s vote the mafia split their votes.', 'hint.votetop.yes': 'In yesterday\'s vote the mafia voted for the person with the most votes.', 'hint.votetop.no': 'In yesterday\'s vote the mafia did not vote for the person with the most votes.', 'h.hint': 'Mafia hints', 'h.hint.note': 'Each morning everyone sees a hint such as "exactly 1 of these three is mafia"', 'h.hint.off': 'Off', 'h.hint.daily': 'Daily', 'h.hint.alt': 'Every 2 days', 'pub.on': 'Everyone in the game can see this.', 'pub.night': 'Everyone chat is locked at night. It opens again in the day.', 'pub.dead': 'Players who are out can only read.', 'comp.live': 'Roles left', 'comp.both': 'Roles', 'comp.alive': 'Alive', 'comp.dead': 'Out', 'comp.dead.none': 'none', 'comp.asof': 'As of night {r} (next update: night {n})', 'h.comp': 'Show roles left', 'h.comp.note': 'Every 3: only the counts at the start of nights 1, 4, 7', 'h.comp.off': 'Hidden', 'h.comp.every3': 'Every 3', 'h.comp.on': 'Shown', 'h.opt.allChat': 'Everyone chat (day only, read-only when out)', 'chat.with': 'Only your own role can see this. With: {names}', 'chat.none': 'No one to chat with right now.', 'card.team': 'Same role: {names}', 'chat.ph': 'Message', 'chat.send': 'Send', 'chat.empty': 'No messages yet.',
      'ask.day': 'End this day?', 'ask.night': 'End this night?', 'ask.note': 'It moves on as soon as everyone alive agrees. You can undo with the button at the bottom.', 'ask.no': 'Not yet',
      'ready.night': 'Agree to end the night', 'ready.day': 'Agree to end the day', 'ready.on': 'Agreed (tap to undo)',
      'ready.progress': '{n} of {t} agreed', 'ready.first.night': 'Make your night choice first.', 'ready.first.day': 'Vote first.',
      'ready.wait': 'Waiting for: {names}',
      'dead.night': 'Died in the night', 'dead.day': 'Voted out', 'dead.stamp.night': 'DEAD', 'dead.stamp.day': 'OUT', 'dead.you': 'You have died', 'dead.you.sub': 'Watch the rest of the game quietly. Tap to close.', 'dead.badge': 'Dead', 'dead.bar': 'You are dead. Spectating.',
      'snd.on': 'Sound on', 'snd.off': 'Sound off', 'snd.enable': 'Turn sound on', 'win.team': 'Winner',
      'net.down': 'Connection lost. Reconnecting…', 'copied': 'Copied', 'copy.fail': 'Could not copy. Tap again.', 'ok': 'OK', 'cancel': 'Cancel',
      'e.NAME': 'Please enter a name.', 'e.NAME_TAKEN': 'That name is already in use.', 'e.NAME_LOCKED': 'That name has already joined. Ask the host to allow a rejoin.',
      'e.STARTED': 'The game has already started. Please join the next one.', 'e.FULL': 'The game is full.', 'e.BUSY': 'Please try again in a moment.',
      'e.NO_PLAYER': 'We couldn’t find you. Please join again.', 'e.NO_VOTE': 'No vote is open right now.', 'e.DEAD': 'Dead players can’t do that.',
      'e.BAD_CHOICE': 'You can’t choose that.', 'e.BAD_PW': 'Wrong password.', 'e.NO_PW': 'The password is empty in the sheet settings.',
      'e.SESSION': 'You were signed out: another device signed in or the password changed.', 'e.STATE': 'That isn’t available at this stage.',
      'e.FEW': 'You need at least three players to start.', 'e.PAIR': 'Lovers must come in pairs of two.', 'e.TOO_MANY': 'Role counts exceed the number of players.',
      'e.BALANCE': 'Hostless mode needs at least one Mafia, and fewer than half the players.', 'e.VOTE_OPEN': 'Close the current vote first.',
      'e.NO_CAND': 'Choose at least one suspect.', 'e.ACT_FIRST': 'Finish your choice first.', 'e.LOCKED': 'You already investigated.', 'e.NO_ACT': 'Not available right now.',
      'e.NO_CHAT': 'Chat isn’t available right now.', 'e.NET': 'Connection problem. Please try again.', 'e.SERVER': 'Something went wrong. Please try again.', 'e.NO_API': 'The server address isn’t set yet.',
      'h.login.h': 'Host sign-in', 'h.login.sub': 'Change the password in the Settings tab of the Google Sheet.', 'h.login.pw': 'Password', 'h.login.btn': 'Sign in', 'h.logout': 'Sign out',
      'h.active.q': 'Another device is signed in as host. Sign that device out and host from here?', 'h.active.yes': 'Host from here',
      'h.mode': 'Game mode', 'h.mode.host': 'With host', 'h.mode.auto': 'Hostless',
      'h.mode.host.d': 'The host advances night and day and records deaths.',
      'h.mode.auto.d': 'The app runs the game. Roles are dealt automatically and hidden here too, so the host can play along.',
      'h.counts': 'Role counts', 'h.citizen': 'Citizens (auto)', 'h.lover.note': 'pairs of two', 'h.players.total': '{n} players',
      'h.add.ph': 'Add a name', 'h.add': 'Add', 'h.remove.q': 'Remove {name}?',
      'h.assign': 'Assign roles', 'h.random': 'Assign randomly', 'h.clear': 'Clear', 'h.start': 'Start game',
      'h.assign.hint': 'Assign randomly and adjust, or pick each one yourself. Anyone left blank becomes a citizen.',
      'h.assign.auto': 'Roles are dealt automatically when you start.',
      'h.start.mismatch': 'The assigned counts differ from the settings. Start anyway?', 'h.start.none': 'No roles assigned. Assign randomly and start?',
      'h.pairN': 'Lover pair {n}', 'h.need': '{role} {a}/{b}',
      'h.next.day': 'Move to morning', 'h.next.night': 'Move to night {n}', 'h.prev': 'Back one step', 'h.force': 'Advance without everyone',
      'h.force.q': 'Not everyone has agreed yet. Advance anyway?',
      'h.kill': 'Mark dead', 'h.revive': 'Revive', 'h.pending': 'revealed at dawn', 'h.kill.lover': '{name} is a lover. Mark their partner {mate} dead too?',
      'h.kill.q': 'Mark {name} dead?', 'h.dev.none': 'no device', 'h.reopen': 'Allow rejoin', 'h.reopen.done': '{name} can join again with the same name.',
      'h.alive.stat': 'Alive: {m} Mafia, {o} others', 'h.win.mafia': 'Mafia win condition met.', 'h.win.citizen': 'All Mafia are gone. Citizens win condition met.',
      'h.vote.h': 'Open a vote', 'h.vote.hint': 'Choose the suspects. Pick just one for a yes/no vote.', 'h.vote.all': 'All alive', 'h.vote.none': 'Clear',
      'h.vote.kind': 'How results are shown', 'h.vote.pub': 'Open', 'h.vote.sec': 'Secret', 'h.vote.pub.d': 'Everyone sees who chose whom.', 'h.vote.sec.d': 'Only totals are shown.',
      'h.vote.open': 'Start vote', 'h.vote.close': 'Close vote', 'h.vote.clear': 'Dismiss result', 'h.vote.live': 'Voting in progress', 'h.vote.waiting': 'Not voted yet: {names}',
      'h.end': 'End game', 'h.end.h': 'Who won?', 'h.end.citizen': 'Citizens win', 'h.end.mafia': 'Mafia wins', 'h.end.lover': 'Lovers win', 'h.end.none': 'End with no winner',
      'h.new': 'New game, same players', 'h.reset': 'Reset everything', 'h.reset.q': 'Clear the player list too?',
      'h.links': 'Links', 'h.link.player': 'Player link', 'h.link.tv': 'Dashboard (TV / screen)', 'h.copy': 'Copy', 'h.copy.addr': 'Copy link',
      'h.opts': 'Options', 'h.opt.reveal': 'Reveal roles on death', 'h.opt.mafiaKnow': 'Mafia can see each other', 'h.opt.showComp': 'Show roles in play',
      'h.opt.autoPub': 'Hostless: open day vote', 'h.opt.loverDie': 'Hostless: lovers die together',
      'h.secret': 'In hostless mode, roles stay hidden until the game ends.', 'h.ready': 'agreed', 'h.notready': 'waiting',
      'h.drop': 'Remove from game', 'h.drop.q': 'Mark {name} as out (dead)?',
      'tv.join': 'Scan the QR code and enter your name', 'tv.joined': '{n} joined', 'tv.waiting': 'Waiting for the first player', 'tv.alive': 'Alive', 'tv.dead': 'Dead',
      'tv.voting': 'Voting is in progress', 'tv.full': 'Full screen', 'tv.died': '{name} has died'
    }
  };

  var lang = LS.get('lang') || ((navigator.language || 'ko').toLowerCase().indexOf('ko') === 0 ? 'ko' : 'en');
  var langListeners = [];

  function t(key, vars) {
    var s = (STR[lang] && STR[lang][key]);
    if (s == null) s = STR.ko[key];
    if (s == null) return key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }
  function applyStatic() {
    document.documentElement.lang = lang;
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n-ph]'), function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang-toggle]'), function (el) { el.textContent = t('langBtn'); });
  }
  function setLang(l) { lang = l; LS.set('lang', l); applyStatic(); langListeners.forEach(function (f) { f(); }); }
  function initLang(onChange) {
    if (onChange) langListeners.push(onChange);
    applyStatic();
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang-toggle]'), function (el) {
      el.addEventListener('click', function () { setLang(lang === 'ko' ? 'en' : 'ko'); });
    });
  }

  /* ── 서버 호출 ── */
  function api(action, data, timeoutMs) {
    if (!CFG.api) { var e0 = new Error('NO_API'); e0.code = 'NO_API'; return Promise.reject(e0); }
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, timeoutMs || 25000);
    var body = { a: action };
    if (data) Object.keys(data).forEach(function (k) { body[k] = data[k]; });
    return fetch(CFG.api, {
      method: 'POST', body: JSON.stringify(body), redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) { return res.json(); }).then(function (j) {
      clearTimeout(timer);
      if (!j || !j.ok) { var e = new Error((j && j.err) || 'SERVER'); e.code = (j && j.err) || 'SERVER'; throw e; }
      return j;
    }, function (err) {
      clearTimeout(timer);
      if (err && err.code) throw err;
      var e = new Error('NET'); e.code = 'NET'; throw e;
    });
  }
  function errText(e) { var k = 'e.' + ((e && e.code) || 'SERVER'); var s = t(k); return s === k ? t('e.SERVER') : s; }

  /** 주기적으로 서버 상태를 가져온다. 화면이 꺼져 있으면 쉰다. */
  function poller(fn, getDelay) {
    var timer = null, running = false, stopped = false, fails = 0;
    var bar = null;
    function net(down) {
      if (down && !bar) { bar = document.createElement('div'); bar.className = 'netbar'; bar.textContent = t('net.down'); document.body.appendChild(bar); }
      if (!down && bar) { bar.remove(); bar = null; }
    }
    function tick() {
      if (stopped || running) return;
      clearTimeout(timer);
      if (document.hidden) return;
      running = true;
      Promise.resolve().then(fn).then(function () { fails = 0; net(false); }, function (e) {
        if (e && e.code === 'NET') { fails++; if (fails >= 2) net(true); }
      }).then(function () {
        running = false;
        if (!stopped) timer = setTimeout(tick, fails ? Math.min(8000, 2000 * fails) : getDelay());
      });
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
    window.addEventListener('online', tick);
    return { start: tick, now: tick, stop: function () { stopped = true; clearTimeout(timer); }, resume: function () { stopped = false; tick(); } };
  }

  /* ── 작은 도우미 ── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function patch(el, html) { if (!el) return false; if (el.__html === html) return false; el.__html = html; el.innerHTML = html; return true; }
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }
  function nameOf(s, id) { for (var i = 0; i < s.players.length; i++) if (s.players[i].id === id) return s.players[i].name; return '?'; }
  function list(names) { return names.join(', '); }

  var ICONS = {
    mafia: '<path d="M10 27.2C11 17.600 14.600 11 20 11c1.800 0 2.700 1.100 4 1.100S26.200 11 28 11c5.400 0 9 6.600 10 16.200-4.300 1.300-9 1.900-14 1.900s-9.700-.6-14-1.900z"/><path d="M2.500 31.200c0-1.900 2.500-3.300 6.100-4.100 4.300 1.600 9.700 2.400 15.400 2.400s11.100-.8 15.400-2.400c3.600.8 6.100 2.200 6.100 4.100 0 3.600-9.600 6.300-21.500 6.300S2.500 34.800 2.500 31.200z"/>',
    police: '<path fill-rule="evenodd" d="M24 4l16 6v12c0 10.500-6.800 18.600-16 22C14.800 40.600 8 32.500 8 22V10zm0 9.500l-2.120 5.590-5.960.280 4.660 3.740-1.580 5.770L24 25.600l5 3.280-1.580-5.770 4.660-3.740-5.960-.280z"/>',
    doctor: '<path d="M19 6h10a2 2 0 012 2v9h9a2 2 0 012 2v10a2 2 0 01-2 2h-9v9a2 2 0 01-2 2H19a2 2 0 01-2-2v-9H8a2 2 0 01-2-2V19a2 2 0 012-2h9V8a2 2 0 012-2z"/>',
    vigilante: '<circle cx="24" cy="24" r="13" fill="none" stroke="currentColor" stroke-width="4"/><path d="M24 3v10M24 35v10M3 24h10M35 24h10" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="24" r="3.6"/>',
    lover: '<path d="M24 41S6 30.500 6 17.800C6 11.800 10.600 7.500 16 7.500c3.300 0 6.300 1.700 8 4.400 1.700-2.700 4.700-4.400 8-4.400 5.400 0 10 4.300 10 10.300C42 30.500 24 41 24 41z"/>',
    citizen: '<circle cx="24" cy="15" r="8"/><path d="M8 42c0-9.400 7.200-15 16-15s16 5.600 16 15z"/>'
  };
  function icon(role) { return '<svg class="ico" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">' + (ICONS[role] || ICONS.citizen) + '</svg>'; }
  var ROLES = ['mafia', 'police', 'doctor', 'vigilante', 'lover', 'citizen'];

  /** 단계에 맞춰 밤/낮 팔레트를 고른다. */
  function setPhase(s) {
    var ph = 'night';
    if (s) {
      if (s.status === 'playing') ph = s.phase === 'day' ? 'day' : 'night';
      else if (s.status === 'ended') ph = 'night';
    }
    if (document.body.getAttribute('data-phase') !== ph) {
      document.body.setAttribute('data-phase', ph);
      var m = $('meta[name="theme-color"]'); if (m) m.setAttribute('content', ph === 'day' ? '#E3E5EA' : '#0D0E18');
    }
    return ph;
  }

  function taleOf(s) {
    if (s.status === 'lobby') return { when: t('when.lobby'), tale: t('tale.lobby') };
    if (s.status === 'ended') return { when: t('when.end'), tale: t('tale.end.' + (s.winner || '')) };
    if (s.intro) return { when: t('when.intro'), tale: t('tale.intro') };
    return { when: t('when.' + s.phase, { n: s.round }), tale: t('tale.' + s.phase) };
  }
  function newsOf(s) {
    if (!s.news) return '';
    var k = 'news.' + s.news.t;
    return s.news.dead.length ? t(k, { names: list(s.news.dead) }) : t(k + '.none');
  }

  /* ── 역할별 인원: 생존 / 사망 두 줄 (사망 인원은 남은 역할을 공개하는 판에서만 온다) ── */
  function compRows(s) {
    var c = s.comp; if (!c) return '';
    var row = function (o) { return ROLES.filter(function (k) { return o[k] > 0; }).map(function (k) { return '<span>' + esc(t('role.' + k)) + ' <b>' + o[k] + '</b></span>'; }); };
    var parts = row(c);
    if (c.citizen < 0) parts.push('<span class="warn">' + esc(t('comp.short', { n: -c.citizen })) + '</span>');
    if (!parts.length) return '';
    var cap = s.compAt ? '<span class="cap">' + esc(s.compAt.live ? t('comp.live') : t('comp.asof', { r: s.compAt.r, n: s.compAt.next })) + '</span>' : '';
    var d = s.compDead;
    if (d && s.status === 'playing' && s.compAt && s.compAt.live) cap = '<span class="cap">' + esc(t('comp.both')) + '</span>';
    if (!d || s.status !== 'playing') return '<div class="comp">' + cap + parts.join('') + '</div>';
    var dp = row(d);
    return '<div class="comp two">' + cap +
      '<div class="crow"><i class="clab alive">' + esc(t('comp.alive')) + '</i>' + parts.join('') + '</div>' +
      '<div class="crow"><i class="clab dead">' + esc(t('comp.dead')) + '</i>' + (dp.length ? dp.join('') : '<span>' + esc(t('comp.dead.none')) + '</span>') + '</div></div>';
  }

  /* ── 유언: 새로 공개된 유언을 전체화면으로 잠깐 보여 준다 (대시보드는 더 오래) ── */
  var wInit = false, wGame = null, wSeen = 0, wQ = [], wBusy = false, wTV = false;
  function wills(s, tv) {
    var ws = s.wills || [], first = !wInit; wInit = true; wTV = !!tv;
    if (wGame !== s.game) { wGame = s.game; wSeen = 0; wQ = []; }
    var fresh = ws.filter(function (w) { return w.i > wSeen; });
    if (!fresh.length) return;
    wSeen = ws[ws.length - 1].i;
    if (first || s.status !== 'playing') return;                 // 새로고침했을 때 지난 유언을 다시 띄우지 않는다
    fresh.forEach(function (w) { wQ.push(w); });
    setTimeout(willNext, 3200);                                  // 밤·아침 전환 장면이 지나간 뒤
  }
  function willNext() {
    if (wBusy || !wQ.length) return;
    if (yBusy || dBusy) { setTimeout(willNext, 600); return; }
    wBusy = true;
    var w = wQ.shift(), el = $('#willfx');
    if (!el) { el = document.createElement('div'); el.id = 'willfx'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.className = 'storyfx willfx' + (wTV ? ' tv' : '');
    el.innerHTML = '<div class="s-in"><p class="s-kind">' + esc(t('will.of', { name: w.n })) + '</p><p class="s-line s-will">' + esc(w.t) + '</p></div>';
    void el.offsetWidth; el.classList.add('show');
    var p = el.querySelector('.s-will'); void p.offsetWidth; p.classList.add('in');
    sfx('flip');
    var done = false, close = function () { if (done) return; done = true; el.classList.remove('show'); setTimeout(function () { wBusy = false; willNext(); }, 600); };
    el.onclick = close;
    setTimeout(close, wTV ? 5000 + w.t.length * 70 : 4000 + w.t.length * 50);
  }
  function willList(s) {
    var ws = s.wills; if (!ws || !ws.length) return '';
    return '<section class="panel"><h2>' + esc(t('will.h')) + '</h2>' + ws.slice().reverse().map(function (w) {
      return '<div class="hrow hintrow"><span class="meta">' + esc(w.n) + '<br>' + esc(t('will.when.' + (w.p === 'day' ? 'day' : 'night'), { n: w.r })) + '</span><span>' + esc(w.t) + '</span></div>';
    }).join('') + '</section>';
  }

  /* ── 마피아 힌트 ── */
  function hintText(h) {
    if (h.k === 'group') return t('hint.group', { names: (h.names || []).join(' · '), n: h.n });
    return t('hint.' + h.k + '.' + h.v);
  }
  function hintLatest(s) {
    var hs = s.hints; if (!hs || !hs.length || s.status !== 'playing' || s.intro) return '';
    var h = hs[hs.length - 1];
    return '<p class="hintline"><b>' + esc(t('hint.h')) + ' · ' + esc(t('hint.when', { n: h.r })) + '</b>' + esc(hintText(h)) + '</p>';
  }
  function hintList(s) {
    var hs = s.hints; if (!hs || hs.length < 2 || s.intro) return '';   // 지난 힌트 모아 보기 (최신 힌트는 위쪽에 따로 보인다)
    return '<section class="panel"><h2>' + esc(t('hint.h')) + '</h2>' + hs.slice().reverse().map(function (h) {
      return '<div class="hrow hintrow"><span class="meta">' + esc(t('hint.when', { n: h.r })) + '</span><span>' + esc(hintText(h)) + '</span></div>';
    }).join('') + '</section>';
  }

  /* ── 낮 제한 시간: 서버가 알려 준 남은 시간을 받은 순간부터 이 기기에서 센다 ── */
  var tmState = null, tmEnd = 0;
  function timerHTML(s) {
    if (s !== tmState) { tmState = s; tmEnd = (s.status === 'playing' && s.left != null) ? Date.now() + s.left : 0; }
    return tmEnd ? '<p class="timer" data-timer aria-live="off"></p>' : '';
  }
  function tickTimer() {
    var els = document.querySelectorAll('[data-timer]');
    if (!els.length || !tmEnd) return;
    var left = Math.max(0, Math.ceil((tmEnd - Date.now()) / 1000));
    var txt = left > 0 ? t('timer.left', { t: Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2) }) : t('timer.over');
    Array.prototype.forEach.call(els, function (el) {
      if (el.textContent !== txt) el.textContent = txt;
      el.classList.toggle('urgent', left <= 30); el.classList.toggle('over', left <= 0);
    });
  }
  setInterval(tickTimer, 250);

  /** 투표 선택지 목록과 이름표 */
  function voteChoices(s) {
    var v = s.vote; if (!v) return [];
    if (v.yn) return [{ id: 'yes', label: t('vote.yes') }, { id: 'no', label: t('vote.no') }];
    var a = v.cands.map(function (id) { return { id: id, label: nameOf(s, id) }; });
    if (v.skip) a.push({ id: 'none', label: t('vote.none'), plain: true });
    return a;
  }
  /** 닫힌 투표의 결과 막대 */
  function voteBars(s) {
    var v = s.vote; if (!v || !v.tally) return '';
    var ch = voteChoices(s), max = 0, top = 0;
    ch.forEach(function (c) { var n = v.tally[c.id] || 0; if (n > max) max = n; });
    ch.forEach(function (c) { if ((v.tally[c.id] || 0) === max && max > 0) top++; });
    var total = Math.max(1, v.voted || 0);
    return '<div class="bars">' + ch.map(function (c) {
      var n = v.tally[c.id] || 0;
      var who = '';
      if (v.ballots) {
        var names = Object.keys(v.ballots).filter(function (id) { return v.ballots[id] === c.id; }).map(function (id) { return nameOf(s, id); });
        if (names.length) who = '<div class="who">' + esc(list(names)) + '</div>';
      }
      return '<div class="barrow' + (n === max && max > 0 && top === 1 ? ' top1' : '') + '"><div class="top"><span>' + esc(c.label) + '</span><b>' + esc(t('vote.count', { n: n })) + '</b></div>' +
        '<div class="track"><div class="fill" style="width:' + Math.round(n / total * 100) + '%"></div></div>' + who + '</div>';
    }).join('') + '</div>';
  }

  /* ── 참가자 아이콘 (이모티콘 또는 사진) ── */
  var AV = {}, avPending = {};
  function avatar(p) {
    var a = p.av || '';
    if (a.indexOf('p:') === 0) {
      var u = AV[p.id + a];
      if (u) return '<span class="av ph" style="background-image:url(' + u + ')"></span>';
    } else if (a) return '<span class="av">' + esc(a) + '</span>';
    return '<span class="av init">' + esc(String(p.name || '?').trim().charAt(0).toUpperCase()) + '</span>';
  }
  function syncAvatars(s, done) {
    var ids = s.players.filter(function (p) { var a = p.av || ''; return a.indexOf('p:') === 0 && !AV[p.id + a] && !avPending[p.id + a]; });
    if (!ids.length) return;
    ids.forEach(function (p) { avPending[p.id + p.av] = 1; });
    api('avatars', { ids: ids.map(function (p) { return p.id; }) }).then(function (r) {
      ids.forEach(function (p) { delete avPending[p.id + p.av]; if (r.av[p.id] && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(r.av[p.id])) AV[p.id + p.av] = r.av[p.id]; });
      done();
    }, function () { ids.forEach(function (p) { delete avPending[p.id + p.av]; }); });
  }

  /* ── 움직임: 별, 장면 전환, 금빛 가루 ── */
  function stars() {
    if ($('.stars')) return;
    var d = document.createElement('div'); d.className = 'stars'; d.setAttribute('aria-hidden', 'true');
    var h = '';
    for (var i = 0; i < 26; i++) {
      var z = (Math.random() * 1.8 + 0.8).toFixed(1);
      h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;top:' + (Math.random() * 62).toFixed(1) + '%;width:' + z + 'px;height:' + z + 'px;animation-delay:-' + (Math.random() * 6).toFixed(1) + 's;animation-duration:' + (3 + Math.random() * 4).toFixed(1) + 's"></i>';
    }
    d.innerHTML = h; document.body.appendChild(d);
  }
  var sceneKey = null, sceneAt = 0;
  function scene(s) {
    var key = [s.game, s.status, s.round, s.phase, s.intro ? 'i' : ''].join('|');
    var first = sceneKey === null, changed = key !== sceneKey;
    sceneKey = key;
    if (first || !changed || s.status === 'lobby') return;
    sceneAt = Date.now();
    var tl = taleOf(s), kind = s.status === 'ended' ? 'end' : s.phase;
    var el = $('#scene');
    if (!el) { el = document.createElement('div'); el.id = 'scene'; el.className = 'scene'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
    el.className = 'scene ' + kind;
    el.innerHTML = '<div class="s-in"><div class="s-orb"><i></i></div><p class="s-when">' + esc(tl.when) + '</p><p class="s-tale">' + esc(tl.tale) + '</p></div>';
    void el.offsetWidth; el.classList.add('go');
    if (kind === 'end') confetti();
    sfx(kind === 'end' ? 'win' : kind);
  }
  function confetti() {
    var c = document.createElement('div'); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
    var h = '', cols = ['#EBD5A3', '#C9AB6E', '#F6EFD9', '#A78748'];
    for (var i = 0; i < 46; i++) h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[i % 4] + ';animation-delay:' + (Math.random() * 2.2).toFixed(2) + 's;animation-duration:' + (3 + Math.random() * 2.5).toFixed(2) + 's;width:' + (5 + Math.random() * 6).toFixed(0) + 'px;height:' + (8 + Math.random() * 10).toFixed(0) + 'px"></i>';
    c.innerHTML = h; document.body.appendChild(c);
    setTimeout(function () { c.remove(); }, 8000);
  }
  stars();

  /* ── 효과음 ── */
  var SND_BASE = ART.replace(/art\/$/, 'sfx/');
  var SND = { night: 'night', day: 'day', flip: 'flip', death: 'death', vote: 'vote', reveal: 'reveal', win: 'win' };
  var sndCache = {}, sndUnlocked = false, sndMuted = LS.get('mute') === '1', sndOnly = null;
  function sndGet(n) { if (!sndCache[n]) { var a = new Audio(SND_BASE + SND[n] + '.mp3'); a.preload = 'auto'; sndCache[n] = a; } return sndCache[n]; }
  function sfx(n) {
    if (sndMuted || !SND[n] || (sndOnly && sndOnly.indexOf(n) < 0)) return;
    try { var a = sndGet(n); a.currentTime = 0; a.volume = n === 'flip' ? .7 : .85; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  function sndButtons() { Array.prototype.forEach.call(document.querySelectorAll('[data-snd]'), function (b) { b.textContent = sndMuted ? '🔇' : (sndUnlocked ? '🔊' : '🔈'); b.setAttribute('aria-label', t(sndMuted ? 'snd.off' : 'snd.on')); b.title = t(sndMuted ? 'snd.off' : (sndUnlocked ? 'snd.on' : 'snd.enable')); }); }
  function initSound(only) {
    sndOnly = only || null;
    var host = $('.bar-actions') || $('.tv-ctl');
    if (host && !$('[data-snd]')) { var b = document.createElement('button'); b.type = 'button'; b.className = 'pill'; b.setAttribute('data-snd', '1'); host.insertBefore(b, host.firstChild);
      b.addEventListener('click', function () { if (sndUnlocked || sndMuted) { sndMuted = !sndMuted; LS.set('mute', sndMuted ? '1' : null); } sndButtons(); }); }
    document.addEventListener('pointerdown', function unlock() {
      if (sndUnlocked) return; sndUnlocked = true;
      Object.keys(SND).forEach(function (n) { if (!sndOnly || sndOnly.indexOf(n) >= 0) { try { sndGet(n).load(); } catch (e) {} } });
      sndButtons();
    }, true);
    sndButtons();
  }
  var voteSeen = null;
  function voteSound(s) {
    var v = s.vote, key = v ? v.id + (v.open ? 'o' : 'c') : '';
    if (voteSeen !== null && key && key !== voteSeen) sfx(v.open ? 'vote' : 'reveal');
    voteSeen = key;
  }

  function roleTag(role, extra) { return '<span class="rtag" data-role="' + role + '"><i style="background-image:url(' + art(role, true) + ')"></i>' + esc(t('role.' + role)) + (extra || '') + '</span>'; }

  /* ── 버튼 글씨: 줄바꿈 대신 한 줄에 맞게 자동으로 줄인다 ── */
  var fitTimer = null;
  function fitButtons() {
    Array.prototype.forEach.call(document.querySelectorAll('.btn:not(.nofit), .seg button, .chip, .pill, .gate b'), function (b) {
      if (!b.offsetParent) return;
      b.style.fontSize = '';
      var size = parseFloat(getComputedStyle(b).fontSize), n = 0;
      while (b.scrollWidth > b.clientWidth + 1 && size > 10 && n < 24) { size -= 0.5; b.style.fontSize = size + 'px'; n++; }
    });
  }
  function fitSoon() { clearTimeout(fitTimer); fitTimer = setTimeout(fitButtons, 60); }
  try {
    new MutationObserver(function (list) { for (var i = 0; i < list.length; i++) { if (list[i].type === 'childList' || list[i].attributeName === 'hidden') { fitSoon(); return; } } })
      .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  } catch (e) {}
  window.addEventListener('resize', fitSoon);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSoon);
  fitSoon();

  /* ── 사망·처형: 화면 전체로 한 명씩 알린다 ── */
  var dPrev = null, dGame = -1, dQ = [], dBusy = false, dLong = false;
  function deaths(s, meId, long) {
    dLong = !!long;
    var now = {}, fresh = [];
    s.players.forEach(function (p) { now[p.id] = p.alive; });
    if (dPrev && dGame === s.game && s.status !== 'lobby') s.players.forEach(function (p) { if (dPrev[p.id] === true && !p.alive) fresh.push(p); });
    dPrev = now; dGame = s.game;
    if (!fresh.length) return;
    fresh.sort(function (a, b) { return (a.id === meId ? 1 : 0) - (b.id === meId ? 1 : 0); });
    fresh.forEach(function (p) { dQ.push({ p: p, me: p.id === meId }); });
    var wait = Math.max(0, 2900 - (Date.now() - sceneAt));
    setTimeout(deathNext, wait);
  }
  function deathNext() {
    if (dBusy || !dQ.length) return;
    if (yBusy) { setTimeout(deathNext, 400); return; }   // 이야기가 끝난 뒤에 사망 알림
    dBusy = true;
    var it = dQ.shift(), p = it.p, kind = p.dp === 'day' ? 'day' : 'night';
    var el = $('#deathfx');
    if (!el) { el = document.createElement('div'); el.id = 'deathfx'; el.className = 'deathfx'; el.setAttribute('role', 'alert'); document.body.appendChild(el); }
    el.className = 'deathfx' + (it.me ? ' me' : '');
    el.innerHTML = '<div class="d-in"><p class="d-kind">' + esc((p.dr ? t('when.' + kind, { n: p.dr }) + '  ' : '') + t('dead.' + kind)) + '</p><div class="d-av">' + avatar(p) + '</div>' +
      '<p class="d-name">' + esc(it.me ? t('dead.you') : p.name) + '</p>' + (p.role ? '<p class="d-role">' + roleTag(p.role) + '</p>' : '') +
      (it.me ? '<p class="d-sub">' + esc(t('dead.you.sub')) + '</p>' : '') + '<span class="d-stamp">' + esc(t('dead.stamp.' + kind)) + '</span></div>';
    void el.offsetWidth; el.classList.add('show');
    sfx('death');
    var done = false, close = function () { if (done) return; done = true; el.classList.remove('show'); el.removeEventListener('click', close); setTimeout(function () { dBusy = false; deathNext(); }, 550); };
    if (it.me) { setTimeout(function () { el.addEventListener('click', close); }, 1200); setTimeout(close, 15000); }
    else setTimeout(close, dLong ? 5200 : 3200);
  }

  /* ── 스토리 모드: 밤이 지나면 이야기를 한 줄씩 보여 주고(대시보드는 읽어 주고) 마지막에 희생자를 밝힌다 ── */
  var yKick = '', yBusy = false, yInit = false, yKey = '', yDone = '', yStarted = false, yTV = false, yTimer = 0;
  function story(s, tv) {
    var y = s.story, first = !yInit; yInit = true; yTV = !!tv;
    /* AI 이야기는 화면 갱신과 따로 요청한다. 여러 화면이 보내도 서버가 하나만 처리한다. */
    if (s.sgen && s.sgen !== yKick) { yKick = s.sgen; setTimeout(function () { api('story', {}).catch(function () {}); }, tv ? 0 : 300 + Math.random() * 1500); }
    if (!y || s.status === 'lobby') return;
    var key = s.game + ':' + y.id;
    if (key === yDone) return;
    if (first && !y.wait) { yDone = key; return; }               // 새로고침했을 때 지난 이야기를 다시 틀지 않는다
    var el = $('#storyfx');
    if (key !== yKey) {
      yKey = key; yStarted = false; yBusy = true; clearTimeout(yTimer);
      if (!el) { el = document.createElement('div'); el.id = 'storyfx'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
      el.className = 'storyfx' + (tv ? ' tv' : '');
      el.innerHTML = '<div class="s-in"><p class="s-kind">' + esc(t('story.h', { n: y.r })) + '</p><div class="s-lines"></div><p class="s-wait">' + esc(t('story.wait')) + '</p></div>';
      void el.offsetWidth; el.classList.add('show');
      yTimer = setTimeout(function () { if (!yStarted) storyEnd(key); }, 40000);   // 이야기가 끝내 오지 않으면 닫는다
    }
    if (y.wait || yStarted) return;
    yStarted = true; clearTimeout(yTimer);
    var lines = ((lang === 'en' ? y.en : y.ko) || y.ko || []).slice();
    var rev = y.names && y.names.length ? t('story.rev', { names: list(y.names) }) : t('story.rev.none');
    var box = el.querySelector('.s-lines'), wait = el.querySelector('.s-wait'), i = 0;
    if (wait) wait.remove();
    (function next() {
      if (yKey !== key) return;
      var last = i >= lines.length, text = last ? rev : lines[i++];
      var p = document.createElement('p'); p.className = 's-line' + (last ? ' s-rev' : ''); p.textContent = text; box.appendChild(p);
      void p.offsetWidth; p.classList.add('in');
      if (last) sfx('reveal');
      speak(text, last, function () {
        if (!last) { setTimeout(next, 450); return; }
        if (tv) setTimeout(function () { storyEnd(key); }, 3200);
        else {
          var hint = document.createElement('p'); hint.className = 's-close'; hint.textContent = t('story.close'); box.parentNode.appendChild(hint);
          el.addEventListener('click', function close() { el.removeEventListener('click', close); storyEnd(key); });
          setTimeout(function () { storyEnd(key); }, 9000);
        }
      });
    })();
  }
  function storyEnd(key) {
    if (yDone === key) return;
    yDone = key; clearTimeout(yTimer);
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
    var el = $('#storyfx'); if (el) el.classList.remove('show');
    setTimeout(function () { yBusy = false; }, 500);
  }
  /* 대시보드에서만 소리 내어 읽는다. 읽을 수 없으면 글자 수에 맞춰 기다린다. */
  function speak(text, last, done) {
    var fired = false, fin = function () { if (fired) return; fired = true; done(); };
    var read = 1100 + text.length * (lang === 'en' ? 55 : 95) + (last ? 600 : 0);
    var synth = window.speechSynthesis;
    if (!yTV || sndMuted || !sndUnlocked || !synth || typeof SpeechSynthesisUtterance === 'undefined') { setTimeout(fin, read); return; }
    try {
      var u = new SpeechSynthesisUtterance(text), want = lang === 'en' ? 'en' : 'ko';
      var vs = synth.getVoices().filter(function (v) { return String(v.lang).toLowerCase().indexOf(want) === 0; });
      if (vs.length) u.voice = vs.filter(function (v) { return /Google|Yuna|Siri|Neural|Natural/i.test(v.name); })[0] || vs[0];
      u.lang = want === 'en' ? 'en-US' : 'ko-KR'; u.rate = last ? 0.82 : 0.9; u.pitch = 0.85;
      u.onend = function () { setTimeout(fin, 150); }; u.onerror = function () { setTimeout(fin, read); };
      synth.cancel(); synth.speak(u);
      setTimeout(fin, read * 2 + 4000);          // 음성이 멈춰도 다음 줄로 넘어간다
    } catch (e) { setTimeout(fin, read); }
  }
  try { if (window.speechSynthesis) speechSynthesis.getVoices(); } catch (e) {}

  window.M = {
    deaths: deaths, story: story, busy: function () { return yBusy || dBusy || wBusy; },
    roleTag: roleTag, sfx: sfx, initSound: initSound, voteSound: voteSound,
    avatar: avatar, syncAvatars: syncAvatars, scene: scene, art: art,
    CFG: CFG, LS: LS, t: t, initLang: initLang, setLang: setLang, getLang: function () { return lang; },
    api: api, errText: errText, poller: poller, $: $, esc: esc, patch: patch, toast: toast, nameOf: nameOf, list: list,
    timerHTML: timerHTML, compRows: compRows, wills: wills, willList: willList, hintLatest: hintLatest, hintList: hintList,
    icon: icon, ROLES: ROLES, setPhase: setPhase, taleOf: taleOf, newsOf: newsOf, voteChoices: voteChoices, voteBars: voteBars
  };
})();

/* ── 앱처럼: 서비스 워커(빠른 실행·저장) + 화면 꺼짐 방지 ── */
(function () {
  var me = document.currentScript || (function () { var a = document.getElementsByTagName('script'); for (var i = 0; i < a.length; i++) if (/assets\/core\.js/.test(a[i].src)) return a[i]; })();
  var base = me && me.src ? me.src.replace(/mafia\/assets\/core\.js.*$/, '') : '';
  if (base && 'serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register(base + 'sw.js', { scope: base }).catch(function () {}); });
  }
  var lock = null;
  function keepAwake() {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || lock) return;
    navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { lock = null; }); }).catch(function () {});
  }
  document.addEventListener('visibilitychange', keepAwake);
  document.addEventListener('click', keepAwake, { passive: true });
  keepAwake();
})();

/* 아이폰에서 손을 대는 순간 눌림 표시가 나오게 한다 */
document.addEventListener('touchstart', function () {}, { passive: true });
