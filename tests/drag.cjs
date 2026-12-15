const {app,BrowserWindow,screen,globalShortcut}=require('electron')
const path=require('path'),fs=require('fs')
fs.mkdirSync(path.join(__dirname,'profile'),{recursive:true})
app.setPath('userData',path.join(__dirname,'profile'))
globalShortcut.register=()=>true
require('../src/main')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
app.whenReady().then(async()=>{
  const w=BrowserWindow.getAllWindows()[0]
  w.show()
  await wait(1100)
  const events=[];require('electron').ipcMain.on('action',(_,key)=>events.push(key));w.on('blur',()=>events.push('blur'))
  const a=screen.getPrimaryDisplay().workArea
  const out=[a,w.getBounds()]
  const send=(type,x)=>w.webContents.sendInputEvent({type,x,y:20,button:'left',clickCount:1,modifiers:['leftButtonDown']})
  send('mouseDown',15)
  await wait(100)
  for(const [x,y] of [[a.x,a.y],[a.x+a.width-1,a.y+a.height-1],[a.x+400,a.y+300]]){
    screen.getCursorScreenPoint=()=>({x,y})
    await w.webContents.executeJavaScript('browser.send("startDrag",{x:15,y:20});browser.send("endDrag")')
    await wait(200)
    out.push(w.getBounds())
  }
  send('mouseUp',25)
  fs.writeFileSync(path.join(__dirname,'profile','drag.json'),JSON.stringify([out,events]))
  w.close()
})
