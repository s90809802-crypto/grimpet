// 목소리 물약: 말이 두꺼운 입체 글자가 되어 입에서 튀어나오는 움직임 규칙 (순수 함수)
// 1) 한 줄로 곧게 나온다 → 2) 한 글자씩 흩어져 돌고 흔들리며 커진다 → 3) 벽·천장에 튕기고 → 4) 바닥이나 쌓인 글자 위에 쌓인다
(function (root) {
  const DURATION = 5 * 60e3;      // 물약 효과 5분
  const EVERY = 2600;             // 말이 나오는 간격(ms)
  const MAX_LEN = 30;
  const VOLUMES = [1, 2, 3, 4, 5];
  const LINE_S = 0.6;             // 한 줄로 나오는 시간(초)
  const GROW_S = 1.1;             // 커지는 시간
  const SHRINK_S = 0.7;           // 가장 컸다가 쌓일 크기로 줄어드는 시간
  // 날아가며 가장 커질 때 글자 높이 (화면 높이 비율). 5는 화면을 덮는다
  const PEAK = { 1: 0.14, 2: 0.24, 3: 0.38, 4: 0.7, 5: 1.6 };
  // 쌓일 때 글자 높이 (화면 높이 500px 기준 비율. 큰 화면에서도 쌓인 글자가 화면을 다 가리지 않게)
  const REST = { 1: 0.12, 2: 0.18, 3: 0.24, 4: 0.3, 5: 0.36 };
  const PILE_MAX = 70;
  const PILE_TOP = 0.4;           // 화면 위쪽 40%까지 쌓이면 더 쌓지 않는다
  // [겉면, 옆면(입체 두께), 윗면 빛]
  const COLORS = [['#F5C400', '#B07F00', '#FFE36B'], ['#E8412F', '#9C2216', '#FF8A7A'], ['#3FA9F5', '#1B5E9C', '#9FD6FF'], ['#43C07A', '#1D7044', '#9AE6BC'], ['#F07AC0', '#A3367A', '#FFC0E4']];

  const cleanVol = (v) => (VOLUMES.includes(Number(v)) ? Number(v) : 3);
  function cleanText(s) {
    if (typeof s !== 'string') return '';
    return [...s.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()].slice(0, MAX_LEN).join('');
  }
  const chars = (s) => [...cleanText(s)].filter((c) => c.trim());
  function left(endAt, nowMs) { return Math.max(0, Math.round(endAt - nowMs)); }
  function clock(ms) { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

  // 한 번 외칠 때의 글자들. dims: 글자마다 원래 크기 [{w,h}], world: {W,H}, rng: 0~1 난수
  function shout(text, vol, mouth, dims, world, rng = Math.random) {
    const v = cleanVol(vol);
    const cs = chars(text);
    const n = cs.length;
    const k = Math.max(0.6, world.H / 400);  // 화면이 클수록 빠르고 멀리
    const dir = -Math.PI / 2 + (rng() - 0.5) * 1.4;
    const color = COLORS[Math.floor(rng() * COLORS.length) % COLORS.length];
    const sMid = 0.3 + v * 0.05;
    return cs.map((ch, i) => {
      const d = dims[i] || { w: 40, h: 44 };
      const h0 = Math.max(d.h, 1);
      const f = n > 1 ? (i - (n - 1) / 2) / (n - 1) : 0;
      const ang = dir + f * Math.PI * 1.3 + (rng() - 0.5) * 0.6;
      const sp = (260 + rng() * 180) * (0.7 + v * 0.15) * k;
      return {
        ch, color, vol: v, k, w0: d.w, h0, t: 0,
        mx: mouth.x, my: mouth.y, dir, d1: (55 + v * 12) * Math.min(k, 1.6), off: (i - (n - 1) / 2) * 30, sMid,
        peak: Math.max((world.H * PEAK[v]) / h0, 0.5),
        rest: Math.max((Math.min(world.H, 500) * REST[v]) / h0, 0.4),
        x: mouth.x, y: mouth.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 120 * k,
        a: 0, wa: (rng() < 0.5 ? -1 : 1) * (240 + rng() * 360) * (0.6 + v * 0.15), s: 0.05, op: 0,
        wob: rng() * 6.28, bounces: 0, state: 'fly', bw: 0, bh: 0,
      };
    });
  }

  // 기울기에 따라 글자가 차지하는 상자 (90도 가까이 누우면 가로세로가 바뀐다)
  function box(q, s, a) {
    const lying = Math.abs((((a % 180) + 180) % 180) - 90) < 45;
    return { w: (lying ? q.h0 : q.w0) * s * 0.82, h: (lying ? q.w0 : q.h0) * s * 0.82 };
  }
  // 바로 아래 받쳐 주는 높이 (쌓인 글자 윗면 또는 바닥)
  function support(q, w, world, piled) {
    let floor = world.floor;
    for (const p of piled) {
      if (Math.abs(p.x - q.x) < ((p.bw + w) / 2) * 0.85 && q.y < p.y) floor = Math.min(floor, p.y - p.bh / 2);
    }
    return floor;
  }

  // 글자 하나를 dt초 움직인다. world: {W,H,floor}, piled: 쌓인 글자들. 돌려주는 값: 'fly' | 'piled' | 'gone'
  function step(q, dt, world, piled) {
    if (q.state !== 'fly') return q.state;
    q.t += dt;
    if (q.t < LINE_S) {               // 한 줄로 곧게
      const e = 1 - Math.pow(1 - q.t / LINE_S, 2);
      q.x = q.mx + Math.cos(q.dir) * q.d1 * e + q.off * e * q.sMid;
      q.y = q.my + Math.sin(q.dir) * q.d1 * e;
      q.s = 0.05 + (q.sMid - 0.05) * e;
      q.a = 0;
      q.op = Math.min(1, q.t / 0.12);
      return 'fly';
    }
    if (q.t - dt < LINE_S) q.x = q.mx + Math.cos(q.dir) * q.d1 + q.off * q.sMid; // 흩어지는 자리에서 출발
    const u = q.t - LINE_S;
    const grow = Math.min(u / GROW_S, 1);
    const shrink = Math.max(0, Math.min((u - GROW_S) / SHRINK_S, 1));
    q.s = u < GROW_S ? q.sMid + (q.peak - q.sMid) * Math.pow(grow, 1.4) : q.peak + (q.rest - q.peak) * (1 - Math.pow(1 - shrink, 2));
    const huge = q.h0 * q.s > world.H * 0.8; // 화면보다 클 때는 벽을 뚫고 지나간다
    const g = 1400 * q.k;
    q.vy += g * dt * (huge ? 0.15 : 1);
    q.wob += dt * 8;
    q.x += q.vx * dt + Math.sin(q.wob) * q.vol * 0.6 * Math.min(q.k, 2);
    q.y += q.vy * dt;
    q.a += q.wa * dt;
    q.op = huge ? 0.88 : 1;
    if (!huge) {
      const b = box(q, q.s, q.a);
      if (q.x - b.w / 2 < 0) { q.x = b.w / 2; q.vx = Math.abs(q.vx) * 0.55; q.wa *= -0.7; }
      if (q.x + b.w / 2 > world.W) { q.x = world.W - b.w / 2; q.vx = -Math.abs(q.vx) * 0.55; q.wa *= -0.7; }
      if (q.y - b.h / 2 < 0) { q.y = b.h / 2; q.vy = Math.abs(q.vy) * 0.5; }
      const floor = support(q, b.w, world, piled);
      if (q.y + b.h / 2 >= floor && q.vy > 0) {
        if (q.vy > 260 * q.k && q.bounces < 2) {          // 통통 튄다
          q.y = floor - b.h / 2; q.vy = -q.vy * 0.38; q.vx *= 0.6; q.wa *= 0.5; q.bounces++;
        } else if (shrink >= 1 || q.bounces >= 2) {       // 멈춰서 쌓인다 (바로 서거나 눕는다)
          const a = Math.round(q.a / 90) * 90;
          const r = box(q, q.rest, a);
          const sup = support(q, r.w, world, piled);
          q.s = q.rest; q.a = a; q.bw = r.w; q.bh = r.h; q.y = sup - r.h / 2; q.op = 1;
          q.x = Math.min(Math.max(q.x, r.w / 2), world.W - r.w / 2);
          if (sup - r.h < world.H * PILE_TOP) { q.state = 'gone'; return 'gone'; } // 너무 높이 쌓였으면 사라진다
          q.state = 'piled';
          return 'piled';
        } else { q.y = floor - b.h / 2; q.vy = -60 * q.k; q.vx *= 0.8; }
      }
    }
    if (q.x < -world.W || q.x > 2 * world.W || q.y > 2 * world.H || q.y < -2 * world.H) { q.state = 'gone'; return 'gone'; }
    return 'fly';
  }

  const api = { DURATION, EVERY, MAX_LEN, VOLUMES, LINE_S, GROW_S, SHRINK_S, PEAK, REST, PILE_MAX, PILE_TOP, COLORS, cleanVol, cleanText, chars, shout, step, box, left, clock };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Potion = api;
})(typeof window !== 'undefined' ? window : globalThis);
