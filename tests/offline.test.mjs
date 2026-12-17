import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const file='local/奶蛙乐园.html'
test('offline HTML contains the exact local pack and a fully embedded module graph',{skip:!existsSync(file)},()=>{
 const page=readFileSync(file,'utf8')
 const payload=JSON.parse(page.split('<script>{const data=')[1].split(';window.mfwArt=')[0])
 assert.deepEqual(payload.pack,JSON.parse(readFileSync('web/private/frog.mfw')))
 assert.equal(Object.keys(payload.art).length,5)
 const encoded=page.match(/<script type="module" src="data:text\/javascript;base64,([^"]+)"/)[1]
 const modules=new Set()
 function visit(code){
   if(modules.has(code))return
   modules.add(code)
   const text=Buffer.from(code,'base64').toString('utf8')
   assert.doesNotMatch(text,/from\s+['"]\./)
   for(const m of text.matchAll(/from 'data:text\/javascript;base64,([^']+)'/g))visit(m[1])
 }
 visit(encoded)
 assert.equal(modules.size,12)
 assert.doesNotMatch(page,/(src|href)="\.\//)
})
