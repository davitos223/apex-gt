import * as T from 'three'
import {N,offset,at,level,step,wrap} from './handling.js'
export function ground(scene,assets){
 const {tarmac,grass,gravel,curb}=assets
 const mat=(color,map)=>new T.MeshStandardMaterial({color,map:map||null,side:T.DoubleSide,roughness:.92})
 function mesh(geo,m,name){
  geo.computeVertexNormals()
  const o=new T.Mesh(geo,m);o.name=name;o.receiveShadow=true;scene.add(o);return o
 }
 function strip(name,section,m,repeat=8,start=0,end=N){
  let pos=[],uv=[],idx=[],n=section.length
  for(let i=start;i<=end;i++){
   for(let j=0;j<n;j++){
    const [w,h]=section[j],[x,y]=offset(i,w),k=pos.length/3
    pos.push(x,level(x,y)+h,-y);uv.push(j/(n-1),i*step/repeat)
    if(i>start&&j)idx.push(k-n-1,k-n,k,k-n-1,k,k-1)
   }
  }
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
  return mesh(geo,m,name)
 }
 strip('Glenmore • racing surface',Array.from({length:9},(_,i)=>[-7+1.75*i,.02]),mat(0xffffff,tarmac),14)
 let paint=mat(0xfaf9e9),steel=mat(0x9ea9ac),stone=mat(0xc5c0ad),edge=mat(0xffffff,curb),sand=mat(0xffffff,gravel),green=mat(0xffffff,grass)
 for(let a of [-1,1]){
  let s=(name,pts,m,rep,lo,hi)=>strip(name,pts.map(([w,h])=>[w*a,h]),m,rep,lo,hi)
  s('Edge paint',[[6.68,.037],[6.88,.037]],paint)
  s('Kerb',[[6.94,.022],[7.24,.072],[7.85,.098],[7.93,.01]],edge,step*2)
  s('Apron',[[7,.004],[8,.005],[10,.005],[12,.005],[15.4,.005]],green,8)
  for(let [lo,hi] of [[121,210],[268,341],[356,458],[520,600],[756,918],[964,1022]])
   if(wrap(at(lo+36).h-at(lo).h)*a<0)s('Gravel trap',[[8,.019],[10,.019],[12,.019],[14.98,.019]],sand,7,lo,hi)
  s('Safety wall',[[15,-.09],[15,.86],[15.35,.86],[15.35,-.12]],stone)
  for(let h of [.16,.46,.74])s('Armco',[[14.99,h-.11],[14.9,h],[14.99,h+.11]],steel)
 }
 let hill=new T.PlaneGeometry(2000,2000,240,240);hill.rotateX(-Math.PI/2);hill.translate(260,0,-45)
 let v=hill.attributes.position
 for(let i=0;i<v.count;i++){let x=v.getX(i),y=-v.getZ(i),d=Math.hypot(x-260,y-45)
 v.setY(i,level(x,y)-.22+Math.max(0,d-455)*(.29+.13*Math.cos(x*.033)+.08*Math.sin(y*.055)))}
 let turf=grass.clone();turf.repeat.set(143,143);turf.needsUpdate=true
 mesh(hill,mat(0xffffff,turf),'Valley')
 return {mesh,mat,strip}
}
