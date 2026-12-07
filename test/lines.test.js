const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/shared/lines.js');

test('이름 부르기: 받침에 따라 아/야, 영어는 그대로', () => {
  assert.strictEqual(L.nameCall('우성', 'ko'), '우성아');
  assert.strictEqual(L.nameCall('민수', 'ko'), '민수야');
  assert.strictEqual(L.nameCall('Sam', 'ko'), 'Sam');
  assert.strictEqual(L.nameCall('민수', 'en'), '민수');
  assert.strictEqual(L.nameCall('  ', 'ko'), '');
});

test('말 고르기: 이름이 없으면 이름 넣는 문장은 안 고르고, 오늘 한 말은 피한다', () => {
  for (let i = 0; i < 50; i++) {
    const p = L.pickLine('ko', 'cheer', { name: '', rng: Math.random });
    assert.ok(!p.text.includes('{') && !p.raw.includes('{call}'), p.text);
  }
  const used = new Set(L.LINES.ko.water.slice(0, 1));
  assert.strictEqual(L.pickLine('ko', 'water', { used, rng: () => 0 }).raw, L.LINES.ko.water[1]);
  const all = new Set(L.LINES.ko.water);
  assert.ok(L.pickLine('ko', 'water', { used: all, rng: () => 0 }), '다 썼으면 처음부터');
  assert.strictEqual(L.pickLine('ko', 'nope'), null);
  assert.strictEqual(L.pickLine('en', 'dday', { vars: { name: 'Finals', n: 3 }, rng: () => 0 }).text, '3 days until Finals!');
});

test('두 언어에 같은 종류의 말이 모두 있고, 종교·행사 낱말이 없다', () => {
  assert.deepStrictEqual(Object.keys(L.LINES.ko).sort(), Object.keys(L.LINES.en).sort());
  const banned = /기도|큐티|QT|말씀|수련회|예배|하나님|주님|교회|순장|순원|금식|pray|God|church|bible|retreat/i;
  for (const lang of ['ko', 'en']) for (const [k, list] of Object.entries(L.LINES[lang])) {
    assert.ok(list.length > 0, `${lang}.${k}`);
    for (const l of list) assert.ok(!banned.test(l), l);
  }
});

test('시간대와 D-day에 맞는 말 종류', () => {
  const at = (h) => new Date(2026, 11, 7, h, 0);
  assert.strictEqual(L.categoryFor(at(2), { rng: () => 0.5 }), 'night');
  assert.strictEqual(L.categoryFor(at(8), { rng: () => 0.4 }), 'morning');
  assert.strictEqual(L.categoryFor(at(15), { ddayDays: 0, rng: () => 0.1 }), 'ddayToday');
  assert.strictEqual(L.categoryFor(at(15), { ddayDays: 5, rng: () => 0.1 }), 'dday');
  assert.strictEqual(L.categoryFor(at(15), { ddayDays: 90, rng: () => 0.1 }), 'cheer');
  assert.strictEqual(L.categoryFor(at(15), { rng: () => 0.9 }), 'water');
});
