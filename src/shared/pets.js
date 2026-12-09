// 펫 보관함: 여러 펫의 이름·방향·꾸미기 정보를 다룬다 (그림 파일은 메인 쪽이 보관)
(function (root) {
  const MAX = 8;
  const ID = /^p[0-9a-z]{1,12}$/;
  const validId = (id) => typeof id === 'string' && ID.test(id);
  const newId = (rng = Math.random) => `p${Date.now().toString(36).slice(-6)}${Math.floor(rng() * 1296).toString(36)}`;

  function cleanPet(p, fallbackId) {
    const o = p && typeof p === 'object' ? p : {};
    return {
      id: validId(o.id) ? o.id : fallbackId,
      name: typeof o.name === 'string' ? o.name.trim().slice(0, 12) : '',
      face: ['left', 'front', 'right'].includes(o.face) ? o.face : 'front',
      look: o.look && typeof o.look === 'object' ? o.look : null,
      thumb: typeof o.thumb === 'string' && o.thumb.startsWith('data:image/') && o.thumb.length < 60000 ? o.thumb : '',
    };
  }

  // 항상 한 마리 이상, 같은 id 없음, 최대 8마리. current가 목록에 없으면 첫 번째
  function normalize(list, current) {
    const out = [];
    for (const p of Array.isArray(list) ? list : []) {
      const c = cleanPet(p, null);
      if (c.id && !out.some((x) => x.id === c.id) && out.length < MAX) out.push(c);
    }
    if (!out.length) out.push(cleanPet({}, 'p1'));
    return { pets: out, current: out.some((p) => p.id === current) ? current : out[0].id };
  }
  const canAdd = (pets) => pets.length < MAX;
  function remove(pets, current, id) {
    if (pets.length <= 1 || !pets.some((p) => p.id === id)) return { pets, current };
    const rest = pets.filter((p) => p.id !== id);
    return { pets: rest, current: current === id ? rest[0].id : current };
  }

  const api = { MAX, validId, newId, cleanPet, normalize, canAdd, remove };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Pets = api;
})(typeof window !== 'undefined' ? window : globalThis);
