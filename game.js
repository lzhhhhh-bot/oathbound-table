'use strict'
const faces=['','攻击','防御','回血','火焰','聚气','星印'],sigils=['dice','attack','shield','heart','fire','bolt','star'],mainFace=[4,2,3,2,1,5,3,1,4,5]
const heroes=[
['烬锋','赤焰刀客','焚心','伤害 +1，生命不高于三分之一时改为 +3','火线','破阵斩','燎原势','焚城','#ff884e'],
['凝冬','寒霜术士','冰镜','伤害 +1，含防御时额外得 1 盾，双防得 2 盾。双人局含防御得 3 盾','冰棱','霜刃','冰镜阵','永夜霜降','#89d9ff'],
['青翎','逐风游侠','穿林','伤害 +1，四种图案（双人三种）改为 +2，五种再穿盾','疾射','双星箭','风之痕','万箭归林','#97de79'],
['玄岳','金刚武僧','金身','伤害 +1，含防御额外得 1 盾。双人局固定加 2 盾，双防时加 3 盾','碎石','伏虎拳','金钟罩','山崩','#ffcd58'],
['鸦隐','夜幕刺客','索命','伤害 +1，目标不高于半血时改为 +3','夜袭','双匕','潜影','无声绝杀','#da98ff'],
['惊霄','御雷天师','连雷','伤害 +1，每枚聚气再加 1，至少两枚时抽一张牌','掌雷','霹雳','雷阵','九天雷劫','#62ede3'],
['曦歌','曜日祭司','朝晖','伤害 +1，含回血再回 1 血（双人回 2）','日芒','流火','晨祷','日轮','#ffd263'],
['白煞','虎贲战将','猎势','伤害 +1，两枚攻击改为 +3','爪击','撕裂','兽息','虎啸','#ff7465'],
['青虺','蛊毒药师','蚀骨','伤害 +1，敌方有 1～4 盾时再加 1，火焰配回血可穿透这 1～4 盾','毒针','淬火','续命','蛇吻','#c1ee57'],
['铜轮','机关匠师','机括','伤害 +1，双聚气得 1 盾，三种以上图案且有聚气再加 1 伤害','铆钉','炮轰','检修','连弩','#9dafff']]
// name, required symbols, base damage, shield, healing, pierce
const ultimates=[
 ['焚天断岳',[4,1,6],16,0,0,false],
 ['冰封王座',[2,5,6],12,4,0,false],
 ['千羽逐月',[3,4,6],12,0,3,false],
 ['金刚镇世',[2,1,6],13,3,0,false],
 ['幽夜十刃',[1,3,6],14,0,0,true],
 ['雷池天罚',[5,4,6],13,0,0,false],
 ['旭日归元',[3,5,6],12,0,4,false],
 ['猛虎裂阵',[1,4,6],16,0,0,false],
 ['万蛊噬魂',[4,3,6],14,0,0,true],
 ['天工重炮',[5,2,6],14,2,0,false]]
const focusBonus=[[2,0,0],[3,0,0],[0,2,1],[2,1,0],[2,0,0]]
const cards=[
['锻火',1,'出招伤害 +3','attack'],['回春',2,'恢复 5 点生命','leaf'],['移星',1,'任选一骰改成星印','dice'],['换日',1,'再获得一次重掷','dice'],['铁壁',1,'防御时额外减伤 4','shield'],['逆鳞',2,'防御时反击 4 点','attack'],['洞明',1,'本次攻击忽略护盾','wind'],['聚气',0,'获得 2 点气','bolt'],['镜转',1,'攻星、盾气、心火互换','dice'],['结界',1,'获得 4 点护盾','shield'],
['锦囊',1,'抽两张牌，手牌上限 5','book'],
['卸甲',1,'消耗至多 4 盾，等量增伤','attack'],
['蓄势',0,'放弃剩余重掷，每次换 1 气','bolt'],
['血契',0,'付 3 生命换 3 气','heart'],
['封锋',1,'防守时取消穿盾并挡 2','shield'],
['借势',0,'防守每挡 2 点，反击 1 点，最多 4','wind'],
['回天',2,'所有火焰改为回血并锁定','leaf'],
['伏阵',1,'防守时将攻击骰变防御骰，再抽一张','book'],
['续命散',1,'为一名队友恢复 5 生命','heart'],
['连环甲',1,'为一名队友加 4 盾，自己加 1 盾','shield'],
['舍身令',0,'替队友挡至多 7 点，其中前 2 点免伤','shield']]
const aidSkills=[['济急',2],['护阵',2],['挺身',1]]
function allies(g,p){return g.teams?g.ps.filter(a=>a.hp&&a.id!==p.id&&!hostile(g,a.id,p.id)):[]}
function aidAmount(p,heal){return heal?(p.h===6?4:3):([1,3].includes(p.h)?4:3)}
function canAid(g,p,a,kind){
 if(g.phase!=='play'||g.turn!==p.id||!allies(g,p).includes(a))return false
 if(kind<0){if(g.aided||p.qi<2||![-1,-2].includes(kind))return false}
 else if(g.played>=2||p.qi<1||![18,19].includes(p.hand[kind]))return false
 return (kind===-1||p.hand[kind]===18)?a.hp<g.max:a.armor<10
}
function support(g,p,a,k){
 if(!Number.isInteger(k)||!canAid(g,p,a,k))return false
 let id=p.hand[k],heal=k===-1||id===18,name=k<0?aidSkills[-k-1][0]:cards[id][0]
 if(k<0){g.aided=true;p.qi-=2}else{p.hand.splice(k,1);p.qi--;g.played++}
 let n=Math.min(heal?g.max-a.hp:10-a.armor,k<0?aidAmount(p,heal):heal?5:4)
 if(heal)a.hp+=n;else a.armor+=n
 if(id===19)p.armor=Math.min(10,p.armor+1)
 let tx=name+' +'+n+(heal?' 血':' 盾')
 note(g,p.name+' → '+a.name+' · '+tx);visual(g,'aid',p.id,a.id,n,tx)
 return true
}
function coverMax(p,card){return Math.min(card?7:p.h===3?6:4,p.hp-1+p.armor+(card?2:0))}
function canCover(g,p){return g.phase==='cover'&&g.helpers.includes(p.id)}
function finishHelp(g){g.phase='def';g.helpers=[];g.clock=Date.now()+24000}
function helpChoice(g,p,k){
 if(!canCover(g,p))return false
 if(k===-2){g.helpers=g.helpers.filter(i=>i!==p.id);if(!g.helpers.length)finishHelp(g);return true}
 let card=k>=0
 if(card?p.hand[k]!==20:k!==-1||!p.qi||!coverMax(p,false))return false
 if(card)p.hand.splice(k,1);else p.qi--
 g.guardian={id:p.id,card}
 note(g,p.name+' 为 '+g.ps[g.target].name+' 使用'+(card?'舍身令':'挺身'))
 visual(g,'aid',p.id,g.target,0,card?'舍身令':'挺身')
 finishHelp(g);return true
}
function coverAI(g){
 let q=g.ps[g.target],risk=g.pending.atk-(g.pending.pen?0:q.armor)-2
 for(let i of g.helpers){
  let p=g.ps[i],k=p.hand.indexOf(20)
  if(p.bot&&risk>1&&(q.hp-risk<=8||p.hp+p.armor>q.hp+3||k>=0)){helpChoice(g,p,k);return}
 }
 finishHelp(g)
}

const defensive=id=>[4,5,14,15,17].includes(id)

const rand=n=>Math.floor(Math.random()*n),choose=a=>a[rand(a.length)],cap=(n,l,h)=>Math.min(h,Math.max(l,n)),face=()=>1+rand(6)
function deal(g,p){
if(p.hand.length>=5)return
p.hand.push(rand(allies(g,p).length?cards.length:18));visual(g,'draw',p.id,p.id,p.hand.length-1)}
const factions=['赤焰','苍澜']
function hostile(g,i,j){return g.teams?i%2!==j%2:i!==j}
function build(roster,teams=false){
teams=teams&&[4,6].includes(roster.length)
let max=[0,0,36,32,30,27,25][roster.length]
let g={teams,phase:'play',max,ps:roster.map((r,i)=>({...r,id:i,hp:max,qi:3,armor:teams?(i%2?(roster.length===4?4:i===1?2:3):0):i===0?0:roster.length===2?8:Math.round(i*(roster.length===6?2:3)/(roster.length-1)),hand:[rand(4),4+rand(2),teams?18+rand(3):6+rand(12)]})),turn:0,round:1,log:[],seq:0,track:0,events:[],clock:0}
begin(g);visual(g,'opening',0,0);return g}
function note(g,s){g.log.unshift(s);g.log.length=Math.min(g.log.length,30)}
function visual(g,type,by,to,n=0,title=''){g.events.push({type,by,to,n,title,key:++g.track});if(g.events.length>6)g.events.shift()}
function live(g){return g.ps.filter(p=>p.hp>0)}
function begin(g){
let p=g.ps[g.turn]
Object.assign(g,{phase:'play',dice:[],locks:[],rolls:3,boost:0,pierce:false,aided:false,guardian:null,helpers:[],played:0,changed:false,target:g.ps.slice(p.id+1).concat(g.ps.slice(0,p.id)).find(q=>q.hp>0&&hostile(g,p.id,q.id)).id,clock:Date.now()+75000})
if(g.round>1){p.qi=Math.min(8,p.qi+2);deal(g,p)}
note(g,'第 '+g.round+' 轮 · '+p.name+' 行动')}
function combos(g,focus=false){
let p=g.ps[g.turn],h=p.h,d=g.dice,counts=faces.map((_,n)=>d.filter(v=>v===n).length),same=Math.max(...counts),unique=counts.filter(Boolean).length,q=g.ps[g.target]
let [,blades,walls,hearts,fire,charge,stars]=counts,sign=mainFace[h]
let power=g.boost+([1,3].includes(h)?1:0)+blades+fire+(h===0?p.hp>g.max/3?1:3:h===2?(unique>=(g.ps.length===2?3:4)?2:1):h===4?q.hp<=g.max*.5?3:1:h===5?charge+1:0)
if(h===6){power++;if(hearts)hearts+=g.ps.length===2?2:1}
if(h===7)power+=blades>=2?3:1
if(h===8)power+=q.armor&&q.armor<=4?2:1
if(h===9){power+=charge&&unique>=3?2:1;if(charge>=2)walls++}
let [title,recipe,damage,ward,cure,pierce]=ultimates[h]
let data=[
[[],true,4,0,0],
[[1,4],blades&&fire,7,0,0],
[[2,3],walls&&hearts,5,1,1],
[[sign,6],counts[sign]&&stars,8,0,0],
[[6,6,6],stars>=3,14,0,0],
[recipe,recipe.every(v=>counts[v]),damage,ward,cure]]
return data.map(([rule,ok,atk,guard,heal],i)=>{
let cost=i===5?5:focus?2:0
if(focus&&i<5){let [a,b,c]=focusBonus[i];atk+=a;guard+=b;heal+=c}
return {rule,cost,ok:!!d.length&&!!ok&&p.qi>=cost&&!(focus&&i===5),name:i===5?title:i===4?'天命一掷':heroes[h][4+i],atk:atk+power,guard:guard+walls+(h===3?(g.ps.length===2?(2+(walls>=2?1:0)):walls?1:0):h===1&&walls?(g.ps.length===2?3:(walls>=2?2:1)):0),heal:heal+hearts,qi:charge,pen:h===8&&fire>0&&hearts>0&&q.armor<=4||i===5&&pierce||g.pierce||fire>=2||i===4||h===2&&unique>=5,draw:h===5&&(charge>=2||i===5)}})}
function actor(g){return g.phase==='cover'?g.helpers[0]:g.phase==='def'?g.target:g.turn}
function legalCard(g,p,id){
if(id>=18)return false
if(id===11&&!p.armor||id===12&&(!g.dice.length||!g.rolls||p.qi>=8)||id===13&&(p.hp<=3||p.qi===8)||id===16&&!g.dice.includes(4))return false
return !(id===2&&g.dice.every(v=>v===6)||id===7&&p.qi===8||id===9&&p.armor===10)&&cards[id]&&p.qi>=cards[id][1]&&(g.phase==='def'?defensive(id):g.phase==='play'&&g.played<2&&!defensive(id)&&(![2,8].includes(id)||g.dice.length>0)&&(id!==3||g.rolls<3)&&(id!==1||p.hp<g.max)&&(id!==6||!g.pierce))}
function act(g,who,msg){
if(!g||g.phase==='end'||!g.ps[who]||(g.phase!=='cover'&&who!==actor(g))||!msg||!Number.isInteger(msg.x))return false
let {op,x,y}=msg,p=g.ps[who],q=g.ps[g.target]
if(g.phase==='cover'){
if(op!=='cover'||!helpChoice(g,p,x))return false
}else if(g.phase==='def'){
if(op!=='def'||x< -1||x>=p.hand.length||x>=0&&!legalCard(g,p,p.hand[x]))return false
let id=x<0?-1:p.hand.splice(x,1)[0],att=g.ps[g.turn]
if(id>=0)p.qi-=cards[id][1]
let rolls=[face(),face()]
if(id===17){rolls=rolls.map(v=>v===1?2:v);deal(g,p)}
let block=rolls.reduce((a,v)=>a+(v===2?3:v===6?2:v===1?1:0),0)+(id===4?4:id===14?2:0)
let heal=rolls.filter(n=>n===3).length,revenge=rolls.filter(n=>n===4).length
p.hp=Math.min(g.max,p.hp+heal);p.qi=Math.min(8,p.qi+rolls.filter(n=>n===5).length)
let n=Math.max(0,g.pending.atk-block),shield=g.pending.pen&&id!==14?0:Math.min(p.armor,n);n-=shield;p.armor-=shield
if(g.guardian){
 let {id:friend,card}=g.guardian,a=g.ps[friend],share=Math.min(n,coverMax(a,card)),paid=Math.max(0,share-(card?2:0)),used=Math.min(a.armor,paid)
 n-=share;a.armor-=used;a.hp-=paid-used
 note(g,a.name+' 分担 '+share+'，消耗 '+used+' 盾、'+(paid-used)+' 血')
 visual(g,'aid',p.id,a.id,share,'分担 '+share)
}
p.hp=Math.max(0,p.hp-n)
if(!p.hp&&g.round===1&&g.target>g.turn){p.hp=1;note(g,p.name+' 首轮保护，保留 1 点生命')}
let back=revenge+(id===5?4:id===15?Math.min(4,Math.floor(Math.min(g.pending.atk,block+shield)/2)):0);att.hp=Math.max(0,att.hp-back)
note(g,p.name+' 防骰 '+rolls.map(v=>faces[v]).join(' / ')+'，抵消 '+(block+shield)+'，受伤 '+n+(heal?'，治疗 '+heal:'')+(back?'，反击 '+back:''))
visual(g,'def',who,g.turn,n,(id>=0?cards[id][0]+' · ':'')+'格挡 '+(block+shield))
g.last={rolls,block,shield,n,back}
for(let a of [p,att])if(!a.hp){note(g,a.name+' 已出局');visual(g,'ko',a.id,a.id)}
if(new Set(live(g).map(a=>g.teams?a.id%2:a.id)).size<=1){g.phase='end';g.winner=live(g)[0]?.id??-1;g.clock=0;if(g.teams&&g.winner>=0)note(g,factions[g.winner%2]+' 阵营获胜')}
else{do{g.turn=(g.turn+1)%g.ps.length;if(!g.turn)g.round++}while(!g.ps[g.turn].hp);begin(g)}
}else if(op==='aid'){
if(!support(g,p,g.ps[x],y))return false
}else if(op==='target'){
if(!g.ps[x]?.hp||!hostile(g,x,who))return false;g.target=x
}else if(op==='roll'){
if(g.rolls<=0||g.locks.filter(Boolean).length===5)return false
g.dice=Array.from({length:5},(_,i)=>g.locks[i]?g.dice[i]:face());g.rolls--;visual(g,'roll',who,who)
}else if(op==='reshape'){
if(g.changed||p.qi<3||!g.dice[x]||!Number.isInteger(y)||y<1||y>6||g.dice[x]===y)return false
p.qi-=3;g.changed=true;g.dice[x]=y;g.locks[x]=true
note(g,p.name+' 改骰 · '+faces[y]+'（−3 气）');visual(g,'card',who,who,0,'改骰 · '+faces[y])
}else if(op==='lock'){
if(!g.dice[x]||g.rolls<=0)return false;g.locks[x]=!g.locks[x]
}else if(op==='card'||op==='sell'){
let id=p.hand[x];if(id===undefined||g.played>=2)return false
if(op==='sell'){p.qi=Math.min(8,p.qi+1);note(g,p.name+' 弃牌聚气')}
else{
if(id===2&&g.dice[y]===6||!legalCard(g,p,id)||[2,8].includes(id)&&(!Number.isInteger(y)||!g.dice[y]))return false
p.qi-=cards[id][1]
if(id===0)g.boost+=3
if(id===1)p.hp=Math.min(g.max,p.hp+5)
if(id===2||id===8)g.dice[y]=id===2?6:7-g.dice[y]
if(id===3)g.rolls++
if(id===6)g.pierce=true
if(id===7)p.qi=Math.min(8,p.qi+2)
if(id===11){let n=Math.min(4,p.armor);p.armor-=n;g.boost+=n}
if(id===12){p.qi=Math.min(8,p.qi+g.rolls);g.rolls=0}
if(id===13){p.hp-=3;p.qi=Math.min(8,p.qi+3)}
if(id===16)g.dice.forEach((v,i)=>{if(v===4){g.dice[i]=3;g.locks[i]=true}})
if(id===9)p.armor=Math.min(10,p.armor+4)
note(g,p.name+' 使用 '+cards[id][0]);visual(g,'card',who,who,0,cards[id][0])}
g.played++;p.hand.splice(x,1);if(op==='card'&&id===10){deal(g,p);deal(g,p)}
}else if(op==='attack'){
if(y!==undefined&&y!==0&&y!==1)return false
let a=combos(g,y===1)[x];if(!a?.ok)return false
p.qi-=a.cost
if(a.cost===2)a.name+='·强'

g.pending=a;p.hp=Math.min(g.max,p.hp+a.heal);p.armor=Math.min(10,p.armor+a.guard);p.qi=Math.min(8,p.qi+a.qi);if(a.draw)deal(g,p)
g.phase='def';g.clock=Date.now()+(x===5?26300:24000)
note(g,p.name+' → '+q.name+' · '+a.name+' '+a.atk+' 伤害'+(a.cost?'（−'+a.cost+' 气）':''));visual(g,x===5?'ultimate':'attack',who,q.id,a.atk,a.name)
if(g.teams){
 let helpers=allies(g,q).filter(t=>t.hand.includes(20)||t.qi&&coverMax(t,false)).sort((a,b)=>Number(a.bot)-Number(b.bot)||b.hp-a.hp)
 if(helpers.length){g.helpers=helpers.map(t=>t.id);g.phase='cover';g.clock=Date.now()+(x===5?10300:8000);g.helpKey=g.seq+1}
}
}else return false
g.seq++;return true}
function robot(g){
if(g.phase==='cover'){coverAI(g);g.seq++;return true}
let p=g.ps[actor(g)],send=(op,x=0,y=0)=>act(g,p.id,{op,x,y})
if(g.phase==='def')return send('def',p.hand.findIndex(id=>legalCard(g,p,id)))
if(!g.dice.length&&g.teams){
 let a=allies(g,p).sort((a,b)=>a.hp+a.armor-b.hp-b.armor)[0]
 if(a){
 let k=p.hand.findIndex(id=>id===18&&g.max-a.hp>=3||id===19&&a.armor<=6)
 if(k>=0&&canAid(g,p,a,k))send('aid',a.id,k)
 else if(a.hp<=g.max*.56&&p.qi>=2&&canAid(g,p,a,-1))send('aid',a.id,-1)
 else if(a.armor<2&&p.qi>=4&&canAid(g,p,a,-2))send('aid',a.id,-2)
 }}
if(!g.dice.length){let targets=live(g).filter(v=>hostile(g,p.id,v.id)),victim=choose(targets);send('target',victim.id);return send('roll')}
let opts=combos(g),best=opts.map((m,k)=>({...m,k})).filter(m=>m.ok).sort((a,b)=>b.atk+b.guard*.7+b.heal*.6-a.atk-a.guard*.7-a.heal*.6)[0]
if(g.rolls&&best.k<3&&best.atk<11){
let seen=new Set();g.locks=g.dice.map(v=>{let keep=v===6||v===mainFace[p.h]||v===1||v===4||v===3&&p.hp<=g.max*.45&&!seen.has(3);seen.add(v);return keep})
if(!g.locks.every(Boolean))return send('roll')}
let c=p.hand.findIndex(id=>legalCard(g,p,id)&&([0,1,7,9,10,12].includes(id)||id===11&&p.armor>=3||id===13&&p.qi<2&&p.hp>=12||id===16&&p.hp<=5))
if(c!==-1&&!(best.k===5&&(p.qi-cards[p.hand[c]][1]<5||p.hand[c]===16)))send('card',c)
else if(p.hand.length===5&&p.hand.every(id=>![0,1,7,9].includes(id)))send('sell',0)
let value=m=>m.atk+.65*m.guard+.85*Math.min(m.heal,g.max-p.hp)+.4*m.qi+(m.pen?Math.min(4,g.ps[g.target].armor):0)+(m.draw?1:0)-.42*m.cost
let plan={score:-Infinity}
function consider(i=-1,y=0){
for(let boost of [0,1]){
if(boost&&p.qi<2)continue
combos(g,!!boost).forEach((m,k)=>{
if(!m.ok)return
let score=value(m)-(i<0?0:1.5)
if(score>plan.score)plan={score,k,boost,i,y}
})}}
consider()
if(!g.changed&&p.qi>=3&&plan.k!==5){
let orig=g.dice.slice();p.qi-=3
for(let i=0;i<5;i++){
if(orig.indexOf(orig[i])!==i)continue
for(let y of [6,mainFace[p.h],4])if(y!==orig[i]){g.dice[i]=y;consider(i,y)}
g.dice[i]=orig[i]}
p.qi+=3}
if(plan.i>=0)send('reshape',plan.i,plan.y)
return send('attack',plan.k,plan.boost)}


