import {fingertip} from './limbs.js'
import {Puppet} from './puppet.js'
import {poseAt,route,gait,neutral,blend,mix,ease,unit} from './motion.js'
// A renderer consumes action names and a clock, never game state or storage.
import {clamp} from './world.js'
const PI=Math.PI
export const clips={prank:[36,'rustle'],whisper:[36,'shout'],glance:[25],blush:[19],turn:[15],laugh:[45,'giggle']}
export async function loadArt(pack){
 if(pack.version!==1) throw Error('角色包版本错误')
 const images={}
 if(pack.custom){
   const img=new Image()
   if(!/^data:image\/(?:png|webp);base64,/.test(pack.custom))throw Error('仅支持 PNG 或 WebP')
   img.src=pack.custom
   await img.decode()
   if(img.naturalWidth>4096||img.naturalHeight>4096)throw Error('图片过大')
   const canvas=document.createElement('canvas')
   canvas.height=416
   canvas.width=Math.min(382,Math.round(img.naturalWidth/img.naturalHeight*400))
   canvas.getContext('2d').drawImage(img,0,8,canvas.width,400)
   return {custom:true,front:canvas,side:canvas,back:canvas,avatar:img}
 }
 await Promise.all(['front','side','back','avatar','laugh','whisper','blush','glance','prank'].map(async key=>{
   if(!pack[key]?.startsWith('data:image/webp;base64,')) throw Error('缺少图片 '+key)
   const im=new Image()
   im.src=pack[key]
   await im.decode()
   images[key]=im
 }))
 for(const k of ['tap','giggle','rustle','reply','shout','thud']) if(!pack[k]?.startsWith('data:audio/mpeg;base64,')) throw Error('缺少音效')
 if(!pack.movie?.startsWith('data:video/mp4;base64,')) throw Error('缺少短片')
 images.icons=new Image()
 images.icons.src=window.mfwArt?.icons||'./art/icons.webp'
 await images.icons.decode()
 return images
}
function surface(width,height){
 const c=document.createElement('canvas')
 c.width=width;c.height=height
 return c
}

export class Actor{
 constructor(host,images,cue=()=>{}){
   this.host=host
   this.images=images
   this.cue=cue
   this.ctx=host.querySelector('#sprite').getContext('2d')
   if(!images.custom)this.puppet=new Puppet(images,surface)
   this.pos=.5
   this.pose=neutral()
   this.needs={energy:80}
   this.last=performance.now()
   this.nextBlink=this.last+1950
   this.nextLook=this.last+2450
   this.pointerUntil=0
   this.gaze=[0,0]
   this.eyes=[0,0]
   this.attention=0
   this.focus=0
   this.touch=0
   this.trigger('idle')
 }
 trigger(action,duration=1400,options={}){
   this.previous=this.pose
   this.action=action
   this.start=performance.now()
   this.options=options
   this.step=0
   this.released=undefined
   this.held=false
   this.fired=0
   this.from=this.pos
   this.duration=duration
   if(action==='wander'){
     const height=Math.max(100,this.host.getBoundingClientRect().height)
     this.plan=route((options.to-this.pos)*innerWidth*400/height,this.needs.energy)
     this.duration=this.plan.duration
   }
 }
 get busy(){return this.action!=='idle'&&(this.held||performance.now()-this.start<this.duration)}
 look(x,y){
   this.gaze=[clamp(x,-1,1),clamp(y,-1,1)]
   this.pointerUntil=performance.now()+1750
 }
 stroke(x){
   if(this.action!=='pat')return
   this.held=true
   this.target=clamp(x,-1,1)
 }
 release(){
   if(!this.held)return
   this.held=false
   // Continue from the held pose before relaxing back into the standing pose.
   this.previous=this.pose
   this.start=Math.max(this.start,performance.now()-this.duration*.57)
   this.released=performance.now()
 }
 sample(time,reduced){
   const dt=clamp(time-this.last,0,80)
   this.last=time
   const ms=Math.max(0,time-this.start)
   const p=this.held?Math.min(.51,ms/this.duration):unit(ms/this.duration)
   const mode=p===1?'idle':this.action
   if(time>this.nextLook && time>this.pointerUntil){
     this.gaze=Math.random()<.45?[0,0]:[Math.random()*1.64-.82,Math.random()-.46]
     this.nextLook=time+800+Math.random()*2400
   }
   const blinkMs=175+unit((50-this.needs.energy)/40)*100
   const blink=Math.sin(PI*unit((time-this.nextBlink)/blinkMs))
   if(time>this.nextBlink+blinkMs)this.nextBlink=time+(Math.random()<.12?140:2200+Math.random()*3450)
   const speed=1-Math.exp(-dt/72)
   for(let i=0;i<2;i++)this.eyes[i]=mix(this.eyes[i],this.gaze[i],speed)
   // Eyes acquire a target quickly, then the head catches up. Let attention
   // fade if the pointer is parked so autonomous looks can take over.
   this.attention=mix(this.attention,this.eyes[0],1-Math.exp(-dt/240))
   this.focus=mix(this.focus,!reduced&&time<this.pointerUntil?1:0,1-Math.exp(-dt/345))
   this.touch=mix(this.touch,this.held?this.target:0,1-Math.exp(-dt/118))
   const input={...this.needs,...this.options,plan:this.plan,ms,blink,touch:this.touch,gaze:this.eyes[0],eyeY:this.eyes[1]}
   const sample=poseAt(mode,p,time/1000,input)
   if(mode==='idle'){
     const tracking=this.focus*(this.action==='idle'?1:ease((ms-this.duration)/320))
     const lead=this.attention*tracking
     sample.head+=lead*.19
     sample.lean+=lead*8
     sample.tilt+=lead*.079
     sample.chin+=this.eyes[1]*tracking*4
   }
   if(this.action==='wander'){
     const walk=gait(this.plan,ms)
     const k=this.plan.distance?walk.root/this.plan.distance:1
     this.pos=mix(this.from,this.options.to,k)
     const steps=Math.min(this.plan.steps,Math.floor(Math.max(0,ms-380)/this.plan.stepMs))
     if(steps>this.step&&p<1&&!reduced)this.cue('step',steps)
     this.step=steps
   }
   if(mode==='eat'){
     if(this.fired===0&&p>=.438){this.fired++;this.cue('bite',this.options.food)}
     if(this.fired===1&&p>=.79){this.fired++;this.cue('swallow')}
   }
   if(mode==='bounce'&&!this.fired&&p>=.7){this.fired++;this.cue('land')}
   if(this.held){
     sample.duck+=1.65*Math.sin(ms*.009)
     sample.chin-=1.3*this.touch
     const nuzzle=ease((ms-770)/610)*Math.sin(ms*.0038)
     sample.lean+=nuzzle*5
     sample.tilt+=nuzzle*.064
     sample.drop-=3*nuzzle
   }
   if(reduced){
     for(const key of ['hop','tilt','lean','drop','sway','duck','leftUp','rightUp','left','right','lSwing','rSwing'])sample[key]*=.12
     sample.belly*=.12
   }
   const transition=Math.min(ms,time-(this.released??-Infinity))
   this.pose=blend(this.previous,sample,ease(transition/175))
   return this.pose
 }
 landing(){
   const k=this.pose.friend
   if(!this.puppet||!k)return null
   const side=Math.sign(k)
   const pt=fingertip(this.pose,side)
   const box=this.ctx.canvas.getBoundingClientRect()
   return {side,weight:Math.abs(k),x:box.left+pt.x*box.width/432,y:box.top+pt.y*box.height/600-10}
 }
 draw(time,reduced=false){
   const s=this.sample(time,reduced)
   const x=clamp(this.pos,innerWidth<650 ? .30 : .28,innerWidth<650 ? .70 : .72)
   if(x!==this.screenPos){
     this.host.style.left=x*100+'%'
     this.screenPos=x
   }
   const g=this.ctx
   g.clearRect(0,0,432,600)
   if(this.puppet)this.puppet.draw(g,s,this.action==='eat'?this.options.food:undefined)
   else{
     g.save()
     g.translate(216,548)
     g.fillStyle='#412d2338'
     g.beginPath();g.ellipse(0,0,106,13,0,0,PI*2);g.fill()
     g.translate(s.lean,-s.hop+s.drop)
     g.rotate(s.tilt*.5)
     g.drawImage(this.images.front,-this.images.front.width/2,-408)
     g.restore()
   }
 }
}
