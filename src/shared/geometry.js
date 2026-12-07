// 펫 창 위치 계산 (순수 함수). 창(가로 340)이 아니라 '캐릭터 몸'을 기준으로
// 화면 끝까지 걸어갈 수 있게 하고, 화면 밖으로 걸친 부분의 패널은 안쪽으로 밀어 넣는다.
(function (root) {
  const EDGE = 6; // 패널이 화면 끝에 딱 붙지 않게 둘 여백

  // margins: 창 왼쪽~캐릭터 왼쪽 끝(left), 캐릭터 오른쪽 끝~창 오른쪽(right) (px)
  function petXRange(wa, winW, margins) {
    const l = Math.max(0, margins.left | 0);
    const r = Math.max(0, margins.right | 0);
    return { min: wa.x - l, max: wa.x + wa.width - winW + r };
  }

  const floorY = (wa, winH) => wa.y + wa.height - winH;

  // charTop: 창 위쪽~캐릭터 머리까지 거리. 머리가 화면 위 끝까지만 올라가게
  function clampY(y, wa, winH, charTop) {
    return Math.min(Math.max(y, wa.y - Math.max(0, charTop)), floorY(wa, winH));
  }

  function contains(b, x, y) { return x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height; }
  function distTo(b, x, y) {
    const dx = Math.max(b.x - x, 0, x - (b.x + b.width));
    const dy = Math.max(b.y - y, 0, y - (b.y + b.height));
    return Math.hypot(dx, dy);
  }
  function displayAt(displays, x, y) {
    if (!displays || !displays.length) return null;
    const hit = displays.find((d) => contains(d.bounds || d.workArea, x, y));
    if (hit) return hit;
    return displays.reduce((a, b) => (distTo(b.bounds || b.workArea, x, y) < distTo(a.bounds || a.workArea, x, y) ? b : a));
  }

  // 창 안에서 가운데 정렬된 패널(너비 panelW)이 화면(wa) 안에 들어오도록 옮길 거리(px)
  function panelShift(winX, winW, panelW, wa) {
    const left = winX + (winW - panelW) / 2;
    const minL = wa.x + EDGE;
    const maxL = wa.x + wa.width - EDGE - panelW;
    if (maxL < minL) return Math.round(minL - left);
    if (left < minL) return Math.round(minL - left);
    if (left > maxL) return Math.round(maxL - left);
    return 0;
  }

  const api = { petXRange, floorY, clampY, displayAt, panelShift };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Geometry = api;
})(typeof window !== 'undefined' ? window : globalThis);
