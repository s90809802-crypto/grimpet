const test = require('node:test');
const assert = require('node:assert');
const P = require('../src/shared/prefs.js');
const d = (s) => new Date(s);

test('말풍선 간격은 빈도 설정을 따른다', () => {
  assert.strictEqual(P.bubbleDelayMs('often', () => 0), 5 * 60e3);
  assert.ok(P.bubbleDelayMs('often', () => 0.999) <= 8 * 60e3);
  assert.strictEqual(P.bubbleDelayMs('rare', () => 0), 40 * 60e3);
  assert.strictEqual(P.bubbleDelayMs('weird', () => 0), 15 * 60e3);
});

test('D-day 검사: 이름과 진짜 있는 날짜', () => {
  assert.strictEqual(P.validDday({ name: '기말고사', date: '2026-12-11' }), true);
  assert.strictEqual(P.validDday({ name: '  ', date: '2026-12-11' }), false);
  assert.strictEqual(P.validDday({ name: 'x', date: '12/11' }), false);
  assert.strictEqual(P.validDday({ name: 'x', date: '2026-02-30' }), false, '없는 날짜');
});

test('D-day 표기와 남은 날 (자정 근처·윤년 포함)', () => {
  assert.strictEqual(P.daysUntil(d('2026-12-07T23:59'), '2026-12-08'), 1);
  assert.strictEqual(P.daysUntil(d('2026-12-08T00:01'), '2026-12-08'), 0);
  assert.strictEqual(P.daysUntil(d('2028-02-28T12:00'), '2028-03-01'), 2);
  assert.deepStrictEqual([3, 0, -2].map(P.ddayLabel), ['D-3', 'D-DAY', 'D+2']);
});

test('큰 D-day: 고른 것 → 가장 가까운 것 → 없음', () => {
  const list = [{ id: 'a', name: '여행', date: '2026-12-20' }, { id: 'b', name: '시험', date: '2026-12-10' }, { id: 'c', name: '지난 일', date: '2026-12-01' }];
  const now = d('2026-12-07T12:00');
  assert.strictEqual(P.mainDday(now, list, null).id, 'b');
  assert.strictEqual(P.mainDday(now, list, 'a').id, 'a');
  assert.strictEqual(P.mainDday(now, list, 'c').days, -6, '지난 것도 고르면 D+로 보여 줌');
  assert.strictEqual(P.mainDday(now, list, 'zzz').id, 'b');
  assert.strictEqual(P.mainDday(now, [], null), null);
  assert.deepStrictEqual(P.sortedDdays(now, list).map((e) => e.id), ['b', 'a', 'c']);
});

test('내 멘트: 가끔 섞기 / 내 말만 쓰기', () => {
  assert.strictEqual(P.pickCustomLine([], () => 0), null);
  assert.strictEqual(P.pickCustomLine(['힘내'], () => 0.9), null);
  assert.strictEqual(P.pickCustomLine(['힘내'], () => 0.1), '힘내');
  assert.strictEqual(P.pickCustomLine(['힘내'], () => 0.9, true), '힘내');
});

test('조용한 시간: 자정을 넘는 범위', () => {
  const q = { on: true, from: 23, to: 7 };
  assert.strictEqual(P.inQuietHours(d('2026-12-07T23:30'), q), true);
  assert.strictEqual(P.inQuietHours(d('2026-12-07T06:59'), q), true);
  assert.strictEqual(P.inQuietHours(d('2026-12-07T07:00'), q), false);
  assert.strictEqual(P.inQuietHours(d('2026-12-07T23:30'), { ...q, on: false }), false);
});

test('설정 정리: 망가진 값이 들어와도 안전한 기본값으로', () => {
  const p = P.normalizePrefs({ freq: 'x', dur: 1, quiet: { on: 1, from: 99 }, lines: ['  a ', 3, ''], lineSounds: { a: 's1', ghost: 's2' },
    ddays: [{ id: 'k', name: '시험', date: '2026-12-10' }, { name: '', date: 'bad' }], mainId: 'nope', snd: { vol: 7 } });
  assert.strictEqual(p.freq, 'normal');
  assert.strictEqual(p.dur, 6000);
  assert.deepStrictEqual(p.quiet, { on: true, from: 23, to: 7 });
  assert.deepStrictEqual(p.lines, ['a']);
  assert.deepStrictEqual(p.lineSounds, { a: 's1' });
  assert.strictEqual(p.ddays.length, 1);
  assert.strictEqual(p.mainId, null);
  assert.strictEqual(p.snd.vol, 1);
  assert.deepStrictEqual(P.normalizePrefs(null).ddays, []);
  assert.deepStrictEqual(P.normalizePrefs('garbage').lines, []);
});
