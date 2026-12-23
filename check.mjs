import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as T from './three.module.min.js'
import { parts, gear, presets, guides, partTips, fresh, stats, stopDecel, mergeBuild, lightModes, buildFeatures, featureHeight, featureSlope } from './catalog.js'
import { simulate, start } from './ride.js'

const dir = path.dirname(fileURLToPath(import.meta.url))
const pack = JSON.parse(fs.readFileSync(path.join(dir, 'rides.json'), 'utf8'))

// Minimal headless trace helper matching land.js
function traceNoDom(data) {
  const raw = data.line.map(([x, z, h]) => new T.Vector3(x, h, z))
  const curve = new T.CatmullRomCurve3(raw.map((p, i) => {
    let h = 0, x = 0, z = 0
    for (let j = -3; j <= 3; j++) {
      const v = raw[T.MathUtils.clamp(i + j, 0, raw.length - 1)]
      h += v.y * (4 - Math.abs(j)) / 16
      if (Math.abs(j) <= 1) { x += v.x * (2 - Math.abs(j)) / 4; z += v.z * (2 - Math.abs(j)) / 4 }
    }
    return i === 0 || i === raw.length - 1 ? p : new T.Vector3(x, h, z)
  }))
  curve.arcLengthDivisions = 1800
  const length = Math.round(curve.getLength())
  const points = curve.getSpacedPoints(length)
  const rows = points.map((p, i) => {
    const dir = points[Math.min(i + 2, length)].clone().sub(points[Math.max(0, i - 2)]).normalize()
    return { p, dir, right: new T.Vector3(-dir.z, 0, dir.x).normalize() }
  })
  const at = d => {
    const f = T.MathUtils.clamp(d, 0, length - 0.0001), i = Math.floor(f), a = rows[i], b = rows[i + 1]
    const dir = a.dir.clone().lerp(b.dir, f - i).normalize(), p = a.p.clone().lerp(b.p, f - i)
    if (d < 0 || d > length) p.addScaledVector(dir, d - f)
    return { dir, p, right: new T.Vector3(-dir.z, 0, dir.x).normalize() }
  }
  const features = buildFeatures(data, at, length)
  return {
    data,
    length,
    at,
    features,
    feat: d => featureHeight(features, d),
    featSlope: d => featureSlope(features, d),
    bump: d => data.rough * (0.057 * Math.sin(d * 1.17) + 0.032 * Math.sin(2.6 * d) + 0.08 * Math.cos(d * 0.61)),
  }
}

// 1. Right-hand-rule lean, yaw, steering, and handlebar-grip checks
const flatTrail = {
  data: { rough: 0 },
  length: 500,
  at: d => ({ p: new T.Vector3(d, 0, 0), dir: new T.Vector3(1, 0, 0), right: new T.Vector3(0, 0, 1) }),
  bump: () => 0,
}
const stockStats = stats(fresh())
for (const [label, cmd] of [['RIGHT', 1], ['LEFT', -1]]) {
  const r = start()
  r.speed = 10
  for (let i = 0; i < 30; i++) simulate(r, flatTrail, stockStats, { assist: false, steer: cmd, brake: 0, pedal: 0 }, 1 / 60)
  const euler = new T.Euler(r.lean, -Math.atan2(0, 1) - r.yaw, 0, 'YZX')
  const top = new T.Vector3(0, 1, 0).applyEuler(euler)
  const front = new T.Vector3(1, 0, 0).applyEuler(euler)
  const rightGrip = new T.Vector3(0, 0, 0.4).applyEuler(new T.Euler(0, -r.steer, 0))
  assert.equal(Math.sign(r.offset), cmd, `${label}: offset sign`)
  assert.equal(Math.sign(top.z), cmd, `${label}: lean sign (top.z)`)
  assert.equal(Math.sign(front.z), cmd, `${label}: steer yaw sign (front.z)`)
  assert.equal(Math.sign(rightGrip.x), -cmd, `${label}: handlebar turn sign`)
  console.log(`PASS steer/lean ${label}: lean=${r.lean.toFixed(3)} yaw=${r.yaw.toFixed(3)} top.z=${top.z.toFixed(3)} front.z=${front.z.toFixed(3)}`)
}

// 2. All 4 real US trails complete identically at 30 Hz and 60 Hz
for (const raw of pack.rides) {
  const t = traceNoDom(raw)
  const times = []
  for (const hz of [30, 60]) {
    const r = start()
    r.speed = 2.6
    let steps = 0
    while (r.s < t.length && steps < hz * 600) {
      simulate(r, t, stockStats, { assist: true, steer: 0, brake: 0, pedal: 1 }, 1 / hz)
      assert.ok(Number.isFinite(r.speed) && Number.isFinite(r.lean) && Number.isFinite(r.offset), `NaN on ${raw.id}`)
      steps++
    }
    assert.ok(r.s >= t.length, `${raw.id} finished at ${hz}Hz`)
    times.push(r.elapsed.toFixed(2))
  }
  assert.equal(times[0], times[1], `${raw.id} timing matches between 30Hz and 60Hz`)
  console.log(`PASS trail ${raw.id}: ${times[0]}s (30Hz === 60Hz, ${t.features.length} features)`)
}

// 3. Presets & stopDecel validity
for (const p of presets) {
  const b = p.build()
  const st = stats(b)
  assert.ok(st.every(Number.isFinite), `Preset ${p.name} finite stats`)
  assert.ok(stopDecel(st, -8) >= 0.5, `Preset ${p.name} valid stopDecel`)
  for (const cat of Object.keys(parts)) {
    assert.ok(parts[cat].some(item => item.id === b[cat]), `Preset ${p.name} valid ${cat}`)
  }
}
console.log(`PASS presets (${presets.length}), catalog (${Object.keys(parts).length} categories, ${Object.values(parts).reduce((s, a) => s + a.length, 0)} options, ${Object.keys(gear).length} gear, ${lightModes.length} lights)`)

// 4. Backward-compatible save migration (legacy integers + named IDs + invalid values)
const migrated = mergeBuild({ Frame: 4, Fork: 3, finish: 2, pattern: 5, timeOfDay: 4, gear: ['Lucky duck', 'Removed item'], paint: '#112233' })
assert.equal(migrated.Frame, 'titanium-trail')
assert.equal(migrated.Fork, 'dual-crown-200')
assert.equal(migrated.finish, 'matte')
assert.equal(migrated.pattern, 'fade')
assert.equal(migrated.timeOfDay, 'dusk')
assert.deepEqual(migrated.gear, ['Lucky duck'])
assert.equal(migrated.paint, '#112233')
console.log('PASS legacy save migration')

// 4b. Bunny-hop launch & airborne landing cycle
{
  const hr = start()
  hr.speed = 9
  for (let i = 0; i < 15; i++) simulate(hr, flatTrail, stockStats, { assist: false, steer: 0, brake: 0, pedal: 0, hop: 1 }, 1 / 60)
  assert.ok(hr.preload > 0.4, 'preload builds while holding hop')
  let peaked = 0
  let whipped = 0
  for (let i = 0; i < 90; i++) {
    simulate(hr, flatTrail, stockStats, { assist: false, steer: 1, brake: 0, pedal: 0, hop: 0 }, 1 / 60)
    peaked = Math.max(peaked, hr.airY)
    whipped = Math.max(whipped, Math.abs(hr.whip))
  }
  assert.ok(peaked > 0.3 && peaked < 0.7, `bunny-hop clears a real-world height (peak=${peaked.toFixed(2)}m)`)
  assert.ok(whipped > 0.15, `airborne whip responds to steer (whip=${whipped.toFixed(2)})`)
  assert.equal(hr.airY, 0, 'lands back on ground')
  assert.ok(hr.landEvent > 0, 'triggers landEvent on touchdown')
  console.log(`PASS hop/airtime: peak=${peaked.toFixed(2)}m whip=${whipped.toFixed(2)} impact=${hr.landEvent.toFixed(2)}m/s`)
}

// 4b'. No hop input: a kicker launches the bike at its lip's own vertical speed, and the landing rebounds
{
  const kick = [{ kind: 'kicker', s: 60, len: 4.2, deck: 0, back: 1.4, h: 0.68, end: 65.6 }]
  const lipSlope = (featureHeight(kick, 64.17) - featureHeight(kick, 64.07)) / 0.1
  const kt = { ...flatTrail, feat: d => featureHeight(kick, d), featSlope: d => featureSlope(kick, d) }
  const r = start()
  r.s = 45
  r.speed = 11
  let launch = null, air = 0, peak = 0, maxTravel = 0, rebound = 0
  for (let i = 0; i < 400; i++) {
    const was = r.airY > 0
    simulate(r, kt, stockStats, { assist: false, steer: 0, brake: 0, pedal: 0 }, 0.01)
    if (!was && r.airY > 0 && launch === null) launch = { vy: r.vy, v: r.speed }
    if (r.airY > 0) air += 0.01
    peak = Math.max(peak, r.airY)
    if (launch && r.airY === 0) {
      const travel = r.bob - flatTrail.bump(0)
      maxTravel = Math.min(maxTravel, travel)
      if (maxTravel < -0.02) rebound = Math.max(rebound, travel - maxTravel)
    }
  }
  assert.ok(launch && Math.abs(launch.vy - lipSlope * launch.v) < 0.35 * lipSlope * launch.v, `kicker launch vy ${launch?.vy.toFixed(2)} matches lip ${(lipSlope * (launch?.v ?? 0)).toFixed(2)}`)
  assert.ok(air > 0.4 && peak > 0.5, `kicker gives real air (air=${air.toFixed(2)}s peak=${peak.toFixed(2)}m)`)
  assert.ok(rebound > 0.03, `suspension rebounds after landing (${rebound.toFixed(3)}m)`)
  console.log(`PASS kicker air: launch vy=${launch.vy.toFixed(2)} lip=${(lipSlope * launch.v).toFixed(2)} air=${air.toFixed(2)}s peak=${peak.toFixed(2)}m rebound=${rebound.toFixed(3)}m`)
}

// 4c. Bike lab wrenching guides cover all 12 categories
for (const cat of Object.keys(parts)) {
  const g = guides[cat]
  assert.ok(g && g.difficulty && g.time && g.tools && g.swap && g.tune && g.fixes, `guide complete for ${cat}`)
}
assert.ok(Object.keys(partTips).length >= 10, 'partTips populated')
console.log(`PASS guides (${Object.keys(guides).length} categories, ${Object.keys(partTips).length} part tips)`)

// 5. server.cjs allowlist covers all local JS/CSS/data files
const serverSrc = fs.readFileSync(path.join(dir, 'server.cjs'), 'utf8')
for (const file of ['index.html', 'main.js', 'catalog.js', 'input.js', 'bike.js', 'land.js', 'ride.js', 'audio.js', 'style.css', 'rides.json', 'three.module.min.js']) {
  assert.ok(serverSrc.includes(`'${file}'`), `server.cjs allowlists ${file}`)
}
console.log('PASS server.cjs allowlist')

// 6. The live site publishes exactly the files server.cjs serves
const served = [...serverSrc.match(/new Set\(\[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).sort()
const ignore = JSON.parse(fs.readFileSync(path.join(dir, 'firebase.json'), 'utf8')).hosting.ignore
assert.deepEqual(ignore[1].slice(2, -1).split('|').sort(), served, 'firebase.json publishes the server.cjs allowlist')
console.log('PASS firebase.json matches server.cjs')
console.log('ALL CHECKS PASSED')
