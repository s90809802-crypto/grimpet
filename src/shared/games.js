// 미니게임의 규칙 (순수 함수): 가위바위보, 별 받기 난이도, 숨바꼭질 계획, 최고 기록
(function (root) {
  const RPS = ['rock', 'paper', 'scissors'];
  const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };

  function rpsResult(me, pet) {
    if (!RPS.includes(me) || !RPS.includes(pet)) return null;
    if (me === pet) return 'draw';
    return BEATS[me] === pet ? 'win' : 'lose';
  }
  function rpsRecord(rec, result) {
    const n = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
    const r = { win: n(rec && rec.win), lose: n(rec && rec.lose), draw: n(rec && rec.draw), streak: n(rec && rec.streak), best: n(rec && rec.best) };
    if (result === 'win') { r.win++; r.streak++; r.best = Math.max(r.best, r.streak); }
    else if (result === 'lose') { r.lose++; r.streak = 0; }
    else if (result === 'draw') r.draw++;
    return r;
  }

  // 별 받기: 점수에 따라 떨어지는 속도(px/초)와 새로 떨어지는 간격(ms)
  function catchDifficulty(score) {
    const s = Math.max(0, Number(score) || 0);
    return { speed: Math.min(520, 130 + s * 7), every: Math.max(330, 900 - s * 14) };
  }
  // r: 0~1 난수. 처음 5점까지는 먹구름이 안 나온다
  function catchKind(r, score) {
    if (r < 0.06) return 'heart';
    if (score >= 5 && r > 1 - Math.min(0.3, 0.12 + score * 0.004)) return 'cloud';
    return 'star';
  }

  // 숨바꼭질: 라운드마다 어디서(left/right/bottom), 창 위치(x, y), 얼마나(ms) 나타날지
  // xr: 펫이 갈 수 있는 창 x 범위, ys: { floor: 바닥 y, top: 가장 높이 올라갈 수 있는 y }
  function seekPlan(rounds, wa, xr, ys, rng = Math.random) {
    const out = [];
    let prev = null;
    for (let i = 0; i < rounds; i++) {
      let p = null;
      for (let tries = 0; tries < 6; tries++) {
        const pick = rng() * 3;
        const side = pick < 1 ? 'left' : pick < 2 ? 'right' : 'bottom';
        const k = (rng() + tries * 0.37) % 1;
        const x = side === 'left' ? xr.min : side === 'right' ? xr.max : Math.round(xr.min + (xr.max - xr.min) * (0.08 + 0.84 * k));
        const y = side === 'bottom' ? ys.floor : Math.round(ys.floor - (ys.floor - ys.top) * (0.15 + 0.8 * k));
        p = { side, x, y };
        if (!prev || !(prev.side === p.side && Math.abs(prev.x - p.x) < 5 && Math.abs(prev.y - p.y) < 5)) break;
        p = { side: side === 'left' ? 'right' : side === 'right' ? 'bottom' : 'left', x: side === 'left' ? xr.max : side === 'right' ? Math.round((xr.min + xr.max) / 2) : xr.min, y: side === 'right' ? ys.floor : y };
      }
      p.ms = Math.round(1800 - (1800 - 780) * (rounds > 1 ? i / (rounds - 1) : 0));
      out.push(p);
      prev = p;
    }
    return out;
  }

  function best(score, old) {
    const o = Number.isFinite(old) && old >= 0 ? old : 0;
    return score > o ? { best: score, isNew: true } : { best: o, isNew: false };
  }

  const api = { RPS, rpsResult, rpsRecord, catchDifficulty, catchKind, seekPlan, best };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Games = api;
})(typeof window !== 'undefined' ? window : globalThis);
