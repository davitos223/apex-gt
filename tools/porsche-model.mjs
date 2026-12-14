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
// The export lost every untextured material's colour (all plain 0.8 grey, which renders white).
// Restore them by name: [colour, roughness, metalness]
const COLOURS = [
  [/^EXT_RIM/, [.035, .035, .04], .35, .7],             // satin black centre-lock rims
  [/Mechanics|CHASSIS_KEVLAR|INT_Carbon|INT_CARBON|Steer_Carbon/, [.025, .025, .028], .45, .2],   // carbon: splitter, diffuser, wing
  [/RADIATOR/, [.05, .05, .05], .6, .4],
  [/EXALTS/, [.32, .27, .22], .35, .9],                  // heat-tinted exhaust
  [/TAMP_FUEL|CALIPER/, [.02, .02, .02], .4, .3],
  [/METAL_PARTS/, [.45, .45, .47], .35, .9],
  [/SEAT_ALCANTARA|SPARCO|FOAM|BORRACHA|PLASTIC|DASH_PANEL|ELECTRONICS(_\d)?$|CABLES|MANG|Racelogic|SAS|Occlusion|WorldGrid|STEER_PLASTIC/, [.03, .03, .032], .8, 0],
]
for (const m of doc.getRoot().listMaterials()) {
  if (m.getBaseColorTexture()) continue
  const hit = COLOURS.find(([re]) => re.test(m.getName()))
  if (hit) m.setBaseColorFactor([...hit[1], 1]).setRoughnessFactor(hit[2]).setMetallicFactor(hit[3])
  else if (!/Carpaint/.test(m.getName())) console.log('uncoloured', m.getName())
}
await doc.transform(prune())
await io.write('porsche-src/p1.glb', doc)
