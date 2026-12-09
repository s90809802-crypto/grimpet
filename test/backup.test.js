const test = require('node:test');
const assert = require('node:assert');
const B = require('../src/shared/backup.js');
const { isNewerVersion } = require('../src/shared/remote.js');

test('백업: 만들고 다시 읽으면 같은 내용', () => {
  const packed = B.pack({ appVersion: '1.0.0', settings: { theme: 'night' }, local: { prefs: '{"a":1}', name: '"우성"' }, images: { 'base.png': 'AAAA' }, sounds: { 's1abcd.mp3': 'BBBB' } });
  const back = B.unpack(JSON.parse(JSON.stringify(packed)));
  assert.deepStrictEqual(back, { settings: { theme: 'night' }, local: { prefs: '{"a":1}', name: '"우성"' }, images: { 'base.png': 'AAAA' }, sounds: { 's1abcd.mp3': 'BBBB' }, pets: {} });
});

test('백업 읽기: 다른 파일·이상한 이름·경로가 든 이름은 버린다', () => {
  assert.strictEqual(B.unpack(null), null);
  assert.strictEqual(B.unpack({ kind: 'other', version: 1 }), null);
  assert.strictEqual(B.unpack({ kind: B.KIND, version: 99 }), null, '더 새 판의 백업');
  const back = B.unpack({ kind: B.KIND, version: 1, settings: 'x', local: { ok: 'v', bad: 5 },
    images: { '../evil.png': 'AAAA', 'base.png': '!!notbase64', 'happy.png': 'QUJD' }, sounds: { 'x.exe': 'AAAA', 's12345.mp3': 'QUJD' } });
  assert.deepStrictEqual(back, { settings: {}, local: { ok: 'v' }, images: { 'happy.png': 'QUJD' }, sounds: { 's12345.mp3': 'QUJD' }, pets: {} });
});

test('새 버전 비교', () => {
  assert.strictEqual(isNewerVersion('v1.0.1', '1.0.0'), true);
  assert.strictEqual(isNewerVersion('1.0.0', '1.0.0'), false);
  assert.strictEqual(isNewerVersion('v0.9.9', '1.0.0'), false);
  assert.strictEqual(isNewerVersion('garbage', '1.0.0'), false);
});

test('백업에 보관함 펫과 움직이는 그림도 담긴다 (이상한 경로는 버림)', () => {
  const packed = B.pack({ appVersion: '1', settings: {}, local: {}, images: { 'base.gif': 'AAAA' }, sounds: {}, pets: { 'pab12/base.png': 'QUJD', '../x/base.png': 'QUJD', 'pab12/../../a.png': 'QUJD', 'pab12/walk1.gif': 'QUJD' } });
  assert.deepStrictEqual(Object.keys(packed.pets), ['pab12/base.png', 'pab12/walk1.gif']);
  assert.deepStrictEqual(B.unpack(JSON.parse(JSON.stringify(packed))).images, { 'base.gif': 'AAAA' });
});

test('펫 나누기 파일: 기본 그림이 있어야 하고 백업 파일과 섞이지 않는다', () => {
  const pet = B.packPet({ name: '토끼', face: 'left', look: { acc: 'hat' }, images: { 'base.png': 'QUJD', 'evil.exe': 'QUJD' } });
  assert.deepStrictEqual(B.unpackPet(JSON.parse(JSON.stringify(pet))), { name: '토끼', face: 'left', look: { acc: 'hat' }, images: { 'base.png': 'QUJD' } });
  assert.strictEqual(B.unpackPet({ kind: B.PET_KIND, version: 1, images: { 'happy.png': 'QUJD' } }), null);
  assert.strictEqual(B.unpackPet(B.pack({ appVersion: '1', settings: {}, local: {}, images: {}, sounds: {} })), null);
  assert.strictEqual(B.unpack(pet), null);
});
