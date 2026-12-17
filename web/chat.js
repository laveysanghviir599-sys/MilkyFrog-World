import { pick,mood } from './world.js'

// Local dialogue adapter. Persist only the two explicit memories and recent turns.
export function reply(s,said){
 const t=said.trim()
 const who=s.name||'小伙伴'
 const remember=t.match(/^(?:以后)?(?:请)?(?:叫我|我叫|我的名字是)\s*([^，。！？,!?]{1,12})/)
 const favorite=t.match(/^我(?:最)?喜欢(?:吃)?\s*([^，。！？,!?]{1,18})/)
 if(/忘记我|忘掉我|清除记忆/.test(t)){
   s.name=s.like=''
   return '称呼和喜好都擦掉啦。我们再认识一次吧。'
 }
 if(/我叫什么|我是谁|记得我吗/.test(t)) return s.name?'记得！你是'+s.name+'，我可没忘。':'还不知道呢。试试说「我叫小满」。'
 if(/我喜欢什么|我最喜欢什么/.test(t)) return s.like?'你说过喜欢'+s.like+'！':'小本本上还空着呢。告诉我「我喜欢……」吧。'
 if(remember){
   s.name=remember[1].trim()
   return '好呀，'+s.name+'！以后听到这个名字，我就蹦过来。'
 }
 if(/^我喜欢你[！!。]?$/.test(t)) return '我也喜欢你！抱一抱。'
 if(favorite){
   s.like=favorite[1].trim()
   return '记住啦。下回看见'+s.like+'，第一时间想到你！'
 }
 if(/难过|不开心|好累|伤心|烦|孤独|压力|想哭/.test(t)) return who+'，借你靠一会儿。我的肚子有整片云那么软。'
 if(/睡|晚安/.test(t)) return '晚安，'+who+'。今天的烦恼就寄存在蘑菇屋吧。'
 if(/你好|早安|早上好|嗨|hello|在吗/i.test(t)) return who+'，我在！'+(s.like?'今天有遇到喜欢的'+s.like+'吗？':'今天想去湖边走走吗？')
 if(/吃|饿|布丁|草莓/.test(t)) return s.full>92?'嗝……我现在连空气都吃不下。':'焦糖布丁！我可以用一条鱼交换。'
 if(/笑话|哈哈|好笑/.test(t)) return '你知道我为什么不说呱吗？因为我嘴里还有布丁。'
 if(/你好吗|心情|怎么样/.test(t)) return '我现在'+mood(s)+'。你呢？'
 if(/抱|爱你|喜欢你|想你/.test(t)) return '两只小短手都伸出来了。抱紧！'
 if(/游戏|玩|钓鱼/.test(t)) return '点一下「玩耍」，我带你去接草莓雨！'
 return pick(['嗯嗯，我在听。然后呢？','让我把这句话放在肚皮上想一会儿。',who+'，听你说话，我的脚趾都在打拍子。',s.like?'说起来，我还记得你喜欢'+s.like+'。':'对了，你喜欢什么呀？'])
}
export async function converse(s,text,now,adapter=reply){
 const message=text.trim().slice(0,120)
 if(!message) return
 const answer=String(await adapter(s,message)).slice(0,180)
 s.chat=[...s.chat,{time:now,user:true,text:message},{time:now+1,user:false,text:answer}].slice(-80)
 return answer
}
