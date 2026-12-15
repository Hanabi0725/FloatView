const {app,BrowserWindow,WebContentsView,Tray,Menu,globalShortcut,screen,ipcMain,dialog}=require('electron')
const fs=require('fs'), path=require('path')
app.commandLine.appendSwitch('disable-direct-composition')
const file=path.join(app.getPath('userData'),'window.json')
let saved={}
try {saved=JSON.parse(fs.readFileSync(file,'utf8'))||{}} catch {}
let win,view,page,tray,timer,fade,inside,immersive=false,settings=false,pinned=true
let alpha=Math.max(5,Math.min(90,Number(saved.alpha)||30))
let url='',error=''
const icon=path.join(__dirname,'../assets/icon.ico')
function valid(s){
  try {return ['https:','http:'].includes(new URL(s).protocol)} catch{return false}
}
function navigate(s){
  s=s.trim()
  if(!s)return
  if(!valid(s)) s=/^(localhost|\[[\da-f:]+\]|[^\s/:]+\.[^\s/:]+)([:/?#]|$)/i.test(s)&&valid('https://'+s)?
    (/^(localhost|127\.0\.0\.1)(?:[:/]|$)/.test(s)?'http://':'https://')+s:
    'https://www.bing.com/search?q='+encodeURIComponent(s)
  url=s
  error=''
  sync()
  page.loadURL(s).catch(()=>{})
}
function sync(){
  if(!win||win.isDestroyed()||!page||page.isDestroyed())return
  const h=page.navigationHistory
  win.webContents.send('state',{url,error,pinned,alpha,settings,shortcuts,defaults,notice,back:h.canGoBack(),next:h.canGoForward(),loading:page.isLoading()})
}
function layout(){
  const [width,height]=win.getContentSize()
  view.setVisible(!settings)
  const y=immersive?0:44
  view.setBounds({x:0,y,width,height:Math.max(1,height-y)})
}
function track(){
  const p=screen.getCursorScreenPoint(), b=win.getBounds()
  const over=p.x>=b.x&&p.y>=b.y&&p.x<b.x+b.width&&p.y<b.y+b.height
  if(over===inside)return
  inside=over
  clearInterval(fade)
  const start=Date.now(),from=win.getOpacity(),to=over?alpha/100:1
  if(from===to)return
  fade=setInterval(()=>{
    const t=Math.min(1,(Date.now()-start)/150)
    win.setOpacity(from+(to-from)*t*t*(3-2*t))
    if(t===1)clearInterval(fade)
  },15)
}
let orderTimer
function restoreOrder(){
  clearTimeout(orderTimer)
  const raise=()=>{
    if(pinned&&!win.isDestroyed()&&win.isVisible()&&!win.isMinimized())win.moveTop()
  }
  raise()
  // Windows can raise the taskbar asynchronously after focus changes.
  orderTimer=setTimeout(raise,220)
}
// Run in an isolated world. Keep the player subtree intact for captions and comments.
function fitDocument(enable){
  const old=globalThis.floatViewCleanup
  if(!enable){old?.();return}
  if(old?.player?.isConnected&&old.media?.isConnected&&old.player.contains(old.media))return old.media.videoWidth/old.media.videoHeight
  old?.()
  const videos=[...document.querySelectorAll('video')].filter(v=>{
    const r=v.getBoundingClientRect()
    return v.videoWidth&&v.videoHeight&&r.width>=160&&r.height>=90&&
      r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth
  })
  const score=v=>(v.paused?0:1e9)+v.clientWidth*v.clientHeight
  const v=videos.sort((a,b)=>score(b)-score(a))[0]
  if(!v)return
  const root=v.closest('.bpx-player-container,.bilibili-player,video-js,.html5-video-player')||v
  const marks=[]
  function mark(node,name){node.setAttribute(name,'');marks.push([node,name])}
  for(let n=root.parentElement;n;n=n.parentElement)mark(n,'data-fv-ancestor')
  mark(root,'data-fv-player')
  mark(v,'data-fv-media')
  const scroll=[scrollX,scrollY]
  const style=new CSSStyleSheet()
  style.replaceSync(`
    /* Hide sibling stacking contexts, including sticky headers added after entry. */
    [data-fv-ancestor] > :not([data-fv-ancestor],[data-fv-player]){
      opacity:0!important;pointer-events:none!important;transition:none!important
    }
    [data-fv-ancestor]::before,[data-fv-ancestor]::after{display:none!important}

    html,body{overflow:hidden!important;scrollbar-width:none!important}
    [data-fv-ancestor]{transform:none!important;filter:none!important;perspective:none!important;contain:none!important;will-change:auto!important;clip-path:none!important;overflow:visible!important;z-index:auto!important}
    html[data-fv-ancestor],body[data-fv-ancestor]{overflow:hidden!important}
    [data-fv-player],[data-fv-media]{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;transform:none!important;box-sizing:border-box!important}
    [data-fv-player]{z-index:2147483647!important}
    [data-fv-player] .bpx-player-video-area,[data-fv-player] .bpx-player-video-wrap{inset:0!important;width:100%!important;height:100%!important;transform:none!important}
    [data-fv-media]{object-fit:contain!important;object-position:center!important}
  `)
  document.adoptedStyleSheets.push(style)
  globalThis.floatViewCleanup=()=>{
    document.adoptedStyleSheets=document.adoptedStyleSheets.filter(sheet=>sheet!==style)
    for(const [n,name] of marks)n.removeAttribute(name)
    window.scrollTo({left:scroll[0],top:scroll[1],behavior:'instant'})
    delete globalThis.floatViewCleanup
  }
  Object.assign(globalThis.floatViewCleanup,{player:root,media:v})
  return v.videoWidth/v.videoHeight
}
let originalBounds,fitVersion=0
function fitMedia(){
  const version=++fitVersion
  if(!immersive&&originalBounds){
    const previous=originalBounds
    originalBounds=null
    win.setMinimumSize(360,210)
    win.setBounds(previous)
    layout()
  }
  page.executeJavaScriptInIsolatedWorld(1001,[{code:'('+fitDocument.toString()+')('+immersive+')'}]).then(ratio=>{
    if(version!==fitVersion||!immersive||!ratio||win.isDestroyed()||win.isMaximized()||win.isFullScreen())return
    originalBounds??={...preferredSize}
    const b=originalBounds,area=screen.getDisplayMatching(b).bounds
    const width=Math.round(Math.min(b.width,area.height*ratio))
    const height=Math.round(width/ratio)
    if(width<120||height<90)return
    const x=b.x+Math.round((b.width-width)/2)
    const bottom=b.y+b.height
    const y=Math.max(area.y,Math.min(area.y+area.height-height,
      bottom>=area.y+area.height-5?bottom-height:b.y))
    win.setMinimumSize(120,90)
    win.setBounds({x,y,width,height})
    layout()
    restoreOrder()
  }).catch(()=>{})
}
function mode(){
  stopDrag(); immersive=!immersive
  settings=false
  clearInterval(timer)
  clearInterval(fade)
  win.setIgnoreMouseEvents(immersive)
  win.setFocusable(!immersive)
  restoreOrder()
  layout()
  fitMedia()
  if(immersive){
    inside=undefined
    track()
    timer=setInterval(track,25)
  }else win.setOpacity(1)
  sync()
  menu()
}
function show(){
  if(win.isMinimized())win.restore()
  win.showInactive()
  restoreOrder()
  menu()
}
function menu(){
  tray.setContextMenu(Menu.buildFromTemplate([
    {label:win.isVisible()&&!win.isMinimized()?'隐藏窗口':'显示窗口',click:actions.hide},
    {label:'视频播放 / 暂停',click:toggleVideo},
    {label:'沉浸模式',type:'checkbox',checked:immersive,click:mode},
    {label:'始终置顶',type:'checkbox',checked:pinned,click:actions.pin},
    {label:'恢复普通浏览',click:()=>{if(immersive)mode();show();win.focus()}},
    {type:'separator'},{label:'退出',click:()=>app.quit()}
  ]))
}
let drag=null,preferredSize,dragTimer
function stopDrag(){
  clearInterval(dragTimer)
  drag=null
}
function moveDrag(){
  if(!drag||immersive||!win.isVisible())return
  const p=screen.getCursorScreenPoint()
  const area=screen.getDisplayNearestPoint(p).bounds
  const width=Math.min(area.width,drag.width),height=Math.min(area.height,drag.height)
  const x=Math.max(area.x,Math.min(p.x-drag.x,area.x+area.width-width))
  const y=Math.max(area.y,Math.min(p.y-drag.y,area.y+area.height-height))
  if(x===drag.left&&y===drag.top)return
  drag.left=x
  drag.top=y
  win.setBounds({x,y,width,height})
  Object.assign(preferredSize,{x,y})
}
const defaults={video:'`',mode:'0',pin:'Alt+Shift+T',hide:'Alt+Shift+H'}
let shortcuts={...defaults},notice=''
const names=Object.keys(defaults)
const validKeys=k=>names.every(n=>typeof k?.[n]==='string'&&/^(?:(Ctrl\+Alt|Ctrl\+Shift|Alt\+Shift|Ctrl|Alt|Shift|Ctrl\+Alt\+Shift)\+)?([`A-Z0-9]|F([1-9]|1[0-2])|Space|Left|Right|Up|Down)$/.test(k[n]))
function register(key){
  if(globalShortcut.isRegistered(key))return true
  try{return globalShortcut.register(key,()=>{
    const name=names.find(n=>shortcuts[n]===key)
    if(name)actions[name]()
  })}catch{return false}
}
function installKeys(next,startup=false){
  const keys=names.map(n=>next?.[n])
  if(!validKeys(next)||new Set(keys).size!==names.length){
    notice='请为每个功能选择不同的快捷键'
    return sync()
  }
  const added=[],failed=[]
  for(const key of keys){
    if(globalShortcut.isRegistered(key))continue
    if(register(key))added.push(key)
    else failed.push(key)
  }
  notice=failed.length?'快捷键被占用或不可用 '+failed.join('、'):''
  if(!startup&&!notice){
    try{fs.writeFileSync(file,JSON.stringify({bounds:preferredSize,alpha,url,keyVersion:2,shortcuts:next}))}
    catch{notice='无法保存设置，请检查文件写入权限'}
  }
  if(notice&&!startup){
    for(const key of added)globalShortcut.unregister(key)
    return sync()
  }
  for(const key of Object.values(shortcuts))if(!keys.includes(key))globalShortcut.unregister(key)
  shortcuts={...next}
  tray.setToolTip('浮窗浏览器 · '+shortcuts.video+' 播放 / 暂停 · '+shortcuts.mode+' 沉浸')
  if(!startup)notice='已保存，快捷键立即生效'
  sync()
  if(startup&&failed.length)dialog.showMessageBox(win,{message:notice+'。请在设置中更换组合键。'})
}

// Only return media metadata across the frame boundary, never page code.
function findVideo(){
  const videos=[...document.querySelectorAll('video')]
  let best=null
  videos.forEach((v,index)=>{
    if(!v.srcObject&&!v.currentSrc&&!v.src&&!v.querySelector('source'))return
    const r=v.getBoundingClientRect()
    const area=Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left))*
               Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top))
    const score=(v===document.pictureInPictureElement?1e12:0)+(!v.paused&&!v.ended?1e10:0)+area+(v.currentTime>0?1:0)
    if(!best||score>best.score)best={score,index}
  })
  return best
}
async function toggleVideo(){
  try{
    const results=await Promise.all(page.mainFrame.framesInSubtree.map(async frame=>{
      try{
        const result=await frame.executeJavaScript('('+findVideo.toString()+')()')
        if(result&&Number.isSafeInteger(result.index))return {frame,...result}
      }catch{}
    }))
    const target=results.filter(Boolean).sort((a,b)=>b.score-a.score)[0]
    if(!target)throw Error('未找到网页视频')
    await target.frame.executeJavaScript(
      '(()=>{const v=document.querySelectorAll("video")['+target.index+'];if(v.paused||v.ended)return v.play();v.pause()})()',true)
  }catch(e){
    if(tray&&!tray.isDestroyed())tray.displayBalloon({title:'播放 / 暂停',content:e.message==='未找到网页视频'?e.message:'请先在网页中手动播放一次视频。',noSound:true})
  }
}
const actions={
  video:toggleVideo,keys:next=>installKeys(next),
  startDrag(offset){
    if(immersive||!Number.isFinite(offset?.x)||!Number.isFinite(offset?.y))return
    const {width,height}=preferredSize
    stopDrag()
    drag={x:Math.round(offset.x),y:Math.round(offset.y),width,height}
    dragTimer=setInterval(moveDrag,12)
  },
  endDrag(){moveDrag();stopDrag()},
  mode,pin(){win.setAlwaysOnTop(pinned=!pinned,'pop-up-menu');sync();menu()},
  hide(){if(win.isVisible()&&!win.isMinimized()){win.hide();menu()}else show()},
  settings(){notice='';settings=!settings;layout();sync()},
  alpha(n){if(Number.isInteger(n)&&n>=5&&n<=90)alpha=n},
  go:navigate,back(){page.navigationHistory.goBack()},next(){page.navigationHistory.goForward()},
  reload(){if(error)navigate(url);else if(page.isLoading())page.stop();else page.reload()},
  min(){win.minimize()},close(){win.close()},sync
}
function start(){
  const b=saved.bounds
  const area=(b?screen.getDisplayMatching(b):screen.getPrimaryDisplay()).bounds
  const width=Math.min(area.width,Math.max(360,b?.width||480))
  const height=Math.min(area.height,Math.max(210,b?.height||320))
  const pos=b?{x:Math.max(area.x,Math.min(b.x,area.x+area.width-width)),y:Math.max(area.y,Math.min(b.y,area.y+area.height-height))}:{}
  win=new BrowserWindow({...pos,width,height,minWidth:360,minHeight:210,icon,frame:false,alwaysOnTop:true,backgroundColor:'#151920',webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
  win.setAlwaysOnTop(true,'pop-up-menu')
  // Persist the requested DIP size until a user resize. Repeated conversion
  // of rounded Windows pixel bounds can otherwise grow a window at 125%.
  const bounds=preferredSize={...win.getNormalBounds(),...pos,width,height}
  win.on('moved',()=>{
    if(immersive||win.isMinimized()||win.isMaximized()||win.isFullScreen())return
    const {x,y}=win.getNormalBounds()
    Object.assign(bounds,{x,y})
  })
  win.on('resized',()=>{
    if(immersive||win.isMinimized()||win.isMaximized()||win.isFullScreen())return
    if(drag)return
    const size=win.getNormalBounds()
    for(const key of ['width','height']){
      if(Math.abs(size[key]-bounds[key])>3)bounds[key]=size[key]
    }
  })
  win.on('blur',()=>{stopDrag();restoreOrder()})
  win.on('closed',stopDrag)
  win.removeMenu()
  win.webContents.on('will-navigate',e=>e.preventDefault())
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  view=new WebContentsView({webPreferences:{partition:'persist:browser',sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}})
  win.contentView.addChildView(view)
  page=view.webContents
  page.session.setPermissionRequestHandler((wc,permission,done)=>done(permission==='fullscreen'))
  page.setWindowOpenHandler(({url})=>{if(valid(url))setImmediate(()=>navigate(url));return {action:'deny'}})
  for(const event of ['will-navigate','will-redirect'])page.on(event,(e,s)=>{if(!valid(e.url||s))e.preventDefault()})
  for(const event of ['did-navigate','did-navigate-in-page'])page.on(event,(e,s,main)=>{if(main!==false&&valid(s)){url=s;error='';sync()}})
  page.on('did-fail-load',(e,code,msg,s,main)=>{if(main&&code!==-3){error=msg;sync()}})
  page.on('media-started-playing',()=>{if(immersive)fitMedia()})
  page.on('did-start-loading',sync)
  page.on('did-stop-loading',sync)
  page.on('before-input-event',(e,k)=>{
    if(k.type!=='keyDown'||immersive)return
    if(k.control&&k.key.toLowerCase()==='l'){e.preventDefault();win.webContents.focus();win.webContents.send('address')}
    if(k.key==='F5')actions.reload()
  })
  ipcMain.on('action',(e,key,arg)=>{
    if(e.senderFrame===win.webContents.mainFrame&&Object.hasOwn(actions,key))actions[key](arg)
  })
  win.on('resize',layout)
  layout()
  tray=new Tray(icon)
  tray.setToolTip('浮窗浏览器 · Alt + Shift + I 切换沉浸模式')
  tray.on('double-click',()=>{if(immersive)mode();show()})
  menu()
  win.on('minimize',()=>setImmediate(()=>{if(!win.isDestroyed())menu()}))
  win.on('restore',menu)
  win.on('close',()=>{
    try{fs.writeFileSync(file,JSON.stringify({bounds,alpha,url,keyVersion:2,shortcuts}))}catch{}
    clearInterval(timer);clearInterval(fade)
    page.close()
  })
  win.on('closed',()=>{tray.destroy();app.quit()})
  win.loadFile(path.join(__dirname,'index.html'))
  navigate(valid(saved.url)?saved.url:'https://www.bing.com/')
  if(saved.shortcuts && !saved.keyVersion){
    const migrated={...saved.shortcuts,video:defaults.video,mode:defaults.mode}
    if(new Set(Object.values(migrated)).size===names.length)saved.shortcuts=migrated
  }
  installKeys(validKeys(saved.shortcuts)&&new Set(names.map(n=>saved.shortcuts[n])).size===names.length?saved.shortcuts:defaults,true)
}
if(!app.requestSingleInstanceLock())app.quit()
else{
  app.on('second-instance',()=>{if(win){if(immersive)mode();show()}})
  app.whenReady().then(start)
  app.on('will-quit',()=>globalShortcut.unregisterAll())
}
