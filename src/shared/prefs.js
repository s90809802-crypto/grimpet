// 사용자 설정 관련 순수 함수: D-day, 말풍선 빈도, 조용한 시간, 내 멘트, 설정 정리(판 올림)
(function (root) {
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const DAY = 86400000;
  const FREQ = { often: [5, 8], normal: [15, 20], rare: [40, 60] };
  const VERSION = 1;
  const DEFAULTS = {
    v: VERSION,
    freq: 'normal', dur: 6000, quiet: { on: false, from: 23, to: 7 },
    lines: [], lineSounds: {}, ownOnly: false,
    ddays: [], mainId: null,
    chime: true, sounds: [], snd: { on: true, vol: 0.5, quiet: true, focus: true },
    stay: false, face: 'front',
  };

  function bubbleDelayMs(freq, rng) {
    const [a, b] = FREQ[freq] || FREQ.normal;
    return Math.floor((a + rng() * (b - a)) * 60e3);
  }

  function validDate(iso) {
    if (!ISO.test(iso || '')) return false;
    const [y, m, d] = iso.split('-').map(Number);
    const t = new Date(y, m - 1, d);
    return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
  }
  function validDday(e) {
    return !!e && typeof e.name === 'string' && e.name.trim().length > 0 && validDate(e.date);
  }

  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function parseDay(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
  function daysUntil(date, iso) { return Math.round((parseDay(iso) - startOfDay(date)) / DAY); }
  const ddayLabel = (n) => (n > 0 ? `D-${n}` : n === 0 ? 'D-DAY' : `D+${-n}`);

  // 다가오는 순서(오늘 포함). 지난 것은 뒤에 최근 순으로
  function sortedDdays(date, ddays) {
    const list = (Array.isArray(ddays) ? ddays : []).filter(validDday)
      .map((e) => ({ id: e.id, name: e.name.trim(), date: e.date, days: daysUntil(date, e.date) }));
    const up = list.filter((e) => e.days >= 0).sort((a, b) => a.days - b.days);
    const past = list.filter((e) => e.days < 0).sort((a, b) => b.days - a.days);
    return [...up, ...past];
  }

  // 카드 맨 위 큰 D-day: 내가 고른 것 → 없으면 가장 가까운 다가오는 것 → 없으면 null
  function mainDday(date, ddays, chosenId) {
    const list = sortedDdays(date, ddays);
    return list.find((e) => chosenId && e.id === chosenId) || list.find((e) => e.days >= 0) || null;
  }

  function pickCustomLine(lines, rng, ownOnly = false) {
    const list = (lines || []).filter((l) => typeof l === 'string' && l.trim());
    if (!list.length) return null;
    if (!ownOnly && rng() >= 0.35) return null;
    return list[Math.floor(rng() * list.length) % list.length].trim();
  }

  function inQuietHours(date, quiet) {
    if (!quiet || !quiet.on) return false;
    const h = date.getHours() + date.getMinutes() / 60;
    const { from, to } = quiet;
    if (from === to) return false;
    return from < to ? h >= from && h < to : h >= from || h < to;
  }

  // 저장된 설정을 안전하게 읽는다: 모르는 값은 버리고 빠진 값은 기본값으로
  function normalizePrefs(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const hour = (v, d) => (Number.isInteger(v) && v >= 0 && v <= 23 ? v : d);
    const q = r.quiet && typeof r.quiet === 'object' ? r.quiet : {};
    const s = r.snd && typeof r.snd === 'object' ? r.snd : {};
    const lines = (Array.isArray(r.lines) ? r.lines : []).filter((l) => typeof l === 'string' && l.trim()).map((l) => l.trim().slice(0, 60)).slice(0, 40);
    const ddays = (Array.isArray(r.ddays) ? r.ddays : []).filter(validDday)
      .map((e, i) => ({ id: String(e.id || `d${i}`), name: e.name.trim().slice(0, 24), date: e.date })).slice(0, 30);
    const lineSounds = {};
    if (r.lineSounds && typeof r.lineSounds === 'object') {
      for (const l of lines) if (typeof r.lineSounds[l] === 'string') lineSounds[l] = r.lineSounds[l];
    }
    const vol = Number(s.vol);
    return {
      v: VERSION,
      freq: FREQ[r.freq] ? r.freq : DEFAULTS.freq,
      dur: [4000, 6000, 10000].includes(Number(r.dur)) ? Number(r.dur) : DEFAULTS.dur,
      quiet: { on: !!q.on, from: hour(q.from, 23), to: hour(q.to, 7) },
      lines, lineSounds, ownOnly: !!r.ownOnly,
      ddays, mainId: ddays.some((e) => e.id === r.mainId) ? r.mainId : null,
      chime: r.chime !== false,
      sounds: Array.isArray(r.sounds) ? r.sounds : [],
      snd: { on: s.on !== false, vol: Number.isFinite(vol) ? Math.min(1, Math.max(0, vol)) : DEFAULTS.snd.vol, quiet: s.quiet !== false, focus: s.focus !== false },
      stay: !!r.stay, face: ['left', 'front', 'right'].includes(r.face) ? r.face : 'front',
    };
  }

  const api = { FREQ, VERSION, DEFAULTS, bubbleDelayMs, validDate, validDday, dayKey, daysUntil, ddayLabel, sortedDdays, mainDday, pickCustomLine, inQuietHours, normalizePrefs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Prefs = api;
})(typeof window !== 'undefined' ? window : globalThis);
