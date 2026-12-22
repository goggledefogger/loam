import { PHYSICS, clamp } from './catalog.js'

const { gravity: g, dt, contactRear, contactFront, maxOffset, baseStop, brakeStopScale, baseFriction, gripFrictionScale } = PHYSICS
const damp = (a, b, rate) => a + (b - a) * (1 - Math.exp(-rate * dt))

export const start = () => ({
  s: 0,
  speed: 0,
  offset: 0,
  lateral: 0,
  lean: 0,
  yaw: 0,
  steer: 0,
  brakeFrac: 0,
  pedalFrac: 0,
  crank: 0,
  bob: 0,
  stroke: 0,
  elapsed: 0,
  peak: 0,
  slip: 0,
  acc: 0,
  grade: 0,
  turn: 0,
  bank: 0,
})

function curvature(trail, s, look) {
  const a = trail.at(s)
  const b = trail.at(s + look)
  return b.dir.dot(a.right) / look
}

export function simulate(r, trail, setup, controls, elapsed) {
  const [weight, drive, grip, brakes, comfort] = setup
  const { assist, steer, brake, pedal } = controls
  const mass = weight + 76
  const rough = trail.data.rough
  const friction = baseFriction + grip * gripFrictionScale
  const excursion = 0.069 + comfort * 0.00115
  const spring = (45 - comfort * 0.19) ** 2
  const damper = 1.32 * Math.sqrt(spring)

  r.acc += Math.min(elapsed, 0.1)
  while (r.acc >= dt && r.s < trail.length) {
    r.acc -= dt
    const v = r.speed
    const p = trail.at(r.s)
    const turn = curvature(trail, r.s - 2, 4)
    const next = curvature(trail, r.s + v * 0.48, 6)
    const slope = -p.dir.y
    const normal = g * Math.sqrt(1 - slope * slope)
    const edge = clamp((Math.abs(r.offset) - 0.96) * 3.5, 0, 1)

    // Gentle berm banking supports riders holding the outside of curved corners.
    const bermDir = Math.sign(turn)
    const bermStrength = clamp((Math.abs(turn) - 0.016) * 18, 0, 1)
    const onOutside = bermDir !== 0 && Math.sign(r.offset) === -bermDir ? clamp((Math.abs(r.offset) - 0.2) / 1.0, 0, 1) : 0
    const bermBoost = 1 + bermStrength * onOutside * 0.2

    const limit = normal * friction * bermBoost * (1 - edge * 0.29) * (1 - rough * (100 - comfort) * 0.002)
    const safe = Math.sqrt(limit * 0.73 / (Math.max(Math.abs(turn), Math.abs(next)) + 0.001))
    const slowdown = assist ? clamp((v - safe) * 1.35, 0, 4.8) : 0
    const stop = Math.min(limit, brake * (baseStop + brakes * brakeStopScale) + slowdown)
    const sideways = Math.sqrt(Math.max(0, limit * limit - stop * stop * 0.8))
    const rolling = normal * (0.014 + 0.014 * rough + (100 - drive) * 0.00021 + edge * 0.21)
    const drag = 0.5 * 1.09 * 0.57 * v * v / mass
    const power = pedal * (260 + 2.3 * drive) * clamp((19 - v) / 5, 0, 1)
    const thrust = Math.min(2.4, power / (mass * Math.max(1.7, v)))
    const demand = turn * v * v
    const lateralSpeed = steer * Math.min(v * 0.57, 3.6) - r.offset * (assist ? 1.65 : 0.22)
    const used = clamp(demand + (lateralSpeed - r.lateral) * 5, -sideways, sideways)

    r.slip = damp(r.slip, Math.min(1, Math.max(0, Math.abs(demand) - sideways) * 0.19 + edge), 7)
    r.lateral = clamp(r.lateral + (used - demand) * dt, -4, 4)
    r.offset += r.lateral * dt
    if (Math.abs(r.offset) > maxOffset) {
      r.offset = Math.sign(r.offset) * maxOffset
      r.lateral *= 0.25
    }

    // Bike local axes: +X forward, +Y up, +Z right.
    // Positive rotation.x tips the bike right (+Z), so lean matches rightward centripetal accel.
    r.lean = damp(r.lean, clamp(Math.atan2(used, normal) * 0.87, -0.62, 0.62), 7.5)
    r.yaw = damp(r.yaw, Math.atan2(r.lateral, v + 1), 8.5)
    r.steer = damp(r.steer, clamp(steer * 0.15 + r.yaw * 0.6, -0.24, 0.24), 10)
    r.brakeFrac = damp(r.brakeFrac, clamp(stop / 8, 0, 1), 8)
    r.pedalFrac = damp(r.pedalFrac, pedal, 7)
    r.turn = damp(r.turn, turn, 6)
    r.bank = damp(r.bank, bermStrength * bermDir * 0.14, 5)
    r.speed = Math.max(0, v + (g * slope + thrust - rolling - drag - stop - r.slip * 2.2) * dt)
    r.s = Math.min(trail.length, r.s + dt * r.speed)
    r.peak = Math.max(r.peak, r.speed)
    r.grade = 100 * slope / (normal / g)
    r.elapsed += dt
    r.crank -= dt * pedal * clamp(1.3 * v, 0, 10)

    const terrain = (trail.bump(r.s + contactRear) + trail.bump(r.s + contactFront)) * 0.5
    const equilibrium = terrain - stop * 0.0038 - rough * 0.012
    r.stroke += (spring * (equilibrium - r.bob) - damper * r.stroke) * dt
    r.bob = clamp(r.bob + r.stroke * dt, terrain - excursion * 0.75, terrain + excursion * 0.45)
  }
}
