const test = require('node:test');
const assert = require('node:assert');
const { THEMES, contrast } = require('../src/shared/themes.js');

test('네 가지 화면 느낌 모두 글자가 잘 보인다 (대비 4.5:1 이상)', () => {
  for (const [name, th] of Object.entries(THEMES)) {
    const pairs = [['ink', 'bg'], ['ink', 'bg2'], ['ink2', 'bg'], ['ink2', 'bg2'], ['onAccent', 'accent'], ['strong', 'bg'], ['onOk', 'ok'], ['danger', 'bg']];
    for (const [fg, bg] of pairs) {
      const c = contrast(th[fg], th[bg]);
      assert.ok(c >= 4.5, `${name}: ${fg} on ${bg} = ${c.toFixed(2)}`);
    }
  }
});
