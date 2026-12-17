// Offline importer for the three supplied sources. Run from project root.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

const output = 'web/private/frog.mfw'
if(existsSync(output)) throw Error('已有本地角色包，未覆盖。请先备份并移走旧包。')
const defs = [
 ['a8638eb47969d1a2cfa77d70e2ff20f4.jpg','6b27f40fa90f6af7f210e9ee8b24179f07e72157b39e61086c06d2ecdc4835d3'],
 ['1ec44788fb255f86199e959c80641c87.jpg','2035364c0c1657fe0382637d03f7322e26e5de945696db13ec74db0137ef8a14'],
 ['5032a538d0a98067308bf38b9059f497.mp4','28301f2cb023dc73bf10829318f0193fe2a8eda48007b778638cd12934f002ae']
]
const [model, portrait, movie] = defs.map(([name,hash],i)=>{
 const file=resolve(process.argv[i+2] || '../'+name)
 if(createHash('sha256').update(readFileSync(file)).digest('hex')!==hash)
   throw Error('素材不匹配，请先调整裁切坐标和哈希。'+name)
 return file
})
const run=(args,input)=>execFileSync('ffmpeg',['-v','error','-n',...args,'pipe:1'],{input,maxBuffer:32*1024*1024})
const data={version:1}
function add(key,type,bytes) {
 if (!bytes.length) throw Error(key)
 data[key]='data:'+type+';base64,'+bytes.toString('base64')
 console.log(key,Math.round(bytes.length/1024)+' KiB')
}
const webp=['-c:v','libwebp','-quality','95','-compression_level','5','-f','image2pipe']
// Alpha comes from the white backdrop and saturation of the studio shadow.
// Preserve the cream belly, dark finger tips, and neutral tones inside the eyes.
for(const [key,x,y,w,h] of [['front',364,110,248,416],['side',614,110,196,416],['back',810,110,254,416],['avatar',340,0,440,440]]) {
 const photo=key==='avatar'
 const rgba=run(['-i',photo?portrait:model,'-vf',`format=rgba,crop=${w}:${h}:${x}:${y}`,'-f','rawvideo','-pix_fmt','rgba'])
 for(let k=0;k<rgba.length;k+=4) {
   const u=k/4%w,v=Math.floor(k/4/w)
   const [r,g,b]=rgba.subarray(k,k+3)
   const chroma=Math.max(r,g,b)-Math.min(r,g,b)
   const signal=Math.max(chroma, v>378&&!photo?0:(240-b)*0.59)
   const clip=key==='front'&&v>286&&u<20 || key==='side'&&u>190 || key==='back'&&u<2
   const alpha=clip?0:Math.min(1,Math.max(0,(signal-(v>378&&!photo?11:12))/22))
   if(alpha>0 && alpha<1) for(let c=0;c<3;c++)
     rgba[k+c]=Math.max(0,Math.min(255,rgba[k+c]-(1-alpha)*(v>378?45:23)))
   rgba[k+3]=Math.round(255*alpha)
 }
 // Contract the JPEG fringe by one pixel and soften the resulting contour.
 const channel=Buffer.from(rgba)
 const stride=w*4
 for(let k=stride+7;k<rgba.length-stride-4;k+=4) {
   const a=channel[k]
   const edge=Math.min(channel[k-4],channel[k+4],channel[k-stride],channel[k+stride])
   const around=channel[k-4]+channel[k+4]+channel[k-stride]+channel[k+stride]
   rgba[k]=Math.min(a,Math.round(edge*.77+around*.0575))
 }
 add(key,'image/webp',run(['-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,'-i','pipe:0',...webp],rgba))
}
// 15 fps filmstrips, exact source frames, one sheet per reaction.
for(const [key,start,count,box] of [
 ['prank',1,36,'918:918:130:90'],['whisper',77,36,'1060:1060:400:0'],
 ['glance',164,25,'912:912:1008:30'],['blush',362,19,'908:908:1012:24'],
 ['turn',403,15,'970:970:510:0'],['laugh',435,45,'1024:1024:148:0']
]) {
 const vf=`trim=start_frame=${start}:end_frame=${start+count*2},select='not(mod(n,2))',crop=${box},scale=216:216:flags=lanczos,tile=6x${Math.ceil(count/6)}:nb_frames=${count}`
 add(key,'image/webp',run(['-i',movie,'-vf',vf,'-frames:v','1','-an',...webp]))
}
for(const [key,start,duration,db] of [
 ['tap',0.1,.24,-1],['rustle',.51,.9,-1],['thud',1.65,.78,-2],['shout',2.57,1.84,-7],['reply',11.28,.94,-6],['giggle',14.48,3.03,-6]
]) {
 const af=`atrim=start=${start}:duration=${duration},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st=${duration-.07}:d=0.07,volume=${db}dB`
 add(key,'audio/mpeg',run(['-i',movie,'-af',af,'-vn','-ac','1','-ar','44100','-c:a','libmp3lame','-b:a','96k','-f','mp3']))
}
add('movie','video/mp4',run(['-i',movie,'-vf','scale=960:540','-c:v','libx264','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-movflags','frag_keyframe+empty_moov+default_base_moof','-f','mp4']))
mkdirSync('web/private',{recursive:true})
writeFileSync(output, JSON.stringify(data),{flag:'wx'})
console.log('仅供本地使用',output)
