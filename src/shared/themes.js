// 화면 느낌 네 가지. 색은 여기 한 곳에서만 정하고, 글자 대비는 자동 점검으로 확인한다.
(function (root) {
  const THEMES = {
    cream: { bg: '#fffaf1', bg2: '#f3e9db', line: '#e3cfb5', ink: '#4a382c', ink2: '#77604f', accent: '#26335c', onAccent: '#fffaf1', strong: '#26335c', ok: '#2e6b3e', onOk: '#ffffff', danger: '#a3261e', radius: '18px', shadow: 'rgba(38, 51, 92, 0.22)' },
    pastel: { bg: '#fff7fa', bg2: '#fde6ee', line: '#f5c6d6', ink: '#5a2a3c', ink2: '#8a4a62', accent: '#bf3d69', onAccent: '#ffffff', strong: '#b0345d', ok: '#0f6e56', onOk: '#ffffff', danger: '#a32d2d', radius: '24px', shadow: 'rgba(191, 61, 105, 0.2)' },
    mono: { bg: '#ffffff', bg2: '#f1f1f1', line: '#d9d9d9', ink: '#1f1f1f', ink2: '#5e5e5e', accent: '#1f1f1f', onAccent: '#ffffff', strong: '#1f1f1f', ok: '#1b6e3c', onOk: '#ffffff', danger: '#b3261e', radius: '10px', shadow: 'rgba(0, 0, 0, 0.2)' },
    night: { bg: '#26305a', bg2: '#333e73', line: '#4a568f', ink: '#f3f0e6', ink2: '#c3cbe8', accent: '#f5d06b', onAccent: '#232b52', strong: '#f5d06b', ok: '#8fe0b0', onOk: '#1d2547', danger: '#ffb0a8', radius: '16px', shadow: 'rgba(0, 0, 0, 0.4)' },
  };
  const NAMES = Object.keys(THEMES);

  function lum(hex) {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }
  function contrast(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }

  // 화면 쪽에서 CSS 변수로 넣는다
  function apply(el, name) {
    const th = THEMES[name] || THEMES.cream;
    for (const [k, v] of Object.entries(th)) el.style.setProperty(`--${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, v);
    el.dataset.theme = THEMES[name] ? name : 'cream';
  }

  const api = { THEMES, NAMES, contrast, apply };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Themes = api;
})(typeof window !== 'undefined' ? window : globalThis);
