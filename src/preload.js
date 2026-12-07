// 화면(렌더러)이 쓸 수 있는 기능을 정해진 통로로만 열어 준다
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pet', {
  init: () => ipcRenderer.invoke('pet:init'),
  ready: () => ipcRenderer.send('pet:ready'),
  moveTo: (x, y) => ipcRenderer.send('pet:move', x, y),
  setClickThrough: (ignore) => ipcRenderer.send('pet:click-through', ignore),
  focus: () => ipcRenderer.send('pet:focus'),
  set: (key, value) => ipcRenderer.send('pet:set', key, value),
  status: (s) => ipcRenderer.send('pet:status', s),
  menu: () => ipcRenderer.send('pet:menu'),
  hide: () => ipcRenderer.send('pet:hide'),
  snooze: (minutes) => ipcRenderer.send('pet:snooze', minutes),
  open: (what) => ipcRenderer.send('pet:open', what),
  log: (msg) => ipcRenderer.send('pet:log', msg),
  checkUpdate: () => ipcRenderer.invoke('pet:check-update'),
  pickImage: () => ipcRenderer.invoke('pet:pick-image'),
  saveImage: (state, dataUrl) => ipcRenderer.invoke('pet:save-image', state, dataUrl),
  clearImage: (state) => ipcRenderer.invoke('pet:clear-image', state),
  pickSounds: () => ipcRenderer.invoke('pet:pick-sounds'),
  loadSound: (id, ext) => ipcRenderer.invoke('pet:load-sound', id, ext),
  deleteSound: (id, ext) => ipcRenderer.invoke('pet:delete-sound', id, ext),
  exportBackup: (local) => ipcRenderer.invoke('pet:export', local),
  importBackup: () => ipcRenderer.invoke('pet:import'),
  reset: () => ipcRenderer.invoke('pet:reset'),
  onState: (cb) => ipcRenderer.on('pet:state', (_e, s) => cb(s)),
  onCommand: (cb) => ipcRenderer.on('pet:command', (_e, name, arg) => cb(name, arg)),
});
