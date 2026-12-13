const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('zbPw', {
  submit: pw => ipcRenderer.send('zb:pw:submit', pw),
  cancel: () => ipcRenderer.send('zb:pw:cancel')
});
