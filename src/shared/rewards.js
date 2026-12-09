// 집중해서 모으는 꾸미기: 누적 집중 시간(분)에 따라 하나씩 열린다
(function (root) {
  const ITEMS = [
    { id: 'ribbon', icon: '🎀', min: 25 },
    { id: 'hat', icon: '🎩', min: 60 },
    { id: 'flower', icon: '🌸', min: 120 },
    { id: 'cap', icon: '🧢', min: 240 },
    { id: 'glasses', icon: '🕶️', min: 400 },
    { id: 'headphones', icon: '🎧', min: 600 },
    { id: 'crown', icon: '👑', min: 900 },
    { id: 'star', icon: '🌟', min: 1500 },
  ];
  const DEFAULT_LOOK = { acc: null, x: 50, y: 6, s: 1 };
  const mins = (sec) => Math.floor(Math.max(0, Number(sec) || 0) / 60);
  const byId = (id) => ITEMS.find((i) => i.id === id) || null;

  const unlocked = (totalSec) => ITEMS.filter((i) => mins(totalSec) >= i.min);
  const isUnlocked = (id, totalSec) => unlocked(totalSec).some((i) => i.id === id);
  function next(totalSec) {
    const item = ITEMS.find((i) => mins(totalSec) < i.min);
    return item ? { item, leftMin: item.min - mins(totalSec) } : null;
  }
  // 이번에 새로 열린 것들
  const newly = (beforeSec, afterSec) => ITEMS.filter((i) => mins(beforeSec) < i.min && mins(afterSec) >= i.min);

  // 저장된 꾸미기 설정을 안전하게 읽는다. 아직 안 열린 것은 벗긴다
  function cleanLook(look, totalSec) {
    const l = look && typeof look === 'object' ? look : {};
    const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);
    const acc = byId(l.acc) && (totalSec === undefined || isUnlocked(l.acc, totalSec)) ? l.acc : null;
    return { acc, x: num(l.x, 0, 100, DEFAULT_LOOK.x), y: num(l.y, -15, 100, DEFAULT_LOOK.y), s: [0.7, 1, 1.4].includes(Number(l.s)) ? Number(l.s) : 1 };
  }

  const api = { ITEMS, DEFAULT_LOOK, byId, unlocked, isUnlocked, next, newly, cleanLook };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rewards = api;
})(typeof window !== 'undefined' ? window : globalThis);
