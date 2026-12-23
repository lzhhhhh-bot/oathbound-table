let host=true,mode='solo',me=0,room='',party=[],links=new Map(),peer,upstream,states=null,started=false,connections=[],pc,netInfo='',pendingJoin=false
const validH=i=>Number.isInteger(i)&&i>=0&&i<heroes.length,available=()=>heroes.map((_,i)=>i).filter(h=>!party.some(p=>p.h===h))
function statusMsg(s){netInfo=s;if(!started)home()}
function resetNet(){
if(!host)upstream?.send({kind:'leave'});let old=peer;peer=null;links.clear();connections.forEach(c=>c.close());connections=[];old?.destroy();pc=null
party=[];room='';upstream=null;pendingJoin=false;host=true;me=0;mode='solo';netInfo='';started=false;states=null;clearTimeout(botTimer)}
function clean(n){return String(n||'').replace(/[^\u3400-\u9fffA-Za-z0-9_·-]/g,'').slice(0,9)||'旅人'}
function seat(h,name,bot=false){return {h,name:clean(name),bot}}
let preferTeams=true
function teamMode(){return preferTeams&&[4,6].includes(count)}
function refreshRoom(){count=cap(count,Math.max(2,party.length),6);home();broadcast()}
function swapLane(i){
 if(!host||started||!teamMode()||i===0||!party[i])return
 let j=party.findIndex((p,k)=>k>0&&i%2!==k%2)
 if(j<0)return toast('再邀请一位朋友即可换队')
 ;[party[i],party[j]]=[party[j],party[i]]
 refreshRoom()
}
function broadcast(){
if(!host)return
for(let [l,p] of links){
let id=party.indexOf(p)
if(id<0)continue
let data=states?{...states,ps:states.ps.map(a=>a.id===id?a:{...a,hand:a.hand.map(()=>-1)})}:null
l.send({kind:'sync',id,party,states:data,count,preferTeams})}}
function kickstart(bots){
if(!host||started||pendingJoin||party.length+bots<2||party.length+bots>6)return
while(bots-->0){let h=choose(available());party.push(seat(h,heroes[h][0],true))}
started=true;count=party.length;states=build(party,teamMode());seen=0;broadcast();display();schedule()}
function runCmd(id,msg){
if(!host||!states||!msg||(states.phase==='cover'?msg.helpKey!==states.helpKey:msg.seq!==states.seq)||!act(states,id,msg))return
broadcast();display();schedule()}
function send(op,x=0,y=0){
if(!states||(actor(states)!==me&&!(states.phase==='cover'&&states.helpers.includes(me))))return
let m={kind:'act',op,x,y,seq:states.seq,helpKey:states.helpKey}
if(host)runCmd(me,m);else upstream?.send(m)}
function handleClient(l,m){
if(!host||!m||typeof m!=='object')return
let p=links.get(l)
if(m.kind==='hi'&&!p){
if(started||party.length>=6)return l.send({kind:'deny',why:started?'对局已开始':'满桌了'})
let h=available().includes(m.h)?m.h:available()[0]
let name=clean(m.name);if(party.some(v=>v.name===name))name=name.slice(0,7)+'·'+(party.length+1)
p=seat(h,name);links.set(l,p);party.push(p);pendingJoin=false;refreshRoom();return}
if(!p)return
if(m.kind==='leave')return disconnect(l)
if(m.kind==='hero'&&!started&&available().includes(m.h)){p.h=m.h;broadcast();home()}
else if(started&&m.kind==='act')runCmd(party.indexOf(p),m)}
function receiveHost(l,m){
if(l!==upstream||host||!m||/[<>&'\\]/.test(JSON.stringify(m)))return
if(m.kind==='deny'){statusMsg(m.why);return}
if(m.kind!=='sync'||!Array.isArray(m.party)||!m.party[m.id]||m.party.length>6||!m.party.every(p=>validH(p.h)))return
count=cap(m.count||m.party.length,2,6);preferTeams=!!m.preferTeams;party=m.party;me=m.id;chosen=party[me].h;states=m.states;started=!!states;netInfo='已入座，等待房主开局'
if(started)display();else{seen=0;slot=null;home()}}
function again(){
if(!host||states?.phase!=='end')return
if(mode==='solo'){exitGame(true);return}
for(let [l,p] of links)if(!party.includes(p))links.delete(l)
party=party.filter(p=>!p.bot);states=null;started=false;seen=0;slot=null;broadcast();home()}
function disconnect(l){
if(host&&links.has(l)){
let p=links.get(l);links.delete(l)
if(started){states.ps[party.indexOf(p)].bot=true;p.bot=true;note(states,p.name+' 断线，电脑接手');display();schedule()}
else{party.splice(party.indexOf(p),1);home()}
broadcast()}
else if(!host&&l===upstream){upstream=null;if(started)popup('房主已离线','本局已结束。房主需保持网页打开。'+btn('返回大厅','exitGame(true)'));else statusMsg('连接已关闭，可返回后重试')}}
function wire(l,guest){
if(guest)upstream=l
l.on('data',m=>guest?receiveHost(l,m):handleClient(l,m))
l.on('iceStateChanged',s=>{if(['failed','closed'].includes(s))disconnect(l)});l.on('close',()=>disconnect(l));l.on('error',()=>disconnect(l))
if(guest)l.on('open',()=>l.send({kind:'hi',name:nick,h:chosen}))}
function online(code=''){
if(!window.Peer)return toast('联机库未载入，请尝试直连')
host=!code;mode='net';room=code||[...crypto.getRandomValues(new Uint8Array(7))].map(x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('')
party=host?[seat(chosen,nick)]:[];statusMsg('正在接入房间服务…')
let a=peer=new Peer(host?'oathcn-v1-'+room:undefined,{debug:0})
a.on('connection',l=>{if(host&&a===peer)wire(l,false);else l.close()})
a.on('open',()=>{if(a!==peer)return
if(host)statusMsg('房间已开启，分享邀请码给好友')
else{statusMsg('正在连接房主…');wire(a.connect('oathcn-v1-'+room,{reliable:true,serialization:'json'}),true)}})
a.on('disconnected',()=>{if(peer===a&&!started)statusMsg('房间服务断开，请重新建房')});a.on('error',e=>{if(a===peer&&!started)statusMsg((e.type==='peer-unavailable'?'房间不存在或房主已离开':'房间服务连接失败')+'，可改用直连')})
setTimeout(()=>{if(peer===a&&!started&&(!a.open||!host&&!party.length))statusMsg('连接超时，请检查网络或改用直连')},14500)}
function manual(asHost){
if(!party.length){resetNet();host=asHost;mode='direct';if(host)party=[seat(chosen,nick)]}
statusMsg(host?'直连模式 · 每位好友使用独立邀请串':'直连模式 · 请粘贴房主的邀请串')
directBox()}
function directBox(){
popup('手动直连', '<p>双方通过聊天工具私下交换两段连接串。串中含网络地址，仅与信任的朋友分享。</p><p>'+(host?'① 生成邀请串发给一位好友。③ 将对方回传的应答串粘贴在下方，确认接入。':'② 粘贴房主邀请串，生成应答串发回房主，保持窗口打开。')+'</p><textarea id="token" placeholder="在此粘贴'+(host?'应答串':'邀请串')+'"></textarea><div class="line">'+(host?btn('生成邀请串','signal(0)')+btn('确认接入','signal(2)'):btn('生成应答串','signal(1)'))+'</div><textarea id="answer" readonly placeholder="生成的连接串"></textarea>'+btn('复制生成的串','copyText(document.getElementById(\'answer\').value)')+'<p id="progress"></p>')}
function directWire(dc,guest){
let l={send:m=>{if(dc.readyState==='open')dc.send(JSON.stringify(m))}}
dc.onmessage=e=>{try{let m=JSON.parse(e.data);guest?receiveHost(l,m):handleClient(l,m)}catch{}}
dc.onopen=()=>{hide();if(guest){upstream=l;l.send({kind:'hi',name:nick,h:chosen})}}
dc.onclose=()=>disconnect(l);dc.onclosing=()=>disconnect(l)}
async function signal(step){
let out=$('progress')
try{
if(step===2){if(!pc)throw Error();await pc.setRemoteDescription({type:'answer',sdp:atob($('token').value.trim())});out.textContent='连接中…';return}
let sdp=step?atob($('token').value.trim()):null
out.textContent='正在收集地址，约需 5 秒…'
let a=pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});connections.push(a)
if(!step)directWire(a.createDataChannel('table'),false)
else{a.ondatachannel=e=>directWire(e.channel,true);await a.setRemoteDescription({type:'offer',sdp})}
await a.setLocalDescription(step?await a.createAnswer():await a.createOffer())
await new Promise(done=>{a.onicegatheringstatechange=()=>{if(a.iceGatheringState==='complete')done()};setTimeout(done,5200)})
if(a!==pc||!$('answer'))return
$('answer').value=btoa(a.localDescription.sdp);out.textContent='已生成，请复制发给好友'
}catch{out.textContent='连接串无效，请重新生成配对。'}}


window.addEventListener('pagehide',()=>{if(!host)upstream?.send({kind:'leave'})})
