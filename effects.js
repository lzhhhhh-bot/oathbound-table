'use strict'
function drawHand(e,g){
 const opening=e.type==='opening'
 for(const p of opening?g.ps:[g.ps[e.by]]){
  const own=p.id===me,at=center(p.id),source=document.querySelector('.well').getBoundingClientRect()
  for(const i of opening?[0,1,2]:[e.n]){
   const hand=own?document.querySelectorAll('.deck .paper')[i]:null
   const dest=hand?.getBoundingClientRect(),w=dest?.width||35,h=dest?.height||48
   const x=dest?.left??at.x-w/2+(i-1)*9,y=dest?.top??at.y-h/2
   const card=document.createElement('div')
   card.className='flight'
   Object.assign(card.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'})
   card.innerHTML='<div class="obverse">'+icon('dice')+'</div>'
   if(hand){let front=hand.cloneNode(true);front.removeAttribute('onclick');front.tabIndex=-1;card.append(front)}
   $('fx').append(card)
   const dx=source.right-x-w/2,dy=source.top-y
   const opts={duration:660,delay:(opening?i*120+p.id*30:i*65),easing:'cubic-bezier(.22,.7,.3,1)',fill:'both'}
   if(hand)hand.animate([{opacity:0},{opacity:0,offset:.91},{opacity:1}],{...opts,fill:'backwards'})
   card.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(.35) rotate(30deg)',opacity:0},
   {transform:'translate('+dx*.64+'px,'+(dy*.7-42)+'px) scale(.73) rotate(-16deg)',opacity:1,offset:.37},
   {transform:'translate(0,0) rotateY('+(hand?180:0)+'deg)',opacity:hand?1:0}],opts).onfinish=()=>card.remove()
  }
 }
}
function ultimateFX(e,h,color){
 const layer=document.createElement('div'),canvas=document.createElement('canvas')
 layer.className='cinema';layer.style.setProperty('--a',color)
 layer.innerHTML='<div class="signature">'+art(h)+'<div><small>'+heroes[h][0]+'　/　奥 义</small><b>'+esc(e.title)+'</b></div></div>'
 layer.append(canvas);$('fx').append(layer)
 const c=canvas.getContext('2d'),W=canvas.width=innerWidth,H=canvas.height=innerHeight
 const a=center(e.by),b=center(e.to),tau=2*Math.PI,begin=performance.now()
 const R=Math.min(130,W*.2,H*.16),cl=x=>cap(x,0,1)
 function line(points,width=2,ink=color,fill=false){
  c.beginPath();for(let [x,y] of points)c.lineTo(x,y)
  c.lineWidth=width;c.strokeStyle=c.fillStyle=ink;fill?c.fill():c.stroke()
 }
 function ring(r,w=2,start=0,end=tau,ink=color){
  c.beginPath();c.arc(0,0,r,start,end);c.strokeStyle=ink;c.lineWidth=w;c.stroke()
 }
 function frame(now){
  if(!layer.isConnected)return
  let t=cl((now-begin)/2220),u=cl((t-.26)/.4),v=cl((t-.66)/.34),x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u
  c.clearRect(0,0,W,H);c.save();c.shadowColor=color;c.shadowBlur=10;c.globalCompositeOperation='lighter'
  c.globalAlpha=cl(t*6)*(1-v*v)
  if(t<.48){
   c.save();c.translate(a.x,a.y);c.rotate(t*9)
   for(let j=0;j<12;j++){c.rotate(tau/12);let r=R*(1.3-2.5*t);line([[r,0],[r+22,5]],3);ring(r+8,1,0,.36)}
   c.restore()
  }
  c.translate(b.x,b.y)
  if(t>.23)switch(h){
   case 0: // 双弧火刃
    for(let k of [-1,1]){
     c.save();c.rotate(k*.76);let f=cl(u*1.6-(k>0?.6:0))
     c.translate(-R*2.2*(1-f),0)
     for(let i=0;i<12;i++)ring(R*(.94+i*.042),5,-1.45,1.45,i===0?'#fffacd':'rgba(255,63,8,'+(.66-i*.05)+')')
     c.restore()
    }break
   case 1: // 冰晶结阵
    c.rotate((1-u)*1.5)
    for(let j=0;j<8;j++){c.rotate(tau/8);let r=R*(1-u)*2,tip=r+R*(.78+.4*v)
     line([[r,0],[tip-20,-13],[tip,0],[tip-20,13]],1,'#297cf1',true)
     line([[r,0],[tip-20,-13],[tip,0],[r,0]],2,'#cafaff')}
    ring(R*u,3);break
   case 2: // 从斜上方落下的羽箭
    for(let j=0;j<19;j++){let z=cl((u-j*.022)*1.7);if(!z)continue
     c.save();c.translate((1-z)*W*.42+Math.sin(j*7)*R*.6,-H*(1-z)+Math.cos(j*4)*R*.45);c.rotate(.52)
     line([[0,-116],[0,0]],2,'#aaffaf');line([[-9,-22],[0,0],[9,-22],[0,-16]],2,'#feffbc',true);c.restore()}break
   case 3: // 金印坠地
    c.save();c.translate(0,-H*.62*(1-u*u));c.rotate(.785+(1-u)*2)
    for(let k=1;k<=4;k++){let r=R*k*.175;line([[-r,-r],[r,-r],[r,r],[-r,r],[-r,-r]],3)}
    c.rotate(-.785);c.font='bold '+R*.75+'px serif';c.textAlign='center';c.fillStyle='#ffefad';c.fillText('镇',0,R*.26);c.restore()
    if(v)c.scale(1,.42);break
   case 4: // 十道交错切痕
    for(let j=0;j<10;j++){let q=cl((u-j*.09)*6);if(!q)continue
     c.save();c.rotate(j*2.4);c.translate(0,R*.27*Math.sin(j))
     line([[-R*2,0],[0,-7],[R*(4*q-2),0],[0,4]],1,'#9e32cb',true)
     line([[-R*2,0],[R*(4*q-2),0]],1.6,'#ffedff');c.restore()}break
   case 6: // 日冕
    c.rotate(t*3);ring(R*u*.65,9);ring(R*u*.48,3)
    for(let j=0;j<16;j++){c.rotate(tau/16);let r=R*u
     line([[r*.62,0],[r*1.45,0],[r*.74,10]],1,'#ffc630',true)}break
   case 7: // 猛虎爪印
    c.rotate(-.75)
    for(let j=-2;j<=2;j++){let z=cl(u*1.6-(j+2)*.15),x=j*R*.28;if(!z)continue
     line([[x,-R*1.6],[x+14,0],[x,R*(3.2*z-1.6)]],1,'#ff2431',true)
     line([[x,-R*1.6],[x+5,R*(3.2*z-1.6)]],2,'#ffe6bf')}break
   case 8: // 双蛇缠绕
    for(let k of [1,-1]){
     for(let j=0;j<40;j++){let q=u*8-j*.09,r=R*(1.7-u+j*.009)
     c.save();c.translate(k*Math.cos(q)*r,k*Math.sin(q)*r);ring(10-j*.22,4,0,tau,j%3?color:'#4a831e');c.restore()}}
    break
   case 9: // 齿轮蓄炮
    c.save();c.rotate(t*7)
    for(let j=0;j<12;j++){c.rotate(tau/12);line([[R*.66,0],[R*.92,0]],10)}
    ring(R*.66,8);ring(R*.44,3);c.restore()
    line([[a.x-b.x,a.y-b.y],[(a.x-b.x)*(1-u),(a.y-b.y)*(1-u)]],16,'#434cff')
    line([[a.x-b.x,a.y-b.y],[(a.x-b.x)*(1-u),(a.y-b.y)*(1-u)]],5,'#fcfcff');break
   case 5: // 雷云三叉
    for(let j=-1;j<=1;j++){
     let pts=[];for(let i=0;i<=24;i++)pts.push([(j*W*.33*(1-i/24)+Math.sin(i*79+j+Math.floor(t*23))*18)*(i===24?0:1),-H*(1-i/24*u)])
     line(pts,8,'#1979ad');line(pts,2,'#eaffff')
    }break
  }
  if(v>0){ring(R*(.24+v*1.45),6*(1-v))
   for(let i=0;i<40;i++){c.rotate(tau/40);let r=R*(.16+v*(.55+i%7*.27));line([[r,0],[r+24*(1-v),3]],i%4+1,i%2?color:'#ffefd0')}
  }
  c.restore()
  if(t<1)requestAnimationFrame(frame);else layer.remove()
 }
 requestAnimationFrame(frame)
}
