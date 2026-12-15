const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('browser',{
  send:(key,arg)=>ipcRenderer.send('action',key,arg),
  listen:fn=>ipcRenderer.on('state',(_,data)=>fn(data)),
  address:fn=>ipcRenderer.on('address',()=>fn())
})
