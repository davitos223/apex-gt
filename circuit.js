import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {N,at,offset,level,slope,clamp} from './handling.js'
import {ground} from './track.js'
const V=(...x)=>new T.Vector3(...x)
export function prepareCar(gl){
 const root=new T.Group,body=new T.Group,brakes=[],wheels=[],steering=new T.Group,parts=[]
 root.name='Temerario GT3';body.name='Sprung chassis';root.add(body)
 gl.scene.updateMatrixWorld(true)
 gl.scene.traverse(o=>{if(o.isMesh)parts.push(o)})
 const hubs=new Map()
 for(let o of parts){
  let owner=o
  while(owner.parent && gl.parser.associations.get(owner)?.nodes===undefined)owner=owner.parent
  const node=gl.parser.associations.get(owner)?.nodes
  if(o.name.includes('canale_blur'))continue
  if(node>=140&&node<=188){
   let p=new T.Box3().setFromObject(o).getCenter(V()),front=p.z>0,left=p.x>0,key=(front?'Front':'Rear')+(left?' left':' right')
   if(!hubs.has(key)){
    const hub=new T.Group,spin=new T.Group
    hub.name=key;hub.position.set(left?.85:-.855,.35,front?1.43:-1.30)
    hub.add(spin);root.add(hub);hubs.set(key,{hub,spin,front,left})
   }
   let {hub,spin}=hubs.get(key)
   ;(o.material.name.includes('pinze')?hub:spin).attach(o)
  }else if(node>=408&&node<=440||node>=473&&node<=478){steering.attach(o)}
  else body.attach(o)
  if(o.material.name==='EXT_Body_LPT'){o.material.roughness=.32;o.material.metalness=.22}
  if(node===107){
   const lamp=o.material.clone()
   lamp.emissiveMap=lamp.map
   lamp.color.set(0x9b1920)
   lamp.emissive.set(0xff0810)
   o.material=lamp
   brakes.push(lamp)
  }
  o.castShadow=!o.material.transparent;o.receiveShadow=false
 }
 const pivot=new T.Box3().setFromObject(steering).getCenter(V())
 steering.position.copy(pivot);for(let o of steering.children)o.position.sub(pivot)
 body.add(steering);wheels.push(...hubs.values())
 return {root,body,brakes,wheels,steering}
}
export async function build(canvas,trees,markers){
 let renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 const s=new T.Scene,c=new T.PerspectiveCamera(58,1,.075,900)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13
 const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 s.environment=pm.fromScene(room,.05).texture;room.dispose();pm.dispose();s.environmentIntensity=.54
 const sky=new T.Color(0xc5deec)
 const dome=new T.Mesh(new T.SphereGeometry(730,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;
 void main(){vec3 d=normalize(v);float a=pow(clamp(d.y*1.45,0.,1.),.62);vec3 col=mix(vec3(.66,.83,.94),vec3(.09,.32,.61),a);float h=max(0.,dot(d,normalize(vec3(-.6,.58,.35))));gl_FragColor=vec4(col+vec3(1.,.88,.59)*(.19*pow(h,12.)+3.*pow(h,1200.)),1.);
 #include <colorspace_fragment>
 }`}))
 s.add(dome)
 s.background=sky;s.fog=new T.FogExp2(0xcddbe3,.00265)
 const sun=new T.DirectionalLight(0xfff0cf,2.4);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
 Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:170})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.035;sun.shadow.bias=-.0002
 s.add(sun,sun.target,new T.HemisphereLight(0xdeefff,0x897761,1.52))
 let seed=437,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function texture(w,h,draw){
 let can=document.createElement('canvas');can.width=w;can.height=h;draw(can.getContext('2d'),w,h)
 let tex=new T.CanvasTexture(can);tex.wrapT=tex.wrapS=T.RepeatWrapping;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());tex.colorSpace=T.SRGBColorSpace;return tex
 }
 function grain(rgb,amp,road=false){return texture(512,512,(g,w,h)=>{
 let b=g.createImageData(w,h)
 for(let i=0;i<w*h;i++){let x=i%w,y=i>>9,a=(rand()-.5)*amp+Math.sin(x*.17+y*.022)*3
 if(road)a-=11*Math.exp(-(((Math.abs(x-256)-70)/23)**2))+rand()*5
 for(let j=0;j<3;j++)b.data[i*4+j]=rgb[j]+a;b.data[i*4+3]=255}
 g.putImageData(b,0,0)
 })}
 let textures={tarmac:grain([83,85,87],48,true),grass:grain([103,131,64],76),gravel:grain([169,148,114],80),curb:texture(64,128,g=>{g.fillStyle='white';g.fillRect(0,0,64,128);g.fillStyle='#d53527';g.fillRect(0,0,64,64)})}
 ground(s,textures)
 const boxes=[],dummy=new T.Object3D()
 function box(x,y,z,w,h,d,color,angle=0){boxes.push([x,y,z,w,h,d,color,angle])}
 function sign(x,y,z,w,h,text,color,bg,ang=0){
 let tex=texture(512,128,g=>{g.fillStyle=bg;g.fillRect(0,0,512,128);g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font='italic 900 103px Arial';g.fillText(text,256,68,470)})
 let o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false}));o.rotation.y=ang;o.position.set(x,level(x,y)+z,-y);s.add(o)
 }
 for(let a of [-1,1]){
 for(let i=0;i<N;i+=3){let [x,y]=offset(i,a*15.3);box(x,y,1.85,.1,3.8,.1,0x47535c)}
 }
 trees=trees.filter(t=>!(t.x>-35&&t.x<35&&t.y>-12&&t.y<110))
 let mat=new T.MeshStandardMaterial({roughness:.8})
 for(let j=0;j<2;j++){
 let foliage=new T.InstancedMesh(new T.ConeGeometry(1,1,7),mat,trees.length)
 trees.forEach(({x,y,h},i)=>{
 dummy.position.set(x,level(x,y)+h*(.35+.32*j),-y);dummy.scale.set(h*(.23-.05*j),h*(.74-.04*j),h*(.22-.05*j));dummy.rotation.y=rand()*6;dummy.updateMatrix()
 foliage.setMatrixAt(i,dummy.matrix);foliage.setColorAt(i,new T.Color().setHSL(.23+rand()*.1,.26+rand()*.22,.055+rand()*.09))
 });foliage.castShadow=true;s.add(foliage)
 }
 for(let item of markers){
 let {x,y,label,i}=item,arrow=typeof label!=='number'
 box(x,y,.76,.09,1.52,.09,0x3c4748)
 sign(x,y,1.36,2,1.05,String(label),'#161c20',arrow?'#e7ff52':'#fff',-at(i).h)
 }
 for(let x of [-13.7,13.7])box(x,0,3.7,.55,7.4,.75,0x172129)
 box(0,0,6.6,28,2.2,.56,0x172129)
 sign(0,-.32,6.62,18,1.9,'APEX   /   GLENMORE PARK','#dbff56','#131e23')
 for(let j=0;j<2;j++)for(let k=0;k<28;k++){
 let x=k*.48-6.48,y=j*.48;box(x,y,.046,.48,.016,.48,(k+j)%2?0x111417:0xffffff)
 }
 for(let i=0;i<13;i++){
 let y=i*9+1
 box(22,y,3.2,12,6.4,8.94,0x555f63);box(15.85,y,4.35,.4,1.7,8.85,0x264456)
 box(15.33,y,5.65,1.55,.3,9,0xc4d550);box(15.42,y,6.58,2,.25,9,0xcbd1d2)
 for(let j=-1;j<2;j++)box(15.62,y+j*2.9,1.55,.8,2.9,2.72,0x232c33)
 }
 for(let j=0;j<10;j++)for(let y of [16,49,82])box(-17-j*.86,y,.3+j*.37,1,.55,32,j%3?0x3d576a:0xbabdbd)
 for(let y=-72;y<=75;y+=12)for(let a of [-1,1]){
 let x=3.4*a,b=y+a*3;box(x,b,.045,2.6,.02,.1,0xeeeeee)
 for(let h of [-1,1])box(x+h*1.25,b-.7,.045,.1,.02,1.45,0xeeeeee)
 }
 let solids=new T.InstancedMesh(new T.BoxGeometry(),mat,boxes.length)
 boxes.forEach(([x,y,z,w,h,d,col,ang],i)=>{
 dummy.position.set(x,level(x,y)+z,-y);dummy.scale.set(w,h,d);dummy.rotation.set(h<.1?Math.atan(slope(x,y,0)):0,ang,h<.1?Math.atan(slope(x,y,Math.PI/2)):0);dummy.updateMatrix();solids.setMatrixAt(i,dummy.matrix);solids.setColorAt(i,new T.Color(col))
 })
 solids.castShadow=solids.receiveShadow=true;s.add(solids)
 const pieces=await Promise.all(['aa','ab','ac'].map(async x=>{let f=await fetch('mesh'+x);if(!f.ok)throw Error('Missing model');return f.arrayBuffer()}))
 let gl=await new GLTFLoader().parseAsync(await new Blob(pieces).arrayBuffer(),'')
 let {root,body,brakes,wheels,steering}=prepareCar(gl);s.add(root)
 const patch=new T.Mesh(new T.PlaneGeometry(3.2,6),new T.MeshBasicMaterial({map:texture(128,128,g=>{let a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'#000e');a.addColorStop(.7,'#0008');a.addColorStop(1,'#0000');g.fillStyle=a;g.fillRect(0,0,128,128)}),depthWrite:false,transparent:true}))
 patch.rotation.x=-Math.PI/2;patch.position.y=.045;root.add(patch)
 const resize=()=>{renderer.setPixelRatio(Math.min(1.35,devicePixelRatio,2200/innerWidth));renderer.setSize(innerWidth,innerHeight,false);c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()}
 resize();window.addEventListener('resize',resize)
 const ahead=V(),target=V(),up=V(0,1,0)
 function frame(p,view,preview=false){
 let {x,y,h}=p,z=level(x,y),grade=slope(x,y,h),bank=slope(x,y,h+Math.PI/2)
 root.position.set(x,z+.021,-y)
 root.rotation.set(-Math.atan(grade),Math.PI-h,-Math.atan(bank),'YXZ')
 const [fl,fr,rl,rr]=p.corners.map(corner=>corner.body)
 body.rotation.x=-.00195*p.ax-(fl+fr-rl-rr)/(2*2.73)
 body.rotation.z=-.0021*p.ay+(fl+rl-fr-rr)/(2*1.705)
 body.position.y=(fl+fr+rl+rr)/4-.000009*p.u*p.u
 for(let wheel of wheels){
  const k=(wheel.front?0:2)+(wheel.left?0:1)
  wheel.hub.position.y=.35+p.corners[k].wheel
  wheel.hub.rotation.y=wheel.front?-p.steer:0;wheel.spin.rotation.x=p.spin%(Math.PI*2)
 }
 steering.rotation.z=-p.steer*10
 for(let m of brakes)m.emissiveIntensity=p.brake>.07?2.4:.14
 let dir=h-(view?0:clamp(p.r*.094+Math.atan2(p.v,Math.max(8,p.u))*.32,-.21,.21))
 ahead.set(Math.sin(dir),0,-Math.cos(dir))
 let dist=view===2?-.21:view===1?-1.35:7.45
 c.position.copy(root.position).addScaledVector(ahead,-dist)
 c.position.y=level(c.position.x,-c.position.z)+(view===2?.99:view===1?1.1:2.91)+(view?body.position.y*.25:0)
 if(view===2){c.position.x-=.35*Math.cos(h);c.position.z-=.35*Math.sin(h)}
 target.copy(c.position).addScaledVector(ahead,25);target.y+=grade*25-(view?1.12:4.7)+p.ax*.014
 if(preview){
  const turn=performance.now()*.00013
  c.position.copy(root.position).add(V(5.15*Math.sin(turn),1.46,5.15*Math.cos(turn)))
  target.copy(root.position);target.y+=.62
  const side=innerWidth>700?1.32:0
  target.x-=side*Math.cos(turn);target.z+=side*Math.sin(turn)
 }
 c.up.copy(up);c.lookAt(target)
 sun.target.position.copy(root.position);sun.position.copy(root.position).add(V(-45,76,34))
 dome.position.copy(c.position);renderer.render(s,c)
 }
 return frame
}
