// Registered 2D scan lines. Each control row records the front half-width
// and the left/right silhouette landmarks of the supplied side view.
import {mix,unit,ease} from './motion.js'
const rows=[
 [10,6,93,116],[12,13,87,121],[16,20,79,128],[23,28,71,136],
 [32,34,66,142],[44,38,60,149],[60,41,54,156],[71,43,58,160],
 [87,50,65,166],[100,60,64,170],[114,74,59,175],[127,79,51,178],
 [140,76,44,180],[157,71,34,183],[178,78,23,186],[202,84,15,188],
 [223,85,13,188],[243,82,15,185],[267,72,24,175],
 [283,61,35,161],[294,48,49,146],[302,31,67,127],[306,17,82,113],[308,4,92,104]
]
function profile(y,column){
 let i=1
 while(rows[i][0]<y)i++
 const a=rows[i-1],b=rows[i],l=rows[Math.max(i-2,0)],r=rows[Math.min(i+1,rows.length-1)]
 const t=(y-a[0])/(b[0]-a[0])
 const ma=(b[column]-l[column])/(b[0]-l[0])
 const mb=(r[column]-a[column])/(r[0]-a[0])
 return mix(a[column],b[column],ease(t))+(ma*(1-t)-mb*t)*t*(1-t)*(b[0]-a[0])
}
const W=194, H=309
const profiles=Array.from({length:H},(_,y)=>{
 y=Math.max(y,10)
 const x0=profile(y,2),x1=profile(y,3)
 return {w:profile(y,1),side:(x1-x0)*.5,off:(x1+x0)*.5-98,
   skull:ease((149-y)/82),neck:ease((213-y)/145),round:ease((y-110)/97)*ease((305-y)/65)}
})
const span=(y,a,b,c,d)=>ease((y-a)/(b-a))*ease((d-y)/(d-c))
function pixels(create,img){
 const c=create(img.width,img.height),g=c.getContext('2d',{willReadFrequently:true})
 g.drawImage(img,0,0)
 return g.getImageData(0,0,img.width,img.height).data
}
function texture(create,img,view){
 const buf=pixels(create,img),colors=new Uint8ClampedArray(W*H*3)
 const rgb=(x,y,c)=>buf[(Math.round(y)*img.width+Math.round(x))*4+c]
 for(let y=10;y<H;y++){
   const {w,side,off}=profiles[y]
   const left=view===1?98+off-side:0
   for(let i=0;i<W;i++){
     const u=i/(W-1)
     let x=(view===2?127:125)+(u*2-1)*Math.max(1,w-2.1)
     if(view===1)x=left+3+u*(side*2-6)
     const k=(y*W+i)*3
     for(let c=0;c<3;c++){
       let v=rgb(x,y,c)
       // Restore clean skin under the original eye and mouth locations.
       if(view===0&&y<76){
         const d=Math.abs(x-125)
         if(y>21&&y<60&&d>10) v=mix(v,rgb(125,Math.min(y,56),c),span(y,21,30,51,60)*ease((d-10)/4))
         if(d<20&&y>=57&&y<69)v=mix(v,mix(rgb(x,57,c),rgb(x,69,c),(y-57)/12),ease((20-d)/4))
       }
       if(view===1){
         if(y>24&&y<70&&x<85)v=mix(v,rgb(87,y,c),span(y,24,28,65,70)*ease((85-x)/6))
         // The near arm in the reference hides part of the flank. Continue
         // the unobscured gold surface underneath the articulated arm.
         const edge=52+28*span(y,128,205,210,259)
         if(y>=126&&y<304&&x>edge-6&&x<166){
           const a=rgb(Math.min(158,98+off+side-9),y,c),b=rgb(120,Math.min(133,y),c)
           const fill=mix(a,b,.56*ease((291-y)/130))+(1-u)*4
           v=mix(v,fill,span(y,126,162,291,304)*ease((x-edge+6)/10)*ease((166-x)/28))
         }
       }
       // JPEG fringes have low chroma and turn grey when the body bends.
       const alpha=buf[(y*img.width+Math.round(x))*4+3]/255
       const inner=view===1?98+off:view===2?127:125
       if(alpha<1)v=mix(rgb(mix(x,inner,.36),y,c),v,alpha)
       if(y>285&&view===1)v=mix(v,rgb(103,Math.min(301,y),c),ease((y-284)/18))
       colors[k+c]=v
     }
   }
 }
 return colors
}
export function section(s,y){
 const {w,side,off,skull,neck,round}=profiles[y]
 const yaw=mix(s.yaw,s.head,skull)
 const turn=1-Math.abs(1-Math.min(2,Math.abs(yaw)))
 const cheek=span(y,44,64,70,88)*s.cheek*6
 const swallow=span(y,76,89,95,113)*s.glug*5
 const radius=mix(w,side,turn)+cheek+swallow+round*s.belly
 const offset=s.lean*neck+s.sway+s.tilt*(90-y)*skull
 const cx=offset-Math.sign(yaw)*off*turn
 return {cx,radius,yaw,turn,cy:y+s.drop+s.duck*neck}
}
// Composite just the continuous torso into a reusable transparent plane.
// The eyes, articulated limbs and props are depth-sorted separately.
export class Skin{
 constructor(create,images){
   this.planes=['front','side','back'].map((k,n)=>texture(create,images[k],n))
   this.buffer=create(320,380)
   this.g=this.buffer.getContext('2d')
   this.image=this.g.createImageData(320,380)
 }
 draw(ctx,s){
   const dest=this.image.data
   dest.fill(0)
   let last=-1
   for(let y=10;y<H;y++){
     const {cx,radius,cy,yaw,turn}=section(s,y)
     const line=Math.round(cy+24)
     if(line===last)continue
     const back=Math.abs(yaw)>1
     const face=this.planes[back?2:0],side=this.planes[1]
     const a=cx+160-radius,b=cx+160+radius
     const inv=1/(2*radius)
     const row=y*W
     const flip=yaw>0
     const delta=back?0:turn*(1-turn)*.54*profiles[y].round
     let ptr=(line*320+Math.floor(a))*4
     const end=Math.ceil(b)
     for(let x=Math.floor(a);x<end;x++){
       const u=unit((x+.5-a)*inv)
       const mapped=u+(flip?-1:1)*delta*4*u*(1-u)
       const fx=unit(mapped)*(W-1),sx=(flip?1-u:u)*(W-1)
       const i=(row+Math.floor(fx))*3,j=(row+Math.floor(sx))*3
       const fi=fx%1,si=sx%1
       for(let c=0;c<3;c++){
         const main=face[i+c]+fi*(face[Math.min(i+3,(row+W-1)*3)+c]-face[i+c])
         const other=side[j+c]+si*(side[Math.min(j+3,(row+W-1)*3)+c]-side[j+c])
         dest[ptr++]=main+(other-main)*turn
       }
       dest[ptr++]=255*unit(Math.min(x+1-a,b-x))
     }
     if(last>=0&&line>last+1)dest.copyWithin((line-1)*1280,line*1280,(line+1)*1280)
     last=line
   }
   this.g.putImageData(this.image,0,0)
   ctx.drawImage(this.buffer,-160,-24)
 }
}
