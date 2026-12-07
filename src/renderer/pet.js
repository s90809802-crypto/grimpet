// 펫 그리기: 넣은 그림을 아크릴 스탠드처럼 세워서 움직인다.
// 그림은 <img> 그대로 보여 주므로 색이 한 점도 바뀌지 않고, 그래픽 가속이 없는 컴퓨터에서도 똑같이 보인다.
export const IMAGE_STATES = ['base', 'walk1', 'walk2', 'study', 'sleep', 'happy'];
export const HEIGHTS = { xs: 92, small: 122, medium: 156, large: 196 };
const CSS_POSES = ['idle', 'study', 'rest', 'sleep']; // 이 동작들은 CSS 애니메이션이 맡아서 전기를 거의 안 쓴다

export function createPet(root) {
  root.innerHTML = '<div class="pet-shadow"></div><div class="pet-base"></div><div class="pet-holder"><div class="pet-placeholder"><b>＋</b><span></span></div></div>';
  const holder = root.querySelector('.pet-holder');
  const placeholder = root.querySelector('.pet-placeholder');
  const imgs = {};
  let h = HEIGHTS.small;
  let facing = 0;        // -1 왼쪽으로 걷는 중, 1 오른쪽, 0 멈춤
  let face = 'front';    // 그림이 보는 쪽: left / front / right
  let shown = null;
  let poseClass = '';

  function layout() {
    root.style.setProperty('--pet-h', `${h}px`);
    for (const img of Object.values(imgs)) {
      const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
      const maxW = h * 1.5;
      const height = ratio * h > maxW ? maxW / ratio : h; // 옆으로 긴 그림은 너비에 맞춘다
      img.style.height = `${Math.round(height)}px`;
    }
  }

  async function setImages(urls) {
    for (const k of Object.keys(imgs)) { imgs[k].remove(); delete imgs[k]; }
    shown = null;
    for (const k of IMAGE_STATES) {
      if (!urls || !urls[k]) continue;
      const img = new Image();
      img.draggable = false;
      img.alt = '';
      img.src = urls[k];
      try { await img.decode(); } catch { continue; } // 깨진 그림은 건너뛴다
      img.hidden = true;
      imgs[k] = img;
      holder.append(img);
    }
    placeholder.hidden = !!imgs.base;
    root.classList.toggle('empty', !imgs.base);
    layout();
    show('base');
  }

  function show(state) {
    const key = imgs[state] ? state : 'base';
    if (key === shown) return;
    shown = key;
    for (const [k, img] of Object.entries(imgs)) img.hidden = k !== key;
  }

  function frameFor(action, t) {
    if (action === 'walk' || action === 'drag') {
      const a = imgs.walk1 ? 'walk1' : 'base';
      const b = imgs.walk2 ? 'walk2' : imgs.walk1 ? 'base' : 'base';
      return Math.floor(t / 0.24) % 2 === 0 ? a : b;
    }
    if (action === 'study' || action === 'rest') return 'study';
    if (action === 'sleep') return 'sleep';
    if (action === 'happy' || action === 'celebrate') return 'happy';
    return 'base';
  }

  // 반환값: 매 프레임 다시 불러야 하면 true (CSS가 맡는 동작이면 false)
  function setPose(action, t) {
    show(frameFor(action, t));
    const cls = CSS_POSES.includes(action) ? `pose-${action}` : '';
    if (cls !== poseClass) {
      if (poseClass) holder.classList.remove(poseClass);
      if (cls) holder.classList.add(cls);
      poseClass = cls;
      if (cls) holder.style.transform = '';
    }
    if (cls) return false;
    let y = 0, rz = 0, sx = 1, sy = 1;
    switch (action) {
      case 'walk': { const w = t * 7; y = Math.abs(Math.sin(w)) * h * 0.045; rz = Math.sin(w) * 0.08; break; }
      case 'drag': rz = Math.sin(t * 9) * 0.1; break;
      case 'look': rz = Math.sin(t * 5) * 0.12; break;
      case 'happy': { const s = Math.abs(Math.sin(t * 9)); y = s * h * 0.07; sx = 1 + (1 - s) * 0.08; sy = 1 - (1 - s) * 0.08; break; }
      case 'celebrate': y = Math.abs(Math.sin(t * 6)) * h * 0.13; sx = Math.cos(t * 6); break;
      case 'fall': sy = 1.04; sx = 0.97; break;
      case 'land': { const s = Math.min(1, t * 6); sx = 1.12 - 0.12 * s; sy = 0.86 + 0.14 * s; break; }
      default: break;
    }
    if (action === 'walk' && ((face === 'right' && facing < 0) || (face === 'left' && facing > 0))) sx *= -1;
    holder.style.transform = `translateY(${(-y).toFixed(1)}px) rotate(${rz.toFixed(3)}rad) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    return true;
  }

  // 클릭·쓰다듬기 판정에 쓰는 사각형 (창 안 좌표)
  function rect() {
    const el = imgs[shown] || placeholder;
    const r = el.getBoundingClientRect();
    const pad = Math.min(6, r.width * 0.05);
    return { left: r.left + pad, top: r.top + pad, right: r.right - pad, bottom: r.bottom - pad };
  }

  return {
    setImages, setPose, rect,
    setFacing(dir) { facing = dir; },
    setFace(v) { face = ['left', 'front', 'right'].includes(v) ? v : 'front'; },
    setSize(key) { h = HEIGHTS[key] || HEIGHTS.small; layout(); },
    setPlaceholderText(text) { placeholder.querySelector('span').textContent = text; },
    get hasImage() { return !!imgs.base; },
    get has() { return Object.keys(imgs); },
    get height() { return h; },
  };
}
