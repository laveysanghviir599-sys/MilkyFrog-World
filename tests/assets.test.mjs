import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {clips} from '../web/actor.js'
import {execFileSync} from 'node:child_process'

const file='web/private/frog.mfw'
test('verify private pack filmstrips, alpha channels, sounds and movie',{skip:!existsSync(file)},()=>{
 const data=JSON.parse(readFileSync(file))
 for(const [k,v] of Object.entries(data)){
  if(k==='version')continue
  const bytes=Buffer.from(v.split(',')[1],'base64')
  const streams=JSON.parse(execFileSync('ffprobe',['-v','error','-count_packets','-show_streams','-of','json','pipe:0'],{input:bytes})).streams
  const s=streams[0]
  if(k==='movie'){
    assert.ok(streams.some(s=>s.codec_name==='h264'&&s.width===960&&s.height===540))
    assert.ok(streams.some(s=>s.codec_name==='aac'))
  }else if(clips[k]){
    assert.equal(s.width,1296)
    assert.equal(s.height,Math.ceil(clips[k][0]/6)*216)
  }else if(v.startsWith('data:image'))assert.match(s.pix_fmt,/yuva/)
  else{assert.equal(s.codec_name,'mp3');assert.equal(s.sample_rate,'44100')}
 }
})
test('public build never includes a private pack or the local offline page',async()=>{
 const {publicFiles}=await import('../tools/build.mjs')
 for(const name of publicFiles)assert.doesNotMatch(name,/private|mfw|local|mp4|jpg|mp3/i)
 assert.match(readFileSync('dist/index.html','utf8'),/data-public/)
})
