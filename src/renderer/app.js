// 그림펫 — 화면: 펫 움직임, 말풍선, 카드, 뽀모도로, 설정, 처음 안내
import { createPet, IMAGE_STATES } from './pet.js';
import { prepareImage } from './imageprep.js';
import { createGames } from './games.js';

const { Geometry: G, I18n, Lines: L, Prefs: PF, Stats: ST, Pomodoro: P, Sounds: SD, Themes: TH, Rewards: RW, Pets: PT, Potion: PO } = window;
const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const now = () => (query.get('now') ? new Date(query.get('now')) : new Date());
const rand = (a, b) => a + Math.random() * (b - a);
const show = (el, on) => el.classList.toggle('gone', !on);

// ---------- 브라우저에서 미리 볼 때 쓰는 가짜 통로 (시험용) ----------
function fallbackBridge() {
  const noop = () => {};
  const wa = { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
  const settings = { visible: true, bubbles: true, autoLaunch: true, size: query.get('size') || 'small', opacity: 1, hideMeet: true, hideBusy: true, noCapture: false,
    lang: query.get('lang') || 'ko', theme: query.get('theme') || 'cream', font: Number(query.get('font')) || 1, onboarded: !query.has('ob') };
  let stateCb = noop;
  return {
    init: async () => ({ settings, lang: settings.lang, displays: [{ id: 1, bounds: wa, workArea: wa }], onBattery: false, size: { w: window.innerWidth, h: window.innerHeight },
      position: { x: 0, y: 0 }, images: query.get('img') ? { base: query.get('img') } : {}, update: query.get('update') ? { version: query.get('update') } : null,
      version: '0.0.0', platform: 'browser', hideKey: 'Ctrl+Shift+Y', smoke: false }),
    set: (k, v) => { settings[k] = v; stateCb({ settings: { ...settings }, lang: settings.lang || 'ko', displays: [{ id: 1, bounds: wa, workArea: wa }], onBattery: false }); },
    onState: (cb) => { stateCb = cb; }, onCommand: noop,
    blur: noop, reload: () => location.reload(), notify: noop, ready: noop, moveTo: noop, setClickThrough: noop, focus: noop, status: noop, menu: noop, hide: noop, snooze: noop, open: noop, log: noop,
    shout: () => {}, potionEnd: () => {},
    switchPet: async () => ({}), dropPet: async () => true, exportPet: async () => ({ status: 'ok' }), importPet: async () => ({ status: 'canceled' }),
    checkUpdate: async () => ({ status: 'latest' }), pickImage: async () => null, saveImage: async () => true, clearImage: async () => true,
    pickSounds: async () => [], loadSound: async () => null, deleteSound: async () => true,
    exportBackup: async () => ({ status: 'ok' }), importBackup: async () => ({ status: 'canceled' }), reset: async () => false,
  };
}
const REAL = !!window.pet;
const bridge = window.pet || fallbackBridge();
window.addEventListener('error', (e) => bridge.log(`${e.message} @ ${e.filename}:${e.lineno}`));
window.addEventListener('unhandledrejection', (e) => bridge.log(`unhandled: ${e.reason && e.reason.stack ? e.reason.stack : e.reason}`));

const init = await bridge.init();
let settings = init.settings;
let lang = init.lang;
let displays = init.displays;
let onBattery = init.onBattery;
let update = init.update || null;
const size = init.size;
const t = (key, vars) => I18n.t(lang, key, vars);

// ---------- 저장 (이 컴퓨터에만) ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 공간 문제는 무시 */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* 무시 */ } },
};
let userName = query.has('name') ? query.get('name') : String(store.get('name', '') || '');
let prefs = PF.normalizePrefs(store.get('prefs', null));
prefs.sounds = prefs.sounds.map((x) => SD.normalizeSound(x)).filter((x) => x.id).slice(0, 30);
const savePrefs = () => store.set('prefs', prefs);
let focusLog = ST.clean(store.get('focusLog', {}));
// 지금까지 집중한 시간(초). 꾸미기를 여는 데 쓴다
let focusTotal = query.has('focusMin') ? Number(query.get('focusMin')) * 60 : store.get('focusTotal', null);
if (!Number.isFinite(focusTotal) || focusTotal < 0) { focusTotal = Object.values(focusLog).reduce((a, b) => a + b, 0); store.set('focusTotal', focusTotal); }
// 펫 보관함: 펫마다 이름·보는 쪽·꾸미기를 따로 기억한다
const firstPets = store.get('pets', null) === null;
let { pets, current: petId } = PT.normalize(store.get('pets', null), store.get('petId', null));
if (firstPets) pets[0].face = prefs.face; // 예전 설정 옮기기
const curPet = () => pets.find((p) => p.id === petId) || pets[0];
const savePets = () => { store.set('pets', pets); store.set('petId', petId); };
if (firstPets) savePets();
// 지난 날의 "오늘 한 말" 기록은 지운다
try { for (const k of Object.keys(localStorage)) if (k.startsWith('used-') && k !== `used-${PF.dayKey(now())}`) localStorage.removeItem(k); } catch { /* 무시 */ }

// ---------- 펫 ----------
const pet = createPet($('petbox'));
let images = { ...(init.images || {}) };
let petRect = { left: 0, top: 0, right: 0, bottom: 0 };
function refreshRect() { petRect = pet.rect(); }
function applyPetLook() {
  pet.setFace(curPet().face);
  const lk = RW.cleanLook(curPet().look, focusTotal);
  const item = RW.byId(lk.acc);
  pet.setLook(item ? { icon: item.icon, x: lk.x, y: lk.y, s: lk.s } : null);
}
function applyLook() {
  TH.apply(document.documentElement, settings.theme);
  document.documentElement.style.fontSize = `${13 * (settings.font || 1)}px`;
  document.documentElement.style.setProperty('--pet-opacity', String(settings.opacity || 1));
  pet.setSize(settings.size);
  applyPetLook();
  document.documentElement.style.setProperty('--pet-h', `${pet.height}px`);
  document.documentElement.style.setProperty('--head-gap', `${Math.round(pet.height * (peek === 'bottom' ? 0.5 : 1)) + 26}px`);
  refreshRect();
  updateShift(true);
}
function applyI18n() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.innerHTML = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-ph]')) el.placeholder = t(el.dataset.i18nPh);
  for (const el of document.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  $('ob-tip4').innerHTML = init.hideKey ? t('ob.tip4', { key: init.hideKey }) : '';
  show($('ob-tip4'), !!init.hideKey);
  pet.setPlaceholderText(t('placeholder.text'));
  for (const btn of document.querySelectorAll('[data-pkey], [data-skey]')) { // 언어를 바꾸면 +/− 단추 설명도 바꾼다
    const k = btn.dataset.pkey || btn.dataset.skey;
    btn.setAttribute('aria-label', `${t(k === 'rounds' ? 'pomo.rounds' : k === 'focusMin' ? 'pomo.focus' : 'pomo.break')} ${btn.dataset.step > 0 ? '+' : '−'}`);
  }
}

// ---------- 위치: 화면 끝까지 걷기, 여러 모니터 ----------
let pos = { ...init.position };
let wa = displays[0].workArea;
function pickDisplay(x = pos.x + size.w / 2, y = pos.y + size.h - 30) {
  const d = G.displayAt(displays, x, y) || displays[0];
  wa = d.workArea;
}
const floor = () => G.floorY(wa, size.h);
function margins() {
  const half = Math.max(16, (petRect.right - petRect.left) / 2);
  return { left: size.w / 2 - half, right: size.w / 2 - half };
}
const xRange = () => G.petXRange(wa, size.w, margins());
const petWidth = () => Math.max(40, pet.width);
function moveWindow() { bridge.moveTo(Math.round(pos.x), Math.round(pos.y)); updateShift(); }
let lastShift = null;
function updateShift(force = false) {
  const s = REAL ? G.panelShift(pos.x, size.w, 330, wa) : Number(query.get('shift')) || 0;
  // 화면이 낮아 창 위쪽이 화면 밖으로 나가 있으면, 카드와 설정 창의 높이를 보이는 만큼으로 줄인다
  const avail = REAL ? Math.max(200, Math.min(size.h, pos.y + size.h - wa.y)) : window.innerHeight;
  document.documentElement.style.setProperty('--avail', `${avail}px`);
  if (s === lastShift && !force) return;
  lastShift = s;
  document.documentElement.style.setProperty('--shift', `${s}px`);
}
function settle() { // 화면 구성이 바뀌었거나 처음 켰을 때: 지금 화면의 바닥·범위 안으로
  pickDisplay();
  const r = xRange();
  pos.x = Math.min(Math.max(pos.x, r.min), r.max);
  pos.y = floor();
  if (REAL) moveWindow();
}

// ---------- 소리 ----------
const soundUrls = new Map();
let nowPlaying = null;
let lastSoundAt = 0;
const soundLastAt = {};
const startedAt = Date.now();
async function soundUrl(s) {
  if (!soundUrls.has(s.id)) {
    soundUrls.set(s.id, await bridge.loadSound(s.id, s.ext));
    while (soundUrls.size > 6) soundUrls.delete(soundUrls.keys().next().value); // 메모리를 아끼려고 최근 6개만 들고 있는다
  }
  return soundUrls.get(s.id);
}
function stopSound() {
  if (nowPlaying) { try { nowPlaying.pause(); } catch { /* 이미 멈춤 */ } nowPlaying = null; }
  for (const b of document.querySelectorAll('.round-btn.playing')) { b.classList.remove('playing'); b.textContent = '▶'; }
}
async function playSound(s, { force = false, preview = false } = {}) {
  if (!s) return null;
  if (!preview) {
    if (!prefs.snd.on || !settings.visible) return null;
    if (prefs.snd.quiet && PF.inQuietHours(now(), prefs.quiet)) return null;
    if (!force && Date.now() - lastSoundAt < 2500) return null;
  }
  lastSoundAt = Date.now();
  soundLastAt[s.id] = Date.now();
  const url = await soundUrl(s);
  if (!url) return null;
  stopSound();
  const a = new Audio(url);
  a.volume = Math.min(1, prefs.snd.vol * s.vol);
  nowPlaying = a;
  a.addEventListener('ended', () => { if (nowPlaying === a) stopSound(); });
  a.play().catch(() => { if (nowPlaying === a) stopSound(); });
  return a;
}
const POMO_EVENTS = ['focus', 'brk', 'done'];
function fireSound(event) {
  if (prefs.snd.focus && timer.mode === 'focus' && !timer.clock.pausedAt && !POMO_EVENTS.includes(event)) return false;
  const s = SD.pickSound(prefs.sounds, event, Math.random);
  if (!s) return false;
  if (Date.now() - lastSoundAt < 2500 && !POMO_EVENTS.includes(event)) return false;
  playSound(s, { force: true });
  return true;
}
let audioCtx = null;
function chime(kind = 'up') {
  if (!prefs.chime || !prefs.snd.on) return; // 펫이 숨어 있어도 뽀모도로 알림음은 울린다
  if (prefs.snd.quiet && PF.inQuietHours(now(), prefs.quiet)) return;
  try {
    audioCtx ||= new AudioContext();
    const notes = kind === 'up' ? [659.25, 880] : kind === 'done' ? [659.25, 783.99, 1046.5] : [880, 659.25];
    notes.forEach((f, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t0 = audioCtx.currentTime + i * 0.16;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.14 * prefs.snd.vol + 0.01, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0);
      o.stop(t0 + 0.5);
    });
  } catch { /* 소리를 못 내는 컴퓨터 */ }
}

// ---------- 말풍선 ----------
const usedKey = () => `used-${PF.dayKey(now())}`;
const mutedToday = () => store.get('muteDay', '') === PF.dayKey(now());
let bubbleTimer = null;
function showBubble(text, { ms = prefs.dur, force = false, meta = null } = {}) {
  if (!text || (!settings.bubbles && !force)) return;
  if (anyPanelOpen()) return;
  $('bubble-text').textContent = text;
  $('bubble').classList.remove('hidden');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(hideBubble, ms);
  const lineSnd = meta && meta.line ? SD.soundForLine(prefs.lineSounds, prefs.sounds, meta.line) : null;
  if (lineSnd) playSound(lineSnd, { force: true });
  else if (!(meta && meta.mine && fireSound('mine'))) fireSound('bubble');
}
function hideBubble() { $('bubble').classList.add('hidden'); }
$('bubble').addEventListener('click', hideBubble);
function say(category, vars = {}, opts = {}) {
  const used = new Set(store.get(usedKey(), []));
  const p = L.pickLine(lang, category, { name: userName, vars, used });
  if (!p) return;
  used.add(p.raw);
  store.set(usedKey(), [...used].slice(-80));
  showBubble(p.text, opts);
}
function main() { return PF.mainDday(now(), prefs.ddays, prefs.mainId); }
function speak() {
  if (!pet.hasImage) return say('placeholder');
  // 처음 며칠은 하루에 하나씩, 숨은 기능을 알려 준다
  const today = PF.dayKey(now());
  const tips = (L.LINES[lang] || L.LINES.ko).tips;
  const tipI = L.tipIndex(store.get('tipDone', 0), store.get('tipDay', ''), today, tips.length);
  if (tipI !== null) { store.set('tipDone', tipI + 1); store.set('tipDay', today); return showBubble(tips[tipI], { ms: 10000 }); }
  const mine = PF.pickCustomLine(prefs.lines, Math.random, prefs.ownOnly);
  if (mine) return showBubble(L.fill(mine, { call: L.nameCall(userName, lang) }), { meta: { mine: true, line: mine } });
  if (prefs.ownOnly && prefs.lines.length) return undefined;
  const m = main();
  const cat = L.categoryFor(now(), { ddayDays: m ? m.days : null });
  return say(cat, m ? { name: m.name, n: m.days } : {});
}
let nextBubbleAt = performance.now() + 9000; // 켜고 9초 뒤 첫 인사
const scheduleBubble = () => { nextBubbleAt = performance.now() + PF.bubbleDelayMs(prefs.freq, Math.random); };
const canAutoSpeak = () => !games.mode && settings.bubbles && !mutedToday() && !PF.inQuietHours(now(), prefs.quiet) && !anyPanelOpen() && !timer.mode && !['sleep', 'fall', 'land'].includes(state.action);

// ---------- 행동 ----------
const state = { action: 'idle', until: 0, targetX: 0, t: 0, vy: 0 };
// 빼꼼: 화면 가장자리에 끌어다 놓으면 머리만 내밀고 가만히 있는다 ('left' | 'right' | 'bottom' | null)
let peek = ['left', 'right', 'bottom'].includes(store.get('peek', null)) ? store.get('peek', null) : null;
// 놀이는 아래에서 만들지만, 그 전에 마우스가 움직여도 되도록 빈 것을 먼저 둔다
let games = { mode: null, seeking: false, onPetDown: () => false, stop() {}, open() {}, openMenu() {} };
let petHidden = false;
function setPeek(side, announce = false, persist = true) {
  if (side === peek) return;
  peek = side;
  if (persist) { if (side) store.set('peek', side); else store.del('peek'); }
  pet.setPeek(side);
  applyLook();
  if (side && announce && !store.get('peekSaid', false)) { store.set('peekSaid', true); say('peek', {}, { force: true, ms: 5000 }); }
}
let away = false;
function startAction(action, seconds) {
  state.action = action;
  state.t = 0;
  state.until = performance.now() + seconds * 1000;
  if (action !== 'walk') pet.setFacing(0);
  $('zzz').classList.toggle('hidden', action !== 'sleep');
  if (action === 'happy' || action === 'celebrate') fireSound('happy');
}
function chooseNext() {
  const forced = query.get('pose');
  if (forced) return startAction(forced, 3600);
  if (timer.mode && timer.clock.pausedAt) return startAction('idle', 30);
  if (timer.mode === 'focus') return startAction('study', 30);
  if (timer.mode === 'break') return startAction('rest', 30);
  if (peek) return startAction('idle', 30);
  if (away) return startAction('sleep', 30);
  const h = now().getHours();
  if (h >= 1 && h < 6 && Math.random() < 0.5) return startAction('sleep', 60);
  if (!prefs.stay && pet.hasImage && state.action !== 'walk' && Math.random() < 0.55) {
    const r = xRange();
    let target = pos.x + rand(120, 480) * (Math.random() < 0.5 ? -1 : 1);
    if (target < r.min || target > r.max) target = pos.x - (target - pos.x);
    state.targetX = Math.min(Math.max(target, r.min), r.max);
    if (Math.abs(state.targetX - pos.x) > 20) return startAction('walk', 90);
  }
  return Math.random() < 0.3 ? startAction('look', rand(2, 4)) : startAction('idle', rand(6, 12));
}
const WALK_SPEED = 55; // 1초에 55점
function updateWalk(dt) {
  const dx = state.targetX - pos.x;
  if (Math.abs(dx) < 2) { state.until = 0; return; }
  pos.x += Math.sign(dx) * Math.min(Math.abs(dx), WALK_SPEED * dt);
  pet.setFacing(Math.sign(dx));
  moveWindow();
}
function updateFall(dt) {
  state.vy += 2400 * dt;
  pos.y += state.vy * dt;
  if (pos.y >= floor()) { pos.y = floor(); moveWindow(); startAction('land', 0.25); return; }
  moveWindow();
}
function react(action, seconds, category, vars) {
  startAction(action, seconds);
  if (category) say(category, vars, { ms: 5000, force: true });
}

// ---------- 뽀모도로 ----------
let plan = P.clampPlan(store.get('pomoPlan', P.DEFAULT_PLAN));
let reloading = false;
const timer = { mode: null, plan, clock: P.startTimer(0), lastPhase: null, lastRound: 0, lastTickAt: 0, acc: 0 };
const pomoState = () => P.timerState(timer.plan, timer.clock, Date.now()); // 진행 중인 회차는 시작할 때의 설정을 따른다
// 앱을 껐다 켜도 하던 뽀모도로가 사라지지 않게 적어 둔다 (다시 켜면 멈춘 상태로 돌아온다)
function saveLive() {
  if (!timer.mode) { store.del('pomoLive'); return; }
  store.set('pomoLive', { plan: timer.plan, clock: timer.clock, lastTickAt: timer.lastTickAt });
}
function restoreLive() {
  const live = store.get('pomoLive', null);
  if (!live || !live.clock || !Number.isFinite(live.clock.startedAt) || !Number.isFinite(live.lastTickAt)) return;
  if (Date.now() - live.lastTickAt > 12 * 3600e3) { store.del('pomoLive'); return; } // 반나절 넘게 지난 건 버린다
  const p = P.clampPlan(live.plan);
  const clock = { startedAt: live.clock.startedAt, pausedMs: Number(live.clock.pausedMs) || 0, pausedAt: Number(live.clock.pausedAt) || 0 };
  const paused = P.pauseTimer(clock, live.lastTickAt);
  const st = P.timerState(p, paused, Date.now());
  if (st.phase === 'done') { store.del('pomoLive'); return; }
  Object.assign(timer, { mode: st.phase, plan: p, clock: paused, lastPhase: st.phase, lastRound: st.round, lastTickAt: Date.now(), acc: 0 });
  updatePill(); syncStatus();
}
// 펫이 숨어 있을 때 뽀모도로가 바뀌면 컴퓨터 알림으로 알려 준다
function notifyIfHidden(category, vars) {
  if (settings.visible) return;
  const p = L.pickLine(lang, category, { name: userName, vars });
  if (p) bridge.notify(t('pomo.title'), p.text);
}
function flushFocus() {
  if (timer.mode) saveLive();
  if (timer.acc < 1) return;
  focusLog = ST.addFocus(focusLog, now(), timer.acc);
  const before = focusTotal;
  focusTotal += timer.acc;
  timer.acc = 0;
  store.set('focusLog', focusLog);
  store.set('focusTotal', focusTotal);
  const fresh = RW.newly(before, focusTotal);
  if (fresh.length && !reloading) setTimeout(() => announceUnlock(fresh), 7000); // 다른 말풍선과 겹치지 않게 조금 뒤에
}
function announceUnlock(items) {
  const item = items.map((i) => `${i.icon} ${t(`acc.${i.id}`)}`).join(', ');
  if (!settings.visible) { const p = L.pickLine(lang, 'unlock', { vars: { item } }); if (p) bridge.notify(t('acc.title'), p.text); return; }
  hearts();
  say('unlock', { item }, { force: true, ms: 9000 });
  if (isOpen('settings')) selectTab(settingsTab);
}
function startPomodoro(p = plan) {
  flushFocus();
  plan = P.clampPlan(p);
  store.set('pomoPlan', plan);
  Object.assign(timer, { mode: 'focus', plan, clock: P.startTimer(Date.now()), lastPhase: 'focus', lastRound: 1, lastTickAt: Date.now(), acc: 0 });
  if (!fireSound('focus')) chime('up');
  closeAll();
  react('study', 30, 'focusStart', { min: plan.focusMin });
  updatePill(); syncStatus(); saveLive();
}
function stopTimer() {
  flushFocus();
  timer.mode = null;
  state.until = 0;
  updatePill(); syncStatus(); saveLive();
}
function stopPomodoro() {
  if (!timer.mode) return;
  stopTimer();
  closeAll();
  say('stopped', {}, { ms: 4000, force: true });
}
function togglePause() {
  if (!timer.mode) return;
  if (timer.clock.pausedAt) {
    timer.clock = P.resumeTimer(timer.clock, Date.now());
    timer.lastTickAt = Date.now();
    react(timer.mode === 'focus' ? 'study' : 'rest', 30, 'resumed');
  } else {
    flushFocus();
    timer.clock = P.pauseTimer(timer.clock, Date.now());
    react('idle', 30, 'paused');
  }
  updatePill(); syncStatus(); saveLive();
  if (isOpen('card')) fillCard();
}
function updatePill(st = timer.mode ? pomoState() : null) {
  const pill = $('pill');
  const on = !!st && st.phase !== 'done';
  pill.classList.toggle('hidden', !on);
  document.body.classList.toggle('has-pill', on);
  if (!on) return;
  pill.classList.toggle('break', st.phase === 'break' && !st.paused);
  pill.classList.toggle('paused', st.paused);
  const vars = { t: P.formatMs(st.remainingMs), r: st.phase === 'break' ? st.round + 1 : st.round, n: st.rounds };
  $('pill-text').textContent = t(st.paused ? 'pomo.pillPaused' : st.phase === 'focus' ? 'pomo.pillFocus' : 'pomo.pillBreak', st.paused ? { ...vars, r: st.round } : vars);
  $('pill-pause').textContent = st.paused ? '▶' : '⏸';
  $('pill-pause').setAttribute('aria-label', t(st.paused ? 'pomo.resume' : 'pomo.pause'));
}
function tickTimer() {
  if (!timer.mode) return;
  const nowMs = Date.now();
  // 컴퓨터가 잠들었다 깨어났으면: 잠든 시간은 세지 않고 멈춘 상태로 둔다
  if (!timer.clock.pausedAt && nowMs - timer.lastTickAt > 90e3) {
    timer.clock = P.pauseTimer(timer.clock, timer.lastTickAt);
    timer.lastTickAt = nowMs;
    startAction('idle', 30);
    updatePill(); syncStatus(); saveLive();
    notifyIfHidden('paused');
    return;
  }
  const st = pomoState();
  if (st.paused) { timer.lastTickAt = nowMs; updatePill(st); return; }
  if (timer.lastPhase === 'focus') { timer.acc += Math.min(5, (nowMs - timer.lastTickAt) / 1000); if (timer.acc >= 20) flushFocus(); }
  timer.lastTickAt = nowMs;
  if (Math.floor(nowMs / 1000) % 20 === 0) saveLive(); // 쉬는 시간에도 진행을 적어 둔다
  if (st.phase !== timer.lastPhase || st.round !== timer.lastRound) {
    flushFocus();
    const ev = st.phase === 'focus' ? 'focus' : st.phase === 'break' ? 'brk' : 'done';
    if (!fireSound(ev)) chime(st.phase === 'focus' ? 'up' : st.phase === 'done' ? 'done' : 'down');
    timer.lastPhase = st.phase;
    timer.lastRound = st.round;
    if (st.phase === 'done') {
      timer.mode = null;
      updatePill(null); syncStatus(); saveLive();
      notifyIfHidden('done');
      react('celebrate', 4, 'done');
      return;
    }
    timer.mode = st.phase;
    if (st.phase === 'break') { notifyIfHidden('breakStart', { round: st.round, min: timer.plan.breakMin }); react('happy', 3, 'breakStart', { round: st.round, min: timer.plan.breakMin }); }
    else { notifyIfHidden('focusAgain', { round: st.round }); react('study', 30, 'focusAgain', { round: st.round }); }
    saveLive();
    syncStatus();
  }
  updatePill(st);
  if (isOpen('card')) $('card-timer').innerHTML = timerChip();
}
setInterval(tickTimer, 1000);
window.addEventListener('beforeunload', () => { if (!reloading) flushFocus(); });
// 백업 불러오기·처음으로: 하던 것을 조용히 멈추고, 옛 내용이 다시 저장되지 않게 한 뒤 화면을 새로 읽는다
function hardReload(fill) {
  reloading = true;
  timer.mode = null; timer.acc = 0;
  stopSound();
  try { localStorage.clear(); for (const [k, v] of Object.entries(fill || {})) localStorage.setItem(k, v); } catch { /* 무시 */ }
  bridge.reload();
}
$('pill-pause').addEventListener('click', togglePause);
$('pill-stop').addEventListener('click', stopPomodoro);

function fmtDur(seconds) {
  const { h, m } = ST.hm(seconds);
  if (h && m) return t('time.hm', { h, m });
  if (h) return t('time.h', { h });
  return t('time.m', { m });
}
function fmtTotal(p) { return t('pomo.total', { t: fmtDur(P.totalMinutes(p) * 60) }); }
function timerChip() {
  if (!timer.mode) return t('pomo.chip', { f: plan.focusMin, r: plan.rounds });
  const st = pomoState();
  return `${t(st.paused ? 'pomo.chipResume' : 'pomo.chipPause', { t: P.formatMs(st.remainingMs) })}<span class="chip-stop" data-stop="1">${t('pomo.stop')}</span>`;
}
const POMO_STEP = { rounds: 1, focusMin: 5, breakMin: 1 };
function stepperSetup(attr, prefix, getDraft, setDraft, paint) {
  for (const btn of document.querySelectorAll(`[${attr}]`)) {
    const k = btn.getAttribute(attr);
    btn.setAttribute('aria-label', `${t(k === 'rounds' ? 'pomo.rounds' : k === 'focusMin' ? 'pomo.focus' : 'pomo.break')} ${btn.dataset.step > 0 ? '+' : '−'}`);
    btn.addEventListener('click', () => {
      const d = getDraft();
      setDraft(P.clampPlan({ ...d, [k]: d[k] + Number(btn.dataset.step) * POMO_STEP[k] }));
      paint();
    });
  }
  return () => { const d = getDraft(); for (const k of Object.keys(POMO_STEP)) $(`${prefix}-${k}`).textContent = d[k]; };
}
let draft = { ...plan };
const paintQuickNums = stepperSetup('data-pkey', 'q', () => draft, (d) => { draft = d; }, () => paintQuick());
function paintQuick() { paintQuickNums(); $('q-total').textContent = fmtTotal(draft); }
function openPomo() { draft = { ...plan }; paintQuick(); openPanel('pomo'); }
$('pomo-close').addEventListener('click', () => closePanel('pomo'));
$('pomo-start').addEventListener('click', () => startPomodoro(draft));

// ---------- 패널 열고 닫기 ----------
const PANELS = ['card', 'pomo', 'settings', 'imgedit', 'onboard', 'games', 'catch', 'rps', 'potion'];
const MODALS = ['pomo', 'settings', 'imgedit', 'onboard', 'games', 'catch', 'rps', 'potion'];
const isOpen = (id) => !$(id).classList.contains('hidden');
const anyPanelOpen = () => PANELS.some(isOpen);
const modalOpen = () => MODALS.some(isOpen);
function openPanel(id) {
  hideBubble();
  for (const p of PANELS) if (p !== id) $(p).classList.add('hidden');
  if (id !== 'potion') show($('mouth-dot'), false);
  $(id).classList.remove('hidden');
  $(id).scrollTop = 0;
  setIgnore(false);
  if (id !== 'card') bridge.focus();
}
function releaseFocus() { if (!anyPanelOpen() && !drag.active) bridge.blur(); } // 창을 다 닫으면 키보드를 원래 쓰던 앱에 돌려준다
function closePanel(id) { $(id).classList.add('hidden'); clearTimeout(cardTimer); releaseFocus(); }
function closeAll() { show($('mouth-dot'), false); for (const p of PANELS) if (!(p === 'onboard' && !settings.onboarded)) $(p).classList.add('hidden'); clearTimeout(cardTimer); releaseFocus(); }
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (isOpen('imgedit')) return closeImgEdit();
  if (isOpen('onboard')) return undefined; // 처음 안내는 건너뛰기 단추로만 닫는다
  return closeAll();
});

// ---------- 카드 ----------
const dateFmt = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', { month: 'short', day: 'numeric', weekday: 'short', ...(y !== now().getFullYear() ? { year: 'numeric' } : {}) });
};
const leftText = (n) => (n > 0 ? t('card.daysLeft', { n }) : n === 0 ? t('card.today') : t('card.daysAgo', { n: -n }));
function helloText() {
  const h = now().getHours();
  const part = h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 18 ? 'day' : h >= 18 && h < 23 ? 'evening' : 'night';
  const call = L.nameCall(userName, lang);
  return call ? t(`card.helloName.${part}`, { call }) : t(`card.hello.${part}`);
}
function fillCard() {
  const d = now();
  const m = main();
  show($('card-dday-box'), !!m);
  show($('card-empty'), !m);
  const st = timer.mode ? pomoState() : null;
  $('card-badge').textContent = st ? t(st.paused ? 'card.badgePaused' : st.phase === 'focus' ? 'card.badgeFocus' : 'card.badgeBreak') : m ? (m.days === 0 ? t('card.badgeToday') : t('card.badgeDday')) : '';
  if (m) {
    $('card-dday').textContent = PF.ddayLabel(m.days);
    $('card-name').textContent = m.name;
    $('card-when').textContent = `${dateFmt(m.date)} · ${leftText(m.days)}`;
  } else {
    $('card-hello').textContent = helloText();
  }
  show($('card-cta'), !pet.hasImage);
  show($('card-update'), !!update);
  if (update) $('card-update').textContent = t('card.update', { v: update.version });
  $('card-timer').innerHTML = timerChip();
  const sec = ST.todaySeconds(focusLog, d) + Math.floor(timer.acc);
  $('card-focus').innerHTML = sec >= 60 ? t('card.focusToday', { t: fmtDur(sec) }) : t('card.focusNone');
  const others = PF.sortedDdays(d, prefs.ddays).filter((e) => e.days >= 0 && (!m || e.id !== m.id)).slice(0, 3);
  $('card-events').replaceChildren(...others.map((e) => {
    const row = document.createElement('div');
    row.className = 'event';
    const nm = document.createElement('span');
    nm.textContent = e.name;
    const dd = document.createElement('b');
    dd.textContent = PF.ddayLabel(e.days);
    row.append(nm, dd);
    return row;
  }));
  $('card-mute').textContent = t(mutedToday() ? 'card.unmute' : 'card.mute');
}
let cardTimer = null;
function toggleCard(force) {
  const open = force === undefined ? !isOpen('card') : force;
  clearTimeout(cardTimer);
  if (!open) { $('card').classList.add('hidden'); releaseFocus(); return; }
  fillCard();
  openPanel('card');
  cardTimer = setTimeout(() => $('card').classList.add('hidden'), 30000);
}
$('card').addEventListener('mousemove', () => { clearTimeout(cardTimer); cardTimer = setTimeout(() => $('card').classList.add('hidden'), 30000); });
$('card-close').addEventListener('click', () => toggleCard(false));
$('card-add-dday').addEventListener('click', () => openSettings('dday'));
$('card-cta').addEventListener('click', () => openSettings('character'));
$('card-update').addEventListener('click', () => bridge.open('download'));
$('card-settings').addEventListener('click', () => openSettings());
$('card-play').addEventListener('click', () => games.openMenu());
$('card-potion').addEventListener('click', () => (potion.on ? openPotion() : feedPotion()));
$('card-hide').addEventListener('click', () => { toggleCard(false); bridge.snooze(60); });
$('card-mute').addEventListener('click', () => {
  const was = mutedToday();
  if (was) store.del('muteDay'); else store.set('muteDay', PF.dayKey(now()));
  toggleCard(false);
  say(was ? 'unmute' : 'mute', {}, { force: true, ms: 4000 });
});
$('card-timer').addEventListener('click', (e) => {
  if (timer.mode && e.target.dataset.stop) return stopPomodoro();
  if (timer.mode) return togglePause();
  return openPomo();
});

// 메뉴에 보여 줄 상태를 메인에 알려 준다
let lastStatus = '';
function syncStatus() {
  const m = main();
  const s = { game: !!games.mode, dday: m ? `${m.name} ${PF.ddayLabel(m.days)}` : null, pomo: !timer.mode ? 'idle' : timer.clock.pausedAt ? 'paused' : 'run', hasImage: pet.hasImage, stay: prefs.stay, potion: potion.on };
  const key = JSON.stringify(s);
  if (key === lastStatus) return;
  lastStatus = key;
  bridge.status(s);
}
setInterval(syncStatus, 60000);

// ---------- 쓰다듬기 ----------
function hearts() {
  const box = $('hearts');
  for (let i = 0; i < 4; i++) {
    const h = document.createElement('span');
    h.className = 'heart';
    h.textContent = ['💗', '💕', '🤍'][i % 3];
    h.style.left = `${(petRect.left + petRect.right) / 2 - 10 + rand(-30, 30)}px`;
    h.style.top = `${petRect.top + rand(0, 30)}px`;
    h.style.animationDelay = `${i * 0.15}s`;
    box.append(h);
    setTimeout(() => h.remove(), 2200);
  }
}
const inRect = (x, y, r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
const pat = { dist: 0, since: 0, lastX: null, lastY: null, cooldown: 0 };
function trackPat(x, y) {
  const ms = performance.now();
  if (!inRect(x, y, petRect) || !pet.hasImage || games.mode) { pat.lastX = null; return; }
  if (pat.lastX !== null) {
    if (ms - pat.since > 1500) { pat.dist = 0; pat.since = ms; }
    pat.dist += Math.hypot(x - pat.lastX, y - pat.lastY);
  } else { pat.since = ms; pat.dist = 0; }
  pat.lastX = x; pat.lastY = y;
  if (pat.dist > 350 && ms > pat.cooldown && !timer.mode) {
    pat.dist = 0;
    pat.cooldown = ms + 6000;
    hearts();
    fireSound('pat');
    react('happy', 2.5, 'pat');
  }
}

// ---------- 마우스: 클릭 통과, 클릭, 끌기, 오른쪽 클릭 ----------
function overInteractive(x, y) {
  if (!petHidden && inRect(x, y, petRect)) return true;
  for (const id of [...PANELS, 'bubble', 'pill', 'ppill']) {
    const el = $(id);
    if (!el.classList.contains('hidden') && inRect(x, y, el.getBoundingClientRect())) return true;
  }
  return false;
}
let ignoring = true;
function setIgnore(v) {
  if (v === ignoring) return;
  ignoring = v;
  bridge.setClickThrough(v);
}
const drag = { active: false, moved: false, sx: 0, sy: 0, px: 0, py: 0, heldAt: 0 };
function endDrag(click) {
  if (!drag.active) return;
  drag.active = false;
  if (!drag.moved) { if (click) { fireSound('click'); toggleCard(); } return; }
  // 가장자리 밖으로 끌어다 놓았으면 그쪽에서 머리만 빼꼼
  const r = xRange();
  const w = petWidth();
  const side = pos.y > floor() + pet.height * 0.22 ? 'bottom' : pos.x < r.min - w * 0.18 ? 'left' : pos.x > r.max + w * 0.18 ? 'right' : null;
  pos.x = Math.min(Math.max(pos.x, r.min), r.max);
  if (side) { pos.y = floor(); moveWindow(); setPeek(side, true); startAction('idle', 30); }
  else if (pos.y < floor() - 2) { state.vy = 0; startAction('fall', 10); } else { pos.y = floor(); moveWindow(); startAction('idle', 2.5); }
  kick();
}
window.addEventListener('mousemove', (e) => {
  if (drag.active) {
    // 단추를 누르지 않은 움직임이 섞여 들어오면 무시한다. 그런 것만 1초 가까이 이어지면 단추를 뗀 걸 놓친 것으로 보고 끝낸다
    if (!(e.buttons & 1)) { if (performance.now() - drag.heldAt > 900) endDrag(false); return; }
    drag.heldAt = performance.now();
    const dx = e.screenX - drag.sx, dy = e.screenY - drag.sy;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; setPeek(null); startAction('drag', 3600); hideBubble(); toggleCard(false); }
    if (drag.moved) {
      pickDisplay(e.screenX, e.screenY); // 끌고 간 모니터를 따라간다
      const r = xRange();
      const over = petWidth() * 0.6; // 가장자리 밖으로 조금 더 끌 수 있다 (놓으면 빼꼼)
      pos.x = Math.min(Math.max(drag.px + dx, r.min - over), r.max + over);
      pos.y = Math.min(Math.max(drag.py + dy, wa.y - (size.h - (pet.height + 26))), floor() + pet.height * 0.6);
      moveWindow();
    }
    return;
  }
  setIgnore(!overInteractive(e.clientX, e.clientY));
  trackPat(e.clientX, e.clientY);
  if (inRect(e.clientX, e.clientY, petRect) && !timer.mode) { // 마우스를 올리면 걷다가 멈춘다 (누르기 쉽게)
    if (state.action === 'walk') startAction('idle', 2.5);
  }
});
document.addEventListener('mouseleave', () => { if (!drag.active) setIgnore(true); });
window.addEventListener('mousedown', (e) => {
  if (games.seeking) { if (e.button === 0 && !petHidden && inRect(e.clientX, e.clientY, petRect)) games.onPetDown(); return; } // 숨바꼭질: 잡기
  if (e.button !== 0 || !inRect(e.clientX, e.clientY, petRect) || modalOpen()) return;
  if (e.target.closest('.panel')) return;
  Object.assign(drag, { active: true, moved: false, sx: e.screenX, sy: e.screenY, px: pos.x, py: pos.y, heldAt: performance.now() });
  if (state.action === 'walk') startAction('idle', 4);
});
window.addEventListener('mouseup', () => endDrag(true));
window.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  if (inRect(e.clientX, e.clientY, petRect) && !modalOpen()) bridge.menu();
});

// ---------- 설정 창 ----------
let settingsTab = 'character';
function openSettings(tab) {
  openPanel('settings');
  selectTab(tab || settingsTab);
}
function selectTab(tab) {
  const panes = { character: renderCharacter, dday: renderDday, bubble: renderBubble, pomo: renderPomoPane, sound: renderSound, general: renderGeneral };
  settingsTab = panes[tab] ? tab : 'character';
  for (const b of document.querySelectorAll('.tab')) { b.classList.toggle('on', b.dataset.tab === settingsTab); b.setAttribute('aria-selected', b.dataset.tab === settingsTab ? 'true' : 'false'); }
  for (const p of document.querySelectorAll('.pane')) p.classList.toggle('on', p.dataset.pane === settingsTab);
  panes[settingsTab]();
}
for (const b of document.querySelectorAll('.tab')) b.addEventListener('click', () => { selectTab(b.dataset.tab); $('settings').scrollTop = 0; });
$('settings-close').addEventListener('click', () => closePanel('settings'));

function segSelect(id, value, onPick) {
  for (const b of $(id).querySelectorAll('button')) {
    b.classList.toggle('on', String(b.dataset.v) === String(value));
    b.setAttribute('aria-pressed', String(b.dataset.v) === String(value) ? 'true' : 'false');
    b.onclick = () => onPick(b.dataset.v);
  }
}
function confirmDelete(btn) { // 지우기는 두 번 눌러야 지운다
  if (btn.dataset.armed) return true;
  btn.dataset.armed = '1';
  const old = btn.textContent;
  btn.textContent = t('common.confirmDelete');
  btn.classList.add('armed');
  setTimeout(() => { if (btn.isConnected && btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = old; btn.classList.remove('armed'); } }, 2500);
  return false;
}
// 지운 직후 잠깐 "되돌리기"를 보여 준다
let undoTimer = null;
let undoFn = null;
function offerUndo(text, fn) {
  undoFn = fn;
  $('undo-text').textContent = text;
  show($('undo'), true);
  clearTimeout(undoTimer);
  undoTimer = setTimeout(() => { show($('undo'), false); undoFn = null; }, 7000);
}
$('undo-btn').addEventListener('click', async () => {
  const fn = undoFn;
  undoFn = null;
  clearTimeout(undoTimer);
  show($('undo'), false);
  if (fn) await fn();
  if (isOpen('settings')) selectTab(settingsTab);
});
function itemRow({ text, sub, on, onPick, onDelete, confirm = false }) {
  const row = document.createElement('div');
  row.className = `item${on ? ' on' : ''}`;
  if (onPick) {
    row.classList.add('pickable');
    row.setAttribute('role', 'radio');
    row.setAttribute('aria-checked', on ? 'true' : 'false');
    row.tabIndex = 0;
    const dot = document.createElement('i');
    dot.className = 'dot';
    row.append(dot);
    row.addEventListener('click', (e) => { if (!e.target.closest('.x, select')) onPick(); });
    row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(); } });
  }
  const g = document.createElement('span');
  g.className = 'grow';
  g.textContent = text;
  g.title = text;
  row.append(g);
  if (sub) { const b = document.createElement('b'); b.className = 'dd'; b.textContent = sub; row.append(b); }
  if (onDelete) {
    const x = document.createElement('button');
    x.className = 'x';
    x.setAttribute('aria-label', `${text} ${t('common.delete')}`);
    x.textContent = '×';
    x.addEventListener('click', () => { if (!confirm || confirmDelete(x)) onDelete(); });
    row.append(x);
  }
  return row;
}

// 캐릭터 탭
function renderCharacter() {
  $('img-slots').replaceChildren(...IMAGE_STATES.map((key) => {
    const label = t(`slot.${key}`);
    const b = document.createElement('div');
    b.className = `slot${images[key] ? ' filled' : ''}${key === 'base' ? ' main' : ''}`;
    b.setAttribute('role', 'button');
    b.tabIndex = 0;
    if (images[key]) b.style.backgroundImage = `url(${images[key]})`;
    b.setAttribute('aria-label', t(images[key] ? 'slot.change' : 'slot.put', { slot: label }));
    b.title = b.getAttribute('aria-label');
    const plus = document.createElement('i'); plus.className = 'plus'; plus.textContent = '＋';
    const sp = document.createElement('span'); sp.textContent = label;
    b.append(plus, sp);
    const go = () => pickFor(key);
    b.addEventListener('click', (e) => { if (!e.target.closest('.rm')) go(); });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    if (images[key] && key !== 'base') {
      const rm = document.createElement('button');
      rm.className = 'rm'; rm.textContent = '×';
      rm.setAttribute('aria-label', t('slot.remove', { slot: label }));
      rm.addEventListener('click', async () => {
        const old = images[key];
        await bridge.clearImage(key); delete images[key]; await pet.setImages(images); renderCharacter();
        offerUndo(t('undo.removed', { name: label }), async () => { if (await bridge.saveImage(key, old)) { images = { ...images, [key]: old }; await pet.setImages(images); applyLook(); } });
      });
      b.append(rm);
    }
    return b;
  }));
  show($('img-reset'), !!images.base);
  renderPets();
  renderAcc();
  segSelect('c-size', settings.size, (v) => bridge.set('size', v));
  segSelect('c-opacity', settings.opacity, (v) => bridge.set('opacity', Number(v)));
  segSelect('c-face', curPet().face, (v) => { curPet().face = v; savePets(); pet.setFace(v); renderCharacter(); });
  $('c-stay').checked = prefs.stay;
  if (document.activeElement !== $('c-name')) $('c-name').value = userName;
}
async function pickFor(key) {
  $('img-error').textContent = '';
  if (key !== 'base' && !images.base) { $('img-error').textContent = t('img.errBaseFirst'); return; }
  const r = await bridge.pickImage();
  bridge.focus();
  if (!r) return;
  if (r.error) { $('img-error').textContent = t(r.error); return; }
  openImgEdit(key, r.dataUrl, 'settings', !!r.animated);
}
$('img-reset').addEventListener('click', async () => {
  if (!confirmDelete($('img-reset'))) return;
  const old = { ...images };
  await bridge.clearImage('all');
  images = {};
  await pet.setImages(images);
  delete $('img-reset').dataset.armed;
  await refreshThumb();
  applyI18n(); applyLook(); renderCharacter(); syncStatus();
  offerUndo(t('undo.allRemoved'), async () => {
    for (const [k, v] of Object.entries(old)) if (await bridge.saveImage(k, v)) images = { ...images, [k]: v };
    await pet.setImages(images); await refreshThumb(); applyLook(); syncStatus();
  });
});

// 펫 보관함
async function makeThumb(url) {
  if (!url) return '';
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = 64 / Math.max(img.naturalWidth, img.naturalHeight, 1);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/png');
  } catch { return ''; }
}
async function refreshThumb() { curPet().thumb = await makeThumb(images.base); savePets(); }
const petLabel = (p) => p.name || t('pets.unnamed');
function renderPets() {
  const chips = pets.map((p) => {
    const b = document.createElement('div');
    b.className = `pet-chip${p.id === petId ? ' on' : ''}`;
    b.setAttribute('role', 'button');
    b.setAttribute('aria-pressed', p.id === petId ? 'true' : 'false');
    b.tabIndex = 0;
    b.title = petLabel(p);
    const i = document.createElement('i');
    if (p.thumb) i.style.backgroundImage = `url(${p.thumb})`; else i.textContent = '🖼️';
    const sp = document.createElement('span');
    sp.textContent = petLabel(p);
    b.append(i, sp);
    b.addEventListener('click', (e) => { if (!e.target.closest('.rm')) switchPet(p.id).then(() => renderCharacter()); });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); switchPet(p.id).then(() => renderCharacter()); } });
    if (pets.length > 1) {
      const rm = document.createElement('button');
      rm.className = 'rm'; rm.textContent = '×';
      rm.setAttribute('aria-label', t('pets.remove', { name: petLabel(p) }));
      rm.addEventListener('click', () => { if (confirmDelete(rm)) removePet(p.id); });
      b.append(rm);
    }
    return b;
  });
  if (PT.canAdd(pets)) {
    const add = document.createElement('button');
    add.className = 'pet-chip add';
    add.innerHTML = '<i>＋</i>';
    const sp = document.createElement('span'); sp.textContent = t('pets.new');
    add.append(sp);
    add.addEventListener('click', addPet);
    chips.push(add);
  }
  $('pet-list').replaceChildren(...chips);
  if (document.activeElement !== $('pet-name')) $('pet-name').value = curPet().name;
}
let petSwitching = false;
async function switchPet(toId) {
  if (toId === petId || petSwitching || !pets.some((p) => p.id === toId)) return false;
  petSwitching = true;
  try {
    const res = await bridge.switchPet(petId, toId);
    if (!res) return false;
    petId = toId;
    savePets();
    images = res;
    await pet.setImages(images);
    applyLook(); syncStatus();
    return true;
  } finally { petSwitching = false; }
}
async function addPet() {
  $('pet-msg').textContent = '';
  if (!PT.canAdd(pets)) { $('pet-msg').textContent = t('pets.full'); return; }
  const p = PT.cleanPet({ id: PT.newId() }, null);
  pets = [...pets, p];
  if (!(await switchPet(p.id))) pets = pets.filter((x) => x.id !== p.id);
  savePets(); renderCharacter();
}
async function removePet(id) {
  if (pets.length <= 1) return;
  if (id === petId) { const other = pets.find((p) => p.id !== id); if (!(await switchPet(other.id))) return; }
  await bridge.dropPet(id);
  ({ pets, current: petId } = PT.remove(pets, petId, id));
  savePets(); renderCharacter();
}
function savePetName() { curPet().name = $('pet-name').value.trim().slice(0, 12); savePets(); renderPets(); }
$('pet-name').addEventListener('change', savePetName);
$('pet-name').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { savePetName(); $('pet-name').blur(); } });
$('pet-export').addEventListener('click', async () => {
  $('pet-msg').textContent = '';
  if (!images.base) { $('pet-msg').textContent = t('pets.exportEmpty'); return; }
  const r = await bridge.exportPet({ name: curPet().name, face: curPet().face, look: RW.cleanLook(curPet().look) });
  bridge.focus();
  $('pet-msg').textContent = { ok: t('pets.exported'), empty: t('pets.exportEmpty'), fail: t('pets.exportFail') }[r.status] || '';
});
$('pet-import').addEventListener('click', async () => {
  $('pet-msg').textContent = '';
  if (!PT.canAdd(pets)) { $('pet-msg').textContent = t('pets.full'); return; }
  const id = PT.newId();
  const r = await bridge.importPet(petId, id);
  bridge.focus();
  if (r.status === 'notpet') { $('pet-msg').textContent = t('pets.notPet'); return; }
  if (r.status === 'fail') { $('pet-msg').textContent = t('pets.importFail'); return; }
  if (r.status !== 'ok') return;
  pets = [...pets, PT.cleanPet({ id, name: r.meta.name, face: r.meta.face, look: r.meta.look }, null)];
  petId = id;
  images = r.images;
  await pet.setImages(images);
  await refreshThumb();
  applyLook(); syncStatus(); renderCharacter();
  $('pet-msg').textContent = t('pets.imported');
});

// 꾸미기
function setLookPart(part) {
  curPet().look = { ...RW.cleanLook(curPet().look, focusTotal), ...part };
  savePets();
  applyPetLook();
}
function renderAcc() {
  const lk = RW.cleanLook(curPet().look, focusTotal);
  const nx = RW.next(focusTotal);
  $('acc-next').textContent = !pet.hasImage ? t('acc.needImage') : nx ? t('acc.next', { n: nx.leftMin }) : t('acc.all');
  const cell = (id, icon, label, locked) => {
    const b = document.createElement('button');
    b.className = `acc-item${lk.acc === id ? ' on' : ''}${locked ? ' locked' : ''}`;
    b.textContent = locked ? '🔒' : icon;
    const sm = document.createElement('small'); sm.textContent = label;
    b.append(sm);
    b.title = label;
    b.setAttribute('aria-pressed', lk.acc === id ? 'true' : 'false');
    if (locked) b.setAttribute('aria-disabled', 'true');
    else b.addEventListener('click', () => { setLookPart({ acc: id }); renderAcc(); });
    return b;
  };
  $('acc-list').replaceChildren(
    cell(null, '🚫', t('acc.none'), false),
    ...RW.ITEMS.map((it) => (RW.isUnlocked(it.id, focusTotal) ? cell(it.id, it.icon, t(`acc.${it.id}`), false) : cell(it.id, it.icon, t('acc.locked', { n: it.min }), true))),
  );
  show($('acc-adjust'), !!lk.acc && pet.hasImage);
  $('acc-x').value = lk.x;
  $('acc-y').value = lk.y;
  segSelect('acc-size', lk.s, (v) => { setLookPart({ s: Number(v) }); renderAcc(); });
}
$('acc-x').addEventListener('input', () => setLookPart({ x: Number($('acc-x').value) }));
$('acc-y').addEventListener('input', () => setLookPart({ y: Number($('acc-y').value) }));
$('c-stay').addEventListener('change', () => { prefs.stay = $('c-stay').checked; savePrefs(); if (prefs.stay && state.action === 'walk') startAction('idle', 3); syncStatus(); });
function saveName(v) {
  userName = String(v || '').trim().slice(0, 10);
  store.set('name', userName);
}
$('c-name-save').addEventListener('click', () => {
  saveName($('c-name').value);
  closePanel('settings');
  if (userName) react('happy', 3, 'named');
});
$('c-name').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) $('c-name-save').click(); });

// 그림 다듬기 (미리 보기)
const edit = { key: 'base', src: null, out: null, opts: { bg: 'auto', tol: 40, outline: 12 }, job: 0, from: 'settings', animated: false, anim: 'keep' };
async function renderEdit() {
  const job = ++edit.job;
  const pv = $('imgedit-preview');
  pv.classList.add('busy');
  $('imgedit-error').textContent = '';
  $('imgedit-save').disabled = true;
  segSelect('ie-bg', edit.opts.bg, (v) => { edit.opts.bg = v; renderEdit(); });
  segSelect('ie-outline', edit.opts.outline, (v) => { edit.opts.outline = Number(v); renderEdit(); });
  $('ie-tol').value = edit.opts.tol;
  show($('ie-tol-row'), edit.opts.bg === 'auto');
  // 움직이는 그림: 그대로 쓰면 다듬지 않는다
  const keep = edit.animated && edit.anim === 'keep';
  show($('ie-anim-row'), edit.animated);
  show($('ie-anim-note'), keep);
  show($('ie-tools'), !keep);
  if (edit.animated) segSelect('ie-anim', edit.anim, (v) => { edit.anim = v; renderEdit(); });
  if (keep) {
    edit.out = edit.src;
    pv.style.backgroundImage = `url(${edit.src})`;
    pv.classList.remove('busy');
    $('imgedit-save').disabled = false;
    return;
  }
  await new Promise((r) => setTimeout(r, 30)); // 화면이 먼저 바뀌게
  try {
    const out = await prepareImage(edit.src, { removeBg: edit.opts.bg === 'auto', tol: edit.opts.tol, outline: edit.opts.outline });
    if (job !== edit.job) return;
    edit.out = out;
    pv.style.backgroundImage = `url(${out})`;
    $('imgedit-save').disabled = false;
  } catch (err) {
    if (job !== edit.job) return;
    edit.out = null;
    pv.style.backgroundImage = '';
    $('imgedit-error').textContent = t(String(err.message).startsWith('img.') ? err.message : 'img.errOpen');
  } finally {
    if (job === edit.job) pv.classList.remove('busy');
  }
}
function openImgEdit(key, src, from = 'settings', animated = false) {
  Object.assign(edit, { key, src, out: null, from, animated, anim: 'keep', opts: { bg: 'auto', tol: 40, outline: 12, ...store.get('imgOpts', {}) } });
  $('imgedit-title').textContent = t('img.titleFor', { slot: t(`slot.${key}`) });
  $('imgedit-preview').style.backgroundImage = '';
  openPanel('imgedit');
  renderEdit();
}
function closeImgEdit() {
  edit.job++;
  closePanel('imgedit');
  if (edit.from === 'onboard') openPanel('onboard'); else openSettings('character');
}
$('ie-tol').addEventListener('change', () => { edit.opts.tol = Number($('ie-tol').value); renderEdit(); });
$('imgedit-close').addEventListener('click', closeImgEdit);
$('imgedit-cancel').addEventListener('click', closeImgEdit);
$('imgedit-save').addEventListener('click', async () => {
  if (!edit.out) return;
  $('imgedit-save').disabled = true;
  const ok = await bridge.saveImage(edit.key, edit.out);
  if (!ok) { $('imgedit-error').textContent = t('img.errOpen'); $('imgedit-save').disabled = false; return; }
  store.set('imgOpts', edit.opts);
  images = { ...images, [edit.key]: edit.out };
  await pet.setImages(images);
  if (edit.key === 'base') await refreshThumb();
  applyLook(); syncStatus();
  const first = edit.key === 'base';
  closePanel('imgedit');
  if (edit.from === 'onboard') { paintOnboard(); openPanel('onboard'); return; }
  if (first) react('happy', 3, 'newLook'); else openSettings('character');
});

// D-day 탭
function renderDday() {
  const d = now();
  const list = PF.sortedDdays(d, prefs.ddays);
  const rows = [];
  if (list.length > 1) rows.push(itemRow({ text: t('dday.auto'), on: !prefs.mainId, onPick: () => { prefs.mainId = null; savePrefs(); renderDday(); syncStatus(); } }));
  for (const e of list) {
    rows.push(itemRow({
      text: `${e.name} · ${dateFmt(e.date)}`, sub: PF.ddayLabel(e.days), on: prefs.mainId === e.id || (list.length === 1),
      onPick: list.length > 1 ? () => { prefs.mainId = e.id; savePrefs(); renderDday(); syncStatus(); } : null,
      onDelete: () => {
        const item = prefs.ddays.find((x) => x.id === e.id);
        const wasMain = prefs.mainId === e.id;
        prefs.ddays = prefs.ddays.filter((x) => x.id !== e.id);
        if (wasMain) prefs.mainId = null;
        savePrefs(); renderDday(); syncStatus();
        offerUndo(t('undo.deleted', { name: e.name }), () => {
          if (!item || prefs.ddays.some((x) => x.id === item.id) || prefs.ddays.length >= 30) return;
          prefs.ddays = [...prefs.ddays, item];
          if (wasMain) prefs.mainId = item.id;
          savePrefs(); syncStatus();
        });
      },
    }));
  }
  if (!list.length) { const tip = document.createElement('div'); tip.className = 'sub left'; tip.textContent = t('dday.empty'); rows.push(tip); }
  $('dday-list').replaceChildren(...rows);
  if (!$('dday-date').value) $('dday-date').value = PF.dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7));
}
function addDday(name, date) {
  const e = { id: `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, name: String(name).trim().slice(0, 24), date };
  if (!PF.validDday(e)) return 'dday.err';
  if (prefs.ddays.length >= 30) return 'dday.full';
  prefs.ddays = [...prefs.ddays, e];
  savePrefs(); syncStatus();
  return null;
}
$('dday-add').addEventListener('click', () => {
  const err = addDday($('dday-name').value, $('dday-date').value);
  $('dday-error').textContent = err ? t(err) : '';
  if (err) return;
  $('dday-name').value = '';
  renderDday();
});
$('dday-name').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) $('dday-add').click(); });
for (const id of ['dday-name', 'dday-date']) $(id).addEventListener('input', () => { $('dday-error').textContent = ''; });

// 말풍선 탭
const hourLabel = (h) => t(h < 12 ? 'hour.am' : 'hour.pm', { h: h % 12 === 0 ? 12 : h % 12 });
function fillHours() { for (const id of ['q-from', 'q-to']) $(id).replaceChildren(...Array.from({ length: 24 }, (_, h) => new Option(hourLabel(h), h))); }
function renderBubble() {
  fillHours();
  $('b-on').checked = settings.bubbles;
  segSelect('b-freq', prefs.freq, (v) => { prefs.freq = v; savePrefs(); scheduleBubble(); renderBubble(); });
  segSelect('b-dur', prefs.dur, (v) => { prefs.dur = Number(v); savePrefs(); renderBubble(); });
  $('q-on').checked = prefs.quiet.on;
  $('q-from').value = prefs.quiet.from;
  $('q-to').value = prefs.quiet.to;
  $('q-from').disabled = $('q-to').disabled = !prefs.quiet.on;
  $('q-desc').textContent = prefs.quiet.on ? t('bb.quietOn', { a: hourLabel(prefs.quiet.from), b: hourLabel(prefs.quiet.to) }) : t('bb.quietOff');
  $('b-own').checked = prefs.ownOnly;
  $('b-own').disabled = !prefs.lines.length;
  $('my-lines').replaceChildren(...prefs.lines.map((l, i) => {
    const row = itemRow({ text: `💬 ${l}`, onDelete: () => {
      const snd = prefs.lineSounds[l];
      offerUndo(t('undo.deleted', { name: l }), () => {
        if (prefs.lines.includes(l) || prefs.lines.length >= 40) return;
        prefs.lines = [...prefs.lines, l];
        if (snd) prefs.lineSounds[l] = snd;
        savePrefs();
      });
      prefs.lines = prefs.lines.filter((_, j) => j !== i);
      delete prefs.lineSounds[l];
      if (!prefs.lines.length) prefs.ownOnly = false;
      savePrefs(); renderBubble();
    } });
    if (prefs.sounds.length) {
      const sel = document.createElement('select');
      sel.className = 'line-snd';
      sel.title = t('bb.lineSound');
      sel.setAttribute('aria-label', t('bb.lineSound'));
      sel.append(new Option(t('bb.noSound'), ''), ...prefs.sounds.map((x) => new Option(`🔊 ${x.name}`, x.id)));
      sel.value = prefs.lineSounds[l] || '';
      sel.addEventListener('change', () => {
        if (sel.value) prefs.lineSounds[l] = sel.value; else delete prefs.lineSounds[l];
        savePrefs();
        const x = prefs.sounds.find((y) => y.id === sel.value);
        if (x) playSound(x, { preview: true });
      });
      row.insertBefore(sel, row.lastChild);
    }
    return row;
  }));
}
$('b-on').addEventListener('change', () => bridge.set('bubbles', $('b-on').checked));
$('b-own').addEventListener('change', () => { prefs.ownOnly = $('b-own').checked; savePrefs(); });
$('q-on').addEventListener('change', () => { prefs.quiet = { ...prefs.quiet, on: $('q-on').checked }; savePrefs(); renderBubble(); });
for (const id of ['q-from', 'q-to']) $(id).addEventListener('change', () => { prefs.quiet = { ...prefs.quiet, from: Number($('q-from').value), to: Number($('q-to').value) }; savePrefs(); renderBubble(); });
function addLine() {
  const v = $('line-input').value.trim().slice(0, 60);
  if (!v || prefs.lines.includes(v) || prefs.lines.length >= 40) { $('line-input').value = ''; return; }
  prefs.lines = [...prefs.lines, v];
  savePrefs();
  $('line-input').value = '';
  renderBubble();
}
$('line-add').addEventListener('click', addLine);
$('line-input').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) addLine(); });
$('b-preview').addEventListener('click', () => {
  closePanel('settings');
  const mine = PF.pickCustomLine(prefs.lines, Math.random, prefs.ownOnly);
  if (mine) showBubble(L.fill(mine, { call: L.nameCall(userName, lang) }), { force: true, meta: { mine: true, line: mine } });
  else say('cheer', {}, { force: true });
});

// 뽀모도로 탭
const paintPaneNums = stepperSetup('data-skey', 's', () => plan, (d) => { plan = d; store.set('pomoPlan', plan); }, () => paintPane());
function paintPane() {
  paintPaneNums();
  $('s-total').textContent = fmtTotal(plan);
  $('p-start').textContent = t(timer.mode ? 'pomo.restart' : 'pomo.startWith');
}
function renderPomoPane() {
  paintPane();
  $('p-chime').checked = prefs.chime;
  const d = now();
  const cell = (label, value) => { const el = document.createElement('div'); el.className = 'stat'; el.textContent = label; const b = document.createElement('b'); b.textContent = value; el.append(b); return el; };
  const today = ST.todaySeconds(focusLog, d) + Math.floor(timer.acc);
  const week = ST.weekSeconds(focusLog, d) + Math.floor(timer.acc);
  $('p-stats').replaceChildren(
    cell(t('pomo.statToday'), today >= 60 ? fmtDur(today) : t('pomo.none')),
    cell(t('pomo.statWeek'), week >= 60 ? fmtDur(week) : t('pomo.none')),
    cell(t('pomo.statStreak'), t('pomo.days', { n: ST.streak(focusLog, d) })),
  );
}
$('p-chime').addEventListener('change', () => { prefs.chime = $('p-chime').checked; savePrefs(); if (prefs.chime) chime('up'); });
$('p-start').addEventListener('click', () => startPomodoro(plan));

// 소리 탭
const everyLabel = (m) => (m === 0 ? t('snd.everyOff') : m < 60 ? t('snd.everyMin', { n: m }) : t('snd.everyHour', { n: m / 60 }));
function renderSound() {
  $('snd-on').checked = prefs.snd.on;
  $('snd-vol').value = prefs.snd.vol;
  $('snd-quiet').checked = prefs.snd.quiet;
  $('snd-focus').checked = prefs.snd.focus;
  const list = $('snd-list');
  if (!prefs.sounds.length) {
    const empty = document.createElement('div');
    empty.className = 'sub left';
    empty.textContent = t('snd.empty');
    list.replaceChildren(empty);
    return;
  }
  list.replaceChildren(...prefs.sounds.map((x) => {
    const card = document.createElement('div');
    card.className = `snd${x.enabled ? '' : ' off'}`;
    const head = document.createElement('div');
    head.className = 'snd-head';
    const play = document.createElement('button');
    play.className = 'round-btn';
    play.textContent = '▶';
    play.setAttribute('aria-label', t('snd.preview', { name: x.name }));
    play.addEventListener('click', async () => {
      if (play.classList.contains('playing')) { stopSound(); return; }
      const a = await playSound(x, { preview: true });
      if (a) { play.classList.add('playing'); play.textContent = '■'; }
    });
    const nm = document.createElement('span');
    nm.className = 'nm'; nm.textContent = x.name; nm.title = x.name;
    const on = document.createElement('button');
    on.className = `mini-switch${x.enabled ? ' on' : ''}`;
    on.textContent = t(x.enabled ? 'snd.onLabel' : 'snd.offLabel');
    on.setAttribute('aria-pressed', x.enabled ? 'true' : 'false');
    on.addEventListener('click', () => { x.enabled = !x.enabled; savePrefs(); renderSound(); });
    const del = document.createElement('button');
    del.className = 'x'; del.textContent = '×';
    del.setAttribute('aria-label', `${x.name} ${t('common.delete')}`);
    del.addEventListener('click', async () => {
      if (!confirmDelete(del)) return;
      await bridge.deleteSound(x.id, x.ext);
      prefs.sounds = prefs.sounds.filter((y) => y.id !== x.id);
      for (const k of Object.keys(prefs.lineSounds)) if (prefs.lineSounds[k] === x.id) delete prefs.lineSounds[k];
      soundUrls.delete(x.id);
      savePrefs(); renderSound();
    });
    head.append(play, nm, on, del);
    const tags = document.createElement('div');
    tags.className = 'tags';
    for (const k of SD.EVENTS) {
      const c = document.createElement('button');
      c.textContent = t(`ev.${k}`);
      c.classList.toggle('on', x.on.includes(k));
      c.setAttribute('aria-pressed', x.on.includes(k) ? 'true' : 'false');
      c.addEventListener('click', () => {
        x.on = x.on.includes(k) ? x.on.filter((y) => y !== k) : [...x.on, k];
        c.classList.toggle('on', x.on.includes(k));
        c.setAttribute('aria-pressed', x.on.includes(k) ? 'true' : 'false');
        savePrefs();
      });
      tags.append(c);
    }
    const row2 = document.createElement('div');
    row2.className = 'snd-row2';
    const ev = document.createElement('select');
    ev.title = t('snd.every'); ev.setAttribute('aria-label', t('snd.every'));
    ev.append(...SD.EVERY.map((m) => new Option(everyLabel(m), m)));
    ev.value = x.every;
    ev.addEventListener('change', () => { x.every = Number(ev.value); soundLastAt[x.id] = Date.now(); savePrefs(); });
    const vol = document.createElement('input');
    vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = 0.05; vol.value = x.vol;
    vol.title = t('snd.volOne'); vol.setAttribute('aria-label', t('snd.volOne'));
    vol.addEventListener('change', () => { x.vol = Number(vol.value); savePrefs(); });
    row2.append(ev, document.createTextNode('🔈'), vol);
    card.append(head, tags, row2);
    return card;
  }));
}
$('snd-on').addEventListener('change', () => { prefs.snd.on = $('snd-on').checked; if (!prefs.snd.on) stopSound(); savePrefs(); });
$('snd-vol').addEventListener('input', () => { prefs.snd.vol = Number($('snd-vol').value); if (nowPlaying) nowPlaying.volume = prefs.snd.vol; savePrefs(); });
$('snd-quiet').addEventListener('change', () => { prefs.snd.quiet = $('snd-quiet').checked; savePrefs(); });
$('snd-focus').addEventListener('change', () => { prefs.snd.focus = $('snd-focus').checked; savePrefs(); });
$('snd-add').addEventListener('click', async () => {
  $('snd-error').textContent = '';
  if (prefs.sounds.length >= 30) { $('snd-error').textContent = t('snd.full'); return; }
  const got = await bridge.pickSounds();
  bridge.focus();
  const bad = got.filter((g) => g.error);
  const good = got.filter((g) => !g.error).map((g) => SD.normalizeSound({ ...g, vol: 0.8, on: prefs.sounds.length ? [] : ['happy'] }));
  const room = 30 - prefs.sounds.length;
  for (const extra of good.slice(room)) bridge.deleteSound(extra.id, extra.ext);
  prefs.sounds = [...prefs.sounds, ...good.slice(0, room)];
  savePrefs();
  const msgs = bad.map((b) => `${b.name}: ${t(b.error)}`);
  if (good.length > room) msgs.push(t('snd.full'));
  $('snd-error').textContent = msgs.join(' / ');
  renderSound();
});
setInterval(() => {
  const due = SD.dueByInterval(prefs.sounds, soundLastAt, startedAt, Date.now());
  if (!due.length) return;
  for (const d of due) soundLastAt[d.id] = Date.now();
  if (prefs.snd.focus && timer.mode === 'focus' && !timer.clock.pausedAt) return;
  playSound(due[Math.floor(Math.random() * due.length)]);
}, 20000);

// 일반 탭
function renderGeneral() {
  segSelect('g-theme', settings.theme, (v) => bridge.set('theme', v));
  segSelect('g-font', settings.font, (v) => bridge.set('font', Number(v)));
  segSelect('g-lang', lang, (v) => bridge.set('lang', v));
  $('g-autolaunch').checked = settings.autoLaunch;
  $('g-busy').checked = settings.hideBusy;
  $('g-meet').checked = settings.hideMeet;
  $('g-capture').checked = settings.noCapture;
  $('g-shortcut').textContent = init.hideKey ? t('gen.shortcut', { key: init.hideKey }) : t('gen.shortcutFail', { key: init.platform === 'darwin' ? '⌘⇧Y' : 'Ctrl+Shift+Y' });
  $('g-version').textContent = t('gen.version', { v: init.version });
}
for (const [id, key] of [['g-autolaunch', 'autoLaunch'], ['g-busy', 'hideBusy'], ['g-meet', 'hideMeet'], ['g-capture', 'noCapture']]) {
  $(id).addEventListener('change', () => bridge.set(key, $(id).checked));
}
function localDump() {
  const out = {};
  try { for (const k of Object.keys(localStorage)) if (!k.startsWith('used-') && !['pomoLive', 'justImported'].includes(k)) out[k] = localStorage.getItem(k); } catch { /* 무시 */ }
  return out;
}
$('g-export').addEventListener('click', async () => {
  flushFocus();
  const r = await bridge.exportBackup(localDump());
  bridge.focus();
  $('g-backup-msg').textContent = { ok: t('gen.exported'), fail: t('gen.exportFail'), toobig: t('gen.exportBig') }[r.status] || '';
});
$('g-import').addEventListener('click', async () => {
  const r = await bridge.importBackup();
  bridge.focus();
  if (r.status === 'notbackup') { $('g-backup-msg').textContent = t('gen.notBackup'); return; }
  if (r.status === 'fail') { $('g-backup-msg').textContent = t('gen.importFail'); return; }
  if (r.status !== 'ok') return;
  hardReload({ ...(r.local || {}), justImported: '1' });
});
$('g-update').addEventListener('click', async () => {
  $('g-version').textContent = '…';
  const r = await bridge.checkUpdate();
  if (r.status === 'found') { update = { version: r.version }; $('g-version').textContent = t('gen.updateFound', { v: r.version }); bridge.open('download'); } else $('g-version').textContent = `${t('gen.version', { v: init.version })} · ${t(r.status === 'latest' ? 'gen.upToDate' : 'gen.updateFail')}`;
});
$('g-help').addEventListener('click', () => bridge.open('help'));
$('g-logs').addEventListener('click', () => bridge.open('logs'));
$('g-guide').addEventListener('click', () => openOnboard(true));
$('g-reset').addEventListener('click', async () => {
  const ok = await bridge.reset();
  bridge.focus();
  if (!ok) return;
  hardReload();
});

// ---------- 처음 안내 ----------
const ob = { step: 0, replay: false };
function paintOnboard() {
  document.querySelectorAll('#onboard .ob').forEach((el) => el.classList.toggle('on', Number(el.dataset.step) === ob.step));
  document.querySelectorAll('#onboard .dots i').forEach((el, i) => el.classList.toggle('on', i === ob.step));
  segSelect('ob-lang', lang, (v) => bridge.set('lang', v));
  $('ob-thumb').classList.toggle('filled', !!images.base);
  $('ob-thumb').style.backgroundImage = images.base ? `url(${images.base})` : '';
  $('ob-pick').textContent = t(images.base ? 'ob.picked' : 'ob.pick');
  $('ob-pick').classList.toggle('primary', !images.base);
  $('ob-next').textContent = t(ob.step === 3 ? 'ob.done' : 'ob.next');
  show($('ob-back'), ob.step > 0);
  show($('ob-skip'), ob.step < 3 && !ob.replay);
  if (!$('ob-dday-date').value) { const d = now(); $('ob-dday-date').value = PF.dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7)); }
}
function openOnboard(replay = false) {
  ob.step = 0; ob.replay = replay;
  $('ob-name').value = userName;
  $('ob-autolaunch').checked = settings.autoLaunch;
  paintOnboard();
  openPanel('onboard');
}
function finishOnboard() {
  bridge.set('autoLaunch', $('ob-autolaunch').checked);
  bridge.set('onboarded', true);
  settings.onboarded = true;
  closePanel('onboard');
  syncStatus();
  scheduleBubble();
  nextBubbleAt = performance.now() + 60000;
  if (pet.hasImage) react('happy', 3, 'hello'); else say('placeholder', {}, { force: true });
}
$('ob-next').addEventListener('click', () => {
  if (ob.step === 0) saveName($('ob-name').value);
  if (ob.step === 2 && $('ob-dday-name').value.trim()) {
    const err = addDday($('ob-dday-name').value, $('ob-dday-date').value);
    if (err) { $('ob-dday-error').textContent = t(err); return; }
    $('ob-dday-name').value = '';
  }
  if (ob.step === 3) return finishOnboard();
  ob.step++;
  return paintOnboard();
});
$('ob-back').addEventListener('click', () => { ob.step = Math.max(0, ob.step - 1); paintOnboard(); });
$('ob-skip').addEventListener('click', () => { saveName($('ob-name').value); finishOnboard(); });
$('ob-pick').addEventListener('click', async () => {
  const r = await bridge.pickImage();
  bridge.focus();
  $('ob-pick-error').textContent = r && r.error ? t(r.error) : '';
  if (!r || r.error) return;
  openImgEdit('base', r.dataUrl, 'onboard', !!r.animated);
});
for (const id of ['ob-name', 'ob-dday-name']) $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) $('ob-next').click(); });
$('ob-dday-name').addEventListener('input', () => { $('ob-dday-error').textContent = ''; });

// ---------- 놀이 ----------
games = createGames({
  $, t, store, say, react, hearts, fireSound, isOpen, openPanel, closePanel, closeAll,
  focus: () => bridge.focus(),
  images: () => images,
  focusing: () => timer.mode === 'focus' && !timer.clock.pausedAt,
  xRange, floor, wa: () => wa, pos: () => ({ ...pos }),
  topY: () => wa.y - (size.h - (pet.height + 26)),
  getPeek: () => peek,
  setPeek: (side, persist) => { setPeek(side, false, persist); refreshRect(); },
  placeAt: (x, y) => { pos.x = x; pos.y = y; moveWindow(); refreshRect(); },
  petVisible: (v) => { petHidden = !v; $('petbox').classList.toggle('hiding', !v); if (!v) hideBubble(); refreshRect(); },
  status: () => { lastStatus = ''; syncStatus(); },
});

// ---------- 메인에서 오는 소식 ----------
bridge.onState((s) => {
  const before = { lang, size: settings.size, wasVisible: settings.visible };
  settings = s.settings;
  displays = s.displays;
  onBattery = s.onBattery;
  if (s.lang !== lang) {
    lang = s.lang;
    applyI18n();
    if (isOpen('settings')) selectTab(settingsTab);
    if (isOpen('onboard')) paintOnboard();
    if (isOpen('card')) fillCard();
    updatePill();
    lastStatus = '';
  }
  applyLook();
  if (isOpen('settings')) selectTab(settingsTab);
  if (!settings.visible && games.mode) games.stop();
  if (!drag.active && !games.seeking && !['fall'].includes(state.action)) settle();
  if (!settings.visible) { stopSound(); hideBubble(); endDrag(false); }
  if (settings.visible && !before.wasVisible) { state.until = 0; nextBubbleAt = Math.max(nextBubbleAt, performance.now() + 4000); }
  syncStatus();
  kick();
});
// ---------- 목소리 물약: 먹이면 5분 동안 정한 말이 입에서 글자가 되어 화면 전체로 튀어나온다 ----------
const potion = { on: false, text: '', vol: 3, endAt: 0, timer: null, clock: null, feeding: false };
let mouthMap = store.get('mouth', {});
if (!mouthMap || typeof mouthMap !== 'object') mouthMap = {};
const mouthPct = () => (Number.isFinite(mouthMap[petId]) ? mouthMap[petId] : 45);
function mouthPoint() {
  refreshRect();
  const r = petRect;
  return { x: (r.left + r.right) / 2, y: r.top + ((r.bottom - r.top) * mouthPct()) / 100 };
}
function placeDot(el) { const m = mouthPoint(); el.style.left = `${m.x}px`; el.style.top = `${m.y}px`; }
function feedPotion() {
  if (potion.feeding) return;
  if (games.mode) games.stop(true);
  closeAll();
  potion.feeding = true;
  startAction('idle', 4);
  const b = $('potion-bottle');
  placeDot(b);
  show(b, true);
  b.classList.remove('drink'); void b.offsetWidth; b.classList.add('drink');
  setTimeout(() => {
    show(b, false); b.classList.remove('drink');
    const box = $('petbox');
    box.classList.add('gulp');
    setTimeout(() => { box.classList.remove('gulp'); hearts(); potion.feeding = false; openPotion(); }, 1400);
  }, 1300);
}
function renderPotionVol() {
  segSelect('potion-vol', potion.vol, (v) => { potion.vol = PO.cleanVol(v); store.set('potionVol', potion.vol); renderPotionVol(); });
  $('potion-vol-name').textContent = t(`potion.v${potion.vol}`);
}
function openPotion() {
  openPanel('potion');
  $('potion-text').value = potion.text || store.get('potionText', '');
  $('potion-err').textContent = '';
  potion.vol = PO.cleanVol(potion.on ? potion.vol : store.get('potionVol', 3));
  renderPotionVol();
  $('potion-mouth').value = mouthPct();
  placeDot($('mouth-dot')); show($('mouth-dot'), true);
  setTimeout(() => $('potion-text').focus(), 30);
}
function closePotionPanel() { show($('mouth-dot'), false); closePanel('potion'); }
function startPotion(text, vol) {
  const clean = PO.cleanText(text);
  if (!clean) return false;
  potion.text = clean; potion.vol = PO.cleanVol(vol);
  if (!potion.on || potion.endAt <= Date.now()) potion.endAt = Date.now() + PO.DURATION;
  potion.on = true;
  store.set('potionText', clean); store.set('potionVol', potion.vol);
  store.set('potion', { text: clean, vol: potion.vol, endAt: potion.endAt });
  clearInterval(potion.timer); clearInterval(potion.clock);
  potion.timer = setInterval(shoutOnce, PO.EVERY);
  potion.clock = setInterval(tickPotion, 500);
  tickPotion(); setTimeout(shoutOnce, 300);
  syncStatus();
  return true;
}
function shoutOnce() {
  if (!potion.on || !settings.visible || isOpen('potion') || potion.feeding) return;
  const m = mouthPoint();
  bridge.shout({ x: pos.x + m.x, y: pos.y + m.y, text: potion.text, vol: potion.vol });
  const box = $('petbox');
  box.classList.remove('shouting'); void box.offsetWidth; box.classList.add('shouting');
}
function tickPotion() {
  const left = PO.left(potion.endAt, Date.now());
  if (left <= 0) return stopPotion(true);
  const pp = $('ppill');
  $('ppill-text').textContent = t('potion.left', { t: PO.clock(left) });
  pp.classList.remove('hidden');
  pp.style.bottom = $('pill').classList.contains('hidden') ? '' : 'calc(var(--head-gap, 150px) + 46px)';
  return undefined;
}
function stopPotion(natural) {
  const was = potion.on;
  potion.on = false;
  clearInterval(potion.timer); clearInterval(potion.clock);
  store.del('potion');
  $('ppill').classList.add('hidden');
  bridge.potionEnd();
  syncStatus();
  if (natural && was) showBubble(t('potion.end'), { force: true });
}
$('potion-go').addEventListener('click', () => {
  if (!PO.cleanText($('potion-text').value)) { $('potion-err').textContent = t('potion.empty'); $('potion-text').focus(); return; }
  startPotion($('potion-text').value, potion.vol);
  closePotionPanel();
});
$('potion-text').addEventListener('input', () => { $('potion-err').textContent = ''; });
$('potion-text').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) $('potion-go').click(); });
$('potion-cancel').addEventListener('click', closePotionPanel);
$('potion-close').addEventListener('click', closePotionPanel);
$('potion-mouth').addEventListener('input', () => { mouthMap[petId] = Number($('potion-mouth').value); store.set('mouth', mouthMap); placeDot($('mouth-dot')); });
$('ppill-edit').addEventListener('click', openPotion);
$('ppill-off').addEventListener('click', () => stopPotion(false));
{
  const saved = store.get('potion', null);
  if (saved && Number(saved.endAt) > Date.now() && PO.cleanText(saved.text)) { potion.endAt = Number(saved.endAt); potion.on = true; startPotion(saved.text, saved.vol); }
}

bridge.onCommand((name, arg) => {
  if (name === 'open-settings') { if (settings.onboarded) openSettings(arg); }
  else if (name === 'pomo-start') startPomodoro(plan);
  else if (name === 'pomo-toggle') togglePause();
  else if (name === 'pomo-stop') stopPomodoro();
  else if (name === 'toggle-stay') { prefs.stay = !prefs.stay; savePrefs(); if (prefs.stay && state.action === 'walk') startAction('idle', 3); if (isOpen('settings')) selectTab(settingsTab); syncStatus(); }
  else if (name === 'game') games.open(arg);
  else if (name === 'game-stop') games.stop();
  else if (name === 'potion') { if (potion.on) openPotion(); else feedPotion(); }
  else if (name === 'potion-off') stopPotion(false);
  else if (name === 'home') { games.stop(true); setPeek(null); pos = { ...arg }; settle(); startAction('happy', 2); }
  else if (name === 'away') {
    const back = away && !arg;
    away = !!arg; state.until = 0; document.body.classList.toggle('away', away && !timer.mode);
    if (back && pet.hasImage && canAutoSpeak() && Math.random() < 0.6) say('welcomeBack'); // 자리에 돌아오면 반겨 준다
  }
  else if (name === 'update') { update = arg; if (isOpen('card')) fillCard(); if (store.get('updateSaid', '') !== arg.version) { store.set('updateSaid', arg.version); say('update', {}, { force: true }); } }
  else if (name === 'suspend') { flushFocus(); }
  kick();
});

// ---------- 루프: 움직일 때만 자주 그리고, 가만히 있을 땐 쉰다 ----------
let last = performance.now();
let lastFrame = 0;
let lastRect = 0;
let needsFrames = true;
let rafOn = false;
let idleTimer = null;
function kick() { clearTimeout(idleTimer); idleTimer = null; if (!rafOn) { rafOn = true; requestAnimationFrame(frame); } }
const kickLater = (ms) => { clearTimeout(idleTimer); idleTimer = setTimeout(kick, ms); };
function frame(nowMs) {
  rafOn = false;
  if (!settings.visible) { last = nowMs; kickLater(1000); return; }
  const fps = onBattery ? 20 : 30;
  if (nowMs - lastFrame < 1000 / fps - 1) { kick(); return; }
  const dt = Math.min(0.1, (nowMs - last) / 1000);
  last = nowMs;
  lastFrame = nowMs;
  state.t += dt;

  const blocked = anyPanelOpen();
  if (games.seeking) { if (state.action !== 'idle') startAction('idle', 60); } // 숨바꼭질 중엔 놀이가 펫을 움직인다
  else if (!(drag.active && drag.moved)) {
    if (state.action === 'fall') updateFall(dt);
    else if (blocked) { // 카드나 창이 열려 있으면 돌아다니지 않고 기다린다
      if (state.action === 'walk') startAction('idle', 2);
      else if (nowMs >= state.until) startAction(timer.mode === 'focus' && !timer.clock.pausedAt ? 'study' : timer.mode === 'break' && !timer.clock.pausedAt ? 'rest' : 'idle', 2);
    } else if (nowMs >= state.until) chooseNext();
    if (state.action === 'walk') updateWalk(dt);
  }
  if (nowMs >= nextBubbleAt) {
    if (canAutoSpeak() && state.action !== 'walk') { speak(); scheduleBubble(); } else if (!canAutoSpeak()) nextBubbleAt = nowMs + 30000;
  }
  needsFrames = pet.setPose(drag.active && drag.moved ? 'drag' : state.action, state.t);
  if (nowMs - lastRect > 200 || needsFrames) { refreshRect(); lastRect = nowMs; }
  // 가만히 있는 동작은 CSS가 움직이므로 1초에 4번만 확인한다
  if (needsFrames || drag.active) kick(); else kickLater(250);
}

// ---------- 시작 ----------
bridge.setClickThrough(true); // 새로 읽은 뒤에도 메인과 상태가 같도록 처음 값을 알린다
applyI18n();
await pet.setImages(images);
if (query.get('peek')) peek = query.get('peek');
pet.setPeek(peek);
applyLook();
if (REAL) settle(); else { pos = { x: 0, y: 0 }; }
syncStatus();
if (images.base && !curPet().thumb) refreshThumb();
if (!query.has('pomoRun')) restoreLive();
kick();
window.__gp = { move(x) { pos.x = x; moveWindow(); refreshRect(); return { ...petRect }; }, state, timer, pet, get pos() { return pos; }, get prefs() { return prefs; }, get petRect() { return petRect; }, xRange, speak, startPotion, stopPotion, feedPotion, potion: () => ({ ...potion, timer: undefined, clock: undefined }), games: () => games, pets: () => ({ pets, petId }), switchPet, addPet, offerUndo, startPomodoro, openSettings, toggleCard, openOnboard, openImgEdit, say, fillCard };

if (!settings.onboarded && !query.has('noob')) setTimeout(() => openOnboard(false), REAL ? 1200 : 0);
else if (!query.has('quiet')) setTimeout(() => { if (canAutoSpeak() && !query.has('bubble')) { if (pet.hasImage) say('hello'); else say('placeholder'); nextBubbleAt = performance.now() + 120000; } fireSound('hello'); }, 1800);
if (update && store.get('updateSaid', '') !== update.version) setTimeout(() => { store.set('updateSaid', update.version); say('update', {}, { force: true }); }, 15000);

if (query.get('card')) toggleCard(true);
if (query.get('bubble')) { nextBubbleAt = Infinity; showBubble(query.get('bubble'), { ms: 1e9, force: true }); }
if (query.get('settings')) openSettings(query.get('settings'));
if (query.get('pomo')) openPomo();
if (query.get('pomoRun')) { startPomodoro({ rounds: 4, focusMin: 25, breakMin: 5 }); hideBubble(); if (query.get('pomoRun') === 'break') timer.clock.startedAt -= 26 * 60e3; }
if (query.get('hearts')) setTimeout(hearts, 300);
if (query.get('game')) games.open(query.get('game'));
if (store.get('justImported', '')) { store.del('justImported'); setTimeout(() => { openSettings('general'); $('g-backup-msg').textContent = t('gen.imported'); }, 600); }
window.__ready = true;
bridge.ready();
