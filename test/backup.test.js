const test = require('node:test');
const assert = require('node:assert');
const B = require('../src/shared/backup.js');
const { isNewerVersion } = require('../src/shared/remote.js');

test('백업: 만들고 다시 읽으면 같은 내용', () => {
  const packed = B.pack({ appVersion: '1.0.0', settings: { theme: 'night' }, local: { prefs: '{"a":1}', name: '"우성"' }, images: { 'base.png': 'AAAA' }, sounds: { 's1abcd.mp3': 'BBBB' } });
  const back = B.unpack(JSON.parse(JSON.stringify(packed)));
  assert.deepStrictEqual(back, { settings: { theme: 'night' }, local: { prefs: '{"a":1}', name: '"우성"' }, images: { 'base.png': 'AAAA' }, sounds: { 's1abcd.mp3': 'BBBB' } });
});

test('백업 읽기: 다른 파일·이상한 이름·경로가 든 이름은 버린다', () => {
  assert.strictEqual(B.unpack(null), null);
  assert.strictEqual(B.unpack({ kind: 'other', version: 1 }), null);
  assert.strictEqual(B.unpack({ kind: B.KIND, version: 99 }), null, '더 새 판의 백업');
  const back = B.unpack({ kind: B.KIND, version: 1, settings: 'x', local: { ok: 'v', bad: 5 },
    images: { '../evil.png': 'AAAA', 'base.png': '!!notbase64', 'happy.png': 'QUJD' }, sounds: { 'x.exe': 'AAAA', 's12345.mp3': 'QUJD' } });
  assert.deepStrictEqual(back, { settings: {}, local: { ok: 'v' }, images: { 'happy.png': 'QUJD' }, sounds: { 's12345.mp3': 'QUJD' } });
});

test('새 버전 비교', () => {
  assert.strictEqual(isNewerVersion('v1.0.1', '1.0.0'), true);
  assert.strictEqual(isNewerVersion('1.0.0', '1.0.0'), false);
  assert.strictEqual(isNewerVersion('v0.9.9', '1.0.0'), false);
  assert.strictEqual(isNewerVersion('garbage', '1.0.0'), false);
});
