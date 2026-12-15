import {build, CONDITIONS, VIEWS} from './circuit.js'
import * as H from './handling.js'
import {TRACKS} from './tracks.js'
import {buildLayout} from './layout.js'
import {raceAudio} from './raceaudio.js'
import {createWeather} from './weather.js'
const {spawn, tick, shift, at, offset, wrap, clamp, advice, flyingStart} = H
const $ = id => document.getElementById(id)

// ---------------------------------------------------------------- settings
const DEFAULTS = {volume: 70, abs: 2, tc: 2, assist: true, hints: true, ghost: true, wing: 'medium', car: 'temerario', quality: 'high', sens: 100, dead: 6, gamma: 140, tilt: false, track: 'glenmore', dir: 'f', cond: 'day', bindings: {}}
const store = {
  get(k, d) { try { const v = localStorage.getItem('apexgt.' + k); return v === null ? d : JSON.parse(v) } catch { return d } },
  set(k, v) { try { localStorage.setItem('apexgt.' + k, JSON.stringify(v)) } catch { /* private mode */ } },
}
const S = {...DEFAULTS, ...store.get('settings', {})}
if (matchMedia('(pointer:coarse)').matches && !store.get('settings', null)) S.quality = 'medium'
const save = () => store.set('settings', S)
H.setAero(S.wing); H.setCar(S.car)
// migrate the original single best time
try { const old = Number(localStorage.glenmore1); if (old && !store.get('best.glenmore:f:dry', null)) store.set('best.glenmore:f:dry', {time: old, splits: []}) } catch { /* ignore */ }

// ---------------------------------------------------------------- 2D fallback renderer
const canvas = $('world'), g = canvas.getContext('2d', {alpha: true}), img = new Image()
const poses = [-10, -5, 0, 5, 10].map(deg => { const i = new Image(); i.src = 'yaw' + deg + '.webp'; return i })
img.src = 'yaw0.webp'
let W, Hh, F, horizon
function resize() { const d = Math.min(devicePixelRatio, 1.5, 2100 / innerWidth); W = canvas.width = Math.round(innerWidth * d); Hh = canvas.height = Math.round(innerHeight * d); F = Math.min(Hh * 1.1, Math.max(W * .73, Hh * .65)); g.imageSmoothingQuality = 'high' }
addEventListener('resize', resize); resize()
let seed = 817; const R = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
function surface(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
const ridge = surface(2800, 500), sky2 = ridge.getContext('2d')
for (let k = 0; k < 4; k++) {
  sky2.fillStyle = ['#a5bac4', '#839dab', '#637f81', '#455f59'][k]; sky2.beginPath(); sky2.moveTo(0, 500)
  for (let x = 0; x <= 2800; x += 2) { const u = x * Math.PI / 1400; sky2.lineTo(x, 235 + k * 55 + Math.sin(4 * u + k) * 39 + Math.cos(11 * u + 2 * k) * 19 + Math.sin(19 * u) * 7 + R() * (k + 1) * 3) }
  sky2.lineTo(2800, 500); sky2.fill()
}
const firs = Array.from({length: 7}, (_, i) => {
  const t = surface(140, 240), c = t.getContext('2d'); c.fillStyle = '#59493d'; c.fillRect(66, 95, 8, 145)
  for (let j = 0; j < 800; j++) { const y = R() * 188 + 5, x = 70 + (R() - .5) * (y * .56 + 6); c.fillStyle = 'hsl(' + (92 + i * 6) + ',27%,' + (14 + R() * 14 + (x < 63 ? 7 : 0)) + '%)'; c.beginPath(); c.arc(x, y, R() * 7 + 2, 0, Math.PI * 2); c.fill() }
  return t
})
let scenery = [], markers = []
function scenery2D() {
  scenery = []; seed = 817
  for (let i = 0; i < H.N; i += 3) for (const sign of [-1, 1]) {
    const [x, y] = offset(i, sign * (23 + R() * 17)); if (H.track.id === 'glenmore' && !H.reversed && i < 75 && sign === 1) continue
    scenery.push({x, y, h: 7 + R() * 13, img: firs[Math.floor(R() * 7)]})
  }
}
const texture = surface(256, 256), grain = texture.getContext('2d'), noise = grain.createImageData(256, 256)
for (let i = 0; i < noise.data.length; i += 4) { noise.data.fill(R() < .5 ? 0 : 255, i, i + 3); noise.data[i + 3] = R() * 15 } grain.putImageData(noise, 0, 0)
const pattern = g.createPattern(texture, 'repeat')
let eyeX, eyeY, cs, sn, height
function project(x, y, z = 0) {
  const dx = x - eyeX, dy = y - eyeY, d = dx * sn + dy * cs
  if (d < .4) return null
  const scale = F / d; return [W / 2 + (dx * cs - dy * sn) * scale, horizon + (height - z) * scale, scale]
}
function poly(pts, color) { if (pts.some(v => !v)) return; g.fillStyle = color; g.beginPath(); for (const v of pts) g.lineTo(v[0], v[1]); g.closePath(); g.fill() }
function roadView() {
  const hood = view >= 2 ? 1 : 0
  const a = car.h - (hood ? 0 : clamp(car.r * .11 + Math.atan2(car.v, Math.max(car.u, 8)) * .32, -.175, .175))
  sn = Math.sin(a); cs = Math.cos(a)
  const behind = hood ? -.92 : 7.6
  eyeX = car.x - behind * sn; eyeY = car.y - behind * cs; height = hood ? 1.09 : 2.95
  horizon = Hh * (hood ? .455 : .365) + car.ax * .001 * Hh
  const bg = g.createLinearGradient(0, 0, 0, horizon); bg.addColorStop(0, '#6194c4'); bg.addColorStop(.82, '#e1ebed'); bg.addColorStop(1, '#ffecce')
  g.fillStyle = bg; g.fillRect(0, 0, W, Hh)
  const w = F * 4, origin = -(a / (Math.PI * 2) % 1 + 1) % 1 * w
  for (let x = origin; x < W; x += w) g.drawImage(ridge, x, horizon - w * .165, w, w * .179)
  g.fillStyle = '#78874d'; g.fillRect(0, horizon, W, Hh)
  let prev = null
  for (let j = 180; j >= -10; j--) {
    const i = (car.i + j + H.N) % H.N, b = at(i)
    const pt = (w, z = 0) => project(b.x + b.dy * w, b.y - b.dx * w, z)
    const line = [-15, -9, -7.55, -6.9, -6.72, -3.9, -2.5, 2.5, 3.9, 6.72, 6.9, 7.55, 9, 15].map(w => pt(w))
    if (prev) {
      const draw = (l, r, c) => poly([line[l], line[r], prev[r], prev[l]], c)
      draw(0, 13, (i >> 2) % 2 ? '#899750' : '#85944d')
      draw(1, 12, '#666966')
      draw(2, 11, i % 4 ? '#494d4e' : '#4a4e4f')
      draw(5, 6, '#45494a'); draw(7, 8, '#45494a')
      for (const side of [0, 1]) {
        let l = side ? 10 : 2; if (b.kerb[side]) draw(l, l + 1, i % 4 < 2 ? '#e35239' : '#e7e5d7'); l = side ? 9 : 3; draw(l, l + 1, '#fdfcec')
      }
      if (i === 0) for (let k = 0; k < 20; k++) { const x = -6.7 + k * .67; poly([pt(x), pt(x + .67), project(...offset(1, x + .67)), project(...offset(1, x))], k % 2 ? '#191c1f' : 'white') }
    }
    prev = line
  }
  g.fillStyle = pattern; g.fillRect(0, horizon, W, Hh - horizon)
  const objects = []
  for (const obj of [...scenery, ...markers]) { const p = project(obj.x, obj.y); if (p && p[2] > F / 390 && p[0] > -p[2] * 8 && p[0] < W + p[2] * 8) objects.push({...obj, p}) }
  objects.sort((a, b) => a.p[2] - b.p[2])
  for (const {p: [x, y, k], h, img, label} of objects) {
    const d = k * h
    if (img) { g.drawImage(img, x - d * .29, y - d, d * .58, d); continue }
    g.fillStyle = '#383d40'; g.fillRect(x - k * .04, y - d, k * .08, d)
    g.fillStyle = typeof label === 'number' ? '#fbfaf3' : '#fcde3c'; g.fillRect(x - d * .48, y - d, d * .96, d * .57)
    g.fillStyle = '#141820'; g.font = '900 ' + d * .43 + 'px Arial'; g.textAlign = 'center'; g.fillText(label, x, y - d * .56)
  }
  for (const sign of [-1, 1]) for (let j = 142; j >= -9; j--) {
    const i = (car.i + j + H.N) % H.N
    const a = offset(i, sign * 15), b = offset(i + 1, sign * 15)
    const block = (lo, hi, color) => poly([project(...a, lo), project(...b, lo), project(...b, hi), project(...a, hi)], color)
    block(0, 1, i % 16 < 8 ? '#263538' : '#c8d543'); block(1, 1.09, '#f1f0eb')
    if (i % 3 === 0) block(1.09, 1.15, '#505757')
  }
  const A = offset(0, -14), B = offset(0, 14)
  for (const p of [A, B]) { const l = project(...p), r = project(...p, 7.5); if (l && r) { g.fillStyle = '#21282d'; g.fillRect(l[0], r[1], l[2] * .36, l[1] - r[1]) } }
  const l = project(...A, 7.6), r = project(...B, 7.6)
  if (l && r && r[0] > l[0] && l[2] > F / 250) {
    poly([l, r, project(...B, 5.6), project(...A, 5.6)], '#152225')
    g.fillStyle = '#daff59'; g.textAlign = 'center'; g.font = 'italic 900 ' + l[2] * 1.3 + 'px Arial'; g.fillText('APEX   /   ' + H.track.name.toUpperCase(), (l[0] + r[0]) / 2, l[1] + l[2] * 1.45)
  }
  if (!hood && img.naturalWidth) {
    const k = clamp(Math.round((a - car.h) * 180 / Math.PI / 5), -2, 2), pic = poses[k + 2].naturalWidth ? poses[k + 2] : img
    const w = F * .49, h = .8 * w, y = horizon + F * .31
    g.save(); g.translate(W / 2, y); g.rotate(-car.ay * .0016)
    g.fillStyle = '#080d11a1'; g.beginPath(); g.ellipse(k * w * .027, h * .337, w * .37, h * .118, 0, 0, Math.PI * 2); g.fill()
    g.drawImage(pic, -w / 2, -h / 2, w, h)
    if (car.brake > .07) {
      const lamps = [[[61, 169], [207, 178]], [[77, 172], [226, 177]], [[95, 174], [245, 174]], [[113, 177], [263, 172]], [[133, 178], [279, 169]]]
      g.scale(w / 340, h / 272); g.translate(-170, -136)
      g.strokeStyle = '#ff2531'; g.lineWidth = 1.8; g.lineJoin = 'round'
      for (const [x, y] of lamps[k + 2]) { g.save(); g.translate(x, y); g.rotate(-k * .037); g.beginPath(); g.moveTo(-14, -3); g.lineTo(12, -4); g.lineTo(16, 0); g.lineTo(12, 4); g.lineTo(-12, 4); g.lineTo(-16, 0); g.closePath(); g.stroke(); g.restore() }
    }
    g.restore()
  }
}

// ---------------------------------------------------------------- session state
// pose before the last physics step: frames are drawn between steps so the car moves evenly at any refresh rate
const prevPose = {x: 0, y: 0, h: 0}
let car, view = 0, active = false, muted = false, last = 0, acc = 0, message = '', hold = 0, messageClass = ''
let engine = null, loading = false, ready = false
let best = null, board = [], cur = null, ghostRec = [], sectorBest = [], lastSplits = []
const audio = raceAudio(() => active && !muted, () => S.volume / 100, H.currentCar().sound)
// grip comes from the live track: rubber, temperature and water (weather.js)
let wx = null, wxShown = 0
const settings = () => ({abs: Number(S.abs), tc: Number(S.tc), assist: !!S.assist, grip: wx ? wx.grip() : CONDITIONS[S.cond].grip})
const surfaceTag = () => CONDITIONS[S.cond].dynamic ? 'mixed' : CONDITIONS[S.cond].wet ? 'wet' : 'dry'
const carTag = () => S.car === 'temerario' ? '' : ':' + S.car
const key = () => `${S.track}:${S.dir}:${surfaceTag()}${carTag()}`
const time = t => Math.floor(t / 60) + ':' + (t % 60).toFixed(3).padStart(6, '0')
const short = t => t >= 60 ? time(t) : t.toFixed(3)

function loadRecords() {
  best = store.get('best.' + key(), null)
  board = store.get('board.' + key(), [])
  sectorBest = best?.splits?.length ? [best.splits[0], best.splits[1] - best.splits[0], best.splits[2] - best.splits[1]] : []
  if (best?.ghost) best.ghostF = Float32Array.from(best.ghost)
  if (best?.trace) best.traceF = Float32Array.from(best.trace)
}
function newLapRecording() { cur = new Float32Array(H.N).fill(-1); ghostRec = [] }

function selectTrack() {
  const def = TRACKS.find(t => t.id === S.track) || TRACKS[0]
  H.setTrack(def, S.dir === 'r')
  wx = createWeather(CONDITIONS[S.cond] || CONDITIONS.day, H.length)
  scenery2D(); markers = []
  loadRecords(); restart(false)
  renderMenu()
}
function restart(announce = true) {
  const fs = flyingStart(), auto = car ? car.auto : true
  car = spawn(fs.i, fs.speed); car.auto = auto
  newLapRecording(); lastSplits = []
  if (announce) { message = 'Flying lap · cross the line to start'; hold = 2 }
}
function recover() {
  const lap = car.lap, auto = car.auto, clock = car.clock, splits = car.splits
  car = spawn(car.i); car.auto = auto; car.invalid = !!lap; car.lap = lap; car.clock = clock; car.splits = splits
  if (lap) car.gate = Math.min(2, splits.length)
  message = 'Recovered · lap invalid'; hold = 2.3
}

function finish(t, bad, splits) {
  const secs = [splits[0], splits[1] - splits[0], splits[2] - splits[1]]
  lastSplits = secs
  if (bad) { message = 'Lap invalid · ' + time(t); messageClass = ''; hold = 3.5; newLapRecording(); return }
  const entry = {time: t, splits, date: Date.now(), aids: `${H.currentCar().short} · ${S.wing[0].toUpperCase() + S.wing.slice(1)} wing · ABS ${['off', 'low', 'high'][S.abs]} · TC ${['off', 'low', 'high'][S.tc]}${S.assist ? '' : ' · no assist'}`}
  board.push(entry); board.sort((a, b) => a.time - b.time); board = board.slice(0, 10); store.set('board.' + key(), board)
  if (!best || t < best.time) {
    const trace = Array.from(cur, (v, i) => v < 0 ? (cur[Math.max(0, i - 1)] || 0) : +v.toFixed(3))
    best = {time: t, splits, trace, ghost: ghostRec.map(v => +v.toFixed(2))}
    store.set('best.' + key(), best); loadRecords()
    message = 'Personal best · ' + time(t); messageClass = 'pb'; engine?.flash(0xd8ff52); audio.beep(1320, .25)
  } else { message = time(t) + '  (+' + (t - best.time).toFixed(3) + ')'; messageClass = '' }
  secs.forEach((s, k) => { if (!sectorBest[k] || s < sectorBest[k]) sectorBest[k] = s })
  hold = 4; newLapRecording()
}

// ---------------------------------------------------------------- menus and panels
// small outline of every circuit for the track cards, straight from the layout data (no track build)
const outlines = {}
function outline(pts) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const k = 88 / Math.max(x1 - x0, y1 - y0), ox = 50 - (x1 - x0) * k / 2, oy = 50 + (y1 - y0) * k / 2
  const P = ([x, y]) => (ox + (x - x0) * k).toFixed(1) + ' ' + (oy - (y - y0) * k).toFixed(1)
  const step = Math.max(1, Math.floor(pts.length / 220))
  const d = pts.filter((_, i) => i % step === 0).map((p, i) => (i ? 'L' : 'M') + P(p)).join('')
  const [cx, cy] = P(pts[0]).split(' ')
  return `<svg viewBox="0 0 100 100" aria-hidden=true><path d="${d}Z"/><circle cx="${cx}" cy="${cy}" r=5 /></svg>`
}
for (const t of TRACKS) outlines[t.id] = outline(t.points || buildLayout(t.segments, 20).points)
const bestFor = id => store.get(`best.${id}:${S.dir}:${surfaceTag()}${carTag()}`, null)

function renderMenu() {
  const def = H.track
  const [a, ...rest] = def.name.toUpperCase().split(' ')
  $('title').innerHTML = a + '<br><b>' + rest.join(' ') + '</b>'
  $('title').style.fontSize = Math.max(a.length, rest.join(' ').length) > 10 ? 'clamp(36px,4.6vw,72px)' : ''
  $('facts').textContent = `${H.currentCar().short} · ${(H.length / 1000).toFixed(2)} km · ${H.corners.length} corners · ${CONDITIONS[S.cond].name}${S.dir === 'r' ? ' · Reverse' : ''}`
  $('tracks').innerHTML = TRACKS.map(t => { const pb = bestFor(t.id); return `<button data-id=${t.id} class="${t.id === S.track ? 'on' : ''}" title="${t.blurb}">${outlines[t.id]}<div><strong>${t.name}</strong><em>${pb ? 'Best ' + time(pb.time) : 'No lap set'}</em></div></button>` }).join('')
  $('tip').textContent = def.blurb
  for (const b of $('tracks').children) b.onclick = () => { S.track = b.dataset.id; save(); change() }
  $('direction').value = S.dir; $('conditions').value = S.cond; $('car').value = S.car
  $('version').textContent = engine ? '3D · ' + VIEWS.join(' / ') : 'Lightweight view'
}
$('conditions').innerHTML = Object.entries(CONDITIONS).map(([k, c]) => `<option value=${k}>${c.name}${c.dynamic ? ' · rain comes and goes' : c.wet ? ' · less grip' : ''}</option>`).join('')
$('car').innerHTML = Object.entries(H.CARS).map(([k, c]) => `<option value=${k}>${c.name}</option>`).join('')
$('car').onchange = async e => {
  S.car = e.target.value; save(); H.setCar(S.car); audio.setCar?.(H.currentCar().sound)
  if (engine) { $('version').textContent = 'Loading ' + H.currentCar().short + '…'; loading = true
    await engine.setCar(S.car, f => { $('version').textContent = 'Loading ' + H.currentCar().short + ' · ' + Math.round(f * 100) + '%' }); loading = false }
  $('tip').textContent = H.currentCar().blurb; loadRecords(); renderMenu(); $('tip').textContent = H.currentCar().blurb
}
$('direction').onchange = e => { S.dir = e.target.value; save(); change() }
$('conditions').onchange = e => { S.cond = e.target.value; save(); change() }
async function change() {
  selectTrack()
  if (engine) { loading = true; $('version').textContent = 'Building circuit…'; await new Promise(r => setTimeout(r, 30)); await engine.loadTrack(S.cond); loading = false; renderMenu() }
}

function openPanel(id) { for (const p of document.querySelectorAll('.panel')) p.hidden = p.id !== id; if (id === 'board') renderBoard() }
for (const p of document.querySelectorAll('.panel')) p.querySelector('.close').onclick = () => { p.hidden = true; binding = null }
$('open-settings').onclick = () => openPanel('settings')
$('open-board').onclick = () => openPanel('board')
for (const t of document.querySelectorAll('.tabs button')) t.onclick = () => {
  for (const b of document.querySelectorAll('.tabs button')) b.classList.toggle('on', b === t)
  for (const s of document.querySelectorAll('#settings section')) s.hidden = s.dataset.tab !== t.dataset.tab
}
function renderBoard() {
  $('board-key').textContent = `${H.currentCar().short} · ${H.track.name} · ${S.dir === 'r' ? 'reverse' : 'forward'} · ${surfaceTag() === 'wet' ? 'damp' : surfaceTag()}`
  $('board-rows').innerHTML = board.length ? board.map((e, k) => `<tr class="${best && e.time === best.time ? 'me' : ''}"><td>${k + 1}</td><td>${time(e.time)}</td>${[0, 1, 2].map(j => `<td>${(j ? e.splits[j] - e.splits[j - 1] : e.splits[0])?.toFixed(2) ?? '—'}</td>`).join('')}<td>${e.aids || ''}</td><td>${new Date(e.date).toLocaleDateString()}</td></tr>`).join('') : '<tr><td colspan=7>No laps yet. Set one!</td></tr>'
}
$('board-clear').onclick = () => { if (!confirm('Clear the laps and ghost stored for this track, direction and conditions?')) return; store.set('board.' + key(), []); store.set('best.' + key(), null); loadRecords(); renderBoard(); renderMenu() }

// settings bindings
function bindRange(id, fmt, onchange) {
  const el = $(id), out = el.parentElement.querySelector('output')
  el.value = S[id]; if (out) out.textContent = fmt(S[id])
  el.oninput = () => { S[id] = Number(el.value); if (out) out.textContent = fmt(S[id]); save(); onchange?.() }
}
bindRange('volume', v => v + '%'); bindRange('sens', v => v + '%'); bindRange('dead', v => v + '%'); bindRange('gamma', v => (v / 100).toFixed(2))
for (const id of ['abs', 'tc']) { $(id).value = S[id]; $(id).onchange = () => { S[id] = Number($(id).value); save() } }
for (const id of ['assist', 'hints', 'ghost']) { $(id).checked = S[id]; $(id).onchange = () => { S[id] = $(id).checked; save() } }
$('wing').value = S.wing; $('wing').onchange = () => { S.wing = $('wing').value; save(); H.setAero(S.wing) }
$('quality').value = S.quality; $('quality').onchange = () => { S.quality = $('quality').value; save(); engine?.setQuality(S.quality) }
$('tilt').checked = S.tilt
$('tilt').onchange = async () => {
  S.tilt = $('tilt').checked
  if (S.tilt && typeof DeviceOrientationEvent?.requestPermission === 'function') {
    try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') S.tilt = false } catch { S.tilt = false }
  }
  $('tilt').checked = S.tilt; save(); document.body.classList.toggle('tilt', S.tilt)
}

// ---------------------------------------------------------------- input
let keys = {}, old = [], tilt = 0, binding = null
addEventListener('deviceorientation', e => {
  const angle = screen.orientation?.angle ?? window.orientation ?? 0
  const raw = Math.abs(angle) === 90 ? (e.beta || 0) * (angle === 90 ? 1 : -1) : (e.gamma || 0)
  tilt = clamp(raw / 28, -1, 1)
})
function pads() { try { return Array.from(navigator.getGamepads()).filter(Boolean) } catch { return [] } }
function startBind(kind) {
  const p = pads()
  if (!p.length) { $('bind-msg').textContent = 'No controller found. Press a button on it first.'; return }
  binding = {kind, base: p.map(pad => Array.from(pad.axes)), t: performance.now()}
  $('bind-msg').textContent = kind === 'steer' ? 'Turn the wheel or stick fully to the right…' : `Press the ${kind === 'gas' ? 'throttle' : 'brake'} fully…`
}
$('bind-steer').onclick = () => startBind('steer'); $('bind-gas').onclick = () => startBind('gas'); $('bind-brake').onclick = () => startBind('brake')
$('bind-reset').onclick = () => { const p = pads()[0]; if (p) delete S.bindings[p.id]; save(); $('bind-msg').textContent = 'Using the default layout.' }
function pollBinding() {
  if (!binding) return
  const p = pads()
  for (let n = 0; n < p.length; n++) p[n].axes.forEach((v, a) => {
    const base = binding.base[n]?.[a] ?? 0
    if (binding && Math.abs(v - base) > .6) {
      const id = p[n].id, b = S.bindings[id] = S.bindings[id] || {}
      b[binding.kind] = binding.kind === 'steer' ? {axis: a, center: base, sign: Math.sign(v - base)} : {axis: a, rest: base, full: v > base ? 1 : -1}
      save(); $('bind-msg').textContent = `${binding.kind === 'steer' ? 'Steering' : binding.kind === 'gas' ? 'Throttle' : 'Brake'} bound to axis ${a}.`; binding = null
    }
  })
  if (binding && performance.now() - binding.t > 8000) { $('bind-msg').textContent = 'Nothing moved. Try again.'; binding = null }
}
function shape(x) {
  const dz = S.dead / 100, mag = Math.max(0, (Math.abs(x) - dz) / (1 - dz))
  return clamp(Math.sign(x) * Math.pow(mag, S.gamma / 100) * S.sens / 100, -1, 1)
}
function controls() {
  const list = pads(), pad = list.find(p => S.bindings[p.id]) || list.find(p => p.mapping === 'standard') || list[0]
  const bind = pad && S.bindings[pad.id]
  const btn = i => pad?.buttons[i]?.value || 0
  if (pad) for (const [i, k] of [[4, 'KeyQ'], [5, 'KeyE'], [3, 'KeyC'], [1, 'KeyR'], [2, 'KeyT'], [9, 'Escape']]) { if (btn(i) > .5 && !old[i]) action(k); old[i] = btn(i) > .5 }
  let steer = 0, gas = 0, brake = 0
  if (pad) {
    const axis = (b, fallback) => b ? pad.axes[b.axis] ?? 0 : fallback
    steer = bind?.steer ? (axis(bind.steer) - bind.steer.center) * bind.steer.sign : pad.axes[0] || 0
    gas = bind?.gas ? clamp((axis(bind.gas) - bind.gas.rest) / (bind.gas.full - bind.gas.rest), 0, 1) : btn(7)
    brake = bind?.brake ? clamp((axis(bind.brake) - bind.brake.rest) / (bind.brake.full - bind.brake.rest), 0, 1) : btn(6)
    steer = shape(steer)
    $('pad').textContent = `${pad.id.slice(0, 60)} · ${bind ? 'custom binding' : pad.mapping === 'standard' ? 'standard layout' : 'not bound yet'}`
  }
  const digital = Number(!!(keys.KeyD || keys.ArrowRight)) - Number(!!(keys.KeyA || keys.ArrowLeft))
  if (S.tilt && !digital && Math.abs(steer) < .05) steer = shape(tilt)
  const out = {steer: digital || steer, gas: Math.max(keys.KeyW || keys.ArrowUp ? 1 : 0, gas), brake: Math.max(keys.KeyS || keys.ArrowDown ? 1 : 0, brake)}
  if (!$('settings').hidden) { $('m-steer').value = out.steer; $('m-gas').value = out.gas; $('m-brake').value = out.brake }
  return out
}
// three states: menu (veil), racing (active) and paused (started but not active)
let started = false
function run(v) {
  if (v && (loading || !car)) return
  active = v; keys = {}; $('veil').hidden = v || started; $('paused').hidden = v || !started; $('hud').hidden = !v && !started
  document.body.classList.toggle('is-paused', !v && started)
  if (v) { started = true; $('veil').hidden = true; $('hud').hidden = false; for (const p of document.querySelectorAll('.panel')) p.hidden = true; if (!muted) audio.start(); last = performance.now() }
  else { audio.stop(); renderMenu(); if (started) renderPause() }
}
function renderPause() {
  $('p-track').textContent = H.track.name + (S.dir === 'r' ? ' · Reverse' : '')
  const rows = [['Lap', car.lap ? String(car.lap) : 'Out lap'], ['Current', time(car.clock)], ['Best', best ? time(best.time) : '—'], ['Conditions', CONDITIONS[S.cond].name], ['Track', wx ? wx.label() : '—']]
  $('p-stats').innerHTML = rows.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('')
}
function quit() { started = false; restart(false); run(false) }
$('resume').onclick = () => run(true)
$('p-restart').onclick = () => { restart(); run(true) }
// fresh session weather: a new pattern for Changeable, and a green track again (rubber resets) in any condition
$('p-weather').onclick = () => {
  wx = createWeather(CONDITIONS[S.cond] || CONDITIONS.day, H.length); engine?.setWeather(wx.state); wxShown = 0
  renderPause(); message = 'New weather · ' + wx.label(); hold = 2.5
}
$('p-settings').onclick = () => openPanel('settings')
$('p-board').onclick = () => openPanel('board')
$('quit').onclick = quit
function action(k) {
  if (k === 'Escape' || k === 'KeyP') { if (active) run(false); else if (started) { if (![...document.querySelectorAll('.panel')].some(p => !p.hidden)) run(true); else for (const p of document.querySelectorAll('.panel')) p.hidden = true } return }
  if (!active) return
  if (k === 'KeyR') recover()
  if (k === 'KeyT') restart()
  if (k === 'KeyG') { S.ghost = !S.ghost; save(); $('ghost').checked = S.ghost; message = S.ghost ? 'Ghost on' : 'Ghost off'; hold = 1.2 }
  if (k === 'KeyC') { view = (view + 1) % (engine ? VIEWS.length : 2); message = engine ? VIEWS[view] : ['Chase', 'Bonnet'][view]; hold = 1.2 }
  if (k === 'KeyM') { car.auto = !car.auto; message = car.auto ? 'Automatic' : 'Manual · Q / E to shift'; hold = 1.4 }
  if (k === 'KeyQ' || k === 'KeyE') { car.auto = false; shift(car, k === 'KeyQ' ? -1 : 1) }
}
$('go').onclick = () => run(true); $('pause').onclick = () => run(false); $('restart').onclick = () => restart(); $('cam').onclick = () => action('KeyC')
$('sound').onclick = () => { muted = !muted; if (!muted) audio.start(); else audio.stop(); $('sound').textContent = muted ? 'Audio off' : 'Audio on' }
window.onkeydown = e => { if (e.metaKey || e.altKey || e.ctrlKey || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); if (!e.repeat) action(e.code); keys[e.code] = 1 }
window.onkeyup = e => keys[e.code] = 0
window.onblur = () => { if (active) run(false) }
for (const b of document.querySelectorAll('[data-code]')) {
  b.onpointerdown = e => { b.setPointerCapture(e.pointerId); keys[b.dataset.code] = 1 }
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => keys[b.dataset.code] = 0
}
document.body.classList.toggle('tilt', S.tilt)

// ---------------------------------------------------------------- HUD
const coarse = matchMedia('(pointer:coarse)')
function map() {
  const b = H.bounds, span = Math.max(b.x1 - b.x0, b.y1 - b.y0)
  const scale = Math.min(W * .2, Hh * .24) / span
  const portrait = coarse.matches && Hh > W
  const ox = W * .03 + 14, oy = coarse.matches ? (portrait ? Hh * .74 : Hh * .78) : Hh * .955 - 14
  const P = (x, y) => [ox + (x - b.x0) * scale, oy - (y - b.y0) * scale]
  const path = (from, to) => { g.beginPath(); for (let i = from; i <= to; i += 2) { const p = at(i); g.lineTo(...P(p.x, p.y)) } }
  g.save(); g.lineJoin = 'round'
  // dark rounded backdrop so the map reads over the road
  const pad = 14, bx = ox - pad, by = oy - (b.y1 - b.y0) * scale - pad, bw = (b.x1 - b.x0) * scale + pad * 2, bh = (b.y1 - b.y0) * scale + pad * 2
  g.fillStyle = '#0b141cb8'; g.beginPath(); g.roundRect(bx, by, bw, bh, 8); g.fill()
  path(0, H.N); g.closePath(); g.strokeStyle = '#000a'; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#dfe7ea'; g.lineWidth = 2.5; g.stroke()
  // sectors completed this lap, coloured like the timing screen
  const cols = ['#b46bff', '#46e08a', '#ffc43a']
  for (let s = 0; s < 3; s++) if (car.lap && car.splits[s] !== undefined) { path(H.sectors[s], s < 2 ? H.sectors[s + 1] : H.N); g.strokeStyle = cols[sectorClass(s, car.splits)]; g.stroke() }
  const [sx, sy] = P(at(0).x, at(0).y); g.fillStyle = '#111'; g.fillRect(sx - 5, sy - 2, 10, 4)
  const dot = (x, y, color, r) => { g.fillStyle = color; g.beginPath(); g.arc(...P(x, y), r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#10161b'; g.lineWidth = 1.6; g.stroke() }
  if (ghostPose) dot(ghostPose.x, ghostPose.y, '#9fe8ff', 4)
  dot(car.x, car.y, '#ddff47', 6)
  g.restore()
}
function sectorClass(s, splits) {
  const t = s ? splits[s] - splits[s - 1] : splits[0]
  if (sectorBest[s] === undefined || t <= sectorBest[s] + 1e-6) return 0
  const ref = best?.splits?.length ? (s ? best.splits[s] - best.splits[s - 1] : best.splits[0]) : null
  return ref !== null && t < ref ? 1 : 2
}
let ghostPose = null
function updateHud() {
  $('time').textContent = time(car.clock); $('lap').textContent = car.lap ? 'Lap ' + car.lap : 'Out lap'
  $('best').textContent = 'Best   ' + (best ? time(best.time) : '—')
  // delta to best lap at this point of the lap
  const d = $('delta')
  if (car.lap && best?.traceF && car.clock > 1 && !car.invalid) {
    const ref = best.traceF[car.i]
    const dl = car.clock - ref
    d.textContent = (dl >= 0 ? '+' : '−') + Math.abs(dl).toFixed(2); d.className = dl >= 0 ? 'up' : 'down'
  } else { d.textContent = car.invalid && car.lap ? 'Invalid' : ''; d.className = car.invalid ? 'flag' : '' }
  const spans = $('sectors').children
  for (let s = 0; s < 3; s++) {
    const done = car.splits[s] !== undefined
    spans[s].className = done ? ['purple', 'green', 'yellow'][sectorClass(s, car.splits)] : car.lap && car.gate === s ? 'live' : ''
  }
  $('speed').textContent = Math.round(Math.abs(car.u) * 3.6); $('gear').textContent = car.gear < 0 ? 'R' : car.gear
  const rl = H.currentCar().redline; $('rpm').style.width = Math.min(100, car.rpm / rl * 100) + '%'; $('rpm').style.background = car.rpm > rl - 550 ? (performance.now() % 160 < 80 ? '#ff5337' : '#3a4650') : car.rpm > rl - 1100 ? '#ffc43a' : '#d8ff52'
  $('status').textContent = Math.round(car.rpm) + ' rpm'
  $('absl').className = car.abs ? 'on' : ''; $('tcl').className = car.tc || car.spinning ? 'on' : ''; $('autol').className = car.auto ? 'on' : ''
  const hint = S.hints ? advice(car, settings().grip) : null
  const al = $('alert')
  if (car.impact) { al.textContent = 'Contact'; al.className = '' }
  else if (hold > 0) { al.textContent = message; al.className = messageClass }
  else if (Math.abs(wrap(car.h - at(car.i).h)) > 1.8 && car.gear > 0) { al.textContent = 'Wrong way · R to recover'; al.className = '' }
  else if (hint) { al.textContent = `Brake ▸ ${hint.dir} · ${Math.round(hint.speed * 3.6)} km/h`; al.className = 'brake' }
  else if (car.invalid && car.lap) { al.textContent = 'Lap invalid · track limits'; al.className = '' }
  else { al.textContent = ''; al.className = '' }
}

// ---------------------------------------------------------------- loop
function draw(now) {
  requestAnimationFrame(draw)
  pollBinding()
  const input = controls(), dt = clamp((now - last) / 1000, 0, .1); last = now
  if (active && car) {
    acc += dt
    const set = settings()
    while (acc >= 1 / 120) {
      const lapBefore = car.lap
      prevPose.x = car.x; prevPose.y = car.y; prevPose.h = car.h
      tick(car, input, 1 / 120, finish, set); acc -= 1 / 120
      if (car.lap !== lapBefore) newLapRecording()
      if (car.lap && cur[car.i] < 0) cur[car.i] = car.clock
      // ghost samples at 10 Hz of lap time (x, y, heading)
      if (car.lap && car.clock >= ghostRec.length / 30) ghostRec.push(car.x, car.y, car.h)
    }
    audio.update(car); hold -= dt
    wx.step(dt, car.u * dt); engine?.setWeather(wx.state)
    if ((wxShown -= dt) < 0) { wxShown = .5; $('wx').textContent = wx.label() }
    updateHud()
  }
  ghostPose = null
  if (S.ghost && best?.ghostF && car?.lap && active) {
    const f = car.clock * 10, k = Math.floor(f), t = f - k, G = best.ghostF
    if ((k + 1) * 3 + 2 < G.length) {
      const a = k * 3, b = a + 3
      ghostPose = {x: G[a] + (G[b] - G[a]) * t, y: G[a + 1] + (G[b + 1] - G[a + 1]) * t, h: G[a + 2] + wrap(G[b + 2] - G[a + 2]) * t}
    }
  }
  if (car) {
    if (engine && !loading) {
      g.clearRect(0, 0, W, Hh)
      let shown = car
      if (active && Math.hypot(car.x - prevPose.x, car.y - prevPose.y) < 3) {
        const a = clamp(acc * 120, 0, 1)
        shown = Object.create(car); shown.x = prevPose.x + (car.x - prevPose.x) * a; shown.y = prevPose.y + (car.y - prevPose.y) * a; shown.h = prevPose.h + wrap(car.h - prevPose.h) * a
      }
      try { engine.frame(shown, view, !started, ghostPose, {time: time(car.clock), sub: car.lap ? `LAP ${car.lap}${best ? ' · BEST ' + time(best.time) : ''}` : 'OUT LAP'}) } catch (e) { fallback(e) }
    } else if (!engine) roadView()
    if (active) map()
  }
}


const scene = $('scene')
function fallback(err) {
  if (err) console.warn(err); engine = null; loading = false; scene.hidden = true; view = 0; $('version').textContent = 'Lightweight view · WebGL 2 unavailable'
}
selectTrack()
requestAnimationFrame(draw)
// handle for debugging from the console
window.apex = {get car() { return car }, get engine() { return engine }, get wx() { return wx }, H, S}
if (scene.getContext('webgl2', {antialias: true, alpha: false, powerPreference: 'high-performance'})) {
  loading = true; $('version').textContent = 'Loading ' + H.currentCar().short + '…'
  build(scene, f => { $('version').textContent = 'Loading ' + H.currentCar().short + ' · ' + Math.round(f * 100) + '%' }, S.car)
    .then(async e => { engine = e; engine.setQuality(S.quality); $('version').textContent = 'Building circuit…'; await engine.loadTrack(S.cond); loading = false; renderMenu() })
    .catch(fallback)
  scene.addEventListener('webglcontextlost', () => fallback())
} else fallback()
