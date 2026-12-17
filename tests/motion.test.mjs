import test from 'node:test'
import assert from 'node:assert/strict'
import {gait,route,poseAt,neutral} from '../web/motion.js'
import {legPose,armPose,fingertip} from '../web/limbs.js'
import {section} from '../web/skin.js'
import {Actor} from '../web/actor.js'
import {readFileSync} from 'node:fs'

const almost=(x,y)=>assert.ok(Math.abs(x-y)<.00001,x+' ≠ '+y)
test('left and right walks land exactly on target, with a stationary support foot',()=>{
 for(const d of [-521,-52,-12,17,142,389]){
   const plan=route(d)
   almost(gait(plan,0).root,0)
   almost(gait(plan,plan.duration).root,d)
   for(let step=0;step<plan.steps;step++){
     const support=step%2===0?-Math.sign(d):Math.sign(d)
     let anchor
     for(let k=0;k<30;k++){
       const ms=380+plan.stepMs*(step+k/30)
       const pose=poseAt('wander',ms/plan.duration,ms/1000,{plan,ms})
       const planted=legPose(pose,support)
       const x=gait(plan,ms).root+planted.x
       anchor??=x
       almost(planted.up,0)
       almost(x,anchor)
     }
   }
 }
})
test('turns lead with the head and pivot one foot at a time',()=>{
 for(const side of [-1,1]){
   const first=poseAt('watch',.07,.1,{side})
   assert.ok(Math.abs(first.head)>Math.abs(first.yaw))
   for(let i=0;i<=200;i++){
     const s=poseAt('watch',i/200,i/50,{side})
     almost(Math.min(s.leftUp,s.rightUp),0)
   }
   const back=poseAt('watch',.5,2,{side})
   assert.equal(back.yaw,2*side)
   assert.equal(back.leftTurn,back.yaw)
   assert.equal(back.rightTurn,back.yaw)
 }
})
test('a stroke follows the touch, closes both eyes, and keeps feet down',()=>{
 const l=poseAt('pat',.5,1,{touch:-1}),r=poseAt('pat',.5,1,{touch:1})
 assert.ok(l.lean<-10&&r.lean>10&&l.tilt<0&&r.tilt>0)
 assert.ok(l.flush>.5&&r.squint>.9)
 for(const side of [-1,1])almost(legPose(l,side).y,380)
})
test('feeding has a pickup, bite, cheek movement and swallow, with a distinct sip',()=>{
 const sample=(p,food=0)=>poseAt('eat',p,2*p,{food})
 assert.ok(sample(.19).reach>.75&&sample(.19).open===0)
 assert.ok(sample(.41).open>.9&&sample(.41).bite>.8)
 assert.ok(sample(.6).cheek>.3&&sample(.82).glug>.8)
 assert.equal(sample(.45).sip,0)
 assert.ok(sample(.45,11).sip>.95)
})
test('laughing raises one hand, holds the belly, and opens the mouth',()=>{
 const s=poseAt('laugh',.48,1.4)
 assert.ok(s.grin>.9&&s.squint>.9&&s.open>.6)
 assert.ok(armPose(s,-1).wy<160)
 assert.ok(armPose(s,1).wy>180)
})
test('butterfly follows the fingertip on either side',()=>{
 for(const side of [-1,1]){
   const s=poseAt('visit',.52,2.8,{side})
   const tip=fingertip(s,side)
   assert.equal(s.friend,side)
   assert.ok((tip.x-216)*side>117&&tip.y<268)
   almost(poseAt('visit',1,5,{side}).friend,0)
 }
})
test('all scripted poses stay finite, including interrupted animation endpoints',()=>{
 const keys=Object.keys(neutral()),plan=route(220)
 for(const key of ['idle','wander','watch','prank','glance','pat','poke','look','laugh','whisper','chat','eat','sleep','visit','stretch','hungry','think','bounce']){
   for(let i=0;i<=50;i++){
     const p=i/50
     const s=poseAt(key,p,4*p,{ms:p*plan.duration,plan})
     assert.ok(keys.every(k=>Number.isFinite(s[k])),key)
     for(const side of [-1,1])assert.ok(Object.values(fingertip(s,side)).every(Number.isFinite))
     for(const y of [10,40,64,130,200,289,308]){
       const b=section(s,y)
       assert.ok(b.radius>0&&Math.abs(b.cx)+b.radius<160)
       assert.ok(b.cy+24>0&&b.cy+24<380)
     }
   }
 }
})
test('holding a stroke sustains contact and an interruption starts at the current pose',()=>{
 const a=new Actor({querySelector:()=>({getContext:()=>null})},{custom:true})
 a.trigger('pat',1800)
 a.stroke(-1)
 const held=a.sample(a.start+3500,false)
 assert.ok(held.squint>.9)
 a.trigger('poke')
 assert.deepEqual(a.sample(a.start,false),held)
})
test('audio cues are not duplicated and interrupted bites do not play later',()=>{
 const fired=[]
 const a=new Actor({querySelector:()=>({getContext:()=>null})},{custom:true},k=>fired.push(k))
 a.trigger('eat',2500,{food:0})
 for(const t of [1100,1120,1200,2100,2400])a.sample(a.start+t,false)
 assert.deepEqual(fired,['bite','swallow'])
 a.trigger('eat',2500,{food:0})
 a.sample(a.start+300,false)
 a.trigger('pat')
 a.sample(a.start+2500,false)
 assert.deepEqual(fired,['bite','swallow'])
})
test('the world does not mount a floating reaction player',()=>{
 const markup=readFileSync('web/index.html','utf8')
 assert.doesNotMatch(markup,/id="memory"|<video/)
})
test('the milk bottle is held upright before and after tipping at the mouth',()=>{
 const sample=p=>poseAt('eat',p,2.74*p,{food:11})
 for(const p of [.2,.7]){
   const s=sample(p)
   assert.equal(s.sip,0)
   assert.ok(s.reach>.98)
   assert.ok(armPose(s,1).wy>190)
 }
 const drink=sample(.46)
 assert.ok(drink.sip>.99&&drink.glug>.6)
 assert.ok(armPose(drink,1).wy<105)
 assert.equal(sample(1).reach,0)
})
test('eyes find a moving target before the head and attention relaxes when it stops',()=>{
 const actor=new Actor({querySelector:()=>({getContext:()=>null})},{custom:true})
 actor.look(1,-.5)
 const start=actor.start
 actor.nextLook=Infinity
 const sample=t=>actor.sample(start+t,false)
 sample(40)
 const first=sample(120)
 assert.ok(first.gaze>first.head*3)
 for(let i=160;i<1100;i+=40)sample(i)
 const following=sample(1100)
 assert.ok(following.lean>6&&following.chin< -1)
 for(let i=1140;i<3800;i+=40)sample(i)
 assert.ok(Math.abs(sample(3800).lean)<2)
})
test('a long head rub stays responsive on both sides and releases without snapping',()=>{
 const a=new Actor({querySelector:()=>({getContext:()=>null})},{custom:true})
 a.trigger('pat',1900)
 a.stroke(-1)
 for(let t=100;t<=2700;t+=100)a.sample(a.start+t,false)
 assert.ok(a.pose.lean< -10)
 a.stroke(1)
 for(let t=2800;t<=3800;t+=100)a.sample(a.start+t,false)
 const held=a.pose
 assert.ok(held.lean>10&&held.squint>.95)
 a.release()
 assert.deepEqual(a.sample(a.released,false),held)
 assert.equal(a.sample(a.start+2100,false).squint,0)
})
