import {build} from './circuit.js'
import {advice,spawn,tick,shift,at,N,offset,wrap,clamp} from './handling.js'
import {raceAudio} from './raceaudio.js'
const $=id=>document.getElementById(id),canvas=$('world'),g=canvas.getContext('2d',{alpha:true}),img=new Image()
let render3d=null,loading=false
const poses=[-10,-5,0,5,10].map(deg=>{let i=new Image();i.src='yaw'+deg+'.webp';return i})
img.src='yaw0.webp'
let W,H,F,horizon,car=spawn(),keys={},active=false,muted=false,hood=0,last=0,acc=0,best=0,message='',hold=0
const audio=raceAudio(()=>active&&!muted)
try{best=Number(localStorage.glenmore1)||0}catch{}
function resize(){let d=Math.min(devicePixelRatio,1.5,2100/innerWidth);W=canvas.width=Math.round(innerWidth*d);H=canvas.height=Math.round(innerHeight*d);F=Math.min(H*1.1,Math.max(W*.73,H*.65));g.imageSmoothingQuality='high'}
addEventListener('resize',resize);resize()
let seed=817,R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function surface(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
const ridge=surface(2800,500),sky=ridge.getContext('2d')
for(let k=0;k<4;k++){
 sky.fillStyle=['#a5bac4','#839dab','#637f81','#455f59'][k];sky.beginPath();sky.moveTo(0,500)
 for(let x=0;x<=2800;x+=2){let u=x*Math.PI/1400;sky.lineTo(x,235+k*55+Math.sin(4*u+k)*39+Math.cos(11*u+2*k)*19+Math.sin(19*u)*7+R()*(k+1)*3)}
 sky.lineTo(2800,500);sky.fill()
}
let firs=Array.from({length:7},(_,i)=>{
 const t=surface(140,240),c=t.getContext('2d');c.fillStyle='#59493d';c.fillRect(66,95,8,145)
 for(let j=0;j<800;j++){let y=R()*188+5,x=70+(R()-.5)*(y*.56+6)
 c.fillStyle='hsl('+(92+i*6)+',27%,'+(14+R()*14+(x<63?7:0))+'%)';c.beginPath();c.arc(x,y,R()*7+2,0,Math.PI*2);c.fill()}
 return t})
let scenery=[]
for(let i=0;i<N;i+=3)for(let sign of [-1,1]){
 let [x,y]=offset(i,sign*(23+R()*17));if(i<75&&sign===1)continue
 scenery.push({x,y,h:7+R()*13,img:firs[Math.floor(R()*7)]})
}
let markers=[]
for(let [start,sign] of [[121,1],[263,1],[349,-1],[519,1],[744,1],[846,-1],[962,1]]){
 for(let d of [150,100,50]){let [x,y]=offset(start-d/2,-sign*8.6);markers.push({x,y,i:start-d/2,label:d,h:1.65})}
 for(let k=0;k<4;k++){let [x,y]=offset(start+12+k*6,-sign*13);markers.push({x,y,i:start+12+k*6,label:sign>0?'❯':'❮',h:1.9})}
}
const texture=surface(256,256),grain=texture.getContext('2d'),noise=grain.createImageData(256,256)
for(let i=0;i<noise.data.length;i+=4){noise.data.fill(R()<.5?0:255,i,i+3);noise.data[i+3]=R()*15}grain.putImageData(noise,0,0)
const pattern=g.createPattern(texture,'repeat')
let eyeX,eyeY,cs,sn,height
function project(x,y,z=0){
 let dx=x-eyeX,dy=y-eyeY,d=dx*sn+dy*cs
 if(d<.4)return null
 let scale=F/d;return [W/2+(dx*cs-dy*sn)*scale,horizon+(height-z)*scale,scale]
}
function poly(pts,color){
 if(pts.some(v=>!v))return
 g.fillStyle=color;g.beginPath();for(let v of pts)g.lineTo(v[0],v[1]);g.closePath();g.fill()
}
function roadView(){
 let a=car.h-(hood?0:clamp(car.r*.11+Math.atan2(car.v,Math.max(car.u,8))*.32,-.175,.175))
 sn=Math.sin(a);cs=Math.cos(a)
 let behind=hood?-.92:7.6
 eyeX=car.x-behind*sn;eyeY=car.y-behind*cs;height=hood?1.09:2.95
 horizon=H*(hood?.455:.365)+car.ax*.001*H
 let bg=g.createLinearGradient(0,0,0,horizon);bg.addColorStop(0,'#6194c4');bg.addColorStop(.82,'#e1ebed');bg.addColorStop(1,'#ffecce')
 g.fillStyle=bg;g.fillRect(0,0,W,H)
 let w=F*4,origin=-(a/(Math.PI*2)%1+1)%1*w
 for(let x=origin;x<W;x+=w)g.drawImage(ridge,x,horizon-w*.165,w,w*.179)
 g.fillStyle='#78874d';g.fillRect(0,horizon,W,H)
 let prev=null
 for(let j=180;j>=-10;j--){
 let i=(car.i+j+N)%N,b=at(i)
 let pt=(w,z=0)=>project(b.x+b.dy*w,b.y-b.dx*w,z)
 let line=[-15,-9,-7.55,-6.9,-6.72,-3.9,-2.5,2.5,3.9,6.72,6.9,7.55,9,15].map(w=>pt(w))
 if(prev){
 let draw=(l,r,c)=>poly([line[l],line[r],prev[r],prev[l]],c)
 draw(0,13,(i>>2)%2?'#899750':'#85944d')
 draw(1,12,'#666966')
 draw(2,11,i%4?'#494d4e':'#4a4e4f')
 draw(5,6,'#45494a');draw(7,8,'#45494a')
 for(let side of [0,1]){
 let l=side?10:2;draw(l,l+1,i%4<2?'#e35239':'#e7e5d7');l=side?9:3;draw(l,l+1,'#fdfcec')
 }
 if(i===0)for(let k=0;k<20;k++){let x=-6.7+k*.67;poly([pt(x),pt(x+.67),project(...offset(1,x+.67)),project(...offset(1,x))],k%2?'#191c1f':'white')}
 }
 prev=line
 }
 g.fillStyle=pattern;g.fillRect(0,horizon,W,H-horizon)
 let objects=[]
 for(let obj of [...scenery,...markers]){
 let p=project(obj.x,obj.y);if(p&&p[2]>F/390&&p[0]>-p[2]*8&&p[0]<W+p[2]*8)objects.push({...obj,p})
 }
 objects.sort((a,b)=>a.p[2]-b.p[2])
 for(let {p:[x,y,k],h,img,label} of objects){
 let d=k*h
 if(img){g.drawImage(img,x-d*.29,y-d,d*.58,d);continue}
 g.fillStyle='#383d40';g.fillRect(x-k*.04,y-d,k*.08,d)
 g.fillStyle=typeof label==='number'?'#fbfaf3':'#fcde3c';g.fillRect(x-d*.48,y-d,d*.96,d*.57)
 g.fillStyle='#141820';g.font='900 '+d*.43+'px Arial';g.textAlign='center';g.fillText(label,x,y-d*.56)
 }
 for(let sign of [-1,1])for(let j=142;j>=-9;j--){
 let i=(car.i+j+N)%N
 let a=offset(i,sign*15),b=offset(i+1,sign*15)
 let block=(lo,hi,color)=>poly([project(...a,lo),project(...b,lo),project(...b,hi),project(...a,hi)],color)
 block(0,1,i%16<8?'#263538':'#c8d543');block(1,1.09,'#f1f0eb')
 if(i%3===0)block(1.09,1.15,'#505757')
 if(i<65&&sign===1){block(1.1,5.6,'#9b9e9c');block(2.6,4.7,i%3?'#344d5c':'#2a3d48');block(5.5,5.8,'#202933')}
 }
 let A=offset(0,-14),B=offset(0,14)
 for(let p of [A,B]){let l=project(...p),r=project(...p,7.5);if(l&&r){g.fillStyle='#21282d';g.fillRect(l[0],r[1],l[2]*.36,l[1]-r[1])}}
 let l=project(...A,7.6),r=project(...B,7.6)
 if(l&&r&&r[0]>l[0]&&l[2]>F/250){
 poly([l,r,project(...B,5.6),project(...A,5.6)],'#152225')
 g.fillStyle='#daff59';g.textAlign='center';g.font='italic 900 '+l[2]*1.3+'px Arial';g.fillText('APEX   /   GLENMORE PARK',(l[0]+r[0])/2,l[1]+l[2]*1.45)}
 if(!hood&&img.naturalWidth){
 let k=clamp(Math.round((a-car.h)*180/Math.PI/5),-2,2),pic=poses[k+2].naturalWidth?poses[k+2]:img
 let w=F*.49,h=.8*w,y=horizon+F*.31
 g.save();g.translate(W/2,y);g.rotate(-car.ay*.0016)
 g.fillStyle='#080d11a1';g.beginPath();g.ellipse(k*w*.027,h*.337,w*.37,h*.118,0,0,Math.PI*2);g.fill()
 g.drawImage(pic,-w/2,-h/2,w,h)
 if(car.brake>.07){
  // Lamp centres in each 340 x 272 reference pose, left to right.
  const lamps=[[[61,169],[207,178]],[[77,172],[226,177]],[[95,174],[245,174]],[[113,177],[263,172]],[[133,178],[279,169]]]
  g.scale(w/340,h/272);g.translate(-170,-136)
  g.strokeStyle='#ff2531';g.lineWidth=1.8;g.lineJoin='round'
  for(const [x,y] of lamps[k+2]){
   g.save();g.translate(x,y);g.rotate(-k*.037)
   g.beginPath();g.moveTo(-14,-3);g.lineTo(12,-4);g.lineTo(16,0);g.lineTo(12,4);g.lineTo(-12,4);g.lineTo(-16,0);g.closePath();g.stroke();g.restore()
  }
 }
 g.restore()
 }
}
function time(t){return Math.floor(t/60)+':'+(t%60).toFixed(3).padStart(6,'0')}
function finish(t,bad){
 message=bad?'Lap invalid':time(t)
 if(!bad&&(!best||t<best)){best=t;message='Personal best · '+time(t);try{localStorage.glenmore1=best}catch{}}
 hold=4
}
function map(){
 let scale=Math.min(W*.20,H*.24)/580
 g.save();g.translate(W*.04,H*.93);g.scale(scale,scale);g.translate(0,-249);g.beginPath()
 for(let i=0;i<N;i+=2){let p=at(i);g.lineTo(p.x,-p.y)}g.closePath();g.strokeStyle='#14191de6';g.lineWidth=28;g.stroke();g.strokeStyle='white';g.lineWidth=10;g.stroke()
 g.fillStyle='black';g.fillRect(-21,-6,42,12);g.fillStyle='#ddff47';g.beginPath();g.arc(car.x,-car.y,20,0,Math.PI*2);g.fill();g.strokeStyle='#10161b';g.lineWidth=6;g.stroke();g.restore()
}
function run(v){
 active=v;keys={};$('veil').hidden=v;$('hud').hidden=!v
 if(v){if(!muted)audio.start();last=performance.now();$('go').textContent='Resume →'}
 else audio.stop()
}
function recover(){let lap=car.lap,auto=car.auto;car=spawn(car.i);car.auto=auto;car.invalid=!!lap;car.lap=lap;message='Recovered · Cross the line to restart';hold=2.3;if(lap)car.gate=3}
function action(k){
 if(k==='Escape'||k==='KeyP'){run(!active);return}
 if(!active)return
 if(k==='KeyR')recover()
 if(k==='KeyC'){hood=(hood+1)%(render3d?3:2);message=['Chase','Bonnet','Cockpit'][hood];hold=1.2}
 if(k==='KeyM')car.auto=!car.auto
 if(k==='KeyQ'||k==='KeyE'){car.auto=false;shift(car,k==='KeyQ'?-1:1)}
}
$('go').onclick=()=>run(true);$('pause').onclick=()=>run(false);$('reset').onclick=recover;$('cam').onclick=()=>action('KeyC')
$('sound').onclick=()=>{muted=!muted;if(!muted)audio.start();else audio.stop();$('sound').textContent=muted?'Audio off':'Audio on'}
window.onkeydown=e=>{if(e.metaKey||e.altKey||e.ctrlKey)return;if(e.code.startsWith('Arrow'))e.preventDefault();if(!e.repeat)action(e.code);keys[e.code]=1}
window.onkeyup=e=>keys[e.code]=0
window.onblur=()=>{if(active)run(false)}
for(let b of document.querySelectorAll('[data-code]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.code]=1}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys[b.dataset.code]=0
}
let old=[],wheel=0
function controls(){
 let pad
 try{pad=Array.from(navigator.getGamepads()).find(p=>p?.mapping==='standard')}catch{}
 let x=pad?.axes[0]||0,btn=i=>pad?.buttons[i]?.value||0
 for(let [i,k] of [[4,'KeyQ'],[5,'KeyE'],[3,'KeyC'],[1,'KeyR'],[9,'Escape']]){if(btn(i)&&!old[i])action(k);old[i]=btn(i)}
 let digital=Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft))
 return {steer:digital||Math.sign(x)*Math.pow(Math.max(0,(Math.abs(x)-.075)/.925),1.45),gas:keys.KeyW||keys.ArrowUp||btn(7),brake:keys.KeyS||keys.ArrowDown||btn(6)}
}
function draw(now){
 requestAnimationFrame(draw)
 let input=controls(),dt=clamp((now-last)/1000,0,.1);last=now
 if(active){
 acc+=dt
 while(acc>=1/120){tick(car,input,1/120,finish);acc-=1/120}
 audio.update(car);hold-=dt
 $('time').textContent=time(car.clock);$('lap').textContent=car.lap?'Lap '+car.lap:'Out lap'
 $('best').textContent='Best   '+(best?time(best):'—')
 $('speed').textContent=Math.round(car.u*3.6);$('gear').textContent=car.gear
 $('rpm').style.width=car.rpm/80+'%';$('rpm').style.background=car.rpm>7400?'#ff5337':'#d8ff52'
 $('status').textContent=(car.auto?'Auto':'Manual')+'  ·  '+Math.round(car.rpm)+' rpm'+(car.abs?'  ABS':'')+(car.tc?'  TC':'')
 $('alert').textContent=car.impact?'Contact':hold>0?message:Math.abs(wrap(car.h-at(car.i).h))>1.8?'Wrong way · R to recover':car.invalid?'Lap invalid · Track limits':advice(car)
 }
 if(render3d){
  g.clearRect(0,0,W,H)
  try{render3d(car,hood,!active)}catch(e){fallback(e)}
 }else roadView()
 if(active)map()
}
requestAnimationFrame(draw)

const scene=$('scene')
function fallback(err){
 if(err)console.warn(err);render3d=null;loading=false;scene.hidden=true;hood=0;$('version').textContent='Lightweight view · WebGL 2 unavailable'
}
if(scene.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})){
 loading=true;$('version').textContent='Loading 3D circuit and Temerario…'
 build(scene,scenery,markers).then(fn=>{render3d=fn;loading=false;$('version').textContent='3D circuit · Chase / bonnet / cockpit'}).catch(fallback)
 scene.addEventListener('webglcontextlost',()=>fallback())
}else fallback()
