// Builds public/f296.glb from the Ferrari 296 GT3 download (ferrari-src/, not committed). The source
// has no part names, so parts are found by material and position: tyres mat_235, rims + centre-lock
// nuts mat_75 and discs mat_36 spin; calipers mat_232 and small brackets mat_236 ride on the upright;
// the flat motion-blur cards (mat_57) go. Wheel groups get the same names as the Porsche
// (WHEEL_/SUSP_ + GEO_TIRE_), the steering wheel becomes STEER_HR. Then: npm run ferrari-model.
import {NodeIO, getBounds} from '@gltf-transform/core'
import {prune, dedup} from '@gltf-transform/functions'
const io = new NodeIO(), doc = await io.read('ferrari-src/zip/source/ferrari_296_gt3.glb'), root = doc.getRoot()
const mat = n => n.getMesh()?.listPrimitives()[0]?.getMaterial()?.getName()
const centre = n => { const b = getBounds(n); return b.min.map((v, k) => (v + b.max[k]) / 2) }
let meshes = root.listNodes().filter(n => n.getMesh())
const parent = meshes[0].getParentNode()
// mat_57: flat motion-blur cards; mat_36: flat grey 'spinning wheel' discs that cover the real spoked rims
for (const n of meshes.filter(n => ['mat_57', 'mat_36'].includes(mat(n)))) n.dispose()
meshes = root.listNodes().filter(n => n.getMesh())
const tyres = meshes.filter(n => mat(n) === 'mat_235').map(n => ({n, c: centre(n)}))
const lamp = centre(meshes.find(n => mat(n) === 'AR3DMat_PBR_Light_Cool_White'))
const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[2] - b[2]) ** 2
// axles: the closest pairs of tyres; the front pair is the one nearer the headlights
const pairs = []; const left = [...tyres]
while (left.length) { const a = left.shift(); left.sort((p, q) => d2(a.c, p.c) - d2(a.c, q.c)); pairs.push([a, left.shift()]) }
const mid = p => p[0].c.map((v, k) => (v + p[1].c[k]) / 2)
pairs.sort((p, q) => d2(mid(p), lamp) - d2(mid(q), lamp))
const fm = mid(pairs[0]), rm = mid(pairs[1]), fwd = [fm[0] - rm[0], fm[2] - rm[2]], L = [fwd[1], -fwd[0]]
const corners = []
for (const [k, pair] of pairs.entries()) for (const t of pair) {
  const m = k ? rm : fm, isLeft = (t.c[0] - m[0]) * L[0] + (t.c[2] - m[2]) * L[1] > 0
  corners.push({tag: (isLeft ? 'L' : 'R') + (k ? 'R' : 'F'), c: t.c, tyre: t.n})
}
const group = name => { const g = doc.createNode(name); parent.addChild(g); return g }
for (const cn of corners) { cn.wheel = group('WHEEL_' + cn.tag); cn.susp = group('SUSP_' + cn.tag); cn.tyre.setName('GEO_TIRE_' + cn.tag) }
const nearest = c => corners.reduce((a, b) => d2(c, a.c) < d2(c, b.c) ? a : b)
for (const n of meshes) {
  if (!n.getMesh()) continue
  const m = mat(n), c = centre(n)
  if (['mat_235', 'mat_75'].includes(m)) { const cn = nearest(c); if (d2(c, cn.c) < .25) { parent.removeChild(n); cn.wheel.addChild(n) } }
  else if (['mat_232', 'mat_236'].includes(m)) { const cn = nearest(c); if (d2(c, cn.c) < .25) { parent.removeChild(n); cn.susp.addChild(n) } }
  else if (m === 'mat_225') n.setName('STEER_HR')
}
// materials: the livery body a touch glossy, tail lamps emissive-ready, glass tinted
for (const m of root.listMaterials()) {
  const name = m.getName()
  if (name === 'mat_220') m.setRoughnessFactor(.38).setMetallicFactor(0)            // livery: silver-white, not metal
  if (name === 'mat_75') m.setBaseColorFactor([.22, .22, .23, 1]).setRoughnessFactor(.35).setMetallicFactor(.6)   // graphite rims
  if (/^(Light_grey_metallic_plastic|Plastic_grey_material)$/.test(name)) m.setMetallicFactor(.2)
  if (name === 'mat_50') m.setName('Emissive_Light_Rear')
  if (name === 'mat_226') m.setName('SEAT_ALCANTARA')
}
await doc.transform(prune(), dedup())
await io.write('ferrari-src/f1.glb', doc)
console.log('corners', corners.map(c => c.tag + ':' + c.c.map(v => v.toFixed(2))).join(' '))
