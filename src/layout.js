// Turtle-style circuit builder: a circuit is a list of straights and arcs.
// Two straights are marked `solve` and get the lengths that close the loop exactly.
// Coordinates: x east, y north, heading 0 = north, positive turn = right (clockwise).

const rad = d => d * Math.PI / 180

function walk(segs, lengths, spacing) {
  let x = 0, y = 0, h = 0, s = 0
  const pts = [], marks = []
  const push = () => pts.push([x, y, s])
  push()
  segs.forEach((g, k) => {
    marks.push({name: g.name, start: s})
    if (g.arc) {
      const ang = rad(g.arc), len = Math.abs(ang) * g.r, n = Math.max(1, Math.ceil(len / spacing))
      for (let i = 0; i < n; i++) {
        const dh = ang / n, l = len / n
        // chord step along the arc
        x += Math.sin(h + dh / 2) * 2 * g.r * Math.sin(Math.abs(dh) / 2)
        y += Math.cos(h + dh / 2) * 2 * g.r * Math.sin(Math.abs(dh) / 2)
        h += dh; s += l; push()
      }
    } else {
      const len = lengths[k] ?? g.len, n = Math.max(1, Math.ceil(len / spacing))
      for (let i = 0; i < n; i++) { x += Math.sin(h) * len / n; y += Math.cos(h) * len / n; s += len / n; push() }
    }
    marks[marks.length - 1].end = s
    marks[marks.length - 1].z = g.z
  })
  return {pts, marks, end: [x, y], heading: h}
}

export function buildLayout(segs, spacing = 6) {
  const solve = segs.map((g, i) => g.solve ? i : -1).filter(i => i >= 0)
  const total = segs.reduce((a, g) => a + (g.arc || 0), 0)
  if (Math.abs(total - 360) > 1e-6) throw Error('Layout turns sum to ' + total + ', expected 360')
  // closing error is linear in the two free lengths: solve the 2x2 system
  const base = {}; solve.forEach(i => base[i] = 0)
  const e0 = walk(segs, base, 50).end
  const dir = i => { let h = 0; for (let k = 0; k < i; k++) h += rad(segs[k].arc || 0); return [Math.sin(h), Math.cos(h)] }
  const [a, b] = solve.map(dir)
  const det = a[0] * b[1] - a[1] * b[0]
  const la = (-e0[0] * b[1] + e0[1] * b[0]) / det, lb = (-a[0] * e0[1] + a[1] * e0[0]) / det
  const lengths = {[solve[0]]: la, [solve[1]]: lb}
  if (la < 20 || lb < 20 || la > 5000 || lb > 5000) throw Error('Layout does not close with positive straights: ' + la.toFixed(1) + ', ' + lb.toFixed(1))
  const {pts, marks} = walk(segs, lengths, spacing)
  pts.pop() // last point duplicates the start
  const length = marks[marks.length - 1].end
  // elevation: keyed heights at segment ends, cosine-blended along distance
  const keys = [[0, segs[segs.length - 1].z ?? 0]]
  for (const m of marks) if (m.z !== undefined) keys.push([m.end, m.z])
  keys[keys.length - 1][0] = length
  const elevation = s => {
    s = ((s % length) + length) % length
    let i = 1
    while (i < keys.length - 1 && s > keys[i][0]) i++
    const [s0, z0] = keys[i - 1], [s1, z1] = keys[i], t = Math.min(1, Math.max(0, (s - s0) / (s1 - s0 || 1)))
    return z0 + (z1 - z0) * (1 - Math.cos(Math.PI * t)) / 2
  }
  return {points: pts.map(([x, y]) => [x, y]), distance: pts.map(p => p[2]), marks, length, elevation, lengths}
}
