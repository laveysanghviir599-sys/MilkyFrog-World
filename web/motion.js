// All distances are 2D drawing units. The standing character is 400 units tall.
// Signed turns pass through profile (±1) before arriving at the back (±2).
export const unit=x=>Math.min(1,Math.max(0,x))
export const mix=(a,b,t)=>a+(b-a)*t
export function ease(x){
 const p=unit(x)
 return p*p*(3-2*p)
}
const ramp=(t,a,b)=>ease((t-a)/(b-a))
const pulse=(p,a,b,c,d)=>ramp(p,a,b)*(1-ramp(p,c,d))
const {sin,cos,abs,PI}=Math

export function route(distance,energy=80){
 const steps=Math.max(2,Math.ceil(abs(distance)/49)+1)
 const stepMs=mix(375,285,unit(energy/100))
 return {distance,steps,stepMs,duration:790+stepMs*steps}
}
// World contact points never move during stance. Only the airborne foot
// interpolates between contacts. The first and last steps collect the feet.
export function gait(plan,ms){
 const {steps,stepMs,distance,duration}=plan
 const u=unit((ms-380)/(stepMs*steps))*steps
 const index=Math.min(steps-1,Math.floor(u)),p=u-index
 const stride=distance/(steps-1)
 const root=stride*(u<1?u*u*.5:u>steps-1?steps-1-(steps-u)**2*.5:u-.5)
 const lift=sin(PI*p)**2
 const foot=side=>{
   const active=(index%2===0)===(side===Math.sign(distance||1))
   const prev=active?Math.max(0,index-1):index
   const next=active?Math.min(steps-1,index+1):index
   return {x:mix(prev,next,ease(p))*stride-root,up:active?lift:0}
 }
 const t=duration-ms
 return {root,index,p,lift,L:foot(-1),R:foot(1),
    body:ramp(ms,50,380)*ramp(t,60,410),
    head:ramp(ms,0,290)*ramp(t,135,410)}
}
export function neutral(){
 return {
   yaw:0,head:0,tilt:0,lean:0,sway:0,drop:0,duck:0,chin:0,hop:0,
   gaze:0,eyeY:0,blink:0,squint:0,lid:0,open:0,grin:0,flush:0,
   cheek:0,pout:0,belly:0,glug:0,
   lx:0,ly:0,rx:0,ry:0,lp:0,rp:0,
   leftTurn:0,rightTurn:0,left:0,right:0,leftUp:0,rightUp:0,leftToe:0,rightToe:0,
   lSwing:0,rSwing:0,stretch:0,sticker:0,bite:0,sip:0,crumb:0,
   sleep:0,reach:0,friend:0
 }
}
export function blend(a,b,k){
 const out={}
 for(const key in b)out[key]=mix(a[key],b[key],k)
 return out
}
function reach(s,side,x,y,weight){
 s[side+'x']=x*weight
 s[side+'y']=y*weight
 s[side+'p']=weight
}
// Turn one planted foot at a time. The hip can turn independently.
function pivot(s,progress,dir,angle=1){
 const step=Math.min(1,Math.floor(progress))
 for(const d of [-1,1]){
   const foot=d<0?'left':'right'
   const k=unit((progress-step)*2-(dir===d?0:1))
   s[foot+'Turn']=dir*(step+ease(k))*angle
   s[foot+'Up']+=12*sin(k*PI)**2
 }
}
// A pose can be sampled at any time, including when recording a contact sheet.
export function poseAt(action,p,seconds,input={}){
 const s=neutral()
 const {side=1,energy=80,joy=80,full=60,touch=0,gaze=0,eyeY=0,blink=0}=input
 const sleepy=unit((45-energy)/36)
 const breath=sin(seconds*2.24)+.24*sin(seconds*4.31)
 const rest=sin(seconds*1.39)
 s.belly=breath*1.48+(full-65)*.033
 s.duck=-breath*1.56+sleepy*7
 s.lean=rest*1.7
 s.sway=.9*sin(seconds*1.26)
 s.tilt=rest*.017
 s.gaze=gaze
 s.eyeY=eyeY
 s.head=gaze*.115
 s.lid=sleepy*.64+unit((40-joy)/40)*.21
 s.blink=blink
 const w=pulse(p,0,.19,.74,1)
 const fast=pulse(p,0,.1,.75,1)
 const swivel=side*fast
 switch(action){
 case 'wander':{
   const {plan,ms}=input
   const a=gait(plan,ms)
   const dir=Math.sign(plan.distance||1)
   const stride=unit(abs(plan.distance)/(plan.steps-1)/40)
   const turn=dir*(.49+.44*stride)
   s.head=turn*a.head
   s.yaw=turn*a.body
   s.gaze=dir*a.head
   s.left=a.L.x;s.right=a.R.x
   s.leftUp=a.L.up*(13+9*stride);s.rightUp=a.R.up*(13+9*stride)
   s.leftToe=a.L.up*(a.p-.53)*dir
   s.rightToe=a.R.up*(a.p-.53)*dir
   s.sway=(a.R.up-a.L.up)*-3
   s.drop=3*a.body-a.lift*8
   s.duck=3*a.body-4*a.lift
   s.lean=dir*(7*a.body+2*a.lift)
   s.tilt=dir*(.04+.026*cos(a.p*PI*2))*a.body
   s.lSwing=-a.L.x*.86;s.rSwing=-a.R.x*.86
   pivot(s,a.body,dir,abs(turn))
   break
 }
 case 'watch':case 'prank':{
   const head=pulse(p,0,.28,.63,.93)
   const body=pulse(p,.045,.34,.66,1)
   s.head=side*head*(action==='prank'?1.82:2)
   s.yaw=side*body*2
   s.gaze=side*fast
   s.duck=sin(body*PI)*6
   s.chin=-3*head
   s.sway=sin(body*PI*2)*side*5
   pivot(s,body*2,side)
   if(action==='prank'){
     s.sticker=pulse(p,.26,.36,.66,.87)
     s.head-=side*.48*pulse(p,.4,.55,.64,.74)
     s.lean=side*12*sin(p*19)*w
     s.lSwing=-42*w;s.rSwing=34*w
     s.lid=fast
   }
   break
 }
 case 'look':case 'glance':
   s.gaze=side*fast
   s.head=side*pulse(p,.06,.32,.63,.94)*(action==='look' ? .88 : .27)
   s.yaw=side*pulse(p,.16,.43,.58,1)*(action==='look' ? .6:.19)
   s.lid=fast*(action==='glance'?1:.42)
   if(action==='look')pivot(s,pulse(p,.16,.43,.58,1),side,.54)
   s.lean=swivel*9;s.tilt=swivel*.09;s.pout=w*.9
   break
 case 'pat':
   s.head=-.13*w+touch*.15
   s.squint=fast;s.lid=0;s.flush=fast*.95
   s.cheek=w*.98;s.pout=.82*w
   s.tilt=(touch*.23+.1*sin(p*8))*fast
   s.lean=(touch*21+6*sin(p*8))*fast
   s.drop=w*8;s.duck=(10+4*cos(p*12))*w
   s.chin=-6*w;s.belly+=w*2
   reach(s,'l',-36,215+4*sin(11*p),w)
   reach(s,'r',36,218-4*sin(11*p),w)
   break
 case 'poke':{
   const flinch=sin(PI*Math.pow(p,.72))*Math.exp(-3*p)*2.25
   s.belly-=flinch*12;s.lean=-side*flinch*10;s.duck=-flinch*10
   s.open=flinch*.54;s.gaze=side*w;s.eyeY=w
   s.lSwing=-flinch*34;s.rSwing=flinch*34
   s.drop=sin(p*12)*w*4
   s.head=side*w*.27;s.tilt=-side*w*.16
   break
 }
 case 'laugh':{
   const laugh=pulse(p,.045,.145,.84,.98)
   const beat=sin(PI*(p*15.9+.32*sin(6*p)))**2
   s.open=laugh*(.7+.3*beat)
   s.squint=fast;s.head=-.08*w;s.flush=.52*w
   s.grin=laugh;s.cheek=.38*w;s.chin=-9*laugh
   s.tilt=(.13+.04*sin(p*22))*laugh
   s.lean=17*laugh+sin(p*20)*5*w
   s.drop=(6+6*beat)*w;s.duck=(9*beat-7)*w
   s.belly+=w*(5-4*beat)
   reach(s,'l',-64+sin(p*20)*12,135+beat*9,pulse(p,.015,.18,.67,.97))
   reach(s,'r',32,202-10*beat,w)
   break
 }
 case 'whisper':case 'chat':{
   const syllable=sin(PI*(p*8+.25*sin(p*10)))**2
   s.open=(.1+syllable*.56)*fast
   s.chin=w*3;s.lean=swivel*9;s.tilt=-swivel*.095
   s.duck=w*(3+2*syllable)
   if(action==='whisper'){
     s.grin=w;s.head=.15*w;s.gaze=.9*w
     s.lid=.56*w
     reach(s,'l',-29,104,w)
   }else reach(s,side===1?'r':'l',side*(109+sin(p*16)*16),108+sin(p*7)*9,w)
   break
 }
 case 'eat':{
   const milk=input.food===11
   const catchIt=pulse(p,.01,.20,milk ? .69 : .53,milk ? .89 : .84)
   const bite=milk?pulse(p,.21,.39,.51,.7):pulse(p,.18,.41,.47,.67)
   const chew=milk?0:pulse(p,.47,.55,.77,.87)*sin((p-.47)*PI*10)**2
   s.reach=catchIt;s.bite=milk?bite:ramp(p,.17,.46);s.sip=milk?bite:0
   s.crumb=milk?0:pulse(p,.42,.46,.52,.68)
   s.eyeY=pulse(p,.01,.12,.33,.48)
   s.gaze=-.32*w;s.head=-.08*catchIt
   s.chin=5*catchIt-(milk?14:4)*bite
   s.open=(milk ? .45:1)*pulse(p,.23,.4,.44,.53)+.12*chew
   s.squint=pulse(p,.41,.55,.81,.98)
   s.cheek=(.42+chew*.67)*pulse(p,.42,.52,.77,.88)
   s.flush=.63*pulse(p,.52,.7,.83,.99)
   s.duck=8*catchIt-(milk?13:5)*bite+chew*5
   s.glug=pulse(p,.73,.8,.82,.91)+(milk?pulse(p,.42,.46,.48,.54)*.75:0)
   s.belly+=4*ramp(p,.77,.93)*(1-ramp(p,.94,1))
   s.drop=catchIt*5
   const holdY=201-84*bite+chew*14-27*s.sip
   reach(s,'l',-35+11*bite-16*s.sip,holdY,catchIt)
   reach(s,'r',35-11*bite-9*s.sip,holdY+3,catchIt)
   break
 }
 case 'sleep':{
   const snore=.5+.5*sin(seconds*3.1)
   s.blink=fast;s.sleep=fast;s.tilt=-.22*w;s.head=0
   s.chin=7*w;s.drop=25*w;s.duck=(17+5*snore)*w
   s.belly+=4*w*snore;s.lean=-13*w;s.open=.24*snore*w
   reach(s,'l',-13,215,w);reach(s,'r',17,223,w)
   break
 }
 case 'visit':{
   const raise=pulse(p,.075,.34,.75,.96)
   const landing=pulse(p,.12,.41,.66,.91)
   s.friend=landing*side
   s.gaze=side*fast
   s.eyeY=.48*raise
   s.head=side*pulse(p,.02,.21,.84,.99)*.42
   s.yaw=side*raise*.055
   s.tilt=-side*raise*.083
   s.lean=side*raise*(8+4*landing)
   s.chin=4*raise
   s.stretch=.48*raise
   s.flush=.49*landing
   s.duck=3*landing
   reach(s,side<0?'l':'r',side*134,112+4*landing+2*sin(p*15),raise)
   break
 }
 case 'stretch':
   s.stretch=w
   s.squint=w;s.duck=-9*w;s.chin=-6*w;s.open=.8*w
   s.tilt=sin(6*p)*.12*w
   reach(s,'l',-117,66,fast);reach(s,'r',117,59,w)
   break
 case 'hungry':case 'think':
   s.eyeY=action==='hungry'?w:-.8*w
   s.chin=action==='hungry'?8*w:-4*w
   s.gaze=swivel*.89;s.head=swivel*.18
   s.tilt=swivel*.14;s.lean=swivel*6
   s.lid=.4*w;s.pout=w
   if(action==='hungry'){
     reach(s,'r',48+23*cos(14*p),215+19*sin(14*p),w)
     s.belly+=3*w
   }else reach(s,'l',-26,103,w)
   break
 case 'bounce':{
   const flight=unit((p-.19)/.51)
   const crouch=pulse(p,0,.13,.15,.26)+pulse(p,.62,.74,.76,.99)
   s.hop=4*flight*(1-flight)*32
   s.drop=crouch*14;s.duck=crouch*7
   s.leftUp=s.hop*.36;s.rightUp=s.hop*.24
   s.lSwing=-s.hop*1.5;s.rSwing=s.hop*1.5
   s.open=.4*w;s.squint=crouch;s.flush=.36*w
   break
 }
 }
 return s
}
