// Nominal dry GT3 setup. Ratios and tyre response are game calibration values.
export const radius = 0.34
const finalDrive = 3.65
const ratios = [0, 3.05, 2.26, 1.80, 1.50, 1.29, 1.12]
export const reverseRatio = 2.9
export const redline = 8000
export const shaftRPM = (speed, gear) => Math.abs(speed) * (gear < 0 ? reverseRatio : ratios[gear]) * finalDrive * 60 / (2 * Math.PI * radius)
const torqueCurve = [[1300,270],[2600,405],[4200,560],[5500,565],[6800,555],[7500,511],[8000,455]]
export function tractiveForce(rpm, gear) {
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

export function kerbHeight(distance) {
  if (distance < 6.94 || distance >= 7.93) return 0
  if (distance < 7.24) return .05*(distance-6.94)/.30
  if (distance < 7.85) return .05+.026*(distance-7.24)/.61
  return .076*(7.93-distance)/.08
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
