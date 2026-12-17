import {level,title,mood,clamp,food,finds,pick,fresh,restore,tick,act,sceneDecision,note} from './world.js'
import {converse} from './chat.js'
import {Actor,loadArt} from './actor.js'
import {Sound} from './sound.js'
import {atmosphere,photo} from './atmosphere.js'
import {fishing,rain} from './games.js'
import {$,art,svg,esc,dock,spot,quick,button,stamp,toast,download,saveJSON} from './ui.js'

const storeKey='milkyfrog.world.1'
const packKey='milkyfrog.packs'
const now=()=>Date.now()
const dialog=$('#panel'), inside=$('#inside')
let state=fresh(now()), actor, sound, pack, dirty=false, broken=false
let cleanup, idleAt, restoreSpeech, napTimer, lastPoke=0, combo=0
let packLocal=false, panelPushed=false, poppingPanel=false
function packRequest(mode,action){
 return new Promise((resolve,reject)=>{
  if(!window.indexedDB)return reject()
  const open=indexedDB.open(packKey,1)
  open.onupgradeneeded=()=>open.result.createObjectStore('pack')
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
   const db=open.result
   try{
    const tx=db.transaction('pack',mode)
    const req=action(tx.objectStore('pack'))
    tx.oncomplete=()=>{db.close();resolve(req.result)}
    tx.onerror=()=>{db.close();reject(tx.error)}
    tx.onabort=()=>{db.close();reject(tx.error)}
   }catch(e){db.close();reject(e)}
  }
 })
}
const loadStoredPack=()=>packRequest('readonly',s=>s.get('character'))
const saveStoredPack=data=>packRequest('readwrite',s=>s.put(data,'character'))
const forgetStoredPack=()=>packRequest('readwrite',s=>s.delete('character'))
const today=()=>new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
const locationName=()=>state.room?'蘑菇小屋':'晴光湖畔'
const reduced=()=>state.still||matchMedia('(prefers-reduced-motion: reduce)').matches
const nextIdle=(delay=8500)=>{idleAt=now()+delay+Math.random()*3500}
let air
let lastIdle='',followUp=null
function save(){
 if(broken)return
 try{localStorage.setItem(storeKey,JSON.stringify(state));dirty=false}
 catch{if(!dirty) toast('浏览器暂时无法保存，请到设置导出存档。');dirty=true}
}
function sync(){
 actor.needs={energy:state.energy,joy:state.joy,full:state.full}
 $('#lv').textContent='Lv.'+level(state)
 $('#xp').style.width=(state.bond%50)*2+'%'
 $('#profile').title=title(state)+' · 亲密度 '+state.bond
 $('time').textContent=today()
 $('#place').textContent=locationName()
 const soundBtn=$('[data-go="sound"]')
 soundBtn.innerHTML=svg(state.sound?'sound':'mute')
 soundBtn.title=state.sound?'关闭音效':'开启音效'
 soundBtn.setAttribute('aria-label',soundBtn.title)
 document.body.classList.toggle('still',reduced())
}
function say(text,heart=false){
 const el=$('#speech')
 el.hidden=!text
 el.textContent=text
 if(heart)el.insertAdjacentHTML('beforeend',art(7))
 if(!reduced())el.animate([{scale:'.85',opacity:0},{scale:'1',opacity:1}],{duration:210})
 clearTimeout(restoreSpeech)
 if(text)restoreSpeech=setTimeout(()=>{el.hidden=true},text.length>15?7400:5600)
}
const phone=matchMedia('(max-aspect-ratio:11/10)')
function backdrop(){
 const img=$('#scene')
 const file=state.room?(phone.matches?'roomphone':'room'):(phone.matches?'lakephone':'pond')
 img.src=window.mfwArt?.[file]||'./art/'+file+'.webp'
 img.alt=locationName()
}
phone.addEventListener('change',backdrop)
function scene(){
 sound.stop();followUp=null
 backdrop()
 if(!reduced())$('#land').animate([{opacity:.5,transform:'scale(1.035)'},{opacity:1,transform:'scale(1)'}],{duration:600,easing:'ease-out'})
 $('#spots').innerHTML=state.room?spot('nap','sleep','小睡')+(pack.custom?'':spot('tv','tv','放映机'))+spot('move','exit','去湖边'):spot('move','home','小屋')+spot('fish','fish','钓鱼')
 $('#lucky').hidden=true
 actor.pos=.5
 actor.trigger('bounce',840)
 sync()
}
function burst(icon=7,n=5){
 if(reduced())return
 const box=$('#body').getBoundingClientRect()
 for(let i=0;i<n;i++){
   const el=document.createElement('i')
   el.className='art a'+icon
   el.style.cssText='font-size:'+(18+Math.random()*20)+'px;left:'+(box.left+box.width*Math.random())+'px;top:'+(box.top+box.height*.32)+'px'
   $('#fx').append(el)
   el.animate([{transform:'translateY(0) scale(.3)',opacity:0},{opacity:1,offset:.22},{opacity:0,transform:'translate('+((i-n/2)*28)+'px,-115px) rotate(24deg)'}],{duration:1000+i*90}).onfinish=()=>el.remove()
 }
}
function commit(key,value){
 const before=level(state)
 const failure=act(state,key,value,now())
 if(failure){say(failure);return false}
 save();sync();nextIdle()
 if(level(state)>before){toast('升到 Lv.'+level(state)+' 啦！');sound.sparkle();burst(7,9)}
 return true
}
function award(key,value){
 sound.stop();followUp=null
 commit(key,value)
 actor.trigger('bounce')
 say(key==='fish'?'看！是'+finds[value].name+'！':'下次我也张着嘴接！')
 sound.sparkle()
}
function cue(kind,value){
 if(document.hidden)return
 switch(kind){
 case 'step':sound.tone(value%2?182:162,.092,.057,0,92);break
 case 'land':sound.tone(197,.16,.08,0,65);break
 case 'bite':sound.tone(value===11?302:472,.17,.09,0,137);break
 case 'swallow':
   sound.tone(336,.24,.07,0,635)
   if(!dialog.open)burst(7,3)
   break
 }
}
function react(key,text,duration=1550,voice,options={}){
 sound.stop()
 followUp=null
 actor.trigger(key,duration,options)
 say(text)
 if(voice)sound.play(voice)
 nextIdle()
}
function pat(){
 commit('pat')
 react('pat',pick(['再往左一点点～','舒服到眯眼啦。','脑袋借你，轻一点哦。','嗯……还有那边。']),1980)
 sound.sparkle()
 burst(7,3)
}
function poke(side=1,zone='belly'){
 if(zone==='head'){pat();return}
 if(zone==='hand'){
   react('chat','碰个小爪！',1740,'tap',{side})
   return
 }
 combo=now()-lastPoke<1100?combo+1:1
 lastPoke=now()
 if(combo===3){combo=0;go('tease');return}
 commit('poke')
 if(combo===1)react('poke',pick(['别戳啦，里面是布丁！','谁在敲我的肚皮？','嗯？你找蛙？']),1150,'tap',{side})
 else react('glance','又是你？',1560,'reply',{side})
}
function feed(key){
 close()
 if(!commit('feed',key))return
 react('eat',food[key].reply,key==='milk'?2740:2490,'rustle',{food:food[key].icon})
}
function resetContent(){
 cleanup?.()
 cleanup=null
 inside.querySelector('video')?.pause()
 inside.replaceChildren()
}
function close(fromHistory=false){
 if(dialog.open) dialog.close()
 resetContent()
 if(!fromHistory&&panelPushed){panelPushed=false;poppingPanel=true;history.back()}
 nextIdle()
}
function panel(label,html,style=''){
 resetContent()
 $('#heading').textContent=label
 inside.innerHTML=html
 dialog.className=style
 if(!dialog.open)dialog.showModal()
 if(!panelPushed){history.pushState({mfw:'panel'},'');panelPushed=true}
 inside.scrollTop=0
}
function menu(label,options){
 panel(label,'<div class="stack">'+options.map(([go,icon,name,hint])=>button(go,art(icon)+'<span>'+name+'<br><small>'+hint+'</small></span>','option')).join('')+'</div>')
}
function showChat(){
 panel('和奶蛙聊聊',`<div class="stack">
 <small>本地对话 · 试试「我叫小满」「我喜欢草莓」</small>
 <div id="messages" role="log"></div>
 <form class="row"><input type="text" maxlength="120" placeholder="想和奶蛙说什么？" aria-label="聊天内容" autocomplete="off" required><button class="primary">发送</button></form></div>`,'side')
 const box=$('#messages'),input=$('form input')
 function history(){
   box.innerHTML='<div class="msg">来啦！今天想说点什么？</div>'+state.chat.map(e=>'<div class="msg '+(e.user?'mine':'')+'">'+esc(e.text)+'</div>').join('')
   box.scrollTop=box.scrollHeight
 }
 history()
 if(innerWidth>700)input.focus()
 $('form').onsubmit=async event=>{
   event.preventDefault()
   if(!input.value.trim())return
   const text=input.value
   input.value=''
   const answer=await converse(state,text,now())
   commit('chat');history()
   const laugh=/哈哈|笑话/.test(text)
   react(laugh?'laugh':'chat',answer,laugh?3070:1750,laugh?'giggle':null)
   if(!laugh)sound.tone(555,.3,.08,0,780)
   input.focus()
 }
}
function foodPanel(bag){
 const treats=Object.entries(food).map(([key,item])=>button('eat-'+key,
   art(item.icon)+item.name+'<small>× '+state.items[key]+'　饱腹 +'+item.fill+'</small>','tile')).join('')
 const all=Object.entries(finds).map(([key,item])=>'<div class="tile" title="'+item.story+'">'+art(item.icon)+item.name+' × '+state.items[key]+'<small>'+item.story+'</small></div>').join('')
 panel(bag?'我的背包':'给奶蛙投喂',`<div class="stack">
 <div class="spread"><b>饱腹　${Math.round(state.full)} / 100</b><small>点食物就能投喂</small></div>
 <div class="tiles">${treats}</div><small>每 5 分钟长出一颗草莓，长到 6 颗就停。玩草莓雨还可以多收获哦。</small>
 ${bag?'<h3>湖畔收藏　'+Object.keys(finds).filter(k=>state.items[k]).length+' / 4</h3><div class="tiles grid2">'+all+'</div>'+button('play','去玩耍'):'<div class="row">'+button('bag','查看背包','sub')+button('rain','去接草莓')+'</div>'}</div>`)
}
function profile(){
 const bars=[['饱腹',state.full,'#f5a647'],['心情',state.joy,'#f57d95'],['精力',state.energy,'#88be55'],['亲密',state.bond%50*2,'#df88b3']]
 panel('奶蛙的近况',`<div class="stack"><div class="sheet row">${art(7).replace('art ','art big ')}<div style="flex:1"><b>Lv.${level(state)}　${title(state)}</b>
 <div class="small">${mood(state)} · 相识第 ${Math.floor((now()-state.born)/86400000)+1} 天</div></div></div>
 ${bars.map(([label,v,color])=>'<div class="row"><b>'+label+'</b><div class="bar"><span style="background:'+color+';width:'+v+'%"></span></div><small>'+(label==='亲密'?state.bond%50+' / 50':Math.round(v))+'</small></div>').join('')}
 <small>亲密度累计 ${state.bond} 点。每 50 点升一级，解锁新的关系称号。</small>
 <p>慢半拍，爱吃布丁。发呆的时候，通常在想下一顿吃什么。</p>
 <div class="row">${button('feed','吃点东西','sub')}${button('nap','打个盹')}</div></div>`)
}
function book(){
 const memories=[state.name?'叫你「'+esc(state.name)+'」':'',state.like?'你喜欢'+esc(state.like):''].filter(Boolean)
 panel('陪伴日记',`<div class="sheet"><b>奶蛙记得</b><p>${memories.join('，')||'第一次见面时，湖面亮晶晶的。'}</p>
 <small>共投喂 ${state.feedCount} 次 · 草莓雨纪录 ${state.record} 颗</small></div>
 <h3>最近的小事</h3>${state.log.slice().reverse().map(e=>'<div class="entry"><small>'+stamp(e.time)+'</small>'+esc(e.text)+'</div>').join('')}`)
}
function settings(){
 panel('乐园设置',`<div class="stack">
 ${[['sound','互动音效'],['ambient','环境声 · 鸟鸣与琴音'],['still','减少动态效果']].map(([k,label])=>'<label class="spread">'+label+'<input type="checkbox" name="'+k+'" '+(state[k]?'checked':'')+'></label>').join('')}
 <label class="spread">音量<input type="range" aria-label="音量" value="${state.volume}" min="0" max="100"></label><hr>
 <p class="small">存档和对话仅保存在当前浏览器。更换设备前，请导出存档自行保管。</p>
 <div class="row">${button('export','导出存档','sub')}${button('import','导入存档','sub')}</div>
 ${packLocal?button('changeChar','更换角色形象','sub'):''}
 ${button('clearChat','清空聊天与称呼喜好','sub')}<small>MilkyFrog World · 奶蛙乐园 v0.2.1</small></div>`)
 inside.querySelectorAll('input').forEach(el=>el.oninput=()=>{
   if(el.name)state[el.name]=el.checked
   else state.volume=Number(el.value)
   if(!state.sound)sound.stop()
   if(el.name==='ambient'&&el.checked)sound.ambient()
   sync();save()
 })
}
function go(key){
 if(!actor)return
 nextIdle()
 if(key.startsWith('act-')){
   close()
   const motion=key.slice(4)
   if(motion==='visit'){visit(actor.pos>.5?-1:1);return}
   if(motion==='tease'){go(motion);return}
   react(motion,{glance:'我可都看见了。',think:'等等，我的脑子在转了。',stretch:'呜哇——',hungry:'是谁在肚子里打鼓？',watch:'背后也长眼睛了吗？'}[motion],
     motion==='watch'?4100:2530,motion==='glance'?'reply':null,{side:actor.pos>.5?-1:1})
   return
 }
 if(key.startsWith('eat-')){feed(key.slice(4));return}
 switch(key){
 case 'close': close();break
 case 'sound':
   state.sound=!state.sound
   if(state.sound)sound.sparkle();else sound.stop()
   sync();save();break
 case 'settings':settings();break
 case 'export':saveJSON(state);break
 case 'import':$('#import').click();break
 case 'clearChat':
  if(confirm('清除聊天记录和记住的称呼、喜好？陪伴日记和成长会保留。')){
   state.chat=[];state.name=state.like='';save();close();say('好，从今天重新认识吧。')
  }
  break
 case 'changeChar':
  if(confirm('更换角色形象？已导入的形象会从这台设备移除，陪伴进度保留。')){
   forgetStoredPack().catch(()=>{})
   close();location.reload()
  }
  break
 case 'profile':profile();break
 case 'place':menu('选择去处',[['stay',8,locationName(),'正在这里 · 当地时间 '+today()],['move',state.room?12:5,state.room?'晴光湖畔':'蘑菇小屋',state.room?'吹风、钓鱼、找幸运草':'休息或看一场小电影']]);break
 case 'stay':close();break
 case 'move':
   close();state.room=!state.room
   scene();note(state,'和奶蛙一起来到'+locationName()+'。',now());save()
   say(state.room?(pack.custom?'回家啦。':'嘘，电视里有我的秘密。'):'湖边的风，甜丝丝的！')
   sound.sparkle();break
 case 'tv':
   sound.stop()
   panel('奶蛙放映室 · 课间秘密','<video controls playsinline></video>','wide')
   {const video=$('video')
   video.src=pack.movie;video.volume=state.volume/100;video.muted=!state.sound
   video.play().catch(()=>{})}
   break
 case 'camera':
   if(!$('#scene').naturalWidth){toast('布景还在路上，请稍等。');break}
   sound.play('rustle')
   panel('湖畔明信片','<div class="stack"><img class="photo" alt="拍下的奶蛙">'+button('savePhoto','保存到设备')+'<small>仅供自己留念，请勿公开分发角色素材。</small></div>','wide')
   $('.photo').src=photo($('#scene'),$('#air'),$('#sprite'),locationName())
   break
 case 'savePhoto':download($('.photo').src,'MilkyFrog-'+now()+'.jpg');break
 case 'pat':close();pat();break
 case 'tease':close();commit('tease');react('laugh','哈哈哈哈，肚皮要掉啦！',3070,'giggle');break
 case 'prank':close();react('prank','我背上……贴了什么？',3560,'rustle',{side:actor.pos>.5?-1:1});break
 case 'secret':close();react('whisper','凑近一点，告诉你个秘密！',2160,'shout');break
 case 'nap':
   close();clearTimeout(napTimer)
   react('sleep','呼噜……一颗布丁……',5500)
   napTimer=setTimeout(()=>{
     if(actor.action!=='sleep')return
     commit('nap');react('stretch','睡得好香！精力恢复啦。',2280);sound.sparkle()
   },5420);break
 case 'feed':case 'bag':foodPanel(key==='bag');break
 case 'book':book();break
 case 'chat':showChat();break
 case 'mimic':
   panel('奶蛙小剧场','<div class="tiles grid2">'+[
     ['glance','偷瞄一眼',8],['think','认真发呆',3],['stretch','伸懒腰',1],
     ['hungry','揉揉肚子',10],['watch','转身看风景',15],state.room?['tease','笑到捂肚子',7]:['visit','蝴蝶停一停',7]
   ].map(([key,label,i])=>button('act-'+key,art(i)+label,'tile')).join('')+'</div>')
   break
 case 'play':menu('今天玩什么？',[
   ['fish',12,'湖畔钓鱼','把握提竿时机，收集湖里的宝贝'],
   ['rain',0,'草莓雨','15 秒接草莓，赢取小零食'],
   ['tease',1,'挠痒痒','看看奶蛙能忍几秒'],
   ...(pack.custom?[]:[['mimic',7,'奶蛙小剧场','挑个动作，看看奶蛙怎么演']]),
   ...(pack.custom?[]:[['prank',5,'贴纸恶作剧','偷偷往背上贴张小纸条'],
   ['secret',3,'说悄悄话','听听奶蛙的神秘暗号']])]);break
 case 'fish':case 'rain':
   cleanup=(key==='fish'?fishing:rain)({panel,award,sound,state,say});break
 case 'leaf':
   $('#lucky').hidden=true;commit('leaf','leaf')
   sound.sparkle();burst(15)
   say('捡到幸运草！给你收好啦。');break
 }
}
function visit(side){
 const dir=actor.pos<.43?1:actor.pos>.57?-1:side
 react('visit','嘘……慢慢靠近。',5300,null,{side:dir})
}
function autonomy(){
 if(document.hidden||dialog.open||actor.busy)return
 if(followUp&&actor.action===followUp.after){
   const task=followUp
   followUp=null
   actor.trigger(task.key,task.duration,{side:task.side})
   return
 }
 followUp=null
 if(now()<idleAt)return
 nextIdle(7900)
 let which=sceneDecision(state,Math.random())
 if(!pack.custom&&!state.room&&which==='look'&&!reduced())which='visit'
 if(which===lastIdle&&which!=='sleep')which=state.energy<52?'stretch':'think'
 lastIdle=which
 const side=actor.pos>.54?-1:actor.pos<.46?1:pick([-1,1])
 switch(which){
 case 'sleep':go('nap');break
 case 'visit':actor.trigger('visit',5400,{side:actor.pos>.5?-1:1});break
 case 'hungry':actor.trigger('hungry',2650);say('肚子刚刚叫了你的名字。');break
 case 'watch':actor.trigger('watch',4400,{side});break
 case 'wander':
   walk(actor.pos+side*(.11+.065*Math.random()),true)
   followUp={after:'wander',key:state.room?'stretch':'look',duration:1900,side}
   break
 case 'look':actor.trigger('look',2250,{side});break
 case 'stretch':actor.trigger('stretch',2500);break
 case 'bounce':actor.trigger('bounce',1100);break
 default:
   actor.trigger('think',2780,{side})
   say(pick(['你也来晒晒肚皮吧～','发呆也是正经事。','今天的云好像布丁。',state.like?'你说过喜欢'+state.like+'，对吧？':'点三下我的肚皮试试。']))
 }
}
function walk(x,auto=false){
 sound.stop();followUp=null
 const edge=innerWidth<650 ? .31 : .29
 const to=clamp(x,edge,1-edge)
 if(Math.abs(actor.pos-to)<.018){actor.trigger('look',1580,{side:x>actor.pos?1:-1});return}
 actor.trigger('wander',0,{to})
 if(!auto)say(pick(['等等，我腿有点短。','哒、哒、哒。','这就来～']))
 nextIdle()
}
function controls(){
 document.addEventListener('pointerdown',()=>sound.unlock(),{passive:true})
 document.addEventListener('keydown',()=>sound.unlock())
 document.addEventListener('click',e=>{
   const key=e.target.closest('[data-go]')?.dataset.go
   if(key){go(key);return}
   if(e.target.id==='speech'){go('chat');return}
   if(e.target.id==='world'){
     const butterfly=air.hit(e.clientX,e.clientY)
     if(butterfly&&!pack.custom){visit(butterfly);return}
     const u=e.clientX/innerWidth,v=e.clientY/innerHeight
     if(v>.32 && v<.57 && u<.235){go(state.room?'nap':'move');return}
     if(v>.35 && v<.57 && u>.77 && !(pack.custom&&state.room)){go(state.room?'tv':'fish');return}
     if(v>.48)walk(u)
   }
 })
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
 dialog.addEventListener('click',e=>{
   const box=dialog.getBoundingClientRect()
   if(e.target===dialog&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))close()
 })
 const body=$('#body')
 let touch=null
 function stroke(){
   if(!touch)return
   if(!touch.pat){touch.pat=true;pat()}
   actor.stroke(((touch.x-touch.box.left)/touch.box.width-.5)*3.75)
 }
 function release(){
   clearTimeout(touch?.timer)
   actor.release()
   touch=null
 }
 body.onpointerdown=e=>{
   if(!e.isPrimary||touch||e.button!==0)return
   body.setPointerCapture(e.pointerId)
   const box=body.getBoundingClientRect()
   const u=(e.clientX-box.left)/box.width,v=(e.clientY-box.top)/box.height
   touch={id:e.pointerId,x:e.clientX,y:e.clientY,d:0,box,side:u<.5?-1:1,
     zone:v<.24?'head':v>.43&&v<.74&&Math.abs(u-.5)>.32?'hand':'belly'}
   if(touch.zone==='head')touch.timer=setTimeout(stroke,275)
 }
 body.onpointermove=e=>{
   if(touch?.id!==e.pointerId)return
   touch.d+=Math.hypot(e.clientX-touch.x,e.clientY-touch.y)
   touch.x=e.clientX;touch.y=e.clientY
   if(touch.d>14||touch.pat)stroke()
 }
 body.onpointerup=e=>{
   if(touch?.id!==e.pointerId)return
   if(!touch.pat)poke(touch.side,touch.zone)
   release()
 }
 body.onpointercancel=body.onlostpointercapture=e=>{if(touch?.id===e.pointerId)release()}
 window.addEventListener('blur',release)
 body.onclick=e=>{if(e.detail===0)poke()}
 document.addEventListener('pointermove',e=>{
   if(!reduced()&&!dialog.open){
     const box=body.getBoundingClientRect()
     actor.look((e.clientX-box.left-box.width*.5)/box.width,(e.clientY-box.top-box.height*.09)/(box.height*.8))
   }
 },{passive:true})
 $('#import').onchange=async e=>{
   const file=e.target.files[0]
   if(!file)return
   e.target.value=''
   try{
     if(file.size>1e6)throw Error()
     const other=restore(JSON.parse(await file.text()),now())
     if(confirm('用导入的存档替换当前进度？')){
       Object.assign(state,other);broken=false
       tick(state,now());save();close();scene();say('欢迎回来！',true)
     }
   }catch{alert('无法读取这个存档，原进度已保留。')}
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){release();tick(state,now());save();sound.stop()}
  else{tick(state,now());sync();nextIdle()}
 })
 window.addEventListener('popstate',()=>{
  if(poppingPanel){poppingPanel=false;return}
  if(panelPushed&&dialog.open){panelPushed=false;close(true)}
 })
 window.addEventListener('pagehide',save)
}
async function enter(data){
 const imgs=await loadArt(data)
 pack=data
 try{
   const raw=localStorage.getItem(storeKey)
   if(raw)state=restore(JSON.parse(raw),now())
 }catch{broken=true;toast('存档不可用，当前为临时游玩。请在设置中导出备份。')}
 const away=now()-state.then
 tick(state,now())
 actor=new Actor($('#pet'),imgs,cue)
 sound=new Sound(pack.custom?{}:pack,state)
 $('#face').style.backgroundImage='url("'+imgs.avatar.src+'")'
 $('#quick').innerHTML=quick('camera','拍照')+quick('sound','关闭音效')+quick('settings','设置')
 $('#dock').innerHTML=dock
 $('#pet').hidden=false
 $('#loading').hidden=true
 scene();controls()
 actor.trigger('idle')
 say((state.name?state.name+'，':'')+(away>3600000?'我就知道你会回来！':'你来啦！摸摸头嘛～'),true)
 nextIdle(7500)
 air=atmosphere($('#air'))
 let last=-100,sky=-100
 function loop(t){
   if(t-last>(actor.busy?15:32)){actor.draw(t,reduced());last=t}
   if(t-sky>(reduced()?400:actor.pose.friend?22:42)){air(reduced()?0:t,state.room,actor.landing());sky=t}
   requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop)
 setInterval(autonomy,330)
 setInterval(()=>{if(!document.hidden){tick(state,now());sync();save()}},10000)
 setInterval(()=>{if(!dialog.open)sound.ambient()},3700)
 setInterval(()=>{
   if(!state.room&&!document.hidden&&!dialog.open&&Math.random()<.65)$('#lucky').hidden=false
 },30000)
 save()
}
function readCostume(file){
 return new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onerror=reject
   reader.onload=()=>resolve({version:1,custom:reader.result})
   reader.readAsDataURL(file)
 })
}
function importer(message){
 $('#loading').innerHTML='<b>MilkyFrog World · 奶蛙乐园</b><br>'+esc(message)+'<label class="primary">选择角色包或透明全身图<input type="file" accept=".mfw,.png,.webp"></label><small style="color:white">文件只在这台设备上读取</small>'
  $('#loading input').onchange=async e=>{
   const file=e.target.files[0]
   if(!file)return
   e.target.value=''
   try{
    if(file.size>25000000)throw Error()
    const data=/\.(png|webp)$/i.test(file.name)?await readCostume(file):JSON.parse(await file.text())
    await enter(data)
    packLocal=true
    saveStoredPack(data).catch(()=>{})
   }
   catch{importer('请检查 .mfw、PNG 或 WebP 文件。')}
  }
}
async function storedPack(){
 try{return await loadStoredPack()}catch{return null}
}
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)&&!window.Capacitor)
 navigator.serviceWorker.register('./sw.js').catch(()=>{})
try{
 if(window.mfwPack)await enter(window.mfwPack)
 else if(document.body.hasAttribute('data-public')){
   const saved=await storedPack()
   if(saved){packLocal=true;await enter(saved)}
   else importer('自带素材 · .mfw / PNG / WebP')
 }
 else{
   const response=await fetch('./private/frog.mfw')
   if(response.ok)await enter(await response.json())
   else{
     const saved=await storedPack()
     if(saved){packLocal=true;await enter(saved)}
     else importer('导入你有权使用的形象，开始陪伴')
   }
 }
}catch(e){console.error(e);importer('角色包加载失败，请选择本地文件。')}
