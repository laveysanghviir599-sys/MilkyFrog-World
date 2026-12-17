// Fail closed. No glob copying the web root or any local pack.
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
import {join} from 'node:path'
export const publicFiles=['index.html','style.css','ui.js','world.js','app.js','actor.js','motion.js','skin.js','puppet.js','limbs.js','atmosphere.js','games.js','sound.js','chat.js','art/icons.webp','art/room.webp','art/pond.webp','art/lakephone.webp','art/roomphone.webp']
await mkdir('dist/art',{recursive:true})
for(const file of await readdir('dist',{recursive:true,withFileTypes:true})){
 const p=join(file.parentPath,file.name).replaceAll('\\','/').slice(5)
 if(file.isSymbolicLink()||!(file.isDirectory()?p==='art':publicFiles.includes(p)))throw Error('Unexpected dist file: '+p)
}
for(const name of publicFiles){
 const bytes=await readFile('web/'+name)
 if(/\.(?:css|js|html)$/.test(name)&&/base64,[a-z0-9+/]{400}/i.test(bytes.toString()))throw Error('Embedded media: '+name)
 await writeFile('dist/'+name,name==='index.html'?bytes.toString().replace('<body>','<body data-public>'):bytes)
}
console.log('Built public shell without character assets. Files:',publicFiles.length)
