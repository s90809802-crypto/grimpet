// 시험: 창이 스스로 걷기 + 펫 위에서만 클릭 받기 (나머지는 뒤로 통과)
(async () => {
  const info = document.getElementById('info');
  const T = window.__TAURI__;
  if (!T) { info.textContent = '브라우저에서 열림 (엔진 없음)'; return; }
  const win = T.window.getCurrentWindow();
  const { PhysicalPosition } = T.window;
  const report = { moved: false, ignore: false, errors: [] };
  try {
    const mon = await T.window.currentMonitor();
    const size = await win.outerSize();
    const y = mon.position.y + mon.size.height - size.height - Math.round(60 * mon.scaleFactor);
    let x = mon.position.x + 40;
    let dir = 1;
    const start = await win.outerPosition();
    setInterval(async () => {
      x += dir * Math.round(3 * mon.scaleFactor);
      if (x > mon.position.x + mon.size.width - size.width + size.width / 2 - 60) dir = -1; // 창 절반은 화면 밖으로 나가도 되는지 확인
      if (x < mon.position.x - size.width / 2 + 60) dir = 1;
      try { await win.setPosition(new PhysicalPosition(x, y)); } catch (e) { report.errors.push(String(e)); }
    }, 40);
    // 마우스가 펫 위에 있을 때만 클릭을 받는다. 통과 중에는 마우스 이동을 못 받으므로 위치를 직접 물어본다
    let ignoring = false;
    setInterval(async () => {
      try {
        const c = await T.window.cursorPosition();
        const p = await win.outerPosition();
        const sf = mon.scaleFactor;
        const r = document.getElementById('pet').getBoundingClientRect();
        const cx = (c.x - p.x) / sf, cy = (c.y - p.y) / sf;
        const over = cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
        if (over === ignoring) { ignoring = !over; await win.setIgnoreCursorEvents(ignoring); report.ignore = true; }
        const now = await win.outerPosition();
        report.moved = report.moved || now.x !== start.x;
        info.textContent = `걷기 ${report.moved ? '됨' : '…'} · 클릭 통과 ${ignoring ? '켜짐' : '꺼짐'}${report.errors.length ? ' · 오류 ' + report.errors.length : ''}`;
      } catch (e) { report.errors.push(String(e)); info.textContent = '오류: ' + e; }
    }, 60);
  } catch (e) { info.textContent = '오류: ' + e; }
})();
