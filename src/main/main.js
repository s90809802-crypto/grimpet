// 그림펫 — 메인 프로세스: 투명 창, 메뉴, 파일 저장, 자동 숨김, 새 버전 확인
const { app, BrowserWindow, Tray, Menu, Notification, ipcMain, screen, nativeImage, net, shell, powerMonitor, globalShortcut, dialog, session } = require('electron');
const { execFile, spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const fsp = fs.promises;
const os = require('node:os');
const I18n = require('../shared/i18n.js');
const G = require('../shared/geometry.js');
const { isNewerVersion } = require('../shared/remote.js');
const Backup = require('../shared/backup.js');
const Pets = require('../shared/pets.js');
const Potion = require('../shared/potion.js');

const REPO = 's90809802-crypto/grimpet';
const RELEASES_API = `https://api.github.com/repos/${REPO}/releases/latest`;
const DOWNLOAD_PAGE = `https://github.com/${REPO}/releases/latest`;
const HELP_PAGE = `https://github.com/${REPO}#readme`;
const UPDATE_EVERY_MS = 12 * 60 * 60 * 1000;

const WIN_W = 660;
const WIN_H = 600;
const ROOT = path.join(__dirname, '..', '..');
const HIDE_KEY = 'CommandOrControl+Shift+Y';
const SMOKE = process.env.GRIMPET_SMOKE || '';
const IMAGE_STATES = ['base', 'walk1', 'walk2', 'study', 'sleep', 'happy'];
const SIZES = ['xs', 'small', 'medium', 'large'];
const THEMES = ['cream', 'pastel', 'mono', 'night'];

// 설정 (settings.json). 모르는 값은 버리고 기본값을 쓴다
const DEFAULTS = {
  v: 1, visible: true, bubbles: true, autoLaunch: true, size: 'small', opacity: 1,
  hideMeet: true, hideBusy: true, noCapture: false, lang: null, theme: 'cream', font: 1,
  onboarded: false, pos: null,
};
const VALID = {
  visible: (v) => typeof v === 'boolean',
  bubbles: (v) => typeof v === 'boolean',
  autoLaunch: (v) => typeof v === 'boolean',
  size: (v) => SIZES.includes(v),
  opacity: (v) => [1, 0.8, 0.6].includes(v),
  hideMeet: (v) => typeof v === 'boolean',
  hideBusy: (v) => typeof v === 'boolean',
  noCapture: (v) => typeof v === 'boolean',
  lang: (v) => v === null || I18n.LANGS.includes(v),
  theme: (v) => THEMES.includes(v),
  font: (v) => [0.9, 1, 1.15, 1.3].includes(v),
  onboarded: (v) => typeof v === 'boolean',
  pos: (v) => v === null || (v && Number.isFinite(v.x) && Number.isFinite(v.y)),
};
function cleanSettings(raw) {
  const out = { ...DEFAULTS };
  if (raw && typeof raw === 'object') for (const k of Object.keys(VALID)) if (k in raw && VALID[k](raw[k])) out[k] = raw[k];
  return out;
}

let win = null;
let tray = null;
let settings = { ...DEFAULTS };
let update = null;      // { version }
let inMeeting = false;
let busy = false;       // 전체 화면·발표 중 (윈도우)
let snoozeUntil = 0;
let hideKeyOk = false;
let status = { dday: null, pomo: 'idle', hasImage: false, stay: false, game: false }; // 화면이 알려 주는 상태 (메뉴 글자용)
let quitting = false;
let ignoring = true;   // 지금 클릭 통과 중인지
let dialogOpen = false;

const userDir = () => app.getPath('userData');
const settingsPath = () => path.join(userDir(), 'settings.json');
const imageDir = () => path.join(userDir(), 'images');
const soundDir = () => path.join(userDir(), 'sounds');
const petsDir = () => path.join(userDir(), 'pets'); // 보관함: pets/<펫id>/<그림>
const logDir = () => path.join(userDir(), 'logs');
const lang = () => I18n.resolveLang(settings.lang, app.getLocale());
const t = (key, vars) => I18n.t(lang(), key, vars);

// ---------- 오류 기록 (이 컴퓨터에만) ----------
function log(...parts) {
  try {
    fs.mkdirSync(logDir(), { recursive: true });
    const file = path.join(logDir(), 'grimpet.log');
    try { if (fs.statSync(file).size > 512 * 1024) fs.renameSync(file, path.join(logDir(), 'grimpet.old.log')); } catch { /* 첫 기록 */ }
    fs.appendFileSync(file, `${new Date().toISOString()} ${parts.map((p) => (p instanceof Error ? p.stack : String(p))).join(' ')}\n`);
  } catch { /* 기록 실패는 무시 */ }
}
process.on('uncaughtException', (e) => log('uncaughtException', e));
process.on('unhandledRejection', (e) => log('unhandledRejection', e));

// ---------- 설정 읽고 쓰기 ----------
function loadSettings() {
  try { settings = cleanSettings(JSON.parse(fs.readFileSync(settingsPath(), 'utf8'))); } catch { settings = { ...DEFAULTS }; }
}
let saveTimer = null;
function saveSettingsNow() {
  clearTimeout(saveTimer); saveTimer = null;
  try {
    fs.mkdirSync(userDir(), { recursive: true });
    const tmp = `${settingsPath()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(settings, null, 2));
    fs.renameSync(tmp, settingsPath()); // 쓰다가 꺼져도 파일이 깨지지 않게
  } catch (e) { log('settings save failed', e); }
}
function saveSettings() { if (!saveTimer) saveTimer = setTimeout(saveSettingsNow, 400); }
// 걷는 동안에는 위치가 계속 바뀌므로, 멈춘 뒤 3초가 지나야 한 번 적는다
let posTimer = null;
function savePosSoon() { clearTimeout(posTimer); posTimer = setTimeout(saveSettingsNow, 3000); }

function applyAutoLaunch() {
  if (!app.isPackaged) return;
  const opts = { openAtLogin: settings.autoLaunch && settings.onboarded };
  if (process.env.PORTABLE_EXECUTABLE_FILE) opts.path = process.env.PORTABLE_EXECUTABLE_FILE; // 설치 없이 쓰는 윈도우 파일
  try { app.setLoginItemSettings(opts); } catch (e) { log('autoLaunch', e); }
}

// ---------- 화면(모니터) ----------
function displays() {
  return screen.getAllDisplays().map((d) => ({ id: d.id, bounds: d.bounds, workArea: d.workArea }));
}
function defaultPosition() {
  const wa = screen.getPrimaryDisplay().workArea;
  return { x: Math.round(wa.x + wa.width * 0.72 - WIN_W / 2), y: G.floorY(wa, WIN_H) };
}
function startPosition() {
  const p = settings.pos;
  if (p) {
    const all = displays();
    const cx = p.x + WIN_W / 2;
    const on = all.find((d) => cx >= d.bounds.x && cx < d.bounds.x + d.bounds.width && p.y + WIN_H > d.bounds.y && p.y < d.bounds.y + d.bounds.height);
    if (on) return { x: Math.round(p.x), y: Math.round(p.y) };
  }
  return defaultPosition();
}

// ---------- 창 ----------
function createWindow() {
  const p = startPosition();
  win = new BrowserWindow({
    width: WIN_W, height: WIN_H, x: p.x, y: p.y,
    transparent: true, frame: false, resizable: false, movable: false,
    minimizable: false, maximizable: false, fullscreenable: false,
    skipTaskbar: true, hasShadow: false, alwaysOnTop: true, show: false,
    backgroundColor: '#00000000', acceptFirstMouse: true, enableLargerThanScreen: true,
    title: t('app.name'),
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      backgroundThrottling: false, spellcheck: false,
    },
  });
  win.setAlwaysOnTop(true, 'floating');
  applyWorkspaces();
  applyCapture();
  win.setIgnoreMouseEvents(true, { forward: true });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  // 화면을 새로 읽을 때는 클릭 통과 상태를 처음 값으로 맞춘다 (어긋나면 투명한 창이 다른 앱의 클릭을 가로챈다)
  win.webContents.on('did-start-loading', () => { ignoring = true; if (win) win.setIgnoreMouseEvents(true, { forward: true }); if (overlay) overlay.webContents.send('overlay:clear'); });
  win.webContents.on('did-finish-load', () => { try { win.webContents.setZoomFactor(1); win.webContents.setVisualZoomLevelLimits(1, 1); } catch { /* 무시 */ } });
  win.on('close', (e) => { if (!quitting) e.preventDefault(); }); // 단축키로 창이 닫혀 펫이 사라지는 일을 막는다
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('render-process-gone', (_e, d) => { log('renderer gone', d.reason); if (!quitting && d.reason !== 'clean-exit') setTimeout(() => { if (win) win.reload(); }, 1000); });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  win.once('ready-to-show', applyVisibility);
  win.on('closed', () => { win = null; });
}
function applyWorkspaces() {
  if (!win || process.platform !== 'darwin') return;
  try { win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: !settings.hideBusy, skipTransformProcessType: true }); } catch (e) { log('workspaces', e); }
}
function applyCapture() {
  if (!win) return;
  try { win.setContentProtection(!!settings.noCapture && !SMOKE); } catch (e) { log('capture', e); }
  if (overlay) try { overlay.setContentProtection(!!settings.noCapture && !SMOKE); } catch { /* 무시 */ }
}

// ---------- 목소리 물약: 화면 전체를 덮는 투명 창에 글자를 날린다 (클릭은 모두 뒤로 통과) ----------
let overlay = null;
let overlayReady = false;
let overlayQueue = [];
function closeOverlay() {
  overlayQueue = [];
  if (overlay && !overlay.isDestroyed()) overlay.destroy();
  overlay = null; overlayReady = false;
}
function openOverlay(display) {
  const b = display.bounds;
  if (overlay && !overlay.isDestroyed()) {
    const cur = overlay.getBounds();
    if (cur.x !== b.x || cur.y !== b.y || cur.width !== b.width || cur.height !== b.height) overlay.setBounds(b);
    return overlay;
  }
  overlay = new BrowserWindow({
    x: b.x, y: b.y, width: b.width, height: b.height,
    transparent: true, frame: false, resizable: false, movable: false, focusable: false,
    minimizable: false, maximizable: false, fullscreenable: false, skipTaskbar: true, hasShadow: false,
    alwaysOnTop: true, show: false, backgroundColor: '#00000000', enableLargerThanScreen: true,
    webPreferences: {
      preload: path.join(__dirname, '..', 'overlay-preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, spellcheck: false,
    },
  });
  overlayReady = false;
  overlay.setIgnoreMouseEvents(true);
  overlay.setAlwaysOnTop(true, 'screen-saver');
  if (process.platform === 'darwin') try { overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: !settings.hideBusy, skipTransformProcessType: true }); } catch { /* 무시 */ }
  try { overlay.setContentProtection(!!settings.noCapture && !SMOKE); } catch { /* 무시 */ }
  overlay.webContents.on('will-navigate', (e) => e.preventDefault());
  overlay.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  overlay.webContents.on('did-finish-load', () => {
    overlayReady = true;
    if (overlay) { overlay.showInactive(); for (const m of overlayQueue.splice(0)) overlay.webContents.send('overlay:shout', m); }
  });
  overlay.on('closed', () => { overlay = null; overlayReady = false; });
  overlay.loadFile(path.join(__dirname, '..', 'renderer', 'overlay.html'));
  return overlay;
}
ipcMain.on('pet:shout', (_e, s) => {
  if (!s || typeof s !== 'object' || !Number.isFinite(s.x) || !Number.isFinite(s.y)) return;
  const text = Potion.cleanText(s.text);
  if (!text || !shouldShow()) return;
  const d = screen.getDisplayNearestPoint({ x: Math.round(s.x), y: Math.round(s.y) });
  const o = openOverlay(d);
  const msg = { text, vol: Potion.cleanVol(s.vol), x: s.x - d.bounds.x, y: s.y - d.bounds.y, floor: d.workArea.y + d.workArea.height - d.bounds.y };
  if (overlayReady) o.webContents.send('overlay:shout', msg); else overlayQueue.push(msg);
});
ipcMain.on('pet:potion-end', closeOverlay);

// 왜 숨어 있는지: 'user' | 'snooze' | 'meet' | 'busy' | null(보이는 중)
let showAnyway = false; // 자동으로 숨었을 때 "그냥 보이기"를 누르면 그 상황이 끝날 때까지 보인다
function hideReason() {
  if (!settings.visible) return 'user';
  if (Date.now() < snoozeUntil) return 'snooze';
  if (!showAnyway && settings.hideMeet && inMeeting) return 'meet';
  if (!showAnyway && settings.hideBusy && busy) return 'busy';
  return null;
}
function shouldShow() { return hideReason() === null; }
function autoHideChanged() {
  if (!inMeeting && !busy) showAnyway = false;
  applyVisibility(); refreshTray();
}
function stateFor() {
  return { settings: { ...settings, visible: shouldShow() }, lang: lang(), displays: displays(), onBattery: safeOnBattery() };
}
function safeOnBattery() { try { return powerMonitor.isOnBatteryPower(); } catch { return false; } }
function applyVisibility() {
  if (!win) return;
  const show = shouldShow();
  if (show && !win.isVisible()) win.showInactive();
  if (!show && win.isVisible()) win.hide();
  if (!show && overlay) overlay.webContents.send('overlay:clear');
  win.webContents.send('pet:state', stateFor());
}
function setVisible(v) {
  settings.visible = v;
  if (v) snoozeUntil = 0;
  saveSettings(); applyVisibility(); refreshTray();
}
let snoozeTimer = null;
function snooze(minutes) {
  snoozeUntil = minutes > 0 ? Date.now() + minutes * 60e3 : 0;
  clearTimeout(snoozeTimer);
  if (minutes > 0) snoozeTimer = setTimeout(() => { applyVisibility(); refreshTray(); }, minutes * 60e3 + 500);
  applyVisibility(); refreshTray();
}
function command(name, arg) {
  if (!settings.visible || Date.now() < snoozeUntil) { settings.visible = true; snoozeUntil = 0; saveSettings(); applyVisibility(); refreshTray(); }
  if (win) win.webContents.send('pet:command', name, arg);
}

function setSetting(key, value) {
  if (!(key in VALID) || !VALID[key](value)) return false;
  settings[key] = value;
  saveSettings();
  if (key === 'autoLaunch' || key === 'onboarded') applyAutoLaunch();
  if (key === 'hideBusy') { applyWorkspaces(); watchBusy(); }
  if (key === 'noCapture') applyCapture();
  if (key === 'lang' && win) win.setTitle(t('app.name'));
  applyVisibility(); refreshTray();
  return true;
}

// ---------- 메뉴 (화면 위 아이콘·펫 오른쪽 클릭) ----------
function trayIcon() {
  if (process.platform === 'darwin') {
    const img = nativeImage.createFromPath(path.join(ROOT, 'build', 'trayTemplate.png'));
    img.setTemplateImage(true);
    return img;
  }
  return nativeImage.createFromPath(path.join(ROOT, 'build', 'tray.png'));
}
function buildMenu() {
  const pomo = status.pomo === 'idle'
    ? [{ label: t('menu.pomoStart'), click: () => command('pomo-start') }]
    : [{ label: t(status.pomo === 'paused' ? 'menu.pomoResume' : 'menu.pomoPause'), click: () => command('pomo-toggle') },
       { label: t('menu.pomoStop'), click: () => command('pomo-stop') }];
  const snoozing = Date.now() < snoozeUntil;
  return Menu.buildFromTemplate([
    ...(['meet', 'busy'].includes(hideReason()) ? [{ label: t(`hidden.${hideReason()}`), enabled: false }, { label: t('hidden.showNow'), click: () => { showAnyway = true; applyVisibility(); refreshTray(); } }, { type: 'separator' }] : []),
    { label: status.dday ? status.dday.replace(/&/g, '&&') : t('menu.noDday'), enabled: !status.dday, click: () => command('open-settings', 'dday') },
    ...(update ? [{ label: t('menu.update', { v: update.version }), click: openDownloadPage }] : []),
    { type: 'separator' },
    ...(status.hasImage ? [] : [{ label: t('menu.addDrawing'), click: () => command('open-settings', 'character') }]),
    ...pomo,
    status.potion ? { label: t('menu.potionOff'), click: () => command('potion-off') } : { label: t('menu.potion'), click: () => command('potion') },
    status.game
      ? { label: t('menu.playStop'), click: () => command('game-stop') }
      : { label: t('menu.play'), submenu: [['catch', 'game.catch'], ['seek', 'game.seek'], ['rps', 'game.rps']].map(([k, key]) => ({ label: t(key), click: () => command('game', k) })) },
    { label: t('menu.settings'), click: () => command('open-settings') },
    { type: 'separator' },
    { label: t(settings.visible ? 'menu.hide' : 'menu.show'), accelerator: hideKeyOk ? HIDE_KEY : undefined, click: () => setVisible(!settings.visible) },
    { label: t(snoozing ? 'menu.snoozing' : 'menu.snooze'), click: () => snooze(snoozing ? 0 : 60) },
    { label: t('menu.bubbles'), type: 'checkbox', checked: settings.bubbles, click: (i) => setSetting('bubbles', i.checked) },
    { label: t('menu.stay'), type: 'checkbox', checked: !!status.stay, click: () => command('toggle-stay') },
    { label: t('menu.size'), submenu: [['xs', 'ch.sizeXs'], ['small', 'ch.sizeS'], ['medium', 'ch.sizeM'], ['large', 'ch.sizeL']].map(([k, key]) => ({
      label: t(key), type: 'radio', checked: settings.size === k, click: () => setSetting('size', k),
    })) },
    { label: t('menu.home'), click: bringHome },
    { type: 'separator' },
    { label: t('menu.quit'), click: () => app.quit() },
  ]);
}
function refreshTray() {
  if (!tray) return;
  tray.setContextMenu(buildMenu());
  const why = hideReason();
  tray.setToolTip(why ? `${t('app.name')} · ${t(`hidden.${why}`)}` : status.dday ? `${t('app.name')} · ${status.dday}` : t('app.name'));
}
function createTray() {
  try {
    tray = new Tray(trayIcon());
    refreshTray();
    if (process.platform !== 'darwin') tray.on('click', () => setVisible(!shouldShow()));
  } catch (e) { log('tray', e); }
}
function bringHome() {
  const p = defaultPosition();
  if (win) win.setPosition(p.x, p.y, false);
  settings.pos = p; saveSettings();
  command('home', p);
}

const SYS32 = path.join(process.env.SystemRoot || process.env.windir || 'C:\\Windows', 'System32');
// ---------- 자동 숨김: 줌 회의, 전체 화면·발표(윈도우), 자리 비움 ----------
function checkMeeting() {
  if (!settings.hideMeet) { if (inMeeting) { inMeeting = false; autoHideChanged(); } return; }
  const done = (running) => { if (running !== inMeeting) { inMeeting = running; autoHideChanged(); } };
  if (process.platform === 'darwin') execFile('/bin/ps', ['-axco', 'comm'], (err, out) => done(!err && /\bCptHost\b/.test(out)));
  else if (process.platform === 'win32') execFile(path.join(SYS32, 'tasklist.exe'), ['/FI', 'IMAGENAME eq CptHost.exe', '/NH'], { windowsHide: true }, (err, out) => done(!err && /CptHost\.exe/i.test(out)));
}
// 윈도우: "지금 알림을 띄워도 되는지" 묻는 시스템 기능으로 전체 화면·발표 상태를 안다 (맥은 창 설정으로 처리)
let busyProc = null;
let busyRaw = null; // 시험 기록용
function watchBusy() {
  if (process.platform !== 'win32') return;
  if (!settings.hideBusy) {
    if (busyProc) { try { busyProc.kill(); } catch { /* 이미 끝남 */ } busyProc = null; }
    if (busy) { busy = false; applyVisibility(); }
    return;
  }
  if (busyProc) return;
  const script = [
    '$sig = \'[DllImport("shell32.dll")] public static extern int SHQueryUserNotificationState(out int s);\'',
    '$q = Add-Type -MemberDefinition $sig -Name Quns -Namespace GrimPet -PassThru',
    `while ($true) { if (-not (Get-Process -Id ${process.pid} -ErrorAction SilentlyContinue)) { exit }; $s = 0; [void]$q::SHQueryUserNotificationState([ref]$s); try { [Console]::Out.WriteLine($s) } catch { exit }; Start-Sleep -Seconds 4 }`,
  ].join('; ');
  try {
    busyProc = spawn(path.join(SYS32, 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
    busyProc.stdout.on('data', (buf) => {
      const last = String(buf).trim().split(/\s+/).pop();
      busyRaw = last;
      const now = !SMOKE && ['2', '3', '4'].includes(last); // 전체 화면 앱, 전체 화면 게임, 발표 모드
      if (now !== busy) { busy = now; autoHideChanged(); }
    });
    busyProc.on('error', (e) => { log('busy watcher', e); busyProc = null; });
    busyProc.on('exit', () => { busyProc = null; });
  } catch (e) { log('busy watcher', e); busyProc = null; }
}
let away = false;
function checkIdle() {
  // 윈도우가 마우스 감시를 끊어 버렸을 때를 대비해 클릭 통과 상태를 주기적으로 다시 건다
  if (win && ignoring && win.isVisible()) { try { win.setIgnoreMouseEvents(true, { forward: true }); } catch { /* 무시 */ } }
  let idle = 0;
  try { idle = powerMonitor.getSystemIdleTime(); } catch { return; }
  const nowAway = idle >= 300;
  if (nowAway !== away) { away = nowAway; if (win) win.webContents.send('pet:command', 'away', away); }
}

// ---------- 새 버전 확인 (인터넷을 쓰는 유일한 곳) ----------
async function checkForUpdate() {
  try {
    const res = await net.fetch(RELEASES_API, { headers: { 'User-Agent': 'grimpet', Accept: 'application/vnd.github+json' } });
    if (!res.ok) return { status: 'fail' };
    const rel = await res.json();
    if (isNewerVersion(rel.tag_name, app.getVersion())) {
      update = { version: String(rel.tag_name).replace(/^v/i, '') };
      if (win) win.webContents.send('pet:command', 'update', update);
      refreshTray();
      return { status: 'found', version: update.version };
    }
    return { status: 'latest' };
  } catch { return { status: 'fail' }; }
}
function openDownloadPage() { shell.openExternal(DOWNLOAD_PAGE); }

// 파일 고르기·확인 창: 한 번에 하나만, 그동안 펫 창이 그 위를 덮지 않게 한다
async function withDialog(fn, fallback) {
  if (dialogOpen) return fallback;
  dialogOpen = true;
  try { if (win) win.setAlwaysOnTop(false); return await fn(); }
  finally { dialogOpen = false; if (win) win.setAlwaysOnTop(true, 'floating'); }
}
// 아이폰 사진(HEIC)은 맥에 들어 있는 변환 도구로 PNG로 바꿔서 연다
function heicToDataUrl(file) {
  return new Promise((resolve) => {
    if (process.platform !== 'darwin') { resolve(null); return; }
    const tmp = path.join(os.tmpdir(), `grimpet-${Date.now()}.png`);
    execFile('/usr/bin/sips', ['-s', 'format', 'png', '-Z', '1600', file, '--out', tmp], (err) => {
      if (err) { resolve(null); return; }
      fs.readFile(tmp, (e2, buf) => { fs.unlink(tmp, () => {}); resolve(e2 ? null : `data:image/png;base64,${buf.toString('base64')}`); });
    });
  });
}
// ---------- 그림 ----------
const IMG_EXT = ['png', 'gif']; // gif는 움직이는 그림을 그대로 쓸 때
function readImagesFrom(dir) {
  const out = {};
  for (const k of IMAGE_STATES) for (const ext of IMG_EXT) {
    if (out[k]) break;
    try { out[k] = `data:image/${ext};base64,${fs.readFileSync(path.join(dir, `${k}.${ext}`)).toString('base64')}`; } catch { /* 없음 */ }
  }
  return out;
}
const loadImages = () => readImagesFrom(imageDir());
const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', ...(process.platform === 'darwin' ? ['heic', 'heif'] : [])];
ipcMain.handle('pet:pick-image', () => withDialog(async () => {
  const r = await dialog.showOpenDialog({ title: t('img.pickTitle'), properties: ['openFile'], filters: [{ name: t('img.filter'), extensions: IMAGE_EXTS }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const file = r.filePaths[0];
  try {
    const ext = path.extname(file).slice(1).toLowerCase();
    if ((await fsp.stat(file)).size > 25 * 1024 * 1024) return { error: 'img.errBig' };
    if (ext === 'heic' || ext === 'heif') {
      const url = await heicToDataUrl(file);
      return url ? { dataUrl: url } : { error: 'img.errOpen' };
    }
    const mime = { jpg: 'jpeg', jpeg: 'jpeg', png: 'png', webp: 'webp', gif: 'gif', bmp: 'bmp' }[ext];
    if (!mime) return { error: 'img.errOpen' };
    const buf = await fsp.readFile(file);
    // 움직이는 그림(gif)은 10MB까지 그대로 쓸 수 있다
    return { dataUrl: `data:image/${mime};base64,${buf.toString('base64')}`, animated: ext === 'gif' && buf.length <= 10 * 1024 * 1024 };
  } catch (e) { log('pick-image', e); return { error: 'img.errOpen' }; }
}, null));
ipcMain.handle('pet:save-image', (_e, state, dataUrl) => {
  const m = typeof dataUrl === 'string' ? /^data:image\/(png|gif);base64,/.exec(dataUrl.slice(0, 30)) : null;
  if (!IMAGE_STATES.includes(state) || !m || dataUrl.length > 15e6) return false;
  try {
    fs.mkdirSync(imageDir(), { recursive: true });
    for (const ext of IMG_EXT) { try { fs.unlinkSync(path.join(imageDir(), `${state}.${ext}`)); } catch { /* 없음 */ } }
    fs.writeFileSync(path.join(imageDir(), `${state}.${m[1]}`), Buffer.from(dataUrl.slice(m[0].length), 'base64'));
    return true;
  } catch (e) { log('save-image', e); return false; }
});
ipcMain.handle('pet:clear-image', (_e, state) => {
  const list = state === 'all' ? IMAGE_STATES : IMAGE_STATES.includes(state) ? [state] : [];
  for (const k of list) for (const ext of IMG_EXT) { try { fs.unlinkSync(path.join(imageDir(), `${k}.${ext}`)); } catch { /* 없음 */ } }
  return true;
});

// ---------- 펫 보관함: 지금 펫의 그림은 images/, 보관한 펫은 pets/<id>/ ----------
async function copyImages(from, to) {
  await fsp.rm(to, { recursive: true, force: true });
  await fsp.mkdir(to, { recursive: true });
  let names = [];
  try { names = await fsp.readdir(from); } catch { /* 비어 있음 */ }
  for (const f of names) if (okImageName(f)) await fsp.copyFile(path.join(from, f), path.join(to, f));
}
let petBusy = false;
async function petJob(fn, fallback) {
  if (petBusy) return fallback;
  petBusy = true;
  try { return await fn(); } catch (e) { log('pets', e); return fallback; } finally { petBusy = false; }
}
// 지금 펫을 보관하고(from), 다른 펫(to)을 꺼낸다. to의 그림이 없으면 빈 펫
ipcMain.handle('pet:switch', (_e, from, to) => petJob(async () => {
  if (!Pets.validId(from) || !Pets.validId(to) || from === to) return null;
  await copyImages(imageDir(), path.join(petsDir(), from));
  await copyImages(path.join(petsDir(), to), imageDir());
  return loadImages();
}, null));
ipcMain.handle('pet:drop', (_e, id) => petJob(async () => {
  if (!Pets.validId(id)) return false;
  await fsp.rm(path.join(petsDir(), id), { recursive: true, force: true });
  return true;
}, false));
ipcMain.handle('pet:export-pet', (_e, meta) => withDialog(async () => {
  const safe = String((meta && meta.name) || 'pet').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'pet';
  const r = await dialog.showSaveDialog({ title: t('pets.saveTitle'), defaultPath: `${safe}.grimpet`, filters: [{ name: t('pets.filter'), extensions: ['grimpet'] }] });
  if (r.canceled || !r.filePath) return { status: 'canceled' };
  try {
    const data = Backup.packPet({ ...(meta || {}), images: await readDirFiles(imageDir(), okImageName) });
    if (!Backup.unpackPet(data)) return { status: 'empty' };
    await fsp.writeFile(r.filePath, JSON.stringify(data));
    return { status: 'ok' };
  } catch (e) { log('export-pet', e); return { status: 'fail' }; }
}, { status: 'canceled' }));
// 받은 펫을 새 펫(to)으로 들인다. 지금 펫(from)은 보관함으로
ipcMain.handle('pet:import-pet', (_e, from, to) => withDialog(async () => {
  if (!Pets.validId(from) || !Pets.validId(to) || from === to) return { status: 'fail' };
  const r = await dialog.showOpenDialog({ title: t('pets.openTitle'), properties: ['openFile'], filters: [{ name: t('pets.filter'), extensions: ['grimpet', 'json'] }] });
  if (r.canceled || !r.filePaths[0]) return { status: 'canceled' };
  let data = null;
  try {
    if ((await fsp.stat(r.filePaths[0])).size > 80 * 1024 * 1024) return { status: 'notpet' };
    data = Backup.unpackPet(JSON.parse(await fsp.readFile(r.filePaths[0], 'utf8')));
  } catch { data = null; }
  if (!data) return { status: 'notpet' };
  return petJob(async () => {
    await copyImages(imageDir(), path.join(petsDir(), from));
    await swapDir(imageDir(), Object.fromEntries(Object.entries(data.images).filter(([f]) => okImageName(f))));
    return { status: 'ok', meta: { name: data.name, face: data.face, look: data.look }, images: loadImages() };
  }, { status: 'fail' });
}, { status: 'canceled' }));

// ---------- 소리 ----------
const SOUND_EXTS = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'webm', 'flac'];
const SOUND_MIME = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', webm: 'audio/webm', flac: 'audio/flac' };
const safeId = (id) => typeof id === 'string' && /^s[0-9a-z]{4,30}$/.test(id);
ipcMain.handle('pet:pick-sounds', () => withDialog(async () => {
  const r = await dialog.showOpenDialog({ title: t('snd.pickTitle'), properties: ['openFile', 'multiSelections'], filters: [{ name: t('snd.filter'), extensions: SOUND_EXTS }] });
  if (r.canceled) return [];
  const out = [];
  try { await fsp.mkdir(soundDir(), { recursive: true }); } catch (e) { log('sound dir', e); return []; }
  for (const file of r.filePaths.slice(0, 20)) {
    const ext = path.extname(file).slice(1).toLowerCase();
    const name = path.basename(file);
    try {
      if (!SOUND_EXTS.includes(ext)) { out.push({ name, error: 'snd.errType' }); continue; }
      if ((await fsp.stat(file)).size > 15 * 1024 * 1024) { out.push({ name, error: 'snd.errBig' }); continue; }
      const id = `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      await fsp.copyFile(file, path.join(soundDir(), `${id}.${ext}`));
      out.push({ id, name, ext });
    } catch (e) { log('pick-sound', e); out.push({ name, error: 'snd.errType' }); }
  }
  return out;
}, []));
ipcMain.handle('pet:load-sound', (_e, id, ext) => {
  if (!safeId(id) || !SOUND_EXTS.includes(ext)) return null;
  try { return `data:${SOUND_MIME[ext]};base64,${fs.readFileSync(path.join(soundDir(), `${id}.${ext}`)).toString('base64')}`; } catch { return null; }
});
ipcMain.handle('pet:delete-sound', (_e, id, ext) => {
  if (!safeId(id) || !SOUND_EXTS.includes(ext)) return false;
  try { fs.unlinkSync(path.join(soundDir(), `${id}.${ext}`)); } catch { /* 없음 */ }
  return true;
});

// ---------- 백업·복원·처음으로 ----------
const BACKUP_MAX = 200 * 1024 * 1024; // 백업에 담을 수 있는 그림·소리의 합
async function dirSize(dir, okName) {
  let sum = 0;
  try { for (const f of await fsp.readdir(dir)) if (okName(f)) sum += (await fsp.stat(path.join(dir, f))).size; } catch { /* 폴더 없음 */ }
  return sum;
}
async function readDirFiles(dir, okName) {
  const out = {};
  try { for (const f of await fsp.readdir(dir)) if (okName(f)) out[f] = (await fsp.readFile(path.join(dir, f))).toString('base64'); } catch { /* 폴더 없음 */ }
  return out;
}
const okImageName = (f) => IMAGE_STATES.some((k) => IMG_EXT.some((ext) => f === `${k}.${ext}`));
// 보관함 전체를 '펫id/파일' 이름으로 읽고 쓴다 (백업용)
async function readPets() {
  const out = {};
  let ids = [];
  try { ids = await fsp.readdir(petsDir()); } catch { /* 없음 */ }
  for (const id of ids) if (Pets.validId(id)) for (const [f, b64] of Object.entries(await readDirFiles(path.join(petsDir(), id), okImageName))) out[`${id}/${f}`] = b64;
  return out;
}
async function writePets(files) {
  await fsp.rm(petsDir(), { recursive: true, force: true });
  for (const [key, b64] of Object.entries(files || {})) {
    const [id, f] = key.split('/');
    if (!Pets.validId(id) || !okImageName(f)) continue;
    await fsp.mkdir(path.join(petsDir(), id), { recursive: true });
    await fsp.writeFile(path.join(petsDir(), id, f), Buffer.from(b64, 'base64'));
  }
}
async function petsSize() {
  let sum = 0, ids = [];
  try { ids = await fsp.readdir(petsDir()); } catch { /* 없음 */ }
  for (const id of ids) if (Pets.validId(id)) sum += await dirSize(path.join(petsDir(), id), okImageName);
  return sum;
}
const okSoundName = (f) => { const m = /^(s[0-9a-z]{4,30})\.([a-z0-9]+)$/.exec(f); return !!m && SOUND_EXTS.includes(m[2]); };
async function wipeDir(dir, okName) {
  try { for (const f of await fsp.readdir(dir)) if (okName(f)) await fsp.unlink(path.join(dir, f)); } catch { /* 폴더 없음 */ }
}
// 새 내용을 옆 폴더에 다 쓴 뒤에 바꿔 끼운다 (중간에 실패해도 원래 것이 남게)
async function swapDir(dir, files) {
  const fresh = `${dir}.new`, old = `${dir}.old`;
  await fsp.rm(fresh, { recursive: true, force: true });
  await fsp.mkdir(fresh, { recursive: true });
  for (const [f, b64] of Object.entries(files)) await fsp.writeFile(path.join(fresh, f), Buffer.from(b64, 'base64'));
  await fsp.rm(old, { recursive: true, force: true });
  try { await fsp.rename(dir, old); } catch { /* 원래 폴더가 없었음 */ }
  await fsp.rename(fresh, dir);
  await fsp.rm(old, { recursive: true, force: true });
}
function afterDataChange() { saveSettingsNow(); applyAutoLaunch(); applyWorkspaces(); applyCapture(); watchBusy(); refreshTray(); }
ipcMain.handle('pet:export', (_e, local) => withDialog(async () => {
  if ((await dirSize(imageDir(), okImageName)) + (await dirSize(soundDir(), okSoundName)) + (await petsSize()) > BACKUP_MAX) return { status: 'toobig' };
  const stamp = new Date().toISOString().slice(0, 10);
  const r = await dialog.showSaveDialog({ title: t('backup.saveTitle'), defaultPath: `grimpet-backup-${stamp}.grimpet`, filters: [{ name: t('backup.filter'), extensions: ['grimpet'] }] });
  if (r.canceled || !r.filePath) return { status: 'canceled' };
  try {
    const { pos, ...portable } = settings; // 화면 위치는 컴퓨터마다 달라서 뺀다
    const data = Backup.pack({ appVersion: app.getVersion(), settings: portable, local, images: await readDirFiles(imageDir(), okImageName), sounds: await readDirFiles(soundDir(), okSoundName), pets: await readPets() });
    await fsp.writeFile(r.filePath, JSON.stringify(data));
    return { status: 'ok' };
  } catch (e) { log('export', e); return { status: 'fail' }; }
}, { status: 'canceled' }));
ipcMain.handle('pet:import', () => withDialog(async () => {
  const r = await dialog.showOpenDialog({ title: t('backup.openTitle'), properties: ['openFile'], filters: [{ name: t('backup.filter'), extensions: ['grimpet', 'json'] }] });
  if (r.canceled || !r.filePaths[0]) return { status: 'canceled' };
  let data;
  try {
    if ((await fsp.stat(r.filePaths[0])).size > BACKUP_MAX * 1.5) return { status: 'notbackup' };
    data = Backup.unpack(JSON.parse(await fsp.readFile(r.filePaths[0], 'utf8')));
  } catch { data = null; }
  if (!data) return { status: 'notbackup' };
  const ok = await dialog.showMessageBox({ type: 'question', message: t('gen.importConfirm'), buttons: [t('menu.yes'), t('common.cancel')], defaultId: 0, cancelId: 1 });
  if (ok.response !== 0) return { status: 'canceled' };
  try {
    const images = Object.fromEntries(Object.entries(data.images).filter(([f]) => okImageName(f)));
    const sounds = Object.fromEntries(Object.entries(data.sounds).filter(([f]) => okSoundName(f)));
    await swapDir(imageDir(), images);
    await writePets(data.pets);
    await swapDir(soundDir(), sounds);
    settings = cleanSettings({ ...data.settings, pos: settings.pos, onboarded: true });
    afterDataChange();
    return { status: 'ok', local: data.local };
  } catch (e) { log('import', e); return { status: 'fail' }; }
}, { status: 'canceled' }));
ipcMain.handle('pet:reset', () => withDialog(async () => {
  const ok = await dialog.showMessageBox({ type: 'warning', message: t('gen.resetConfirm'), buttons: [t('menu.resetYes'), t('common.cancel')], defaultId: 1, cancelId: 1 });
  if (ok.response !== 0) return false;
  await wipeDir(imageDir(), okImageName); await wipeDir(soundDir(), okSoundName);
  await fsp.rm(petsDir(), { recursive: true, force: true });
  settings = { ...DEFAULTS };
  afterDataChange();
  return true;
}, false));

// ---------- 화면과 주고받기 ----------
ipcMain.handle('pet:init', () => {
  const [x, y] = win ? win.getPosition() : [0, 0];
  return {
    ...stateFor(), size: { w: WIN_W, h: WIN_H }, position: { x, y }, images: loadImages(), update,
    version: app.getVersion(), platform: process.platform, hideKey: hideKeyOk ? (process.platform === 'darwin' ? '⌘⇧Y' : 'Ctrl+Shift+Y') : null, smoke: !!SMOKE,
  };
});
ipcMain.on('pet:move', (_e, x, y) => {
  if (!win || !Number.isFinite(x) || !Number.isFinite(y)) return;
  const nx = Math.round(x), ny = Math.round(y);
  win.setBounds({ x: nx, y: ny, width: WIN_W, height: WIN_H }, false); // 배율이 다른 모니터로 넘어가도 창 크기가 변하지 않게
  settings.pos = { x: nx, y: ny };
  savePosSoon();
});
ipcMain.on('pet:click-through', (_e, ignore) => { ignoring = !!ignore; if (win) win.setIgnoreMouseEvents(ignoring, { forward: true }); });
ipcMain.on('pet:blur', () => { if (win && win.isFocused()) win.blur(); });
ipcMain.on('pet:reload', () => { if (win) win.webContents.reload(); });
ipcMain.on('pet:focus', () => { if (win && win.isVisible()) { win.setFocusable(true); win.focus(); } });
ipcMain.on('pet:set', (_e, key, value) => { setSetting(key, value); });
ipcMain.on('pet:status', (_e, s) => {
  if (!s || typeof s !== 'object') return;
  status = { game: !!s.game, dday: typeof s.dday === 'string' ? s.dday.slice(0, 60) : null, pomo: ['idle', 'run', 'paused'].includes(s.pomo) ? s.pomo : 'idle', hasImage: !!s.hasImage, stay: !!s.stay, potion: !!s.potion };
  refreshTray();
});
ipcMain.on('pet:menu', () => { if (win) buildMenu().popup({ window: win }); });
ipcMain.on('pet:hide', () => setVisible(false));
ipcMain.on('pet:snooze', (_e, minutes) => snooze(Number(minutes) > 0 ? Math.min(Number(minutes), 720) : 0));
ipcMain.on('pet:open', (_e, what) => {
  if (what === 'download') openDownloadPage();
  else if (what === 'help') shell.openExternal(HELP_PAGE);
  else if (what === 'logs') { try { fs.mkdirSync(logDir(), { recursive: true }); } catch { /* 무시 */ } shell.openPath(logDir()); }
});
ipcMain.handle('pet:check-update', () => checkForUpdate());
ipcMain.on('pet:notify', (_e, title, body) => {
  try { if (Notification.isSupported()) new Notification({ title: String(title).slice(0, 60), body: String(body).slice(0, 200) }).show(); } catch (e) { log('notify', e); }
});
ipcMain.on('pet:log', (_e, msg) => log('renderer', String(msg).slice(0, 2000)));

// 시험 실행: 화면이 준비되면 사진을 찍고 상태를 적은 뒤 끝낸다 (만들기 서버에서 확인용)
const smokeErrors = [];
async function finishSmoke(ready) {
  const report = { ready, version: app.getVersion(), platform: process.platform, arch: process.arch, electron: process.versions.electron, displays: displays().length, busyRaw, hideKeyOk, errors: smokeErrors };
  let shot = null;
  try {
    if (ready && win) {
      // 펫이 화면 양쪽 끝까지 실제로 갈 수 있는지 잰다 (0에 가까울수록 끝에 딱 붙음)
      const wa = screen.getPrimaryDisplay().workArea;
      const range = await win.webContents.executeJavaScript('window.__gp.xRange()');
      const home = win.getPosition();
      report.edges = {};
      for (const side of ['min', 'max']) {
        const rect = await win.webContents.executeJavaScript(`window.__gp.move(${range[side]})`);
        await new Promise((r) => setTimeout(r, 500));
        const [wx] = win.getPosition();
        report.edges[side] = side === 'min' ? Math.round(wx + rect.left - wa.x) : Math.round(wa.x + wa.width - (wx + rect.right));
      }
      await win.webContents.executeJavaScript(`window.__gp.move(${home[0]})`);
      await new Promise((r) => setTimeout(r, 300));
      if (Math.abs(report.edges.min) > 12 || Math.abs(report.edges.max) > 12) smokeErrors.push(`edge gap ${JSON.stringify(report.edges)}`);
      // 펫을 마우스로 잡아 끌면 실제로 따라오는지 (처음 안내를 닫은 뒤)
      {
        await win.webContents.executeJavaScript("document.getElementById('ob-skip').click(); 0");
        await new Promise((r) => setTimeout(r, 800));
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const dragBy = async (total) => {
          const rect = await win.webContents.executeJavaScript('window.__gp.petRect');
          const [wx0, wy0] = win.getPosition();
          const cx = Math.round((rect.left + rect.right) / 2), cy = Math.round((rect.top + rect.bottom) / 2);
          const send = (type, dx, extra = {}) => win.webContents.sendInputEvent({ type, x: cx + dx, y: cy, globalX: wx0 + cx + dx, globalY: wy0 + cy, button: 'left', clickCount: 1, ...extra });
          send('mouseMove', 0);
          send('mouseDown', 0);
          for (const f of [0.1, 0.3, 0.6, 0.8, 1]) { send('mouseMove', Math.round(total * f), { modifiers: ['leftButtonDown'] }); await wait(120); }
          send('mouseUp', total);
          await wait(700);
          return win.getPosition()[0] - wx0;
        };
        report.dragMoved = await dragBy(120);
        if (Math.abs(report.dragMoved - 120) > 15) smokeErrors.push(`drag moved ${report.dragMoved}px, expected 120`);
        // 왼쪽 가장자리 밖으로 끌어다 놓으면 빼꼼, 다시 끌어내면 원래대로
        await win.webContents.executeJavaScript(`window.__gp.move(${range.min})`);
        await wait(300);
        await dragBy(-90);
        report.peekAfterEdgeDrop = await win.webContents.executeJavaScript("JSON.parse(localStorage.getItem('peek'))");
        if (report.peekAfterEdgeDrop !== 'left') smokeErrors.push(`peek expected left, got ${report.peekAfterEdgeDrop}`);
        await dragBy(200);
        report.peekAfterDragOut = await win.webContents.executeJavaScript("localStorage.getItem('peek')");
        if (report.peekAfterDragOut !== null) smokeErrors.push('peek did not clear after dragging out');
        await win.webContents.executeJavaScript(`window.__gp.move(${home[0]})`);
        await wait(300);
      }
      // 펫 보관함: 그림을 넣고 다른 펫으로 갔다가 돌아오면 그림이 그대로 있는지 (움직이는 그림 형식 포함)
      {
        const PNG1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
        const GIF1 = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
        report.wardrobe = await win.webContents.executeJavaScript(`(async () => {
          const a = await window.pet.saveImage('base', '${PNG1}');
          const g = await window.pet.saveImage('happy', '${GIF1}');
          const away = await window.pet.switchPet('p1', 'ptest1');
          const back = await window.pet.switchPet('ptest1', 'p1');
          await window.pet.clearImage('all');
          const dropped = await window.pet.dropPet('ptest1');
          return { a, g, emptyAway: !!away && !away.base, pngBack: !!(back && back.base && back.base.startsWith('data:image/png')), gifBack: !!(back && back.happy && back.happy.startsWith('data:image/gif')), dropped };
        })()`);
        if (Object.values(report.wardrobe).some((v) => v !== true)) smokeErrors.push(`wardrobe ${JSON.stringify(report.wardrobe)}`);
      }
      // 목소리 물약: 화면 전체 투명 창이 떠서 글자를 받고, 쌓이고, 끄면 창이 사라지는지
      {
        await win.webContents.executeJavaScript(`window.__gp.startPotion('그림펫 최고', 3)`);
        await new Promise((r) => setTimeout(r, 1400));
        const ov = overlay && !overlay.isDestroyed() ? overlay : null;
        const shots = ov ? await ov.webContents.executeJavaScript('window.__shots') : -1;
        if (ov) { try { const img = await ov.webContents.capturePage(); fs.mkdirSync(SMOKE, { recursive: true }); fs.writeFileSync(path.join(SMOKE, 'potion.png'), img.toPNG()); } catch (e) { log('potion shot', e); } }
        await new Promise((r) => setTimeout(r, 4500));
        const piled = ov && !ov.isDestroyed() ? await ov.webContents.executeJavaScript('window.__piled()') : -1;
        const ob = ov ? ov.getBounds() : null;
        const db = screen.getDisplayMatching(win.getBounds()).bounds;
        await win.webContents.executeJavaScript('window.__gp.stopPotion(false)');
        await new Promise((r) => setTimeout(r, 400));
        report.potion = { shots, piled, covers: !!ob && Math.abs(ob.width - db.width) <= 2 && Math.abs(ob.height - db.height) <= 2, closed: !overlay, ob, db };
        if (!(shots > 0) || !(piled > 0) || !report.potion.covers || !report.potion.closed) smokeErrors.push(`potion ${JSON.stringify(report.potion)}`);
      }
      // 놀이: 별 받기를 잠깐 하고 닫기, 숨바꼭질을 시작했다 그만두면 펫이 제자리로 돌아오는지
      {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const before = win.getPosition();
        await win.webContents.executeJavaScript("window.__gp.games().open('catch'); 0");
        await wait(1500);
        report.catchRunning = await win.webContents.executeJavaScript("window.__gp.games().mode === 'catch' && !document.getElementById('catch').classList.contains('hidden')");
        await win.webContents.executeJavaScript("document.getElementById('catch-close').click(); window.__gp.games().open('seek'); 0");
        await wait(4200);
        report.seekMoved = JSON.stringify(win.getPosition()) !== JSON.stringify(before) || (await win.webContents.executeJavaScript("document.getElementById('petbox').classList.contains('hiding')"));
        await win.webContents.executeJavaScript("window.__gp.games().stop(); 0");
        await wait(500);
        report.seekRestored = JSON.stringify(win.getPosition()) === JSON.stringify(before) && !(await win.webContents.executeJavaScript("document.getElementById('petbox').classList.contains('hiding')"));
        if (!report.catchRunning || !report.seekRestored) smokeErrors.push(`games ${JSON.stringify({ c: report.catchRunning, m: report.seekMoved, r: report.seekRestored })}`);
      }
      // 창 닫기 단축키를 눌러도 펫이 사라지지 않는지
      win.close();
      await new Promise((r) => setTimeout(r, 300));
      report.survivesClose = !!win && !win.isDestroyed();
      if (!report.survivesClose) smokeErrors.push('window closed');
      // 화면 새로 읽기(백업 불러오기·처음으로에서 씀)가 실제로 되는지
      await win.webContents.executeJavaScript("localStorage.setItem('smokeMark', '1'); window.__smokeOld = true; window.pet.reload(); 0");
      await new Promise((r) => setTimeout(r, 3500));
      report.reloads = await win.webContents.executeJavaScript("window.__ready === true && window.__smokeOld !== true && localStorage.getItem('smokeMark') === '1'");
      if (!report.reloads) smokeErrors.push('reload did not happen');
      shot = (await win.webContents.capturePage()).toPNG();
    }
  } catch (e) { smokeErrors.push(String(e && e.stack ? e.stack : e)); }
  try {
    fs.mkdirSync(SMOKE, { recursive: true });
    if (shot) fs.writeFileSync(path.join(SMOKE, 'shot.png'), shot);
    fs.writeFileSync(path.join(SMOKE, 'status.json'), JSON.stringify(report, null, 2));
  } catch (e) { console.error(e); }
  app.exit(ready && !smokeErrors.length ? 0 : 1);
}
let smokeStarted = false;
ipcMain.on('pet:ready', () => { if (SMOKE && !smokeStarted) { smokeStarted = true; setTimeout(() => finishSmoke(true), 4000); } });

// ---------- 시작 ----------
if (SMOKE) app.setPath('userData', path.join(SMOKE, 'userdata'));
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => setVisible(true));
  app.whenReady().then(() => {
    if (process.platform === 'win32') app.setAppUserModelId('kr.grimpet.app');
    if (process.platform === 'darwin' && app.dock) app.dock.hide();
    // 기본 메뉴의 단축키(창 닫기, 새로 고침, 확대, 개발자 도구)가 펫 창에 먹히지 않게 한다. 맥은 글자 편집 단축키만 남긴다
    Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] }]) : null);
    session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
    loadSettings();
    applyAutoLaunch();
    try { hideKeyOk = globalShortcut.register(HIDE_KEY, () => setVisible(!shouldShow())); } catch { hideKeyOk = false; }
    createWindow();
    createTray();
    watchBusy();
    if (SMOKE) {
      win.webContents.on('console-message', (e) => { if (e && e.level === 'error') smokeErrors.push(String(e.message)); });
      setTimeout(() => finishSmoke(false), 30000);
    } else {
      setTimeout(checkForUpdate, 30 * 1000);
      setInterval(checkForUpdate, UPDATE_EVERY_MS);
    }
    setInterval(checkMeeting, 30 * 1000);
    setInterval(checkIdle, 10 * 1000);
    setInterval(refreshTray, 10 * 60 * 1000);
    for (const ev of ['display-metrics-changed', 'display-added', 'display-removed']) screen.on(ev, applyVisibility);
    powerMonitor.on('on-battery', applyVisibility);
    powerMonitor.on('on-ac', applyVisibility);
    powerMonitor.on('suspend', () => { if (win) win.webContents.send('pet:command', 'suspend'); });
    powerMonitor.on('resume', () => { if (win) win.webContents.send('pet:command', 'resume'); applyVisibility(); });
  });
  app.on('window-all-closed', (e) => e.preventDefault());
  app.on('before-quit', () => { quitting = true; });
  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    if (saveTimer || posTimer) saveSettingsNow();
    if (busyProc) { try { busyProc.kill(); } catch { /* 이미 끝남 */ } }
  });
}
