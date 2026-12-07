const test = require('node:test');
const assert = require('node:assert');
const G = require('../src/shared/geometry.js');

const wa = { x: 0, y: 25, width: 1440, height: 850 }; // 메뉴 막대·독 뺀 영역
const WIN = { w: 340, h: 520 };

test('펫 몸 기준으로 화면 양 끝까지 갈 수 있다 (창이 화면 밖으로 나가도 됨)', () => {
  // 창 왼쪽에서 캐릭터 왼쪽 끝까지 130, 오른쪽 여백 130
  const r = G.petXRange(wa, WIN.w, { left: 130, right: 210 });
  assert.equal(r.min, -130, '캐릭터 왼쪽 끝이 화면 왼쪽 끝(0)에 닿음');
  assert.equal(r.max, 1440 - 340 + 210, '캐릭터 오른쪽 끝이 화면 오른쪽 끝에 닿음');
  // 예전 방식(창 기준)보다 넓어야 함
  assert.ok(r.min < 0 && r.max > 1440 - 340);
});

test('바닥 높이: 창 아래가 작업 영역 아래에 붙는다', () => {
  assert.equal(G.floorY(wa, WIN.h), 25 + 850 - 520);
});

test('세로 끌기: 캐릭터 머리가 화면 위까지 갈 수 있고 바닥 아래로는 안 내려간다', () => {
  assert.equal(G.clampY(-999, wa, WIN.h, 300), 25 - 300);
  assert.equal(G.clampY(9999, wa, WIN.h, 300), G.floorY(wa, WIN.h));
});

test('여러 모니터: 점이 있는 화면을 고르고, 밖이면 가장 가까운 화면', () => {
  const displays = [
    { id: 1, bounds: { x: 0, y: 0, width: 1440, height: 900 }, workArea: wa },
    { id: 2, bounds: { x: 1440, y: -200, width: 1920, height: 1080 }, workArea: { x: 1440, y: -200, width: 1920, height: 1040 } },
  ];
  assert.equal(G.displayAt(displays, 100, 100).id, 1);
  assert.equal(G.displayAt(displays, 2000, 300).id, 2);
  assert.equal(G.displayAt(displays, 5000, 300).id, 2, '오른쪽 바깥이면 오른쪽 화면');
  assert.equal(G.displayAt(displays, -50, 500).id, 1);
  assert.equal(G.displayAt([], 0, 0), null);
});

test('창이 화면 끝에 걸쳐 있어도 카드·말풍선은 화면 안으로 밀어 넣는다', () => {
  // 창 왼쪽이 -130 (화면 밖), 가운데 정렬한 300 너비 패널 → 원래 왼쪽 = -130+20 = -110
  assert.equal(G.panelShift(-130, WIN.w, 300, wa), 110 + 6);
  // 오른쪽 끝
  assert.equal(G.panelShift(1440 - 210, WIN.w, 300, wa), -(1440 - 210 + 20 + 300 - 1440) - 6);
  // 가운데면 그대로
  assert.equal(G.panelShift(500, WIN.w, 300, wa), 0);
  // 패널이 화면보다 넓으면 왼쪽 맞춤
  assert.equal(G.panelShift(0, WIN.w, 2000, { x: 0, y: 0, width: 1000, height: 800 }), 6 - 20 + 850);
});
