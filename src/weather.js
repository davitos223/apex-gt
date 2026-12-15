// Track and weather simulation for a session.
//  - rubber: a green track gains grip as rubber goes down (about six laps to come in fully); rain washes it off
//  - track temperature: from sun and cloud, followed with a couple of minutes' lag; slicks work best near 35 °C
//  - water: rain wets the track within seconds, it dries over minutes (faster when the track is warm)
// Fixed conditions keep their sky and stay as they are; 'Changeable' lets cloud and rain drift through the session.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

export function createWeather(cond, length = 4000, seed = Math.random() * 1000) {
  const dynamic = !!cond.dynamic
  const s = {
    t: 0, rubber: .25,
    cloud: cond.clouds ?? .3, rain: 0,
    wet: cond.wetness ?? (cond.wet ? .3 : 0),
    air: cond.air ?? 20, trackT: cond.trackT ?? 30,
  }
  // slow, smooth "weather fronts": a few sines with seeded phases, periods of 1.5-6 minutes
  const ph = [seed % 6.28, (seed * 1.7) % 6.28, (seed * 2.3) % 6.28]
  const front = t => .5 + .26 * Math.sin(t / 97 + ph[0]) + .16 * Math.sin(t / 41 + ph[1]) + .12 * Math.sin(t / 233 + ph[2])

  function step(dt, travelled = 0) {
    s.t += dt
    if (dynamic) {
      const n = front(s.t)
      s.cloud = clamp(n * 1.35 - .1, .05, 1)
      s.rain = clamp((n - .63) * 4.2, 0, 1)
    }
    // track temperature: sunshine heats the surface well above the air; cloud and rain cool it
    const target = dynamic ? s.air + (1 - s.cloud) * 17 - s.rain * 5 - s.wet * 4 : (cond.trackT ?? 30)
    s.trackT += (target - s.trackT) * Math.min(1, dt / 120)
    // water: rain soaks in over ~20 s; drying takes minutes. Fixed damp conditions stay damp
    if (dynamic) {
      if (s.rain > s.wet) s.wet += (s.rain - s.wet) * Math.min(1, dt / 20)
      else s.wet = Math.max(0, s.wet - dt * (.0012 + .00016 * Math.max(0, s.trackT - 8)) * (1 - s.rain))
    }
    // rubber: laid down by driving, washed off by rain
    s.rubber = clamp(s.rubber + travelled / (6 * length) * (1 - s.wet) - s.rain * dt / 240, 0, 1)
  }
  const tempGrip = () => clamp(1 - .00012 * (s.trackT - 35) ** 2, .94, 1)
  const grip = () => (.975 + .035 * s.rubber) * tempGrip() * (1 - .3 * s.wet)
  function label() {
    const state = s.rain > .5 ? 'Heavy rain' : s.rain > .05 ? 'Light rain' : s.wet > .45 ? 'Wet' : s.wet > .08 ? 'Damp' : s.wet > .01 ? 'Drying' : 'Dry'
    return `${state} · track ${Math.round(s.trackT)}°C · grip ${Math.round(grip() * 100)}%`
  }
  step(0)   // so cloud and rain are right from the first frame
  return {state: s, step, grip, label, dynamic}
}
