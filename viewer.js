import {install} from './motor.js'
const ids={"0": 4, "1": 6, "2": 8, "3": 10, "4": 12, "5": 14, "6": 16, "7": 18, "8": 20, "9": 22, "10": 24, "11": 26, "12": 28, "13": 30, "14": 32, "15": 34, "16": 36, "17": 38, "18": 40, "19": 42, "20": 44, "21": 46, "22": 48, "23": 50, "24": 52, "25": 54, "26": 56, "27": 58, "28": 60, "29": 62, "30": 64, "31": 66, "32": 68, "33": 70, "34": 72, "35": 74, "36": 76, "37": 78, "38": 80, "39": 82, "40": 84, "41": 86, "42": 88, "43": 90, "44": 92, "45": 94, "46": 96, "47": 98, "48": 100, "49": 102, "50": 104, "51": 106, "52": 108, "53": 110, "54": 112, "55": 114, "56": 116, "57": 118, "58": 120, "59": 122, "60": 124, "61": 126, "62": 128, "63": 130, "64": 132, "65": 134, "66": 136, "67": 138, "68": 140, "69": 142, "70": 144, "71": 146, "72": 148, "73": 150, "74": 152, "75": 154, "76": 156, "77": 158, "78": 160, "79": 162, "80": 164, "81": 166, "82": 168, "83": 170, "84": 172, "85": 174, "86": 176, "87": 178, "88": 180, "89": 182, "90": 184, "91": 186, "92": 188, "93": 190, "94": 192, "95": 194, "96": 196, "97": 198, "98": 200, "99": 202, "100": 204, "101": 206, "102": 208, "103": 210, "104": 212, "105": 214, "106": 216, "107": 218, "108": 220, "109": 222, "110": 224, "111": 226, "112": 228, "113": 230, "114": 232, "115": 234, "116": 236, "117": 238, "118": 240, "119": 242, "120": 244, "121": 246, "122": 248, "123": 250, "124": 252, "125": 254, "126": 256, "127": 258, "128": 260, "129": 262, "130": 264, "131": 266, "132": 268, "133": 270, "134": 272, "135": 274, "136": 276, "137": 278, "138": 280, "139": 282, "140": 286, "142": 288, "143": 291, "144": 294, "146": 297, "147": 299, "149": 302, "153": 306, "155": 308, "156": 311, "157": 314, "159": 317, "160": 319, "162": 322, "166": 325, "167": 328, "169": 331, "170": 334, "172": 337, "173": 339, "175": 342, "179": 345, "180": 348, "182": 351, "183": 354, "185": 357, "186": 359, "188": 362, "192": 366, "193": 368, "194": 370, "195": 372, "196": 374, "197": 376, "198": 378, "199": 380, "200": 382, "201": 384, "202": 386, "203": 388, "204": 390, "205": 392, "206": 394, "207": 396, "208": 398, "209": 400, "210": 402, "211": 404, "212": 406, "213": 408, "214": 410, "215": 412, "216": 414, "217": 416, "218": 418, "219": 420, "220": 422, "221": 424, "222": 426, "223": 428, "224": 430, "225": 432, "226": 434, "227": 436, "228": 438, "230": 442, "231": 444, "232": 446, "233": 448, "234": 450, "235": 452, "236": 454, "237": 456, "238": 458, "239": 460, "240": 462, "241": 464, "242": 466, "243": 468, "244": 470, "245": 472, "246": 474, "247": 476, "248": 478, "249": 480, "251": 482, "252": 484, "253": 486, "254": 488, "255": 490, "256": 492, "257": 494, "258": 496, "259": 498, "260": 500, "261": 502, "262": 504, "263": 506, "264": 508, "265": 510, "266": 512, "267": 514, "268": 516, "269": 518, "270": 520, "271": 522, "272": 524, "273": 526, "274": 528, "275": 530, "276": 532, "277": 534, "278": 536, "279": 538, "280": 540, "281": 542, "282": 544, "283": 546, "284": 548, "285": 550, "286": 552, "287": 554, "288": 556, "289": 558, "290": 560, "291": 562, "292": 564, "293": 566, "294": 568, "295": 570, "296": 572, "297": 574, "298": 576, "299": 578, "300": 580, "301": 582, "302": 584, "303": 586, "304": 588, "305": 590, "306": 592, "307": 594, "308": 596, "309": 598, "310": 600, "311": 602, "312": 606, "313": 608, "315": 611, "316": 613, "318": 616, "319": 618, "321": 620, "322": 622, "323": 624, "324": 626, "326": 628, "327": 630, "328": 633, "329": 635, "332": 637, "333": 639, "334": 641, "335": 643, "336": 645, "337": 647, "338": 649, "339": 651, "340": 653, "341": 655, "342": 657, "343": 659, "344": 661, "345": 663, "346": 665, "347": 667, "348": 669, "349": 671, "350": 673, "351": 675, "352": 677, "353": 679, "354": 681, "355": 683, "356": 685, "357": 687, "358": 689, "359": 691, "360": 693, "361": 695, "362": 697, "363": 699, "364": 701, "365": 703, "366": 705, "367": 707, "368": 709, "369": 711, "370": 713, "371": 715, "372": 717, "373": 719, "374": 721, "375": 723, "376": 725, "377": 727, "378": 729, "379": 731, "380": 733, "381": 735, "382": 737, "383": 739, "384": 741, "385": 743, "386": 745, "387": 747, "388": 749, "389": 751, "390": 753, "391": 755, "392": 757, "393": 759, "394": 761, "395": 763, "396": 765, "397": 767, "398": 769, "399": 771, "400": 773, "401": 775, "402": 777, "403": 779, "404": 781, "405": 784, "406": 787, "407": 789, "408": 791, "409": 793, "410": 795, "411": 797, "412": 799, "413": 801, "414": 803, "415": 805, "416": 807, "417": 809, "418": 811, "419": 813, "420": 815, "421": 817, "422": 819, "423": 821, "424": 823, "425": 825, "426": 827, "427": 829, "428": 831, "429": 833, "430": 835, "431": 837, "432": 839, "433": 841, "434": 843, "435": 845, "436": 847, "437": 849, "438": 851, "439": 853, "440": 855, "443": 857, "444": 859, "445": 861, "446": 863, "448": 867, "449": 869, "450": 871, "451": 873, "452": 875, "453": 877, "454": 879, "455": 881, "456": 883, "457": 885, "458": 887, "459": 889, "460": 891, "461": 893, "462": 895, "463": 897, "464": 899, "465": 901, "466": 903, "467": 905, "468": 907, "469": 909, "470": 911, "472": 913, "473": 916, "474": 918, "475": 920, "476": 922, "477": 924, "478": 926, "481": 929, "482": 931, "483": 933, "484": 935, "485": 937, "486": 939, "487": 941, "488": 943, "490": 945, "491": 947, "492": 950, "494": 952, "495": 954, "496": 956, "497": 958, "498": 960, "499": 962, "500": 964, "501": 967, "503": 969, "504": 971, "505": 973, "506": 975, "507": 977, "508": 979, "509": 981, "510": 983, "511": 985, "512": 987, "513": 989, "514": 991, "515": 993, "516": 995}
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {TGALoader} from 'three/addons/loaders/TGALoader.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {OutlinePass} from 'three/addons/postprocessing/OutlinePass.js'
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js'
const q=x=>document.querySelector(x),el=x=>q('#'+x),val=x=>Number(el(x).value),on=x=>el(x).checked,canvas=el('view'),load=el('load'),info=el('info'),slider=el('slider')
for(let [k,list] of Object.entries({env:['Showroom','Pit garage','Engineering lab','Night pit lane','Photo studio'],mode:['Studio','Blueprint','X-ray','Wireframe','Carbon','Airflow','Night race','Clay','Pressure']}))list.forEach(x=>el(k).add(new Option(x)))
for(let [k,name] of Object.entries({lights:'Headlights & tail lights',dims:'Dimensions',idle:'Idle camera',dust:'Dust particles',jack:'Air jacks',engine:'Engine audio'}))el('switches').insertAdjacentHTML('beforeend','<label><input type=checkbox id="'+k+'" '+(['dust','idle','lights'].includes(k)?'checked':'')+'>'+name+'</label>')
async function start(){
const gpu=canvas.getContext("webgl2",{alpha:true,antialias:true}),r=gpu?new T.WebGLRenderer({canvas,context:gpu,alpha:true,antialias:true}):software(canvas),s=new T.Scene,c=new T.PerspectiveCamera(32,1,.025,100),ctrl=new OrbitControls(c,canvas)
ctrl.enableZoom=false;ctrl.enablePan=false;ctrl.maxPolarAngle=Math.PI*.94
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05
if(gpu)s.environment=new T.PMREMGenerator(r).fromScene(new RoomEnvironment(),.04).texture
let light=new T.DirectionalLight(0xfffaff,2);light.position.set(-4,7,3);s.add(light)
const pieces=await Promise.all(['aa','ab','ac'].map(async x=>{let f=await fetch('mesh'+x);if(!f.ok)throw Error('Model unavailable');return f.arrayBuffer()}))
load.textContent='Preparing materials…'
let gl=await new GLTFLoader().parseAsync(await new Blob(pieces).arrayBuffer(),'')
gl.scene.updateMatrixWorld(true)
let groups=[],meshes=[],V=(...v)=>new T.Vector3(...v)
function part(name,desc,x,y,z,start=0,end=1){
let g=new T.Group;s.add(g);Object.assign(g,{label:name,desc,shift:V(x,y,z),start,end});groups.push(g);return g}
let base=part('Chassis & cockpit','The passenger cell, instruments and structural components remain at the centre of the assembly.',0,0,0)
let wing=part('Rear wing','The aerofoil and its uprights generate rear downforce at speed.',0,1.08,-.85,0,.55)
let nose=part('Front bumper','The nose carries the cooling openings and directs air around the front wheels.',0,.12,1.55,.18,.85)
let splitter=part('Front splitter','Pressure differences above and below this shelf create front downforce.',0,-.52,1.2,.1,.76)
let bonnet=part('Bonnet','The vented front panel lets heated air escape from the cooling system.',0,1.06,1.08,.32,.94)
let lamps=part('Headlamps','The light housings sit above the corner intakes.',0,.49,1.68,.22,.93)
let roof=part('Roof & glazing','The canopy lifts as a group to reveal the cockpit and roll cage.',0,1.86,0,.38,1)
let rear=part('Rear bodywork','The rear panels frame the engine compartment and rear wheel arches.',0,.74,-1.34,.27,.87)
let cover=part('Engine cover','The upper rear deck lifts clear of the rear bodywork.',0,1.55,-.92,.34,1)
let diff=part('Rear diffuser','The expanding channel helps air leaving the floor recover pressure.',0,-.53,-1,.12,.8)
let side=part('Side panels','The paired side panels form the flanks of the cockpit.',0,.84,0,.46,1)
let map=new Map,items=[]
const seat=part('Race seat','The seat supports the driver under lateral and longitudinal loads.',-.95,.95,-.12,.78,.99)
const steer=part('Steering wheel','The removable wheel groups switches and driving controls within reach.',.66,1.05,.34,.76,.98)
const cage=part('Safety cell','The cockpit structure surrounds the driver and supports the roll cage.',0,.35,0,.81,.99)
const tail=part('Rear lighting','Rear light housings and their illuminated elements.',0,.24,-1.62,.49,.79)
const wiper=part('Windscreen wiper','The single blade sweeps across the driver’s sightline.',0,2.1,.42,.55,.95)
const mirror=part('Mirrors','The outboard mirrors give a view past the rear arches.',0,1.19,.47,.54,.83)
gl.scene.traverse(o=>{if(o.isMesh)items.push(o)})
for(let o of items){
let node=gl.parser.associations.get(o)?.nodes,id=ids[node],p=new T.Box3().setFromObject(o).getCenter(V()),{x,y,z}=p,g=base
if(id>=286&&id<=362){
let type=o.material.name.startsWith('disc')?0:o.material.name.includes('pinze')?1:o.material.name.includes('tyres')?2:3
let key=(z>0?'Front':'Rear')+' '+(x>0?'L':'R')+' · '+['Brake disc','Caliper','Slick tyre','Wheel'][type]
if(!map.has(key))map.set(key,part(key,['The disc rotates with the hub. Friction converts motion into heat under braking.','The caliper presses the pads against the rotating disc.','The treadless contact patch is designed for dry asphalt.','The centre-lock rim carries the tyre and bolts to the hub.'][type],Math.sign(x)*[.49,.73,1.66,1.16][type],0,type===1?(z>0?-.3:.3):0,[.4,.34,0,0][type],[1,.93,.87,.82][type]))
g=map.get(key)
}else if([18,20,22,24,26].includes(id))g=wing
else if([238,182,200,206,208].includes(id))g=bonnet
else if([60,62,64,222,941,969,971,973,975,977,979].includes(id))g=lamps
else if(id===252)g=splitter
else if([228,230,12,14,272,192].includes(id))g=cover
else if(id===250)g=diff
else if([240,148,170,174,176,178,186,190,266,268,270,278,280,282,967,950,960,993,995,110,112,274,276,40,42,194,196].includes(id))g=roof
else if(id===234||id===262||id===264)g=side
else if(id===244||z< -1.68)g=rear
else if(id===242||z>1.82)g=nose
if(node>=376&&node<=383)g=seat;else if(node>=408&&node<=440||node>=473&&node<=478)g=steer;else if(o.material.name==="cellula")g=cage;else if([44,46,48,216,218,220,224,226].includes(id))g=tail;else if(node===501)g=wiper;else if([262,264].includes(id))g=mirror;else if([931,933,937].includes(id))g=bonnet;else if([929,935,939].includes(id))g=side; g.attach(o);meshes.push(o);o.userData.node=node
if(o.material.name==='EXT_Body_LPT')o.material.roughness=.29
}
let selected=null,hover=null,isolated=false,dirty=true,t=0,target=0,zoom=1,mode=0,env=0,lastInput=performance.now(),lift=0,rotation=0,clock=0,auto=true
let ray=new T.Raycaster(),clip=new T.Plane(V(-1,0,0),3),world=new T.Group,fx=new T.Group
s.add(world,fx);r.localClippingEnabled=true
const night=()=>env===3||mode===6

for(let g of groups){
 const b=new T.Box3().setFromObject(g);g.center=b.getCenter(V());g.size=b.getSize(V());g.origin=g.center.clone()
 if(g.label.includes(' · ')){
 g.wheel=true;g.origin.y=.35;g.origin.z=g.label.startsWith('Front')?1.43:-1.30
 g.start=g.label.includes('Brake')||g.label.includes('Caliper')?.2:.1;g.end=g.start+.16
 }else if([nose,splitter,bonnet,lamps].includes(g)){g.start=.35;g.end=.53}
 else if([rear,wing,diff,tail].includes(g)){g.start=.5;g.end=.69}
 else if([side,roof,cover,wiper,mirror].includes(g)){g.start=.63;g.end=.82}
 for(let o of g.children){
 o.position.sub(g.origin);o.updateMatrix();o.userData.base=o.material;o.userData.blur=o.name.toLowerCase().includes('blur')
 o.userData.paint=o.material.name==='EXT_Body_LPT'
 o.userData.texture=o.material.map
 }
 g.position.copy(g.origin)
 const button=document.createElement('button');button.textContent=g.label;button.onclick=()=>{closeDrawers();focusPart(g)};el('entries').append(button);g.btn=button
}
function texture(draw,n=256){
 let a=document.createElement('canvas');a.width=a.height=n;draw(a.getContext('2d'),n);let tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;return tex
}
let glow=texture((k,n)=>{let grd=k.createRadialGradient(n/2,n/2,1,n/2,n/2,n/2);grd.addColorStop(0,'#fff');grd.addColorStop(.28,'#ffffff77');grd.addColorStop(1,'#ffffff00');k.fillStyle=grd;k.fillRect(0,0,n,n)})
let carbon=texture((k,n)=>{for(let i=0;i<n;i+=8)for(let j=0;j<n;j+=8){let v=(i+j)%16;k.fillStyle=v?'#34383b':'#191b1d';k.fillRect(i,j,8,8);k.fillStyle='#ffffff18';for(let h=0;h<8;h+=2)k.fillRect(i+(v?h:0),j+(v?0:h),v?1:8,v?8:1)}})
carbon.wrapS=carbon.wrapT=T.RepeatWrapping;carbon.repeat.set(28,28);carbon.flipY=false
let custom=null
function materials(){
 for(let o of meshes){
 let u=o.userData,g=o.parent,m=u.base.clone()
 if(u.paint&&custom)m.map=custom
 if(mode===1||mode===3)m=new T.MeshBasicMaterial({color:mode===1?0x72dfff:0xc2ec99,wireframe:true,side:T.DoubleSide})
 if(mode===2&&!g.wheel&&![base,cage,seat,steer].includes(g))m=new T.MeshBasicMaterial({color:0x82e0ff,transparent:true,opacity:.115,depthWrite:false})
 if(mode===4&&u.paint)m=new T.MeshStandardMaterial({map:carbon,metalness:.44,roughness:.36,side:T.DoubleSide})
 if(mode===7)m=new T.MeshStandardMaterial({color:g.wheel?0x777777:0xd9d8d2,roughness:.72,side:T.DoubleSide})
 if(mode===8){
 let a=o.geometry.attributes.position,arr=new Float32Array(a.count*3),p=V(),col=new T.Color()
 for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrix).add(g.origin);let v=Math.max(Math.exp(-((p.z-2.41)**2)*6-((p.y-.39)**2)*5),.85*Math.exp(-((p.z+2.01)**2)*15-((p.y-1.11)**2)*12),.52*Math.abs(p.x));col.setHSL(.65*(1-v),.95,.49).toArray(arr,3)}
 o.geometry.setAttribute('color',new T.BufferAttribute(arr,3));m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 }
 if(m.emissive&&on('lights')&&[0,4,5,6].includes(mode)&&/ILL_Fari|new_Led/i.test(u.base.name)){m.emissive.set(g===tail?0xff1606:0xcdeaff);m.emissiveIntensity=3}
 m.clippingPlanes=[clip];u.normal?.dispose();u.hi?.dispose();u.faded?.dispose();u.faded=m.clone();u.faded.transparent=true;u.faded.depthWrite=false;u.faded.opacity=.18;u.normal=m;u.hi=m.clone()
 if(u.hi.emissive){u.hi.emissive.setHex(0xa6ec26);u.hi.emissiveIntensity=.33}else u.hi.color.setHex(0xc5ff42)
 o.material=m
 }
 dirty=true
}
function box(parent,x,y,z,w,h,d,color,lit=false){
 let obj=new T.Mesh(new T.BoxGeometry(w,h,d),lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.54,metalness:.3}));obj.position.set(x,y,z);parent.add(obj);return obj
}
let floor,reflection,grid
function environment(){
 world.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});reflection?.getRenderTarget().dispose();world.clear();reflection=null
 const dark=night(),lab=env===2,studio=env===4,pit=env===1
 const bg=mode===1?0x062039:dark?0x060b16:lab?0x536575:studio?0x98989a:pit?0x202126:0x202932
 s.background=new T.Color(bg);s.fog=new T.FogExp2(bg,.035)
 document.body.style.background='radial-gradient(ellipse at center,#'+new T.Color(bg).multiplyScalar(2.7).getHexString()+',#070b10)'
 s.environmentIntensity=dark?.24:studio?1.55:pit?.8:1.04
 light.intensity=dark?.58:2.1;light.color.set(pit?0xffd5a5:0xedf6ff)
 floor=box(world,0,-.045,0,80,.08,80,lab?0x647987:studio?0xababab:0x222832)
 if(gpu&&el('quality').value!=='Eco'&&!lab&&mode!==1){
 reflection=new Reflector(new T.PlaneGeometry(34,34),{textureWidth:768,textureHeight:768,color:0x666666,clipBias:.003})
 reflection.rotation.x=-Math.PI/2;reflection.position.y=-.002;reflection.material.transparent=true;reflection.material.opacity=.32
 reflection.material.fragmentShader=reflection.material.fragmentShader.replace(/void main\s*\(\)\s*\{/,'void main(){').replace(/1\.0 \);\s*#include <tonemapping_fragment>/,'0.28 );\n#include <tonemapping_fragment>')
 let cb=reflection.onBeforeRender;reflection.onBeforeRender=function(r,sc,...args){if(!sc.overrideMaterial)cb.call(this,r,sc,...args)};world.add(reflection)
 }
 grid=new T.GridHelper(40,lab||mode===1?80:20,lab?0xb3dfeb:0x48515a,mode===1?0x2d7ca6:0x545e68);grid.material.opacity=lab?.6:.18;grid.material.transparent=true;world.add(grid)
 for(let a of [-1,1]){
 let rim=new T.PointLight(a>0?0xcdeeff:pit?0xffae5c:dark?0x3377ff:0xffffff,dark?13:24,12);rim.position.set(a*3,3,-2);world.add(rim)
 if(!studio)for(let n=-4;n<=4;n+=2)box(world,a*2,4.7,n,3.8,.035,.075,0xf6ffff,true)
 if(pit||lab){
 box(world,a*6.6,2,0,.2,6,16,lab?0x778891:0x222428)
 for(let z=-6;z<7;z+=2){box(world,a*6.3,1,z,.6,2,1.93,lab?0x96aab7:0x383c41);box(world,a*5.96,1.8,z,.04,.055,1.7,lab?0xc4faff:0xc4fa49,true);for(let n=0;n<6;n++)box(world,a*5.96,.21+n*.22,z,.04,.02,1.6,0x15161a)}
 }
 if(pit||env===3){box(world,a*1.72,.002,0,.04,.005,26,0xffdb44,true);box(world,a*1.81,.002,0,.02,.005,26,0xffffff,true)}
 if(env===3)for(let z=-24;z<24;z+=6){box(world,a*6,2,z,.085,4,.085,0x52575d);box(world,a*5.6,4,z,1.2,.09,.26,0xdcf8ff,true);box(world,a*6,.42,z,.4,.84,6,0x515762)}
 if(pit)for(let j=0;j<4;j++){let tire=new T.Mesh(new T.CylinderGeometry(.34,.34,.3,48),new T.MeshStandardMaterial({color:0x151515}));tire.position.set(a*3,.16+j*.31,-3);world.add(tire)}
 }
 if(pit||lab){box(world,0,2,-7,14,6,.12,0x293138);for(let i=0;i<18;i++)box(world,0,i*.22,-6.9,8,.014,.025,0x485563);box(world,0,3.98,-6.9,9,.06,.02,0xc4fa49,true)}
 dirty=true
}
let shadow=new T.Mesh(new T.PlaneGeometry(4.3,8.2),new T.MeshBasicMaterial({map:glow,color:0x000000,transparent:true,opacity:.94,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.007;fx.add(shadow)
let particles=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:2100},()=>Math.random()*12-6),3)),new T.PointsMaterial({color:0xe9f1ff,map:glow,transparent:true,opacity:.36,size:.024,depthWrite:false}));fx.add(particles)
let flares=[],stands=[]
for(let a of [-1,1]){
 for(let b of [-1,1]){
 let stand=new T.Mesh(new T.CylinderGeometry(.046,.072,1,16),new T.MeshStandardMaterial({color:0x888e94,metalness:.8,roughness:.27}));stand.position.set(a*.61,0,b*.87);stands.push(stand);fx.add(stand)
 let glowObj=new T.Sprite(new T.SpriteMaterial({map:glow,color:b>0?0xcdefff:0xff2318,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));glowObj.scale.set(.74,.27,1);glowObj.position.set(a*.71,b>0?.55:.78,b>0?2.135:-1.91);glowObj.userData.offset=glowObj.position.clone();glowObj.userData.group=b>0?lamps:tail;flares.push(glowObj);fx.add(glowObj)
 }
}
let flow=new T.Group;fx.add(flow)
for(let i=-9;i<=9;i++){
 let x=i*.158,h=Math.abs(x)>1.05?.55:1.28-x*x*.3
 let curve=new T.CatmullRomCurve3([[x,.5,4.7],[x,.52,2.85],[x,.81,1.9],[x,h,.26],[x,h,-.6],[x,Math.max(h-.1,.58),-1.6],[x,h+.12,-2.36],[x,h+.55,-4.7]].map(v=>V(...v)))
 let line=new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(90)),new T.LineDashedMaterial({color:Math.abs(i)>6?0x74edff:0xc2fa52,dashSize:.28,gapSize:.18,transparent:true,opacity:.86}));line.computeLineDistances();flow.add(line)
}
let measures=new T.Group;fx.add(measures)
for(let [a,b] of [[[1.25,.04,-2.218],[1.25,.04,2.672]],[[-1.10,.04,2.85],[1.10,.04,2.85]],[[-1.21,.008,2.77],[-1.21,1.324,2.77]]]){
 let p=V(...a),d=V(...b).sub(p)
 for(let sign of [1,-1])measures.add(new T.ArrowHelper(d.clone().normalize().multiplyScalar(sign),p.clone().addScaledVector(d,.5),d.length()/2,0xc3ff42,.09,.04))
}
let composer,ao,bloom,outline
function resize(){
 let qual=el('quality').value,scale=qual==='Ultra'?Math.min(devicePixelRatio,2):qual==='Eco'?.76:Math.min(devicePixelRatio,1.3)
 r.setPixelRatio(scale);r.setSize(innerWidth,innerHeight);c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()
 if(gpu&&qual!=='Eco'){
 if(!composer){composer=new EffectComposer(r);composer.addPass(new RenderPass(s,c));ao=new GTAOPass(s,c,innerWidth,innerHeight);ao.updateGtaoMaterial({radius:.16,thickness:.16});composer.addPass(ao);outline=new OutlinePass(new T.Vector2(innerWidth,innerHeight),s,c);outline.visibleEdgeColor.set(0xc4fa49);outline.hiddenEdgeColor.set(0x263016);outline.edgeStrength=3;outline.edgeThickness=1;composer.addPass(outline);bloom=new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.2,.35,1.1);composer.addPass(bloom);composer.addPass(new OutputPass())}
 composer.setPixelRatio(scale);composer.setSize(innerWidth,innerHeight);ao.enabled=qual==='Ultra'
 }
 dirty=true
}
let audio
function audioOn(){if(!audio)audio=new AudioContext;audio.resume();return audio}
let audible=false
function click(){
 if(!audible)return
 const f=audio.createOscillator(),v=audio.createGain(),now=audio.currentTime
 f.frequency.setValueAtTime(960,now);f.frequency.exponentialRampToValueAtTime(125,now+.03);v.gain.setValueAtTime(.052,now);v.gain.exponentialRampToValueAtTime(.0001,now+.05);f.connect(v).connect(audio.destination);f.start();f.stop(now+.06)
}
el('sound').onclick=()=>{audioOn();audible=!audible;el('sound').textContent=audible?'Sound on':'Sound off';click()}
function closeDrawers(){el('demo').pause();el('drawer').hidden=el('catalog').hidden=el('dyno').hidden=true}
for(let [k,d] of [['parts','catalog'],['tools','drawer'],['motor','dyno']])el(k).onclick=()=>{let open=el(d).hidden;closeDrawers();el(d).hidden=!open;click()}
document.querySelectorAll('.close').forEach(b=>b.onclick=closeDrawers)
const motorReset=install({el,perspective:()=>Math.max(0,Math.min(1,(4.8-c.position.distanceTo(V(.32,.86,.27)))/3)),sound:audioOn,enabled:()=>audible,toggle:()=>el('sound').click(),update:(v,h)=>{el('speed').value=Math.round(v);el('heat').value=Math.round(h);paintStatus()}})
let timers,notice=msg=>{clearTimeout(timers);load.hidden=false;load.textContent=msg;timers=setTimeout(()=>load.hidden=true,3200)}
function paintStatus(){
 for(let [k,unit] of Object.entries({trim:'°',speed:' km/h',travel:' mm',heat:'%',cut:'%'}))el(k).previousElementSibling.value=val(k)+unit
 clip.constant=val('cut')===0?10:3-val('cut')*.06
 r.toneMappingExposure=val('ev')/100
 dirty=true
}
function refresh(){
 env=el('env').selectedIndex;mode=el('mode').selectedIndex
 environment();materials();paintStatus();resize();highlight(selected)
 if(!gpu)notice('CPU preview · WebGL 2 adds scenery, lighting and reflections')
}
el('env').onchange=()=>{el('jack').checked=el('env').selectedIndex===1;el('heat').value=on('jack')?68:0;set(on('jack')?.29:0);refresh()}
el('mode').onchange=()=>{if([5,8].includes(el('mode').selectedIndex))set(0);refresh()}
el('quality').onchange=refresh;el('lights').onchange=refresh
el('drawer').addEventListener('input',paintStatus)
el('stock').onclick=()=>{custom?.dispose();custom=null;el('file').value='';materials();notice('Original paint restored')}
el('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 let url=URL.createObjectURL(f)
 try{
 let m=await (/\.tga$/i.test(f.name)?new TGALoader():new T.TextureLoader()).loadAsync(url)
 m.flipY=false;m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;custom?.dispose();custom=m;el('mode').selectedIndex=0;refresh();notice(gpu?'Local paint loaded':'Paint loaded · WebGL 2 required for full preview')
 }catch{notice('Could not read the texture. Try PNG.')}finally{URL.revokeObjectURL(url)}
}
const directions=[[6,3,7],[0,1.4,9],[9,1,0],[0,1.5,-9],[0,9,.01]]
let cameraGoal=null
function look(i){auto=i===0;cameraGoal=i<5?V(...directions[i]).normalize():null;lastInput=performance.now();dirty=true}
el('angle').onchange=()=>look(el('angle').selectedIndex)
function highlight(g){
 hover=g
 for(let o of meshes)o.material=o.parent===g&&!selected?o.userData.hi:selected&&o.parent!==g?o.userData.faded:o.userData.normal
 info.hidden=!g;el('actions').hidden=!selected
 if(g){q('#info small').textContent=(selected?'Selected':'Inspect')+' / '+g.children.filter(o=>!o.userData.blur).length+' meshes'
 q('#info strong').textContent=g.label;q('#info p').textContent=g.desc+'  '+g.size.toArray().map(x=>Math.round(x*1000)).join(' × ')+' mm (X/Y/Z).'}
 dirty=true
}
function focusPart(g){
 selected=g;isolated=false;el('solo').textContent='Isolate';zoom=1;highlight(g);click()
 for(let p of groups)p.btn.classList.toggle('active',p===g)
 if(g){cameraGoal=V(Math.sign(g.center.x)||.55,.48,g.center.z<-.6?-.78:.78).normalize();if(g.wheel)cameraGoal=V(Math.sign(g.center.x),.28,.33).normalize()}
}
el('release').onclick=()=>focusPart(null)
el('solo').onclick=()=>{isolated=!isolated;highlight(selected);el('solo').textContent=isolated?'Show all':'Isolate';dirty=true}
let down=null,lastMove=0
function pick(e){
 ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),c)
 return ray.intersectObjects(meshes.filter(o=>o.visible&&o.parent.visible),false).find(hit=>clip.distanceToPoint(hit.point)>=0)?.object.parent||null
}
canvas.onpointerdown=e=>{down=[e.clientX,e.clientY];lastInput=performance.now()}
canvas.onpointermove=e=>{
 lastInput=performance.now()
 if(down){if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>4){look(5);el('angle').selectedIndex=5}return}
 if(!selected&&performance.now()-lastMove>43&&!document.body.classList.contains('photo')){lastMove=performance.now();let g=pick(e);if(hover!==g)highlight(g)}
}
canvas.onpointerleave=()=>{if(!selected)highlight(null)}
canvas.onpointercancel=()=>down=null
canvas.onpointerup=e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<5&&!document.body.classList.contains('photo')){let g=pick(e);focusPart(g===selected?null:g)}down=null}
function set(v){target=T.MathUtils.clamp(v,0,1);slider.value=target*1000;el('percent').textContent=Math.round(target*100)+'%';lastInput=performance.now();dirty=true;if(!selected)highlight(null)}
slider.oninput=()=>set(val('slider')/1000)
window.addEventListener('wheel',e=>{if(e.target.closest('aside,select'))return;e.preventDefault();set(target+e.deltaY*(e.deltaMode?.024:.00064))},{passive:false})
function reset(){motorReset();
 closeDrawers();focusPart(null);set(0);look(0);el('angle').selectedIndex=0
 for(let id of ['cut','speed','travel','trim','heat'])el(id).value=0
 el('jack').checked=el('dims').checked=false;paintStatus()
}
el('reset').onclick=reset;el('more').onclick=()=>{zoom=Math.min(5,zoom*1.25);dirty=true};el('less').onclick=()=>{zoom=Math.max(.5,zoom/1.25);dirty=true}
el('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('Use your browser’s fullscreen shortcut')}}
function photo(v){document.body.classList.toggle('photo',v);el('photoBar').hidden=!v;highlight(null);closeDrawers()}
el('photo').onclick=()=>photo(true);el('exit').onclick=()=>{photo(false);highlight(selected)}
el('hide').onclick=()=>{el('photoBar').hidden=true;notice('Double-click or press Esc to restore controls')}
canvas.ondblclick=()=>{if(document.body.classList.contains('photo'))el('photoBar').hidden=false}
el('save').onclick=()=>{if(!gpu){r.bg=s.background.clone().multiplyScalar(2.4).getHexString();r.dims=measures;r.wind=flow;r.clock=clock;r.isolated=isolated;r.heat=val('heat');r.motion=false;r.force=true}render();canvas.toBlob(blob=>{let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Temerario-GT3.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)})}
window.onkeydown=e=>{if(el('clips').open)return;if(e.key==='Escape'&&!el('dyno').hidden){closeDrawers();return}if(e.key==='Escape'){if(document.body.classList.contains('photo'))el('exit').click();else if(!el('drawer').hidden||!el('catalog').hidden)closeDrawers();else focusPart(null)}}
function render(){
 if(gpu&&el('quality').value!=='Eco'){outline.enabled=!!hover&&!isolated;outline.selectedObjects=hover?[hover]:[];bloom.strength=night()?.52:.15;composer.render()}else r.render(s,c)
}
let before=0,stage=-1,paths=[[6,3,7],[8,2,3],[8,2,2],[5,4,8],[6,4,-7],[7,6,-3],[6,7,5],[6,5,7]].map(v=>V(...v).normalize())
const thresholds=[0,.1,.2,.35,.5,.65,.75,.9],names=['Overview','Wheels','Brakes','Front aero','Rear aero','Body panels','Cockpit','Exploded view']
let vector=V()
function frame(now){
 requestAnimationFrame(frame)
 let dt=Math.min(.06,(now-before)/1000)
 if(!gpu&&dt<.032&&!dirty)return
 before=now;clock+=dt
 let k=1-Math.exp(-dt*8)
 t+=(target-t)*k;if(Math.abs(target-t)<.0002)t=target
 let i=thresholds.findLastIndex(x=>x<=t)
 if(stage!==i){if(stage>=0)click();stage=i}
 el('stage').textContent=(gpu?'':'CPU preview · ')+(mode===5?'Illustrative airflow':mode===8?'Illustrative pressure · Blue low / red high':on('dims')?'4,889 × 2,200 × 1,316 mm · L/W/H':('0'+(i+1)+' / '+names[i]))
 let raised=on('jack')?.23:0
 lift+=((raised+.59*T.MathUtils.smoothstep(t,.11,.68))-lift)*k
 let speed=val('speed');rotation+=speed/3.6/.34*dt
 for(let g of groups){
 g.visible=!isolated||g===selected
 let amount=T.MathUtils.smoothstep(t,g.start,g.end)
 g.position.copy(g.origin).addScaledVector(g.shift,amount);g.position.y+=lift
 if(g.wheel){
 g.position.y+=val('travel')/1000
 if(on('jack')&&/Wheel|tyre/.test(g.label))g.position.x+=Math.sign(g.origin.x)*.46*(1-amount)
 if(!g.label.includes('Caliper'))g.rotation.x=rotation
 }
 if(g===wing)g.rotation.x=val('trim')*Math.PI/180
 for(let o of g.children){
 let u=o.userData
 if(/razze/.test(o.name)&&o.material===u.normal){
 let opacity=1-.78*T.MathUtils.smoothstep(speed,15,155)
 if(o.material.transparent!==(opacity<1)){o.material.transparent=opacity<1;o.material.needsUpdate=true}
 o.material.opacity=opacity
 }
 o.visible=!u.blur
 if(u.blur)o.visible=speed>65
 if(speed>65&&/canale_[LR]/.test(o.name))o.visible=false
 if(g.label.includes('Brake')&&o.material.emissive&&o.material===u.normal){o.material.emissive.setHex(0xff3205);o.material.emissiveIntensity=(val('heat')/100)**2*3.4}
 }
 }
 for(let a of stands){a.visible=on('jack')&&!isolated;a.scale.y=lift+.12;a.position.y=a.scale.y/2}
 for(let f of flares){let g=f.userData.group;f.visible=g.visible&&on('lights')&&[0,4,5,6].includes(mode)&&!val('cut');f.position.copy(f.userData.offset).add(g.position).sub(g.origin);f.material.opacity=night()?.9:.35}
 flow.visible=mode===5&&!isolated;flow.position.y=lift
 if(flow.visible)for(let l of flow.children){let a=l.geometry.attributes.lineDistance;if(!l.userData.d)l.userData.d=a.array.slice();for(let i=0;i<a.count;i++)a.array[i]=l.userData.d[i]-(clock*2.7%.46);a.needsUpdate=true}
 measures.visible=on('dims')&&!isolated;measures.position.y=lift
 particles.visible=on('dust')&&mode!==1;particles.rotation.y=clock*.018;shadow.visible=!isolated;world.visible=c.position.y>-.005;shadow.material.opacity=.95-lift*.54
 let aim=selected?selected.position.clone().add(selected.center).sub(selected.origin):V(0,.62+.42*t+lift,.19)
 let aspect=Math.max(1,1.77/c.aspect),dist=selected?Math.max(.82,selected.size.length()*2.13)*Math.max(1,1.06/c.aspect):(8.15+6.85*t)*aspect
 dist/=zoom
 let dir=c.position.clone().sub(ctrl.target),d=T.MathUtils.lerp(dir.length(),dist,k);dir.normalize()
 if(cameraGoal){dir.lerp(cameraGoal,k).normalize();if(dir.distanceTo(cameraGoal)<.003)cameraGoal=null}
 else if(auto&&!selected&&Math.abs(t-target)>.0001){let u=T.MathUtils.smoothstep(t,thresholds[i],thresholds[i+1]||1);dir.lerp(vector.copy(paths[i]).lerp(paths[Math.min(7,i+1)],u).normalize(),k).normalize()}
 else if(!selected&&!hover&&!down&&gpu&&on('idle')&&now-lastInput>7000&&auto&&!document.body.classList.contains('photo'))dir.applyAxisAngle(V(0,1,0),dt*.055)
 ctrl.target.lerp(aim,k);c.position.copy(ctrl.target).add(dir.setLength(d));ctrl.update()
 if(hover){
 let p=hover.position.clone().add(hover.center).sub(hover.origin).project(c),box=info.getBoundingClientRect()
 q('#lead path').setAttribute('d','M'+box.right+' '+(box.top+25)+'h20 L'+((p.x+1)*innerWidth/2)+' '+((1-p.y)*innerHeight/2))
 }else q('#lead path').setAttribute('d','')
 if(!gpu){r.bg=s.background.clone().multiplyScalar(2.4).getHexString();r.dims=measures;r.wind=flow;r.clock=clock;r.isolated=isolated;r.heat=val('heat');r.motion=Math.abs(target-t)>.001||!!down||Math.abs(dist-d)>.005||!!cameraGoal||speed>0||ctrl.target.distanceTo(aim)>.005;r.mode=mode;r.selected=selected;r.ev=val('ev')/100}
 render();dirty=false
}
window.onresize=resize;ctrl.target.set(0,.65,.2);c.position.set(6,3,7);ctrl.update();refresh();load.hidden=true;requestAnimationFrame(frame)
}
start().catch(e=>{console.error(e);load.hidden=false;load.textContent='Load failed · '+e.message})
function software(canvas){
const ctx=canvas.getContext('2d'),samples=[],colors=new WeakMap
let buf,zbuf,pix,last='',W,H
function getTex(m){
 let img=m.map?.image;if(!img)return null
 if(!colors.has(img)){
 let x=document.createElement('canvas'),n=Math.min(img.width,2048);x.width=n;x.height=n;let k=x.getContext('2d');k.drawImage(img,0,0,n,n);colors.set(img,{n,data:k.getImageData(0,0,n,n).data})
 }
 return colors.get(img)
}
return {setPixelRatio(){},setSize(w,h){canvas.width=W=w;canvas.height=H=h;buf=ctx.createImageData(w,h);pix=new Uint32Array(buf.data.buffer);zbuf=new Float32Array(w*h);last=''},render(scene,c){
 if(!samples.length)scene.traverse(o=>{if(o.isMesh&&o.parent.label)samples.push([o,new Float32Array(o.geometry.attributes.position.count*4)])})
 scene.updateMatrixWorld(true);c.updateMatrixWorld()
 let tag=[...c.matrixWorld.elements.map(x=>x.toFixed(3)),this.mode,this.ev,this.heat,this.isolated,this.dims?.visible,scene.background.getHex(),this.motion,...samples.map(([o])=>[o.material.id,o.visible,o.parent.visible,o.parent.position.y.toFixed(3),o.parent.rotation.x.toFixed(3)]) ,samples[0][0].material.clippingPlanes[0].constant].join()
 if(tag===last&&!this.force){if(this.wind?.visible)overlay.call(this,c);return}last=tag;this.force=false
 pix.fill(0);zbuf.fill(-1)
 let mat=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
 for(let [o,v] of samples){
 if(!o.visible||!o.parent.visible)continue
 let m=o.material,g=o.geometry,{position:a,normal:n,uv,color}=g.attributes,idx=g.index?.array,e=new T.Matrix4().multiplyMatrices(mat,o.matrixWorld).elements,M=o.matrixWorld.elements,hi=m===o.userData.hi,dim=m===o.userData.faded,cut=m.clippingPlanes[0].constant
 if(dim&&this.selected&&o.parent!==this.selected&&this.isolated)continue
 let tex=getTex(m),plain=m.color.clone().convertLinearToSRGB(),wire=m.wireframe,alpha=m.opacity
 for(let i=0;i<a.count;i++){
 let x=a.getX(i),y=a.getY(i),z=a.getZ(i),j=i*4
 let f=1/(e[3]*x+e[7]*y+e[11]*z+e[15])
 if(x*M[0]+y*M[4]+z*M[8]+M[12]>cut||f<=0){v[j+2]=-1;continue}
 v[j]=(1+(e[0]*x+e[4]*y+e[8]*z+e[12])*f)*W*.5;v[j+1]=(1-(e[1]*x+e[5]*y+e[9]*z+e[13])*f)*H*.5;v[j+2]=f
 if(n){
 let u=n.getX(i),w=n.getY(i),h=n.getZ(i)
 let ny=M[1]*u+M[5]*w+M[9]*h,nx=M[0]*u+M[4]*w+M[8]*h,nz=M[2]*u+M[6]*w+M[10]*h
 v[j+3]=Math.min(1.3,Math.max(.32,.68+.46*ny-.21*nx+.22*nz))*this.ev
 }else v[j+3]=1
 }
 for(let i=0;i<(idx?idx.length:a.count);i+=3){
 let A=(idx?idx[i]:i)*4,B=(idx?idx[i+1]:i+1)*4,C=(idx?idx[i+2]:i+2)*4
 if(v[A+2]<0||v[B+2]<0||v[C+2]<0)continue
 let x=v[A],y=v[A+1],bx=v[B],by=v[B+1],cx=v[C],cy=v[C+1]
 let x0=Math.max(0,Math.ceil(Math.min(x,bx,cx))),x1=Math.min(W-1,Math.floor(Math.max(x,bx,cx))),y0=Math.max(0,Math.ceil(Math.min(y,by,cy))),y1=Math.min(H-1,Math.floor(Math.max(y,by,cy)))
 if(x1<x0||y1<y0)continue
 let area=(by-cy)*(x-cx)+(cx-bx)*(y-cy);if(Math.abs(area)<.00001)continue
 let ia=1/area,step=this.motion?2:1
 for(let Y=y0;Y<=y1;Y+=step)for(let X=x0;X<=x1;X+=step){
 let l=((by-cy)*(X-cx)+(cx-bx)*(Y-cy))*ia,h=((cy-y)*(X-cx)+(x-cx)*(Y-cy))*ia,d=1-l-h
 if(l<0||h<0||d<0||wire&&Math.min(l,h,d)>.095)continue
 let Z=l*v[A+2]+h*v[B+2]+d*v[C+2],pos=Y*W+X;if(Z<=zbuf[pos])continue
 let shade=l*v[A+3]+h*v[B+3]+d*v[C+3],red=plain.r*255,green=plain.g*255,blue=plain.b*255
 if(tex&&uv){
 let scale=m.map.repeat.x,U=(uv.getX(A/4)*l+uv.getX(B/4)*h+uv.getX(C/4)*d)*scale,V=(uv.getY(A/4)*l+uv.getY(B/4)*h+uv.getY(C/4)*d)*scale
 let k=4*(Math.floor((U-Math.floor(U))*tex.n)+tex.n*Math.floor((V-Math.floor(V))*tex.n))
 if(tex.data[k+3]<45)continue
 red=tex.data[k];green=tex.data[k+1];blue=tex.data[k+2]
 }else if(m.vertexColors&&color){red=color.getX(A/4)*255;green=color.getY(A/4)*255;blue=color.getZ(A/4)*255}
 if(alpha<.35&&(X+Y)%4!==0)continue
 let add=hi?56:10
 let packed=0xff000000|Math.min(255,red*shade+add+(m.emissive?.r||0)*m.emissiveIntensity*64||red*shade)|Math.min(255,green*shade+add+(hi?60:0))<<8|Math.min(255,blue*shade+9)<<16
 zbuf[pos]=Z;pix[pos]=packed
 if(step===2)pix[pos+1]=pix[pos+W]=pix[pos+W+1]=packed
 }
 }
 }
 overlay.call(this,c)
}
}
function overlay(c){
ctx.putImageData(buf,0,0)
ctx.save();ctx.globalCompositeOperation='destination-over'
if(!this.isolated){
let grad=ctx.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'#000a');grad.addColorStop(1,'#0000')
ctx.save();ctx.translate(W*.49,H*.69);ctx.scale(W*.32,H*.104);ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
let grad=ctx.createRadialGradient(W/2,H/2,1,W/2,H/2,W*.7)
grad.addColorStop(0,this.mode===1?'#134775':this.mode===6?'#151d30':'#'+this.bg);grad.addColorStop(1,'#080c11')
ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);ctx.restore()
for(let group of [this.wind,this.dims]){
 if(!group?.visible)continue
 ctx.save();ctx.strokeStyle='#c4fa49';ctx.lineWidth=1.35
 if(group===this.wind){ctx.setLineDash([19,12]);ctx.lineDashOffset=-this.clock*100}
 group.traverse(o=>{
 if(!o.isLine)return
 let a=o.geometry.attributes.position,p=V3()
 ctx.strokeStyle='#'+o.material.color.getHexString();ctx.beginPath()
 for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);ctx.lineTo((1+p.x)*W/2,(1-p.y)*H/2)}
 ctx.stroke()})
 ctx.restore()
}
function V3(){return new T.Vector3()}
}
}