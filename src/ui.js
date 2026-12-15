const $=s=>document.querySelector(s),input=$('#url'),slider=$('#alpha')
let current=''
for(const [id,title,d] of [
 ['back','后退','M15 5l-7 7 7 7'],
 ['next','前进','M9 5l7 7-7 7'],
 ['reload','刷新','M20 10a8 8 0 1 0-1 7 M20 4v6h-6'],
 ['video','播放 / 暂停','M4 5v14l9-7z M16 5v14 M20 5v14'],
 ['pin','置顶 · Alt+Shift+T','M7 3h10M9 3v6l-4 5h14l-4-5V3M12 14v7'],
 ['mode','沉浸穿透 · Alt+Shift+I 退出','M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 3v18M8 6v12M5 9v6'],
 ['settings','设置','M3 7h4m4 0h10M7 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M3 17h10m4 0h4M13 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
 ['min','最小化','M5 12h14'],['close','关闭','M6 6l12 12M6 18L18 6']
]){
 const b=document.createElement('button')
 b.id=id;b.title=title;b.setAttribute('aria-label',title)
 b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
 b.onclick=()=>browser.send(id)
 if(['back','next','reload'].includes(id))input.before(b)
 else $('header').append(b)
}
const refresh=$('#reload path').getAttribute('d')
const labels={video:'播放 / 暂停',mode:'沉浸模式',pin:'始终置顶',hide:'隐藏 / 显示'}
const fields={}
function choice(values,label){
  const el=document.createElement('select')
  el.setAttribute('aria-label',label)
  for(const value of values)el.add(new Option(!value?'单键':value==='`'?'` / ~':value.replaceAll('+',' + '),value))
  return el
}
for(const [name,label] of Object.entries(labels)){
  const mod=choice(['','Alt+Shift','Ctrl+Alt','Ctrl+Shift','Ctrl+Alt+Shift','Ctrl','Alt','Shift'],label+' 修饰键')
  const key=choice(['`',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789','Space','Left','Right','Up','Down',...Array.from({length:12},(_,i)=>'F'+(i+1))],label+' 按键')
  fields[name]=[mod,key]
  $('#bindings').append(Object.assign(document.createElement('span'),{textContent:label}),mod,key)
}
function fill(keys){
  for(const [name,[mod,key]] of Object.entries(fields)){
    const parts=keys[name].split('+')
    key.value=parts.pop()
    mod.value=parts.join('+')
  }
}
$('#save').onclick=()=>browser.send('keys',Object.fromEntries(Object.entries(fields).map(([n,[m,k]])=>[n,[m.value,k.value].filter(Boolean).join('+')])))
browser.listen(s=>{
 if(s.settings&&$('section').hidden)fill(s.shortcuts)
 $('#reset').onclick=()=>{fill(s.defaults);$('#notice').textContent='点击保存以应用默认值'}
 $('#notice').textContent=s.notice||'单键会占用其他应用的输入'
 for(const n of ['mode','pin','video'])$('#'+n).title=labels[n]+' · '+s.shortcuts[n]
 current=s.url
 if(document.activeElement!==input)input.value=current
 input.title=s.error||current
 input.classList.toggle('bad',!!s.error)
 $('#pin').classList.toggle('active',s.pinned)
 $('#settings').classList.toggle('active',s.settings)
 $('section').hidden=!s.settings
 $('#back').disabled=!s.back
 $('#next').disabled=!s.next
 $('#reload path').setAttribute('d',s.loading?'M6 6l12 12M6 18L18 6':refresh)
 $('#reload').title=s.loading?'停止':'刷新'
 slider.value=s.alpha
 $('output').value=s.alpha+'%'
})
slider.oninput=()=>{ $('output').value=slider.value+'%';browser.send('alpha',+slider.value) }
input.onfocus=()=>input.select()
input.onblur=()=>input.value=current
input.onkeydown=e=>{
 if(e.key==='Enter'&&input.value.trim()){current=input.value;browser.send('go',current);input.blur()}
 if(e.key==='Escape')input.blur()
}
browser.address(()=>{input.focus();input.select()})
browser.send('sync')

// Capture on the toolbar so releasing over the web page stops the drag.
const bar=$('header')
bar.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||e.target.closest('button,input'))return
  bar.setPointerCapture(e.pointerId)
  browser.send('startDrag',{x:e.clientX,y:e.clientY})
  e.preventDefault()
})
bar.addEventListener('lostpointercapture',()=>browser.send('endDrag'))
