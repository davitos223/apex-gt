// Nominal dry GT3 setup. Ratios and tyre response are game calibration values.
export const radius = 0.34
const finalDrive = 3.65
const ratios = [0, 3.05, 2.26, 1.80, 1.50, 1.29, 1.12]
export const redline = 8000
export const shaftRPM = (speed, gear) => speed * ratios[gear] * finalDrive * 60 / (2 * Math.PI * radius)
export function tractiveForce(rpm, gear) {
  const curve = [[1300,270],[2600,405],[4200,560],[5500,565],[6800,555],[7500,511],[8000,455]]
  let i = 1
  while (i < curve.length - 1 && rpm > curve[i][0]) i++
  const [lo, a] = curve[i-1], [hi, b] = curve[i]
  const torque = a + (b-a) * Math.max(0, Math.min(1, (rpm-lo)/(hi-lo)))
  return torque * ratios[gear] * finalDrive * .94 / radius
}

export function brakeAxle(axle, speed, pedalForce, capacity, sideDemand, dt) {
  // Equivalent wheel pair with hydraulic pressure modulation and rotational inertia.
  // Lower target slip as lateral demand rises to leave grip for trail braking.
  const target = .115 - .061 * Math.min(1, Math.abs(sideDemand)/capacity)
  if (speed < 2 || pedalForce < 1) {
    axle.speed = speed
    axle.pressure = 1
    axle.active = false
    return Math.min(pedalForce, capacity * .93)
  }
  let sum = 0
  for (let i=0; i<4; i++) {
    const h = dt/4
    const slip = Math.max(0, (speed-axle.speed)/speed)
    const error = target-slip
    axle.pressure = Math.max(0, Math.min(1, axle.pressure + h * Math.max(-28, Math.min(9, error*120))))
    const force = capacity * Math.tanh(14*slip)
    axle.speed = Math.max(0, Math.min(speed, axle.speed + h*(force-pedalForce*axle.pressure)*radius*radius/3.2))
    sum += force
  }
  axle.active = axle.pressure < .96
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
