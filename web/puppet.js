import {Skin,section} from './skin.js'
import {mix,unit,ease} from './motion.js'
import {oval,soft,armBuffer,armPose,legPose,drawArm,drawLeg,contact} from './limbs.js'

const {abs,cos,sin,PI}=Math
function crop(create,source,x,y,w,h,shape){
 const c=create(w,h),g=c.getContext('2d')
 if(shape){g.beginPath();shape(g);g.closePath();g.clip()}
 g.drawImage(source,x,y,w,h,0,0,w,h)
 return c
}
function details(create,imgs){
 const hand=crop(create,imgs.front,8,247,36,44,g=>{
   g.moveTo(0,0);g.lineTo(25,0);g.lineTo(36,29);g.lineTo(36,44);g.lineTo(0,44)
 })
 const hg=hand.getContext('2d')
 const mask=hg.createLinearGradient(0,0,0,12)
 mask.addColorStop(0,'#0000');mask.addColorStop(1,'#000')
 hg.globalCompositeOperation='destination-in'
 hg.fillStyle=mask;hg.fillRect(0,0,36,44)
 const laugh=crop(create,imgs.laugh,93,43,38,26,g=>{
   g.moveTo(1,1);g.quadraticCurveTo(19,3,37,1)
   g.bezierCurveTo(31,23,18,25,12,24)
   g.bezierCurveTo(4,23,3,12,1,1)
 })
 const smile=crop(create,imgs.whisper,85,47,33,17,g=>{
   g.moveTo(1,4);g.quadraticCurveTo(19,4,32,0)
   g.quadraticCurveTo(33,15,20,16);g.quadraticCurveTo(5,17,1,4)
 })
 const eyelid=crop(create,imgs.blush,89,68,49,14,g=>{
   g.moveTo(0,12);g.bezierCurveTo(6,-2,39,-4,49,13);g.quadraticCurveTo(20,9,0,12)
 })
 const glance=crop(create,imgs.glance,58,138,81,52,g=>{
   g.moveTo(1,10);g.quadraticCurveTo(5,-6,39,5);g.lineTo(80,16)
   g.quadraticCurveTo(70,58,29,49);g.quadraticCurveTo(1,45,1,10)
 })
 // The label is unobstructed in frame 28 of the supplied prank strip.
 const label=create(36,51)
 const lg=label.getContext('2d')
 lg.rotate(-.363)
 lg.drawImage(imgs.prank,-4*216-171,-4*216-106)
 return {...imgs,arm:armBuffer(create),hand,laugh,smile,eyelid,glance,label}
}
function eye(g,img,dir,s,k){
 const gaze=s.gaze, y=s.eyeY
 const closure=unit(Math.max(s.blink,s.squint))
 const lid=unit(s.lid)
 g.save()
 g.scale(k,1)
 if(closure<.92){
   g.save()
   g.beginPath()
   g.ellipse(0,0,10,11.3,0,0,2*PI)
   g.clip()
   const lift=closure*10.7
   const top=-11+lift+lid*7.5*(1-closure)
   g.beginPath()
   g.moveTo(-12,top-dir*lid*2)
   g.quadraticCurveTo(0,top-3,12,top+dir*lid*2)
   g.lineTo(12,11-lift);g.lineTo(-12,11-lift);g.closePath();g.clip()
   g.drawImage(img.front,dir<0?91:140,30,20,22,-10,-11,20,22)
   if(abs(gaze)+abs(y)>.05){
     const iris=g.createRadialGradient(0,0,1,0,1,11)
     iris.addColorStop(0,'#83b757');iris.addColorStop(.75,'#8cbb59');iris.addColorStop(1,'#4f7837')
     oval(g,0,.5,8,8.7,iris)
     g.drawImage(img.front,dir<0?95:144,35,12,13,-6+gaze*3.45,-6+y*2.9,12,13)
   }
   if(lid>.45&&s.lid>.65){
     g.globalAlpha=ease((lid-.65)/.35)
     g.scale(gaze>0?-1:1,1)
     g.drawImage(img.glance,-10,-6,21,16)
   }
   g.restore()
   if(lid>.18&&closure<.8){
     g.save();g.globalAlpha=lid
     g.lineWidth=2.4;g.lineCap='round';g.strokeStyle='#452018'
     g.beginPath();g.moveTo(-9,top-dir*lid*1.6);g.quadraticCurveTo(0,top-2,9,top+dir*lid*1.6);g.stroke()
     g.restore()
   }
 }
 if(closure>.5){
   g.globalAlpha=ease((closure-.5)/.5)
   g.scale(dir,1)
   soft(g,0,2,14,7,'#b052225e')
   if(s.squint>.42)g.drawImage(img.eyelid,-11,-3,22,6)
   else {
     g.lineWidth=1.8;g.lineCap='round';g.strokeStyle='#5a351c'
     g.beginPath();g.moveTo(-8,0);g.quadraticCurveTo(0,5,8,0);g.stroke()
   }
 }
 g.restore()
}
function mouth(g,img,s){
 const open=unit(s.open)
 if(s.grin>.13){
   if(s.grin>.65&&s.open>.67)g.drawImage(img.laugh,-22,0,44,30*open)
   else{
     g.rotate(.095)
     g.drawImage(img.smile,-19,-3,38,(.45+open*.7)*19)
   }
   return
 }
 if(open<.06&&s.pout<.07){
   g.beginPath()
   g.moveTo(-16,-1);g.bezierCurveTo(-10,1,10,1,16,-1)
   g.bezierCurveTo(9,3,-10,3,-16,-1)
   g.fillStyle='#67361b';g.fill()
   return
 }
 const w=(16-5*s.pout-6*s.sleep)*(1-open*.16)
 const h=2.1+open*21,a=2.6-s.pout*7
 g.save()
 g.beginPath()
 g.moveTo(-w,-a*.5)
 g.quadraticCurveTo(0,a*.6-open*7,w,-a*.5)
 g.bezierCurveTo(w*.75,h*.96,-w*.71,h*.96,-w,-a*.5)
 g.fillStyle='#441c16'
 g.fill()
 if(open>.12){
   g.clip();oval(g,-1,h*.75,w*.73,open*6,'#de8170')
 }
 g.restore()
}
function face(g,art,s){
 const yaw=s.head,t=abs(yaw),dir=Math.sign(yaw)
 if(t>=1.34)return
 const crown=section(s,42),jaw=section(s,64)
 const angle=Math.min(1,t)
 const lead=sin(angle*PI/2)
 const near=dir*lead
 g.save()
 g.translate(crown.cx,crown.cy+s.chin)
 g.rotate(s.tilt)
 for(const d of [-1,1]){
   const far=d*dir>0
   const width=(far?1-ease((t-.19)/.43):1-.29*angle)*(1-.15*unit(-s.chin/10))
   const fade=far?1-ease((t-.32)/.37):1-ease((t-1.02)/.27)
   if(fade<.02)continue
   const ex=near*27+d*(24.5*(1-angle**1.7)-Math.max(0,-s.chin)*.36)
   g.save()
   g.globalAlpha=fade
   g.translate(ex,0)
   if(s.flush>.02){
     g.save();g.globalAlpha=fade*s.flush
     soft(g,d*5,18,16,14,'#f04431cb')
     g.restore()
   }
   eye(g,art,d,s,width)
   g.restore()
 }
 g.restore()
 const lipX=jaw.cx+near*(jaw.radius-5)
 const lipY=jaw.cy+s.chin-2
 g.save()
 g.translate(lipX,lipY);g.rotate(s.tilt)
 g.scale(1-.76*lead**2,1)
 g.globalAlpha=1-ease((t-.96)/.18)
 mouth(g,art,s)
 g.restore()
}
function prop(g,art,s,food){
 if(!art.icons||s.reach<=0||s.bite>=1&&s.crumb<=0&&s.sip<=0)return
 const jaw=section(s,64)
 const u=s.bite
 if(food===11){
   // Pin the open rim to the lip, then carry the bottle back with both hands.
   const angle=s.sip*(1.39+.08*s.glug)
   const x=mix(0,jaw.cx-5-20*sin(angle),u)
   const y=mix(197+s.drop,jaw.cy+s.chin+2+20*cos(angle),u)
   g.save()
   g.globalAlpha=ease((s.reach-.28)/.62)
   g.translate(x,y);g.rotate(angle)
   g.drawImage(art.icons,610,434,116,138,-21,-20,42,50)
   oval(g,0,-20,12.5,2.7,'#c9b699')
   oval(g,0,-20,10,1.7,'#fff5e1')
   g.restore()
   return
 }
 const eat=1-ease((u-.86)/.14)
 const scale=ease((s.reach-.18)/.62)*eat
 const x=mix(-8,jaw.cx-3,u)
 const y=mix(195+s.drop,jaw.cy+s.chin+10,u)
 g.save()
 g.translate(x,y)
 g.rotate(-.21*(1-u))
 const r=(food===10?36:32)*scale
 if(r>0)g.drawImage(art.icons,food%4*192,Math.floor(food/4)*192+(food===0?6:0),192,192,-r,-r,r*2,r*2)
 g.restore()
 if(s.crumb>0){
   g.save();g.globalAlpha=s.crumb
   for(const i of [-1,1])oval(g,x+i*(17+14*(1-s.crumb)),y+8+17*(1-s.crumb),2.4,2.4,food===0?'#d54e36':'#be692c')
   g.restore()
 }
}
function sticker(g,s,art){
 const b=section(s,174)
 g.save();g.globalAlpha=s.sticker
 g.translate(b.cx,b.cy);g.rotate(-.16)
 g.shadowColor='#71381377';g.shadowBlur=4;g.shadowOffsetY=3
 g.drawImage(art.label,-34,-35,68,96)
 g.restore()
}
export class Puppet{
 constructor(images,create){
   this.art=details(create,images)
   this.skin=new Skin(create,images)
 }
 draw(g,s,food){
   const legs=[-1,1].map(d=>legPose(s,d)).sort((a,b)=>b.depth-a.depth)
   const arms=[-1,1].map(d=>armPose(s,d)).sort((a,b)=>b.depth-a.depth)
   g.save()
   g.translate(216,140)
   g.save();g.globalAlpha=1-s.hop*.013
   soft(g,1,405,139,18,'#4c2c09a1')
   for(const leg of legs)contact(g,leg,s.hop)
   g.restore()
   g.translate(0,-s.hop)
   for(const leg of legs)drawLeg(g,leg,this.art)
   for(const a of arms)drawArm(g,a,this.art)
   this.skin.draw(g,s)
   face(g,this.art,s)
   if(s.sticker>0)sticker(g,s,this.art)
   for(const a of arms){
     const opacity=unit(Math.max(a.pull*8,a.far?0:ease((a.profile-.07)/.12)))
     if(!opacity)continue
     g.save();g.globalAlpha=opacity
     if(Math.abs(a.wx-s.sway)<77)soft(g,a.wx,a.wy+11,26,20,'#79380851')
     drawArm(g,a,this.art,true)
     g.restore()
   }
   if(food!==undefined)prop(g,this.art,s,food)
   if(s.sleep>.2){
     g.fillStyle='#fff';g.shadowColor='#38280477';g.shadowBlur=5
     for(let i=0;i<3;i++){
       g.font='bold '+(17+5*i)+'px system-ui'
       g.globalAlpha=s.sleep*(1-.2*i)
       g.fillText('z',50+i*15,52-23*i+s.duck*1.2)
     }
   }
   g.restore()
 }
}
