import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {GradeShader} from './grade.js'
import {level, slope, clamp, track} from './handling.js'
import {buildWorld, makeTextures} from './track.js'
import {loadCar} from './carmodel.js'
import {CARS} from './dynamics.js'

const V = (...x) => new T.Vector3(...x)

export const CONDITIONS = {
  day: {name: 'Clear day', sun: [-.55, .55, .35], sunColor: 0xfff1d6, sunI: 3.1, hemiSky: 0xcfe4ff, hemiGround: 0x6f6350, hemiI: 0.819, top: [.05, .24, .6], horizon: [.55, .75, .93], clouds: .32, cloudTint: [1, 1, 1], fog: 0xbcd2e2, fogD: 0.00034, exposure: 1.02, grassTint: 0xf2fff0, mountain: 0x7f98ab, wet: false, grip: 1, air: 24, trackT: 38},
  golden: {name: 'Golden hour', sun: [-.8, .16, .5], sunColor: 0xffb46a, sunI: 3.2, hemiSky: 0xffd9b0, hemiGround: 0x5d4c3d, hemiI: 0.663, top: [.16, .26, .5], horizon: [1, .68, .42], clouds: .45, cloudTint: [1, .78, .6], fog: 0xe3bf9c, fogD: 0.00043, exposure: 1.0, grassTint: 0xf1e2b8, mountain: 0x9a8a8e, wet: false, grip: 1, air: 21, trackT: 28},
  overcast: {name: 'Overcast', sun: [-.3, .8, .2], sunColor: 0xe6ecf2, sunI: .9, hemiSky: 0xd6dde3, hemiGround: 0x6f6a60, hemiI: 1.482, top: [.42, .47, .52], horizon: [.72, .75, .78], clouds: .85, cloudTint: [.86, .88, .9], fog: 0xb9c0c5, fogD: 0.00074, exposure: 1.18, grassTint: 0xe8ede0, mountain: 0x8d979c, wet: false, grip: 1, air: 17, trackT: 21},
  damp: {name: 'Damp', sun: [-.3, .7, .25], sunColor: 0xdfe8f0, sunI: 1.1, hemiSky: 0xcdd6de, hemiGround: 0x5f5d58, hemiI: 1.326, top: [.36, .41, .47], horizon: [.66, .7, .74], clouds: .9, cloudTint: [.78, .8, .84], fog: 0xaab3ba, fogD: 0.00099, exposure: 1.15, grassTint: 0xd8e2cc, mountain: 0x7f8a90, wet: true, grip: .88, air: 14, trackT: 16, wetness: .3},
  changeable: {name: 'Changeable', sun: [-.3, .8, .2], sunColor: 0xe6ecf2, sunI: .9, hemiSky: 0xd6dde3, hemiGround: 0x6f6a60, hemiI: 1.482, top: [.42, .47, .52], horizon: [.72, .75, .78], clouds: .85, cloudTint: [.86, .88, .9], fog: 0xb9c0c5, fogD: 0.00074, exposure: 1.18, grassTint: 0xe8ede0, mountain: 0x8d979c, wet: false, grip: 1, air: 18, trackT: 26, dynamic: true},
}
// what a downpour looks like: the changeable sky blends towards this as the rain sets in
export const RAIN = {sunColor: 0xc4ccd4, sunI: .45, hemiSky: 0xa9b3bc, hemiGround: 0x4c4d4b, hemiI: 1.5, top: [.28, .32, .36], horizon: [.52, .56, .6], clouds: 1, cloudTint: [.56, .58, .62], fog: 0x8c959c, fogD: .0024, exposure: 1.12}
export const QUALITY = {
  low: {pr: .75, shadow: 1024, post: false, shadows: true},
  medium: {pr: 1, shadow: 2048, post: true, shadows: true},
  high: {pr: 1.25, shadow: 2048, post: true, bloom: true, shadows: true},
  ultra: {pr: 2, shadow: 4096, post: true, bloom: true, shadows: true},
}
export const VIEWS = ['Chase', 'Far chase', 'Bonnet', 'Cockpit']

// Porsche 911 GT3 R: parts are found by their node names (WHEEL_xx, DISC_xx, SUSP_xx, STEER_HR)
function prepareNamed(gl, {name, scale = 1, share = .44, glass = null, brakeNode = /SUB8|ST_REAR/}) {
  const root = new T.Group, body = new T.Group, brakes = [], wheels = [], steering = new T.Group
  root.name = name; body.name = 'Sprung chassis'; root.add(body)
  // the published file is authored at 1/100 scale (4.8 cm long): bring it to metres
  const model = gl.scene; model.scale.setScalar(scale); model.updateMatrixWorld(true)
  const centre = name => new T.Box3().setFromObject(model.getObjectByName(name)).getCenter(V())
  const lf = centre('GEO_TIRE_LF'), rf = centre('GEO_TIRE_RF'), lr = centre('GEO_TIRE_LR')
  // orient: front axle towards +z, left side towards +x, tyres on the ground
  const fwd = lf.clone().sub(lr), yaw = Math.atan2(fwd.x, fwd.z), frame = new T.Group
  frame.rotation.y = -yaw; frame.add(model); frame.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(model.getObjectByName('GEO_TIRE_LF'))
  const rad = (box.max.y - box.min.y) / 2
  frame.updateMatrixWorld(true)
  const c = n => new T.Box3().setFromObject(model.getObjectByName(n)).getCenter(V())
  const front = c('GEO_TIRE_LF').z, rear = c('GEO_TIRE_LR').z, wb = front - rear
  // put the axles where the physics has them (CG a share of the wheelbase behind the front axle)
  frame.position.set(-(c('GEO_TIRE_LF').x + c('GEO_TIRE_RF').x) / 2, -box.min.y, (1 - share) * wb - front)
  frame.updateMatrixWorld(true)
  const parts = []; model.traverse(o => { if (o.isMesh) parts.push(o) })
  const hubs = new Map()
  for (const o of parts) {
    let n = o, tag = null
    while (n && !tag) { const m = /^(WHEEL|DISC|SUSP)_(LF|RF|LR|RR)$/.exec(n.name) || (n.name === 'STEER_HR' ? ['', 'STEER'] : null); if (m) tag = m; n = n.parent }
    if (tag && tag[1] !== 'STEER') {
      const corner = tag[2], key = corner
      if (!hubs.has(key)) {
        const centre = c('GEO_TIRE_' + corner), hub = new T.Group, spin = new T.Group
        hub.name = corner; hub.position.copy(centre); hub.add(spin); root.add(hub)
        hubs.set(key, {hub, spin, front: corner[1] === 'F', left: centre.x > 0, y0: centre.y})
      }
      const {hub, spin} = hubs.get(key)
      // a part centred off the axle (brake calliper sharing the rim's material) must not spin with the wheel
      const off = new T.Box3().setFromObject(o).getCenter(V()).sub(hub.position)
      ;(tag[1] === 'SUSP' || Math.hypot(off.y, off.z) > .04 ? hub : spin).attach(o)
    } else if (tag) steering.attach(o)
    else body.attach(o)
    if (/Carpaint/.test(o.material.name)) { o.material.roughness = .3; o.material.metalness = .3 }
    // glass whose faces point inwards (renders as a pale haze): an unlit dark tint instead
    if (glass && glass.test(o.material.name)) o.material = new T.MeshBasicMaterial({color: 0x0a0c0e, transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false})
    if (brakeNode.test(o.name) && /Emissive_Light_Rear/.test(o.material.name)) {
      const lamp = o.material.clone(); lamp.emissive.set(0xff0810); lamp.emissiveMap = lamp.emissiveMap || lamp.map; o.material = lamp; brakes.push(lamp)
    }
    o.castShadow = !o.material.transparent; o.receiveShadow = false
  }
  const pivot = new T.Box3().setFromObject(steering).getCenter(V())
  steering.position.copy(pivot); for (const o of steering.children) o.position.sub(pivot)
  body.add(steering); wheels.push(...hubs.values())
  // driver's eye: above the seat cushion, a little behind the steering wheel
  const seat = new T.Box3(); body.traverse(o => { if (o.isMesh && /ALCANTARA/.test(o.material.name)) seat.expandByObject(o) })
  const eye = seat.isEmpty() ? null : V((seat.min.x + seat.max.x) / 2, seat.min.y + .78, pivot.z - .55)
  return {root, body, brakes, wheels, steering, radius: rad, eye}
}

export function prepareCar(gl, id = 'temerario') {
  // the Porsche is authored at 1/100 scale; the Ferrari in metres
  if (id === 'gt3r') return prepareNamed(gl, {name: 'Porsche 911 GT3 R', scale: 100, share: .44})
  if (id === 'f296') return prepareNamed(gl, {name: 'Ferrari 296 GT3', share: .45, glass: /^Window$/, brakeNode: /./})
  const root = new T.Group, body = new T.Group, brakes = [], wheels = [], steering = new T.Group, parts = []
  root.name = 'Temerario GT3'; body.name = 'Sprung chassis'; root.add(body)
  gl.scene.updateMatrixWorld(true)
  gl.scene.traverse(o => { if (o.isMesh) parts.push(o) })
  const hubs = new Map()
  for (const o of parts) {
    let owner = o
    while (owner.parent && gl.parser.associations.get(owner)?.nodes === undefined) owner = owner.parent
    const node = gl.parser.associations.get(owner)?.nodes
    if (o.name.includes('canale_blur')) continue
    if (node >= 140 && node <= 188) {
      const p = new T.Box3().setFromObject(o).getCenter(V()), front = p.z > 0, left = p.x > 0, key = (front ? 'Front' : 'Rear') + (left ? ' left' : ' right')
      if (!hubs.has(key)) {
        const hub = new T.Group, spin = new T.Group
        hub.name = key; hub.position.set(left ? .85 : -.855, .35, front ? 1.43 : -1.30)
        hub.add(spin); root.add(hub); hubs.set(key, {hub, spin, front, left, y0: .35})
      }
      const {hub, spin} = hubs.get(key)
      ;(o.material.name.includes('pinze') ? hub : spin).attach(o)
    } else if (node >= 408 && node <= 440 || node >= 473 && node <= 478) steering.attach(o)
    else body.attach(o)
    if (o.material.name === 'EXT_Body_LPT') { o.material.roughness = .28; o.material.metalness = .22; o.material.clearcoat = 1 }
    if (node === 107) {
      const lamp = o.material.clone()
      lamp.emissiveMap = lamp.map; lamp.color.set(0x9b1920); lamp.emissive.set(0xff0810)
      o.material = lamp; brakes.push(lamp)
    }
    o.castShadow = !o.material.transparent; o.receiveShadow = false
  }
  const pivot = new T.Box3().setFromObject(steering).getCenter(V())
  steering.position.copy(pivot); for (const o of steering.children) o.position.sub(pivot)
  body.add(steering); wheels.push(...hubs.values())
  return {root, body, brakes, wheels, steering, radius: .35}
}

function skyMaterial() {
  return new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {top: {value: new T.Color()}, horizon: {value: new T.Color()}, sunDir: {value: V(0, 1, 0)}, sunColor: {value: new T.Color()}, cover: {value: .4}, tint: {value: new T.Color()}, time: {value: 0}},
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 top,horizon,sunDir,sunColor,tint;uniform float cover,time;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
    void main(){vec3 d=normalize(v);float up=clamp(d.y,0.,1.);
      vec3 col=mix(horizon,top,pow(up*1.35,.62));
      float s=max(0.,dot(d,normalize(sunDir)));
      col+=sunColor*(.18*pow(s,10.)+2.6*pow(s,900.));
      if(d.y>0.){vec2 uv=d.xz/(d.y+.12)*1.6+vec2(time*.004,time*.0015);
        float c=fbm(uv)*.85+fbm(uv*3.1)*.3;c=smoothstep(1.-cover*.95,1.25-cover*.5,c)*smoothstep(0.,.18,d.y);
        vec3 cc=tint*(.78+.35*pow(s,4.))+sunColor*.12*pow(s,3.);
        col=mix(col,cc*mix(.92,.62,cover),c*.95);}
      col=mix(col,horizon*.92,smoothstep(.04,-.12,d.y));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`})
}

export async function build(canvas, onProgress, startCar = 'temerario') {
  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: false, powerPreference: 'high-performance'})
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.NeutralToneMapping   // ACES greyed out and desaturated bright colours; renderer.toneMappingExposure = 1.12
  const s = new T.Scene, c = new T.PerspectiveCamera(58, 1, .075, 4000)
  const pm = new T.PMREMGenerator(renderer), room = new RoomEnvironment()
  s.environment = pm.fromScene(room, .04).texture; room.dispose(); pm.dispose(); s.environmentIntensity = .54
  const sky = new T.Mesh(new T.SphereGeometry(3000, 48, 24), skyMaterial()); sky.renderOrder = -1; s.add(sky)
  s.fog = new T.FogExp2(0xcddbe3, .0012)
  const sun = new T.DirectionalLight(0xfff0cf, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 260})
  sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = .035; sun.shadow.radius = 3; sun.shadow.bias = -.0002
  const hemi = new T.HemisphereLight(0xdeefff, 0x897761, 1.52)
  s.add(sun, sun.target, hemi)
  const tex = makeTextures(renderer)

  // ---------------------------------------------------------------- car
  let root, body, brakes, wheels, steering, ghost, rigEye = null, carId = null
  const rigs = new Map()
  const shadowTex = new T.CanvasTexture((() => { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'), a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, '#000e'); a.addColorStop(.7, '#0008'); a.addColorStop(1, '#0000'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); return k })())
  const patch = new T.Mesh(new T.PlaneGeometry(3.2, 6), new T.MeshBasicMaterial({map: shadowTex, depthWrite: false, transparent: true}))
  patch.rotation.x = -Math.PI / 2; patch.position.y = .045; patch.name = 'shadow patch'

  // ghost of the best lap: same model, translucent single material
  const ghostMat = new T.MeshBasicMaterial({color: 0x9fe8ff, transparent: true, opacity: .2, depthWrite: false, blending: T.AdditiveBlending})
  // swap the driven car: each model is loaded once and kept, with its own ghost
  async function setCar(id, progress = onProgress) {
    if (id === carId) return
    if (!rigs.has(id)) {
      const gl = await loadCar(CARS[id].model, progress), rig = prepareCar(gl, id)
      const g = rig.root.clone(true); g.traverse(o => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false } }); g.visible = false
      rigs.set(id, {...rig, ghost: g})
    }
    if (root) { s.remove(root, ghost) }
    carId = id; ({root, body, brakes, wheels, steering, ghost, eye: rigEye} = rigs.get(id))
    root.add(patch); s.add(root, ghost)
  }
  await setCar(startCar)

  // ---------------------------------------------------------------- skidmarks (ring buffer of quads)
  const MAXQ = 4000, skPos = new Float32Array(MAXQ * 4 * 3), skCol = new Float32Array(MAXQ * 4 * 4), skIdx = []
  for (let q = 0; q < MAXQ; q++) { const b = q * 4; skIdx.push(b, b + 1, b + 2, b, b + 2, b + 3) }
  const skGeo = new T.BufferGeometry()
  skGeo.setAttribute('position', new T.BufferAttribute(skPos, 3).setUsage(T.DynamicDrawUsage))
  skGeo.setAttribute('color', new T.BufferAttribute(skCol, 4).setUsage(T.DynamicDrawUsage)); skGeo.setIndex(skIdx)
  const skids = new T.Mesh(skGeo, new T.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}))
  skids.frustumCulled = false; skids.renderOrder = 1; s.add(skids)
  let skHead = 0
  const lastMark = [null, null, null, null], wp = V(), side = V()
  function addSkid(k, pos, dir, alpha) {
    const prev = lastMark[k]
    if (!prev || prev.distanceTo(pos) > 3) { lastMark[k] = pos.clone(); return }
    if (prev.distanceTo(pos) < .25) return
    side.set(-dir.z, 0, dir.x).multiplyScalar(.15)
    const q = skHead++ % MAXQ, b = q * 12
    const pts = [prev.clone().add(side), prev.clone().sub(side), pos.clone().sub(side), pos.clone().add(side)]
    pts.forEach((p, j) => { skPos[b + j * 3] = p.x; skPos[b + j * 3 + 1] = p.y + .028; skPos[b + j * 3 + 2] = p.z; skCol.set([.04, .04, .045, alpha * .62], q * 16 + j * 4) })
    skGeo.attributes.position.needsUpdate = skGeo.attributes.color.needsUpdate = true
    lastMark[k] = pos.clone()
  }

  // ---------------------------------------------------------------- tyre smoke
  const smokeTex = new T.CanvasTexture((() => { const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'), a = g.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, 'rgba(255,255,255,.55)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return k })())
  const puffs = Array.from({length: 90}, () => { const sp = new T.Sprite(new T.SpriteMaterial({map: smokeTex, transparent: true, depthWrite: false, color: 0xe8ebee})); sp.visible = false; sp.life = 0; s.add(sp); return sp })
  let puffNext = 0
  function puff(pos, amount) {
    const sp = puffs[puffNext++ % puffs.length]
    sp.position.copy(pos).add(V((Math.random() - .5) * .4, .25, (Math.random() - .5) * .4)); sp.life = 1; sp.visible = true; sp.amount = amount
    sp.vel = V((Math.random() - .5) * 1.2, .7 + Math.random() * .6, (Math.random() - .5) * 1.2)
  }

  // ---------------------------------------------------------------- world, props, conditions
  let world = null, props = null, rotors = [], screen = null, cond = CONDITIONS.day, quality = QUALITY.high
  const screenCanvas = document.createElement('canvas'); screenCanvas.width = 512; screenCanvas.height = 288
  const screenTex = new T.CanvasTexture(screenCanvas); screenTex.colorSpace = T.SRGBColorSpace; screenTex.flipY = false
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  async function loadTrack(conditionKey) {
    cond = CONDITIONS[conditionKey] || CONDITIONS.day
    world?.dispose(); props?.removeFromParent(); rotors = []; screen = null
    skCol.fill(0); skGeo.attributes.color.needsUpdate = true; lastMark.fill(null)
    world = buildWorld(s, renderer, tex, cond); baseCond = cond; wx = null; world.wetness(cond.wetness ?? (cond.wet ? .3 : 0))
    if (track.props) {
      try {
        const g = await loader.loadAsync(track.props)
        props = g.scene; props.traverse(o => {
          if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material?.name === 'screen') { o.material = new T.MeshBasicMaterial({map: screenTex, toneMapped: false}); screen = o; computeScreenUV(o) } }
          if (o.name.startsWith('rotor')) rotors.push(o)
        })
        s.add(props)
      } catch (e) { console.warn('props', e) }
    }
    applyConditions()
    return world
  }
  function computeScreenUV(o) {
    const g = o.geometry, p = g.attributes.position; g.computeBoundingBox()
    const b = g.boundingBox, uv = []
    const sx = b.max.x - b.min.x, sz = b.max.z - b.min.z, wide = sx > sz
    for (let i = 0; i < p.count; i++) uv.push(wide ? (p.getX(i) - b.min.x) / sx : (p.getZ(i) - b.min.z) / sz, 1 - (p.getY(i) - b.min.y) / (b.max.y - b.min.y))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  }
  function applyConditions(cond = baseCond) {
    const u = sky.material.uniforms
    u.top.value.setRGB(...cond.top); u.horizon.value.setRGB(...cond.horizon); u.sunDir.value.set(...cond.sun).normalize()
    u.sunColor.value.set(cond.sunColor); u.cover.value = cond.clouds; u.tint.value.setRGB(...cond.cloudTint)
    s.fog.color.set(cond.fog); s.fog.density = cond.fogD; s.background = new T.Color(cond.fog)
    sun.color.set(cond.sunColor); sun.intensity = cond.sunI
    hemi.color.set(cond.hemiSky); hemi.groundColor.set(cond.hemiGround); hemi.intensity = cond.hemiI
    renderer.toneMappingExposure = cond.exposure
    s.environmentIntensity = cond.wet ? .8 : .45
  }

  // ---------------------------------------------------------------- post-processing & quality
  // render -> bloom -> tone map -> grade (contrast, saturation, sharpen, vignette)
  let composer = null, bloom = null, grade = null
  function setQuality(key) {
    quality = QUALITY[key] || QUALITY.high
    sun.shadow.mapSize.set(quality.shadow, quality.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null
    resize()
    if (quality.post && !composer) {
      const rt = new T.WebGLRenderTarget(1, 1, {type: T.HalfFloatType, samples: 4})
      composer = new EffectComposer(renderer, rt)
      composer.addPass(new RenderPass(s, c))
      bloom = new UnrealBloomPass(new T.Vector2(256, 256), .32, .5, .92); composer.addPass(bloom)
      composer.addPass(new OutputPass())
      grade = new ShaderPass(GradeShader); composer.addPass(grade)
      resize()
    }
    if (composer) bloom.enabled = !!quality.bloom
  }
  function resize() {
    const pr = Math.min(quality.pr, devicePixelRatio, 2600 / innerWidth)
    renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false)
    composer?.setPixelRatio(pr); composer?.setSize(innerWidth, innerHeight)
    grade?.uniforms.texel.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr))
    c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix()
  }
  window.addEventListener('resize', resize)

  // ---------------------------------------------------------------- frame
  const ahead = V(), target = V(), up = V(0, 1, 0), camPos = V(), lastRoot = V(), look = V()
  let last = performance.now(), fov = 58, shake = 0, screenClock = 0, lastHits = 0
  const hubWorld = V(), dirV = V()
  let camYaw = null, camGrade = null, camHeight = null
  // ---------------------------------------------------------------- live weather (see weather.js)
  let baseCond = CONDITIONS.day, wx = null, wxApplied = -1, wetShown = -1
  const lerpC = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t).getHex()
  const lerpA = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t)
  function blend(a, b, t) {
    const o = {...a}
    for (const k of ['sunColor', 'hemiSky', 'hemiGround', 'fog']) o[k] = lerpC(a[k], b[k], t)
    for (const k of ['sunI', 'hemiI', 'clouds', 'fogD', 'exposure']) o[k] = a[k] + (b[k] - a[k]) * t
    for (const k of ['top', 'horizon', 'cloudTint']) o[k] = lerpA(a[k], b[k], t)
    return o
  }
  // rain: streaks in a 60 m box around the camera, repeating every 30 m so it can scroll without a seam
  const rainGeo = new T.BufferGeometry(), rp = []
  for (let k = 0; k < 2600; k++) { const x = (Math.random() - .5) * 60, y = Math.random() * 30, z = (Math.random() - .5) * 60
    for (const o of [0, 30]) rp.push(x, y + o, z, x + .05, y + o + .75, z + .02) }
  rainGeo.setAttribute('position', new T.Float32BufferAttribute(rp, 3))
  const rain = new T.LineSegments(rainGeo, new T.LineBasicMaterial({color: 0xc9d2dc, transparent: true, opacity: 0, depthWrite: false, fog: false}))
  rain.frustumCulled = false; rain.visible = false; s.add(rain)
  function setWeather(state) { wx = state }
  function frame(p, view, preview = false, ghostPose = null, info = null) {
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now
    if (wx && world) {
      if (baseCond.dynamic && Math.abs(wx.cloud + wx.rain - wxApplied) > .004) {
        // sunny -> overcast with the cloud, then towards the downpour palette with the rain
        wxApplied = wx.cloud + wx.rain
        const sunny = blend(baseCond, CONDITIONS.day, Math.max(0, 1 - wx.cloud / .6))
        applyConditions(blend(sunny, RAIN, Math.min(1, wx.rain * 1.2)))
      }
      if (Math.abs(wx.wet - wetShown) > .01) { wetShown = wx.wet; world.wetness(wx.wet); s.environmentIntensity = .45 + .4 * wx.wet }
      rain.visible = wx.rain > .02; rain.material.opacity = Math.min(.5, wx.rain * .6)
      if (rain.visible) rain.position.set(c.position.x, c.position.y - 30 + 30 - (now / 1000 * 16) % 30 - 15, c.position.z)
    }
    const {x, y, h} = p, z = level(x, y), grade = slope(x, y, h), bank = slope(x, y, h + Math.PI / 2)
    root.position.set(x, z + .021, -y)
    root.rotation.set(-Math.atan(grade), Math.PI - h, -Math.atan(bank), 'YXZ')
    const [fl, fr, rl, rr] = p.corners.map(corner => corner.body)
    body.rotation.x = -.00195 * p.ax - (fl + fr - rl - rr) / (2 * 2.73)
    body.rotation.z = -.0021 * p.ay + (fl + rl - fr - rr) / (2 * 1.705)
    body.position.y = (fl + fr + rl + rr) / 4 - .000009 * p.u * p.u
    for (const wheel of wheels) {
      const k = (wheel.front ? 0 : 2) + (wheel.left ? 0 : 1)
      wheel.hub.position.y = wheel.y0 + p.corners[k].wheel
      wheel.hub.rotation.y = wheel.front ? -p.steer : 0; wheel.spin.rotation.x = p.spin % (Math.PI * 2)
    }
    steering.rotation.z = -p.steer * 10
    // vibration lives on the car body: kerbs, run-off and impacts rattle the chassis, the camera stays steady
    const bump = p.corners.reduce((a, k) => a + Math.abs(k.bodyV), 0) + (Math.abs(p.side) > 7.55 ? Math.min(1, p.u / 25) * .8 : 0)
    shake = shake * Math.exp(-dt * 9) + bump * dt * 1.6
    if ((p.hits || 0) > lastHits) shake += Math.min(.5, (p.impactSpeed || 0) * .03)
    lastHits = p.hits || 0
    if (!preview && shake > .002) {
      const q = Math.min(shake, .6), t = now * .001
      body.position.y += (Math.sin(t * 71) * .6 + Math.sin(t * 113 + 1) * .4) * q * .06
      body.rotation.z += (Math.sin(t * 89 + 2) * .6 + Math.sin(t * 131) * .4) * q * .02
      body.rotation.x += Math.sin(t * 97 + 4) * q * .012
    }
    for (const m of brakes) m.emissiveIntensity = p.brake > .07 ? 2.6 : .14

    // ghost
    if (ghostPose) {
      ghost.visible = true
      const gz = level(ghostPose.x, ghostPose.y)
      ghost.position.set(ghostPose.x, gz + .021, -ghostPose.y); ghost.rotation.set(-Math.atan(slope(ghostPose.x, ghostPose.y, ghostPose.h)), Math.PI - ghostPose.h, 0, 'YXZ')
      const d = Math.hypot(ghostPose.x - x, ghostPose.y - y); ghostMat.opacity = clamp((d - 2) / 10, 0, 1) * .22
    } else ghost.visible = false

    // skidmarks & smoke from each contact patch
    root.updateMatrixWorld()
    const moving = lastRoot.distanceToSquared(root.position) > 1e-6
    dirV.set(Math.sin(h), 0, -Math.cos(h))
    for (const wheel of wheels) {
      const k = (wheel.front ? 0 : 2) + (wheel.left ? 0 : 1)
      const onRoad = p.corners[k].surface >= 3
      const lock = wheel.front ? p.axles[0].lock : p.axles[1].lock
      const spin = !wheel.front && p.spinning ? .9 : 0
      const amount = Math.max(lock, spin, p.slide * .9)
      const smoky = Math.max(lock > .55 ? lock : 0, spin, p.slide > .55 ? p.slide : 0)
      wheel.hub.getWorldPosition(hubWorld); hubWorld.y = level(hubWorld.x, -hubWorld.z)
      if (amount > .25 && onRoad && p.u > 3 && !preview) {
        addSkid(k, hubWorld, dirV, Math.min(1, amount))
        if (smoky && moving && Math.random() < smoky * .1) puff(hubWorld, smoky)
      } else lastMark[k] = null
      if (!onRoad && p.u > 8 && Math.random() < .07 && !preview && moving && p.corners[k].surface === 1) puff(hubWorld, .5)
    }
    for (const sp of puffs) if (sp.visible) {
      sp.life -= dt * .55; if (sp.life <= 0) { sp.visible = false; continue }
      sp.position.addScaledVector(sp.vel, dt); const sc = 1.2 + (1 - sp.life) * 5; sp.scale.set(sc, sc, 1)
      sp.material.opacity = sp.life * .3 * sp.amount
    }
    for (const r of rotors) r.rotateZ(dt * .9)
    sky.material.uniforms.time.value = now / 1000

    // live timing on the big screen
    if (screen && info && (screenClock -= dt) < 0) {
      screenClock = .25
      const g = screenCanvas.getContext('2d'); g.fillStyle = '#0b141c'; g.fillRect(0, 0, 512, 288)
      g.fillStyle = '#d8ff52'; g.font = 'italic 900 40px Arial'; g.fillText('APEX / ' + track.name.toUpperCase(), 24, 60, 470)
      g.fillStyle = '#fff'; g.font = '900 86px monospace'; g.fillText(info.time, 24, 170)
      g.font = '700 30px monospace'; g.fillStyle = '#9fb0b8'; g.fillText(info.sub, 24, 240, 470)
      screenTex.needsUpdate = true
    }

    // camera
    // chase views aim along the direction of travel and swing after it on a soft spring, so the car is
    // seen to rotate on turn-in and to hang its tail out in a slide instead of the world spinning around it
    let dir = h
    if (view < 2 && !preview) {
      const travel = h - (p.u > 3 ? clamp(Math.atan2(p.v, p.u), -.6, .6) : 0)
      if (camYaw === null || Math.abs(Math.atan2(Math.sin(travel - camYaw), Math.cos(travel - camYaw))) > 1.2) camYaw = travel
      camYaw += Math.atan2(Math.sin(travel - camYaw), Math.cos(travel - camYaw)) * (1 - Math.exp(-dt * 3.2))
      dir = camYaw
    } else camYaw = null
    ahead.set(Math.sin(dir), 0, -Math.cos(dir))
    const far = view === 1, inside = view >= 2
    const dist = view === 3 ? -.21 : view === 2 ? -1.35 : far ? 8.8 : 5.9
    target.copy(root.position).addScaledVector(ahead, -dist)
    target.y = level(target.x, -target.z) + (view === 3 ? .99 : view === 2 ? 1.1 : far ? 3.0 : 2.15) + (inside ? body.position.y * .25 : 0)
    if (view === 3 && rigEye) { target.copy(rigEye).applyMatrix4(root.matrixWorld) }
    else if (view === 3) { target.x -= .35 * Math.cos(h); target.z -= .35 * Math.sin(h) }
    if (inside || preview) camPos.copy(target)
    else {
      // carry the camera with the car, then ease it onto the ideal spot: a touch of lag
      // under braking, acceleration and turn-in without trailing at speed
      camPos.add(root.position).sub(lastRoot)
      camPos.lerp(target, 1 - Math.exp(-dt * 11))
      if (camPos.distanceTo(target) > 8) camPos.copy(target)
    }
    lastRoot.copy(root.position)
    c.position.copy(camPos)
    // gradient and camera height are low-passed: the raw terrain slope jitters, and 25 m of lever arm
    // turned that into camera shake
    camGrade = camGrade === null || inside ? grade : camGrade + (grade - camGrade) * (1 - Math.exp(-dt * 4))
    if (!inside && !preview) { camHeight = camHeight === null ? c.position.y : camHeight + (c.position.y - camHeight) * (1 - Math.exp(-dt * 6))
      // the lag must never drop the camera into a climb: stay near the ideal height and clear of the ground
      camHeight = Math.max(camHeight, target.y - .25, level(c.position.x, -c.position.z) + 1.3); c.position.y = camHeight } else camHeight = null
    look.copy(c.position).addScaledVector(ahead, 25); look.y += camGrade * 25 - (inside ? 1.12 : far ? 4.6 : 3.7) + p.ax * .008
    if (preview) {
      const turn = now * .00013
      c.position.copy(root.position).add(V(5.15 * Math.sin(turn), 1.46, 5.15 * Math.cos(turn)))
      look.copy(root.position); look.y += .62
      const sideOff = innerWidth > 700 ? 1.32 : 0
      look.x -= sideOff * Math.cos(turn); look.z += sideOff * Math.sin(turn)
    }
    const wantFov = preview ? 58 : (inside ? 66 : 58) + clamp(p.u - 30, 0, 50) * .14
    fov += (wantFov - fov) * Math.min(1, dt * 3); if (Math.abs(c.fov - fov) > .01) { c.fov = fov; c.updateProjectionMatrix() }
    c.up.copy(up); c.lookAt(look)
    // dev only: window.__cam = {x, y, z, tx, ty, tz} (game coordinates) parks the camera for inspecting the track
    if (import.meta.env?.DEV) window.__scene = s
    if (import.meta.env?.DEV && window.__cam) { const q = window.__cam; c.position.set(q.x, q.z, -q.y); c.up.set(0, 1, 0); c.lookAt(q.tx, q.tz, -q.ty) }
    sun.target.position.copy(root.position); sun.position.copy(root.position).add(V(...cond.sun).normalize().multiplyScalar(120))
    sky.position.copy(c.position)
    if (composer && quality.post) composer.render(); else renderer.render(s, c)
  }
  function flash(color) { world?.lights.forEach(l => { l.material.color.set(color); }); setTimeout(() => world?.lights.forEach(l => l.material.color.set(0x3a0a0a)), 3000) }
  setQuality('high')
  return {frame, loadTrack, setQuality, flash, setCar, setWeather, renderer, camera: c, scene: s, get world() { return world }}
}
