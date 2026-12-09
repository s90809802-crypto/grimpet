// 화면 글자 (한국어·영어)
(function (root) {
  const STR = {
    ko: {
      'app.name': '그림펫',
      'common.close': '닫기', 'common.cancel': '취소', 'common.save': '저장', 'common.add': '추가', 'common.delete': '지우기', 'common.confirmDelete': '지울까?',
      // 카드
      'card.play': '🎮 놀이',
      'game.title': '놀이', 'game.list': '놀이 목록', 'game.again': '다시 하기', 'game.best': '최고 {n}점', 'game.noBest': '아직 기록 없음', 'game.score': '{n}점',
      'game.paused': '잠깐 멈췄어요', 'game.resume': '계속하기', 'game.result': '끝! {n}점', 'game.newBest': '새 기록! {n}점 🎉',
      'game.catch': '별 받기', 'game.catchDesc': '떨어지는 별을 받아요. 먹구름은 피하고, 하트는 생명 +1', 'game.catchHow': '마우스나 ← → 키로 움직여요. 별을 놓치거나 먹구름에 맞으면 ❤️가 줄어요.',
      'game.seek': '숨바꼭질', 'game.seekDesc': '화면 가장자리에서 빼꼼 나오는 나를 재빨리 눌러 잡아요 (8번)',
      'game.rps': '가위바위보', 'game.rpsDesc': '나랑 한 판! 이긴 기록이 쌓여요',
      'rps.pet': '펫', 'rps.me': '나', 'rps.rock': '바위', 'rps.paper': '보', 'rps.scissors': '가위', 'rps.pick': '아래에서 하나 골라!', 'rps.go': '가위바위…',
      'rps.win': '이겼다! 🎉', 'rps.lose': '졌다… 한 판 더?', 'rps.draw': '비겼어!', 'rps.record': '{w}승 {l}패 {d}무 · 연승 {s} (최고 {b})', 'rps.short': '{w}승 {l}패',
      'menu.play': '놀이', 'menu.playStop': '놀이 그만하기',
      'card.aria': '펫 카드', 'card.addDday': '＋ D-day 추가', 'card.addDrawing': '🖼️ 내 그림 넣기', 'card.settings': '⚙️ 설정', 'card.hide1h': '1시간 숨기기',
      'card.mute': '오늘은 조용히', 'card.unmute': '다시 말 걸기', 'card.update': '새 버전 받기 (v{v})',
      'card.badgeDday': 'D-day', 'card.badgeToday': '오늘', 'card.badgeFocus': '집중 중', 'card.badgeBreak': '휴식 중', 'card.badgePaused': '멈춤',
      'card.hello.morning': '좋은 아침!', 'card.hello.day': '안녕!', 'card.hello.evening': '좋은 저녁!', 'card.hello.night': '늦은 밤이네',
      'card.helloName.morning': '{call}, 좋은 아침!', 'card.helloName.day': '{call}, 안녕!', 'card.helloName.evening': '{call}, 좋은 저녁!', 'card.helloName.night': '{call}, 늦은 밤이네',
      'card.focusToday': '오늘 집중<br><b>{t}</b>', 'card.focusNone': '오늘 집중<br><b>아직 없음</b>',
      'card.daysLeft': '{n}일 남았어', 'card.today': '바로 오늘이야!', 'card.daysAgo': '{n}일 지났어',
      'time.hm': '{h}시간 {m}분', 'time.h': '{h}시간', 'time.m': '{m}분',
      // 뽀모도로
      'pomo.title': '뽀모도로', 'pomo.rounds': '반복', 'pomo.focus': '집중', 'pomo.break': '휴식', 'pomo.times': '번', 'pomo.min': '분',
      'pomo.start': '시작하기', 'pomo.startWith': '이 설정으로 시작', 'pomo.restart': '지금 하던 건 그만하고 새로 시작', 'pomo.stop': '그만하기', 'pomo.pause': '잠시 멈춤', 'pomo.resume': '이어서 하기',
      'pomo.total': '총 {t}', 'pomo.chime': '바뀔 때 작은 알림음', 'pomo.record': '집중 기록',
      'pomo.chip': '🍅 뽀모도로<br>{f}분 × {r}번', 'pomo.chipPause': '⏸ 잠시 멈춤<br>{t} 남음', 'pomo.chipResume': '▶ 이어서 하기<br>{t} 남음',
      'pomo.pillFocus': '📚 집중 {t} 남음 · {r}/{n}', 'pomo.pillBreak': '☕ 휴식 {t} 남음 · 다음 {r}/{n}', 'pomo.pillPaused': '⏸ 멈춤 · {t} 남음 · {r}/{n}',
      'pomo.statToday': '오늘', 'pomo.statWeek': '최근 7일', 'pomo.statStreak': '연속', 'pomo.days': '{n}일', 'pomo.none': '0분',
      // 그림 다듬기
      'img.title': '그림 다듬기', 'img.titleFor': '{slot} 그림', 'img.bg': '배경', 'img.bgAuto': '자동으로 지우기', 'img.bgKeep': '지우지 않기', 'img.strength': '지우는 세기',
      'img.outline': '하얀 테두리', 'img.outlineNone': '없음', 'img.outlineThin': '얇게', 'img.outlineThick': '두껍게', 'img.use': '이 그림으로 하기',
      'img.working': '다듬는 중…', 'img.errOpen': '그림을 열 수 없어요. PNG나 JPG로 넣어 주세요.', 'img.errEmpty': '그림에서 캐릭터를 찾지 못했어요. 세기를 낮추거나 "지우지 않기"를 골라 보세요.',
      'img.errBig': '그림이 너무 커요 (25MB 이하로 넣어 주세요).', 'img.errBaseFirst': '기본 그림을 먼저 넣어 주세요.', 'img.pickTitle': '캐릭터로 쓸 그림 고르기', 'img.filter': '그림',
      'slot.base': '기본', 'slot.walk1': '걷기 1', 'slot.walk2': '걷기 2', 'slot.study': '집중할 때', 'slot.sleep': '잘 때', 'slot.happy': '기쁠 때',
      'slot.put': '{slot} 넣기', 'slot.change': '{slot} 바꾸기', 'slot.remove': '{slot} 빼기',
      'placeholder.text': '그림 넣기',
      // 첫 안내
      'ob.aria': '처음 안내', 'ob.hi': '안녕! 나는 그림펫이야 🐾', 'ob.hiSub': '네가 그린 그림이 바탕화면을 돌아다니는 펫이 돼.', 'ob.nameLabel': '뭐라고 부를까? (안 적어도 돼)', 'ob.namePh': '이름',
      'ob.draw': '그림을 넣어 줘', 'ob.drawSub': '직접 그린 그림이나 사진을 고르면, 배경을 지우고 펫으로 만들어 줄게.', 'ob.pick': '🖼️ 그림 고르기', 'ob.picked': '다른 그림으로 바꾸기',
      'ob.drawTip': '흰 종이에 그린 그림이나 배경이 투명한 그림이 가장 잘 돼. 나중에 넣어도 괜찮아.',
      'ob.dday': '기다리는 날이 있어?', 'ob.ddaySub': '시험, 여행, 생일… 넣어 두면 내가 날짜를 세어 줄게. (안 넣어도 돼)',
      'ob.tips': '준비 끝! 이것만 기억해', 'ob.tip1': '나를 <b>누르면</b> 카드가 열려.', 'ob.tip2': '나를 <b>끌어서</b> 원하는 곳으로 옮길 수 있어.', 'ob.tip3': '<b>오른쪽 클릭</b>(두 손가락 클릭)하면 메뉴가 나와.', 'ob.tip4': '<b>{key}</b> 를 누르면 숨었다가 다시 나와.',
      'ob.privacy': '그림·소리·설정은 이 컴퓨터에만 저장되고, 어디로도 보내지 않아.',
      'ob.skip': '건너뛰기', 'ob.back': '이전', 'ob.next': '다음', 'ob.done': '시작하기',
      // 설정
      'set.title': '설정', 'tab.character': '캐릭터', 'tab.dday': 'D-day', 'tab.bubble': '말풍선', 'tab.pomo': '뽀모도로', 'tab.sound': '소리', 'tab.general': '일반',
      'ch.drawings': '내 그림', 'ch.drawingsHint': '(기본 그림만 넣어도 돼요)', 'ch.rights': '직접 그렸거나 사용해도 되는 그림만 넣어 주세요.', 'ch.reset': '그림 모두 빼기',
      'ch.size': '크기', 'ch.sizeXs': '아주 작게', 'ch.sizeS': '작게', 'ch.sizeM': '보통', 'ch.sizeL': '크게', 'ch.opacity': '진하기',
      'ch.facing': '그림이 보는 쪽', 'ch.facingHint': '(걸을 때 방향에 맞춰 뒤집어요)', 'ch.faceLeft': '← 왼쪽', 'ch.faceFront': '정면', 'ch.faceRight': '오른쪽 →',
      'ch.peekHint': '💡 집중할 땐 화면 가장자리(왼쪽·오른쪽·아래) 밖으로 끌어다 놓아 보세요. 머리만 빼꼼 내밀고 조용히 있어요. 끌어내면 다시 나와요.',
      'ch.stay': '제자리에 있기', 'ch.stayHint': '(돌아다니지 않음)', 'ch.name': '나를 부르는 이름',
      'dday.main': '크게 보여 줄 D-day', 'dday.add': '새 D-day 추가', 'dday.namePh': '이름 (예: 기말고사)', 'dday.addBtn': '추가하기', 'dday.err': '이름과 날짜를 모두 넣어 주세요.',
      'dday.empty': '아직 D-day가 없어요. 아래에서 추가해 보세요.', 'dday.auto': '가장 가까운 날 자동', 'dday.full': 'D-day는 30개까지 넣을 수 있어요.',
      'bb.on': '말풍선 보이기', 'bb.freq': '얼마나 자주', 'bb.often': '자주', 'bb.oftenSub': '5~8분', 'bb.normal': '보통', 'bb.normalSub': '15~20분', 'bb.rare': '가끔', 'bb.rareSub': '40~60분',
      'bb.dur': '보여 주는 시간', 'bb.short': '짧게', 'bb.mid': '보통', 'bb.long': '길게', 'bb.quiet': '조용한 시간', 'bb.quietOff': '(수업·잠자는 시간 등)', 'bb.quietOn': '({a}~{b} 말 안 걸기)',
      'bb.from': '부터', 'bb.to': '까지', 'bb.mine': '내가 듣고 싶은 말', 'bb.mineHint': '(가끔 섞어서 말해요)', 'bb.linePh': '예: 오늘도 잘하고 있어!', 'bb.ownOnly': '내가 넣은 말만 하기',
      'bb.preview': '말풍선 미리 보기', 'bb.noSound': '🔇 소리 없음', 'bb.lineSound': '이 말이 나올 때 틀 소리', 'hour.am': '오전 {h}시', 'hour.pm': '오후 {h}시',
      'snd.on': '소리 켜기', 'snd.vol': '전체 크기', 'snd.quiet': '조용한 시간엔 소리 끄기', 'snd.focus': '집중 시간엔 뽀모도로 소리만', 'snd.mine': '내 소리', 'snd.mineHint': '(음성 메모·mp3 등 여러 개)',
      'snd.add': '＋ 소리 파일 넣기', 'snd.tip': '소리마다 언제 울릴지 골라 주세요. 같은 때에 여러 소리가 있으면 그중 하나를 틀어요. 특정 말풍선에 소리를 붙이려면 말풍선 탭의 ‘내가 듣고 싶은 말’에서 고르면 돼요.',
      'snd.empty': '아직 넣은 소리가 없어요. 음성 메모나 mp3, wav 파일을 넣어 보세요.', 'snd.onLabel': '켜짐', 'snd.offLabel': '꺼짐', 'snd.preview': '{name} 미리 듣기', 'snd.every': '정해진 간격마다 틀기', 'snd.volOne': '이 소리 크기',
      'snd.everyOff': '⏰ 안 함', 'snd.everyMin': '⏰ {n}분마다', 'snd.everyHour': '⏰ {n}시간마다', 'snd.pickTitle': '소리 파일 고르기 (여러 개 골라도 돼요)', 'snd.filter': '소리', 'snd.errType': '지원하지 않는 형식', 'snd.errBig': '15MB보다 커요', 'snd.full': '소리는 30개까지 넣을 수 있어요.',
      'ev.click': '눌렀을 때', 'ev.pat': '쓰다듬을 때', 'ev.happy': '기분 좋을 때', 'ev.hello': '앱 켤 때', 'ev.bubble': '말풍선 나올 때', 'ev.mine': '내 말이 나올 때', 'ev.focus': '집중 시작', 'ev.brk': '휴식 시작', 'ev.done': '뽀모도로 끝',
      'gen.theme': '화면 느낌', 'gen.cream': '크림 종이', 'gen.pastel': '말랑 파스텔', 'gen.mono': '깔끔 단색', 'gen.night': '밤하늘',
      'gen.font': '글자 크기', 'gen.fontS': '작게', 'gen.fontM': '보통', 'gen.fontL': '크게', 'gen.fontXl': '아주 크게', 'gen.lang': '언어',
      'gen.auto': '자동으로', 'gen.autoLaunch': '컴퓨터 켤 때 같이 켜기', 'gen.hideBusy': '전체 화면·발표 중엔 숨기', 'gen.hideBusyHint': '(영상, 게임, 발표)', 'gen.hideMeet': '줌 회의 중엔 숨기',
      'gen.noCapture': '화면 공유·녹화에 안 보이기', 'gen.noCaptureHint': '(일부 프로그램에선 안 될 수 있어요)', 'gen.shortcut': '숨기기·보이기 단축키: {key}', 'gen.shortcutFail': '단축키 {key} 는 다른 프로그램이 쓰고 있어서 쓸 수 없어요.',
      'gen.backup': '백업', 'gen.export': '백업 파일 만들기', 'gen.import': '백업 불러오기', 'gen.exported': '백업 파일을 만들었어요.', 'gen.imported': '백업을 불러왔어요.', 'gen.importFail': '백업을 불러오지 못했어요. 원래 내용은 그대로예요.', 'gen.notBackup': '이 파일은 그림펫 백업이 아니에요.', 'gen.exportFail': '백업 파일을 만들지 못했어요.', 'gen.exportBig': '그림과 소리가 200MB를 넘어서 백업할 수 없어요. 소리를 몇 개 지워 주세요.', 'gen.importConfirm': '지금 설정·그림·소리를 백업 내용으로 바꿀까요?',
      'gen.about': '정보', 'gen.version': '그림펫 {v}', 'gen.privacy': '그림·소리·설정은 이 컴퓨터에만 저장돼요. 인터넷은 새 버전이 나왔는지 확인할 때만 써요.',
      'gen.checkUpdate': '새 버전 확인', 'gen.upToDate': '지금이 가장 새 버전이에요.', 'gen.updateFound': '새 버전 v{v} 이 나왔어요.', 'gen.updateFail': '확인하지 못했어요. 인터넷 연결을 확인해 주세요.',
      'gen.help': '도움말·문의', 'gen.logs': '오류 기록 폴더', 'gen.guide': '처음 안내 다시 보기', 'gen.reset': '모든 설정 처음으로', 'gen.resetConfirm': '설정·그림·소리·기록을 모두 지우고 처음 상태로 돌릴까요? 되돌릴 수 없어요.',
      'backup.saveTitle': '백업 파일 저장', 'backup.openTitle': '백업 파일 고르기', 'backup.filter': '그림펫 백업',
      // 메뉴 (화면 위 아이콘·오른쪽 클릭)
      'menu.noDday': 'D-day를 추가해 보세요', 'menu.update': '새 버전 받기 (v{v})', 'menu.settings': '설정…', 'menu.addDrawing': '내 그림 넣기…', 'menu.pomoStart': '뽀모도로 시작', 'menu.pomoPause': '뽀모도로 잠시 멈춤', 'menu.pomoResume': '뽀모도로 이어서 하기', 'menu.pomoStop': '뽀모도로 그만하기',
      'menu.hide': '그림펫 숨기기', 'menu.show': '그림펫 보이기', 'menu.snooze': '1시간 동안 숨기기', 'menu.snoozing': '잠깐 숨는 중… (다시 보이기)', 'menu.bubbles': '말풍선 보이기', 'menu.stay': '제자리에 있기',
      'menu.size': '크기', 'menu.home': '화면 안으로 데려오기', 'menu.quit': '그림펫 끝내기', 'menu.yes': '바꾸기', 'menu.resetYes': '모두 지우기',
    },
    en: {
      'app.name': 'Grim Pet',
      'common.close': 'Close', 'common.cancel': 'Cancel', 'common.save': 'Save', 'common.add': 'Add', 'common.delete': 'Delete', 'common.confirmDelete': 'Delete?',
      'card.play': '🎮 Play',
      'game.title': 'Play', 'game.list': 'All games', 'game.again': 'Play again', 'game.best': 'Best {n}', 'game.noBest': 'No record yet', 'game.score': '{n} pts',
      'game.paused': 'Paused', 'game.resume': 'Resume', 'game.result': 'Done! {n} pts', 'game.newBest': 'New best! {n} pts 🎉',
      'game.catch': 'Star catch', 'game.catchDesc': 'Catch falling stars. Dodge rain clouds; hearts give +1 life', 'game.catchHow': 'Move with the mouse or ← → keys. Missing a star or hitting a cloud costs a ❤️.',
      'game.seek': 'Hide and seek', 'game.seekDesc': 'Click me fast when I peek out from a screen edge (8 rounds)',
      'game.rps': 'Rock paper scissors', 'game.rpsDesc': 'Play a round with me. Your wins add up',
      'rps.pet': 'Pet', 'rps.me': 'You', 'rps.rock': 'Rock', 'rps.paper': 'Paper', 'rps.scissors': 'Scissors', 'rps.pick': 'Pick one below!', 'rps.go': 'Rock, paper…',
      'rps.win': 'You win! 🎉', 'rps.lose': 'You lose… again?', 'rps.draw': 'Draw!', 'rps.record': '{w}W {l}L {d}D · streak {s} (best {b})', 'rps.short': '{w}W {l}L',
      'menu.play': 'Play', 'menu.playStop': 'Stop the game',
      'card.aria': 'Pet card', 'card.addDday': '＋ Add a countdown', 'card.addDrawing': '🖼️ Add my drawing', 'card.settings': '⚙️ Settings', 'card.hide1h': 'Hide for 1 hour',
      'card.mute': 'Quiet today', 'card.unmute': 'Talk again', 'card.update': 'Get new version (v{v})',
      'card.badgeDday': 'Countdown', 'card.badgeToday': 'Today', 'card.badgeFocus': 'Focusing', 'card.badgeBreak': 'On a break', 'card.badgePaused': 'Paused',
      'card.hello.morning': 'Good morning!', 'card.hello.day': 'Hi there!', 'card.hello.evening': 'Good evening!', 'card.hello.night': 'It\'s late',
      'card.helloName.morning': 'Good morning, {call}!', 'card.helloName.day': 'Hi, {call}!', 'card.helloName.evening': 'Good evening, {call}!', 'card.helloName.night': 'It\'s late, {call}',
      'card.focusToday': 'Focus today<br><b>{t}</b>', 'card.focusNone': 'Focus today<br><b>None yet</b>',
      'card.daysLeft': '{n} days left', 'card.today': 'It\'s today!', 'card.daysAgo': '{n} days ago',
      'time.hm': '{h}h {m}m', 'time.h': '{h}h', 'time.m': '{m}m',
      'pomo.title': 'Pomodoro', 'pomo.rounds': 'Rounds', 'pomo.focus': 'Focus', 'pomo.break': 'Break', 'pomo.times': '×', 'pomo.min': 'min',
      'pomo.start': 'Start', 'pomo.startWith': 'Start with these', 'pomo.restart': 'Stop this one and start over', 'pomo.stop': 'Stop', 'pomo.pause': 'Pause', 'pomo.resume': 'Resume',
      'pomo.total': '{t} in total', 'pomo.chime': 'Soft chime on changes', 'pomo.record': 'Focus record',
      'pomo.chip': '🍅 Pomodoro<br>{f} min × {r}', 'pomo.chipPause': '⏸ Pause<br>{t} left', 'pomo.chipResume': '▶ Resume<br>{t} left',
      'pomo.pillFocus': '📚 Focus {t} left · {r}/{n}', 'pomo.pillBreak': '☕ Break {t} left · next {r}/{n}', 'pomo.pillPaused': '⏸ Paused · {t} left · {r}/{n}',
      'pomo.statToday': 'Today', 'pomo.statWeek': 'Last 7 days', 'pomo.statStreak': 'Streak', 'pomo.days': '{n} days', 'pomo.none': '0m',
      'img.title': 'Adjust drawing', 'img.titleFor': '{slot} drawing', 'img.bg': 'Background', 'img.bgAuto': 'Remove it', 'img.bgKeep': 'Keep it', 'img.strength': 'Strength',
      'img.outline': 'White outline', 'img.outlineNone': 'None', 'img.outlineThin': 'Thin', 'img.outlineThick': 'Thick', 'img.use': 'Use this drawing',
      'img.working': 'Working…', 'img.errOpen': 'Couldn\'t open this picture. Try a PNG or JPG.', 'img.errEmpty': 'Couldn\'t find a character in the picture. Lower the strength or choose "Keep it".',
      'img.errBig': 'This picture is too big (25 MB max).', 'img.errBaseFirst': 'Add the main drawing first.', 'img.pickTitle': 'Choose a picture for your pet', 'img.filter': 'Pictures',
      'slot.base': 'Main', 'slot.walk1': 'Walk 1', 'slot.walk2': 'Walk 2', 'slot.study': 'Focusing', 'slot.sleep': 'Sleeping', 'slot.happy': 'Happy',
      'slot.put': 'Add {slot}', 'slot.change': 'Change {slot}', 'slot.remove': 'Remove {slot}',
      'placeholder.text': 'Add art',
      'ob.aria': 'Welcome guide', 'ob.hi': 'Hi! I\'m Grim Pet 🐾', 'ob.hiSub': 'Your own drawing becomes a pet that walks around your desktop.', 'ob.nameLabel': 'What should I call you? (optional)', 'ob.namePh': 'Name',
      'ob.draw': 'Add your drawing', 'ob.drawSub': 'Pick a drawing or photo. I\'ll remove the background and turn it into your pet.', 'ob.pick': '🖼️ Choose a picture', 'ob.picked': 'Choose a different one',
      'ob.drawTip': 'Drawings on white paper or with a transparent background work best. You can also add one later.',
      'ob.dday': 'Counting down to something?', 'ob.ddaySub': 'An exam, a trip, a birthday… I\'ll count the days for you. (optional)',
      'ob.tips': 'All set! A few tips', 'ob.tip1'  : '<b>Click</b> me to open my card.', 'ob.tip2': '<b>Drag</b> me anywhere you like.', 'ob.tip3': '<b>Right-click</b> me for the menu.', 'ob.tip4': 'Press <b>{key}</b> to hide or show me.',
      'ob.privacy': 'Your drawings, sounds and settings stay on this computer. Nothing is sent anywhere.',
      'ob.skip': 'Skip', 'ob.back': 'Back', 'ob.next': 'Next', 'ob.done': 'Let\'s go',
      'set.title': 'Settings', 'tab.character': 'Pet', 'tab.dday': 'Countdown', 'tab.bubble': 'Bubbles', 'tab.pomo': 'Pomodoro', 'tab.sound': 'Sounds', 'tab.general': 'General',
      'ch.drawings': 'My drawings', 'ch.drawingsHint': '(only the main one is needed)', 'ch.rights': 'Only add art you made or are allowed to use.', 'ch.reset': 'Remove all drawings',
      'ch.size': 'Size', 'ch.sizeXs': 'Tiny', 'ch.sizeS': 'Small', 'ch.sizeM': 'Medium', 'ch.sizeL': 'Large', 'ch.opacity': 'Opacity',
      'ch.facing': 'Drawing faces', 'ch.facingHint': '(flips to match walking direction)', 'ch.faceLeft': '← Left', 'ch.faceFront': 'Front', 'ch.faceRight': 'Right →',
      'ch.peekHint': '💡 While you focus, drag me past a screen edge (left, right or bottom). I\'ll peek out quietly. Drag me back out to bring me back.',
      'ch.stay': 'Stay in place', 'ch.stayHint': '(no walking)', 'ch.name': 'What I call you',
      'dday.main': 'Main countdown', 'dday.add': 'Add a countdown', 'dday.namePh': 'Name (e.g. Finals)', 'dday.addBtn': 'Add', 'dday.err': 'Enter both a name and a date.',
      'dday.empty': 'No countdowns yet. Add one below.', 'dday.auto': 'Nearest date, automatically', 'dday.full': 'You can add up to 30 countdowns.',
      'bb.on': 'Show speech bubbles', 'bb.freq': 'How often', 'bb.often': 'Often', 'bb.oftenSub': '5–8 min', 'bb.normal': 'Normal', 'bb.normalSub': '15–20 min', 'bb.rare': 'Rarely', 'bb.rareSub': '40–60 min',
      'bb.dur': 'How long they stay', 'bb.short': 'Short', 'bb.mid': 'Normal', 'bb.long': 'Long', 'bb.quiet': 'Quiet hours', 'bb.quietOff': '(class, sleep, etc.)', 'bb.quietOn': '(silent {a}–{b})',
      'bb.from': 'to', 'bb.to': '', 'bb.mine': 'Things I want to hear', 'bb.mineHint': '(mixed in now and then)', 'bb.linePh': 'e.g. You\'re doing great!', 'bb.ownOnly': 'Only say my own lines',
      'bb.preview': 'Preview a bubble', 'bb.noSound': '🔇 No sound', 'bb.lineSound': 'Sound to play with this line', 'hour.am': '{h} AM', 'hour.pm': '{h} PM',
      'snd.on': 'Sounds on', 'snd.vol': 'Master volume', 'snd.quiet': 'Mute during quiet hours', 'snd.focus': 'Only pomodoro sounds while focusing', 'snd.mine': 'My sounds', 'snd.mineHint': '(voice memos, mp3, and more)',
      'snd.add': '＋ Add sound files', 'snd.tip': 'Choose when each sound plays. If several fit the same moment, one is picked. To attach a sound to a specific line, pick it under “Things I want to hear” in the Bubbles tab.',
      'snd.empty': 'No sounds yet. Add a voice memo, mp3 or wav file.', 'snd.onLabel': 'On', 'snd.offLabel': 'Off', 'snd.preview': 'Preview {name}', 'snd.every': 'Play at a set interval', 'snd.volOne': 'Volume of this sound',
      'snd.everyOff': '⏰ Never', 'snd.everyMin': '⏰ Every {n} min', 'snd.everyHour': '⏰ Every {n} h', 'snd.pickTitle': 'Choose sound files (you can pick several)', 'snd.filter': 'Sounds', 'snd.errType': 'unsupported format', 'snd.errBig': 'larger than 15 MB', 'snd.full': 'You can add up to 30 sounds.',
      'ev.click': 'On click', 'ev.pat': 'When petted', 'ev.happy': 'When happy', 'ev.hello': 'On launch', 'ev.bubble': 'With any bubble', 'ev.mine': 'With my lines', 'ev.focus': 'Focus starts', 'ev.brk': 'Break starts', 'ev.done': 'Pomodoro done',
      'gen.theme': 'Look', 'gen.cream': 'Cream paper', 'gen.pastel': 'Soft pastel', 'gen.mono': 'Clean mono', 'gen.night': 'Night sky',
      'gen.font': 'Text size', 'gen.fontS': 'Small', 'gen.fontM': 'Normal', 'gen.fontL': 'Large', 'gen.fontXl': 'Extra large', 'gen.lang': 'Language',
      'gen.auto': 'Automatic', 'gen.autoLaunch': 'Open when the computer starts', 'gen.hideBusy': 'Hide during full screen or presentations', 'gen.hideBusyHint': '(videos, games, slides)', 'gen.hideMeet': 'Hide during Zoom meetings',
      'gen.noCapture': 'Hide from screen sharing and recording', 'gen.noCaptureHint': '(may not work in every app)', 'gen.shortcut': 'Hide/show shortcut: {key}', 'gen.shortcutFail': 'The shortcut {key} is taken by another app, so it isn\'t available.',
      'gen.backup': 'Backup', 'gen.export': 'Create backup file', 'gen.import': 'Restore backup', 'gen.exported': 'Backup file created.', 'gen.imported': 'Backup restored.', 'gen.importFail': 'Couldn\'t restore the backup. Your current data is unchanged.', 'gen.notBackup': 'That file isn\'t a Grim Pet backup.', 'gen.exportFail': 'Couldn\'t create the backup file.', 'gen.exportBig': 'Your drawings and sounds are over 200 MB, so they can\'t be backed up. Remove a few sounds first.', 'gen.importConfirm': 'Replace your current settings, drawings and sounds with this backup?',
      'gen.about': 'About', 'gen.version': 'Grim Pet {v}', 'gen.privacy': 'Drawings, sounds and settings are stored only on this computer. The internet is used only to check for a new version.',
      'gen.checkUpdate': 'Check for updates', 'gen.upToDate': 'You\'re on the latest version.', 'gen.updateFound': 'Version v{v} is available.', 'gen.updateFail': 'Couldn\'t check. Make sure you\'re online.',
      'gen.help': 'Help and feedback', 'gen.logs': 'Error log folder', 'gen.guide': 'Show the welcome guide', 'gen.reset': 'Reset everything', 'gen.resetConfirm': 'Erase all settings, drawings, sounds and records and start fresh? This can\'t be undone.',
      'backup.saveTitle': 'Save backup file', 'backup.openTitle': 'Choose a backup file', 'backup.filter': 'Grim Pet backup',
      'menu.noDday': 'Add a countdown', 'menu.update': 'Get new version (v{v})', 'menu.settings': 'Settings…', 'menu.addDrawing': 'Add my drawing…', 'menu.pomoStart': 'Start pomodoro', 'menu.pomoPause': 'Pause pomodoro', 'menu.pomoResume': 'Resume pomodoro', 'menu.pomoStop': 'Stop pomodoro',
      'menu.hide': 'Hide Grim Pet', 'menu.show': 'Show Grim Pet', 'menu.snooze': 'Hide for 1 hour', 'menu.snoozing': 'Hidden for now… (show again)', 'menu.bubbles': 'Show speech bubbles', 'menu.stay': 'Stay in place',
      'menu.size': 'Size', 'menu.home': 'Bring back on screen', 'menu.quit': 'Quit Grim Pet', 'menu.yes': 'Replace', 'menu.resetYes': 'Erase everything',
    },
  };
  const LANGS = ['ko', 'en'];

  function t(lang, key, vars) {
    const table = STR[lang] || STR.ko;
    let s = table[key];
    if (s === undefined) s = STR.ko[key];
    if (s === undefined) return key;
    if (!vars) return s;
    const out = s.replace(/\{(\w+)\}/g, (_m, k) => (vars[k] === undefined || vars[k] === null ? '' : String(vars[k])));
    return lang === 'en' && Number(vars.n) === 1 ? out.replace(/\b1 days\b/, '1 day') : out; // 영어 단수
  }

  // 설정에 고른 언어가 없으면 컴퓨터 언어를 따른다 (한국어가 아니면 영어)
  function resolveLang(pref, locale) {
    if (LANGS.includes(pref)) return pref;
    return String(locale || '').toLowerCase().startsWith('ko') ? 'ko' : 'en';
  }

  const api = { STR, LANGS, t, resolveLang };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.I18n = api;
})(typeof window !== 'undefined' ? window : globalThis);
