import * as T from './three.module.min.js'
import { PHYSICS, finishes, sidewalls, findById, getPart } from './catalog.js'

const up = new T.Vector3(0, 1, 0)
const V = (...p) => new T.Vector3(...p)
const cylinder = new T.CylinderGeometry(1, 1, 1, 14)
const ball = new T.SphereGeometry(1, 18, 12)
const cube = new T.BoxGeometry()
const staticMats = new Map()
const torusCache = new Map()

// Shared geometry & texture for the optional headlight beam (prevents leaks on rebuild).
const beamGeo = new T.ConeGeometry(0.72, 4.4, 20, 1, true)
let beamTex = null
function getBeamTex() {
  if (beamTex) return beamTex
  const c = document.createElement('canvas')
  c.width = 16
  c.height = 128
  const ctx = c.getContext('2d')
  const grad = ctx.createLinearGradient(0, 0, 0, 128)
  grad.addColorStop(0, 'rgba(255,244,198,0.85)')
  grad.addColorStop(0.55, 'rgba(255,238,180,0.22)')
  grad.addColorStop(1, 'rgba(255,235,170,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 16, 128)
  beamTex = new T.CanvasTexture(c)
  return beamTex
}

function staticMat(color, rough = 0.5, metal = 0.16, emissive = false) {
  const key = `${color}|${rough}|${metal}|${emissive ? 1 : 0}`
  if (!staticMats.has(key)) {
    const opts = { color, roughness: rough, metalness: metal }
    if (emissive) {
      opts.emissive = new T.Color(color)
      opts.emissiveIntensity = 1.6
    }
    staticMats.set(key, new T.MeshStandardMaterial(opts))
  }
  return staticMats.get(key)
}

function dynMat(owned, color, rough = 0.5, metal = 0.16) {
  const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal })
  owned.push(m)
  return m
}

function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

function shape(parent, geo, mat, p, s) {
  const o = new T.Mesh(geo, mat)
  o.position.set(...p)
  o.scale.set(...s)
  o.castShadow = true
  parent.add(o)
  return o
}

const oval = (p, m, a, s) => shape(p, ball, m, a, s)
const box = (p, m, a, s) => shape(p, cube, m, a, s)

function span(o, a, b, r) {
  const d = V(...b).sub(V(...a))
  const len = d.length()
  o.position.copy(V(...a).lerp(V(...b), 0.5))
  o.scale.set(r, len || 0.0001, r)
  if (len > 1e-5) o.quaternion.setFromUnitVectors(up, d.normalize())
  return o
}

const rod = (p, m, a, b, r) => span(shape(p, cylinder, m, a, [1, 1, 1]), a, b, r)

function ring(p, m, a, r, t) {
  const k = r.toFixed(4) + ':' + t.toFixed(4)
  if (!torusCache.has(k)) torusCache.set(k, new T.TorusGeometry(r, t, 10, 64))
  return shape(p, torusCache.get(k), m, a, [1, 1, 1])
}

const PAL = {
  black: 0x131917,
  rubber: 0x171816,
  dark: 0x2a3438,
  silver: 0xb9c0bb,
  gold: 0xe99f36,
  copper: 0xc46b3b,
  leather: 0x9a4e2f,
  bone: 0xfff5d5,
  orange: 0xe54917,
}

export function bike(b) {
  const root = new T.Group()
  const frame = group(root)
  const pilot = group(frame)
  const wheels = []
  const legs = []
  const riderArms = []
  const ownedMats = []

  const frameSpec = getPart(b, 'Frame')
  const forkSpec = getPart(b, 'Fork')
  const shockSpec = getPart(b, 'Shock')
  const wheelSpec = getPart(b, 'Wheels')
  const tireSpec = getPart(b, 'Tires')
  const brakeSpec = getPart(b, 'Brakes')
  const gearSpec = getPart(b, 'Gearing')
  const stemSpec = getPart(b, 'Stem')
  const hubSpec = getPart(b, 'Hubs')
  const barSpec = getPart(b, 'Bars')
  const saddleSpec = getPart(b, 'Saddle')
  const pedalSpec = getPart(b, 'Pedals')
  const fin = findById(finishes, b.finish)
  const sidewallSpec = findById(sidewalls, b.sidewall)

  // Dynamic user-picked materials are owned by this bike instance and disposed cleanly.
  const paintColor = frameSpec.rawTi ? '#9ea5a0' : b.paint
  const paintMat = dynMat(ownedMats, paintColor, frameSpec.rawTi ? 0.34 : fin.rough, frameSpec.rawTi ? 0.86 : fin.metal)
  const trimMat = dynMat(ownedMats, b.trim, Math.max(0.18, fin.rough - 0.06), Math.min(0.85, fin.metal + 0.18))
  const jerseyMat = dynMat(ownedMats, b.jersey || '#c95428', 0.82, 0.04)
  const jerseyHiMat = dynMat(ownedMats, new T.Color(b.jersey || '#c95428').offsetHSL(0, 0, 0.09).getStyle(), 0.78, 0.04)
  const helmetMat = dynMat(ownedMats, b.helmet || '#f6eccf', 0.28, 0.12)

  // Shared static hardware materials
  const rubberMat = staticMat(PAL.rubber, 0.9, 0.04)
  const darkMat = staticMat(PAL.dark, 0.46, 0.42)
  const blackMat = staticMat(PAL.black, 0.56, 0.2)
  const silverMat = staticMat(PAL.silver, 0.2, 0.88)
  const goldMat = staticMat(PAL.gold, 0.18, 0.88)
  const copperMat = staticMat(PAL.copper, 0.22, 0.84)
  const leatherMat = staticMat(PAL.leather, 0.68, 0.06)
  const orangeMat = staticMat(PAL.orange, 0.34, 0.55)
  const boneMat = staticMat(PAL.bone, 0.38, 0.18)
  const skinMat = staticMat(0x45322a, 0.75, 0.05)

  const two = b.pattern === 'two-tone'
  const tube = frameSpec.tube
  const axle = PHYSICS.axleHeight
  const rearX = PHYSICS.rearAxleX
  const frontX = PHYSICS.frontAxleX
  const bb = [-0.09, 0.333, 0]
  const seat = [-0.265, 0.795, 0]
  const head = [0.425, 0.834, 0]
  const neck = [0.47, 0.704, 0]
  const stemTip = [head[0] - stemSpec.length, barSpec.stemY, 0]

  // Cockpit pivots cleanly around the headtube center so bars & grips steer into corners.
  const steerPivot = group(frame, head[0], barSpec.stemY, 0)
  const cockpit = group(steerPivot, -head[0], -barSpec.stemY, 0)

  function stripe(a, e, t, q, r, mat = trimMat) {
    const at = u => a.map((v, i) => v + (e[i] - v) * u)
    rod(frame, mat, at(t), at(t + q), r * 1.045)
  }

  rod(frame, paintMat, bb, neck, tube * 1.32)
  rod(frame, two ? trimMat : paintMat, seat, head, tube)
  rod(frame, paintMat, seat, bb, 0.029)
  rod(frame, two ? trimMat : paintMat, head, neck, 0.044)

  if (b.pattern === 'rally') {
    for (const [t, w] of [[0.48, 0.04], [0.56, 0.1], [0.7, 0.04]]) stripe(bb, neck, t, w, tube * 1.32)
  } else if (b.pattern === 'contour') {
    for (let i = 0; i < 10; i++) {
      stripe(bb, neck, 0.25 + 0.057 * i, 0.011 + 0.002 * i, tube * 1.32)
      stripe(seat, head, 0.08 + 0.045 * i, 0.012, tube)
    }
  } else if (b.pattern === 'topo') {
    for (let i = 0; i < 6; i++) {
      stripe(bb, neck, 0.18 + 0.11 * i, 0.022, tube * 1.34)
      stripe(seat, head, 0.14 + 0.12 * i, 0.018, tube * 1.02)
    }
    stripe(seat, bb, 0.3, 0.05, 0.03)
    stripe(seat, bb, 0.62, 0.04, 0.03)
  } else if (b.pattern === 'fade') {
    const c1 = new T.Color(paintColor)
    const c2 = new T.Color(b.trim)
    for (let i = 0; i < 8; i++) {
      const u = i / 7
      const m = dynMat(ownedMats, c1.clone().lerp(c2, u).getStyle(), fin.rough, fin.metal)
      stripe(bb, neck, 0.25 + u * 0.55, 0.09, tube * 1.33, m)
      stripe(seat, head, 0.1 + u * 0.75, 0.11, tube * 1.01, m)
    }
  } else if (b.pattern === 'splatter') {
    let sd = 17
    const rn = () => ((sd = Math.imul(sd, 1664525) + 1013904223 >>> 0) / 4294967296)
    for (let i = 0; i < 20; i++) {
      const t = 0.08 + rn() * 0.84
      const pt = bb.map((v, j) => v + (neck[j] - v) * t)
      oval(frame, trimMat, [pt[0], pt[1] + (rn() - 0.5) * tube * 0.9, (rn() - 0.5) * tube * 2.1], [0.01 + rn() * 0.022, 0.008 + rn() * 0.016, 0.008 + rn() * 0.016])
      const ps = seat.map((v, j) => v + (head[j] - v) * t)
      oval(frame, trimMat, [ps[0], ps[1] + (rn() - 0.5) * tube * 0.8, (rn() - 0.5) * tube * 1.7], [0.009 + rn() * 0.018, 0.007 + rn() * 0.014, 0.007 + rn() * 0.014])
    }
  }

  // Saddle & dropper post
  rod(frame, blackMat, seat, [-0.292, saddleSpec.saddleY, 0], 0.019)
  const wideSaddle = saddleSpec.id === 'couch-potato'
  const djSaddle = saddleSpec.id === 'dirt-jump'
  oval(frame, wideSaddle ? leatherMat : blackMat, [-0.293, saddleSpec.saddleY, 0], [djSaddle ? 0.12 : 0.144, 0.032, wideSaddle ? 0.126 : djSaddle ? 0.068 : 0.075])
  if (wideSaddle) {
    for (const s of [-1, 1]) rod(frame, silverMat, [-0.34, saddleSpec.saddleY - 0.045, s * 0.04], [-0.34, saddleSpec.saddleY - 0.01, s * 0.04], 0.012)
  }

  // Stem & spacer stack
  rod(frame, darkMat, [head[0], barSpec.stemY, 0], head, 0.026)
  rod(cockpit, stemSpec.id === 'direct-30' ? trimMat : darkMat, [head[0], barSpec.stemY, 0], stemTip, 0.024)

  // Fork finish selection
  const isFactory = forkSpec.id === 'factory-180'
  const isLefty = forkSpec.id === 'left-field'
  const isDualCrown = forkSpec.id === 'dual-crown-200'
  const isInverted = forkSpec.id === 'inverted-160'
  const defaultFork = isFactory ? goldMat : isInverted ? copperMat : silverMat
  const forkMap = { match: defaultFork, black: blackMat, silver: silverMat, gold: goldMat, copper: copperMat }
  const forkMat = forkMap[b.forkFinish] || defaultFork
  const lowerMat = isInverted ? forkMat : blackMat
  const upperMat = isInverted ? blackMat : forkMat
  const barMat = barSpec.id === 'klunker' ? silverMat : blackMat

  for (const side of [-1, 1]) {
    const z = side * 0.063
    rod(frame, two ? trimMat : paintMat, [rearX, axle, z], bb, 0.019)
    rod(frame, two ? trimMat : paintMat, [rearX, axle, z], [-0.205, 0.651, 0], 0.016)
    if (!(isLefty && side === 1)) {
      const topY = isDualCrown ? barSpec.stemY + 0.015 : 0.764
      const topX = isDualCrown ? 0.42 : 0.45
      rod(frame, isInverted ? darkMat : upperMat, [topX, topY, z], [frontX, axle, z], isInverted ? 0.031 : 0.022)
      rod(frame, lowerMat, [0.53, isFactory ? 0.566 : isDualCrown ? 0.55 : 0.6, z], [frontX, axle, z], isInverted ? 0.023 : 0.031)
      rod(frame, trimMat, [0.548, 0.563, z], [0.56, 0.534, z], 0.032)
    }
    const end = [stemTip[0] + barSpec.sweepX, barSpec.stemY + barSpec.riseY, side * barSpec.width]
    rod(cockpit, barMat, stemTip, end, 0.016)
    rod(cockpit, trimMat, [end[0] + 0.01, end[1], end[2] * 0.68], end, 0.022)
    rod(cockpit, silverMat, [stemTip[0] + 0.02, barSpec.stemY, side * 0.23], [stemTip[0] + 0.05, barSpec.stemY - 0.027, side * 0.33], 0.007)
    rod(cockpit, blackMat, [stemTip[0] + 0.02, barSpec.stemY, side * 0.226], [0.524, 0.72, side * 0.1], 0.005)
    riderArms.push(oval(cockpit, darkMat, [end[0] + 0.006, end[1] + 0.008, end[2] * 0.855], [0.055, 0.045, 0.058]))
    riderArms.push(rod(cockpit, staticMat(0x344044, 0.75, 0.05), [0.042, 1.073, side * 0.262], [end[0], end[1], end[2] * 0.855], 0.043))
  }
  rod(frame, darkMat, [0.45, 0.766, -0.07], [0.45, 0.766, 0.07], 0.028)
  if (isDualCrown) {
    rod(frame, darkMat, [0.42, barSpec.stemY + 0.01, -0.076], [0.42, barSpec.stemY + 0.01, 0.076], 0.024)
    box(frame, trimMat, [0.425, barSpec.stemY + 0.01, 0], [0.05, 0.022, 0.05])
  }

  // Rear shock
  rod(frame, silverMat, [-0.205, 0.651, 0], [0.052, 0.5, 0], 0.024)
  if (shockSpec.id === 'piggyback-air') {
    rod(frame, darkMat, [-0.19, 0.69, 0], [-0.08, 0.62, 0], 0.021)
    rod(frame, goldMat, [-0.09, 0.625, 0], [-0.075, 0.616, 0], 0.023)
  }
  const coils = shockSpec.id === 'dh-steel-coil' ? 10 : 8
  const coilMat = shockSpec.id === 'copper-coil' || shockSpec.id === 'dh-steel-coil' ? orangeMat : shockSpec.id === 'race-air' ? trimMat : blackMat
  const coilRad = shockSpec.id === 'dh-steel-coil' ? 0.056 : shockSpec.id === 'copper-coil' ? 0.05 : 0.035
  for (let i = 0; i < coils; i++) {
    const f = i / coils
    rod(frame, coilMat, [-0.172 + f * 0.16, 0.632 - f * 0.094, 0], [-0.16 + f * 0.16, 0.625 - f * 0.094, 0], coilRad)
  }

  // Gearbox enclosure
  if (gearSpec.id === 'gearbox') {
    box(frame, darkMat, [-0.09, 0.355, 0], [0.19, 0.14, 0.11])
    box(frame, trimMat, [-0.09, 0.355, 0.058], [0.11, 0.06, 0.008])
    box(frame, trimMat, [-0.09, 0.355, -0.058], [0.11, 0.06, 0.008])
  }

  // Wheels, sidewalls, rims, hubs, disc brakes
  const rimAccMap = { trim: trimMat, stealth: blackMat, white: boneMat, gold: goldMat }
  const rimAccMat = rimAccMap[b.rimAccent] || trimMat
  const hubMat = hubSpec.id === 'high-engage' ? trimMat : hubSpec.id === 'dh-boost' ? goldMat : darkMat
  const spokeMat = staticMat(0x606662, 0.35, 0.72)
  for (const front of [false, true]) {
    const rad = !front && wheelSpec.smallRear ? PHYSICS.mulletRearHeight : axle
    const x = front ? frontX : rearX
    const w = group(root, x, rad, 0)
    const tire = tireSpec.section
    wheels.push(w)
    ring(w, rubberMat, [0, 0, 0], rad - tire, tire)
    if (sidewallSpec.color !== null) {
      ring(w, staticMat(sidewallSpec.color, 0.78, 0.05), [0, 0, 0], rad - 1.4 * tire, tire * 0.8)
    }
    const rim = rad - 1.84 * tire
    ring(w, blackMat, [0, 0, 0], rim, wheelSpec.rimThick)
    ring(w, rimAccMat, [0, 0, 0], rim + 0.007, 0.009)

    const tread = new T.InstancedMesh(cube, rubberMat, 68)
    const spokes = new T.InstancedMesh(cylinder, spokeMat, wheelSpec.spokes)
    const p = new T.Object3D()
    for (let i = 0; i < 68; i++) {
      const a = 2 * Math.PI * i / 68
      p.rotation.set(0, 0, a)
      p.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0)
      p.scale.set(tireSpec.treadW, 0.016, tire * 1.5)
      p.updateMatrix()
      tread.setMatrixAt(i, p.matrix)
    }
    for (let i = 0; i < wheelSpec.spokes; i++) {
      const u = 2 * Math.PI * i / wheelSpec.spokes
      span(p, [0, 0, i % 2 ? 0.044 : -0.044], [Math.cos(u) * rim, Math.sin(u) * rim, 0], 0.002)
      p.updateMatrix()
      spokes.setMatrixAt(i, p.matrix)
    }
    w.add(tread, spokes)
    rod(w, hubMat, [0, 0, -0.072], [0, 0, 0.072], hubSpec.id === 'dh-boost' ? 0.034 : 0.027)
    ring(w, hubMat, [0, 0, -0.046], 0.038, 0.009)
    ring(w, hubMat, [0, 0, 0.046], 0.038, 0.009)
    ring(w, silverMat, [0, 0, -0.053], brakeSpec.rotor, 0.012)
    for (let i = 0; i < 6; i++) {
      rod(w, silverMat, [0, 0, -0.053], [Math.cos(i * 1.047) * brakeSpec.rotor, Math.sin(i * 1.047) * brakeSpec.rotor, -0.053], 0.005)
    }
    box(frame, brakeSpec.orangeCaliper ? orangeMat : darkMat, [x + 0.04, rad + brakeSpec.rotor * 0.85, -0.071], [0.07, 0.055, 0.032])
    if (brakeSpec.fins) {
      for (let f = 0; f < 3; f++) box(frame, silverMat, [x + 0.028 + f * 0.013, rad + brakeSpec.rotor * 0.85 + 0.033, -0.071], [0.005, 0.02, 0.034])
    }
  }

  // Drivetrain & pedals
  const isWireless = gearSpec.id === 'wireless-12s'
  const isSS = gearSpec.id === 'singlespeed'
  const chainR = gearSpec.chainRadius
  ring(frame, isWireless ? goldMat : darkMat, [-0.09, 0.333, 0.084], chainR, 0.012)
  ring(frame, silverMat, [rearX, axle, 0.077], isSS ? 0.046 : 0.063, 0.012)
  const pedalMat = pedalSpec.id === 'bear-traps' || pedalSpec.id === 'composite-wide' ? trimMat : pedalSpec.id === 'enduro-clip' ? goldMat : blackMat
  for (const side of [-1, 1]) {
    rod(frame, isWireless ? goldMat : blackMat, [rearX, axle + 0.063 * side, 0.078], [-0.09, 0.333 + side * chainR, 0.084], 0.006)
    const crank = rod(frame, darkMat, bb, [0, 0, 0], 0.015)
    const foot = group(frame)
    box(foot, pedalMat, [0, 0, 0], [pedalSpec.id === 'clipless' ? 0.064 : 0.115, 0.02, pedalSpec.id === 'composite-wide' ? 0.115 : 0.103])
    oval(foot, staticMat(PAL.bone, 0.65, 0.06), [0.012, 0.039, 0], [0.121, 0.041, 0.054])
    legs.push({ side, foot, crank, thigh: rod(pilot, blackMat, bb, seat, 0.09), shin: rod(pilot, darkMat, bb, seat, 0.061), knee: oval(pilot, blackMat, bb, [0.078, 0.09, 0.072]) })
  }
  if (!isSS && gearSpec.id !== 'gearbox') rod(frame, isWireless ? goldMat : blackMat, [rearX, axle, 0.081], [-0.54, 0.244, 0.081], 0.025)

  // Rider torso, arms, head/helmet
  const riderBody = group(pilot)
  oval(pilot, blackMat, [-0.258, 1, 0], [0.161, 0.129, 0.155])
  rod(riderBody, jerseyMat, [-0.27, 0.977, 0], [0.008, 1.298, 0], 0.163)
  oval(riderBody, jerseyHiMat, [-0.02, 1.274, 0], [0.148, 0.132, 0.217])
  oval(riderBody, staticMat(0x263d38, 0.8, 0.05), [-0.227, 1.24, 0], [0.107, 0.232, 0.143]).rotation.z = -0.65
  oval(riderBody, staticMat(0x47624e, 0.8, 0.05), [-0.297, 1.278, 0], [0.067, 0.151, 0.121]).rotation.z = -0.65
  const upperLinks = []
  for (const s of [-1, 1]) {
    const arm = rod(pilot, blackMat, [-0.012, 1.29, s * 0.187], [0.042, 1.073, s * 0.262], 0.059)
    const sleeveCap = rod(pilot, jerseyHiMat, [-0.012, 1.29, s * 0.187], [0.02, 1.151, s * 0.234], 0.075)
    const elbow = oval(pilot, staticMat(0x253132, 0.7, 0.08), [0.042, 1.073, s * 0.262], [0.063, 0.059, 0.062])
    upperLinks.push({ s, arm, sleeveCap, elbow })
    rod(riderBody, blackMat, [-0.242, 1.13, s * 0.105], [-0.137, 1.362, s * 0.143], 0.019)
    rod(riderBody, staticMat(0x212824, 0.7, 0.08), [-0.008, 1.185, s * 0.222], [0.019, 1.146, s * 0.234], 0.076)
    oval(riderBody, darkMat, [0.03, 1.471, s * 0.122], [0.044, 0.048, 0.019])
  }
  rod(riderBody, staticMat(0xb7bb8d, 0.75, 0.05), [-0.355, 1.319, -0.066], [-0.355, 1.319, 0.066], 0.011)
  oval(riderBody, staticMat(0x252e2e, 0.5, 0.2), [0.083, 1.466, 0], [0.148, 0.061, 0.152])
  oval(riderBody, skinMat, [0.113, 1.426, 0], [0.113, 0.128, 0.113])
  oval(riderBody, staticMat(0x20282b, 0.4, 0.3), [0.206, 1.44, 0], [0.057, 0.05, 0.115])
  oval(riderBody, helmetMat, [0.106, 1.505, 0], [0.165, 0.115, 0.148])
  box(riderBody, trimMat, [0.236, 1.522, 0], [0.153, 0.017, 0.242]).rotation.z = -0.16
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) oval(riderBody, darkMat, [0.047 + i * 0.047, 1.549, s * 0.13], [0.014, 0.036, 0.012]).rotation.z = -0.45
  }

  // Accessories
  const has = k => (b.gear || []).includes(k)
  if (has('Water bottle')) {
    rod(frame, staticMat(PAL.bone, 0.45, 0.08), [0.023, 0.507, 0], [0.182, 0.685, 0], 0.04)
    rod(frame, trimMat, [0.182, 0.685, 0], [0.193, 0.707, 0], 0.022)
  }
  if (has('Bar roll')) {
    rod(cockpit, staticMat(0x75784a, 0.84, 0.04), [stemTip[0] + 0.083, barSpec.stemY, -0.167], [stemTip[0] + 0.083, barSpec.stemY, 0.167], 0.083)
    for (const z of [-0.1, 0.1]) rod(cockpit, blackMat, [stemTip[0] + 0.083, barSpec.stemY, z], [stemTip[0] + 0.083, barSpec.stemY, z + 0.022], 0.087)
  }
  let lightBeam = null
  if (has('Trail light')) {
    rod(cockpit, blackMat, [stemTip[0] + 0.026, barSpec.stemY + 0.065, -0.16], [stemTip[0] + 0.124, barSpec.stemY + 0.065, -0.16], 0.036)
    oval(cockpit, staticMat(0xfff3bc, 0.1, 0.05, true), [stemTip[0] + 0.126, barSpec.stemY + 0.065, -0.16], [0.012, 0.031, 0.031])
    const beamMat = new T.MeshBasicMaterial({ color: 0xfff2c2, map: getBeamTex(), transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })
    ownedMats.push(beamMat)
    const cone = new T.Mesh(beamGeo, beamMat)
    cone.rotation.z = Math.PI / 2
    cone.position.set(stemTip[0] + 2.32, barSpec.stemY - 0.28, -0.16)
    cockpit.add(cone)
    lightBeam = cone
  }
  if (has('Lucky duck')) {
    oval(cockpit, staticMat(0xffc428, 0.35, 0.1), [stemTip[0] + 0.005, barSpec.stemY + 0.063, 0.093], [0.063, 0.046, 0.044])
    oval(cockpit, staticMat(0xffc428, 0.35, 0.1), [stemTip[0] + 0.02, barSpec.stemY + 0.118, 0.093], [0.044, 0.044, 0.044])
    oval(cockpit, staticMat(PAL.orange, 0.4, 0.08), [stemTip[0] + 0.061, barSpec.stemY + 0.112, 0.093], [0.033, 0.012, 0.028])
    for (const s of [-1, 1]) oval(cockpit, blackMat, [stemTip[0] + 0.039, barSpec.stemY + 0.13, 0.093 + s * 0.036], [0.007, 0.007, 0.007])
    oval(cockpit, blackMat, [stemTip[0] + 0.023, barSpec.stemY + 0.152, 0.093], [0.046, 0.021, 0.046])
    box(cockpit, trimMat, [stemTip[0] + 0.023, barSpec.stemY + 0.18, 0.093], [0.101, 0.007, 0.014])
  }
  if (has('Mudguard')) box(frame, blackMat, [-0.635, 0.763, 0], [0.418, 0.019, 0.105]).rotation.z = 0.05
  if (has('Front fender')) box(frame, blackMat, [frontX, 0.74, 0], [0.34, 0.014, 0.095]).rotation.z = -0.12
  if (has('Brass bell')) oval(cockpit, goldMat, [stemTip[0] - 0.006, barSpec.stemY + 0.05, -0.207], [0.044, 0.044, 0.044])
  if (has('Saddle bag')) box(frame, staticMat(0x46533d, 0.86, 0.04), [-0.38, saddleSpec.saddleY - 0.085, 0], [0.148, 0.116, 0.121])
  if (has('Frame bag')) {
    box(frame, staticMat(0x3a4236, 0.84, 0.04), [0.09, 0.705, 0], [0.42, 0.15, 0.085]).rotation.z = 0.06
    box(frame, trimMat, [0.09, 0.745, 0.046], [0.36, 0.014, 0.008]).rotation.z = 0.06
    box(frame, trimMat, [0.09, 0.745, -0.046], [0.36, 0.014, 0.008]).rotation.z = 0.06
  }
  if (has('Tool strap')) {
    box(frame, trimMat, [0.06, 0.815, 0], [0.11, 0.035, 0.065])
    oval(frame, blackMat, [0.06, 0.79, 0], [0.052, 0.028, 0.034])
  }
  if (has('GPS unit')) {
    box(cockpit, blackMat, [stemTip[0] + 0.055, barSpec.stemY + 0.036, 0], [0.068, 0.019, 0.046]).rotation.z = -0.35
    box(cockpit, staticMat(0x22c5c6, 0.2, 0.1, true), [stemTip[0] + 0.052, barSpec.stemY + 0.046, 0], [0.044, 0.004, 0.032]).rotation.z = -0.35
  }
  if (has('Rear rack')) {
    box(frame, darkMat, [-0.6, 0.77, 0], [0.42, 0.018, 0.15])
    for (const s of [-1, 1]) {
      rod(frame, silverMat, [rearX, axle, s * 0.075], [-0.45, 0.77, s * 0.072], 0.01)
      rod(frame, silverMat, [rearX, axle, s * 0.075], [-0.75, 0.77, s * 0.072], 0.01)
    }
  }
  if (has('Handlebar basket')) {
    box(cockpit, staticMat(0x7c827e, 0.4, 0.75), [stemTip[0] + 0.18, barSpec.stemY - 0.05, 0], [0.21, 0.15, 0.31])
    box(cockpit, staticMat(0x1f2622, 0.7, 0.1), [stemTip[0] + 0.18, barSpec.stemY - 0.04, 0], [0.19, 0.14, 0.29])
    for (const s of [-1, 1]) rod(cockpit, silverMat, [stemTip[0] + 0.05, barSpec.stemY - 0.01, s * 0.11], [stemTip[0] + 0.12, barSpec.stemY - 0.11, s * 0.11], 0.008)
  }
  if (has('Race flag')) {
    rod(frame, silverMat, [rearX, 0.37, 0.084], [-0.746, 1.532, 0.084], 0.006)
    box(frame, trimMat, [-0.847, 1.482, 0.084], [0.21, 0.107, 0.008])
    box(frame, blackMat, [-0.822, 1.482, 0.092], [0.026, 0.108, 0.006])
  }

  const sleeves = group(cockpit)
  for (const s of [-1, 1]) {
    rod(sleeves, staticMat(0x344044, 0.78, 0.05), [0.045, 1.073, s * 0.262], [-0.022, 1.093, s * 0.31], 0.047)
    rod(sleeves, jerseyMat, [0.036, 1.075, s * 0.269], [-0.185, 1.14, s * 0.44], 0.058)
    rod(sleeves, staticMat(0x20282b, 0.55, 0.15), [0.082, 1.064, s * 0.278], [0.021, 1.078, s * 0.268], 0.048)
  }

  function pose(m, angle, travel, steerAngle = 0, brakeFrac = 0, pedalFrac = 0, leanAngle = 0, airFrac = 0, preload = 0) {
    const frontW = wheels[1]
    const rearW = wheels[0]
    rearW.rotation.set(0, 0, -m / rearW.position.y)
    // Euler 'YXZ': spin around local Z first, then turn around vertical Y by -steerAngle (right = +Z).
    frontW.rotation.set(0, -steerAngle * 0.72, -m / frontW.position.y, 'YXZ')
    steerPivot.rotation.y = -steerAngle
    frame.position.y = -travel

    const rpx = pedalFrac * 0.04 - brakeFrac * 0.08 - airFrac * 0.06 - preload * 0.04
    const rpy = -brakeFrac * 0.03 - preload * 0.07 + airFrac * 0.04
    const rpz = leanAngle * 0.04
    riderBody.position.set(rpx, rpy, rpz)
    riderBody.rotation.set(leanAngle * -0.12, -steerAngle * 0.18, -pedalFrac * 0.05 + brakeFrac * 0.1 - preload * 0.12 + airFrac * 0.08)

    const cs = Math.cos(-steerAngle)
    const sn = Math.sin(-steerAngle)
    for (const u of upperLinks) {
      const dx = 0.042 - head[0]
      const dz = u.s * 0.262
      const elbow = [head[0] + dx * cs + dz * sn, 1.073, -dx * sn + dz * cs]
      const shoulder = [-0.012 + rpx, 1.29 + rpy, u.s * 0.187 + rpz]
      const capEnd = [shoulder[0] + (elbow[0] - shoulder[0]) * 0.55, shoulder[1] + (elbow[1] - shoulder[1]) * 0.55, shoulder[2] + (elbow[2] - shoulder[2]) * 0.55]
      u.elbow.position.set(...elbow)
      span(u.arm, shoulder, elbow, 0.059)
      span(u.sleeveCap, shoulder, capEnd, 0.075)
    }
    for (const l of legs) {
      const s = l.side
      const p = [-0.09 + 0.159 * s * Math.cos(angle), 0.333 + 0.159 * s * Math.sin(angle), s * 0.119]
      l.foot.position.set(...p)
      span(l.crank, [-0.09, 0.333, s * 0.089], p, 0.017)
      const knee = [0.04 + 0.42 * (p[0] + 0.09) + 0.43 * (p[1] - 0.333), 0.485 + 0.52 * p[1], s * 0.14]
      l.knee.position.set(...knee)
      span(l.thigh, [-0.249, 1, s * 0.074], knee, 0.089)
      span(l.shin, knee, p, 0.06)
    }
  }

  let currentView = 'follow'
  function mode(view) {
    currentView = view
    sleeves.visible = view === 'eyes'
    pilot.visible = view !== 'lab' && view !== 'eyes'
    if (lightBeam) lightBeam.visible = view !== 'lab' && lightBeam.material.opacity > 0.001
    for (const o of riderArms) o.visible = view !== 'lab'
    for (const l of legs) l.foot.children[1].visible = view !== 'lab' && view !== 'eyes'
  }

  pose(0, 0.28, 0)
  return {
    root,
    pose,
    mode,
    setLightIntensity(darkness) {
      if (!lightBeam) return
      const on = currentView !== 'lab' && darkness > 0.25
      lightBeam.visible = on
      lightBeam.material.opacity = on ? (darkness - 0.25) * 0.42 : 0
    },
    dispose() {
      root.traverse(o => { if (o.isInstancedMesh) o.dispose() })
      for (const m of ownedMats) m.dispose()
      root.removeFromParent()
    },
  }
}
