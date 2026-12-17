// Build the public shell and stage it for the Capacitor wrapper in mobile/www.
// Add --with-pack to stage your own licensed pack for a private personal build.
import {cp,rm,mkdir,readFile,writeFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=join(dirname(fileURLToPath(import.meta.url)),'..')
process.chdir(root)
await import('./build.mjs')
await rm('mobile/www',{recursive:true,force:true})
await cp('dist','mobile/www',{recursive:true})

if(process.argv.includes('--with-pack')){
 if(!existsSync('web/private/frog.mfw')){
  console.warn('--with-pack requested, but web/private/frog.mfw is missing. Staged the public shell instead.')
 }else{
  await mkdir('mobile/www/private',{recursive:true})
  await cp('web/private/frog.mfw','mobile/www/private/frog.mfw')
  const file='mobile/www/index.html'
  const html=await readFile(file,'utf8')
  await writeFile(file,html.replace('<body data-public>','<body>'))
  console.log('Staged the private character pack. Do not distribute this build.')
 }
}
console.log('Mobile web payload ready: mobile/www')
