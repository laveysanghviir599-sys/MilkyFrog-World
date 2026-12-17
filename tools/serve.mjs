import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {spawn} from 'node:child_process'
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json','.mfw':'application/json'}
const port=Number(process.env.PORT||4174)
const url='http://127.0.0.1:'+port
function launch(){
 if(process.platform==='win32'&&process.argv.includes('--open'))spawn('explorer.exe',[url],{windowsHide:true})
}
const server=createServer(async(req,res)=>{
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}
 try{
   if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))throw Error()
   const path=new URL(req.url,url).pathname
   const name=path==='/'?'index.html':path.slice(1)
   if(!/^(?:index\.html|privacy\.html|manifest\.webmanifest|[a-z]+\.(?:js|css)|art\/[a-z-]+\.(?:webp|png)|private\/frog\.mfw)$/.test(name))throw Error()
   const body=await readFile(new URL('../web/'+name,import.meta.url))
   res.writeHead(200,{...headers,'Content-Type':types[extname(name)]}).end(body)
 }catch{res.writeHead(404,headers).end('Not found')}
})
server.on('error',async error=>{
 if(error.code==='EADDRINUSE'){
   try{
     const r=await fetch(url)
     if((await r.text()).includes('MilkyFrog World')){console.log(url);launch();return}
   }catch{}
 }
 console.error(error.message)
 process.exitCode=1
})
server.listen(port,'127.0.0.1',()=>{console.log('MilkyFrog World · '+url);launch()})
