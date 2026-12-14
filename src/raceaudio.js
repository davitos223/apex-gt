export function raceAudio(enabled,volume=()=>.7){let ctx,master,filter,bus,ready,playing=false,fail=false,p;let sound=()=>ctx||new AudioContext();
 const inner=[['lift',5340],['drive',5820],['dash',6610],['limit',7330]]
 const bank=new Map(),notes=new Map()
 let lastGear=0,previousCut=0,lastHits=0,noiseBuf,squeal,squealGain,wind,windGain,windFilter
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
  // procedural tyre squeal and wind: filtered noise driven by slip and speed
  const noise=noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  const src=()=>{const n=ctx.createBufferSource();n.buffer=noise;n.loop=true;n.start();return n}
  squeal=ctx.createBiquadFilter();squeal.type='bandpass';squeal.frequency.value=1150;squeal.Q.value=9;squealGain=ctx.createGain();squealGain.gain.value=0
  src().connect(squeal).connect(squealGain).connect(master)
  windFilter=ctx.createBiquadFilter();windFilter.type='lowpass';windFilter.frequency.value=600;windGain=ctx.createGain();windGain.gain.value=0
  src().connect(windFilter).connect(windGain).connect(master)
  ready=Promise.all([...new Set(inner.map(a=>a[0]).concat('shift'))].map(async name=>{
   let res=await fetch('gt3/'+name+'.wav');if(!res.ok)throw Error(name)
   const buffer=await ctx.decodeAudioData(await res.arrayBuffer())
   if(name==='shift'){notes.set(name,buffer);return}
   const src=ctx.createBufferSource(),gain=ctx.createGain();gain.gain.value=0
   src.buffer=buffer;src.loop=true;src.connect(gain).connect(bus)
   bank.set(name,{src,gain})
  })).then(()=>{for(let {src} of bank.values())src.start();playing=true}).catch(()=>fail=true)
 }
 function mix(){

  if(!master)return
  const now=ctx.currentTime,L=p.load,R=p.rpm
  smooth(master.gain,!document.hidden&&enabled()?.58*volume():0,.018)
  const slip=Math.max(p.lockF||0,p.spinning?.8:0,(p.slide||0)*.9)*(p.u>4?1:0)
  smooth(squealGain.gain,slip*.11,.05);smooth(squeal.frequency,900+slip*500+Math.min(p.u,60)*4,.05)
  smooth(windGain.gain,Math.min(.06,p.u*p.u*.000013),.1);smooth(windFilter.frequency,300+p.u*14,.1)
  if((p.hits||0)>lastHits&&noiseBuf){
   // barrier thump: low-passed noise burst plus a short low sine, scaled by impact speed
   const k=Math.min(1,(p.impactSpeed||0)/18),n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),o=ctx.createOscillator(),og=ctx.createGain()
   n.buffer=noiseBuf;f.type='lowpass';f.frequency.value=380+k*900;g.gain.value=.25+.9*k;n.connect(f).connect(g).connect(master)
   g.gain.setTargetAtTime(0,now+.02,.07+.08*k);n.start(now,Math.random());n.stop(now+.6)
   o.frequency.value=70;o.frequency.setTargetAtTime(38,now,.08);og.gain.value=.5*k;o.connect(og).connect(master);og.gain.setTargetAtTime(0,now+.03,.09);o.start(now);o.stop(now+.5)
  }
  lastHits=p.hits||0
  if(!playing)return
  if(p.cut>previousCut&&p.gear&&lastGear)note('shift',.44)
  previousCut=p.cut;lastGear=p.gear
  let cut=p.cut&&!p.blip?.28:R>7950&&Math.sin(now*104)>0?.23:1
  smooth(bus.gain,cut,.006)
  smooth(filter.frequency,Math.min(14900,5200+R*.53+L*5600))
  const weights={}
  function layer(list,vol){
   let i=1
   while(i<list.length-1&&R>list[i][1])i++
   const [a,lo]=list[i-1],[b,hi]=list[i]
   const u=Math.max(0,Math.min(1,Math.log(Math.max(1,R)/lo)/Math.log(hi/lo)))
   for(const [name,rpm,w] of [[a,lo,Math.cos(u*Math.PI/2)],[b,hi,Math.sin(u*Math.PI/2)]]){
    weights[name]=(weights[name]||0)+(vol*w)**2
    smooth(bank.get(name).src.playbackRate,Math.max(.20,Math.min(1.7,R/rpm)),.018)
   }
  }
  layer(inner,1)
  for(const [name,{gain}] of bank)smooth(gain.gain,Math.sqrt(weights[name]||0)*(.77+.46*L+.1*p.boost),.026)
 }
return {start(){init();ctx.resume()},update(car){p=car;mix()},stop(){if(master)smooth(master.gain,0)},beep(f=880,t=.12){if(!ctx)return;const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.value=.12*volume();o.connect(g).connect(ctx.destination);o.start();g.gain.setTargetAtTime(0,ctx.currentTime+t*.6,.03);o.stop(ctx.currentTime+t+.2)}}}