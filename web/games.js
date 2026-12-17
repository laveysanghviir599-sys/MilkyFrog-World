import {art,button,$} from './ui.js'
import {catchAt,finds} from './world.js'

export function fishing({panel,award,sound,say}){
 panel('湖畔钓鱼',`<div class="stack">
 <p>等浮标滑进绿色区域，点「提竿」！命中金色中心会遇到小金鳞。</p>
 <div id="meter"><div id="target"></div><div id="needle"></div></div>
 ${button('hook','提竿')}<small>每次只有一次机会 · 也可以按空格键</small></div>`)
 const center=.22+Math.random()*.56
 const needle=$('#needle')
 $('#target').style.left=(center-.14)*100+'%'
 let pos=0,request
 const start=performance.now()
 function frame(t){
   pos=.5-.48*Math.cos((t-start)*.00275)
   needle.style.left=pos*100+'%'
   request=requestAnimationFrame(frame)
 }
 frame(start)
 const hook=$('[data-go="hook"]')
 hook.focus()
 hook.onclick=()=>{
   const item=catchAt(pos,center)
   if(item) award('fish',item)
   else {say('它跑得比我的腿还快！');sound.tone(360,.33,.1,0,140)}
   panel(item?'钓到啦！':'差一点点',`<div class="stack">
     <div class="sheet" style="text-align:center">${art(finds[item]?.icon??12).replace('art ','art big ')}
     <h3>${item?finds[item].name+' × 1':'扑通，鱼溜走了。'}</h3>
     <p class="small">${item?'已收进背包。'+finds[item].story:'看准浮标，游到绿条时赶快提竿。'}</p></div>
     <div class="row">${button('close','回去','sub')}${button('fish','再钓一次')}</div></div>`)
 }
 return ()=>cancelAnimationFrame(request)
}

export function rain({panel,award,sound,state}){
 panel('草莓雨',`<div class="stack"><p>15 秒内点中落下的草莓。接住 3 颗带走 1 颗，接满 10 颗再送鲜牛奶。</p>
 <small>最高纪录　${state.record} 颗</small>${button('rainStart','准备好了！')}</div>`)
 let raf,ended=false
 $('[data-go="rainStart"]').onclick=()=>{
   const box=$('#inside')
   box.innerHTML='<div class="stack"><div class="spread"><b id="score">0 颗</b><b id="timer">15 秒</b></div><div id="rain"></div></div>'
   const zone=$('#rain')
   const start=performance.now()
   let next=0,count=0
   const falling=new Map()
   function frame(now){
     if(ended)return
     const t=(now-start)/1000
     if(t>=15){
       ended=true
       award('rain',count)
       panel('雨停啦',`<div class="stack"><h3>接住了 ${count} 颗草莓！</h3>
         <p>${state.log.at(-1).text}</p><small>最好成绩　${state.record} 颗</small>
         <div class="row">${button('close','回去','sub')}${button('rain','再玩一次')}</div></div>`)
       return
     }
     $('#timer').textContent=Math.ceil(15-t)+' 秒'
     if(t>=next){
       next=t+.74-.022*t
       const el=document.createElement('button')
       el.innerHTML=art(0)
       el.setAttribute('aria-label','接草莓')
       el.style.left=(11+Math.random()*78)+'%'
       zone.append(el)
       falling.set(el,{start:t,speed:2.9-t*.08})
       const collect=()=>{
         if(!falling.delete(el)) return
         el.remove()
         $('#score').textContent=++count+' 颗'
         sound.tone(600+count%6*80,.18,.1)
       }
       el.onpointerdown=collect
       el.onclick=collect
     }
     for(const [el,fruit] of falling){
       const y=(t-fruit.start)/fruit.speed
       if(y>1){el.remove();falling.delete(el)}
       else el.style.top='calc('+y*118+'% - 47px)'
     }
     raf=requestAnimationFrame(frame)
   }
   frame(start)
 }
 return ()=>{ended=true;cancelAnimationFrame(raf)}
}
