// 집중 시간 기록 (날짜별 초). 이 컴퓨터에만 저장한다.
(function (root) {
  const KEEP_DAYS = 90;
  const pad = (n) => String(n).padStart(2, '0');
  const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const shift = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  function clean(log) {
    const out = {};
    if (log && typeof log === 'object') {
      for (const [k, v] of Object.entries(log)) if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(v) && v > 0) out[k] = Math.floor(v);
    }
    return out;
  }
  function addFocus(log, date, seconds) {
    const out = clean(log);
    if (seconds > 0) out[key(date)] = (out[key(date)] || 0) + Math.floor(seconds);
    const oldest = key(shift(date, -KEEP_DAYS));
    for (const k of Object.keys(out)) if (k < oldest) delete out[k];
    return out;
  }
  const todaySeconds = (log, date) => clean(log)[key(date)] || 0;
  function weekSeconds(log, date) {
    const c = clean(log);
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += c[key(shift(date, -i))] || 0;
    return sum;
  }
  // 하루 10분 이상 집중한 날이 며칠 이어졌는지 (오늘 아직 안 했으면 어제까지)
  function streak(log, date, minSeconds = 600) {
    const c = clean(log);
    const ok = (d) => (c[key(d)] || 0) >= minSeconds;
    let d = ok(date) ? date : shift(date, -1);
    let n = 0;
    while (ok(d)) { n++; d = shift(d, -1); }
    return n;
  }
  // 분 단위 표기용: { h, m }
  function hm(seconds) { const m = Math.floor(seconds / 60); return { h: Math.floor(m / 60), m: m % 60 }; }

  const api = { addFocus, todaySeconds, weekSeconds, streak, hm, clean };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Stats = api;
})(typeof window !== 'undefined' ? window : globalThis);
