// Headless physics check: an autopilot laps each track/direction and reports
// lap time, brake-hint accuracy and driver-aid activity. node tools/sim-test.mjs
import * as H from '../src/handling.js'
import {TRACKS} from '../src/tracks.js'
const dt = 1 / 120
const only = process.argv[2]
if (process.argv[3]) H.setCar(process.argv[3])   // node tools/sim-test.mjs ridgeway gt3r

function lap(settings, pace = 1) {
  const fs = H.flyingStart()
  const p = H.spawn(fs.i, fs.speed)
  const out = []; let t = 0, s = {abs: 0, tc: 0, hint: 0, hintCoast: 0, missed: 0, off: 0, impacts: 0, top: 0, minCorner: 1e9}
  while (out.length < 2 && t < 400) {
    const look = Math.round(5 + p.u * .25), a = H.at(p.i + look)
    const ang = H.wrap(Math.atan2(a.x - p.x, a.y - p.y) - p.h)
    const lim = Math.min(.52, .024 + 114 / (p.u * p.u + 150))
    // the game steers in front slip angle: ask for the wheel angle the old pursuit law wanted,
    // expressed relative to the front axle's travel and the tyres' peak slip
    const want = ang * 1.1 * Math.min(.52, .034 + 150 / (p.u * p.u + 150)) / lim
    const blend = Math.max(0, Math.min(1, (p.u - 6) / 10)), travel = Math.max(-.35, Math.min(.35, Math.atan2(p.v, Math.max(p.u, 5)))) * .65 + Math.max(0, Math.min(1, (40 - p.u) / 20)) * Math.max(-.2, Math.min(.2, 1.5 * p.r / Math.max(p.u, 5)))
    const peak = (p.alphaPeak || .1) * 1.05, geo = Math.min(.52, .045 + 205 / (p.u * p.u + 150))
    const steer = Math.max(-1, Math.min(1, blend > .99 ? (want - travel) / peak : want / geo))
    // follow the reference braking curve, slightly conservative
    const ahead = Math.round(p.u * .12 / H.step) + 1
    const vt = H.profile.brake[(p.i + ahead) % H.N] * pace
    const e = vt - p.u
    const inp = {steer, gas: e > 0 ? Math.min(1, e / 1.5) : 0, brake: e < -.3 ? Math.min(1, -e / 2.5) : 0}
    const hint = H.advice(p)
    if (hint) { s.hint += dt; if (inp.brake === 0) s.hintCoast += dt }
    if (inp.brake > .3 && !hint && p.u > 20) s.missed += dt
    H.tick(p, inp, dt, (clock, bad, splits) => { out.push({clock: +clock.toFixed(2), bad, splits: splits.map(x => +x.toFixed(1)), ...Object.fromEntries(Object.entries(s).map(([k, v]) => [k, +(+v).toFixed(1)]))}); s = {abs: 0, tc: 0, hint: 0, hintCoast: 0, missed: 0, off: 0, impacts: 0, top: 0, minCorner: 1e9} }, settings)
    t += dt; if (p.abs) s.abs += dt; if (p.tc) s.tc += dt; if (Math.abs(p.side) > 7.55) s.off += dt; if (p.impact > .49) s.impacts++
    s.top = Math.max(s.top, p.u * 3.6)
  }
  return out
}
for (const def of TRACKS) for (const rev of [false, true]) {
  if (only && def.id !== only) continue
  const t0 = Date.now(); H.setTrack(def, rev); const ms = Date.now() - t0
  console.log(`\n${def.name}${rev ? ' (reverse)' : ''}: ${H.length.toFixed(0)} m, ${H.corners.length} corners, setTrack ${ms} ms`)
  console.log('  corners:', H.corners.map(c => `${c.sign > 0 ? 'R' : 'L'}${Math.round(c.radius)}m@${Math.round(c.speed * 3.6)}`).join(' '))
  for (const [name, set] of [['aids high', {abs: 2, tc: 2, assist: true, grip: 1}], ['aids off', {abs: 0, tc: 0, assist: true, grip: 1}], ['damp', {abs: 2, tc: 2, assist: true, grip: .88}]]) {
    const r = lap(set, set.grip < 1 ? .93 : 1)
    console.log('  ' + name.padEnd(10), JSON.stringify(r[1] || r[0] || 'no lap'))
  }
}
