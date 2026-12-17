// Optional local visual review. Never include output in the release tree.
import {createRequire} from 'node:module'
import {existsSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {Puppet} from '../web/puppet.js'
import {poseAt,gait,route} from '../web/motion.js'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {atmosphere} from '../web/atmosphere.js'
import {fingertip} from '../web/limbs.js'
const output='local/奶蛙动作预览-0.2.mp4'
if(existsSync(output))throw Error('已存在预览片，请先将它另存到其他位置。')
mkdirSync('local',{recursive:true})
mkdirSync('test-results',{recursive:true})
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const data=JSON.parse(readFileSync('web/private/frog.mfw'))
const images={icons:await loadImage('web/art/icons.webp')}
for(const k of ['front','side','back','whisper','glance','blush','laugh','prank'])images[k]=await loadImage(Buffer.from(data[k].split(',')[1],'base64'))
const puppet=new Puppet(images,createCanvas)

const w=1280,h=720
globalThis.innerWidth=w;globalThis.innerHeight=h
const lake=await loadImage('web/art/pond.webp')
const scene=createCanvas(w,h),g=scene.getContext('2d')
const back=createCanvas(w,h),filter=back.getContext('2d')
filter.drawImage(lake,0,0,w,h)
const air=createCanvas(w,h),draw=atmosphere(air)
const plan=route(184,85)
const track=[
 ['idle',.55],['wander',plan.duration/1000],['visit',4.75],
 ['pat',2.15],['eat',2.55],['glance',1.64],
 ['prank',3.56],['laugh',3.07],['milk',2.74],['stretch',2.12],['idle',.6]
]
let total=0
for(const part of track){part.push(total);total+=part[1]}
const rate=44100,frames=Math.ceil(total*30)
const src=new Float32Array(Math.ceil(frames/30*rate))
function audio(name,start,volume){
 const out=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-ac','1','-ar','44100','-f','f32le','pipe:1'],{input:Buffer.from(data[name].split(',')[1],'base64')})
 const a=new Float32Array(out.buffer,out.byteOffset,out.length/4)
 for(let i=0;i<a.length;i++)src[i+Math.round(start*rate)]+=a[i]*volume
}
function bell(start,note,len,level,end=note){
 let phase=0
 for(let i=0;i<len*rate;i++){
   const t=i/(rate*len)
   phase+=(note*(1-t)+end*t)*Math.PI*2/rate
   src[i+Math.round(start*rate)]+=Math.sin(phase)*Math.min(1,t*18)*Math.exp(-t*5.4)*level
 }
}
for(const [i,n]of [293,440,554,659,554,440,330,440,587,440,369,493,587,739,554,493,440,330,369,440,494,440,293].entries()){
 bell(.06+i*1.12,n,1.68,.052)
 bell(.39+i*1.12,n*1.5,1.34,.019)
}
for(const [key,d,t] of track){
 if(key==='pat')[659,831,988].forEach((n,i)=>bell(t+.09*i,n,.4,.12))
 if(key==='wander')for(let i=1;i<=plan.steps;i++)bell(t+.38+plan.stepMs*i/1000,180,.16,.18,88)
 if(key==='eat'){audio('rustle',t,.62);bell(t+d*.438,472,.19,.16,137);bell(t+d*.79,336,.32,.15,635)}
 if(key==='milk'){audio('rustle',t,.5);bell(t+d*.438,302,.18,.15,137);bell(t+d*.79,336,.25,.13,635)}
 if(key==='prank')audio('rustle',t,.58)
 if(key==='glance')audio('reply',t+.14,.39)
 if(key==='laugh')audio('giggle',t,.42)
 if(key==='visit'){bell(t+1.7,1530,.25,.044,2350);bell(t+1.9,2280,.25,.04,1700)}
}
writeFileSync('test-results/reel.f32',Buffer.from(src.buffer))
const ff=spawn('ffmpeg',['-v','error','-n','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r','30','-i','pipe:0','-f','f32le','-ar','44100','-ac','1','-i','test-results/reel.f32','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-preset','veryfast','-c:a','aac','-b:a','112k','-movflags','+faststart','-shortest',output],{stdio:['pipe','ignore','inherit']})
const done=once(ff,'close')
console.log(track)
for(let i=0;i<frames;i++){
 const time=i/30
 const [key,d,t]=track.findLast(part=>part[2]<=time)
 const p=(time-t)/d
 const ms=(time-t)*1000
 const food=key==='milk'?11:key==='eat'?0:undefined
 const s=poseAt(key==='milk'?'eat':key,p,time,{plan,ms,side:key==='glance'||key==='prank'?-1:1,food,touch:Math.sin(p*8)*.8,blink:(time%3.5<.16&&time>.5)?Math.sin(time%3.5/.16*Math.PI):0})
 const shift=key==='wander'?gait(plan,ms).root-184:time<1?-184:0
 const x=640+shift*1.13,y=589
 let dest=null
 if(s.friend){
   const pos=fingertip(s,1)
   dest={x:x+(pos.x-216)*1.13,y:y+(pos.y-548)*1.13-8,side:1,weight:s.friend}
 }
 draw(time*1000,false,dest)
 g.drawImage(back,0,0);g.drawImage(air,0,0)
 g.save();g.translate(x-216*1.13,y-548*1.13);g.scale(1.13,1.13)
 puppet.draw(g,s,food)
 g.restore()
 if(!ff.stdin.write(scene.data()))await once(ff.stdin,'drain')
}
ff.stdin.end()
const [code]=await done
if(code!==0)throw Error('FFmpeg 生成失败')
console.log(output,frames,'frames')
