const test = require('node:test');
const assert = require('node:assert');
const G = require('../src/shared/games.js');

test('가위바위보 판정', () => {
  assert.strictEqual(G.rpsResult('rock', 'scissors'), 'win');
  assert.strictEqual(G.rpsResult('rock', 'paper'), 'lose');
  assert.strictEqual(G.rpsResult('paper', 'paper'), 'draw');
  assert.strictEqual(G.rpsResult('scissors', 'paper'), 'win');
  assert.strictEqual(G.rpsResult('bad', 'paper'), null);
});

test('가위바위보 기록: 연승은 지면 끊기고 최고 연승은 남는다', () => {
  let r = G.rpsRecord(null, 'win');
  r = G.rpsRecord(r, 'win');
  r = G.rpsRecord(r, 'draw');
  assert.deepStrictEqual(r, { win: 2, lose: 0, draw: 1, streak: 2, best: 2 });
  r = G.rpsRecord(r, 'lose');
  assert.deepStrictEqual(r, { win: 2, lose: 1, draw: 1, streak: 0, best: 2 });
  assert.deepStrictEqual(G.rpsRecord({ win: 'x' }, 'win'), { win: 1, lose: 0, draw: 0, streak: 1, best: 1 });
});

test('별 받기: 점수가 오를수록 빨라지지만 한계가 있다', () => {
  const a = G.catchDifficulty(0), b = G.catchDifficulty(30), c = G.catchDifficulty(9999);
  assert.ok(b.speed > a.speed && b.every < a.every);
  assert.ok(c.speed <= 520 && c.every >= 330, JSON.stringify(c));
  // 떨어지는 것의 종류: 대부분 별, 가끔 하트, 먹구름
  const kinds = { star: 0, heart: 0, cloud: 0 };
  for (let i = 0; i < 1000; i++) kinds[G.catchKind(i / 1000, 20)]++;
  assert.ok(kinds.star > kinds.cloud && kinds.cloud > kinds.heart && kinds.heart > 0, JSON.stringify(kinds));
  assert.strictEqual(G.catchKind(0.99, 0), 'star', '처음엔 먹구름이 안 나온다');
});

test('숨바꼭질: 라운드마다 숨는 시간이 짧아지고, 자리는 화면 안이다', () => {
  const wa = { x: 100, y: 25, width: 1400, height: 850 };
  const r = { min: -30, max: 1300 };
  const plan = G.seekPlan(8, wa, r, { floor: 300, top: -80 }, () => 0.5);
  assert.strictEqual(plan.length, 8);
  assert.ok(plan[0].ms > plan[7].ms && plan[7].ms >= 750, `${plan[0].ms} ${plan[7].ms}`);
  for (const p of plan) {
    assert.ok(['left', 'right', 'bottom'].includes(p.side));
    assert.ok(p.x >= r.min && p.x <= r.max);
    assert.ok(p.y <= 300 && p.y >= -80);
    if (p.side === 'bottom') assert.strictEqual(p.y, 300);
    if (p.side === 'left') assert.strictEqual(p.x, r.min);
    if (p.side === 'right') assert.strictEqual(p.x, r.max);
  }
  // 같은 자리가 연달아 나오지 않는다
  const seq = G.seekPlan(20, wa, r, { floor: 300, top: -80 }, () => 0.1);
  for (let i = 1; i < seq.length; i++) assert.ok(!(seq[i].side === seq[i - 1].side && Math.abs(seq[i].x - seq[i - 1].x) < 5 && Math.abs(seq[i].y - seq[i - 1].y) < 5));
});

test('최고 기록', () => {
  assert.deepStrictEqual(G.best(5, 3), { best: 5, isNew: true });
  assert.deepStrictEqual(G.best(2, 3), { best: 3, isNew: false });
  assert.deepStrictEqual(G.best(4, 'x'), { best: 4, isNew: true });
  assert.deepStrictEqual(G.best(0, 0), { best: 0, isNew: false });
});
