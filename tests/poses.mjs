// Optional local visual review. Never include output in the release tree.
import {createRequire} from 'node:module'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {Puppet} from '../web/puppet.js'
import {poseAt,route} from '../web/motion.js'
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const data=JSON.parse(readFileSync('web/private/frog.mfw'))
const images={icons:await loadImage('web/art/icons.webp')}
for(const k of ['front','side','back','whisper','glance','blush','laugh','prank'])images[k]=await loadImage(Buffer.from(data[k].split(',')[1],'base64'))
const puppet=new Puppet(images,createCanvas)
const [action='all',n='15']=process.argv.slice(2)
const plan=route(230)
const poses=action==='all'?[
 ['idle',0],['pat',.53],['laugh',.45],['glance',.54],['eat',.35,0],
 ['wander',.3],['watch',.16],['watch',.3],['think',.33],['sleep',.55],
 ['whisper',.43],['prank',.52],['stretch',.48],['hungry',.46],['eat',.45,11]
 ]:Array.from({length:+n},(_,i)=>[action==='milk'?'eat':action,(i+.5)/n,action==='milk'?11:Number(process.argv[4]||0)])
const sheet=createCanvas(5*318,Math.ceil(poses.length/5)*455),g=sheet.getContext('2d')
g.fillStyle='#93ccc0';g.fillRect(0,0,sheet.width,sheet.height)
const start=performance.now()
for(const [i,[key,p,food]] of poses.entries()){
 const ms=plan.duration*p
 const s=poseAt(key,p,p*3,{side:1,plan,ms,food})
 g.save();g.translate(i%5*318-57,Math.floor(i/5)*455-95)
 puppet.draw(g,s,food)
 g.fillStyle='#263938';g.font='16px Arial';g.fillText(key+' '+p.toFixed(2),65,115)
 g.restore()
}
console.log('Mean drawing time (ms)',(performance.now()-start)/poses.length)
mkdirSync('test-results',{recursive:true})
writeFileSync('test-results/'+action+'.jpg',sheet.toBuffer('image/jpeg',94))
