const $=id=>document.getElementById(id),icon=n=>'<svg aria-hidden="true"><use href="#'+n+'"/></svg>',btn=(n,f,c='',off=false)=>'<button class="'+c+'" onclick="'+f+'" '+(off?'disabled':'')+'>'+n+'</button>',art=h=>'<span class="art" style="--xy:'+h%3*50+'% '+(h>2?100:0)+'%;--accent:'+heroes[h][8]+'"></span>'
let chosen=0,nick='行客',count=2,seen=0,botTimer,waitTimer,tt,slot=null,lastRoll=0,invited=location.hash.slice(1).toUpperCase(),stall=0
const esc=s=>String(s).replace(/[&<>"']/g,v=>'&#'+v.charCodeAt(0)+';')
function toast(s){$('toast').textContent=s;$('toast').showPopover();clearTimeout(tt);tt=setTimeout(()=>$('toast').hidePopover(),2700)}
function hide(){$('modal').close()}
function popup(title,content){$('box').innerHTML='<div class="row"><h2>'+title+'</h2>'+btn('×','hide()')+'</div>'+content;if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0}
async function copyText(s){try{await navigator.clipboard.writeText(s);toast('已复制')}catch{if($('answer'))$('answer').select();else prompt('请手动复制',s)}}
function selectHero(i){
if(started||party.some((p,k)=>k!==me&&p.h===i))return
if(!host){upstream?.send({kind:'hero',h:i});return}
chosen=i;if(party.length){party[0].h=i;broadcast()}home()}
function pickCount(minimum){count=cap(count,minimum,6);return '<select aria-label="总人数" onchange="count=+this.value;home()">'+Array.from({length:7-minimum},(_,i)=>'<option value="'+(i+minimum)+'" '+(count===i+minimum?'selected':'')+'>'+(i+minimum)+' 人局</option>').join('')+'</select>'}
function home(){
if(started)return
$('app').className='lobby';$('leave').hidden=mode==='solo'
let solo=mode==='solo',h=heroes[chosen],name='<input id="nick" maxlength="9" aria-label="昵称" placeholder="输入昵称" value="'+esc(nick)+'" oninput="nick=this.value">',cast=heroes.map((p,i)=>{
let k=party.findIndex(s=>s.h===i),off=k>=0&&k!==me
return '<button class="tile '+(chosen===i?'chosen':'')+'" style="--accent:'+p[8]+'" onclick="selectHero('+i+')" '+(off?'disabled':'')+'>'+art(i)+'<span class="foot"><strong>'+p[0]+'</strong><small>'+p[1]+'</small></span>'+(off||chosen===i?'<span class="chip">'+(off?esc(party[k].name):'已选')+'</span>':'')+'</button>'
}).join('')
let control=solo?name+pickCount(2)+btn(icon('dice')+'单人开局','soloGame()','gold')+btn('创建房间','online()')+btn('加入房间','joinDialog()')+btn('手动直连','directDialog()','thin'):host?pickCount(Math.max(2,party.length))+btn('开始对局'+(count>party.length?' · 补 '+(count-party.length)+' 位电脑':''),'kickstart(count-party.length)','gold')+(room?btn('复制邀请链接','invite()'):btn('邀请下一位','directBox()')):btn('返回选角','exitGame(true)')
$('app').innerHTML='<div class="head"><small>OATHBOUND</small><h1>'+(solo?'选择你的英雄':room?'房间 '+room:'好友直连')+'</h1><p>'+(solo?'五枚骰子，三次机会。成为最后的赢家。':esc(netInfo))+'</p></div><div class="cast">'+cast+'</div><div class="stance"><b>'+h[2]+' · 天赋</b>'+h[3]+'</div>'+(solo?'':'<div class="list">'+party.map((p,i)=>'<span>'+art(p.h)+esc(p.name)+(i===me?' · 我':'')+'</span>').join('')+'</div>')+'<div><div class="controls">'+control+'</div><small>'+(solo?'单人补电脑 · 好友局 2–6 人 · 房主保持在线':host?'已入座 '+party.length+' / 6　选择总人数，空位由电脑接手。':'同桌英雄不能重复，可点空闲角色换人。')+'</small></div>'}
function invite(){copyText(location.href.split('#')[0]+'#'+room)}
function joinDialog(){popup('加入好友桌','<p>输入房主给你的七位房间码。</p><input maxlength="7" id="code" placeholder="房间码" value="'+(/^[A-Z2-9]{7}$/.test(invited)?invited:'')+'">'+btn('入座','joinRoom()','gold'))}
function joinRoom(){let c=$('code').value.trim().toUpperCase();if(!/^[A-Z2-9]{7}$/.test(c))return toast('请核对七位房间码');hide();online(c)}
function directDialog(){popup('手动直连','<p>适用于房间服务不可用时，需双方网络允许浏览器点对点连接。</p><div class="line">'+btn('我是房主','manual(true)')+btn('我是玩家','manual(false)')+'</div>')}
function soloGame(){party=[seat(chosen,nick)];kickstart(count-1)}
function exitGame(force=false){if(!force&&started&&states.phase!=='end'&&!confirm(host?'离桌会结束整桌对局，确定吗？':'离桌后电脑接手，确定吗？'))return
hide();resetNet();seen=0;slot=null;stall=0;clearTimeout(waitTimer);$('fx').replaceChildren();home()}
function symbol(i){return '<i class="glyph g'+i+'">'+icon(sigils[i])+'</i>'}
function rules(){popup('骰面与规则','<p>点骰子保留，重掷其余骰子。共三次机会，选亮起的招式结算全部图案。点其他座位切换目标。</p><div class="rulegrid">'+[1,2,3,4,5,6].map((i)=>'<div>'+symbol(i)+' <b>'+faces[i]+'</b>　'+['','伤害 +1','护盾 +1','回复 1 生命','伤害 +1，双火穿盾','获得 1 气','配合本命图案施放绝招'][i]+'</div>').join('')+'</div><p>攻、盾、心、火、气按枚累计，星印用来组合。三枚星印可发动天命一掷。伤害、盾和回血预览已包括天赋效果。本命图案见第四个招式。</p><p><b>防守</b>　被攻击时可打出一张防御牌，再掷两骰。防御挡 3，星印挡 2，攻击挡 1，回血先回 1，火焰反击 1，聚气加 1 气。护盾抵消剩余伤害，穿盾仍能被防骰挡住。</p><p><b>手牌</b>　进攻每回合使用或弃牌共两张。第二轮起每次行动前 +2 气并抽一张。最多 8 气、10 盾、5 张手牌。</p><p><b>胜负</b>　生命归零出局，最后一人获胜，同时倒下则平局。后手带盾，首轮未行动时受致命伤保留 1 生命。联机进攻 75 秒、防守 24 秒，超时由电脑代行，房主离开结束对局。</p>')}
function die(n,i,g,allow,rolling){
return '<button aria-label="骰子 '+(i+1)+' '+(faces[n]||'未掷')+'" style="--tilt:'+[-7,5,-4,8,-5][i]+'deg;animation-delay:'+i*.047+'s" class="die '+(g.locks[i]?'lock ':rolling?'rolling ':'')+(slot!=null?'targeting':'')+'" '+(!allow?'disabled':'')+' onclick="tapDie('+i+')">'+symbol(n)+'</button>'}
function tapDie(n){let g=states;if(!g.dice.length)return send('roll')
if(slot!=null){if(g.ps[me].hand[slot]===2&&g.dice[n]===6)return toast('请选择非星印的骰子');let k=slot;slot=null;return send('card',k,n)}
if(!g.rolls)return toast('次数已用完，请选招式');send('lock',n)}
function use(i){
let g=states,p=g.ps[me],id=p.hand[i],c=cards[id],ok=legalCard(g,p,id)&&actor(g)===me,discard=actor(g)===me&&g.phase==='play'&&g.played<2
popup(c[0]+' · '+c[1]+' 气','<p>'+c[2]+'</p><small>'+([4,5].includes(id)?'受击时可用，随后自动掷防骰。':'进攻阶段使用。')+(!ok?' 当前时机、气量或条件不符。':'')+'</small><div class="line">'+(ok?btn('打出','playCard('+i+')','gold'):'')+(discard?btn('弃牌 +1 气','hide();send(\'sell\','+i+')'):'')+'</div>')}
function playCard(i){hide();slot=null;if(states.phase==='def')send('def',i);else if([2,8].includes(states.ps[me].hand[i])){slot=i;display()}else send('card',i)}
function schedule(){
clearTimeout(botTimer);if(!host||!states||states.phase==='end')return
let g=states,p=g.ps[actor(g)]
let delay=p.bot?(g.phase==='def'?1850:g.dice.length?1220:1550):mode==='solo'?0:Math.max(50,g.clock-Date.now())
if(!delay)return
botTimer=setTimeout(()=>{if(states!==g)return
robot(g);if(!p.bot&&actor(g)===p.id&&g.phase==='play')g.clock=Date.now()+1800
broadcast();display();schedule()},delay)}
function display(){
let g=states;if(!g)return
$('leave').hidden=false;$('app').className='match'
let p=g.ps[me],cur=g.ps[g.turn],q=g.ps[g.target],h=heroes[p.h],my=actor(g)===me&&g.phase!=='end',def=g.phase==='def',end=g.phase==='end',attack=my&&!def
if(!attack)slot=null
let events=g.events.filter(e=>e.key>seen);seen=g.track
let rolling=events.some(e=>e.type==='roll'),arr=g.dice.length?g.dice:[0,0,0,0,0]
if(rolling)lastRoll=performance.now()
if(!my&&$('modal').open&&$('box').querySelector('.line'))hide()
let status=end?g.winner<0?'同归于尽':esc(g.ps[g.winner].name)+' 获胜':def?(my?'轮到你防御':esc(q.name)+' 防御中'):my?'轮到你进攻':esc(cur.name)+' 进攻中'
let hint=end?'对局结束':def?esc(cur.name)+' · '+g.pending.name+'　'+g.pending.atk+' 伤害'+(g.pending.pen?' · 穿盾':''):slot!=null?'点击要改变的骰子':my?(!g.dice.length?'先掷五枚骰子，再点选保留的骰子':'选亮起的招式攻击 '+esc(q.name)+(g.ps.length>2?' · 点头像换目标':'')):'攻击目标 · '+esc(q.name)
let actions=end?(host?btn(mode==='solo'?'返回大厅':'再来一局','again()','gold'):btn('离桌','exitGame(true)')+' 等待房主再开'):def?my?btn('掷防骰','send(\'def\',-1)','gold')+p.hand.map((id,i)=>legalCard(g,p,id)&&p.hand.indexOf(id)===i?btn(cards[id][0]+' · '+cards[id][1]+' 气','send(\'def\','+i+')'):'').join(''):'等待防骰':slot!=null?btn('取消改骰','slot=null;display()'):my?btn(icon('dice')+(!g.dice.length?'掷骰':g.rolls?'重掷 · 余 '+g.rolls+' 次':'选择下方招式'),"send('roll')",'gold',!g.rolls||g.locks.filter(Boolean).length===5):'剩余掷骰 '+g.rolls+' 次'
let moves=combos(g).map((a,i)=>btn('<strong>'+a.name+'</strong><span>'+(i?a.rule.map(symbol).join(''):'任意')+'</span><em>'+a.atk+'伤'+(a.guard?' '+a.guard+'盾':'')+(a.heal?' 回'+a.heal:'')+(a.qi?' '+a.qi+'气':'')+(a.draw?' 抽牌':'')+(a.pen?' 穿':'')+'</em>',"send('attack',"+i+")",'move '+(a.ok?'ready':''),!attack||!a.ok||slot!=null)).join('')
let tray='<section class="tray"><div class="phase"><small>第 '+g.round+' 轮　·　'+live(g).length+' 人存活 <span id="timer"></span></small><h2>'+status+'</h2><div class="info">'+hint+'</div></div><div class="well">'+arr.map((n,i)=>die(n,i,g,attack,rolling)).join('')+'</div><div class="list">'+actions+'</div></section>'
let deck=p.hand.map((id,i)=>{let a=cards[id];return '<button style="--tilt:'+(i-1)*2+'deg" class="paper" onclick="use('+i+')" '+(!p.hp||end?'disabled':'')+'><span>'+a[1]+'</span>'+icon(a[3])+'<strong>'+a[0]+'</strong><small>'+a[2]+'</small></button>'}).join('')
$('app').innerHTML=paintTable(g,h,hint,status,tray,deck,moves,attack,def,end,p)
events.forEach(e=>animate(e,g));timer()}
function rival(id){let a=states.ps[id];if(id!==me&&states.phase==='play'&&states.turn===me&&a.hp&&states.target!==id){send('target',id);return}
let h=heroes[a.h];popup(esc(a.name)+' · '+h[0],'<b>'+h[2]+'</b><p>'+h[3]+'</p>生命 '+a.hp+'　气 '+a.qi+'　护盾 '+a.armor)}
function timer(){if(states&&mode!=='solo'&&states.phase!=='end'&&$('timer'))$('timer').textContent=' · '+Math.max(0,Math.ceil((states.clock-Date.now())/1000))+' 秒'}
setInterval(timer,500)

function center(id){
let a=document.querySelector('[data-seat="'+id+'"]')?.getBoundingClientRect()
return a?{x:a.x+a.width/2,y:a.y+a.height*.5}:{x:innerWidth/2,y:innerHeight/2}}
function floatText(txt,id,c){let n=document.createElement('div'),p=center(id);n.className='pop';n.textContent=txt;Object.assign(n.style,{left:cap(p.x,105,innerWidth-105)+'px',top:Math.max(p.y,90)+'px',color:c});$('fx').append(n);setTimeout(()=>n.remove(),1200)}
function animate(e,g){
if(matchMedia('(prefers-reduced-motion: reduce)').matches||e.type==='roll')return
let h=g.ps[e.by].h,col=heroes[h][8]
if(e.type==='card')return floatText(e.title,e.by,col)
if(e.type==='ko')return setTimeout(()=>floatText('出局',e.by,'#ff9577'),540)
if(e.type==='attack'){
let n=document.createElement('div');n.className='cut';n.style.setProperty('--accent',col);n.innerHTML=art(h)+'<div><small>'+heroes[h][0]+'</small><h1>'+esc(e.title)+'</h1></div>';$('fx').append(n);setTimeout(()=>n.remove(),1150)}
if(e.type==='def'){
floatText(e.title+'　−'+e.n,e.by,'#ffdd9e');let pop=document.createElement('div');pop.className='defpop';pop.innerHTML=g.last.rolls.map(symbol).join('')+' 实伤 '+e.n;$('fx').append(pop);setTimeout(()=>pop.remove(),1350)
document.querySelector('[data-seat="'+e.by+'"]')?.animate([{translate:'0 0'},{translate:'-8px 2px',filter:'brightness(2)'},{translate:'7px -4px'},{translate:'0 0'}],{duration:360})}
setTimeout(()=>{if(states&&started)burst(e,h,col)},e.type==='attack'?550:0)}
let activeFX=[]
function burst(e,h,col){
let from=center(e.by),to=center(e.to),def=e.type==='def'
if(def)to=from
activeFX.push({from,to,def,h,col,at:performance.now()});if(activeFX.length===1)requestAnimationFrame(drawFX)}
const cv=$('spark'),cx=cv.getContext('2d')
function drawFX(now){
if(cv.width!==innerWidth||cv.height!==innerHeight){cv.width=innerWidth;cv.height=innerHeight}
cx.clearRect(0,0,cv.width,cv.height)
for(let {from:a,to:b,col,def,h,at} of activeFX){
let t=cap((now-at)/870,0,1),u=Math.min(1,t*2),x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u
cx.save();cx.globalCompositeOperation='lighter';cx.strokeStyle=def?'#75d7ff':col;cx.shadowColor=cx.strokeStyle;cx.shadowBlur=10;cx.lineWidth=4;cx.globalAlpha=1-t*t
if(def||h===3){cx.beginPath();cx.arc(x,y,20+60*t,0,7);cx.stroke()}
else if(h===5){cx.beginPath();cx.moveTo(a.x,a.y);for(let j=1;j<=17;j++)cx.lineTo(a.x+(x-a.x)*j/17+rand(32)-16,a.y+(y-a.y)*j/17+rand(32)-16);cx.stroke()}
else{for(let j=-1;j<=1;j++){cx.beginPath();cx.moveTo(x+j*12,y);cx.quadraticCurveTo(x+35*j,y+15,x-(b.x-a.x)*.24+j*25,y-(b.y-a.y)*.24);cx.stroke()}}
cx.translate(x,y);cx.rotate(t*3)
for(let j=0;j<22;j++){cx.rotate(Math.PI/11);let r=(8+j%6*10)*(1+t*1.4);cx.fillStyle=j%3?cx.strokeStyle:'#fff8cc';cx.fillRect(r,0,h===2?25:5,2.8)}
if(h===0||h===4){cx.rotate(-t*4);cx.lineWidth=8;cx.beginPath();cx.arc(0,0,64,0,4);cx.stroke();if(h===4){cx.beginPath();cx.arc(0,0,86,3,6);cx.stroke()}}
if(h===1){for(let i=0;i<6;i++){cx.rotate(Math.PI/3);cx.beginPath();cx.moveTo(0,0);cx.lineTo(0,78);cx.lineTo(14,35);cx.closePath();cx.stroke()}}
cx.restore()}
activeFX=activeFX.filter(f=>now-f.at<870)
if(activeFX.length)requestAnimationFrame(drawFX)}
const seatMap={2:['s','n'],3:['s','nw','ne'],4:['s','w','n','e'],5:['s','sw','nw','ne','se'],6:['s','sw','nw','n','ne','se']}
function around(g){
return g.ps.map(a=>{
let dir=seatMap[g.ps.length][(a.id-me+g.ps.length)%g.ps.length],self=a.id===me,active=actor(g)===a.id&&g.phase!=='end',target=a.id===g.target&&g.phase!=='end',h=heroes[a.h]
let marks=!a.hp?'出局':g.winner===a.id?'胜者':active?(g.phase==='def'?'防御':'行动'):target?'目标':self?'我':a.bot?'电脑':a.id===0?'房主':(a.id+1)+' 号'
return '<div class="seat '+dir+(active?' lit':'')+(target?' aimed':'')+(a.hp?'':' dead')+'" data-seat="'+a.id+'" style="--accent:'+h[8]+'">'+(!self&&a.hp?'<div class="backs">'+a.hand.map((_,i)=>'<i style="--a:'+((i-(a.hand.length-1)/2)*9)+'deg">'+icon('dice')+'</i>').join('')+'</div>':'')+'<button class="stand" onclick="rival('+a.id+')">'+art(a.h)+'<div class="plaque"><strong>'+h[0]+'</strong><span>'+(self?'我 · ':'')+esc(a.name)+'</span><div class="hp"><i style="width:'+a.hp*100/g.max+'%"></i></div><small><b>气 '+a.qi+'</b>　盾 '+a.armor+'</small></div><span class="token">'+a.hp+'</span><span class="ribbon">'+marks+'</span></button></div>'}).join('')}
function journal(){popup('战局记录',states.log.map(a=>'<p>'+esc(a)+'</p>').join(''))}
function paintTable(g,h,info,status,tray,deck,moves,attack,def,end,p){
return '<div class="field count'+g.ps.length+'"><div class="seal"><i></i></div><div class="corners">'+btn(icon('book')+'战报','journal()','thin')+'<small>'+ (mode==='solo'?'人机对战':room?'房间 '+room:'好友直连')+'</small></div>'+around(g)+tray+'</div><div class="shelf">'+(end?'<div class="info">'+status+'</div>':def?'<div class="info">防御挡 3 · 星印挡 2 · 攻击挡 1 · 火焰反击 · 回血与聚气各 +1</div>':'<div class="moves">'+moves+'</div>')+'<div class="rack"><div class="passive"><b>'+h[0]+' · '+h[2]+'</b><small>'+h[3]+'</small></div><section class="deck">'+deck+(!p.hp?'已出局，观战中':!p.hand.length?'下一轮补牌':'')+'</section><button class="snippet" onclick="journal()"><b>战报 ›</b><small>'+g.log.slice(0,2).map(esc).join('<br>')+'</small></button></div></div>'}


home()
if(/^[A-Z2-9]{7}$/.test(invited))joinDialog()

