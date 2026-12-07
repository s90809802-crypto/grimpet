// 고른 그림을 펫용으로 다듬는다: 크기 맞추기 → (배경 지우기) → 여백 자르기 → (하얀 테두리)
// 그림 속 색은 한 점도 바꾸지 않는다.
const IC = window.ImageCore;

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('img.errOpen'));
    img.src = url;
  });
}

// options: removeBg(true면 배경 지움), tol(지우는 세기 10~110), outline(테두리 두께 px, 0이면 없음)
export async function prepareImage(dataUrl, { maxSide = 640, removeBg = true, tol = 40, outline = 12 } = {}) {
  const img = await loadImage(dataUrl);
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const orig = g.getImageData(0, 0, w, h).data;
  let px = orig;
  if (removeBg) {
    if (!IC.hasTransparency(px)) px = IC.removeBackground(px, w, h, tol);
    // 선 안쪽이 배경과 함께 지워졌으면 원래 색으로 되살린다
    px = IC.fillHoles(px, w, h, Math.max(3, Math.round(Math.max(w, h) / 90)), orig);
  }
  const box = IC.alphaBounds(px, w, h);
  if (!box) throw new Error('img.errEmpty');

  const pad = outline > 0 ? outline + 4 : 2;
  const ow = box.w + pad * 2, oh = box.h + pad * 2;
  const crop = new Uint8ClampedArray(ow * oh * 4);
  for (let y = 0; y < box.h; y++) {
    const si = ((box.y + y) * w + box.x) * 4;
    crop.set(px.subarray(si, si + box.w * 4), ((y + pad) * ow + pad) * 4);
  }
  let out = crop;
  if (outline > 0) {
    const mask = IC.dilateAlpha(crop, ow, oh, outline);
    out = new Uint8ClampedArray(ow * oh * 4);
    for (let p = 0; p < ow * oh; p++) {
      const i = p * 4;
      const a = crop[i + 3] / 255;
      if (!mask[p] && a === 0) continue;
      out[i] = Math.round(crop[i] * a + 255 * (1 - a));
      out[i + 1] = Math.round(crop[i + 1] * a + 255 * (1 - a));
      out[i + 2] = Math.round(crop[i + 2] * a + 255 * (1 - a));
      out[i + 3] = 255;
    }
  }
  const oc = document.createElement('canvas');
  oc.width = ow; oc.height = oh;
  oc.getContext('2d').putImageData(new ImageData(out, ow, oh), 0, 0);
  return oc.toDataURL('image/png');
}
