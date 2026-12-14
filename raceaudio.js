export function raceAudio(enabled,perspective){let ctx,master,filter,bus,ready,playing=false,fail=false,p;let sound=()=>ctx||new AudioContext();
 const outer=[['idle',1300],['warm',2055],['low',2600],['mid',3290],['rise',4450],['pull',5730],['rush',6650],['top',7580]]
 const inner=[...outer.slice(0,4),['lift',5340],['drive',5820],['dash',6610],['limit',7330]]
 const bank=new Map(),notes=new Map()
 let fireAt=-10,lastGear=0,previousCut=0,blend=0,boot=0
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

  if(!master)return
  const now=ctx.currentTime,L=p.load,R=p.rpm
  smooth(master.gain,!document.hidden&&enabled()?.38:0,.018)
  if(!playing)return
  if(p.cut>previousCut&&p.gear&&lastGear)note('shift',.44)
  previousCut=p.cut;lastGear=p.gear
  let cut=p.cut&&!p.blip?.28:R>7950&&Math.sin(now*104)>0?.23:1
  smooth(bus.gain,cut,.006)
  smooth(filter.frequency,Math.min(14900,5200+R*.53+L*5600))
  const pos=perspective()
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
return {start(){init();ctx.resume()},update(car){p=car;mix()},stop(){if(master)smooth(master.gain,0)}}}