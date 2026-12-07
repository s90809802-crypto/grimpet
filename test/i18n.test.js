const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../src/shared/i18n.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('한국어와 영어에 같은 글자 열쇠가 모두 있다', () => {
  assert.deepStrictEqual(Object.keys(I.STR.ko).sort(), Object.keys(I.STR.en).sort());
  for (const lang of I.LANGS) for (const [k, v] of Object.entries(I.STR[lang])) assert.ok(typeof v === 'string', `${lang}.${k}`);
});

test('화면과 코드에서 쓰는 글자 열쇠가 모두 사전에 있다', () => {
  const html = read('src/renderer/index.html');
  const used = new Set();
  for (const m of html.matchAll(/data-i18n(?:-ph|-aria)?="([^"]+)"/g)) used.add(m[1]);
  for (const f of ['src/renderer/app.js', 'src/main/main.js']) {
    for (const m of read(f).matchAll(/\bt\(\s*'([a-zA-Z]+\.[a-zA-Z0-9.]+)'/g)) used.add(m[1]);
    for (const m of read(f).matchAll(/'((?:img|snd|dday|gen|pomo|card|menu|ob|bb|ch)\.[a-zA-Z0-9]+)'/g)) used.add(m[1]);
  }
  const missing = [...used].filter((k) => !(k in I.STR.ko));
  assert.deepStrictEqual(missing, []);
  for (const k of ['base', 'walk1', 'walk2', 'study', 'sleep', 'happy']) assert.ok(I.STR.en[`slot.${k}`]);
  for (const k of require('../src/shared/sounds.js').EVENTS) assert.ok(I.STR.en[`ev.${k}`], k);
});

test('글자 바꿔 넣기와 언어 고르기', () => {
  assert.strictEqual(I.t('ko', 'card.daysLeft', { n: 3 }), '3일 남았어');
  assert.strictEqual(I.t('en', 'card.daysLeft', { n: 3 }), '3 days left');
  assert.strictEqual(I.t('en', 'card.daysLeft', { n: 1 }), '1 day left');
  assert.strictEqual(I.t('en', 'pomo.days', { n: 1 }), '1 day');
  assert.strictEqual(I.t('xx', 'common.close'), '닫기');
  assert.strictEqual(I.t('ko', 'no.such.key'), 'no.such.key');
  assert.strictEqual(I.resolveLang(null, 'ko-KR'), 'ko');
  assert.strictEqual(I.resolveLang(null, 'ja'), 'en');
  assert.strictEqual(I.resolveLang('en', 'ko-KR'), 'en');
});

test('화면 글자에 종교·특정 행사 낱말이 없다', () => {
  const banned = /기도|큐티|말씀|수련회|예배|하나님|교회|순장|순원|금식/;
  for (const v of Object.values(I.STR.ko)) assert.ok(!banned.test(v), v);
  for (const f of ['src/renderer/index.html', 'src/renderer/app.js', 'src/main/main.js', 'src/shared/lines.js']) assert.ok(!banned.test(read(f).replace(/banned = .*/g, '')), f);
});
