// 백업 파일(.grimpet) 만들기와 읽기. 읽을 때는 모양이 맞는지 꼼꼼히 확인한다.
(function (root) {
  const KIND = 'grimpet-backup';
  const VERSION = 1;
  const B64 = /^[A-Za-z0-9+/]*={0,2}$/;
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

  function pack({ appVersion, settings, local, images, sounds }) {
    return { kind: KIND, version: VERSION, appVersion: String(appVersion || ''), createdAt: new Date().toISOString(),
      settings: isObj(settings) ? settings : {}, local: strings(local),
      images: files(images, /^[a-z0-9]{1,12}\.png$/), sounds: files(sounds, /^s[0-9a-z]{4,30}\.[a-z0-9]{2,5}$/) };
  }

  // 그림펫 백업이 아니면 null
  function unpack(data) {
    if (!isObj(data) || data.kind !== KIND || !Number.isInteger(data.version) || data.version < 1 || data.version > VERSION) return null;
    return { settings: isObj(data.settings) ? data.settings : {}, local: strings(data.local),
      images: files(data.images, /^[a-z0-9]{1,12}\.png$/), sounds: files(data.sounds, /^s[0-9a-z]{4,30}\.[a-z0-9]{2,5}$/) };
  }

  const api = { KIND, VERSION, pack, unpack };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Backup = api;
})(typeof window !== 'undefined' ? window : globalThis);
