// Shared loader for the Temerario GT3 model (meshopt geometry + WebP textures).
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
export async function loadCar(onProgress){
 const res=await fetch('car.glb')
 if(!res.ok)throw Error('Model unavailable')
 const total=Number(res.headers.get('content-length'))||9.1e6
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
