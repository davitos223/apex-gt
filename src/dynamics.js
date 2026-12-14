// Nominal dry GT3 setups. Ratios and tyre response are game calibration values; both cars are
// balanced to the same power at the wheels, like a BoP table.
export const radius = 0.34
const finalDrive = 3.65
export const reverseRatio = 2.9
export const CARS = {
  temerario: {name: 'Lamborghini Temerario GT3', short: 'Temerario', model: 'car.glb', sound: 'gt3', idle: 1300, redline: 8000,
    ratios: [0, 2.82, 2.09, 1.67, 1.40, 1.17, 1.00], torque: [[1300,270],[2600,405],[4200,560],[5500,565],[6800,555],[7500,511],[8000,455]],
    front: .465, aeroFront: .41, frontStiff: 165000, rearStiff: 240000, blurb: 'Twin-turbo V8 behind the driver. Big mid-range torque, neutral balance.'},
  gt3r: {name: 'Porsche 911 GT3 R (992)', short: '911 GT3 R', model: 'gt3r.glb', sound: 'gt3r', idle: 1500, redline: 9400,
    ratios: [0, 3.30, 2.28, 1.72, 1.51, 1.30, 1.16], torque: [[1500,235],[3000,320],[4500,400],[6000,455],[7000,470],[8000,465],[9000,425],[9400,395]],
    front: .44, aeroFront: .40, frontStiff: 158000, rearStiff: 250000, blurb: 'Naturally aspirated flat-six hung out the back. Revs to 9,400, huge traction, light nose.'},
  // gearing from the Paul Ricard onboard: dash speed x gear against engine pitch gives rpm per km/h of
  // 49.5 / 39.9 / 33.4 / 29.1 in 2nd-5th (1st and 6th follow the same steps); shift lights full at ~7,300
  f296: {name: 'Ferrari 296 GT3', short: '296 GT3', model: 'f296.glb', sound: 'f296', idle: 1300, redline: 7600,
    ratios: [0, 2.22, 1.74, 1.40, 1.17, 1.02, .915], torque: [[1300,300],[2600,450],[3600,560],[5000,590],[6200,580],[7000,547],[7600,490]],
    front: .45, aeroFront: .40, frontStiff: 162000, rearStiff: 245000, blurb: 'Twin-turbo 120° V6 in the middle. Short wheelbase, sharp turn-in, strong on the brakes.'},
}
export let car = CARS.temerario, redline = car.redline, ratios = car.ratios
export function setCar(id) { car = CARS[id] || CARS.temerario; redline = car.redline; ratios = car.ratios; return car }
export const shaftRPM = (speed, gear) => Math.abs(speed) * (gear < 0 ? reverseRatio : ratios[gear]) * finalDrive * 60 / (2 * Math.PI * radius)
export function tractiveForce(rpm, gear) {
  const torqueCurve = car.torque
  let i = 1
  while (i < torqueCurve.length - 1 && rpm > torqueCurve[i][0]) i++
  const [lo, a] = torqueCurve[i-1], [hi, b] = torqueCurve[i]
  const torque = a + (b-a) * Math.max(0, Math.min(1, (rpm-lo)/(hi-lo)))
  return torque * (gear < 0 ? reverseRatio : ratios[gear]) * finalDrive * .94 / radius
}

// Longitudinal tyre curve (Pacejka-style): peaks at ~14 % slip, falls to ~65 % when locked.
export const slipCurve = slip => Math.sin(1.65 * Math.atan(10 * slip))

// ABS calibration per level: target slip and how fast pressure is released.
const ABS = [null, {target: .16, release: 18}, {target: .118, release: 28}]

export function brakeAxle(axle, speed, pedalForce, capacity, sideDemand, dt, absLevel = 2) {
  // Equivalent wheel pair with hydraulic pressure modulation and rotational inertia.
  const abs = ABS[absLevel]
  if (speed < 2 || pedalForce < 1) {
    axle.speed = speed
    axle.pressure = 1
    axle.active = false
    axle.lock = 0
    return Math.min(pedalForce, capacity * .93)
  }
  // Leave grip for cornering: the target falls as lateral demand rises (trail braking).
  const target = abs ? abs.target - .055 * Math.min(1, Math.abs(sideDemand)/capacity) : 0
  let sum = 0, slip = 0
  for (let i=0; i<4; i++) {
    const h = dt/4
    slip = Math.max(0, (speed-axle.speed)/speed)
    if (abs) {
      const error = target-slip
      axle.pressure = Math.max(0, Math.min(1, axle.pressure + h * Math.max(-abs.release, Math.min(9, error*120))))
    } else axle.pressure = 1
    const force = capacity * slipCurve(slip)
    axle.speed = Math.max(0, Math.min(speed, axle.speed + h*(force-pedalForce*axle.pressure)*radius*radius/3.2))
    sum += force
  }
  axle.active = !!abs && axle.pressure < .93
  // 0 = rolling, 1 = fully locked: locked tyres lose most of their side grip
  axle.lock = Math.max(0, Math.min(1, (slip - .22) / .45))
  return sum/4
}

export function kerbHeight(distance, w = .99) {
  const d = distance - 6.94                       // kerb profile: ramp up, gentle crown, drop at the outer edge
  if (d < 0 || d >= w) return 0
  if (d < .3) return .05 * d / .3
  if (d < w - .08) return .05 + .026 * (d - .3) / Math.max(.1, w - .38)
  return .076 * (w - d) / .08
}

export function suspension(corner, ground, dt) {
  // Quarter car, integrated about static ride height. Tyre, spring and damper
  // act separately on unsprung and sprung masses (metres, seconds, newtons).
  const spring = 78000*(corner.wheel-corner.body) + 3900*(corner.wheelV-corner.bodyV)
  const tyre = 235000*(ground-corner.wheel) - 260*corner.wheelV
  corner.loadScale = Math.max(.45, Math.min(1.45, 1 + tyre/(335*9.81)))
  corner.wheelV += dt*(tyre-spring)/46
  corner.bodyV += dt*spring/289
  corner.wheel += dt*corner.wheelV
  corner.body += dt*corner.bodyV
}
