const test = require('node:test');
const assert = require('node:assert');
const R = require('../src/shared/rewards.js');
const P = require('../src/shared/pets.js');
const L = require('../src/shared/lines.js');

test('꾸미기: 누적 집중 시간에 따라 열리고, 새로 열린 것을 알려 준다', () => {
  assert.deepStrictEqual(R.unlocked(0), []);
  assert.deepStrictEqual(R.unlocked(25 * 60).map((i) => i.id), ['ribbon']);
  assert.deepStrictEqual(R.next(0), { item: R.ITEMS[0], leftMin: 25 });
  assert.strictEqual(R.next(59 * 60).leftMin, 1);
  assert.strictEqual(R.next(99999 * 60), null);
  assert.deepStrictEqual(R.newly(24 * 60 + 50, 25 * 60 + 5).map((i) => i.id), ['ribbon']);
  assert.deepStrictEqual(R.newly(20 * 60, 61 * 60).map((i) => i.id), ['ribbon', 'hat'], '한 번에 두 개도');
  assert.deepStrictEqual(R.newly(26 * 60, 27 * 60), []);
  for (let i = 1; i < R.ITEMS.length; i++) assert.ok(R.ITEMS[i].min > R.ITEMS[i - 1].min);
});

test('꾸미기 설정 정리: 안 열린 것·이상한 값은 버린다', () => {
  assert.deepStrictEqual(R.cleanLook({ acc: 'crown', x: 999, y: 'a', s: 3 }, 60 * 60), { acc: null, x: 100, y: 6, s: 1 });
  assert.deepStrictEqual(R.cleanLook({ acc: 'hat', x: 30, y: -5, s: 1.4 }, 60 * 60), { acc: 'hat', x: 30, y: -5, s: 1.4 });
  assert.deepStrictEqual(R.cleanLook(null), R.DEFAULT_LOOK);
  assert.strictEqual(R.cleanLook({ acc: 'nope' }).acc, null);
});

test('펫 보관함: 항상 한 마리 이상, 중복·이상한 id 제거, 마지막 한 마리는 못 지운다', () => {
  assert.deepStrictEqual(P.normalize(null, 'x'), { pets: [{ id: 'p1', name: '', face: 'front', look: null, thumb: '' }], current: 'p1' });
  const n = P.normalize([{ id: 'p1', name: ' 토끼 ' }, { id: 'p1' }, { id: '../evil' }, { id: 'pab', face: 'left', thumb: 'javascript:x' }], 'pab');
  assert.deepStrictEqual(n.pets.map((p) => [p.id, p.name, p.face, p.thumb]), [['p1', '토끼', 'front', ''], ['pab', '', 'left', '']]);
  assert.strictEqual(n.current, 'pab');
  assert.strictEqual(P.remove(n.pets, 'pab', 'pab').current, 'p1');
  const one = P.normalize([{ id: 'p1' }], 'p1');
  assert.strictEqual(P.remove(one.pets, 'p1', 'p1').pets.length, 1);
  assert.ok(P.validId(P.newId()));
  assert.strictEqual(P.canAdd(Array(8).fill({})), false);
});

test('하루 한 가지 알려 주기: 하루에 하나씩, 다 알려 주면 끝', () => {
  const total = L.LINES.ko.tips.length;
  assert.ok(total >= 6 && L.LINES.en.tips.length === total);
  assert.strictEqual(L.tipIndex(0, '', '2026-12-09', total), 0);
  assert.strictEqual(L.tipIndex(1, '2026-12-09', '2026-12-09', total), null, '오늘 이미 했으면 쉼');
  assert.strictEqual(L.tipIndex(1, '2026-12-09', '2026-12-10', total), 1);
  assert.strictEqual(L.tipIndex(total, '2026-12-01', '2026-12-10', total), null);
});
