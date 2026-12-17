import {mix,unit,ease} from './motion.js'
const {sin,cos,abs,PI,hypot}=Math

export function oval(g,x,y,w,h,color){
 g.fillStyle=color
 g.beginPath()
 g.ellipse(x,y,w,h,0,0,2*PI)
 g.fill()
}
export function soft(g,x,y,w,h,color){
 g.save()
 g.translate(x,y);g.scale(w,h)
 const light=g.createRadialGradient(0,0,0,0,0,1)
 light.addColorStop(0,color);light.addColorStop(1,color.slice(0,7)+'00')
 oval(g,0,0,1,1,light)
 g.restore()
}
// Shoulder and wrist are the two end constraints. A rounded elbow keeps the
// forearm tangent continuous as the hand comes up towards the mouth.
export function armPose(s,dir){
 const k=dir<0?'l':'r'
 const pull=s[k+'p']
 const turn=Math.min(2,abs(s.yaw)),profile=1-abs(turn-1)
 const far=s.yaw*dir>0
 const depth=(far?1:-1)*profile
 const sign=dir*(1-turn)
 const ax=s.sway+s.lean*.5+sign*72-Math.sign(s.yaw)*profile*11
 const ay=142+s.drop+s.duck*.48-11*pull-8*s.stretch
 const restX=sign*103+Math.sign(s.yaw)*profile*21+s.sway+s[k+'Swing']
 const restY=258+s.drop+s.duck*.19-abs(s[k+'Swing'])*.24
 const wx=restX*(1-pull)+s[k+'x']+pull*(s.sway+s.lean*.56)
 const wy=restY*(1-pull)+s[k+'y']+pull*(s.drop+s.duck*.54)
 const ex=mix(sign*106+Math.sign(s.yaw)*profile*3+s.sway+s[k+'Swing']*.32,dir*(103+28*s.stretch)+s.lean*.38,pull)
 const ey=mix(199+s.drop+s.duck*.36-abs(s[k+'Swing'])*.12,ay+57-39*s.stretch,pull)
 return {ax,ay,ex,ey,wx,wy,pull,depth,far,profile,dir}
}
function contour(a){
 const {ax,ay,ex,ey,wx,wy,pull,depth}=a
 const pts=[]
 const control=1.87
 const cx=ex*control-(ax+wx)*(control-1)/2
 const cy=ey*control-(ay+wy)*(control-1)/2
 const scale=1-depth*.075
 for(let i=0;i<=42;i++){
   const t=i/42,u=1-t
   const x=u*u*ax+2*u*t*cx+t*t*wx
   const y=u*u*ay+2*u*t*cy+t*t*wy
   const dx=(cx-ax)*u+(wx-cx)*t,dy=(cy-ay)*u+(wy-cy)*t
   const len=Math.max(1,hypot(dx,dy))
   const r=(22+2.3*sin(t*PI)-10.4*ease((t-.44)/.56)+pull*1.5)*scale
   pts.push({x,y,nx:dy/len,ny:-dx/len,r})
 }
 return pts
}
// Rasterise a continuous sleeve with a variable radius. Taking the nearest
// point along the arm prevents opposing contours from folding at the elbow.
export function fingertip(s,dir){
 const arm=armPose(s,dir),end=contour(arm).at(-1)
 return {x:216+arm.wx-29*end.ny,y:140+arm.wy+29*end.nx-s.hop}
}
export function armBuffer(create){
 const canvas=create(368,340)
 const g=canvas.getContext('2d')
 const n=canvas.width*canvas.height
 return {canvas,g,image:g.createImageData(368,340),dist:new Float32Array(n),joint:new Uint8Array(n)}
}
export function drawArm(g,a,art,foreground=false){
 const {ax,ay,wx,wy,dir,depth,pull}=a
 const pts=contour(a),end=pts.at(-1)
 const {canvas,g:ctx,image,dist,joint}=art.arm
 const buf=image.data
 let l=367,r=0,top=339,bottom=0
 dist.fill(1)
 for(let i=0;i<pts.length;i++){
   const p=pts[i],x=p.x+184,y=p.y,size=p.r
   const x0=Math.max(0,Math.floor(x-size)),x1=Math.min(367,Math.ceil(x+size))
   const y0=Math.max(0,Math.floor(y-size)),y1=Math.min(339,Math.ceil(y+size))
   l=Math.min(l,x0);r=Math.max(r,x1);top=Math.min(top,y0);bottom=Math.max(bottom,y1)
   const inv=1/(size*size)
   for(let v=y0;v<=y1;v++){
     const dy=(v-y)**2
     for(let u=x0,k=v*368+u;u<=x1;u++,k++){
       const d=((u-x)**2+dy)*inv
       if(d<dist[k]){dist[k]=d;joint[k]=i}
     }
   }
 }
 for(let y=top;y<=bottom;y++){
   for(let x=l,k=y*368+x;x<=r;x++,k++){
     const d=dist[k]
     if(d>=1){buf[k*4+3]=0;continue}
     const p=pts[joint[k]],v=joint[k]/42
     const dx=(x-184-p.x)/p.r,dy=(y-p.y)/p.r
     const light=(dir*dx*.5-dy*.3)*(1-.72*ease(v))
     const a1=1-ease((y-112)/175)
     const glow=(1-d)*(.45+light*.7)
     const shade=unit(d*.63-light*.77)*(.48+.52*v)
     const tip=ease((v-.81)/.21)
     const occlusion=unit(depth)*.17
     buf[k*4]=(231+24*a1+35*glow-shade*61-tip*51)*(1-occlusion)
     buf[k*4+1]=(144+72*a1+55*glow-shade*81-tip*36)*(1-occlusion)
     buf[k*4+2]=32+34*a1+35*glow-shade*26-tip*9
     const blend=foreground?ease((v-.015)/.29):1
     buf[k*4+3]=255*unit((1-d)*10)*blend
   }
 }
 ctx.putImageData(image,0,0,l,top,r-l+1,bottom-top+1)
 g.drawImage(canvas,l,top,r-l+1,bottom-top+1,l-184,top,r-l+1,bottom-top+1)
 g.save()
 g.translate(wx,wy)
 const angle=Math.atan2(-end.ny,end.nx)
 g.rotate(-angle)
 g.scale(-dir*(1+pull*.15),1+pull*.11)
 const fade=g.createLinearGradient(0,-25,0,7)
 fade.addColorStop(0,'#edaa3400');fade.addColorStop(.5,'#b77f2b8c');fade.addColorStop(1,'#695229')
 oval(g,0,-6,12.4,14,fade)
 g.drawImage(art.hand,-14,-11,36,44)
 g.restore()
}
export function legPose(s,dir){
 const t=Math.min(abs(s.yaw),2),profile=1-abs(t-1)
 const side=dir<0?'left':'right'
 const rotation=s[side+'Turn']
 const turn=abs(rotation),front=1-abs(turn-1)
 const depth=Math.sign(rotation)*dir*front
 const up=s[side+'Up']
 const x=dir*(1-turn)*50+s[side]-Math.sign(rotation)*11*front
 const y=380-up-depth*6
 const hx=s.sway+dir*(1-t)*38-Math.sign(s.yaw)*profile*8
 const hy=277+s.drop
 const kx=mix(hx,x,.47)+Math.sign(s.yaw)*(up*.82+4*profile)+dir*s.drop*.28
 return {hx,hy,kx,x,y,depth,profile:front,up,dir,toe:s[side+'Toe'],turn}
}
export function drawLeg(g,a,art){
 const {hx,hy,kx,x,y,depth,profile,dir,turn,toe}=a
 const bend=(y+hy)*.5
 const rw=27-depth*1.6
 const grad=g.createLinearGradient(hx,hy,x,y+7)
 grad.addColorStop(0,'#dd8723')
 grad.addColorStop(.24,'#cf7923')
 grad.addColorStop(.54,'#e39c2e')
 grad.addColorStop(.8,'#d48a25')
 grad.addColorStop(1,'#916127')
 g.beginPath()
 g.moveTo(hx-rw,hy)
 g.bezierCurveTo(hx-rw,hy+35,kx-22,bend,x-6.8,y)
 g.lineTo(x+6.8,y)
 g.bezierCurveTo(kx+22,bend,hx+rw,hy+35,hx+rw,hy)
 g.quadraticCurveTo(hx,hy-25,hx-rw,hy)
 g.closePath()
 g.save();g.clip()
 g.fillStyle=grad;g.fillRect(-150,220,300,200)
 soft(g,kx+dir*11,bend,31,68,'#ffdc5559')
 soft(g,hx-dir*18,hy+10,35,63,'#96300e70')
 if(depth>0){g.fillStyle='rgba(80,32,0,'+depth*.31+')';g.fillRect(-150,220,300,200)}
 g.restore()
 g.save()
 g.translate(x,y-1)
 g.rotate(toe)
 const forward=Math.sign(depth)*dir||dir
 const sign=profile>.5?forward:dir*Math.sign(1-turn)
 g.scale(-sign,1)
 const size=1-depth*.09
 const narrow=sin(profile*PI)**4
 const width=56*(1-.31*narrow)+profile*7
 const foot=turn>1.5?art.back:art.front
 if(foot===art.back)g.drawImage(foot,28,378,54,33,-width*(.78-.26*narrow),-1,width*size,33)
 else g.drawImage(foot,28,378,59,32,-width*(.77+profile*.04-.29*narrow),-1,width*size,32)
 g.restore()
}
export function contact(g,a,hop){
 const d=unit(1-(hop+a.up)/26)
 if(!d)return
 g.save();g.globalAlpha=d
 soft(g,a.x+a.depth*6,a.y+25,43,6,'#452105b5')
 g.restore()
}
