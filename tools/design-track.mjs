// Checks a circuit layout and draws a sketch: node tools/design-track.mjs <trackId> [out.svg]
import fs from 'fs'
import {TRACKS} from '../src/tracks.js'
import {buildLayout} from '../src/layout.js'
import * as Hd from '../src/handling.js'

const id = process.argv[2] || 'ridgeway'
const def = TRACKS.find(t => t.id === id)
let L
if (def.segments) L = buildLayout(def.segments)
else {
  // traced outline: sample the built road instead
  Hd.setTrack(def)
  const zs = Hd.road.map(p => p.z)
  L = {points: Hd.road.map(p => [p.x, p.y]), distance: Hd.road.map(p => p.s), length: Hd.length, lengths: {}, marks: [],
    elevation: s => zs[Math.floor(((s % Hd.length + Hd.length) % Hd.length) / Hd.step) % Hd.N]}
}
const P = L.points
console.log(def.name, 'length', L.length.toFixed(0), 'm, points', P.length, 'solved', Object.values(L.lengths).map(v => v.toFixed(1)))

// clearance: closest approach between parts of the track more than 120 m apart along the lap
let worst = 1e9, where = null
for (let i = 0; i < P.length; i += 2) for (let j = i + 1; j < P.length; j += 2) {
  let ds = Math.abs(L.distance[i] - L.distance[j]); ds = Math.min(ds, L.length - ds)
  if (ds < 120) continue
  const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1])
  if (d < worst) { worst = d; where = [Math.round(L.distance[i]), Math.round(L.distance[j])] }
}
console.log('closest approach between separate sections:', worst.toFixed(1), 'm at s =', where)
let maxGrade = 0
for (let s = 0; s < L.length; s += 5) maxGrade = Math.max(maxGrade, Math.abs(L.elevation(s + 2.5) - L.elevation(s - 2.5)) / 5)
console.log('max grade', (maxGrade * 100).toFixed(1) + '%', 'elevation range', Math.min(...P.map((_, i) => L.elevation(L.distance[i]))).toFixed(1), Math.max(...P.map((_, i) => L.elevation(L.distance[i]))).toFixed(1))
for (const m of L.marks) console.log(' ', m.name.padEnd(24), Math.round(m.start), '-', Math.round(m.end))

const xs = P.map(p => p[0]), ys = P.map(p => p[1])
const minX = Math.min(...xs) - 120, maxX = Math.max(...xs) + 120, minY = Math.min(...ys) - 120, maxY = Math.max(...ys) + 120
const W = maxX - minX, H = maxY - minY, X = x => x - minX, Y = y => maxY - y
const path = 'M' + P.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('L') + 'Z'
const zs0 = P.map((_, i) => L.elevation(L.distance[i])), zmin = Math.min(...zs0), zmax = Math.max(...zs0) + 1e-6
let elev = ''
for (let i = 0; i < P.length - 1; i += 1) {
  const t = (L.elevation(L.distance[i]) - zmin) / (zmax - zmin)
  elev += `<line x1="${X(P[i][0])}" y1="${Y(P[i][1])}" x2="${X(P[i + 1][0])}" y2="${Y(P[i + 1][1])}" stroke="hsl(${200 - t * 200},80%,55%)" stroke-width="7" stroke-linecap="round"/>`
}
let labels = ''
def.corners?.forEach(c => {
  const m = L.marks.find(m => m.name === c.seg); if (!m && c.at === undefined) return
  const s = m ? (m.start + m.end) / 2 : c.at * L.length, i = Math.max(0, L.distance.findIndex(d => d >= s))
  const [x, y] = P[i]
  labels += `<circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="#d8ff52"/><text x="${X(x) + (c.dx || 14)}" y="${Y(y) + (c.dy || 4)}" class="c">${c.n}. ${c.name}</text><text x="${X(x) + (c.dx || 14)}" y="${Y(y) + (c.dy || 4) + 17}" class="i">${c.after}</text>`
})
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H + 90}" width="100%" style="max-height:100vh">
<style>.c{font:italic 900 17px Arial;fill:#fff}.i{font:13px Arial;fill:#9fb0b8}.t{font:italic 900 40px Arial;fill:#fff}.s{font:14px monospace;fill:#d8ff52}</style>
<rect width="100%" height="100%" fill="#0e1619"/>
<text x="30" y="52" class="t">${def.name.toUpperCase()}</text><text x="32" y="78" class="s">${(L.length / 1000).toFixed(2)} KM · ${def.corners?.length || 0} CORNERS · ${(def.segments ? def.segments.reduce((a, g) => a + (g.arc || 0), 0) > 0 : Hd.corners.reduce((a, c) => a + c.sign, 0) > 0) ? 'CLOCKWISE' : 'ANTICLOCKWISE'} · colour = elevation (blue low, red high)</text>
<g transform="translate(0,90)"><path d="${path}" fill="none" stroke="#000" stroke-width="16" stroke-linejoin="round"/>${elev}
<line x1="${X(-12)}" y1="${Y(0)}" x2="${X(12)}" y2="${Y(0)}" stroke="#fff" stroke-width="5"/>
<path d="M${X(20)},${Y(10)} l0,-40 l-6,10 m6,-10 l6,10" stroke="#fff" stroke-width="2.5" fill="none"/>
${labels}</g></svg>`
fs.writeFileSync(process.argv[3] || 'track-sketch.svg', svg)
