// Nudges a draft layout until it closes with sensible solve straights and clearance:
// node tools/fit-layout.mjs <trackId> <targetLengthM> [iterations]
import {TRACKS} from '../src/tracks.js'
import {buildLayout} from '../src/layout.js'
const def = TRACKS.find(t => t.id === process.argv[2]), target = +process.argv[3], iters = +(process.argv[4] || 20000)
let seed = 7; const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
const fixedStart = 0 // the pit straight keeps its length and heading
function score(segs) {
  let L
  try { L = buildLayout(segs, 10) } catch (e) {
    // closing lengths out of range: still score how far off they are
    const m = /straights: (-?[\d.]+), (-?[\d.]+)/.exec(e.message); if (!m) return 1e9
    return 1e5 + Object.values([+m[1], +m[2]]).reduce((a, l) => a + Math.max(0, 140 - l) + Math.max(0, l - 650), 0) * 10
  }
  const P = L.points, ls = Object.values(L.lengths)
  let pen = ls.reduce((a, l) => a + Math.max(0, 140 - l) * 20 + Math.max(0, l - 650) * 5, 0)
  let worst = 1e9
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    let ds = Math.abs(L.distance[i] - L.distance[j]); ds = Math.min(ds, L.length - ds)
    if (ds < 150) continue
    const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (d < worst) worst = d
  }
  pen += Math.max(0, 70 - worst) * 60
  pen += Math.abs(L.length - target) * .5
  return pen
}
const base = def.segments.map(s => ({...s}))
let cur = base.map(s => ({...s})), cs = score(cur)
const arcs = cur.map((s, i) => s.arc ? i : -1).filter(i => i >= 0)
for (let it = 0; it < iters && cs > 0; it++) {
  const nxt = cur.map(s => ({...s}))
  const k = 1 + (rnd() * (nxt.length - 1) | 0), s = nxt[k], b = base[k]
  if (s.arc) {
    if (rnd() < .5) s.r = Math.round(Math.min(b.r * 1.25, Math.max(b.r * .8, s.r + (rnd() - .5) * 8)))
    else {
      // move angle between two arcs of the same sign so the total stays 360
      const j = arcs[rnd() * arcs.length | 0]; if (j === k) continue
      const d = Math.round((rnd() - .5) * 10); const o = nxt[j]
      if (Math.sign(s.arc + d) !== Math.sign(b.arc) || Math.sign(o.arc - d) !== Math.sign(base[j].arc)) continue
      if (Math.abs(s.arc + d - b.arc) > 25 || Math.abs(o.arc - d - base[j].arc) > 25) continue
      s.arc += d; o.arc -= d
    }
  } else if (s.len && k !== fixedStart) s.len = Math.round(Math.min(b.len * 1.6, Math.max(b.len * .6, s.len + (rnd() - .5) * 40)))
  const ns = score(nxt)
  if (ns <= cs) { cur = nxt; cs = ns }
}
const L = buildLayout(cur, 10)
console.log('score', cs.toFixed(1), 'length', L.length.toFixed(0), 'solved', Object.values(L.lengths).map(v => v.toFixed(0)))
console.log(JSON.stringify(cur.map(s => Object.fromEntries(Object.entries(s).filter(([k]) => k !== 'name').concat([['name', s.name]])))))
// --write: put the fitted segments back into src/tracks.js
if (process.argv.includes('--write')) {
  const fs = await import('fs')
  const file = new URL('../src/tracks.js', import.meta.url)
  let src = fs.readFileSync(file, 'utf8')
  const at = src.indexOf(`id: '${def.id}'`), a = src.indexOf('segments: [', at), b = src.indexOf('\n    ],', a)
  const q = n => n.includes("'") ? JSON.stringify(n) : `'${n}'`
  const line = s => '      {' + [`name: ${q(s.name)}`, s.solve ? 'solve: true' : s.arc ? `arc: ${s.arc}, r: ${s.r}` : `len: ${s.len}`, s.z !== undefined ? `z: ${s.z}` : null].filter(Boolean).join(', ') + '},'
  src = src.slice(0, a) + 'segments: [\n' + cur.map(line).join('\n') + src.slice(b)
  fs.writeFileSync(file, src)
  console.log('wrote', def.id)
}
