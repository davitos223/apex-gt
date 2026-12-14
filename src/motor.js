export function drivetrain(){
 const limits=[0,95,134,173,212,253,295]
 let state={rpm:0,gear:0,km:0,boost:0,cut:0,blip:0,auto:true,load:0,heat:0}
 state.shift=g=>{
 if(g<0||g>6||g===state.gear||g&&state.km>limits[g]*1.01)return false
 state.blip=g&&g<state.gear?.135:0;state.cut=.092;state.gear=g;return true
 }
 state.tick=(dt,gas,brake)=>{
 const p=state
 p.cut=Math.max(0,p.cut-dt);p.blip=Math.max(0,p.blip-dt)
 if(p.auto&&p.gear&&!p.cut){
 if(p.rpm>7630&&gas>.3&&p.gear<6)p.shift(p.gear+1)
 else if(p.gear>1&&p.rpm<3550)p.shift(p.gear-1)
 }
 let red=p.rpm>=7960
 p.load=brake||p.cut||red?0:gas
 p.boost+=(p.load*Math.min(1,p.rpm/3900)-p.boost)*(1-Math.exp(-dt*5))
 let drive=p.gear?Math.min(11.6,1160/limits[p.gear])*(.72+.28*p.boost)*p.load:0
 p.km=Math.max(0,Math.min(limits[p.gear]||310,p.km+3.6*dt*(drive-.000045*p.km*p.km-.19-(p.gear?(1-p.load)*1.6:0)-brake*13)))
 p.heat=Math.max(0,Math.min(100,p.heat+dt*(brake*p.km*.42-2-p.km*.014)))
 let rpm=p.gear?Math.max(1220+gas*1850,p.km*8000/limits[p.gear]):1220+gas*7030
 if(p.blip)rpm+=330
 p.rpm+=(rpm-p.rpm)*(1-Math.exp(-dt*(p.gear?17:rpm>p.rpm?6:3.2)))
 p.rpm=Math.min(8000,p.rpm)
 }
 return state
}
export function install({el,sound,enabled,toggle,update,perspective}){
 let p=drivetrain(),ctx,master,filter,bus,ready,held={},started=false,pause=false,fail=false
 const ui=el('dyno'),clips=el('clips'),mic=el('mic'),demo=el('demo')
 const outer=[['idle',1300],['warm',2055],['low',2600],['mid',3290],['rise',4450],['pull',5730],['rush',6650],['top',7580]]
 const inner=[...outer.slice(0,4),['lift',5340],['drive',5820],['dash',6610],['limit',7330]]
 const bank=new Map(),notes=new Map()
 let fireAt=-10,lastGear=0,previousCut=0,blend=0,boot=0,playing=false
 const smooth=(param,v,d=.024)=>param.setTargetAtTime(v,ctx.currentTime,d)
 function note(name,amount){
  if(!notes.has(name))return
  const src=ctx.createBufferSource(),g=ctx.createGain()
  src.buffer=notes.get(name);g.gain.value=amount;src.connect(g).connect(bus);src.start()
 }
 function init(){
  ctx=sound()
  if(master)return
  master=ctx.createGain();master.gain.value=0
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-12;comp.ratio.value=4
  bus=ctx.createGain();filter=ctx.createBiquadFilter();filter.type='lowpass';filter.Q.value=.55
  bus.connect(filter).connect(comp).connect(master).connect(ctx.destination)
  ready=Promise.all([...new Set([...outer,...inner].map(a=>a[0]).concat(['shift','fire']))].map(async name=>{
   let res=await fetch('gt3/'+name+'.wav');if(!res.ok)throw Error(name)
   const buffer=await ctx.decodeAudioData(await res.arrayBuffer())
   if(name==='shift'||name==='fire'){notes.set(name,buffer);return}
   const src=ctx.createBufferSource(),gain=ctx.createGain();gain.gain.value=0
   src.buffer=buffer;src.loop=true;src.connect(gain).connect(bus)
   bank.set(name,{src,gain})
  })).then(()=>{for(let {src} of bank.values())src.start();playing=true}).catch(()=>fail=true)
 }
 function mix(){
  demo.volume=enabled()?Number(el('gain').value)/100:0
  if(!master)return
  const now=ctx.currentTime,L=p.load,R=p.rpm
  smooth(master.gain,started&&!document.hidden&&enabled()&&!pause&&demo.paused?Number(el('gain').value)/100:0,.018)
  if(!playing||!started)return
  if(p.cut>previousCut&&p.gear&&lastGear)note('shift',.44)
  previousCut=p.cut;lastGear=p.gear
  let cut=p.cut&&!p.blip?.28:R>7950&&Math.sin(now*104)>0?.23:1
  smooth(bus.gain,cut,.006)
  smooth(filter.frequency,Math.min(14900,5200+R*.53+L*5600))
  const pos=mic.value==='camera'?perspective():Number(mic.value)
  blend+=.13*(pos-blend)
  const weights={}
  function layer(list,vol){
   let i=1
   while(i<list.length-1&&R>list[i][1])i++
   const [a,lo]=list[i-1],[b,hi]=list[i]
   const u=Math.max(0,Math.min(1,Math.log(Math.max(1,R)/lo)/Math.log(hi/lo)))
   for(const [name,rpm,w] of [[a,lo,Math.cos(u*Math.PI/2)],[b,hi,Math.sin(u*Math.PI/2)]]){
    weights[name]=(weights[name]||0)+(vol*w)**2
    smooth(bank.get(name).src.playbackRate,Math.max(.5,Math.min(1.7,R/rpm)),.018)
   }
  }
  layer(outer,Math.cos(blend*Math.PI/2));layer(inner,Math.sin(blend*Math.PI/2))
  const fade=Math.min(1,Math.max(0,(now-fireAt-.32)/.78)+L)
  for(const [name,{gain}] of bank)smooth(gain.gain,Math.sqrt(weights[name]||0)*fade*(.77+.46*L+.1*p.boost),.026)
 }
 for(let name of ['outside','inside'])el('sample-'+name).onclick=()=>{
  if(!enabled())toggle()
  demo.src='gt3/'+name+'.wav';demo.play().catch(()=>{el('running').textContent='Clip unavailable'})
 }
 demo.onplay=demo.onpause=demo.onended=mix
 el('gain').oninput=mix
 el('sound').addEventListener('click',mix)
 function draw(){
 el('gear').textContent=p.gear||'N';el('revs').textContent=Math.round(p.rpm).toLocaleString('en-US')
 el('road').textContent=Math.round(p.km)+' km/h'
 el('tach').firstElementChild.style.transform='translateX('+p.rpm/80+'%)'
 el('auto').textContent=p.auto?'Auto':'Manual'
 el('ignition').textContent=started?'Stop engine':'Start engine'
 el('running').textContent=!started?'Start in neutral. Hold W to rev, E for first gear, S to brake.':fail?'Audio unavailable · Reload to retry':!playing?'Loading Temerario recordings…':!enabled()?'Muted · Enable sound':p.cut?'Shift cut':p.rpm>7950?'Limiter':p.gear?'Boost '+Math.round(p.boost*100)+'% · '+(p.auto?'Automatic':'Q / E to shift'):'Neutral · E to engage first'
 }
 function power(v){
 let key=++boot;demo.pause();lastGear=0;previousCut=0
 if(v){init();ready.then(()=>{if(key===boot&&started&&playing&&p.rpm<1900){fireAt=ctx.currentTime;note('fire',.88);mix()}});if(!enabled())toggle();p=drivetrain();p.auto=el('auto').textContent==='Auto';p.rpm=480}
 else {held={};el('gas').value=0;p=drivetrain();update(0,0)}
 started=v;el('engine').checked=v;el('speed').disabled=v;el('heat').disabled=v;mix();draw()
 }
 el('engine').onchange=()=>{power(el('engine').checked);el('drawer').hidden=true;ui.hidden=false}
 el('ignition').onclick=()=>power(!started)
 el('auto').onclick=()=>{p.auto=!p.auto;draw()}
 function shift(g){if(started&&p.shift(g)){draw();mix()}}
 el('higher').onclick=()=>shift(p.gear+1);el('lower').onclick=()=>shift(p.gear-1);el('neutral').onclick=()=>shift(0)
 for(let [id,key] of [['pedal','KeyW'],['brake','KeyS']]){
 let b=el(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held[key]=true}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>held[key]=false
 }
 window.addEventListener('keydown',e=>{
 if(!started||pause||ui.hidden||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
 if(e.code==='KeyQ')shift(p.gear-1)
 if(e.code==='KeyE')shift(p.gear+1)
 held[e.code]=true
 })
 window.addEventListener('keyup',e=>held[e.code]=false)
 window.addEventListener('blur',()=>held={})
 document.addEventListener('visibilitychange',()=>{held={};mix()})
 function show(id){
 let screen=el('screen'),frame=document.createElement('iframe')
 frame.src='https://www.youtube-nocookie.com/embed/'+id;frame.title='Temerario GT3 recording';frame.allowFullscreen=true
 frame.referrerPolicy='strict-origin-when-cross-origin';screen.replaceChildren(frame)
 el('direct').href='https://www.youtube.com/watch?v='+id
 }
 el('watch').onclick=()=>{demo.pause();pause=true;held={};mix();clips.showModal();show('JHAMwmtAPwo')}
 el('inside').onclick=()=>show('JHAMwmtAPwo');el('outside').onclick=()=>show('wnolwd382Rw')
 el('done').onclick=()=>clips.close();clips.onclose=()=>{el('screen').replaceChildren();pause=false;mix()}
 let last=performance.now(),display=0
 setInterval(()=>{
 let now=performance.now(),dt=Math.min(.12,(now-last)/1000);last=now
 if(!started||pause)return
 let gas=held.KeyW?1:Number(el('gas').value)/100,brake=held.KeyS?1:0
 while(dt>0){let sub=Math.min(dt,.012);p.tick(sub,gas,brake);dt-=sub}
 mix()
 if(now-display>48){display=now;update(p.km,p.heat);el('gasout').textContent=Math.round(gas*100)+'%';draw()}
 },20)
 el('gas').oninput=()=>el('gasout').textContent=el('gas').value+'%'
 draw()
 return ()=>power(false)
}
