export const $=s=>document.querySelector(s)
export function esc(t){return String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
export const art=i=>`<i class="art a${i}" aria-hidden="true"></i>`
const shapes={
 home:'<path d="M3 11 12 3l9 8M5 10v10h14V10M10 20v-6h4v6"/>',
 fish:'<path d="M3 12Q9 2 17 10l4-3v10l-4-3Q9 22 3 12Z"/><circle cx="8" cy="12" r=".6"/>',
 tv:'<rect x="3" y="7" width="18" height="13" rx="3"/><path d="m8 3 4 4 4-4"/>',
 sleep:'<path d="M3 5v15M21 20v-8H3v5h18M6 9h3"/>',
 exit:'<path d="M11 4H4v16h7m-1-8h11m-5-5 5 5-5 5"/>',
 sound:'<path fill="currentColor" stroke="none" d="M3 8h3l5-4q2-1 2 1v14q0 2-2 1l-5-4H3q-1 0-1-2v-4q0-2 1-2Z"/><path d="M16 9q3 3 0 6m3-9q5 6 0 12"/>',
 mute:'<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="m16 10 5 5m0-5-5 5"/>',
 settings:'<path d="M10 2h4l.7 2.4L17 5.8l2.6-.5 2 3.4-1.7 1.9v2.8l1.7 1.9-2 3.4-2.6-.5-2.3 1.4L14 22h-4l-.7-2.4L7 18.2l-2.6.5-2-3.4 1.7-1.9v-2.8L2.4 8.7l2-3.4 2.6.5 2.3-1.4Z"/><circle cx="12" cy="12" r="3.3"/>',
 camera:'<path d="M5 7h2l2-3h6l2 3h2q3 0 3 3v7q0 3-3 3H5q-3 0-3-3v-7q0-3 3-3Z"/><circle cx="12" cy="13" r="4"/>',
 leaf:'<path d="M5 18Q0 4 21 4Q21 24 5 18Zm-2 3 11-11"/>'
}
export const svg=key=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.35" aria-hidden="true">${shapes[key]}</svg>`
export const quick=(key,name)=>`<button class="round cream" title="${name}" aria-label="${name}" data-go="${key}">${svg(key)}</button>`
export const spot=(key,mark,name)=>`<button class="spot" data-go="${key}">${svg(mark)}${name}</button>`
export const actions=[['feed','投喂',0],['pat','摸摸',1],['chat','聊天',3],['play','玩耍',2],['bag','背包',4],['book','日记',5]]
export const dock=actions.map(([key,name,i])=>`<button data-go="${key}">${art(i)}<span>${name}</span></button>`).join('')
export const stamp=t=>new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
export const button=(key,name,type='primary')=>`<button class="${type}" data-go="${key}">${name}</button>`
function blobFromDataURL(url){
 const comma=url.indexOf(',')
 const head=url.slice(5,comma),mime=head.split(';')[0]||'application/octet-stream'
 if(!head.includes(';base64'))return new Blob([decodeURIComponent(url.slice(comma+1))],{type:mime})
 const bin=atob(url.slice(comma+1)),bytes=new Uint8Array(bin.length)
 for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
 return new Blob([bytes],{type:mime})
}
// Phones without a download folder get the system share sheet instead.
function deliver(url,name,blob){
 if(blob&&matchMedia('(pointer: coarse)').matches&&navigator.canShare&&typeof File==='function'){
  try{
   const file=new File([blob],name,{type:blob.type||'application/octet-stream'})
   if(navigator.canShare({files:[file]})){
    navigator.share({files:[file],title:name}).catch(()=>{})
    return
   }
  }catch{}
 }
 const a=document.createElement('a')
 a.href=url
 a.download=name
 a.rel='noopener'
 document.body.append(a)
 a.click()
 a.remove()
}
export function download(url,name){
 deliver(url,name,url.startsWith('data:')?blobFromDataURL(url):null)
}
export function saveJSON(s){
 const blob=new Blob([JSON.stringify(s)],{type:'application/json'})
 const url=URL.createObjectURL(blob)
 deliver(url,'MilkyFrog-'+Date.now()+'.json',blob)
 setTimeout(()=>URL.revokeObjectURL(url),10000)
}
let timeout
export function toast(text){
 clearTimeout(timeout)
 $('#toast').textContent=text
 $('#toast').classList.add('show')
 timeout=setTimeout(()=>$('#toast').classList.remove('show'),2600)
}
