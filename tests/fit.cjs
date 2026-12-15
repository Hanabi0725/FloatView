const {app,BrowserWindow}=require('electron')
const path=require('path'),fs=require('fs')
fs.mkdirSync(path.join(__dirname,'profile'),{recursive:true})
app.setPath('userData',path.join(__dirname,'profile'))
const log=x=>fs.appendFileSync(path.join(__dirname,'profile','fit.log'),JSON.stringify(x)+'\n')
process.on('unhandledRejection',e=>{log(String(e));app.exit(1)})
require('../src/main')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
app.whenReady().then(async()=>{
 const w=BrowserWindow.getAllWindows()[0],p=w.contentView.children[0].webContents
 setTimeout(()=>app.exit(),10000);w.show()
 await wait(900)
 await p.loadURL('data:text/html,<div style="isolation:isolate;height:1800px;transform:translateX(0)"><div class="bpx-player-container"><video style="width:400px;height:260px" muted></video><span id=caption>字幕</span></div></div><header style="position:fixed;inset:0 0 auto;height:64px;background:white;z-index:2147483647">导航栏</header>')
 await p.executeJavaScript("const v=document.querySelector('video');const c=document.createElement('canvas');c.width=1920;c.height=1080;v.srcObject=c.captureStream(10);setInterval(()=>{const ctx=c.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,1920,1080)},80);v.play()",true)
 for(let i=0;i<3;i++){
   if(i)await w.webContents.executeJavaScript('browser.send("mode")')
   await wait(650)
   if(i===1)await p.executeJavaScript("document.body.append(document.querySelector('header').cloneNode(true))")
   const check=await p.executeJavaScript("[...document.querySelectorAll('header,#caption')].map(n=>getComputedStyle(n).opacity)")
   log(check)
   if(check.some((opacity,j)=>opacity!==(i===1&&j>0?'0':'1')))throw Error('header visibility')
   log([w.getBounds(),await p.executeJavaScript('[v.videoWidth,v.videoHeight,v.paused,innerWidth,innerHeight,v.getBoundingClientRect().toJSON(),document.documentElement.clientWidth]')])
   if(i===1){const img=await p.capturePage();fs.writeFileSync(path.join(__dirname,'profile','fit.png'),img.toPNG())}
 }
 w.close()
})
