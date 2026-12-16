const test = require('node:test');
const assert = require('node:assert');
const P = require('../src/shared/potion.js');

const rng = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const world = { W: 1440, H: 900, floor: 860 };
const mouth = { x: 720, y: 700 };
const dims = (n) => Array.from({ length: n }, () => ({ w: 50, h: 56 }));
function run(letters, piled, secs, w = world) {
  const out = [];
  for (let t = 0; t < secs; t += 1 / 60) {
    for (const q of letters) if (q.state === 'fly' && P.step(q, 1 / 60, w, piled) === 'piled') piled.push(q);
    out.push(letters.map((q) => ({ x: q.x, y: q.y, s: q.s, a: q.a, state: q.state })));
  }
  return out;
}

test('말 다듬기: 앞뒤 빈칸·줄바꿈 정리, 30자까지, 빈칸은 글자로 안 날린다', () => {
  assert.strictEqual(P.cleanText('  안녕\n하세요 '), '안녕 하세요');
  assert.strictEqual([...P.cleanText('가'.repeat(50))].length, 30);
  assert.strictEqual(P.cleanText(42), '');
  assert.deepStrictEqual(P.chars('힘 내!'), ['힘', '내', '!']);
  assert.strictEqual(P.shout('   ', 3, mouth, [], world).length, 0);
});

test('목소리 크기는 1~5, 이상하면 3', () => {
  assert.strictEqual(P.cleanVol(5), 5);
  assert.strictEqual(P.cleanVol('2'), 2);
  assert.strictEqual(P.cleanVol(9), 3);
});

test('처음엔 한 줄로 곧게 나온다', () => {
  const ls = P.shout('오늘도힘내자', 3, mouth, dims(6), world, rng());
  const frames = run(ls, [], P.LINE_S - 0.05);
  const at = frames[frames.length - 1];
  const ys = at.map((a) => Math.round(a.y));
  assert.ok(ys.every((y) => y === ys[0]), `높이가 다름: ${ys}`);
  for (let i = 1; i < at.length; i++) assert.ok(at[i].x > at[i - 1].x);
  assert.ok(at.every((a) => a.a === 0 && a.s < 1));
});

test('흩어진 뒤 돌면서 커진다 (작게 나와서 커짐)', () => {
  const ls = P.shout('가나다라', 3, mouth, dims(4), world, rng(3));
  const frames = run(ls, [], 1.6);
  const s0 = frames[2][0].s;
  const sMax = Math.max(...frames.map((f) => f[0].s));
  assert.ok(s0 < 0.2 && sMax > 3 * s0, `${s0} → ${sMax}`);
  assert.ok(frames.some((f) => f.some((a) => Math.abs(a.a) > 60)), '돌지 않음');
  const angles = frames[80].map((a) => Math.sign(Math.round(a.x - mouth.x)));
  assert.ok(new Set(angles).size > 1, '모두 같은 쪽으로만 감');
});

test('벽을 넘지 않고 결국 바닥 위에 쌓인다', () => {
  const piled = [];
  const ls = P.shout('물약효과최고야', 3, mouth, dims(7), world, rng(11));
  run(ls, piled, 8);
  assert.ok(ls.every((q) => q.state !== 'fly'), '아직 날아다니는 글자가 있음');
  assert.ok(piled.length >= 4, `쌓인 글자 ${piled.length}`);
  for (const q of piled) {
    assert.ok(q.x - q.bw / 2 >= -0.5 && q.x + q.bw / 2 <= world.W + 0.5, '벽 밖');
    assert.ok(q.y + q.bh / 2 <= world.floor + 0.5, '바닥 아래');
    assert.strictEqual(((q.a % 90) + 90) % 90, 0, '바로 서거나 누워야 함');
  }
});

test('먼저 쌓인 글자 위에 다음 글자가 올라간다', () => {
  const narrow = { W: 160, H: 900, floor: 860 };
  const piled = [];
  for (let i = 0; i < 4; i++) run(P.shout('가', 2, { x: 80, y: 600 }, dims(1), narrow, rng(i + 2)), piled, 6, narrow);
  const tops = piled.map((q) => q.y - q.bh / 2);
  assert.ok(Math.min(...tops) < narrow.floor - piled[0].bh * 1.2, `쌓이지 않음: ${tops}`);
});

test('목소리가 클수록 크게 날고 크게 쌓인다, 5는 화면보다 커진다', () => {
  const peak = (v) => { const ls = P.shout('아', v, mouth, dims(1), world, rng(5)); return Math.max(...run(ls, [], 2).map((f) => f[0].s)) * 56; };
  const p = P.VOLUMES.map(peak);
  for (let i = 1; i < p.length; i++) assert.ok(p[i] > p[i - 1], `${p}`);
  assert.ok(p[4] > world.H, `5단계 최대 ${p[4]}`);
  const rest = P.VOLUMES.map((v) => P.shout('아', v, mouth, dims(1), world, rng(5))[0].rest);
  for (let i = 1; i < rest.length; i++) assert.ok(rest[i] > rest[i - 1]);
  assert.ok(rest[4] * 56 < world.H * 0.5, '쌓인 글자가 화면 반을 넘으면 안 됨');
});

test('남은 시간 표시', () => {
  assert.strictEqual(P.left(1000, 2000), 0);
  assert.strictEqual(P.clock(P.DURATION), '5:00');
  assert.strictEqual(P.clock(61001), '1:02');
});
