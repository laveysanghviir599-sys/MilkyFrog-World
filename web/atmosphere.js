// The same composition is reused for the postcard camera.
export function atmosphere(canvas){
 const g=canvas.getContext('2d')
 const seeds=Array.from({length:58},()=>[Math.random(),Math.random(),Math.random()*6.28])
 const points=[]
 const draw=function(now,room,landing){
   points.length=0
   if(canvas.width!==innerWidth||canvas.height!==innerHeight){
     canvas.width=innerWidth
     canvas.height=innerHeight
   }
   const w=canvas.width,h=canvas.height,t=now/1000
   g.clearRect(0,0,w,h)
   for(let i=0;i<seeds.length;i++){
     const [x,y,a]=seeds[i]
     g.save()
     const alpha=(1+Math.sin(t*(1+x)+a))*.5
     g.globalAlpha=alpha*.8
     if(!room&&i<22){
       g.translate(w*(.29+x*.47),h*(.38+.132*y))
       const len=alpha*(3+5*y)
       g.fillStyle='#fff'
       g.beginPath()
       g.moveTo(0,-len)
       g.quadraticCurveTo(0,0,1.6*len,0)
       g.quadraticCurveTo(0,0,0,len)
       g.quadraticCurveTo(0,0,-1.6*len,0)
       g.quadraticCurveTo(0,0,0,-len)
       g.fill()
     }else{
       g.translate(w*((x+t*.009)%1),h*((y+1-(t*.015)%1)%1)+16*Math.sin(t+a))
       g.fillStyle='#fffcd6'
       g.beginPath()
       g.arc(0,0,1+2*y,0,7)
       g.fill()
     }
     g.restore()
   }
   if(room)return
   for(const side of [-1,1]){
     const u=t*(side>0 ? .68 : .45)+side*4
     g.save()
     let x=w*(.5+side*(.217+.055*Math.sin(u)))
     let y=h*(.589+.064*Math.sin(u*1.89))+6*Math.sin(u*5)
     const k=side===landing?.side ? landing.weight : 0
     if(k){
       x+=(landing.x-x)*k+side*8*Math.sin(k*Math.PI)
       y+=(landing.y-y)*k-47*Math.sin(k*Math.PI)
     }
     points.push({x,y,side})
     g.translate(x,y)
     g.rotate(Math.sin(u*2)*(.55-.42*k))
     g.scale(1+.56*k,1+.44*k)
     g.scale(side*(.14+.86*Math.abs(Math.cos(9*u))*(1-k)+k*(.53+.18*Math.sin(4*u))),1)
     g.shadowColor='#54300a91'
     g.shadowBlur=4
     for(const s of [-1,1]){
       g.fillStyle=side>0?'#ffa96a':'#ef86be'
       g.strokeStyle='#fffde3'
       g.lineWidth=1.5+.55*k
       g.beginPath()
       g.ellipse(s*6,-5,4.8,9,s*.55,0,7)
       g.fill()
       g.stroke()
       g.beginPath()
       g.ellipse(s*5,3,4,5,s*-.5,0,7)
       g.fill()
       g.stroke()
     }
     g.fillStyle='#674221'
     g.fillRect(-1.3,-6,2.6,12)
     g.restore()
   }
 }
 draw.hit=(x,y)=>points.find(point=>Math.hypot(point.x-x,point.y-y)<29)?.side
 return draw
}
export function photo(scene,air,sprite,label){
 const w=innerWidth,h=innerHeight
 const pic=document.createElement('canvas')
 const k=Math.min(2,2000/Math.max(w,h))
 pic.width=Math.round(w*k)
 pic.height=Math.round(h*k)
 const g=pic.getContext('2d')
 g.scale(k,k)
 const cover=getComputedStyle(scene).objectFit==='cover'
 const ratio=Math.max(w/scene.naturalWidth,h/scene.naturalHeight)
 const sw=cover?scene.naturalWidth*ratio:w, sh=cover?scene.naturalHeight*ratio:h
 g.drawImage(scene,(w-sw)/2,(h-sh)/2,sw,sh)
 g.drawImage(air,0,0,w,h)
 const r=sprite.getBoundingClientRect()
 g.drawImage(sprite,r.x,r.y,r.width,r.height)
 g.font='bold '+Math.max(14,w*.016)+'px system-ui'
 g.fillStyle='white'
 g.shadowColor='#392309'
 g.shadowBlur=6
 g.fillText('MilkyFrog World  ·  '+label+'  '+new Date().toLocaleDateString('zh-CN'),w*.045,h*.93)
 return pic.toDataURL('image/jpeg',.94)
}
