// Shared loader for the car models (meshopt geometry + WebP textures).
export const MODEL_VERSION="2026-12-14b"
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
export async function loadCar(file='car.glb',onProgress){
 if(typeof file==='function'){onProgress=file;file='car.glb'}
 // version tag so a rebuilt model is never served from an old cache
 const res=await fetch(file+"?v="+MODEL_VERSION)
 if(!res.ok)throw Error('Model unavailable')
 const total=Number(res.headers.get('content-length'))||(file==='car.glb'?9.1e6:4.6e6)
 const reader=res.body.getReader(),chunks=[]
 let got=0
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  chunks.push(value);got+=value.length
  onProgress?.(Math.min(1,got/total))
 }
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 return loader.parseAsync(await new Blob(chunks).arrayBuffer(),'')
}
