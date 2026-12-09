// 펫이 하는 말 (한국어·영어). 종교·특정 행사 내용 없이 누구나 쓸 수 있는 응원·휴식 멘트.
(function (root) {
  const LINES = {
    ko: {
      hello: ['안녕! 오늘도 같이 있을게 🐾', '왔구나! 기다리고 있었어.', '{call}, 반가워! 오늘은 뭐 할 거야?'],
      cheer: ['지금도 충분히 잘하고 있어.', '천천히 해도 괜찮아. 옆에 있을게.', '{call}, 오늘도 응원해!', '하나씩 하면 다 돼.', '잘하고 있어. 진짜로.', '조금만 더 하면 끝이 보일 거야.', '막히면 잠깐 쉬었다 가자.'],
      water: ['물 한 잔 마실 시간이야 💧', '목 안 말라? 물 마시고 오자.'],
      stretch: ['어깨 한번 쭉 펴 볼까?', '잠깐 일어나서 기지개 켜자!', '눈 감고 10초만 쉬어 봐.', '창밖 한번 보고 오자. 눈이 편해져.'],
      morning: ['좋은 아침! 오늘도 잘 부탁해.', '아침이다! 오늘 할 일 하나만 정해 볼까?', '{call}, 아침은 먹었어?'],
      lunch: ['점심은 챙겨 먹었어?', '밥 먹고 하자. 든든해야 힘이 나지.'],
      evening: ['오늘 하루도 수고했어.', '저녁이네. 조금만 더 하고 쉬자.'],
      night: ['늦었네. 너무 무리하지 마.', '오늘은 여기까지 해도 충분해.', '{call}, 잘 시간 놓치지 마. 내일도 있잖아.'],
      dday: ['{name}까지 {n}일 남았어!', '{name}, 이제 {n}일! 같이 준비하자.'],
      ddayToday: ['오늘이 바로 {name} 날이야! 응원할게 🎉'],
      ddaySoon: ['{name}, 내일이야! 준비는 잘 돼 가?'],
      focusStart: ['집중 시작! 옆에서 같이 할게 📚', '{min}분만 딱 집중해 보자!'],
      breakStart: ['{round}번째 끝! {min}분 쉬자 ☕', '잘했어! 잠깐 쉬어 가자.', '잘했어! 쉬는 동안 🎮 놀이 한 판 어때?'],
      focusAgain: ['다시 집중! {round}번째 시작 📚', '쉬었으니 다시 가 보자!'],
      done: ['다 끝났어! 정말 수고했어 🎉', '완주! 오늘 진짜 멋졌어.'],
      paused: ['잠깐 멈췄어. 준비되면 ▶ 눌러 줘!'],
      resumed: ['다시 시작! 이어서 가자.'],
      stopped: ['여기까지도 잘했어.'],
      pat: ['헤헤, 기분 좋아!', '더 쓰다듬어 줘 💗', '히히, 간지러워.'],
      sleep: ['쿨쿨…', '음냐…'],
      newLook: ['짜잔! 새 모습 어때? 🐾'],
      named: ['{call}! 앞으로 이렇게 부를게 😊'],
      mute: ['알겠어, 오늘은 조용히 있을게 🤫'],
      unmute: ['다시 말 걸어도 되는구나! 반가워.'],
      placeholder: ['나를 눌러서 그림을 넣어 줘!', '아직 빈 액자야. 네 그림을 기다리고 있어 🖼️'],
      update: ['새 버전이 나왔어! 나를 눌러서 받아 줘.'],
      peek: ['여기서 조용히 지켜볼게 👀 끌어내면 다시 나올게!'],
      seekStart: ['숨바꼭질 시작! 화면 가장자리에서 빼꼼 나오면 재빨리 눌러 줘 👀'],
      seekDone: ['{total}번 중에 {n}번 잡았어! 재밌었다 😆', '{n}번이나 잡혔네! 다음엔 더 빨리 숨을 거야.'],
      seekBest: ['새 기록! {total}번 중에 {n}번이나 잡았어 🎉'],
      seekGone: ['어디 갔어? 숨바꼭질은 여기까지 할게 🙈'],
      gameFocus: ['지금은 집중 시간이야. 쉬는 시간에 같이 놀자 📚'],
      welcomeBack: ['다시 왔구나! 기다렸어 🐾', '어서 와! 잠깐 쉬다 왔어?'],
      unlock: ['집중한 덕분에 {item} 꾸미기가 열렸어! 설정 → 캐릭터에서 씌워 줘 ✨'],
      tips: [
        '💡 나를 쓱쓱 쓰다듬으면(마우스로 문지르기) 좋아해!',
        '💡 나를 화면 끝 밖으로 끌어다 놓아 봐. 머리만 빼꼼 내밀고 조용히 있을게.',
        '💡 나를 오른쪽 클릭(두 손가락 클릭)하면 메뉴가 나와.',
        '💡 심심하면 나를 누르고 🎮 놀이를 눌러 봐. 숨바꼭질 하자!',
        '💡 설정 → 말풍선에 네가 듣고 싶은 말을 넣으면 내가 말해 줄게.',
        '💡 뽀모도로로 집중하면 꾸미기가 하나씩 열려. 첫 선물은 25분!',
        '💡 설정 → 소리에 네 목소리를 넣으면 내가 그 소리를 낼 수 있어.',
        '💡 잠깐 숨기고 싶으면 나를 누르고 "1시간 숨기기"를 눌러.',
      ],
    },
    en: {
      hello: ['Hi! I\'ll keep you company today 🐾', 'You\'re here! I was waiting.', 'Good to see you, {call}! What\'s the plan today?'],
      cheer: ['You\'re doing better than you think.', 'Take your time. I\'m right here.', 'Rooting for you, {call}!', 'One thing at a time.', 'You\'ve got this.', 'A little more and you\'ll see the finish line.', 'Stuck? Take a short break first.'],
      water: ['Time for a glass of water 💧', 'Thirsty? Go grab some water.'],
      stretch: ['Roll your shoulders back for a second.', 'Stand up and stretch!', 'Close your eyes for ten seconds.', 'Look out the window. Your eyes will thank you.'],
      morning: ['Good morning! Let\'s have a good one.', 'Morning! Pick one thing to get done today.', 'Had breakfast yet, {call}?'],
      lunch: ['Did you eat lunch?', 'Food first. Then we go again.'],
      evening: ['Nice work today.', 'It\'s evening. A bit more, then rest.'],
      night: ['It\'s late. Don\'t push too hard.', 'That\'s enough for today.', 'Don\'t miss your bedtime, {call}. Tomorrow\'s still there.'],
      dday: ['{n} days until {name}!', '{name} is {n} days away. Let\'s get ready.'],
      ddayToday: ['Today is {name}! Cheering for you 🎉'],
      ddaySoon: ['{name} is tomorrow! All set?'],
      focusStart: ['Focus time! I\'ll work next to you 📚', 'Just {min} minutes of focus. Go!'],
      breakStart: ['Round {round} done! {min}-minute break ☕', 'Nice! Take a short break.', 'Nice work! Up for a quick 🎮 game on your break?'],
      focusAgain: ['Back to focus! Round {round} 📚', 'Rested? Let\'s go again.'],
      done: ['All done! Great work 🎉', 'You finished! That was awesome.'],
      paused: ['Paused. Hit ▶ when you\'re ready!'],
      resumed: ['Back on. Let\'s keep going.'],
      stopped: ['Good effort. That still counts.'],
      pat: ['Hehe, that feels nice!', 'More pats please 💗', 'That tickles!'],
      sleep: ['Zzz…', 'Mmm…'],
      newLook: ['Ta-da! How do I look? 🐾'],
      named: ['{call}! That\'s what I\'ll call you 😊'],
      mute: ['Got it. I\'ll stay quiet today 🤫'],
      unmute: ['I can talk again! Yay.'],
      placeholder: ['Click me to add your drawing!', 'I\'m an empty frame, waiting for your art 🖼️'],
      update: ['A new version is out! Click me to get it.'],
      peek: ['I\'ll watch quietly from here 👀 Drag me out to bring me back!'],
      seekStart: ['Hide and seek! Click me fast when I peek out from an edge 👀'],
      seekDone: ['You caught me {n} of {total} times! That was fun 😆', 'Caught {n} times! I\'ll hide faster next time.'],
      seekBest: ['New best! You caught me {n} of {total} times 🎉'],
      seekGone: ['Where did you go? Let\'s stop here 🙈'],
      gameFocus: ['It\'s focus time. Let\'s play on your break 📚'],
      welcomeBack: ['You\'re back! I missed you 🐾', 'Welcome back! Took a little break?'],
      unlock: ['Your focus unlocked the {item}! Put it on me in Settings → Pet ✨'],
      tips: [
        '💡 Rub me with the mouse and I\'ll love it!',
        '💡 Drag me past a screen edge. I\'ll just peek out and stay quiet.',
        '💡 Right-click me to open the menu.',
        '💡 Bored? Click me and choose 🎮 Play. Let\'s do hide and seek!',
        '💡 Add things you want to hear in Settings → Bubbles and I\'ll say them.',
        '💡 Focusing with the pomodoro unlocks accessories. The first one takes 25 minutes!',
        '💡 Add your own voice in Settings → Sounds and I can play it.',
        '💡 Need a break from me? Click me and choose "Hide for 1 hour".',
      ],
    },
  };

  // 받침에 따라 "민수야" / "지영아", 영어는 이름 그대로
  function nameCall(name, lang) {
    const n = String(name || '').trim();
    if (!n) return '';
    if (lang !== 'ko') return n;
    const code = n.charCodeAt(n.length - 1);
    if (code < 0xac00 || code > 0xd7a3) return n;
    return (code - 0xac00) % 28 === 0 ? `${n}야` : `${n}아`;
  }

  function fill(template, vars = {}) {
    return String(template).replace(/\{(\w+)\}/g, (_m, k) => (vars[k] === undefined || vars[k] === null ? '' : String(vars[k])));
  }

  // 이름이 없으면 {call}이 들어간 문장은 고르지 않는다
  function pool(lang, category, hasName) {
    const list = (LINES[lang] || LINES.ko)[category] || [];
    return hasName ? list : list.filter((l) => !l.includes('{call}'));
  }

  // used: 오늘 이미 한 말(Set). 다 썼으면 처음부터
  function pickLine(lang, category, { name = '', vars = {}, used = null, rng = Math.random } = {}) {
    const list = pool(lang, category, !!String(name).trim());
    if (!list.length) return null;
    let fresh = used ? list.filter((l) => !used.has(l)) : list;
    if (!fresh.length) fresh = list;
    const raw = fresh[Math.floor(rng() * fresh.length) % fresh.length];
    const text = fill(raw, { ...vars, call: nameCall(name, lang) });
    return { raw, text: lang === 'en' && Number(vars.n) === 1 ? text.replace(/\b1 days\b/, '1 day') : text };
  }

  // 지금 시간·D-day에 어울리는 말의 종류
  function categoryFor(date, { ddayDays = null, rng = Math.random } = {}) {
    const r = rng();
    if (ddayDays === 0 && r < 0.5) return 'ddayToday';
    if (ddayDays === 1 && r < 0.4) return 'ddaySoon';
    if (ddayDays !== null && ddayDays >= 2 && ddayDays <= 30 && r < 0.25) return 'dday';
    const h = date.getHours();
    const r2 = rng();
    if (h >= 23 || h < 5) return r2 < 0.7 ? 'night' : 'cheer';
    if (h < 10) return r2 < 0.5 ? 'morning' : 'cheer';
    if (h >= 12 && h < 14 && r2 < 0.3) return 'lunch';
    if (h >= 18 && h < 21 && r2 < 0.25) return 'evening';
    if (r2 < 0.5) return 'cheer';
    return r2 < 0.75 ? 'stretch' : 'water';
  }

  // 하루에 하나씩 알려 줄 것: 몇 번째를 말할지 (오늘 이미 했거나 다 했으면 null)
  function tipIndex(done, lastDay, today, total) {
    const n = Number.isInteger(done) && done >= 0 ? done : 0;
    if (n >= total || lastDay === today) return null;
    return n;
  }

  const api = { LINES, nameCall, fill, pickLine, categoryFor, tipIndex };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Lines = api;
})(typeof window !== 'undefined' ? window : globalThis);
