// Fail closed. No glob copying the web root or any local pack.
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {publicFiles} from './public-files.mjs'
export {publicFiles}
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
