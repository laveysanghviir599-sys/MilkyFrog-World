import test from 'node:test'
import assert from 'node:assert/strict'
import {rain,fishing} from '../web/games.js'
import {fresh,act} from '../web/world.js'

// Small host with a controllable frame clock, no browser or timers required.
function harness(t){
 const nodes=new Map(),queue=new Map(),fruit=new Set(),events=[]
 let id=0
 const node=()=>({style:{},focus(){},setAttribute(){},append(el){fruit.add(el)},remove(){fruit.delete(this)}})
 const document={
   querySelector(key){if(!nodes.has(key))nodes.set(key,node());return nodes.get(key)},
   createElement:node
 }
 const original=new Map()
 for(const [k,v] of Object.entries({document,requestAnimationFrame:f=>{queue.set(++id,f);return id},cancelAnimationFrame:i=>queue.delete(i)})){
   original.set(k,globalThis[k])
   globalThis[k]=v
 }
 t.after(()=>{for(const [k,v] of original)if(v===undefined)delete globalThis[k];else globalThis[k]=v})
 const state=fresh(0)
 const host={state,panel:label=>events.push(label),sound:{tone(){}},say(){},award:(key,value)=>act(state,key,value,0)}
 function step(t){
   const callbacks=[...queue.values()]
   queue.clear()
   callbacks.forEach(f=>f(t))
 }
 return {host,events,step,fruit,queue,n:document.querySelector}
}

test('15 second rain credits only collected berries, exactly once per input',t=>{
 const {host,events,step,fruit,queue,n}=harness(t)
 const stop=rain(host)
 n('[data-go="rainStart"]').onclick()
 const start=performance.now()
 for(let k=0;k<11;k++){
   step(start+k*780)
   const f=[...fruit][0]
   f.onpointerdown()
   f.onclick()
 }
 step(start+15010)
 assert.equal(host.state.record,11)
 assert.equal(host.state.items.milk,4)
 assert.equal(host.state.items.berry,9)
 assert.equal(events.at(-1),'雨停啦')
 assert.equal(queue.size,0)
 stop()
})
test('cancelling rain clears pending frames without awarding prizes',t=>{
 const {host,n,queue,step}=harness(t)
 const stop=rain(host)
 n('[data-go="rainStart"]').onclick()
 stop()
 step(performance.now()+16000)
 assert.equal(queue.size,0)
 assert.equal(host.state.log.length,1)
})
test('fishing awards a goldfish when the float crosses the center',t=>{
 const {host,n,events,step,queue}=harness(t)
 const stop=fishing(host)
 const center=parseFloat(n('#target').style.left)/100+.14
 step(performance.now()+Math.acos((.5-center)/.48)/.00275)
 n('[data-go="hook"]').onclick()
 stop()
 assert.equal(events.at(-1),'钓到啦！')
 assert.equal(host.state.items.gold,1)
 assert.equal(queue.size,0)
})
