// Build one private, portable file. Native module URLs preserve module scopes.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
const txt=name=>readFileSync('web/'+name,'utf8')
const base=(mime,buf)=>'data:'+mime+';base64,'+Buffer.from(buf).toString('base64')
const art={}
for(const key of ['icons','pond','lakephone','room','roomphone'])
 art[key]=base('image/webp',readFileSync('web/art/'+key+'.webp'))
const pack=JSON.parse(txt('private/frog.mfw'))
const bundle=file=>{
 const module=txt(file).replace(/from\s+'\.\/([a-z]+\.js)'/g,(_,name)=>"from '"+bundle(name)+"'")
 return base('text/javascript',module)
}
const data=JSON.stringify({pack,art}).replaceAll('<','\\u003c')
const setup='<script>{const data='+data+';window.mfwArt=data.art;window.mfwPack=data.pack}</script>'
const css=txt('style.css').replace('art/icons.webp',art.icons)
const result=txt('index.html')
 .replace(/<link rel="preload".*>/,'')
 .replace(/<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>/g,'')
 .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>')
 .replace('src="./art/pond.webp"','')
 .replace('<script type="module" src="./app.js"></script>',()=>setup+'<script type="module" src="'+bundle('app.js')+'"></script>')
mkdirSync('local',{recursive:true})
writeFileSync('local/奶蛙乐园.html',result)
console.log('Private offline copy (do not publish): local/奶蛙乐园.html')
