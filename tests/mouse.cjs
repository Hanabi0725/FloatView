const {app,BrowserWindow,globalShortcut,ipcMain}=require('electron')
const path=require('path'),fs=require('fs')
fs.mkdirSync(path.join(__dirname,'profile'),{recursive:true})
app.setPath('userData',path.join(__dirname,'profile'))
globalShortcut.register=()=>true
require('../src/main')
app.whenReady().then(()=>{
 const w=BrowserWindow.getAllWindows()[0]
 w.setBounds({x:300,y:250,width:511,height:350})
 w.show();w.focus()
 const log=(...a)=>fs.appendFileSync(path.join(__dirname,'profile','mouse.log'),JSON.stringify(a)+'\n')
 w.webContents.on('console-message',e=>log(e.message))
 w.webContents.on('did-finish-load',()=>w.webContents.executeJavaScript("document.addEventListener('pointerdown',e=>console.log([e.clientX,e.clientY,e.target.tagName,e.isPrimary].join(',')),true)"))
 ipcMain.on('action',(_,k,v)=>log(k,v,w.getBounds()))
 fs.writeFileSync(path.join(__dirname,'profile','hwnd'),String(w.getNativeWindowHandle().readUInt32LE()))
 setTimeout(()=>w.close(),12000)
})
