// Pure simulation. Time is always supplied in milliseconds by the host.
export const food = {
 berry: {name:'草莓',icon:0,fill:13,fun:4,reply:'酸得我眼睛都圆了！'},
 pudding:{name:'焦糖布丁',icon:10,fill:22,fun:8,reply:'布丁和我，谁更 Q 弹？'},
 milk:{name:'鲜牛奶',icon:11,fill:11,fun:3,reply:'咕咚。奶蛙浓度上升了！'}
}
export const finds={
 blue:{name:'泡泡鱼',icon:12,story:'在浅水里，嘴巴比脑子忙。'},
 gold:{name:'小金鳞',icon:13,story:'只在浮漂恰好经过正中间时探头。'},
 shell:{name:'粉贝壳',icon:14,story:'贴在耳边，能听见一只蛙在偷笑。'},
 leaf:{name:'幸运草',icon:15,story:'藏在会发光的草丛里。'}
}
export const clamp=(n,min=0,max=100)=>Math.max(min,Math.min(n,max))
export const level=s=>Math.floor(s.bond/50)+1
export const title=s=>['初见的小伙伴','摸头许可持有人','布丁合伙人','湖畔密友','奶蛙的家人'][Math.min(4,Math.floor(s.bond/50))]
export const mood=s=>s.energy<25?'犯困':s.full<30?'饿肚子':s.joy<42?'想你了':s.joy>90?'超开心':'悠闲'
export const pick=(a)=>a[Math.floor(Math.random()*a.length)]
export function fresh(now) {
 return {version:1,born:now,then:now,supply:now,full:66,joy:81,energy:88,bond:12,
   items:{berry:6,milk:3,pudding:2,blue:0,gold:0,shell:0,leaf:0},record:0,
   name:'',like:'',room:false,sound:true,ambient:false,still:false,volume:60,
   feedCount:0,chat:[],log:[{time:now,text:'和奶蛙在晴光湖畔初次见面。'}]}
}
export function restore(raw,now) {
 if(!raw || raw.version!==1 || !raw.items || !Array.isArray(raw.log) || !Array.isArray(raw.chat)) throw Error('存档格式不匹配')
 const s=fresh(now)
 for(const k of Object.keys(s)) {
   if(typeof s[k]==='number' && Number.isFinite(raw[k])) s[k]=clamp(Math.floor(raw[k]),0,k==='born'||k==='then'||k==='supply'?now:1e9)
   if(typeof s[k]==='boolean' && typeof raw[k]==='boolean') s[k]=raw[k]
 }
 for(const k of ['joy','energy','full','volume']) s[k]=clamp(Number.isFinite(raw[k])?raw[k]:s[k])
 for(const k in s.items) if(Number.isFinite(raw.items[k])) s.items[k]=clamp(Math.floor(raw.items[k]),0,9999)
 for(const k of ['name','like']) if(typeof raw[k]==='string') s[k]=raw[k].slice(0,20)
 for(const k of ['log','chat']) s[k]=raw[k].filter(e=>e&&typeof e.text==='string'&&Number.isFinite(e.time))
   .slice(k==='log'?-180:-80).map(e=>({text:e.text.slice(0,180),time:clamp(e.time,0,now),user:!!e.user}))
 return s
}
export function note(s,text,time){
 s.log.push({time,text})
 if(s.log.length>180) s.log.shift()
}
export function tick(s,now) {
 const minutes=clamp((now-s.then)/60000,0,720)
 s.then=now
 s.full=Math.max(12,s.full-minutes*.45)
 s.joy=Math.max(24,s.joy-minutes*.23)
 s.energy=clamp(s.energy+(minutes>2 ? .8 : -.18)*minutes)
 const batches=Math.floor((now-s.supply)/300000)
 if(batches>0){
   s.items.berry=Math.max(s.items.berry,Math.min(6,s.items.berry+batches))
   s.supply+=batches*300000
 }
}
const actions={
 pat:[0,5,1,2,'给奶蛙摸了摸头。'],poke:[0,2,0,1,'戳了一下软肚皮。'],
 tease:[-1,4,-2,2,'逗得奶蛙笑出了声。'],nap:[-2,3,35,2,'抱着枕头打了个盹。'],
 chat:[0,3,0,1,'和奶蛙说了会儿悄悄话。'],feed:[0,0,3,3,''],
 fish:[-3,6,-4,4,''],rain:[-4,9,-5,5,''],leaf:[0,4,0,2,'在草地上捡到了幸运草。']
}
export function act(s,key,value,now){
 const [full,joy,energy,bond,msg]=actions[key]
 let text=msg, fill=full, fun=joy
 if(key==='feed'){
   if(!Object.hasOwn(food,value)||!s.items[value]) return '口袋里没有啦。'
   if(s.full>=99.5) return '肚皮快撑成球啦，歇一会儿吧。'
   s.items[value]--
   s.feedCount++
   const treat=food[value]
   fill=treat.fill
   fun=treat.fun
   text='和奶蛙分享了'+treat.name+'。'
 }
 if(key==='fish'||key==='leaf') {
   if(!Object.hasOwn(finds,value)) return '水面静悄悄的。'
   s.items[value]++
   if(key==='fish') text='在湖边钓到了'+finds[value].name+'。'
 }
 if(key==='rain'){
   const count=clamp(Math.floor(value)||0,0,50)
   s.record=Math.max(count,s.record)
   const prize=Math.floor(count/3)
   s.items.berry+=prize
   if(count>=10) s.items.milk++
   text='草莓雨接住 '+count+' 颗，收获 '+prize+' 颗草莓'+(count>=10?'和一瓶牛奶':'')+'。'
 }
 s.full=clamp(s.full+fill)
 s.joy=clamp(s.joy+fun)
 s.energy=clamp(s.energy+energy)
 s.bond+=bond
 note(s,text,now)
 return ''
}
export function sceneDecision(s,roll){
 if(s.energy<25) return 'sleep'
 if(s.full<30&&roll<.55) return 'hungry'
 if(roll<.25) return 'wander'
 if(roll<.44) return 'watch'
 if(roll<.60) return 'bounce'
 if(roll<.78) return 'look'
 return 'think'
}
export function catchAt(fraction,center){
 const distance=Math.abs(fraction-center)
 return distance>.14?null:distance<.027?'gold':distance<.079?'blue':'shell'
}
