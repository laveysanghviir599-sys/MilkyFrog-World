import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {publicFiles} from '../tools/public-files.mjs'

test('public shell is installable on phones and precached by the service worker', async()=>{
 const manifest=JSON.parse(readFileSync('web/manifest.webmanifest','utf8'))
 assert.equal(manifest.display,'standalone')
 assert.ok(manifest.start_url&&manifest.scope)
 assert.ok(manifest.icons.length>=3)
 for(const icon of manifest.icons){
  const path='web/'+icon.src.replace(/^\.\//,'')
  assert.ok(existsSync(path),'missing manifest icon '+icon.src)
  const bytes=readFileSync(path)
  assert.equal(bytes.subarray(1,4).toString(),'PNG')
 }
 for(const file of ['manifest.webmanifest','sw.js','art/icon-192.png','art/icon-512.png','art/icon-maskable-512.png','art/apple-touch-icon.png'])
  assert.ok(publicFiles.includes(file),'public build misses '+file)
 const sw=readFileSync('web/sw.js','utf8')
 for(const file of publicFiles) if(file!=='sw.js')
  assert.ok(sw.includes("'"+file+"'"),'service worker misses '+file)
 assert.match(sw,/private\//)
 const html=readFileSync('web/index.html','utf8')
 assert.match(html,/rel="manifest"/)
 assert.match(html,/apple-touch-icon/)
 assert.match(html,/viewport-fit=cover/)
})
