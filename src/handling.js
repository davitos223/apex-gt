import {shaftRPM, redline, car as CAR, setCar as pickCar, CARS, tractiveForce, brakeAxle, kerbHeight, suspension, slipCurve} from './dynamics.js'
import {CatmullRomCurve3, Vector3} from 'three'
import {buildLayout, elevationFromKeys} from './layout.js'

export const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const G = 9.81, m = 1340
// Run-off: grip, plus rolling drag that grows with speed (deep gravel bites hard at 150 km/h but
// lets a car crawl back out on the throttle, as in real traps and in sims)
const GRIP = [.66, .5, 1.12, 0, 0, 1.1]
const DRAG = [u => .35 + .0011 * u * u, u => .7 + .0034 * u * u, () => .25, 0, 0, () => .25]

// Tyre lateral force: Pacejka magic formula. Rises linearly with slip angle, peaks around 7-9 degrees,
// then falls away gently, so overdriving the front scrubs speed and the rear lets go progressively.
const PAC_C = 1.45, PAC_E = .12
const GRIP_F = 1.19, GRIP_R = 1.24   // rear 4% ahead: stable under power and on lift without locking in understeer
const magic = (alpha, Fz, stiffness) => {
  const B = stiffness / (PAC_C * Fz), x = B * alpha
  return Fz * Math.sin(PAC_C * Math.atan(x - PAC_E * (x - Math.atan(x))))
}

// ---------------------------------------------------------------------------
// Track state. These are live ES-module bindings: importers see the active track.
export let track = null, reversed = false
export let road = [], N = 0, length = 0, step = 2
export let corners = [], sectors = [0, 0, 0], bounds = null
export let profile = null        // reference speed (m/s) per road index, for hints and flying starts
export let level = () => 0       // ground height at world (x, y)

export const at = i => road[(i % N + N) % N]
export const offset = (i, w) => { const a = at(i); return [a.x + a.dy * w, a.y - a.dx * w] }

// Original Glenmore terrain, kept analytic so the circuit drives exactly as before.
const rolling = (x, y) => 8*Math.sin(x/143)*Math.cos(y/162) + 5*Math.sin(y/115) + 1.4*Math.sin((x+y)/86)

export function setTrack(def, rev = false) {
  track = def; reversed = rev
  let pts, elevAt = null
  if (def.segments) {
    const L = buildLayout(def.segments)
    def._layout = L
    pts = L.points
    if (rev) pts = [pts[0], ...pts.slice(1).reverse()]
    // elevation by distance in the driving direction
    elevAt = rev ? s => L.elevation(L.length - s) : s => L.elevation(s)
  } else {
    pts = def.points
    if (rev) pts = [pts[0], ...pts.slice(1).reverse()]
  }
  const curve = new CatmullRomCurve3(pts.map(([x, y]) => new Vector3(x, y, 0)), true, 'centripetal')
  curve.arcLengthDivisions = Math.max(4000, Math.round(pts.length * 8))
  length = curve.getLength(); N = Math.round(length / 2); step = length / N
  road = Array.from({length: N}, (_, i) => {
    const {x, y} = curve.getPointAt(i / N), v = curve.getTangentAt(i / N)
    return {x, y, dx: v.x, dy: v.y, h: Math.atan2(v.x, v.y), s: i * step}
  })
  // curvature (1/m, + = right), smoothed
  for (let i = 0; i < N; i++) road[i].k = wrap(at(i + 4).h - at(i - 4).h) / (step * 8)
  bounds = road.reduce((b, p) => ({x0: Math.min(b.x0, p.x), x1: Math.max(b.x1, p.x), y0: Math.min(b.y0, p.y), y1: Math.max(b.y1, p.y)}), {x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9})
  bounds.cx = (bounds.x0 + bounds.x1) / 2; bounds.cy = (bounds.y0 + bounds.y1) / 2
  bounds.r = Math.hypot(bounds.x1 - bounds.x0, bounds.y1 - bounds.y0) / 2

  // traced outlines carry elevation keys as fractions of the lap: [[0, z], [0.12, z], ...]
  if (!elevAt && def.elev) {
    const keys = def.elev.map(([f, z]) => [f * length, z]); if (keys[0][0] > 0) keys.unshift([0, def.elev.at(-1)[1]]); keys.push([length, keys[0][1]])
    const E = elevationFromKeys(keys, length)
    elevAt = rev ? s => E(length - s) : E
  }
  findCorners(); assignSurfaces()
  if (elevAt) level = heightField(i => elevAt(road[i].s))
  else level = rolling
  for (let i = 0; i < N; i++) road[i].z = level(road[i].x, road[i].y)
  // vertical curvature (1/m, + = compression) for load transfer over crests and dips
  for (let i = 0; i < N; i++) {
    let kv = 0
    for (let j = -5; j <= 5; j++) kv += (at(i + j + 5).z - 2 * at(i + j).z + at(i + j - 5).z) / (25 * step * step)
    road[i].kv = clamp(kv / 11, -.012, .012)
  }
  sectors = [0, Math.round(N / 3), Math.round(2 * N / 3)]
  buildProfile()
}

// Track edges. Each road point carries, per side (0 left, 1 right): a kerb flag (+ sausage), the run-off
// surface out to `band`, a second surface out to the wall, and the wall distance from the centreline.
// Circuits describe them in `edges` (tracks.js): defaults for straights and slow/medium/fast corners,
// plus named turns. Outside run-off extends past the corner exit, where cars actually go off.
export const GRASS = 0, GRAVEL = 1, TARMAC = 2, ASPHALT = 5
const SURF = {grass: GRASS, gravel: GRAVEL, tarmac: TARMAC, asphalt: ASPHALT}
export const ROAD_EDGE = 6.94
export let kerbW = 1, wallAt = (i, side) => at(i).wall[side]
const STYLE = {straight: 'grass 15', slow: 'grass 9 gravel 15', medium: 'tarmac 15', fast: 'grass 15'}
function parseEdge(spec) {
  const t = String(spec).trim().split(/\s+/), bands = []
  for (let k = 0; k < t.length; k += 2) bands.push([SURF[t[k]] ?? GRASS, +t[k + 1]])
  const [a, b = a] = bands
  return {run: a[0], band: Math.min(a[1], b[1]), run2: b[0], wall: Math.max(10, b[1])}
}
function namedTurnPositions() {
  const out = []
  for (const t of track.corners || []) {
    let f = t.at
    if (f === undefined && t.seg && track._layout) {
      const L = track._layout, m = L.marks.findIndex(k => k.name === t.seg); if (m < 0) continue
      const a = L.marks[m].start, b = L.marks[m + 1]?.start ?? L.length; f = (a + b) / 2 / L.length
    }
    if (f === undefined) continue
    out.push({n: t.n, i: Math.round((reversed ? 1 - f : f) * N) % N})
  }
  return out
}
function assignSurfaces() {
  const E = track.edges || {}, st = {...STYLE, ...E}
  kerbW = E.kerb || 1
  const base = parseEdge(st.straight)
  const tgt = road.map(() => [{...base}, {...base}])
  for (const p of road) { p.kerb = [0, 0]; p.sausage = [0, 0] }
  const named = namedTurnPositions(), dist = (a, b) => Math.min((a - b + N) % N, (b - a + N) % N)
  const put = (i, side, e) => { const c = tgt[(i % N + N) % N][side]; if (e.wall >= c.wall || c.wall === base.wall) Object.assign(c, e) }
  for (const c of corners) {
    const len = (c.end - c.start + N) % N, outside = c.sign > 0 ? 0 : 1, inside = 1 - outside
    const turn = named.filter(t => (t.i - c.start + N) % N <= len || dist(t.i, c.apex) * step < (E.turns?.[t.n]?.span ?? 60)).map(t => E.turns?.[t.n]).find(Boolean) || {}
    const cls = c.radius < 70 ? 'slow' : c.radius < 200 ? 'medium' : 'fast'
    const out = parseEdge(turn.out || st[cls]), inn = parseEdge(turn.in || st.straight)
    const tail = Math.round((c.radius < 70 ? 34 : 50) / step)
    for (let j = -Math.round(16 / step); j <= len + tail; j++) put(c.start + j, outside, out)
    for (let j = -3; j <= len + 3; j++) put(c.start + j, inside, inn)
    // kerbs as real circuits lay them: inside around the apex, outside where cars run wide on the exit.
    // Flat-out bends and kinks get none unless a named turn asks; 'both' adds the outside on entry too (chicanes)
    const k = turn.kerb || (c.radius >= 400 ? 'none' : 'normal')
    if (k !== 'none') {
      for (let j = Math.round(len * .15) - 2; j <= Math.round(len * .85) + 2; j++) at(c.start + j).kerb[inside] = 1
      if (k !== 'in') for (let j = Math.round(len * .65); j <= len + Math.round((c.radius < 70 ? 18 : 28) / step); j++) at(c.start + j).kerb[outside] = 1
      if (k === 'both') for (let j = -Math.round(12 / step); j <= Math.round(len * .35); j++) at(c.start + j).kerb[outside] = 1
    }
    if (turn.sausage) for (let j = 0; j <= len; j++) for (const sd of turn.sausage === 'both' ? [0, 1] : [turn.sausage === 'out' ? outside : inside]) at(c.start + j).sausage[sd] = 1
  }
  // keep other parts of the circuit apart: each side may use at most half the gap to the next road
  const B = 30, hash = new Map()
  road.forEach((p, i) => { const key = Math.floor(p.x / B) + ',' + Math.floor(p.y / B); (hash.get(key) || hash.set(key, []).get(key)).push(i) })
  const cap = road.map(() => [80, 80])
  road.forEach((p, i) => {
    const cx = Math.floor(p.x / B), cy = Math.floor(p.y / B)
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (const j of hash.get((cx + a) + ',' + (cy + b)) || []) {
      const dx = road[j].x - p.x, dy = road[j].y - p.y
      // the same stretch of road (path length close to the straight line) doesn't count; the other leg of a hairpin does
      if (dist(i, j) * step < Math.hypot(dx, dy) * 1.3 + 8) continue
      const lat = dx * p.dy - dy * p.dx, along = dx * p.dx + dy * p.dy
      if (Math.abs(along) > Math.abs(lat) * 1.2) continue
      const side = lat < 0 ? 0 : 1, half = Math.hypot(dx, dy) / 2 - .5
      if (half < cap[i][side]) cap[i][side] = half
    }
  })
  // on the inside of a bend nothing may reach past ~85% of the radius (the offset curve would turn inside out);
  // smoothed curvature so a single sharp point doesn't dent the wall
  road.forEach((p, i) => { let k = 0; for (let j = -6; j <= 6; j++) k += road[(i + j + N) % N].k / 13
    if (Math.abs(k) > 1e-4) { const inside = k > 0 ? 1 : 0; cap[i][inside] = Math.min(cap[i][inside], .85 / Math.abs(k)) } })
  // buildings and grandstands line the start straight at 15 m
  for (let i = 0; i < N; i++) { const s = road[i].s; if (s < 200 || s > length - 140) for (const sd of [0, 1]) cap[i][sd] = Math.min(cap[i][sd], 15) }
  // taper widths along the lap (~30 m window), then apply
  const W = Math.round(25 / step)
  for (const side of [0, 1]) {
    const wall = tgt.map(t => t[side].wall), band = tgt.map(t => t[side].band)
    // dilate then average: the full width covers the whole zone and tapers off beyond it
    const dil = (a, r) => a.map((_, i) => { let m = 0; for (let j = -r; j <= r; j++) m = Math.max(m, a[(i + j + N) % N]); return m })
    const avg = (a, r) => a.map((_, i) => { let t = 0; for (let j = -r; j <= r; j++) t += a[(i + j + N) % N]; return t / (2 * r + 1) })
    const wallS = avg(dil(wall, W), W), bandS = avg(dil(band, W), W)
    // the gap limit changes abruptly where another stretch of road comes near: take the tightest value
    // nearby, then smooth it, so walls and verges bend instead of folding
    const ero = (a, r) => a.map((_, i) => { let m = 1e9; for (let j = -r; j <= r; j++) m = Math.min(m, a[(i + j + N) % N]); return m })
    const capS = avg(ero(cap.map(c => c[side]), 4), 4)
    for (let i = 0; i < N; i++) {
      const p = road[i], t = tgt[i][side], w = Math.max(9.5, Math.min(capS[i], wallS[i]))
      p.run = p.run || [0, 0]; p.run2 = p.run2 || [0, 0]; p.band = p.band || [0, 0]; p.wall = p.wall || [0, 0]
      p.run[side] = t.run; p.run2[side] = t.run2; p.wall[side] = w; p.band[side] = Math.min(w, Math.max(ROAD_EDGE + kerbW + .5, t.run === t.run2 ? w : bandS[i]))
    }
  }
}
// surface under a point `d` metres from the centreline on `side`
export function runAt(sec, side, d) { return d < sec.band[side] ? sec.run[side] : sec.run2[side] }

// Height grid: the road is flat across its width and the terrain eases into
// an interpolated landscape further out.
function heightField(roadZ) {
  const cell = 5, margin = 700
  const x0 = bounds.x0 - margin, y0 = bounds.y0 - margin
  const nx = Math.ceil((bounds.x1 - bounds.x0 + 2 * margin) / cell) + 1, ny = Math.ceil((bounds.y1 - bounds.y0 + 2 * margin) / cell) + 1
  const grid = new Float32Array(nx * ny)
  const zs = road.map((_, i) => roadZ(i))
  // spatial hash of road points
  const B = 24, hash = new Map()
  road.forEach((p, i) => { const k = Math.floor(p.x / B) + ',' + Math.floor(p.y / B); (hash.get(k) || hash.set(k, []).get(k)).push(i) })
  const samples = road.filter((_, i) => i % 12 === 0).map((p, j) => [p.x, p.y, zs[j * 12]])
  const smooth = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
  // the inverse-distance landscape is smooth, so evaluate it on a coarse grid and interpolate
  const C = 8, cnx = Math.ceil(nx / C) + 2, cny = Math.ceil(ny / C) + 2, coarseZ = new Float32Array(cnx * cny)
  for (let j = 0; j < cny; j++) for (let i = 0; i < cnx; i++) {
    const x = x0 + i * C * cell, y = y0 + j * C * cell
    let w = 0, z = 0
    for (const [sx, sy, sz] of samples) { const q = 1 / ((sx - x) ** 2 + (sy - y) ** 2 + 900); w += q; z += q * sz }
    coarseZ[j * cnx + i] = z / w
  }
  const idw = (gx, gy) => {
    const fx = gx / C, fy = gy / C, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, o = iy * cnx + ix
    return (coarseZ[o] * (1 - u) + coarseZ[o + 1] * u) * (1 - v) + (coarseZ[o + cnx] * (1 - u) + coarseZ[o + cnx + 1] * u) * v
  }
  for (let gy = 0; gy < ny; gy++) for (let gx = 0; gx < nx; gx++) {
    const x = x0 + gx * cell, y = y0 + gy * cell
    let best = 1e9, bz = 0, bi = -1, flat = 15
    const cx = Math.floor(x / B), cy = Math.floor(y / B)
    for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) {
      const list = hash.get((cx + a) + ',' + (cy + b)); if (!list) continue
      for (const i of list) { const d = (road[i].x - x) ** 2 + (road[i].y - y) ** 2; if (d < best) { best = d; bi = i } }
    }
    if (bi >= 0) {
      // project onto the neighbouring segments and interpolate, instead of snapping to the nearest
      // 2 m sample: snapping left steps in the surface that the car (and chase camera) felt as bumps
      bz = zs[bi]
      const R = road[bi]; flat = R.wall[(x - R.x) * R.dy - (y - R.y) * R.dx < 0 ? 0 : 1]
      for (const j of [bi, (bi - 1 + N) % N]) {
        const A = road[j], Bp = road[(j + 1) % N], ex = Bp.x - A.x, ey = Bp.y - A.y, L = ex * ex + ey * ey
        const t = ((x - A.x) * ex + (y - A.y) * ey) / L
        if (t >= 0 && t <= 1) { const px = A.x + ex * t - x, py = A.y + ey * t - y; best = Math.min(best, px * px + py * py); bz = zs[j] + (zs[(j + 1) % N] - zs[j]) * t; break }
      }
    }
    const d = Math.sqrt(best)
    // inverse-distance landscape through the track heights, plus gentle undulation away from the road
    const land = idw(gx, gy) + (1.8 * Math.sin(x / 61) * Math.cos(y / 73) + 1.2 * Math.sin((x - y) / 47)) * smooth(40, 160, d)
    grid[gy * nx + gx] = d > 1e8 ? land : bz + (land - bz) * smooth(flat + 1, flat + 80, d)
  }
  return (x, y) => {
    const fx = clamp((x - x0) / cell, 0, nx - 1.001), fy = clamp((y - y0) / cell, 0, ny - 1.001)
    const ix = fx | 0, iy = fy | 0, u = fx - ix, v = fy - iy, o = iy * nx + ix
    return (grid[o] * (1 - u) + grid[o + 1] * u) * (1 - v) + (grid[o + nx] * (1 - u) + grid[o + nx + 1] * u) * v
  }
}

function findCorners() {
  corners = []
  let i0 = 0
  while (i0 < N && Math.abs(at(i0).k) > 1 / 300) i0++ // start scanning on a straight
  let cur = null
  for (let n = 0; n <= N; n++) {
    const i = (i0 + n) % N, k = road[i].k
    if (Math.abs(k) > 1 / 300) {
      const sign = Math.sign(k)
      if (cur && cur.sign === sign && i0 + n - cur.endN < 12) { cur.endN = i0 + n; if (Math.abs(k) > cur.peak) { cur.peak = Math.abs(k); cur.apex = i } }
      else { cur && corners.push(cur); cur = {sign, startN: i0 + n, endN: i0 + n, peak: Math.abs(k), apex: i} }
    }
  }
  cur && corners.push(cur)
  corners = corners.filter(c => (c.endN - c.startN) * step > 10 || c.peak > 1 / 120).map(c => ({
    sign: c.sign, start: c.startN % N, end: c.endN % N, apex: c.apex, radius: 1 / c.peak, span: (c.endN - c.startN) * step,
  }))
}

// Rear wing: downforce and drag coefficients (N per (m/s)^2). More wing, more grip, lower top speed.
export const AERO = {low: {down: 2.84, drag: .54}, medium: {down: 3.75, drag: .64}, high: {down: 4.76, drag: .78}}
let aero = AERO.medium
export function setAero(key) { aero = AERO[key] || AERO.medium; if (track) buildProfile() }
export const aeroLevel = () => aero
export {CARS}
export function setCar(id) { const c = pickCar(id); if (track) buildProfile(); return c }
export const currentCar = () => CAR

// Car capability used by the advisor and flying starts (measured from this model).
export const lateralLimit = v => 13.4 + 1.2 * Math.max(0, 1 - v / 40) + aero.down * .00075 * v * v
export const brakeLimit = v => 10.9 + aero.down * .0005 * v * v

function buildProfile() {
  const cap = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    const k = Math.abs(road[i].k)
    // v^2 k = 12 + a v^2  ->  v^2 = 12 / (k - a)
    const a = aero.down * .00075
    cap[i] = k > a + .0001 ? Math.min(85, Math.sqrt(12 / (k - a))) : 85
  }
  // brake: the fastest you can be going and still make every corner ahead
  const brake = Float32Array.from(cap)
  for (let n = 2 * N; n >= 0; n--) { const i = n % N, j = (i + 1) % N; brake[i] = Math.min(brake[i], Math.sqrt(brake[j] ** 2 + 2 * brakeLimit(brake[j]) * step)) }
  // v: a realistic lap speed, adding the acceleration limit out of each corner
  const v = Float32Array.from(brake)
  for (let n = 0; n <= 2 * N; n++) { const i = n % N, j = (i + N - 1) % N; v[i] = Math.min(v[i], Math.sqrt(v[j] ** 2 + 2 * Math.max(1.5, 9 - aero.drag * .0025 * v[j] ** 2) * step)) }
  profile = {cap, brake, v}
  // Braking zones straight from the lap speed profile: runs where speed falls. Each one belongs to
  // the corner it ends in (or the next one), which then knows where braking starts and ends.
  for (const c of corners) Object.assign(c, {brakeStart: c.start, brakeEnd: c.start, brakeLength: 0, drop: 0})
  let a0 = 0
  while (v[(a0 + 1) % N] < v[a0] - .01) a0 = (a0 + 1) % N  // start outside a zone
  for (let n = 0; n < N; n++) {
    const i = (a0 + n) % N
    if (!(v[(i + 1) % N] < v[i] - .01) || (v[(i + N - 1) % N] > v[i] + .01)) continue
    let j = i, len = 0
    while (v[(j + 1) % N] < v[j] - .01 && len < N) { j = (j + 1) % N; len++ }
    const drop = v[i] - v[j]
    let best = null, bd = 1e9
    for (const c of corners) {
      const inside = (j - c.start + N) % N <= (c.end - c.start + N) % N
      const d = inside ? 0 : (c.start - j + N) % N
      if (d < bd) { bd = d; best = c }
    }
    if (best && bd * step < 60 && drop > best.drop) Object.assign(best, {brakeStart: i, brakeEnd: j, brakeLength: len * step, drop})
  }
  for (const c of corners) {
    c.speed = Math.min(...Array.from({length: Math.max(1, ((c.end - c.start + N) % N) + 1)}, (_, j) => cap[(c.start + j) % N]))
  }
}

// ---------------------------------------------------------------------------
export function spawn(i = 0, speed = 0) {
  const a = at(i)
  const p = {corners: Array.from({length: 4}, () => ({wheel: 0, body: 0, wheelV: 0, bodyV: 0, grip: 1.39, loadScale: 1})),
    axles: Array.from({length: 2}, () => ({speed, pressure: 1, active: false, lock: 0})),
    x: a.x, y: a.y, h: a.h, u: speed, v: 0, r: 0, ax: 0, ay: 0, side: 0, i: (i % N + N) % N, steer: 0, gas: 0, brake: 0,
    gear: 1, rpm: 1300, load: 0, boost: 0, cut: 0, blip: 0, abs: false, tc: false, absTime: 0, tcTime: 0, spinning: false,
    auto: true, clock: 0, lap: 0, gate: 0, splits: [], invalid: false, spin: 0, impact: 0, stopped: 0, slide: 0,
    rear: 0, front: 0, lockF: 0, kx: 0, ky: 0, impactSpeed: 0, hits: 0}
  if (speed > 0) { let g = 1; while (g < 6 && shaftRPM(speed, g) > redline * .86) g++; p.gear = g; p.rpm = shaftRPM(speed, g) }
  return p
}
export function shift(p, d) {
  let g = p.gear + d
  if (p.gear === -1 && d > 0) { if (p.u > -1) { p.gear = 1; p.cut = .1 } return }
  if (g < 1) { if (p.u < 1 && p.gear === 1) { p.gear = -1; p.cut = .2 } return }
  if (p.cut > 0 || g > 6 || shaftRPM(p.u, g) > redline * .998) return
  p.gear = g; p.cut = d > 0 ? .085 : .102; p.blip = d < 0 ? .145 : 0
}

// settings: {abs: 0..2, tc: 0..2, assist: bool, grip: 1 dry / .88 damp}
export function tick(p, input, dt, finish, settings = {abs: 2, tc: 2, assist: true, grip: 1}) {
  const {u, v, r} = p, off = Math.abs(p.side) > 7.55, surface = runAt(at(p.i), p.side < 0 ? 0 : 1, Math.abs(p.side))
  const follow = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k))
  p.impact = Math.max(0, p.impact - dt); p.cut = Math.max(0, p.cut - dt); p.blip = Math.max(0, p.blip - dt)

  // Reverse: in auto, holding brake at a standstill engages R; brake then backs up.
  let gasIn = input.gas, brakeIn = input.brake
  if (p.auto) {
    if (p.gear >= 1 && Math.abs(p.u) < .3 && brakeIn > .5 && gasIn < .1) { p.stopped += dt; if (p.stopped > .45) { p.gear = -1; p.stopped = 0 } }
    else if (p.gear === -1 && gasIn > .3 && p.u > -.5) { p.gear = 1; p.stopped = 0 }
    else p.stopped = 0
    if (p.gear === -1) [gasIn, brakeIn] = [brakeIn, gasIn]
  }
  p.gas = follow(p.gas, gasIn, gasIn > p.gas ? 6 : 14); p.brake = follow(p.brake, brakeIn, brakeIn > p.brake ? 12 : 9)

  const sp = Math.abs(u)
  // Steering works in front slip angle, as in sims: full input asks the front tyres for their peak
  // slip relative to where the front axle is travelling, not a fixed wheel angle. The car can then
  // rotate as far as grip allows, and the wheel follows a slide (natural counter-steer) so it stays
  // catchable on keys and pads. Below ~30 km/h it blends back to plain geometric lock.
  const geo = Math.min(.52, .045 + 205 / (u * u + 150))
  const blend = clamp((u - 6) / 10, 0, 1), travel = clamp(Math.atan2(v, Math.max(u, 5)), -.35, .35) * (settings.assist ? .65 : .5)
    // in slow corners the car's rotation swings the front axle outward (lf * r / u); aim for it so
    // the fronts reach their peak, fading out by ~140 km/h where it would feed back on straights
    + clamp((40 - u) / 20, 0, 1) * clamp(2.73 * (1 - CAR.front) * r / Math.max(u, 5), -.2, .2)
  const peak = (p.alphaPeak || .1) * (settings.assist ? 1.05 : 1.3)
  // Input ramp, like keyboard steering in sims: the request moves at a speed-dependent rate, so a
  // tap at 200 km/h is a small correction and full lock needs a held key. Returning to centre is
  // twice as quick. Analogue wheels/pads move slower than this and pass straight through.
  const rate = (2 + 12 / (1 + sp / 8)) * dt * (Math.abs(input.steer) < Math.abs(p.steerIn || 0) || input.steer * (p.steerIn || 0) < 0 ? 2 : 1)
  p.steerIn = (p.steerIn || 0) + clamp(input.steer - (p.steerIn || 0), -rate, rate)
  // Stability (steering assist only): if the car is yawing faster than its grip can sustain at this
  // speed, ease off the steering request in that direction until the rear catches up
  let ask = p.steerIn
  // judged on the rear tyres' own slip against their peak, so it never cuts steering in a car that
  // is simply turning (the old yaw-rate test cut it in slow corners and caused understeer)
  if (settings.assist && u > 8) {
    const slipR = -Math.atan2(v - 2.73 * CAR.front * r, Math.max(u, 5)), peakR = p.alphaPeakR || .08
    const over = Math.abs(slipR) / (peakR * .9) - 1
    if (over > 0 && Math.sign(ask) === Math.sign(r)) ask *= clamp(1 - over * 3, 0, 1)
  }
  const target = clamp(blend * (travel + peak * ask) + (1 - blend) * geo * ask, -.52, .52)
  p.steer = follow(p.steer, target, input.steer === 0 || target * p.steer < 0 ? 13 : 6.5)

  if (p.gear === -1) { reverseTick(p, dt); track3(p, dt, finish); return }

  if (p.auto) {
    const k = redline / 8000
    if ((p.rpm > 7630 * k && p.gas > .4) || (p.rpm > 6600 * k && p.gas > .05 && p.gas < .5 && shaftRPM(u, p.gear + 1) > 4200 * k)) shift(p, 1)
    else if (p.rpm < (p.brake > .15 ? 5100 : 4350) * k && p.gear > 1 && shaftRPM(u, p.gear - 1) < 7400 * k) shift(p, -1)
  }
  const wheelRPM = shaftRPM(u, p.gear)
  p.rpm = follow(p.rpm, Math.min(redline, Math.max(CAR.idle + p.gas * 1650, wheelRPM) + (p.blip ? 370 : 0) + (p.spinning ? 900 * p.gas : 0)), 19)
  p.load = p.cut || p.brake > .09 || wheelRPM >= redline ? 0 : p.gas
  p.boost = follow(p.boost, p.load * Math.min(1, p.rpm / 4300), 5)

  // Bicycle model. Axle normal loads include longitudinal transfer, aero and vertical curvature.
  const down = aero.down * u * u
  const crest = clamp(1 + u * u * at(p.i).kv / G, .55, 1.5)
  // mechanical grip: warm slicks bite harder at low speed, where there's little downforce to lean on
  const mech = 1 + .09 * Math.max(0, 1 - u / 40)
  const contact = p.corners.map((c, k) => c.grip * c.loadScale * settings.grip * mech * (k < 2 ? GRIP_F : GRIP_R))
  const transfer = clamp(m * p.ax * .28 / 2.73, -4200, 4200)
  // load sensitivity: friction falls a little as an axle carries more load than at rest
  const wf = CAR.front, wr = 1 - wf, af0 = CAR.aeroFront, lf = 2.73 * wr, lr = 2.73 * wf
  const loadF = (wf * m * G + af0 * down) * crest - transfer, loadR = (wr * m * G + (1 - af0) * down) * crest + transfer
  const sens = (z, z0) => 1 - .08 * (z / z0 - 1)
  const F = .5 * (contact[0] + contact[1]) * loadF * sens(loadF, wf * m * G) * 1.06
  const R = .5 * (contact[2] + contact[3]) * loadR * sens(loadR, wr * m * G) * 1.06
  // lateral load transfer (CG .45 m, track 1.62 m), 56% carried by the stiffer front: the loaded
  // outside tyre gains less grip than the inside one loses, so the front saturates first (safe understeer)
  const roll = m * Math.abs(p.ay || 0) * .45 / 1.62, dF = .59 * roll / Math.max(1, loadF / 2), dR = .41 * roll / Math.max(1, loadR / 2)
  const Fl = F * (1 - .09 * Math.min(1, dF) ** 2), Rl = R * (1 - .09 * Math.min(1, dR) ** 2)
  const af = p.steer - Math.atan2(v + lf * r, Math.max(u, 5)), ar = -Math.atan2(v - lr * r, Math.max(u, 5))
  // cornering stiffness grows with aero load, so downforce gives grip without needing more steering
  const sf = ((wf * m * G + af0 * down) / (wf * m * G)) ** .8, sr = ((wr * m * G + (1 - af0) * down) / (wr * m * G)) ** .8
  let fy = magic(af, Fl, CAR.frontStiff * sf), ry = magic(ar, Rl, CAR.rearStiff * sr)
  // front slip angle at peak force for this load (magic formula peak at B*alpha ~ 1.9), used by the steering
  p.alphaPeak = clamp(1.9 * PAC_C * Fl / (CAR.frontStiff * sf), .05, .16)
  p.alphaPeakR = clamp(1.9 * PAC_C * Rl / (CAR.rearStiff * sr), .04, .14)
  const drive = p.load * tractiveForce(p.rpm, p.gear) * (.82 + .18 * p.boost)
  const brake = p.brake * 19500
  const front = -brakeAxle(p.axles[0], u, brake * .70, F * .8, fy, dt, settings.abs)
  const rearBrake = brakeAxle(p.axles[1], u, brake * .30, R * .8, ry, dt, settings.abs)
  const absNow = p.axles.some(axle => axle.active)
  p.absTime = absNow ? p.absTime + dt : 0; p.abs = p.absTime > .08
  p.lockF = Math.max(p.axles[0].lock, p.axles[1].lock)

  // Traction: high TC keeps drive inside the friction circle, low lets it slip a little,
  // off lets the rears spin and give up their side grip.
  const TC = [null, .62, .86][settings.tc]
  const request = drive - rearBrake - (1 - p.load) * Math.min(u * 85, 740)
  let rear
  if (TC) {
    // like a real GT3 system it also watches the slide: once the rears pass their peak slip it trims drive
    // (fully on high, half as hard on low) so a power slide can't build into a spin
    const slideR = Math.abs(Math.atan2(v - 2.73 * CAR.front * r, Math.max(u, 5))) / (p.alphaPeakR || .08) - 1
    const trim = clamp(1 - Math.max(0, slideR) * (settings.tc === 2 ? 1.6 : .8), .2, 1)
    const cap = Math.sqrt(Math.max(0, R * R - TC * ry * ry)) * (settings.tc === 1 ? 1.06 : 1) * trim
    const tcNow = request > cap && drive > 0
    p.tcTime = tcNow ? p.tcTime + dt : 0; p.tc = p.tcTime > .08
    rear = clamp(request, -R * .98, cap); p.spinning = false; p.spinAmount = 0
  } else {
    p.tc = false
    // over the limit the rears spin up progressively: drive is capped at the slipping force and side grip fades
    const over = drive > 0 ? clamp((request / R - .95) / .7, 0, 1) : 0
    p.spinning = over > .2; p.spinAmount = over
    rear = over > 0 ? R * (.98 - .1 * over) : clamp(request, -R * .98, R * .98)
  }
  fy *= Math.sqrt(Math.max(0, 1 - (front / F) ** 2)) * (1 - .72 * p.axles[0].lock)
  ry *= Math.sqrt(Math.max(0, 1 - (rear / R) ** 2)) * (1 - .3 * (p.spinAmount || 0)) * (1 - .72 * p.axles[1].lock)
  p.front = front; p.rear = rear
  const lateral = fy * Math.cos(p.steer) + front * Math.sin(p.steer)
  let ax = (rear + front * Math.cos(p.steer) - fy * Math.sin(p.steer) - aero.drag * u * u) / m - (off ? Math.min(7, DRAG[surface](u)) : .16)
  ax -= G * slope(p.x, p.y, p.h) * Math.min(u, 1); const ay = (lateral + ry) / m
  if (u < .02 && ax < 0) ax = 0
  p.ax = follow(p.ax, ax, 12); p.ay = follow(p.ay, ay, 10)
  p.u = Math.max(0, u + (ax + r * v) * dt); p.v = v + (ay - r * u) * dt
  p.r = r + (lf * lateral - lr * ry - 2300 * r) / 2050 * dt
  if (u < 6) { const k = 1 - u / 6; p.r = follow(p.r, u * Math.tan(p.steer) / 2.73, 45 * k); p.v = follow(p.v, p.r * lr, 45 * k) }
  p.slide = Math.abs(p.v) > 2.2 ? Math.min(1, (Math.abs(p.v) - 2.2) / 3) : 0
  p.spin += p.u * dt / .34
  track3(p, dt, finish)
}

// simple kinematic reverse, up to ~15 km/h
function reverseTick(p, dt) {
  const follow = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k))
  p.rpm = follow(p.rpm, 1300 + p.gas * 3000, 8); p.load = p.gas; p.boost = 0; p.abs = p.tc = p.spinning = false
  let speed = -p.u
  speed = follow(speed, p.gas * 4.2, 1.4)
  if (p.brake > .1) speed = Math.max(0, speed - dt * 9 * p.brake)
  p.u = -speed; p.v = 0; p.r = p.u * Math.tan(p.steer) / 2.73; p.ax = 0; p.ay = 0; p.slide = 0; p.lockF = 0
  p.spin += p.u * dt / .34
}

function track3(p, dt, finish) {
  p.h += p.r * dt
  p.x += (p.u * Math.sin(p.h) + p.v * Math.cos(p.h) + p.kx) * dt; p.y += (p.u * Math.cos(p.h) - p.v * Math.sin(p.h) + p.ky) * dt
  const fade = Math.exp(-dt * 4.5); p.kx *= fade; p.ky *= fade
  const prev = p.i; let min = Infinity
  for (let j = prev - 4; j <= prev + 4; j++) { const a = at(j), d = (p.x - a.x) ** 2 + (p.y - a.y) ** 2; if (d < min) { min = d; p.i = (j + N) % N } }
  const a = at(p.i); p.side = (p.x - a.x) * a.dy - (p.y - a.y) * a.dx
  // Sample each contact patch relative to its local track normal.
  for (let k = 0; k < 4; k++) {
    const forward = k < 2 ? 1.43 : -1.30, right = k % 2 ? .855 : -.85
    const dx = forward * Math.sin(p.h) + right * Math.cos(p.h), dy = forward * Math.cos(p.h) - right * Math.sin(p.h)
    const cx = p.x + dx, cy = p.y + dy
    const section = at(p.i + Math.round(((cx - a.x) * a.dx + (cy - a.y) * a.dy) / step))
    const sd = (cx - section.x) * section.dy - (cy - section.y) * section.dx, distance = Math.abs(sd)
    const sideK = sd < 0 ? 0 : 1, run = runAt(section, sideK, distance), kerb = section.kerb[sideK], kOut = ROAD_EDGE + kerbW
    const sausage = section.sausage[sideK] && distance > kOut + .1 && distance < kOut + .75
    p.corners[k].grip = sausage ? .85 : distance > kOut ? GRIP[run] : distance >= ROAD_EDGE ? (kerb ? 1.13 : run === GRASS || run === GRAVEL ? .8 : 1.2) : 1.39
    p.corners[k].surface = distance > kOut ? run : distance >= ROAD_EDGE && kerb ? 3 : 4
    suspension(p.corners[k], sausage ? .11 * Math.sin(Math.PI * (distance - kOut - .1) / .65) : kerb ? kerbHeight(distance, kerbW) : 0, dt)
  }
  if (p.lap) p.clock += dt
  if (Math.abs(p.side) > 8.2) p.invalid = true
  // Barrier contact: the car's footprint reaches ~1.4 m beyond its centre at an angle.
  const wallC = a.wall[p.side < 0 ? 0 : 1] - 1.25, reach = .6 * Math.abs(Math.sin(wrap(p.h - a.h)))
  if (Math.abs(p.side) > wallC - reach) collide(p, a, wallC - reach)
  // sector gates (thirds); the lap only counts if every gate was passed in order
  if (p.lap && p.i > prev && p.i - prev < 5 && p.gate < 2 && p.i >= sectors[p.gate + 1]) { p.gate++; p.splits[p.gate - 1] = p.clock }
  if (prev > N - 5 && p.i < 5 && Math.abs(wrap(p.h - a.h)) < 1.5 && p.u > 0) {
    if (p.gate === 2 && p.lap) { p.splits[2] = p.clock; finish?.(p.clock, p.invalid, p.splits.slice()) }
    if (!p.lap || p.gate === 2) { p.clock = 0; p.lap++; p.gate = 0; p.invalid = false; p.splits = [] }
  }
}

// Bounce off the wall: reflect the velocity into the wall with some restitution,
// scrub speed along it, and kick the car into a spin away from the barrier.
function collide(p, a, limit) {
  const s = Math.sign(p.side)
  const nx = -a.dy * s, ny = a.dx * s                       // unit normal from the wall back to the track
  const fx = Math.sin(p.h), fy = Math.cos(p.h), rx = Math.cos(p.h), ry = -Math.sin(p.h)
  let vx = p.u * fx + p.v * rx + p.kx, vy = p.u * fy + p.v * ry + p.ky
  const vn = vx * nx + vy * ny                              // < 0 when moving into the wall
  const push = Math.abs(p.side) - limit + .02
  p.x += nx * push; p.y += ny * push
  if (vn >= -.2) return
  const hit = -vn
  const e = clamp(.42 - hit * .006, .18, .42)               // harder hits bounce relatively less
  const tx = vx - vn * nx, ty = vy - vn * ny                // tangential part
  const scrub = clamp(1 - hit * .022, .55, .95)
  vx = tx * scrub; vy = ty * scrub
  // body keeps the scrubbed sliding velocity; the rebound is a decaying world-space kick
  p.u = Math.max(0, vx * fx + vy * fy); p.v = vx * rx + vy * ry
  p.kx = nx * hit * e * 1.4; p.ky = ny * hit * e * 1.4
  // nose or tail hitting first yaws the car away from the wall
  const nose = Math.sign((fx * -nx + fy * -ny) || 1)
  p.r = p.r * .35 - s * nose * clamp(hit * .045, 0, 1.6)
  p.impact = .5; p.impactSpeed = hit; p.hits = (p.hits || 0) + 1
  p.corners.forEach(c => { c.bodyV += (Math.random() - .5) * hit * .03; c.wheelV += (Math.random() - .5) * hit * .05 })
}

export function slope(x, y, h) {
  const dx = Math.sin(h), dy = Math.cos(h)
  return (level(x + dx, y + dy) - level(x - dx, y - dy)) * .5
}

// Brake advisor: compares speed with the reference braking curve a short reaction time ahead.
// Returns null, or {dir, speed} with the target corner speed in m/s.
export function advice(p, grip = 1) {
  if (p.u < 12 || !profile) return null
  const ahead = Math.round(p.u * .3 / step) + 1
  const ref = profile.brake[(p.i + ahead) % N] * Math.sqrt(grip)
  if (p.u < ref + 1) return null
  // name the corner you actually have to slow down for: the one needing the hardest braking
  let best = null
  for (const c of corners) {
    const inside = (p.i - c.brakeEnd + N) % N <= (c.end - c.brakeEnd + N) % N
    const d = inside ? 0 : (c.brakeEnd - p.i + N) % N
    const v = c.speed * Math.sqrt(grip)
    if (d * step > 420 || v >= p.u) continue
    const need = (p.u * p.u - v * v) / (2 * Math.max(4, d * step))
    if (!best || need > best.need) best = {need, c}
  }
  if (!best) return null
  return {dir: best.c.sign > 0 ? 'Right' : 'Left', speed: best.c.speed * Math.sqrt(grip)}
}

// Index a flying lap should start from: as far back as possible on the approach to the line (≤ 240 m)
export function flyingStart() {
  let i = 0, n = 0
  while (n * step < 240 && Math.abs(at(i - 1).k) < 1 / 220) { i--; n++ }
  i = Math.max(i, -Math.round(240 / step))
  const idx = (i + N) % N
  return {i: idx, speed: Math.min(profile.v[idx], 62) * .92}
}
