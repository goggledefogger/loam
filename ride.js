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
  airY: 0,
  vy: 0,
  airTime: 0,
  maxAir: 0,
  jumpCount: 0,
  whip: 0,
  airPitch: 0,
  preload: 0,
  hopWasDown: false,
  prevSlope: 0,
  bottomOut: 0,
  landEvent: 0,
  bottomEvent: false,
  hopEvent: false,
})

function curvature(trail, s, look) {
  const a = trail.at(s)
  const b = trail.at(s + look)
  return b.dir.dot(a.right) / look
}

export function simulate(r, trail, setup, controls, elapsed) {
  const [weight, drive, grip, brakes, comfort] = setup
  const { assist, steer, brake, pedal, hop = 0 } = controls
  const mass = weight + 76
  const rough = trail.data.rough
  const friction = baseFriction + grip * gripFrictionScale
  const excursion = 0.069 + comfort * 0.00115
  const spring = (45 - comfort * 0.19) ** 2
  const damper = 1.32 * Math.sqrt(spring)

  const featAt = s => (trail.feat ? trail.feat(s) : 0)
  const surfY = s => trail.at(s).p.y + featAt(s)

  r.acc += Math.min(elapsed, 0.1)
  while (r.acc >= dt && r.s < trail.length) {
    r.acc -= dt
    r.bottomOut = Math.max(0, r.bottomOut - dt)
    const v = r.speed
    const p = trail.at(r.s)
    const turn = curvature(trail, r.s - 2, 4)
    const next = curvature(trail, r.s + v * 0.48, 6)
    const slope = -p.dir.y
    const normal = g * Math.sqrt(1 - slope * slope)
    const drag = 0.5 * 1.09 * 0.57 * v * v / mass
    const airborne = r.airY > 0

    if (airborne) {
      r.airTime += dt
      const prevWorldY = surfY(r.s) + r.airY
      r.vy -= g * dt
      r.speed = Math.max(0, v - drag * dt)
      r.s = Math.min(trail.length, r.s + dt * r.speed)
      r.offset = clamp(r.offset + r.lateral * dt * 0.55, -maxOffset, maxOffset)
      r.slip = damp(r.slip, 0, 12)
      r.brakeFrac = damp(r.brakeFrac, 0, 8)
      r.pedalFrac = damp(r.pedalFrac, 0, 9)
      r.turn = damp(r.turn, turn, 5)
      // Subtle stylish airborne tail whip and nose pitch along ballistic trajectory.
      r.whip = damp(r.whip, clamp(steer * 0.38 + r.turn * 4.5, -0.46, 0.46), 6.5)
      r.airPitch = damp(r.airPitch, clamp(Math.atan2(r.vy, Math.max(3, r.speed)) * 0.68, -0.34, 0.38), 7.5)
      r.lean = damp(r.lean, r.whip * 0.35, 6)
      r.steer = damp(r.steer, clamp(steer * 0.14, -0.22, 0.22), 7)
      r.peak = Math.max(r.peak, r.speed)
      r.grade = 100 * slope / (normal / g)
      r.elapsed += dt

      const nextSurfY = surfY(r.s)
      const newAirY = prevWorldY + r.vy * dt - nextSurfY
      const terrain = (trail.bump(r.s + contactRear) + trail.bump(r.s + contactFront)) * 0.5
      r.stroke += (spring * (terrain + 0.018 - r.bob) - damper * r.stroke) * dt
      r.bob = clamp(r.bob + r.stroke * dt, terrain - excursion * 0.75, terrain + excursion * 0.45)

      if (newAirY <= 0) {
        const nextSlope = (nextSurfY - (prevWorldY - r.airY)) / Math.max(0.05, r.speed * dt)
        const impact = Math.max(0, nextSlope * r.speed - r.vy)
        const bottomThreshold = 4.5 + comfort * 0.025
        const didBottom = impact > bottomThreshold && r.airTime > 0.18
        r.airY = 0
        r.vy = 0
        r.prevSlope = nextSlope
        r.stroke -= Math.min(2.6, impact * 0.38) * (1.15 - comfort * 0.004)
        if (didBottom) {
          r.bottomOut = 0.55
          r.speed = Math.max(0, r.speed * 0.93)
        }
        if (r.airTime > 0.14) {
          r.landEvent = Math.max(r.landEvent, impact)
          r.bottomEvent = r.bottomEvent || didBottom
        }
        r.maxAir = Math.max(r.maxAir, r.airTime)
        if (r.airTime > 0.22) r.jumpCount++
        r.airTime = 0
      } else {
        r.airY = newAirY
      }
      continue
    }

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
    r.whip = damp(r.whip, 0, 12)
    r.airPitch = damp(r.airPitch, 0, 11)
    r.brakeFrac = damp(r.brakeFrac, clamp(stop / 8, 0, 1), 8)
    r.pedalFrac = damp(r.pedalFrac, pedal, 7)
    r.turn = damp(r.turn, turn, 6)
    r.bank = damp(r.bank, bermStrength * bermDir * 0.14, 5)

    const prevSurfY = surfY(r.s)
    const featSlopeNow = trail.featSlope ? trail.featSlope(r.s) : 0
    const featPush = featSlopeNow * 0.65 * g
    r.speed = Math.max(0, v + (g * slope - featPush + thrust - rolling - drag - stop - r.slip * 2.2) * dt)
    const prevS = r.s
    r.s = Math.min(trail.length, r.s + dt * r.speed)
    r.peak = Math.max(r.peak, r.speed)
    r.grade = 100 * slope / (normal / g)
    r.elapsed += dt
    r.crank -= dt * pedal * clamp(1.3 * v, 0, 10)

    // Preload / bunny-hop (hold Shift/J to compress, release to pop).
    let launchVy = null
    if (hop > 0.5) {
      r.preload = damp(r.preload, 1, 7.5)
      r.hopWasDown = true
    } else if (r.hopWasDown) {
      r.hopWasDown = false
      if (r.speed > 2.0) {
        launchVy = r.prevSlope * r.speed + 2.35 + r.preload * 1.85 + comfort * 0.006
        r.hopEvent = true
      }
      r.preload = 0
    } else {
      r.preload = damp(r.preload, 0, 10)
    }

    // Natural ballistic launch off kickers, drops, and fast rollers.
    const nextSurfY = surfY(r.s)
    const ds = r.s - prevS
    if (ds > 0.001) {
      const newSlope = (nextSurfY - prevSurfY) / ds
      const prevVy = r.prevSlope * r.speed
      const reqVy = newSlope * r.speed
      if (launchVy === null && r.speed > 4.2 && (prevVy - reqVy) > 1.38) {
        launchVy = Math.max(prevVy, 0.35)
        r.hopEvent = true
      }
      if (launchVy !== null) {
        r.vy = launchVy
        r.airY = Math.max(0.015, prevSurfY + r.vy * dt - nextSurfY)
        r.airTime = 0
        r.whip = 0
      }
      r.prevSlope = newSlope
    }

    const terrain = (trail.bump(r.s + contactRear) + trail.bump(r.s + contactFront)) * 0.5
    const equilibrium = terrain - stop * 0.0038 - rough * 0.012 - r.preload * excursion * 0.42
    r.stroke += (spring * (equilibrium - r.bob) - damper * r.stroke) * dt
    r.bob = clamp(r.bob + r.stroke * dt, terrain - excursion * 0.78, terrain + excursion * 0.45)
  }
}
