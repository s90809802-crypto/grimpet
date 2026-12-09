// 미니게임: 별 받기(창 안), 숨바꼭질(화면 가장자리 전체), 가위바위보(창 안)
// app.js가 넘겨주는 ctx로 펫과 창을 다룬다.
const GR = window.Games;

export function createGames(ctx) {
  const { $, t, store } = ctx;
  const state = { mode: null }; // null | 'catch' | 'seek' | 'rps'

  // ---------- 놀이 목록 ----------
  function bestText(key) {
    const b = store.get(`best-${key}`, 0);
    return b > 0 ? t('game.best', { n: b }) : t('game.noBest');
  }
  function paintMenu() {
    $('gm-catch-best').textContent = bestText('catch');
    $('gm-seek-best').textContent = bestText('seek');
    const r = GR.rpsRecord(store.get('rps', null), null);
    $('gm-rps-best').textContent = r.win + r.lose + r.draw ? t('rps.short', { w: r.win, l: r.lose }) : t('game.noBest');
  }
  function blocked() {
    if (ctx.focusing()) { ctx.closeAll(); ctx.say('gameFocus', {}, { force: true, ms: 4500 }); return true; }
    return false;
  }
  function openMenu() {
    if (blocked()) return;
    paintMenu();
    ctx.openPanel('games');
  }
  function open(key) {
    if (blocked()) return;
    stop(true);
    if (key === 'catch') startCatch();
    else if (key === 'seek') startSeek();
    else if (key === 'rps') openRps();
    else openMenu();
  }
  for (const k of ['catch', 'seek', 'rps']) $(`gm-${k}`).addEventListener('click', () => open(k));
  $('games-close').addEventListener('click', () => ctx.closePanel('games'));

  // ---------- 별 받기 ----------
  const cv = $('catch-canvas');
  const g2 = cv.getContext('2d');
  const W = 286, H = 330;
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  cv.width = W * dpr; cv.height = H * dpr;
  g2.setTransform(dpr, 0, 0, dpr, 0, 0);
  const EMOJI = { star: '⭐', heart: '💗', cloud: '🌧️' };
  const c = { paused: false, running: false, raf: 0, score: 0, lives: 3, items: [], x: W / 2, target: W / 2, keys: 0, last: 0, spawnIn: 0, flash: 0, img: null, iw: 64, ih: 64 };
  const CH = 66; // 잡는 캐릭터 높이

  function catcherImage() {
    const url = ctx.images().base;
    c.img = null;
    if (!url) { c.iw = 58; c.ih = 58; return; }
    const img = new Image();
    img.onload = () => { const ratio = img.naturalWidth / Math.max(1, img.naturalHeight); c.ih = CH; c.iw = Math.min(110, CH * ratio); c.img = img; };
    img.src = url;
  }
  function hud() {
    $('catch-score').textContent = t('game.score', { n: c.score });
    $('catch-best').textContent = bestText('catch');
    $('catch-lives').textContent = '❤️'.repeat(c.lives) + '🤍'.repeat(Math.max(0, 3 - c.lives));
  }
  function startCatch() {
    state.mode = 'catch';
    catcherImage();
    Object.assign(c, { paused: false, running: true, score: 0, lives: 3, items: [], x: W / 2, target: W / 2, keys: 0, last: performance.now(), spawnIn: 500, flash: 0 });
    $('catch-over').hidden = true;
    $('catch-again').textContent = t('game.again');
    hud();
    ctx.openPanel('catch');
    cancelAnimationFrame(c.raf);
    c.raf = requestAnimationFrame(catchFrame);
  }
  function endCatch() {
    c.running = false;
    cancelAnimationFrame(c.raf);
    const b = GR.best(c.score, store.get('best-catch', 0));
    store.set('best-catch', b.best);
    $('catch-result').textContent = t(b.isNew && c.score > 0 ? 'game.newBest' : 'game.result', { n: c.score });
    $('catch-over').hidden = false;
    hud();
    if (b.isNew && c.score > 0) { ctx.hearts(); ctx.react('celebrate', 3); } else ctx.react('happy', 2);
    $('catch-again').focus();
  }
  function catchFrame(now) {
    if (!c.running) return;
    if (c.paused) { c.last = now; c.raf = requestAnimationFrame(catchFrame); return; }
    if (!ctx.isOpen('catch')) { c.running = false; state.mode = null; return; } // 창을 닫으면 멈춘다
    const dt = Math.min(0.05, (now - c.last) / 1000);
    c.last = now;
    const diff = GR.catchDifficulty(c.score);
    // 움직이기: 마우스를 따라가거나 화살표 키
    if (c.keys) c.target = Math.min(W - 20, Math.max(20, c.target + c.keys * 360 * dt));
    c.x += (c.target - c.x) * Math.min(1, dt * 14);
    // 떨어뜨리기
    c.spawnIn -= dt * 1000;
    if (c.spawnIn <= 0) {
      c.spawnIn = diff.every * (0.7 + Math.random() * 0.6);
      c.items.push({ x: 18 + Math.random() * (W - 36), y: -20, kind: GR.catchKind(Math.random(), c.score), v: diff.speed * (0.85 + Math.random() * 0.3), wob: Math.random() * 6 });
    }
    const top = H - CH - 6;
    const half = Math.max(22, c.iw / 2 - 6);
    for (const it of c.items) {
      it.y += it.v * dt;
      if (!it.done && it.y >= top && it.y <= top + 30 && Math.abs(it.x - c.x) <= half) {
        it.done = 'caught';
        if (it.kind === 'star') { c.score += 1; ctx.fireSound('happy'); }
        else if (it.kind === 'heart') { c.score += 3; c.lives = Math.min(3, c.lives + 1); }
        else { c.lives -= 1; c.flash = 0.35; }
        hud();
      } else if (!it.done && it.y > H + 10) {
        it.done = 'missed';
        if (it.kind === 'star') { c.lives -= 1; c.flash = 0.35; hud(); }
      }
    }
    c.items = c.items.filter((it) => !it.done);
    c.flash = Math.max(0, c.flash - dt);
    draw(now);
    if (c.lives <= 0) { endCatch(); return; }
    c.raf = requestAnimationFrame(catchFrame);
  }
  function draw(now) {
    g2.clearRect(0, 0, W, H);
    if (c.flash > 0) { g2.fillStyle = `rgba(220, 60, 60, ${c.flash * 0.5})`; g2.fillRect(0, 0, W, H); }
    g2.textAlign = 'center';
    g2.textBaseline = 'middle';
    g2.font = '26px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    for (const it of c.items) g2.fillText(EMOJI[it.kind], it.x + Math.sin(now / 200 + it.wob) * 3, it.y);
    const y = H - CH - 4;
    if (c.img) g2.drawImage(c.img, c.x - c.iw / 2, y, c.iw, c.ih);
    else {
      g2.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#26335c';
      g2.beginPath(); g2.arc(c.x, y + 32, 28, 0, Math.PI * 2); g2.fill();
      g2.fillText('🐾', c.x, y + 33);
    }
  }
  cv.addEventListener('mousemove', (e) => { const r = cv.getBoundingClientRect(); c.target = Math.min(W - 20, Math.max(20, ((e.clientX - r.left) / r.width) * W)); });
  window.addEventListener('keydown', (e) => {
    if (state.mode !== 'catch' || !c.running) return;
    if (e.key === 'ArrowLeft') { c.keys = -1; e.preventDefault(); }
    if (e.key === 'ArrowRight') { c.keys = 1; e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') c.keys = 0; });
  // 다른 앱을 누르면 잠깐 멈춘다 (모르는 사이에 생명이 줄지 않게)
  function pauseCatch(on) {
    if (!c.running || c.paused === on) return;
    c.paused = on;
    $('catch-result').textContent = on ? t('game.paused') : '';
    $('catch-again').textContent = t(on ? 'game.resume' : 'game.again');
    $('catch-over').hidden = !on;
  }
  window.addEventListener('blur', () => pauseCatch(true));
  $('catch-again').addEventListener('click', () => { if (c.running && c.paused) { pauseCatch(false); ctx.focus(); } else startCatch(); });
  $('catch-back').addEventListener('click', () => { c.running = false; state.mode = null; openMenu(); });
  $('catch-close').addEventListener('click', () => { c.running = false; state.mode = null; ctx.closePanel('catch'); });

  // ---------- 숨바꼭질 ----------
  const s = { plan: [], round: 0, caught: 0, missedInRow: 0, showing: false, timer: 0, saved: null };
  function startSeek() {
    ctx.closeAll();
    state.mode = 'seek';
    const xr = ctx.xRange();
    const plan = GR.seekPlan(8, ctx.wa(), xr, { floor: ctx.floor(), top: ctx.topY() }, Math.random);
    Object.assign(s, { plan, round: 0, caught: 0, missedInRow: 0, showing: false, saved: { ...ctx.pos(), peek: ctx.getPeek() } });
    ctx.status();
    ctx.setPeek(null, false);
    ctx.say('seekStart', {}, { force: true, ms: 2600 });
    clearTimeout(s.timer);
    s.timer = setTimeout(nextHide, 2700);
  }
  function nextHide() {
    if (state.mode !== 'seek') return;
    s.showing = false;
    ctx.petVisible(false);
    if (s.round >= s.plan.length || s.missedInRow >= 3) { endSeek(); return; }
    s.timer = setTimeout(() => {
      if (state.mode !== 'seek') return;
      const p = s.plan[s.round];
      ctx.placeAt(p.x, p.y);
      ctx.setPeek(p.side, false);
      ctx.petVisible(true);
      s.showing = true;
      s.timer = setTimeout(() => { s.missedInRow++; s.round++; nextHide(); }, p.ms);
    }, 380 + Math.random() * 600);
  }
  function onPetDown() {
    if (state.mode !== 'seek') return false;
    if (!s.showing) return true;
    clearTimeout(s.timer);
    s.showing = false;
    s.caught++;
    s.missedInRow = 0;
    s.round++;
    ctx.hearts();
    ctx.fireSound('pat');
    s.timer = setTimeout(nextHide, 450);
    return true;
  }
  function endSeek(cancelled = false) {
    clearTimeout(s.timer);
    const gone = s.missedInRow >= 3;
    state.mode = null;
    ctx.setPeek(s.saved ? s.saved.peek : null, false);
    if (s.saved) ctx.placeAt(s.saved.x, s.saved.y);
    ctx.petVisible(true);
    ctx.status();
    if (cancelled) return;
    const b = GR.best(s.caught, store.get('best-seek', 0));
    store.set('best-seek', b.best);
    const vars = { n: s.caught, total: s.plan.length };
    if (gone) ctx.react('look', 3, 'seekGone', vars);
    else if (b.isNew && s.caught > 0) { ctx.hearts(); ctx.react('celebrate', 3, 'seekBest', vars); }
    else ctx.react('happy', 2.5, 'seekDone', vars);
  }

  // ---------- 가위바위보 ----------
  const HAND = { rock: '✊', paper: '✋', scissors: '✌️' };
  let rpsBusy = false;
  function paintRps() {
    const r = GR.rpsRecord(store.get('rps', null), null);
    $('rps-record').textContent = t('rps.record', { w: r.win, l: r.lose, d: r.draw, s: r.streak, b: r.best });
  }
  function openRps() {
    state.mode = 'rps';
    rpsBusy = false;
    $('rps-pet').textContent = '❔';
    $('rps-me').textContent = '';
    $('rps-result').textContent = t('rps.pick');
    $('rps-result').className = 'rps-result';
    paintRps();
    ctx.openPanel('rps');
  }
  for (const b of document.querySelectorAll('[data-rps]')) {
    b.addEventListener('click', () => {
      if (rpsBusy) return;
      rpsBusy = true;
      const me = b.dataset.rps;
      const petPick = GR.RPS[Math.floor(Math.random() * 3)];
      $('rps-me').textContent = HAND[me];
      $('rps-result').textContent = t('rps.go');
      $('rps-result').className = 'rps-result';
      let i = 0;
      const spin = setInterval(() => { $('rps-pet').textContent = HAND[GR.RPS[i++ % 3]]; }, 90);
      setTimeout(() => {
        clearInterval(spin);
        $('rps-pet').textContent = HAND[petPick];
        const res = GR.rpsResult(me, petPick);
        store.set('rps', GR.rpsRecord(store.get('rps', null), res));
        $('rps-result').textContent = t(`rps.${res}`);
        $('rps-result').className = `rps-result ${res}`;
        paintRps();
        if (res === 'lose') ctx.react('happy', 2); else if (res === 'win') ctx.react('look', 2);
        rpsBusy = false;
      }, 700);
    });
  }
  $('rps-back').addEventListener('click', () => { state.mode = null; openMenu(); });
  $('rps-close').addEventListener('click', () => { state.mode = null; ctx.closePanel('rps'); });

  // 진행 중인 놀이를 끝낸다 (quiet면 말없이)
  function stop(quiet = false) {
    if (state.mode === 'seek') endSeek(true);
    if (state.mode === 'catch') { c.running = false; cancelAnimationFrame(c.raf); }
    state.mode = null;
    if (!quiet) ctx.status();
  }

  return {
    openMenu, open, stop, onPetDown,
    get mode() { return state.mode; },
    get seeking() { return state.mode === 'seek'; },
  };
}
