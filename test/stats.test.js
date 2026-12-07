const test = require('node:test');
const assert = require('node:assert');
const S = require('../src/shared/stats.js');
const d = (s) => new Date(s);

test('집중 기록: 더하기, 오늘/이번 주 합계, 오래된 기록 정리', () => {
  let log = S.addFocus({}, d('2026-12-07T10:00'), 1500);
  log = S.addFocus(log, d('2026-12-07T15:00'), 1500);
  log = S.addFocus(log, d('2026-12-06T15:00'), 600);
  assert.strictEqual(S.todaySeconds(log, d('2026-12-07T20:00')), 3000);
  assert.strictEqual(S.weekSeconds(log, d('2026-12-07T20:00')), 3600);
  assert.deepStrictEqual(S.hm(3660), { h: 1, m: 1 });
  const old = S.addFocus({ '2026-01-01': 999, bad: 5, '2026-12-01': -3 }, d('2026-12-07T10:00'), 60);
  assert.deepStrictEqual(Object.keys(old), ['2026-12-07']);
});

test('연속 기록: 오늘 아직 안 했어도 어제까지 이어진 날 수', () => {
  const log = { '2026-12-04': 900, '2026-12-05': 700, '2026-12-06': 1200 };
  assert.strictEqual(S.streak(log, d('2026-12-07T09:00')), 3);
  assert.strictEqual(S.streak({ ...log, '2026-12-07': 600 }, d('2026-12-07T09:00')), 4);
  assert.strictEqual(S.streak({ '2026-12-05': 900 }, d('2026-12-07T09:00')), 0);
  assert.strictEqual(S.streak({ '2026-12-06': 30 }, d('2026-12-07T09:00')), 0, '10분 미만은 안 침');
});
