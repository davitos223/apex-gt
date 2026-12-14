// Builds public/gt3r.glb from the Porsche 911 GT3 R download (porsche-src/, not committed):
// drops the motion-blur rims and belts, links the livery (textures/decals.png, supplied separately
// from the .glb) to the paint on UV set 0, then: npm run porsche-model (resize, webp, meshopt).
import {NodeIO} from '@gltf-transform/core'
import {prune} from '@gltf-transform/functions'
import fs from 'fs'
const io = new NodeIO(), doc = await io.read('porsche-src/source/porsche_992_gt3_r.glb')
for (const node of doc.getRoot().listNodes()) if (/^(RIM_BLUR_|CINTURE_ON|WIPER)/.test(node.getName())) node.dispose()
const livery = doc.createTexture('livery').setImage(fs.readFileSync('porsche-src/livery-2k.png')).setMimeType('image/png')
for (const m of doc.getRoot().listMaterials()) if (/Carpaint/.test(m.getName())) {
  m.setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(livery).setRoughnessFactor(.32).setMetallicFactor(.15)
  m.getBaseColorTextureInfo().setTexCoord(0)
}
await doc.transform(prune())
await io.write('porsche-src/p1.glb', doc)
