// Converts a circuit outline (GeoJSON LineString, lon/lat) into local metres for tracks.js:
// start at the origin heading north, in the racing direction. node tools/import-geojson.mjs file.geojson cw|ccw
import fs from 'fs'
const [file, dir] = process.argv.slice(2)
const g = JSON.parse(fs.readFileSync(file, 'utf8')).features[0]
let ll = g.geometry.coordinates
if (Math.hypot(ll[0][0] - ll.at(-1)[0], ll[0][1] - ll.at(-1)[1]) < 1e-7) ll = ll.slice(0, -1)
const lat0 = ll.reduce((a, p) => a + p[1], 0) / ll.length, lon0 = ll.reduce((a, p) => a + p[0], 0) / ll.length
const R = 6371000, kx = Math.PI / 180 * R * Math.cos(lat0 * Math.PI / 180), ky = Math.PI / 180 * R
let pts = ll.map(([lon, lat]) => [(lon - lon0) * kx, (lat - lat0) * ky])
// orientation: shoelace area > 0 is anticlockwise
const area = pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1] }, 0) / 2
if ((dir === 'cw') === (area > 0)) pts = [pts[0], ...pts.slice(1).reverse()]
// resample along a centripetal spline every 6 m, then relax tight spots until no bend is under ~17 m radius
{
  const {CatmullRomCurve3, Vector3} = await import('three')
  const curve = new CatmullRomCurve3(pts.map(([x, y]) => new Vector3(x, y, 0)), true, 'centripetal')
  const n = Math.round(curve.getLength() / 6)
  pts = Array.from({length: n}, (_, i) => { const p = curve.getPointAt(i / n); return [p.x, p.y] })
  const radius = (a, b, c) => { const ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ca = Math.hypot(a[0] - c[0], a[1] - c[1]), cr = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); return cr < 1e-9 ? 1e9 : ab * bc * ca / (2 * cr) }
  for (let pass = 0; pass < 400; pass++) {
    let changed = 0
    pts = pts.map((p, i) => {
      const a = pts[(i - 2 + n) % n], c = pts[(i + 2) % n]
      if (radius(a, p, c) > 17) return p
      changed++; return [p[0] * .5 + (a[0] + c[0]) * .25, p[1] * .5 + (a[1] + c[1]) * .25]
    })
    if (!changed) break
  }
  // gentle overall smoothing so the traced polyline has no facets
  for (let pass = 0; pass < 3; pass++) pts = pts.map((p, i) => { const a = pts[(i - 1 + n) % n], c = pts[(i + 1) % n]; return [p[0] * .5 + (a[0] + c[0]) * .25, p[1] * .5 + (a[1] + c[1]) * .25] })
  pts = pts.filter((_, i) => i % 2 === 0)
}
// move the start to the origin and rotate the first leg to point north
const [ox, oy] = pts[0], h = Math.atan2(pts[1][0] - ox, pts[1][1] - oy), c = Math.cos(h), s = Math.sin(h)
pts = pts.map(([x, y]) => { x -= ox; y -= oy; return [+(x * c - y * s).toFixed(1), +(x * s + y * c).toFixed(1)] })
let len = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; len += Math.hypot(q[0] - p[0], q[1] - p[1]) })
// how far the start straight runs before the first real bend
let st = 0; for (let i = 1; i < pts.length - 1; i++) { const a = Math.atan2(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), b = Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); st += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) > .12) break }
console.error(g.properties.Name, 'polyline', len.toFixed(0), 'm (official', g.properties.length + ')', 'points', pts.length, 'start straight ~', st.toFixed(0), 'm', area > 0 ? 'source ccw' : 'source cw')
console.log(JSON.stringify(pts))
