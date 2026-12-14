import {CatmullRomCurve3,Vector3} from 'three'
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const curve=new CatmullRomCurve3([[0,0],[0,115],[0,185],[6,275],[58,333],[185,340],[261,300],[276,226],[236,158],[245,86],[304,55],[419,85],[508,59],[549,-28],[520,-140],[410,-221],[311,-246],[250,-202],[219,-112],[156,-92],[96,-141],[75,-231],[28,-233],[0,-174],[0,-95]].map(([x,y])=>new Vector3(x,y,0)),true)
curve.arcLengthDivisions=4000
export const length=curve.getLength(),N=Math.round(length/2),step=length/N
export const road=Array.from({length:N},(_,i)=>{
 const {x,y}=curve.getPointAt(i/N),v=curve.getTangentAt(i/N)
 return {x,y,dx:v.x,dy:v.y,h:Math.atan2(v.x,v.y)}
})
export const at=i=>road[(i%N+N)%N]
export const offset=(i,w)=>{let a=at(i);return [a.x+a.dy*w,a.y-a.dx*w]}
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const gearMax=[0,95,134,173,212,253,295],G=9.81,m=1340
export function spawn(i=N-9){
 let a=at(i)
 return {x:a.x,y:a.y,h:a.h,u:0,v:0,r:0,ax:0,ay:0,side:0,i,steer:0,gas:0,brake:0,gear:1,rpm:1300,load:0,boost:0,cut:0,blip:0,abs:false,tc:false,auto:true,clock:0,lap:0,gate:0,invalid:false,spin:0,impact:0}
}
export function shift(p,d){
 let g=p.gear+d
 if(p.cut>0||g<1||g>6||p.u*3.6>gearMax[g]*.998)return
 p.gear=g;p.cut=d>0?.085:.102;p.blip=d<0?.145:0
}
export function tick(p,input,dt,finish){
 const {u,v,r}=p,speed=Math.hypot(u,v),off=Math.abs(p.side)>7.55,kerb=Math.abs(p.side)>6.7&&!off
 const follow=(a,b,k)=>a+(b-a)*(1-Math.exp(-dt*k))
 p.impact=Math.max(0,p.impact-dt);p.cut=Math.max(0,p.cut-dt);p.blip=Math.max(0,p.blip-dt)
 p.gas=follow(p.gas,input.gas,input.gas>p.gas?6:14);p.brake=follow(p.brake,input.brake,input.brake>p.brake?12:9)
 let maxSteer=Math.min(.52,.016+53/(u*u+87))
 let target=maxSteer*input.steer
 p.steer=follow(p.steer,target,input.steer===0||target*p.steer<0?13:6.5)
 if(p.auto){if(p.rpm>7630&&p.gas>.4)shift(p,1);else if(p.rpm<4050&&p.gear>1)shift(p,-1)}
 p.rpm=follow(p.rpm,Math.min(8000,Math.max(1300+p.gas*1650,u*3.6/gearMax[p.gear]*8000)+(p.blip?370:0)),19)
 p.load=p.cut||p.brake>.09||p.rpm>=7995?0:p.gas
 p.boost=follow(p.boost,p.load*Math.min(1,p.rpm/4300),5)
 // Bicycle model. Axle normal loads include longitudinal transfer and speed-dependent aero.
 let mu=off?.64:kerb?1.13:1.39,down=2.4*u*u
 let transfer=clamp(m*p.ax*.30/2.73,-2900,2900)
 let F=mu*(.465*m*G-transfer+.43*down),R=mu*(.535*m*G+transfer+.57*down)
 let af=p.steer-Math.atan2(v+1.46*r,Math.max(u,5)),ar=-Math.atan2(v-1.27*r,Math.max(u,5))
 let fy=F*Math.tanh(af*12),ry=R*Math.tanh(ar*14)
 let drive=p.load*Math.min(1270000/gearMax[p.gear],395000/Math.max(1,u))*(.74+.26*p.boost)
 let brake=p.brake*23600
 let front=-brake*.605,rear=drive-brake*.395-(1-p.load)*Math.min(u*100,1050)
 p.abs=brake>10&&u>1&&(-front>F||-rear>R)
 let cap=Math.sqrt(Math.max(0,R*R-.86*ry*ry))
 p.tc=rear>cap&&drive>0
 rear=clamp(rear,-Math.sqrt(Math.max(0,.92*R*R-.83*ry*ry)),cap);front=Math.max(-F*.98,front)
 // Combined slip. Braking and acceleration use some of the grip needed for cornering.
 fy*=Math.sqrt(1-(front/F)**2);ry*=Math.sqrt(Math.max(0,1-(rear/R)**2))
 let lateral=fy*Math.cos(p.steer)+front*Math.sin(p.steer)
 let ax=(rear+front*Math.cos(p.steer)-fy*Math.sin(p.steer)-.79*u*u)/m-(off?1.9:.16)
 ax-=G*slope(p.x,p.y,p.h)*Math.min(u,1);let ay=(lateral+ry)/m
 p.ax=follow(p.ax,ax,12);p.ay=follow(p.ay,ay,10)
 p.u=Math.max(0,u+(ax+r*v)*dt);p.v=v+(ay-r*u)*dt
 p.r=r+(1.46*lateral-1.27*ry-1800*r)/1910*dt
 if(u<6){let k=1-u/6;p.r=follow(p.r,u*Math.tan(p.steer)/2.73,45*k);p.v=follow(p.v,p.r*1.27,45*k)}
 p.h+=p.r*dt;p.spin+=p.u*dt/.34
 p.x+=(p.u*Math.sin(p.h)+p.v*Math.cos(p.h))*dt;p.y+=(p.u*Math.cos(p.h)-p.v*Math.sin(p.h))*dt
 let prev=p.i,min=Infinity
 for(let j=prev-4;j<=prev+4;j++){let a=at(j),d=(p.x-a.x)**2+(p.y-a.y)**2;if(d<min){min=d;p.i=(j+N)%N}}
 let a=at(p.i);p.side=(p.x-a.x)*a.dy-(p.y-a.y)*a.dx
 if(p.lap)p.clock+=dt
 if(Math.abs(p.side)>8.2)p.invalid=true
 if(Math.abs(p.side)>13.75){
 let push=p.side-Math.sign(p.side)*13.55
 p.x-=a.dy*push;p.y+=a.dx*push;p.v=0;p.u*=.53;p.r*=.3;p.h=a.h+wrap(p.h-a.h)*.4;p.impact=.5
 }
 if(p.i>prev&&p.i-prev<5&&p.i>=N*(p.gate+1)/4&&p.gate<3)p.gate++
 if(prev>N-5&&p.i<5&&Math.abs(wrap(p.h-a.h))<1.5){
 if(p.gate===3&&p.lap)finish?.(p.clock,p.invalid)
 if(!p.lap||p.gate===3){p.clock=0;p.lap++;p.gate=0;p.invalid=false}
 }
}
export function level(x,y){
 return 8*Math.sin(x/143)*Math.cos(y/162)+5*Math.sin(y/115)+1.4*Math.sin((x+y)/86)
}
export function slope(x,y,h){
 const dx=Math.sin(h),dy=Math.cos(h)
 return (level(x+dx,y+dy)-level(x-dx,y-dy))*.5
}
export function advice(p){
 if(p.u<15)return ''
 let warning=0,sign=0
 for(let j=2;j<110;j+=4){
 let k=wrap(at(p.i+j+7).h-at(p.i+j-7).h)/(step*14)
 let reach=(p.u*p.u-8.6/Math.max(.0001,Math.abs(k)))/19+p.u*.48
 if(reach>j*step&&reach-j*step>warning){warning=reach-j*step;sign=Math.sign(k)}
 }
 return warning>0?(sign>0?'Brake · Right turn':'Brake · Left turn'):''
}
