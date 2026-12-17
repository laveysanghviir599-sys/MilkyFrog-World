import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,act,level,restore,tick,sceneDecision,catchAt,mood} from '../web/world.js'
import {converse} from '../web/chat.js'
import {esc} from '../web/ui.js'

test('full belly and empty pantry do not consume food or award points',()=>{
 const s=fresh(0)
 s.full=100
 const before=structuredClone(s)
 assert.ok(act(s,'feed','milk',50))
 assert.deepEqual(s,before)
 s.full=70
 s.items.milk=0
 assert.ok(act(s,'feed','milk',60))
 assert.equal(s.items.milk,0)
 assert.equal(s.full,70)
})
test('feeding changes multiple needs and adds a memory',()=>{
 const s=fresh(0)
 assert.equal(act(s,'feed','pudding',60),'')
 assert.equal(s.items.pudding,1)
 assert.equal(s.full,88)
 assert.equal(s.bond,15)
 assert.match(s.log.at(-1).text,/布丁/)
})
test('growth and interaction history have bounds',()=>{
 const s=fresh(500)
 for(let i=0;i<200;i++)act(s,'pat',null,500+i)
 assert.equal(s.joy,100)
 assert.equal(level(s),9)
 assert.equal(s.log.length,180)
})
test('offline updates are gentle, never subtract earned fruit',()=>{
 const s=fresh(0)
 s.items.berry=1
 tick(s,600000)
 assert.equal(s.items.berry,3)
 s.items.berry=12
 tick(s,864000000)
 assert.equal(s.items.berry,12)
 assert.equal(s.full,12)
 assert.equal(s.energy,100)
 assert.equal(mood(s),'饿肚子')
})
test('prioritize needs over idle motion',()=>{
 const s=fresh(0)
 assert.equal(sceneDecision(s,.01),'wander')
 s.full=20
 assert.equal(sceneDecision(s,.01),'hungry')
 s.energy=12
 assert.equal(sceneDecision(s,.01),'sleep')
})
test('local dialogue remembers two facts after serialization and supports forgetting',async()=>{
 const s=fresh(3)
 await converse(s,'我叫小满',4)
 await converse(s,'我喜欢向日葵',5)
 const r=restore(JSON.parse(JSON.stringify(s)),8)
 assert.match(await converse(r,'我叫什么',10),/小满/)
 assert.match(await converse(r,'我喜欢什么',12),/向日葵/)
 await converse(r,'忘记我',14)
 assert.equal(r.like+r.name,'')
 assert.equal(r.chat.length,10)
})
test('messages are escaped and memory context is bounded',async()=>{
 const s=fresh(0)
 for(let i=0;i<52;i++)await converse(s,'<img src=x>',i)
 assert.equal(s.chat.length,80)
 assert.equal(esc(s.chat[0].text),'&lt;img src=x&gt;')
})
test('reject wrong version, clamp invalid imports, ignore additional keys',()=>{
 assert.throws(()=>restore({},12))
 const s=fresh(0)
 const restored=restore({...s,joy:-3,items:{...s.items,berry:Infinity,milk:-2},admin:true},42)
 assert.equal(restored.joy,0)
 assert.equal(restored.items.berry,6)
 assert.equal(restored.items.milk,0)
 assert.equal(restored.admin,undefined)
})
test('fishing zones distinguish rarity and misses',()=>{
 assert.deepEqual([.2,.38,.55,.5].map(x=>catchAt(x,.5)),[null,'shell','blue','gold'])
 const s=fresh(0)
 act(s,'fish','gold',1)
 assert.equal(s.items.gold,1)
})
test('berry rain rewards and personal best',()=>{
 const s=fresh(0)
 act(s,'rain',10,1);act(s,'rain',2,2)
 assert.equal(s.items.berry,9)
 assert.equal(s.items.milk,4)
 assert.equal(s.record,10)
})
