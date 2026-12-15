const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('hq', {
  on: (ch, fn) => { if (['go', 'reload', 'home', 'back', 'helm-auth', 'fake-health', 'fake-demo', 'update', 'update-progress', 'palette'].includes(ch)) ipcRenderer.on(ch, (_e, a) => fn(a)) },
  notify: (title, body, go) => ipcRenderer.send('hq-notify', String(title), String(body || ''), String(go || '')),
  demo: body => ipcRenderer.invoke('hq-demo', JSON.parse(JSON.stringify(body))),
  update: { check: () => ipcRenderer.invoke('hq-update-check'), install: () => ipcRenderer.invoke('hq-update-install') },
  data: view => ipcRenderer.invoke('hq-data', view),
})
