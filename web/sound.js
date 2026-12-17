// Audio is unlocked by the first human gesture. No remote requests.
export class Sound{
 constructor(data,state){
   this.state=state
   this.samples={}
   for(const k of ['tap','thud','rustle','shout','reply','giggle']) if(data[k]) this.samples[k]=new Audio(data[k])
 }
 unlock(){
   if(!this.ctx && window.AudioContext) this.ctx=new AudioContext()
   if(this.ctx?.state==='suspended') this.ctx.resume().catch(()=>{})
 }
 stop(){for(const audio of Object.values(this.samples)) audio.pause()}
 get gain(){return this.state.sound&&!document.hidden?this.state.volume/100:0}
 play(k){
   if(!this.gain) return
   this.stop()
   const a=this.samples[k]
   if(!a){this.tone(480,.2,.12,0,680);return}
   a.currentTime=0
   a.volume=this.gain
   a.play().catch(()=>{})
 }
 tone(hz,len=.2,level=.12,delay=0,end=hz){
   const c=this.ctx
   if(!c || !this.gain) return
   const start=c.currentTime+delay,o=c.createOscillator(),amp=c.createGain()
   o.frequency.setValueAtTime(hz,start)
   o.frequency.exponentialRampToValueAtTime(end,start+len)
   amp.gain.setValueAtTime(.0001,start)
   amp.gain.exponentialRampToValueAtTime(this.gain*level,start+.018)
   amp.gain.exponentialRampToValueAtTime(.0001,start+len)
   o.connect(amp).connect(c.destination)
   o.start(start);o.stop(start+len+.03)
 }
 sparkle(){
   ;[659,831,988].forEach((v,i)=>this.tone(v,.38,.09,i*.082))
 }
 ambient(){
   if(!this.state.ambient || !this.gain) return
   if(Math.random()<.37 && !this.state.room){
     this.tone(1530,.22,.035,0,2350)
     this.tone(2280,.28,.024,.2,1700)
   }else{
     const note=[293,369,440,554,659][Math.floor(Math.random()*5)]
     this.tone(note,2,.042)
     this.tone(note*1.5,1.5,.024,.4)
   }
 }
}
