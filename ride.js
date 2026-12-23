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
  elapsed: 0,
  peak: 0,
  slip: 0,
  acc: 0,
  grade: 0,
  turn: 0,
  bank: 0,
  // Vertical state: y is where the wheels would sit at full extension, so the
  // suspension is compressed by (ground - y) while touching and airY = y - ground in the air.
  y: null,
  vy: 0,
  hw: 0,
  hs: 0,
  airY: 0,
  airTime: 0,
  maxAir: 0,
  jumpCount: 0,
  pending: 0,
  pendingBottom: false,
  lift: 0,
  whip: 0,
  airPitch: 0,
  preload: 0,
  hopWasDown: false,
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
  // Suspension per kg of sprung mass: travel from the parts, 30% static sag, progressive end stroke
  const travel = 0.069 + comfort * 0.00115
  const sag = travel * 0.3
  const k = g / sag
  const c = 2 * 0.5 * Math.sqrt(k)
  const legs = 0.72

  const featAt = s => (trail.feat ? trail.feat(s) : 0)
  const smooth = s => trail.at(s).p.y + featAt(s)
  const wheels = s => (trail.bump(s + contactRear) + trail.bump(s + contactFront)) * 0.5
  if (r.y === null) {
    r.hs = smooth(r.s)
    r.hw = r.hs + wheels(r.s)
    r.y = r.hw - sag
    r.vy = 0
  }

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
    const prevS = r.s
    let pop = 0

    if (airborne) {
      // Ballistic: no pedalling or braking, only air drag; the rider can still whip and steer a little
      r.airTime += dt
      r.speed = Math.max(0, v - drag * dt)
      r.s = Math.min(trail.length, r.s + dt * r.speed)
      r.offset = clamp(r.offset + r.lateral * dt * 0.55, -maxOffset, maxOffset)
      r.slip = damp(r.slip, 0, 12)
      r.brakeFrac = damp(r.brakeFrac, 0, 8)
      r.pedalFrac = damp(r.pedalFrac, 0, 9)
      r.turn = damp(r.turn, turn, 5)
      r.whip = damp(r.whip, clamp(steer * 0.38 + r.turn * 4.5, -0.46, 0.46), 6.5)
      r.airPitch = damp(r.airPitch, clamp(Math.atan2(r.vy, Math.max(3, r.speed)) * 0.68, -0.34, 0.38), 7.5)
      r.lean = damp(r.lean, r.whip * 0.35, 6)
      r.steer = damp(r.steer, clamp(steer * 0.14, -0.22, 0.22), 7)
      r.preload = damp(r.preload, 0, 10)
    } else {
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

      const featPush = (trail.featSlope ? trail.featSlope(r.s) : 0) * 0.65 * g
      r.speed = Math.max(0, v + (g * slope - featPush + thrust - rolling - drag - stop - r.slip * 2.2) * dt)
      r.s = Math.min(trail.length, r.s + dt * r.speed)
      r.crank -= dt * pedal * clamp(1.3 * v, 0, 10)

      // Preload / bunny-hop (hold Shift/J to sink into the travel, release to spring up off the ground)
      if (hop > 0.5) {
        r.preload = damp(r.preload, 1, 7.5)
        r.hopWasDown = true
      } else if (r.hopWasDown) {
        r.hopWasDown = false
        if (r.speed > 2.0) {
          pop = 2 + r.preload * 0.9 + comfort * 0.003
          r.hopEvent = true
        }
        r.preload = 0
      } else {
        r.preload = damp(r.preload, 0, 10)
      }
    }
    r.peak = Math.max(r.peak, r.speed)
    r.grade = 100 * slope / (normal / g)
    r.elapsed += dt

    // One vertical state on every surface: the spring carries the bike over the ground, and it
    // leaves only where the ground falls away faster than gravity and the rebounding spring can follow
    const ds = Math.max(1e-4, r.s - prevS)
    const hs = smooth(r.s)
    const hw = hs + wheels(r.s)
    const gv = (hw - r.hw) / dt
    const m = (hs - r.hs) / ds
    const wasAir = r.y > r.hw
    let x = hw - r.y
    let force = 0
    // Holding hop weights the bike into its travel, so releasing on a takeoff face adds the spring's rebound to the pop
    if (x > 0) force = Math.max(0, k * x * (1 + 2.2 * (x / travel) ** 3) + c * (gv - r.vy)) - r.preload * 0.6 * g
    // On a fast-rising lip the rider is already pressed down, so the legs add less on top of the ramp
    r.vy += (force - g) * dt + pop * clamp(1 - 0.12 * m * r.speed, 0.55, 1)
    r.y += r.vy * dt
    x = hw - r.y

    if (wasAir && x > 0) {
      // Touchdown: only the velocity normal to the landing surface is absorbed, the tangential part carries on
      const n2 = 1 + m * m
      const impact = Math.max(0, (m * r.speed - r.vy) / Math.sqrt(n2))
      r.speed = clamp((r.speed + r.vy * m) / n2, r.speed * 0.8, r.speed + 2.5)
      // The rider's legs soak part of the hit before the bike's travel sees it
      r.vy = m * r.speed + (r.vy - m * r.speed) * legs
      if (r.airTime > 0.2) r.pending = impact
      r.maxAir = Math.max(r.maxAir, r.airTime)
      if (r.airTime > 0.22) r.jumpCount++
      r.airTime = 0
    }
    if (x > travel) {
      // End of travel: the frame stops dead against the ground
      const closing = gv - r.vy
      r.y = hw - travel
      x = travel
      if (closing > 0) r.vy = gv
      if (r.pending > 0 && closing > 1.5) {
        r.pendingBottom = true
        r.bottomOut = 0.55
        r.speed *= 0.94
      }
    }
    if (r.pending > 0 && (r.pendingBottom || r.vy >= gv)) {
      r.landEvent = Math.max(r.landEvent, r.pending)
      r.bottomEvent = r.bottomEvent || r.pendingBottom
      r.pending = 0
      r.pendingBottom = false
    }
    r.airY = Math.max(0, -x)
    r.hw = hw
    r.hs = hs
    r.bob = wheels(r.s) + sag - Math.max(0, x)
    r.lift = damp(r.lift, featAt(r.s) + r.airY, 2.6)
  }
}
