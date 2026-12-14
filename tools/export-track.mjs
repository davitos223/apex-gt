// Writes the centreline, corners and a coarse height grid for Blender: node tools/export-track.mjs ridgeway
import fs from 'fs'
import * as H from '../src/handling.js'
import {TRACKS} from '../src/tracks.js'
const def = TRACKS.find(t => t.id === (process.argv[2] || 'ridgeway'))
H.setTrack(def, false)
const cell = 8, pad = 420
const gx0 = Math.floor(H.bounds.x0 - pad), gy0 = Math.floor(H.bounds.y0 - pad)
const nx = Math.ceil((H.bounds.x1 - H.bounds.x0 + 2 * pad) / cell), ny = Math.ceil((H.bounds.y1 - H.bounds.y0 + 2 * pad) / cell)
const heights = []
for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) heights.push(+H.level(gx0 + i * cell, gy0 + j * cell).toFixed(2))
const named = (def.corners || []).map(c => { const m = def._layout.marks.find(m => m.name === c.seg); return {...c, s: (m.start + m.end) / 2} })
const out = {
  id: def.id, name: def.name, length: H.length, step: H.step,
  road: H.road.map(p => [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +p.h.toFixed(4), +p.k.toFixed(5)]),
  corners: H.corners.map(c => ({sign: c.sign, start: c.start, end: c.end, apex: c.apex, radius: +c.radius.toFixed(1)})),
  named: named.map(c => ({...c, i: Math.round(c.s / H.step) % H.N})),
  grid: {x0: gx0, y0: gy0, cell, nx, ny, heights},
}
fs.writeFileSync(`tools/${def.id}-track.json`, JSON.stringify(out))
console.log('wrote', `tools/${def.id}-track.json`, H.N, 'points', nx * ny, 'heights')
