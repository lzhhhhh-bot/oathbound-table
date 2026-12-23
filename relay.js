'use strict'
// Room code stays in the fragment. Relays see an opaque topic and sealed per-seat messages.
let relay=null
const roomAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function makeCode(){return Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>roomAlphabet[n%32]).join('')}
function isCode(c){return /^[A-Z2-9]{12}$/.test(c)}
function netLabel(text){
 if(!started)statusMsg(text)
 else if(text)toast(text)
}
const savedKey='oath-session-3'
function loadSession(){
 try{let s=JSON.parse(sessionStorage.getItem(savedKey));return s&&Date.now()-s.time<3*3600000?s:null}catch{return null}
}
function saveRoom(){
 if(!relay||relay.denied||!room)return
 let snapshot={room,time:Date.now(),host,nick,chosen,token:relay.token,count,preferTeams}
 if(host)Object.assign(snapshot,{states,party,keys:party.map(p=>relay.keys.get(p)||null)})
 try{sessionStorage.setItem(savedKey,JSON.stringify(snapshot))}catch{}
}
function restoreRoom(){
 let s=loadSession()
 if(!s||performance.getEntriesByType('navigation')[0]?.type!=='reload'||!isCode(s.room))return false
 nick=s.nick;chosen=s.chosen;count=s.count;preferTeams=s.preferTeams
 online(s.room,s);return true
}
function online(code='',saved=null){
 if(!window.isSecureContext||!crypto.subtle)return toast('请从 HTTPS 试玩链接打开')
 if(!window.mqtt)return toast('中继组件未加载，请刷新网页')
 if(relay)return
 host=saved?saved.host:!code;mode='net';room=code||makeCode()
 party=host?[seat(chosen,nick)]:[]
 let r=relay={active:false,closed:false,clients:[],channels:new Set(),timer:null,revision:0,keys:new Map(),token:saved?.token||Array.from(crypto.getRandomValues(new Uint8Array(18)),x=>x.toString(16).padStart(2,'0')).join('')}
 if(saved&&host){
  party=saved.party;states=saved.states;started=!!states
  party.forEach((p,i)=>{if(saved.keys[i])r.keys.set(p,saved.keys[i])})
  if(started){seen=states.track;display();schedule()}
 }
 if(saved&&!host)r.joined=true
 statusMsg('正在连接联机服务…')
 startRoom(r,room,host).catch(()=>{if(relay===r)netLabel('联机初始化失败，请更新浏览器或离桌重试')})
}
function closeRelay(){
 let r=relay;if(!r)return
 try{sessionStorage.removeItem(savedKey)}catch{}
 relay=null;r.closed=true;clearInterval(r.timer)
 setTimeout(()=>{for(let c of r.clients)c.end(true)},350)
}
async function startRoom(r,code,owner){
 const enc=new TextEncoder(),dec=new TextDecoder(),sub=crypto.subtle
 const pack=arr=>btoa(String.fromCharCode(...new Uint8Array(arr)))
 const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
 const hex=buf=>Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('')
 const pair=await sub.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveBits'])
 const pub=pack(await sub.exportKey('raw',pair.publicKey))
 const topic='oathdesk/v3/'+hex(await sub.digest('SHA-256',enc.encode(code))).slice(0,36)+'/'
 const id=owner?'table':hex(crypto.getRandomValues(new Uint8Array(12)))
 const others=new Map()
 let since=Date.now(),lastPing=0,waiting=true,lastIssue='',boss=null,queue=Promise.resolve()
 if(r.closed)return
 function publish(dest,packet){
  const text=JSON.stringify(packet)
  for(let c of r.channels)if(c.connected)c.publish(topic+dest,text,{qos:0,retain:false})
 }
 function announce(){
  if(!owner&&!boss)publish('table',{from:id,pub})
 }
 async function link(remote,key){
  const pk=await sub.importKey('raw',unpack(key),{name:'ECDH',namedCurve:'P-256'},false,[])
  const secret=await sub.deriveBits({name:'ECDH',public:pk},pair.privateKey,256)
  const material=await sub.importKey('raw',secret,'HKDF',false,['deriveKey'])
  const aes=await sub.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode(code),info:enc.encode('table-3/'+(owner?remote:id))},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  let tx=0,rx=0,ordered=Promise.resolve()
  const l={key,last:Date.now(),remote,
   send(m){
    let plain=enc.encode(JSON.stringify(m)),n=++tx
    ordered=ordered.then(async()=>{
     let iv=crypto.getRandomValues(new Uint8Array(12))
     let box=await sub.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(id+'/'+n)},aes,plain)
     let envelope={from:id,pub,iv:pack(iv),box:pack(box),n}
     
     publish(remote,envelope)
    }).catch(()=>{})
   },
   async read(e){
    if(!Number.isSafeInteger(e.n)||e.n<=rx||!e.box)return
    let buf=await sub.decrypt({name:'AES-GCM',iv:unpack(e.iv),additionalData:enc.encode(remote+'/'+e.n)},aes,unpack(e.box))
    if(r.closed)return
    let m=JSON.parse(dec.decode(buf));rx=e.n;l.last=Date.now()
    if(m.kind==='bye'){r.denied=true;disconnect(l);return}
    if(m.kind==='deny')r.denied=true
    if(owner){
     if(m.kind==='ping'||m.kind==='hi'&&links.has(l)){
      if(links.has(l)){l.send({kind:'pong'});if(m.rev!==r.revision||m.size!==party.length)syncSeat(l,links.get(l))}
      return
     }
     if(m.kind==='leave'){disconnect(l);others.delete(remote);return}
     if(m.kind==='hi'){
      if(typeof m.token!=='string'||!/^[0-9a-f]{36}$/.test(m.token))return
      const p=party.find(v=>r.keys.get(v)===m.token)
      if(p){
       for(let [prev,person] of links)if(person===p){links.delete(prev);others.delete(prev.remote)}
       links.set(l,p);p.bot=false
       if(started){states.ps[party.indexOf(p)].bot=false;display();schedule()}
       else home()
       broadcast();return
      }
     }
     handleClient(l,m)
    }else{
     if(m.kind==='pong'){if(lastIssue.includes('房主')&&!waiting)status('已恢复联机');return}
     if(m.kind==='sync'){waiting=false;lastIssue='';r.joined=true;r.revision=m.rev;r.retry=null;if(m.states?.clock)m.states.clock=Date.now()+Math.max(0,m.remaining||0)}
     receiveHost(l,m);if(m.kind==='sync')saveRoom()
    }
   }}
  return l
 }
 async function incoming(e){
  if(r.closed||r.denied||typeof e.pub!=='string'||e.pub.length!==88)return
  let k=e.from
  if(owner){
   if(typeof k!=='string'||!(/^[a-f0-9]{24}$/).test(k))return
   let l=others.get(k)
   if(!l){
    if(e.box||others.size>=18)return
    l=await link(k,e.pub);others.set(k,l)
   }
   if(e.pub!==l.key)return
   if(!e.box){l.send({kind:'welcome'});return}
   await l.read(e)
  }else if(k==='table'){
   if(!boss){
    let l=await link(k,e.pub)
    await l.read(e)
    if(r.closed||!e.box)return
    upstream=boss=l;l.send({kind:'hi',token:r.token,name:nick,h:chosen})
   }else if(boss.key===e.pub)await boss.read(e)
  }
 }
 function status(text){if(!r.closed&&!r.denied&&lastIssue!==text){lastIssue=text;netLabel(text)}}
 function connect(url){
  let c=mqtt.connect(url,{clientId:'ot'+hex(crypto.getRandomValues(new Uint8Array(9))),protocolVersion:4,clean:true,resubscribe:false,queueQoSZero:false,connectTimeout:8500,reconnectPeriod:4000,keepalive:25})
  r.clients.push(c)
  c.on('error',()=>{})
  c.on('connect',()=>c.subscribe(topic+id,{qos:0},(err,res)=>{
   if(r.closed||err||!res?.length||res[0].qos===128)return
   r.channels.add(c)
   if(!r.active){
    r.active=true
    status(owner?'房间已就绪，复制邀请链接给好友':waiting?'正在联系房主…':'已恢复联机')
    if(!owner&&boss)boss.send({kind:'ping',size:-1});if(owner){saveRoom();broadcast()}
   }
   announce()
  }))
  c.on('message',(t,buf,meta)=>{
   if(r.closed||t!==topic+id||meta.retain||buf.length>65000)return
   queue=queue.then(()=>incoming(JSON.parse(buf.toString()))).catch(()=>{})
  })
  c.on('close',()=>{
   if(r.closed)return
   r.channels.delete(c)
   if(!r.channels.size&&r.active){r.active=false;status('网络中断，正在重连…')}
  })
 }
 for(let u of ['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'])connect(u)
 r.recover=()=>{
  if(r.closed||r.denied)return
  if(owner)broadcast()
  else if(boss)boss.send({kind:'ping',size:-1})
  else announce()
 }
 r.notifyClose=()=>{if(owner)for(let l of others.values())l.send({kind:'bye'})}
 r.timer=setInterval(()=>{
  if(r.closed||r.denied)return
  let now=Date.now()
  if(!r.active&&now-since>12000)status('中继不可达，请切换网络或离桌后用手动直连')
  if(owner){
   for(let [k,l] of others)if(now-l.last>45000){disconnect(l);others.delete(k)}
   if(started&&now-since>45000)for(let p of r.keys.keys())if(party.includes(p)&&!p.bot&&![...links.values()].includes(p)){
    p.bot=states.ps[party.indexOf(p)].bot=true;display();broadcast();schedule()
   }
  }else{
   if(r.retry&&boss){boss.send(r.retry);if(++r.tries>=3)r.retry=null}
   if(waiting){
    if(!boss)announce()
    else boss.send({kind:'hi',token:r.token,name:nick,h:chosen,size:-1})
    if(r.active&&now-since>12000)status('房主未响应，请核对房间码和房主页面，仍在重试')
   }else if(now-lastPing>2900){
    lastPing=now;boss?.send({kind:'ping',rev:r.revision,size:party.length})
    if(boss&&now-boss.last>16000)status('暂时联系不到房主，正在等待恢复…')
    if(boss&&now-boss.last>16000){boss=upstream=null;waiting=true;since=now;announce()}
   }
  }
 },1700)
}

window.addEventListener('online',()=>relay?.recover?.())
document.addEventListener('visibilitychange',()=>{if(!document.hidden)relay?.recover?.()})
