// Procedural circuit world: terrain, road, kerbs, run-off, barriers and trackside detail.
// Everything is built from the active track in handling.js, so any layout works.
import * as T from 'three'
import {N, at, offset, level, step, wrap, road, corners, bounds, profile, track, reversed, GRAVEL, TARMAC, ASPHALT, GRASS, ROAD_EDGE, kerbW} from './handling.js'

let seed = 437
const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
const smooth = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t) }

export function canvasTexture(renderer, w, h, draw, repeat = true) {
  const can = document.createElement('canvas'); can.width = w; can.height = h; draw(can.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(can)
  if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); tex.colorSpace = T.SRGBColorSpace
  return tex
}

function noiseTexture(renderer, rgb, amp, extra) {
  return canvasTexture(renderer, 512, 512, (g, w, h) => {
    const b = g.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      const x = i % w, y = i / w | 0
      let a = (rand() - .5) * amp + Math.sin(x * .17 + y * .022) * 3
      if (extra) a += extra(x, y)
      for (let j = 0; j < 3; j++) b.data[i * 4 + j] = rgb[j] + a
      b.data[i * 4 + 3] = 255
    }
    g.putImageData(b, 0, 0)
  })
}

export function makeTextures(renderer) {
  seed = 437
  // tarmac: aggregate speckle, faint patch repairs and sealed cracks
  const tarmac = canvasTexture(renderer, 1024, 1024, (g, w, h) => {
    const b = g.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      let a = 74 + (rand() - .5) * 30
      if (rand() < .05) a += 26 * rand()
      if (rand() < .02) a -= 30 * rand()
      b.data[i * 4] = a; b.data[i * 4 + 1] = a + 1; b.data[i * 4 + 2] = a + 3; b.data[i * 4 + 3] = 255
    }
    g.putImageData(b, 0, 0)
    for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(${rand() < .5 ? '40,42,44' : '120,122,124'},${.06 + rand() * .06})`; g.fillRect(rand() * w, rand() * h, 60 + rand() * 200, 30 + rand() * 120) }
    g.strokeStyle = 'rgba(25,27,29,.5)'; g.lineWidth = 2
    for (let k = 0; k < 6; k++) { g.beginPath(); let x = rand() * w, y = rand() * h; g.moveTo(x, y); for (let s = 0; s < 8; s++) { x += (rand() - .5) * 60; y += rand() * 40; g.lineTo(x, y) } g.stroke() }
  })
  const grass = noiseTexture(renderer, [96, 128, 60], 46, (x, y) => 9 * Math.sin(x * .05) * Math.sin(y * .043) + (rand() < .02 ? 22 : 0))
  const gravel = noiseTexture(renderer, [176, 158, 124], 90)
  const sand = noiseTexture(renderer, [205, 178, 128], 34, (x, y) => 7 * Math.sin(x * .09 + y * .02) * Math.sin(y * .05))
  const curb = canvasTexture(renderer, 64, 128, g => { g.fillStyle = '#e6e3da'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#b3201f'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 60, 64, 4); g.fillRect(0, 124, 64, 4) })
  const runoff = canvasTexture(renderer, 64, 256, g => { g.fillStyle = '#3b4f86'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#c43b33'; for (let k = 0; k < 4; k++) g.fillRect(0, k * 64, 64, 22) })
  const fence = canvasTexture(renderer, 128, 128, g => {
    g.strokeStyle = 'rgba(200,205,210,.85)'; g.lineWidth = 2
    for (let k = -128; k < 256; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 128, 128); g.stroke(); g.beginPath(); g.moveTo(k + 128, 0); g.lineTo(k, 128); g.stroke() }
  })
  return {tarmac, grass, sand, gravel, curb, runoff, fence}
}

// Racing line offset (m, + right): apex on the inside, entry/exit on the outside.
function racingLine() {
  const ks = (i, n) => { let s = 0; for (let j = -n; j <= n; j++) s += at(i + j).k; return s / (2 * n + 1) }
  const line = new Float32Array(N)
  for (let i = 0; i < N; i++) line[i] = 5.4 * Math.tanh(260 * (ks(i, 6) - .55 * ks(i, 40))) // + = right of centre for right turns
  return line
}

// Scenery themes: ground, vegetation and horizon for each kind of venue
export const THEMES = {
  park: {ground: 'grass', tint: 0xffffff, far: 0x5d6b4a, trees: 1, conifer: .55, bush: 1, mountains: 1},
  forest: {ground: 'grass', tint: 0xeef6e4, far: 0x3f5236, trees: 1.5, conifer: .85, bush: 1, mountains: .55},
  tropical: {ground: 'grass', tint: 0xe4ffd8, far: 0x4c6b3c, trees: 1.3, conifer: .1, bush: 1.3, mountains: .7},
  dry: {ground: 'grass', tint: 0xf4e3a8, far: 0x8f8456, trees: .35, conifer: 0, bush: .6, mountains: .3, rock: 0xa49272},
  desert: {ground: 'sand', tint: 0xffffff, far: 0xc6a878, trees: 0, conifer: 0, bush: .35, mountains: .22, rock: 0xc4a57a, scrub: true},
  volcano: {ground: 'grass', tint: 0xf2fff0, far: 0x52654a, trees: 1.1, conifer: .7, bush: 1, mountains: .8, volcano: true},
}

export function buildWorld(scene, renderer, tex, cond) {
  const th = THEMES[track.theme] || THEMES.park
  const groundTex = th.ground === 'sand' ? tex.sand : tex.grass
  const groundTint = new T.Color(cond.grassTint).multiply(new T.Color(th.tint))
  const group = new T.Group(); group.name = 'Circuit'; scene.add(group)
  const near = nearRoad()
  seed = 9001 + (track.id === 'ridgeway' ? 77 : 0)
  const mats = []
  const mat = (opts) => { const m = new T.MeshStandardMaterial({roughness: .92, ...opts}); mats.push(m); return m }
  const geos = []
  function mesh(geo, m, name, shadow = true) {
    geo.computeVertexNormals(); geos.push(geo)
    const o = new T.Mesh(geo, m); o.name = name; o.receiveShadow = shadow; group.add(o); return o
  }
  // ribbon along the track; section = [[w, h], ...] lateral offset and height. colorFn(i, j, w) optional
  function strip(name, section, m, repeat = 8, start = 0, end = N, colorFn = null, every = 1) {
    const pos = [], uv = [], idx = [], col = colorFn ? [] : null, n = section.length
    let rows = 0
    for (let i = start; i <= end; i += every) {
      for (let j = 0; j < n; j++) {
        const [w0, h] = section[j], w = typeof w0 === 'function' ? w0(((i % N) + N) % N) : w0, [x, y] = offset(i, w), k = pos.length / 3
        pos.push(x, level(x, y) + h, -y); uv.push(section.u ? Math.abs(w) / section.u : j / (n - 1), i * step / repeat)
        if (col) { const c = colorFn(((i % N) + N) % N, j, w); col.push(c, c, c) }
        if (rows && j) idx.push(k - n - 1, k - n, k, k - n - 1, k, k - 1)
      }
      rows++
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx)
    if (col) geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    return mesh(geo, m, name)
  }
  // contiguous index ranges where pred(i) holds
  function ranges(pred) {
    const out = []; let s = null
    for (let i = 0; i <= N; i++) { const ok = i < N && pred(i); if (ok && s === null) s = i; if (!ok && s !== null) { out.push([s, i]); s = null } }
    if (out.length > 1 && out[0][0] === 0 && out[out.length - 1][1] === N) { const last = out.pop(); out[0] = [last[0], N + out[0][1]] }
    return out
  }

  // ---------------------------------------------------------------- road with rubbered-in line
  const line = racingLine()
  const roadMat = mat({map: tex.tarmac, vertexColors: true, roughness: .88, metalness: 0})
  tex.tarmac.repeat.set(1, 1)
  const roadSection = Array.from({length: 17}, (_, j) => [-7 + j * 14 / 16, .02])
  strip('Racing surface', roadSection, roadMat, 14, 0, N, (i, j, w) => {
    const l = line[i], braking = profile.brake[i] < profile.brake[(i + N - 3) % N] - .02 ? .07 : 0
    const rubber = Math.exp(-(((w - l) / 1.7) ** 2)) * (.16 + braking) + Math.exp(-(((w - l * .6) / 3.5) ** 2)) * .05
    const edge = Math.abs(w) > 6.2 ? .06 : 0
    return 1 - rubber + edge + (rand() - .5) * .025
  })

  // ---------------------------------------------------------------- lines, start, grid
  const paint = mat({color: 0xf4f3ea, roughness: .7}), blackPaint = mat({color: 0x16191b, roughness: .7})
  for (const a of [-1, 1]) strip('Edge line', [[6.62 * a, .036], [6.84 * a, .036]].sort((p, q) => p[0] - q[0]), paint, 8)
  const startLine = (k, m) => strip('Start line', [[-6.9, .04], [6.9, .04]], m, 8, k, k + 1)
  startLine(0, paint)
  // checkered strip
  const chk = canvasTexture(renderer, 256, 32, g => { for (let k = 0; k < 32; k++) for (let r = 0; r < 4; r++) { g.fillStyle = (k + r) % 2 ? '#111' : '#f4f4f0'; g.fillRect(k * 8, r * 8, 8, 8) } })
  strip('Chequered line', [[-6.9, .041], [6.9, .041]], mat({map: chk, roughness: .7}), 2, N - 1, N)

  // ---------------------------------------------------------------- kerbs, run-off, walls (per side, see handling.js)
  const kOut = ROAD_EDGE + kerbW
  const side = (pts, a) => { const sec = pts.map(([w, h]) => [typeof w === 'function' ? i => a * w(i) : w * a, h]); if (a < 0) sec.reverse(); return sec }
  const wide = (sec, u) => (sec.u = u, sec)
  const kerbMat = mat({map: tex.curb, roughness: .6}), sausageMat = mat({color: 0xf2c51c, roughness: .55})
  // modern circuits paint a green strip behind the kerb (track-limit apron); old-school ones don't
  const apron = track.edges?.apron === false ? null : mat({color: 0x2f7d3c, roughness: .8})
  // the verge runs under every run-off band: pushed back in depth so it can't flicker through them from afar
  const green = mat({map: groundTex, color: groundTint, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 6})
  const gravel = mat({map: tex.gravel, roughness: 1}), runoff = mat({map: tex.runoff, roughness: .75})
  const asphalt = mat({map: tex.tarmac, roughness: .9, color: 0xd2d2cf})
  const look = {[GRAVEL]: [gravel, .035, 7, 7], [TARMAC]: [runoff, .026, 6, 0], [ASPHALT]: [asphalt, .024, 14, 14]}
  const stone = mat({color: 0xc9c5b8, roughness: .95}), steel = mat({color: 0xaab3b7, roughness: .35, metalness: .75})
  for (const [sd, a] of [[0, -1], [1, 1]]) {
    const wall = i => road[i].wall[sd], band = i => road[i].band[sd], inner = i => road[i].kerb[sd] ? kOut + .01 : ROAD_EDGE + .02
    for (const [lo, hi] of ranges(i => road[i].kerb[sd])) strip('Kerb', side([[6.94, .022], [7.24, .072], [kOut - .08, .098], [kOut, .01]], a), kerbMat, step * 2, lo, hi)
    if (apron) for (const [lo, hi] of ranges(i => road[i].kerb[sd] && !road[i].sausage[sd])) strip('Kerb apron', side([[kOut, .042], [kOut + 1.1, .042]], a), apron, 4, lo, hi)
    for (const [lo, hi] of ranges(i => road[i].sausage[sd])) strip('Sausage kerb', side([[kOut + .1, .01], [kOut + .22, .11], [kOut + .63, .11], [kOut + .75, .01]], a), sausageMat, 3, lo, hi)
    const span = f => i => 6.86 + (wall(i) + .4 - 6.86) * f
    strip('Verge', wide(side([span(0), span(.25), span(.5), span(.75), span(1)].map(w => [w, .005]), a), 0), green, 8)
    for (const t of [GRAVEL, TARMAC, ASPHALT]) {
      const [m, h, rep, u] = look[t], mid = (f, A, B) => i => A(i) + (B(i) - A(i)) * f
      for (const [lo, hi] of ranges(i => road[i].run[sd] === t)) {
        const sec = side([0, .33, .66, 1].map(f => [mid(f, inner, band), h]), a); if (u) sec.u = u
        strip(t === GRAVEL ? 'Gravel trap' : 'Run-off', sec, m, rep, lo, hi)
      }
      for (const [lo, hi] of ranges(i => road[i].run2[sd] === t && road[i].run2[sd] !== road[i].run[sd] && band(i) < wall(i) - .3)) {
        const sec = side([0, .33, .66, 1].map(f => [mid(f, band, i => wall(i) - .04), h + .002]), a); if (u) sec.u = u
        strip(t === GRAVEL ? 'Gravel trap' : 'Run-off', sec, m, rep, lo, hi)
      }
    }
    strip('Safety wall', side([[wall, -.09], [wall, .86], [i => wall(i) + .35, .86], [i => wall(i) + .35, -.12]], a), stone, 8)
    for (const h of [.18, .5]) strip('Armco', side([[i => wall(i) - .01, h - .12], [i => wall(i) - .12, h], [i => wall(i) - .01, h + .12]], a), steel, 8)
  }
  const fenceMat = mat({map: tex.fence, transparent: true, alphaTest: .35, side: T.DoubleSide, roughness: .5, metalness: .6, depthWrite: false})
  tex.fence.repeat.set(1, 1)
  for (const a of [-1, 1]) {
    const sec = [[i => a * (road[i].wall[a < 0 ? 0 : 1] + .3), .86], [i => a * (road[i].wall[a < 0 ? 0 : 1] + .3), 4.2]]
    const o = strip('Catch fence', sec, fenceMat, 3.5, 0, N); o.receiveShadow = false
    o.geometry.attributes.uv.array.forEach((v, k, arr) => { if (k % 2 === 0) arr[k] = v * 1.0 })
  }

  // ---------------------------------------------------------------- instanced details
  const dummy = new T.Object3D()
  function instances(geo, m, list, name, shadow = true) {
    if (!list.length) return null
    const im = new T.InstancedMesh(geo, m, list.length); geos.push(geo)
    list.forEach((it, k) => {
      dummy.position.set(it.x, it.z ?? level(it.x, it.y), -it.y); dummy.rotation.set(it.rx || 0, it.yaw || 0, 0); dummy.scale.set(it.sx || 1, it.sy || 1, it.sz || 1)
      dummy.updateMatrix(); im.setMatrixAt(k, dummy.matrix); if (it.color !== undefined) im.setColorAt(k, new T.Color(it.color))
    })
    im.castShadow = shadow; im.receiveShadow = true; im.name = name; group.add(im); return im
  }
  // fence posts
  const posts = []
  for (const a of [-1, 1]) for (let i = 0; i < N; i += 3) { const [x, y] = offset(i, a * (road[i].wall[a < 0 ? 0 : 1] + .32)); posts.push({x, y, z: level(x, y) + 2.1, sy: 4.3}) }
  instances(new T.BoxGeometry(.08, 1, .08), steel, posts, 'Fence posts', false)

  // tyre barriers in front of the wall where there is gravel
  const tyres = []
  for (const [side, a] of [[0, -1], [1, 1]]) for (let i = 0; i < N; i++) {
    if (road[i].run2[side] !== GRAVEL) continue
    for (let k = 0; k < Math.round(step / .62); k++) {
      const [x, y] = offF(i + k * .62 / step, a * (road[i].wall[side] - .55))
      for (let r = 0; r < 3; r++) tyres.push({x, y, z: level(x, y) + .13 + r * .25, sy: 1, color: (Math.floor((i * step + k * .62) / 2.5) % 2) ? 0x1a1c1e : r === 1 ? 0xd8ff52 : 0xf2f2ee})
    }
  }
  instances(new T.CylinderGeometry(.31, .31, .24, 10), mat({color: 0xffffff, roughness: .85}), tyres, 'Tyre wall')

  // brake boards before slow corners, chevrons on hairpins
  const boardTex = {}, boards = new T.Group(); group.add(boards)
  const board = (label, bg, fg) => boardTex[label + bg] || (boardTex[label + bg] = canvasTexture(renderer, 256, 128, g => { g.fillStyle = bg; g.fillRect(0, 0, 256, 128); g.fillStyle = fg; g.font = '900 96px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 128, 70) }, false))
  const plane = new T.PlaneGeometry(2, 1.05); geos.push(plane)
  const markers = []
  for (const c of corners) {
    const out = c.sign > 0 ? -1 : 1
    // boards count down to the end of the braking zone, only where it is a real stop (>45 km/h scrubbed)
    // and only on the approach straight, never inside the corner before
    if (c.brakeLength >= 40 && c.drop > 12.5) for (const d of [150, 100, 50]) {
      if (d > c.brakeLength + 60) continue
      const i = Math.round(c.brakeEnd - d / step)
      let bent = false
      for (let j = -5; j <= 5; j++) if (Math.abs(at(i + j).k) > 1 / 120) bent = true
      if (bent) continue
      const [x, y] = offset(i, out * 9.2)
      markers.push({x, y, i, label: d, h: 1.65})
      const o = new T.Mesh(plane, new T.MeshBasicMaterial({map: board(String(d), '#ffffff', '#161c20'), side: T.DoubleSide, toneMapped: false}))
      o.position.set(x, level(x, y) + 1.36, -y); o.rotation.y = -at(i).h; boards.add(o); mats.push(o.material)
    }
    if (c.radius < 45) for (let k = 0; k < 4; k++) {
      const i = c.start + 4 + k * 4, [x, y] = offset(i, out * (at(i).wall[out < 0 ? 0 : 1] - 1.8)), label = c.sign > 0 ? '❯' : '❮'
      markers.push({x, y, i, label, h: 1.9})
      const o = new T.Mesh(plane, new T.MeshBasicMaterial({map: board(label, '#e7ff52', '#161c20'), side: T.DoubleSide, toneMapped: false}))
      o.position.set(x, level(x, y) + 1.36, -y); o.rotation.y = -at(i).h; boards.add(o); mats.push(o.material)
    }
  }
  const markerPosts = markers.map(m => ({x: m.x, y: m.y, z: level(m.x, m.y) + .38, sy: .76}))
  instances(new T.BoxGeometry(.09, 1, .09), mat({color: 0x3c4748}), markerPosts, 'Board posts')

  // billboards along straights, outside the fence
  const brands = [['APEX GT', '#131e23', '#dbff56'], ['NORTHLINE TYRES', '#f4f4f0', '#1c2a33'], ['KESTREL OIL', '#c8352b', '#fff6e8'], ['VOLTA', '#1f4fb5', '#ffffff'], [track.name.toUpperCase(), '#0f1a1e', '#ffffff'], ['FAST LANE FM', '#ffd23a', '#111']]
  const signGeo = new T.PlaneGeometry(9, 2.2); geos.push(signGeo)
  let n = 0
  for (let i = 20; i < N; i += Math.round(70 / step)) {
    if (Math.abs(at(i).k) > 1 / 250) continue
    const a = (n % 2 ? 1 : -1), [x, y] = offset(i, a * (at(i).wall[a < 0 ? 0 : 1] + 2.2))
    if (tooClose(x, y, 16.5)) continue
    const [label, bg, fg] = brands[n++ % brands.length]
    const t = canvasTexture(renderer, 512, 128, g => { g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = fg; g.font = 'italic 900 70px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, 256, 68, 480) }, false)
    const o = new T.Mesh(signGeo, mat({map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .12}))
    o.position.set(x, level(x, y) + 2.2, -y); o.rotation.y = -at(i).h + (a > 0 ? -Math.PI / 2 : Math.PI / 2); o.castShadow = true; group.add(o)
    const legs = new T.Mesh(new T.BoxGeometry(9.2, 1.2, .2), stone); legs.position.set(x, level(x, y) + .5, -y); legs.rotation.y = o.rotation.y; group.add(legs); geos.push(legs.geometry)
  }

  // ---------------------------------------------------------------- start gantry & pit buildings
  const dark = mat({color: 0x172129, roughness: .6})
  // grid slots behind the line, staggered
  for (let k = 0; k < 12; k++) {
    const i = N - 5 - k * 4, side = k % 2 ? 1 : -1, a = at(i), [x, y] = offset(i, side * 3.4)
    const bar = new T.Mesh(new T.BoxGeometry(4, .02, .22), paint); geos.push(bar.geometry)
    bar.position.set(x, level(x, y) + .035, -y); bar.rotation.y = -a.h; bar.receiveShadow = true; group.add(bar)
    const [x2, y2] = offset(i - 1, side * 5.3), tick = new T.Mesh(new T.BoxGeometry(.18, .02, 2.2), paint); geos.push(tick.geometry)
    tick.position.set(x2, level(x2, y2) + .035, -y2); tick.rotation.y = -a.h; group.add(tick)
  }
  const box = (x, y, z, w, h, d, m, yaw = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); geos.push(o.geometry); o.position.set(x, level(x, y) + z, -y); o.rotation.y = yaw; o.castShadow = o.receiveShadow = true; group.add(o); return o }
  const s0 = at(0), yaw0 = -s0.h
  for (const a of [-1, 1]) { const [x, y] = offset(0, a * 13.7); box(x, y, 3.7, .55, 7.4, .75, dark, yaw0) }
  box(s0.x, s0.y, 6.6, 28, 2.2, .56, dark, yaw0)
  const title = canvasTexture(renderer, 1024, 128, g => { g.fillStyle = '#131e23'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#dbff56'; g.font = 'italic 900 84px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('APEX   /   ' + track.name.toUpperCase(), 512, 68, 990) }, false)
  for (const sgn of [1, -1]) {
    const o = new T.Mesh(new T.PlaneGeometry(18, 1.9), new T.MeshBasicMaterial({map: title, toneMapped: false})); mats.push(o.material); geos.push(o.geometry)
    o.position.set(s0.x - Math.sin(s0.h) * .3 * sgn, level(s0.x, s0.y) + 6.62, -(s0.y - Math.cos(s0.h) * .3 * sgn)); o.rotation.y = yaw0 + (sgn > 0 ? 0 : Math.PI); group.add(o)
  }
  const lights = []
  for (let k = 0; k < 5; k++) {
    const l = new T.Mesh(new T.CircleGeometry(.28, 16), new T.MeshBasicMaterial({color: 0x3a0a0a, toneMapped: false})); mats.push(l.material); geos.push(l.geometry)
    const w = -2.4 + k * 1.2, [x, y] = offset(0, w); l.position.set(x - Math.sin(s0.h) * .31, level(x, y) + 5.2, -(y - Math.cos(s0.h) * .31)); l.rotation.y = yaw0; group.add(l); lights.push(l)
  }
  box(s0.x - Math.sin(s0.h) * .1, s0.y - Math.cos(s0.h) * .1, 5.2, 6.6, .9, .2, dark, yaw0)

  // circuits without Blender scenery get a pit row and grandstands beside the start straight
  if (!track.props) {
    const solids = []
    const bx = (x, y, z, w, h, d, color) => solids.push([x, y, z, w, h, d, color])
    for (let i = 0; i < 13; i++) {
      const y = i * 9 + 1
      bx(22, y, 3.2, 12, 6.4, 8.94, 0x555f63); bx(15.85, y, 4.35, .4, 1.7, 8.85, 0x264456)
      bx(15.33, y, 5.65, 1.55, .3, 9, 0xc4d550); bx(15.42, y, 6.58, 2, .25, 9, 0xcbd1d2)
      for (let j = -1; j < 2; j++) bx(15.62, y + j * 2.9, 1.55, .8, 2.9, 2.72, 0x232c33)
    }
    for (let j = 0; j < 10; j++) for (const y of [16, 49, 82]) bx(-17 - j * .86, y, .3 + j * .37, 1, .55, 32, j % 3 ? 0x3d576a : 0xbabdbd)
    const im = new T.InstancedMesh(new T.BoxGeometry(), mat({roughness: .8}), solids.length)
    solids.forEach(([x, y, z, w, h, d, c], k) => { dummy.position.set(x, level(x, y) + z, -y); dummy.rotation.set(0, 0, 0); dummy.scale.set(w, h, d); dummy.updateMatrix(); im.setMatrixAt(k, dummy.matrix); im.setColorAt(k, new T.Color(c)) })
    im.castShadow = im.receiveShadow = true; group.add(im)
    // spectators on the Glenmore terraces
    const crowd = []
    for (let j = 1; j < 10; j++) for (const y0 of [16, 49, 82]) for (let k = -15; k < 15; k += .8) if (rand() < .6) crowd.push({x: -17 - j * .86, y: y0 + k, z: level(-17 - j * .86, y0 + k) + .3 + j * .37 + .55, sx: .4, sy: .6, sz: .35, color: [0x2f6fb5, 0xd8ff52, 0xe7e7e7, 0xc8352b, 0x333333][rand() * 5 | 0]})
    instances(new T.BoxGeometry(1, 1, 1), mat({roughness: .9}), crowd, 'Crowd', false)
  }

  // ---------------------------------------------------------------- terrain
  const size = Math.max(2400, bounds.r * 2 + 2200), segs = 300
  const hill = new T.PlaneGeometry(size, size, segs, segs); hill.rotateX(-Math.PI / 2); hill.translate(bounds.cx, 0, -bounds.cy)
  const v = hill.attributes.position, colors = []
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i), y = -v.getZ(i), d = near(x, y)
    const far = Math.max(0, d - 260)
    const ridge = far * (.22 + .12 * Math.cos(x * .011) + .08 * Math.sin(y * .017)) + 30 * smooth(300, 900, far) * (.6 + .4 * Math.sin(x * .004 + y * .003))
    v.setY(i, level(x, y) - .22 + ridge)
    const tone = .82 + .18 * Math.sin(x * .013) * Math.cos(y * .011) + .08 * Math.sin((x + y) * .05) - .1 * smooth(500, 1500, far)
    const c = groundTint.clone().multiplyScalar(tone)
    if (far > 400) c.lerp(new T.Color(th.far), smooth(400, 1100, far) * .6)
    colors.push(c.r, c.g, c.b)
  }
  hill.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const turf = groundTex.clone(); turf.repeat.set(size / 14, size / 14); turf.needsUpdate = true
  mesh(hill, mat({map: turf, vertexColors: true}), 'Valley')

  // two mountain rings for the horizon: forested foothills in front, taller blue ridges behind,
  // each shaded from a dark base to a lighter crest (snow on the tallest far peaks)
  const ridgeRing = (radius, base, amp, seedA, near) => {
    const ring = new T.CylinderGeometry(radius, radius, 1, 384, 6, true)
    const rp = ring.attributes.position, col = []
    const tone = th.rock ? new T.Color(th.rock).lerp(new T.Color(cond.mountain), .3) : new T.Color(cond.mountain), foot = new T.Color(th.rock ? th.far : near ? 0x2f4433 : 0x4a5d6a).lerp(tone, near ? .25 : .45), snow = new T.Color(0xf2f5f7)
    for (let i = 0; i < rp.count; i++) {
      const x = rp.getX(i), z = rp.getZ(i), a = Math.atan2(z, x), f = rp.getY(i) + .5
      const peak = base + amp * (.5 + .5 * Math.sin(a * 4 + seedA)) * (.55 + .3 * Math.sin(a * 11 + seedA * 2) + .15 * Math.sin(a * 37 + seedA))
      rp.setY(i, -40 + (peak + 40) * f)
      const c = foot.clone().lerp(tone.clone().multiplyScalar(near ? .8 : 1.12), Math.pow(f, 1.4))
      if (!near && !th.rock && peak > base + amp * .55 && f > .86) c.lerp(snow, .75 * Math.min(1, (f - .86) / .1))
      col.push(c.r, c.g, c.b)
    }
    ring.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    ring.translate(bounds.cx, 0, -bounds.cy)
    const m = mesh(ring, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide, fog: true}), near ? 'Foothills' : 'Mountains', false); mats.push(m.material)
  }
  ridgeRing(size * .62, 150 * th.mountains, 260 * th.mountains, 1, false)
  ridgeRing(size * .5, 40 * th.mountains, 110 * th.mountains, 3.7, true)
  if (th.volcano) {
    // a lone snow-capped volcano on the horizon, beyond the end of the main straight
    const cone = new T.CylinderGeometry(110, 1300, 480, 96, 12, true), cp = cone.attributes.position, cc = []
    const rock = new T.Color(0x56677a), snowC = new T.Color(0xf4f7fa), sky = new T.Color(cond.fog)
    for (let i = 0; i < cp.count; i++) {
      const y = cp.getY(i), f = (y + 240) / 480, a = Math.atan2(cp.getZ(i), cp.getX(i))
      // concave flanks like a stratovolcano
      const k = 1 - Math.pow(1 - f, 1.8); cp.setX(i, cp.getX(i) * (1 - .35 * k) / (1 - .35 * f + 1e-6) * (f < 1 ? 1 : 1)); cp.setZ(i, cp.getZ(i) * (1 - .35 * k) / (1 - .35 * f + 1e-6))
      const streak = .5 + .5 * Math.sin(a * 23) * Math.sin(a * 7)
      const c = rock.clone().lerp(snowC, smooth(.62 - streak * .12, .72 - streak * .1, f)).lerp(sky, .42)
      cc.push(c.r, c.g, c.b)
    }
    cone.setAttribute('color', new T.Float32BufferAttribute(cc, 3))
    const s0 = at(0), dist = size * .58
    cone.translate(bounds.cx + Math.sin(s0.h) * dist, 225, -(bounds.cy + Math.cos(s0.h) * dist))
    const m = mesh(cone, new T.MeshBasicMaterial({vertexColors: true, fog: false}), 'Volcano', false); mats.push(m.material)
  }

  // ---------------------------------------------------------------- trees and bushes
  const trees = [], bushes = [], scenery = []
  const range = size * .42
  for (let k = 0; k < 9000 * th.trees && trees.length < 4200 * th.trees; k++) {
    // clustered: pick a clump centre then scatter
    const cx = bounds.cx + (rand() - .5) * 2 * range, cy = bounds.cy + (rand() - .5) * 2 * range
    const clump = 3 + (rand() * 9 | 0)
    for (let j = 0; j < clump; j++) {
      const x = cx + (rand() - .5) * 60, y = cy + (rand() - .5) * 60, d = near(x, y)
      if (d < 26 || propsNear(x, y)) continue
      const h = 8 + rand() * 13
      trees.push({x, y, h, type: rand() < th.conifer ? 0 : 1})
      if (d < 260) scenery.push({x, y, h})
    }
  }
  for (let k = 0; k < 2600 * th.bush; k++) {
    const i = rand() * N | 0, a = rand() < .5 ? -1 : 1, w = 17 + rand() * 9, [x, y] = offset(i, a * w)
    if (near(x, y) < 19) continue   // clear of the barrier even for the widest bush
    bushes.push({x, y, z: level(x, y) + .2, sx: 1 + rand() * 1.6, sy: .7 + rand() * .8, sz: 1 + rand() * 1.6, yaw: rand() * 6, color: th.scrub ? new T.Color().setHSL(.1 + rand() * .05, .3, .3 + rand() * .1).getHex() : new T.Color().setHSL(.22 + rand() * .08, .35, .14 + rand() * .1).getHex()})
  }
  const foliage = mat({roughness: .85, flatShading: true})
  const cone = new T.ConeGeometry(1, 1, 7)
  for (let tier = 0; tier < 3; tier++) instances(cone, foliage, trees.filter(t => t.type === 0).map(t => ({x: t.x, y: t.y, z: level(t.x, t.y) + t.h * (.32 + .22 * tier), sx: t.h * (.26 - .06 * tier), sy: t.h * (.5 - .08 * tier), sz: t.h * (.26 - .06 * tier), yaw: rand() * 6, color: new T.Color().setHSL(.27 + rand() * .07, .3 + rand() * .2, .1 + rand() * .07).getHex()})), 'Conifers')
  const blob = new T.IcosahedronGeometry(1, 1)
  const bp = blob.attributes.position; for (let i = 0; i < bp.count; i++) { const f = 1 + (Math.sin(bp.getX(i) * 5) * .12 + Math.cos(bp.getY(i) * 4) * .1); bp.setXYZ(i, bp.getX(i) * f, bp.getY(i) * f, bp.getZ(i) * f) }
  const broad = trees.filter(t => t.type === 1)
  instances(blob, foliage, broad.map(t => ({x: t.x, y: t.y, z: level(t.x, t.y) + t.h * .62, sx: t.h * .36, sy: t.h * .34, sz: t.h * .36, yaw: rand() * 6, color: new T.Color().setHSL(.2 + rand() * .1, .35 + rand() * .2, .14 + rand() * .1).getHex()})), 'Broadleaf')
  instances(new T.CylinderGeometry(.12, .2, 1, 6), mat({color: 0x4a3a2c}), trees.map(t => ({x: t.x, y: t.y, z: level(t.x, t.y) + t.h * .18, sx: .5 + t.h * .03, sy: t.h * .38, sz: .5 + t.h * .03})), 'Trunks')
  instances(new T.IcosahedronGeometry(1, 0), foliage, bushes, 'Bushes', false)

  function tooClose(x, y, r) { return near(x, y) < r }
  function propsNear(x, y) {
    // keep the start straight surroundings clear for buildings
    const s = at(0), dx = x - s.x, dy = y - s.y, along = dx * Math.sin(s.h) + dy * Math.cos(s.h), across = Math.abs(dx * Math.cos(s.h) - dy * Math.sin(s.h))
    return along > -140 && along < 200 && across < 110
  }

  return {
    group, scenery, markers, lights,
    // standing water: darker, glossier tarmac as the track gets wet (0 dry .. 1 soaked)
    wetness(w) {
      roadMat.roughness = .88 - .62 * w; roadMat.metalness = .08 * w; roadMat.color.setScalar(1 - .42 * w)
      asphalt.roughness = .9 - .55 * w; asphalt.color.set(0xd2d2cf).multiplyScalar(1 - .3 * w)
      kerbMat.roughness = .6 - .4 * w
    },
    dispose() { group.removeFromParent(); geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()) },
  }
}

// fractional-index offset from the centreline
function offF(f, w) {
  const i = Math.floor(f), t = f - i, [x0, y0] = offset(i, w), [x1, y1] = offset(i + 1, w)
  return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]
}

// distance from (x, y) to the nearest road point: spatial hash nearby, coarse scan far away
// effective distance from (x, y) to the road: centreline distance minus how far the run-off there
// reaches beyond the standard 15 m, so scenery keeps clear of wide run-off areas
export function nearRoad() {
  const B = 30, hash = new Map(), coarse = []
  for (let i = 0; i < N; i += 2) { const p = road[i], k = Math.floor(p.x / B) * 100003 + Math.floor(p.y / B); (hash.get(k) || hash.set(k, []).get(k)).push(p) }
  for (let i = 0; i < N; i += 10) coarse.push(road[i])
  const extra = p => Math.max(0, Math.max(p.wall[0], p.wall[1]) - 15)
  return (x, y) => {
    const cx = Math.floor(x / B), cy = Math.floor(y / B)
    let best = 1e9
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const list = hash.get((cx + a) * 100003 + cy + b); if (!list) continue
      for (const p of list) { const d = Math.hypot(p.x - x, p.y - y) - extra(p); if (d < best) best = d }
    }
    if (best < 80) return best
    for (const p of coarse) { const d = Math.hypot(p.x - x, p.y - y) - extra(p); if (d < best) best = d }
    return best
  }
}
void wrap; void reversed
