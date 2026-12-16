// 날아가는 글자를 그리는 화면 전체 투명 창. 받는 것만 있다
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('overlay', {
  onShout: (cb) => ipcRenderer.on('overlay:shout', (_e, s) => cb(s)),
  onClear: (cb) => ipcRenderer.on('overlay:clear', () => cb()),
});
