// 백업 파일(.grimpet) 만들기와 읽기. 읽을 때는 모양이 맞는지 꼼꼼히 확인한다.
(function (root) {
  const KIND = 'grimpet-backup';
  const VERSION = 1;
  const B64 = /^[A-Za-z0-9+/]*={0,2}$/;
  const IMG = /^[a-z0-9]{1,12}\.(png|gif)$/;                       // 지금 펫의 그림
  const SND = /^s[0-9a-z]{4,30}\.[a-z0-9]{2,5}$/;
  const PET = /^p[0-9a-z]{1,12}\/[a-z0-9]{1,12}\.(png|gif)$/;     // 보관함의 펫 그림 (펫id/파일)
  const PET_KIND = 'grimpet-pet';
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

  function files(obj, okName) {
    const out = {};
    if (!isObj(obj)) return out;
    for (const [name, b64] of Object.entries(obj)) {
      if (typeof name === 'string' && okName.test(name) && typeof b64 === 'string' && B64.test(b64)) out[name] = b64;
    }
    return out;
  }
  // local: 화면 쪽 저장 내용 (글자 → 글자)
  function strings(obj) {
    const out = {};
    if (!isObj(obj)) return out;
    for (const [k, v] of Object.entries(obj)) if (typeof v === 'string' && k.length <= 60 && v.length <= 2e6) out[k] = v;
    return out;
  }

  function pack({ appVersion, settings, local, images, sounds, pets }) {
    return { kind: KIND, version: VERSION, appVersion: String(appVersion || ''), createdAt: new Date().toISOString(),
      settings: isObj(settings) ? settings : {}, local: strings(local),
      images: files(images, IMG), sounds: files(sounds, SND), pets: files(pets, PET) };
  }

  // 그림펫 백업이 아니면 null
  function unpack(data) {
    if (!isObj(data) || data.kind !== KIND || !Number.isInteger(data.version) || data.version < 1 || data.version > VERSION) return null;
    return { settings: isObj(data.settings) ? data.settings : {}, local: strings(data.local),
      images: files(data.images, IMG), sounds: files(data.sounds, SND), pets: files(data.pets, PET) };
  }

  // 펫 한 마리를 나눠 주는 파일
  function packPet({ name, face, look, images }) {
    return { kind: PET_KIND, version: 1, name: String(name || '').slice(0, 12), face: ['left', 'front', 'right'].includes(face) ? face : 'front',
      look: isObj(look) ? look : null, images: files(images, IMG) };
  }
  function unpackPet(data) {
    if (!isObj(data) || data.kind !== PET_KIND || data.version !== 1) return null;
    const images = files(data.images, IMG);
    if (!images['base.png'] && !images['base.gif']) return null; // 기본 그림이 없으면 펫이 아니다
    return { name: typeof data.name === 'string' ? data.name.slice(0, 12) : '', face: ['left', 'front', 'right'].includes(data.face) ? data.face : 'front', look: isObj(data.look) ? data.look : null, images };
  }

  const api = { KIND, PET_KIND, VERSION, pack, unpack, packPet, unpackPet };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Backup = api;
})(typeof window !== 'undefined' ? window : globalThis);
