// 펫 입에서 튀어나온 두꺼운 입체 글자를 화면 전체에 그린다. 벽에 튕기고 바닥에 쌓인다. 클릭은 모두 뒤로 통과한다
(() => {
  const P = window.Potion;
  const sky = document.getElementById('sky');
  const flying = [];
  const piled = [];
  let floor = window.innerHeight;
  let rafOn = false;
  let last = 0;
  window.__shots = 0;
  window.__piled = () => piled.length;

  // 옆면 두께: 글자가 커져도 계단처럼 보이지 않게, 크기에 맞춰 겹 수를 늘린다
  function paint(el, c, scale = 1) {
    el.style.color = c[0];
    const layers = Math.min(64, Math.max(14, Math.round(scale * 4)));
    const step = 10 / layers;
    const sh = [`0 -1px 0 ${c[2]}`];
    for (let k = 1; k <= layers; k++) sh.push(`${(k * step * 0.7).toFixed(2)}px ${(k * step).toFixed(2)}px 0 ${c[1]}`);
    sh.push('0 14px 5px rgba(0,0,0,.18)');
    el.style.textShadow = sh.join(',');
    el.dataset.layers = String(layers);
  }
  function glyph(ch, c) {
    const el = document.createElement('div');
    el.className = 'w';
    el.textContent = ch;
    paint(el, c);
    el.style.opacity = '0';
    sky.append(el);
    return el;
  }
  const world = () => ({ W: window.innerWidth, H: window.innerHeight, floor });
  function draw(q) {
    const want = Math.min(64, Math.max(14, Math.round(q.s * 4)));
    if (Math.abs(want - Number(q.el.dataset.layers)) >= 6) paint(q.el, q.color, q.s);
    q.el.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%) rotate(${q.a}deg) scale(${q.s})`;
    q.el.style.opacity = String(q.op);
  }
  function fade(q, ms = 600) {
    q.el.style.transition = `opacity ${ms}ms, transform ${ms}ms`;
    q.el.style.opacity = '0';
    setTimeout(() => q.el.remove(), ms + 50);
  }

  function shout(s) {
    if (!s || typeof s.text !== 'string') return;
    window.__shots++;
    if (Number.isFinite(s.floor) && s.floor > 100) floor = Math.min(s.floor, window.innerHeight);
    const cs = P.chars(s.text);
    if (!cs.length) return;
    const els = cs.map((ch) => glyph(ch, P.COLORS[0]));
    const dims = els.map((el) => ({ w: el.offsetWidth || 50, h: el.offsetHeight || 56 }));
    const letters = P.shout(s.text, s.vol, { x: s.x, y: s.y }, dims, world());
    letters.forEach((q, i) => { q.el = els[i]; paint(q.el, q.color); flying.push(q); });
    if (!rafOn) { rafOn = true; last = performance.now(); requestAnimationFrame(frame); }
  }

  function frame(t) {
    const dt = Math.min((t - last) / 1000, 0.04);
    last = t;
    const w = world();
    for (let i = flying.length - 1; i >= 0; i--) {
      const q = flying[i];
      const r = P.step(q, dt, w, piled);
      if (r === 'gone') { fade(q, 300); flying.splice(i, 1); continue; }
      draw(q);
      if (r === 'piled') {
        flying.splice(i, 1);
        piled.push(q);
        while (piled.length > P.PILE_MAX) fade(piled.shift(), 500);
      }
    }
    if (flying.length) requestAnimationFrame(frame); else rafOn = false;
  }

  function clear() {
    flying.splice(0).forEach((q) => q.el.remove());
    piled.splice(0).forEach((q) => fade(q));
  }
  window.overlay.onShout(shout);
  window.overlay.onClear(clear);
})();
