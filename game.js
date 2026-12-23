'use strict'
const faces=['','攻击','防御','回血','火焰','聚气','星印'],sigils=['dice','attack','shield','heart','fire','bolt','star'],mainFace=[4,2,3,2,1,5]
const heroes=[
['烬锋','赤焰刀客','焚心','伤害 +1，生命不高于三分之一时改为 +3','火线','破阵斩','燎原势','焚城','#ff884e'],
['凝冬','寒霜术士','冰镜','含防御时额外得 1 盾，双防得 2 盾。双人局含防御得 3 盾','冰棱','霜刃','冰镜阵','永夜霜降','#89d9ff'],
['青翎','逐风游侠','穿林','伤害 +1，四种图案改为 +2，五种再穿盾','疾射','双星箭','风之痕','万箭归林','#97de79'],
['玄岳','金刚武僧','金身','含防御额外得 1 盾。双人局固定加 2 盾，双防时加 3 盾','碎石','伏虎拳','金钟罩','山崩','#ffcd58'],
['鸦隐','夜幕刺客','索命','伤害 +1，目标不高于半血时改为 +3（双人局 36%）','夜袭','双匕','潜影','无声绝杀','#da98ff'],
['惊霄','御雷天师','连雷','伤害 +1，每枚聚气再加 1，至少两枚时抽一张牌','掌雷','霹雳','雷阵','九天雷劫','#62ede3']]
const cards=[
['锻火',1,'出招伤害 +3','attack'],['回春',2,'恢复 5 点生命','leaf'],['移星',1,'任选一骰改成星印','dice'],['换日',1,'再获得一次重掷','dice'],['铁壁',1,'防御时额外减伤 4','shield'],['逆鳞',2,'防御时反击 4 点','attack'],['洞明',1,'本次攻击忽略护盾','wind'],['聚气',0,'获得 2 点气','bolt'],['镜转',1,'攻星、盾气、心火互换','dice'],['结界',1,'获得 4 点护盾','shield']]
const rand=n=>Math.floor(Math.random()*n),choose=a=>a[rand(a.length)],cap=(n,l,h)=>Math.min(h,Math.max(l,n)),face=()=>1+rand(6)
function deal(p){if(p.hand.length<5)p.hand.push(rand(cards.length))}
function build(roster){
let max=[0,0,36,32,30,27,25][roster.length]
let g={phase:'play',max,ps:roster.map((r,i)=>({...r,id:i,hp:max,qi:3,armor:i===0?0:roster.length===2?6:Math.round(i*3/(roster.length-1)),hand:[rand(4),4+rand(2),6+rand(4)]})),turn:0,round:1,log:[],seq:0,track:0,events:[],clock:0}
begin(g);return g}
function note(g,s){g.log.unshift(s);g.log.length=Math.min(g.log.length,30)}
function visual(g,type,by,to,n=0,title=''){g.events.push({type,by,to,n,title,key:++g.track});if(g.events.length>6)g.events.shift()}
function live(g){return g.ps.filter(p=>p.hp>0)}
function begin(g){
let p=g.ps[g.turn]
Object.assign(g,{phase:'play',dice:[],locks:[],rolls:3,boost:0,pierce:false,played:0,target:g.ps.slice(p.id+1).concat(g.ps.slice(0,p.id)).find(q=>q.hp>0).id,clock:Date.now()+75000})
if(g.round>1){p.qi=Math.min(8,p.qi+2);deal(p)}
note(g,'第 '+g.round+' 轮 · '+p.name+' 行动')}
function combos(g){
let p=g.ps[g.turn],h=p.h,d=g.dice,counts=faces.map((_,n)=>d.filter(v=>v===n).length),same=Math.max(...counts),unique=counts.filter(Boolean).length,q=g.ps[g.target]
let [,blades,walls,hearts,fire,charge,stars]=counts,sign=mainFace[h]
let power=g.boost+blades+fire+(h===0?p.hp>g.max/3?1:3:h===2?(unique>=4?2:1):h===4?q.hp<=g.max*(g.ps.length===2?0.36:0.5)?3:1:h===5?charge+1:0)
let data=[
[[],true,4,0,0],
[[1,4],blades&&fire,7,0,0],
[[2,3],walls&&hearts,5,1,1],
[[sign,6],counts[sign]&&stars,8,0,0],
[[6,6,6],stars>=3,14,0,0]]
return data.map(([rule,ok,atk,guard,heal],i)=>({rule,ok:!!d.length&&!!ok,name:i===4?'天命一掷':heroes[h][4+i],atk:atk+power,guard:guard+walls+(h===3?(g.ps.length===2?(2+(walls>=2?1:0)):walls?1:0):h===1&&walls?(g.ps.length===2?3:(walls>=2?2:1)):0),heal:heal+hearts,qi:charge,pen:g.pierce||fire>=2||i===4||h===2&&unique>=5,draw:h===5&&charge>=2}))}
function actor(g){return g.phase==='def'?g.target:g.turn}
function legalCard(g,p,id){return !(id===2&&g.dice.every(v=>v===6)||id===7&&p.qi===8||id===9&&p.armor===10)&&cards[id]&&p.qi>=cards[id][1]&&(g.phase==='def'?[4,5].includes(id):g.phase==='play'&&g.played<2&&![4,5].includes(id)&&(![2,8].includes(id)||g.dice.length>0)&&(id!==3||g.rolls<3)&&(id!==1||p.hp<g.max)&&(id!==6||!g.pierce))}
function act(g,who,msg){
if(!g||g.phase==='end'||who!==actor(g)||!msg||!Number.isInteger(msg.x))return false
let {op,x,y}=msg,p=g.ps[who],q=g.ps[g.target]
if(g.phase==='def'){
if(op!=='def'||x< -1||x>=p.hand.length||x>=0&&!legalCard(g,p,p.hand[x]))return false
let id=x<0?-1:p.hand.splice(x,1)[0],att=g.ps[g.turn]
if(id>=0)p.qi-=cards[id][1]
let rolls=[face(),face()],block=rolls.reduce((a,v)=>a+(v===2?3:v===6?2:v===1?1:0),0)+(id===4?4:0)
let heal=rolls.filter(n=>n===3).length,revenge=rolls.filter(n=>n===4).length
p.hp=Math.min(g.max,p.hp+heal);p.qi=Math.min(8,p.qi+rolls.filter(n=>n===5).length)
let n=Math.max(0,g.pending.atk-block),shield=g.pending.pen?0:Math.min(p.armor,n);n-=shield;p.armor-=shield;p.hp=Math.max(0,p.hp-n)
if(!p.hp&&g.round===1&&g.target>g.turn){p.hp=1;note(g,p.name+' 首轮保护，保留 1 点生命')}
let back=revenge+(id===5?4:0);att.hp=Math.max(0,att.hp-back)
note(g,p.name+' 防骰 '+rolls.map(v=>faces[v]).join(' / ')+'，抵消 '+(block+shield)+'，受伤 '+n+(heal?'，治疗 '+heal:'')+(back?'，反击 '+back:''))
visual(g,'def',who,g.turn,n,(id>=0?cards[id][0]+' · ':'')+'格挡 '+(block+shield))
g.last={rolls,block,shield,n,back}
for(let a of [p,att])if(!a.hp){note(g,a.name+' 已出局');visual(g,'ko',a.id,a.id)}
if(live(g).length<=1){g.phase='end';g.winner=live(g)[0]?.id??-1;g.clock=0}
else{do{g.turn=(g.turn+1)%g.ps.length;if(!g.turn)g.round++}while(!g.ps[g.turn].hp);begin(g)}
}else if(op==='target'){
if(!g.ps[x]?.hp||x===who)return false;g.target=x
}else if(op==='roll'){
if(g.rolls<=0||g.locks.filter(Boolean).length===5)return false
g.dice=Array.from({length:5},(_,i)=>g.locks[i]?g.dice[i]:face());g.rolls--;visual(g,'roll',who,who)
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
if(id===9)p.armor=Math.min(10,p.armor+4)
note(g,p.name+' 使用 '+cards[id][0]);visual(g,'card',who,who,0,cards[id][0])}
g.played++;p.hand.splice(x,1)
}else if(op==='attack'){
let a=combos(g)[x];if(!a?.ok)return false
g.pending=a;p.hp=Math.min(g.max,p.hp+a.heal);p.armor=Math.min(10,p.armor+a.guard);p.qi=Math.min(8,p.qi+a.qi);if(a.draw)deal(p)
g.phase='def';g.clock=Date.now()+24000
note(g,p.name+' → '+q.name+' · '+a.name+' '+a.atk+' 伤害');visual(g,'attack',who,q.id,a.atk,a.name)
}else return false
g.seq++;return true}
function robot(g){
let p=g.ps[actor(g)],send=(op,x=0,y=0)=>act(g,p.id,{op,x,y})
if(g.phase==='def')return send('def',p.hand.findIndex(id=>legalCard(g,p,id)))
if(!g.dice.length){let targets=live(g).filter(v=>v!==p),victim=choose(targets);send('target',victim.id);return send('roll')}
let opts=combos(g),best=opts.map((m,k)=>({...m,k})).filter(m=>m.ok).sort((a,b)=>b.atk+b.guard*.7+b.heal*.6-a.atk-a.guard*.7-a.heal*.6)[0]
if(g.rolls&&best.k!==3&&best.k!==4&&best.atk<11){
let seen=new Set();g.locks=g.dice.map(v=>{let keep=v===6||v===mainFace[p.h]||v===1||v===4||v===3&&p.hp<=g.max*.45&&!seen.has(3);seen.add(v);return keep})
if(!g.locks.every(Boolean))return send('roll')}
let c=p.hand.findIndex(id=>legalCard(g,p,id)&&[0,1,7,9].includes(id))
if(c!==-1)send('card',c)
else if(p.hand.length===5&&p.hand.every(id=>![0,1,7,9].includes(id)))send('sell',0)
return send('attack',best.k)}

