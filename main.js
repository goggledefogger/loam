import * as T from './three.module.min.js'
import {
  PHYSICS,
  parts,
  gear,
  colors,
  patterns,
  finishes,
  forkFinishes,
  sidewalls,
  rimAccents,
  lightModes,
  presets,
  guides,
  partTips,
  findById,
  fresh,
  stats,
  stopDecel,
  mergeBuild,
  clamp,
} from './catalog.js'
import { createAudio } from './audio.js'
import { bike } from './bike.js'
import { landscape, trace, contact, turntable } from './land.js'
import { simulate, start } from './ride.js'
import { createInput } from './input.js'

const $ = id => document.getElementById(id)
const root = document.documentElement
const canvas = $('view')
const dialog = $('modal')

const icons = {
  mount: 'M2 19 10 5l5 9 3-5 5 10H2Z M7 10l3 2 2-2',
  tool: 'M21 7a6 6 0 0 1-8 6L6 21a2.5 2.5 0 0 1-3-4l8-7a6 6 0 0 1 7-8l-4 4 3 3Z',
  map: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2Z M9 3v15m6-12v15',
  full: 'M9 4H4v5m0 6v5h5m6 0h5v-5m0-6V4h-5',
  pad: 'M8 6h8q4 0 5 5l1 6q-1 5-7-1H9q-6 6-7 1l1-6q1-5 5-5ZM6 11h4m-2-2v4m8-3h.5m1 2h.5',
  pause: 'M8 5v14M16 5v14',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  side: 'M9 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm13 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM5 16l4-7 4 7H5l11-7 3 7m-3-7-1-4h-3m-5 4h4',
  eyes: 'M2 12Q12-2 22 12 12 26 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  follow: 'M12 2l8 19-8-5-8 5Z',
  air: 'm2 8 10-5 10 5-10 5ZM3 12l9 5 9-5m-18 4 9 5 9-5',
  check: 'm4 12 5 5L20 6',
  drop: 'M4 6h12m-4-4 4 4-4 4M4 11h4l8 8m-6 0h6v-6',
  paint: 'M12 3c12 0 13 14 5 12-8-2 0 7-5 6C0 20-1 4 12 3Zm-5 8 .1 0m3-4 .1 0m5 1 .1 0',
  plus: 'M5 12h14M12 5v14',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  sound: 'M11 5 6 9H2v6h4l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7m3-9.5a9 9 0 0 1 0 12',
  mute: 'M11 5 6 9H2v6h4l5 4V5Zm5 4 5 6m0-6-5 6',
}
const icon = k => `<i aria-hidden="true"><svg width="19" height="19" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg></i>`
document.querySelectorAll('[data-icon]').forEach(i => { i.outerHTML = icon(i.dataset.icon) })

const views = { follow: 'Chase', eyes: 'Rider', side: 'Side', air: 'Aerial' }
const cameras = Object.keys(views)
const up = new T.Vector3(0, 1, 0)
const ft = x => Math.round(x * 3.28084)
const mph = x => Math.round(x * 2.237)
const mi = x => (x / 1609.344).toFixed(2)
const setMode = m => { document.body.dataset.mode = m }
const mode = () => document.body.dataset.mode
const PREF_KEY = 'loam-v1'

let renderer, world, trails, trail, rig, before, values, toastId
let run = start()
let view = 'follow'
let build = fresh()
let assist = true
let category = 'Frame'
let tab = 'Parts'
let dirty = true
let last = 0
let labOrbit = 0.23
let labTilt = 0.13
let zoom = 1
let orbit = 0
let tilt = 0
let priorMode = 'start'
let slow = 0
let dustAcc = 0
let backup = null
let mark = null
let otherBike = null
let guideOpen = false
let muted = false
let shake = 0
let audio = createAudio(false)

const camera = new T.PerspectiveCamera(55, 1, 0.04, 20000)
const studio = new T.Scene()
const floor = new T.Mesh(new T.PlaneGeometry(2.7, 1.1), new T.MeshBasicMaterial({ map: contact, transparent: true, depthWrite: false }))
floor.rotation.x = -Math.PI / 2
const padRing = new T.Mesh(new T.PlaneGeometry(2.9, 2.9), new T.MeshBasicMaterial({ map: turntable, transparent: true, depthWrite: false }))
padRing.rotation.x = -Math.PI / 2
padRing.position.set(0, -0.022, 0)
studio.add(padRing)

const backdrop = document.createElement('canvas')
backdrop.width = backdrop.height = 512
const ctx = backdrop.getContext('2d')
const grad = ctx.createRadialGradient(245, 195, 0, 255, 225, 355)
grad.addColorStop(0, '#889483')
grad.addColorStop(0.53, '#3e4f44')
grad.addColorStop(1, '#14211b')
ctx.fillStyle = grad
ctx.fillRect(0, 0, 512, 512)
studio.background = new T.CanvasTexture(backdrop)
studio.background.colorSpace = T.SRGBColorSpace
studio.add(new T.HemisphereLight(0xfffeec, 0x9e9887, 1.75))
for (const [x, y, z, p, c] of [[4, 6, 3, 2.7, 0xfff2d4], [-3.5, 2.5, -3, 2.9, 0xdbeeff], [0, 3, -4.5, 1.6, 0xe2f3c4]]) {
  const light = new T.DirectionalLight(c, p)
  light.position.set(x, y, z)
  studio.add(light)
}

function notify(text) {
  clearTimeout(toastId)
  $('toast').textContent = text
  toastId = setTimeout(() => { $('toast').textContent = '' }, 2300)
}

function save() {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify({ build, assist, view, muted, trail: trail.data.id }))
  } catch {
    notify('Storage unavailable • build kept in this session')
  }
}

function applyLight() {
  if (!world) return
  const dark = world.setLight(build.timeOfDay)
  rig?.setLightIntensity(dark)
  dirty = true
}

function cycleLight() {
  const idx = lightModes.findIndex(m => m.id === build.timeOfDay)
  const next = lightModes[(idx + 1) % lightModes.length]
  build.timeOfDay = next.id
  applyLight()
  save()
  notify('Lighting · ' + next.name)
  if (mode() === 'lab') choose()
}

function rebuild() {
  rig?.dispose()
  rig = bike(build)
  values = stats(build)
  dirty = true
  if (world) rig.setLightIntensity(world.getDarkness())
  if (mode() === 'lab') showStats()
}

function setCam(key) {
  view = key
  orbit = tilt = 0
  dirty = true
  for (const button of $('cams').children) {
    button.classList.toggle('chosen', button.dataset.cam === view)
    button.setAttribute('aria-pressed', button.dataset.cam === view)
  }
  save()
}

const cycleCam = dir => setCam(cameras[(cameras.indexOf(view) + dir + cameras.length) % cameras.length])

function hints(usingPad = false) {
  $('hints').textContent = usingPad
    ? 'Left stick steer · RT pedal · LT brake · L3 hop · View focus'
    : 'W/S pedal/brake · A/D steer · Shift hop · H bell · L light · M mute · F focus'
}

function intro() {
  $('title').textContent = $('runTitle').textContent = trail.data.name
  $('where').textContent = trail.data.town + ', ' + trail.data.state
  $('num').textContent = String(trails.indexOf(trail) + 1).padStart(2, '0') + ' / ' + String(trails.length).padStart(2, '0')
  $('facts').innerHTML = `<span>${icon('map')}${mi(trail.length)} mi</span><span>${icon('drop')}${ft(trail.drop)} ft descent</span><span>${icon('mount')}${trail.data.ground}</span>`
  $('go').innerHTML = (run.s > 0 && run.s < trail.length ? 'Resume ride' : 'Ride trail') + icon('arrow')
  postNav()
}

function load(t) {
  if (world) {
    rig.root.removeFromParent()
    floor.removeFromParent()
    world.dispose()
  }
  practice(false)
  trail = t
  world = landscape(t)
  applyLight()
  run = start()
  orbit = tilt = 0
  setMode('start')
  intro()
  save()
  dirty = true
}

function syncMuteBtn() {
  $('muteBtn').setAttribute('aria-pressed', muted)
  $('muteBtn').innerHTML = icon(muted ? 'mute' : 'sound')
}

function toggleMute() {
  audio.unlock()
  muted = audio.toggleMute()
  syncMuteBtn()
  save()
  notify(muted ? 'Audio muted' : 'Audio on')
}

function ringBell() {
  audio.unlock()
  audio.bell(build.gear.includes('Brass bell'))
  if (mode() === 'ride') notify('Ding!')
}

function begin(reset = false) {
  audio.unlock()
  if (dialog.open) dialog.close()
  if (reset || run.s >= trail.length) {
    run = start()
    practice(false)
  }
  if (!run.s && !mark) run.speed = 2.6
  setMode('ride')
  canvas.focus({ preventScroll: true })
  last = performance.now()
  dirty = true
}

function pause() {
  if (mode() !== 'ride') return
  audio.silence()
  setMode('start')
  input.clear()
  intro()
  dirty = true
}

function draw() {
  const lab = mode() === 'lab'
  const scene = lab ? studio : world.scene
  const rect = (lab ? $('preview') : canvas).getBoundingClientRect()
  const w = rect.width, h = rect.height
  if (!w || !h) return

  const aspect = w / h
  const body = rig.root
  if (body.parent !== scene) scene.add(body, floor)
  renderer.setViewport(0, canvas.clientHeight - h, w, h)
  camera.aspect = aspect
  camera.near = 0.035
  camera.far = 20000
  camera.up.copy(up)
  rig.mode(lab ? 'lab' : view)

  if (lab) {
    body.position.set(0, 0, 0)
    body.rotation.set(0, 0, 0)
    rig.pose(0, 0.28, 0, 0, 0, 0, 0)
    floor.position.set(0, -0.02, 0)
    floor.rotation.set(-Math.PI / 2, 0, 0)
    floor.scale.set(1, 1, 1)
    camera.fov = 33
    const d = Math.max(3.25, 4.25 / aspect) * zoom
    const y = aspect > 1.6 ? 0.5 : 0.395
    camera.position.set(Math.sin(labOrbit) * d, y + Math.sin(labTilt) * d, Math.cos(labOrbit) * d)
    camera.lookAt(0, y, 0)
  } else {
    const { s, offset } = run
    const row = trail.at(s)
    const { dir, right } = row
    const riding = mode() === 'ride'
    const pos = row.p.addScaledVector(right, offset)
    const bRear = trail.bump(s + PHYSICS.contactRear)
    const bFront = trail.bump(s + PHYSICS.contactFront)
    const ground = (bRear + bFront) * 0.5
    const featH = trail.feat ? trail.feat(s) : 0
    const fSlope = trail.featSlope ? trail.featSlope(s) : 0
    const groundElev = ground + featH - 0.021 * Math.abs(offset)
    const airFrac = clamp(run.airY / 0.45, 0, 1)
    const pitch = Math.asin(dir.y) + Math.atan((bFront - bRear) / PHYSICS.wheelbase) + (run.airY > 0.02 ? run.airPitch : Math.atan(fSlope) * 0.82)

    body.position.copy(pos)
    body.position.y += groundElev + run.airY
    body.rotation.set(run.lean, -Math.atan2(dir.z, dir.x) - run.yaw - run.whip * 0.55, pitch, 'YZX')
    rig.pose(s, run.crank, ground - (riding || s > 0 ? run.bob : ground), run.steer, run.brakeFrac, run.pedalFrac, run.lean, airFrac, run.preload)
    // Keep contact shadow anchored on the ground beneath an airborne bike.
    floor.position.copy(pos)
    floor.position.y += groundElev + 0.042
    floor.rotation.set(-Math.PI / 2, -Math.atan2(dir.z, dir.x) - run.yaw, Math.asin(dir.y) + Math.atan(fSlope) * 0.82, 'YZX')
    const shadowScale = clamp(1 - run.airY * 0.28, 0.42, 1)
    floor.scale.set(shadowScale, shadowScale, 1)

    const aim = pos.clone(), eye = pos.clone(), back = trail.at(s - 2.6).dir
    const wide = clamp(1.25 / aspect, 1, 1.75)
    if (view === 'eyes') {
      camera.fov = aspect < 1 ? 94 : 79
      eye.addScaledVector(dir, -0.16)
      eye.y += groundElev + run.airY + 1.385 - (ground - run.bob) * 0.66
      aim.copy(trail.at(s + 5.3).p).addScaledVector(right, offset + run.yaw * 0.86)
      aim.y += 0.08
      // Lean the rider camera INTO the turn (positive lean = right turn = head tilts right).
      camera.up.addScaledVector(right, 0.28 * run.lean)
    } else if (view === 'side') {
      const d = 5.3 * wide
      camera.fov = 32
      camera.near = d - 1.92
      eye.addScaledVector(right, d)
      eye.y += 1.12 + run.lift * 0.6
      aim.y += 0.77 + run.lift * 0.6
    } else if (view === 'air') {
      camera.fov = 51
      eye.addScaledVector(back, -11).addScaledVector(right, 6)
      eye.y += 16 * wide
      aim.copy(trail.at(s + 4).p)
    } else if (!riding) {
      camera.fov = 43
      eye.addScaledVector(dir, -2.62 * wide).addScaledVector(right, 2.72 * wide)
      eye.y += 1.15 + 0.36 * wide
      aim.addScaledVector(right, -0.38)
      aim.y += 0.62
    } else {
      camera.fov = 59 + Math.min(run.speed * 0.35, 6)
      eye.addScaledVector(back, -3.75 * wide)
      // run.lift trails the bike's height, so the camera rises late and the bike climbs in frame
      eye.y += 1.96 + 0.18 * wide + run.lift * 0.6
      aim.lerp(trail.at(s + 2.9).p, 0.64)
      aim.y += 0.88 + run.lift * 0.6
      camera.up.addScaledVector(right, 0.085 * run.lean)
    }
    if (view !== 'eyes') {
      eye.sub(aim).applyAxisAngle(up, orbit)
      eye.y += tilt * eye.length()
      eye.add(aim)
      if (view !== 'side') eye.y = Math.max(world.height(eye.x, eye.z) + 0.8, eye.y)
    } else {
      aim.sub(eye).applyAxisAngle(up, orbit).add(eye).addScaledVector(up, tilt * 5)
    }
    if (shake > 0.001 && riding) {
      eye.y += (Math.random() - 0.5) * shake
      eye.x += (Math.random() - 0.5) * shake * 0.5
    }
    camera.position.copy(eye)
    camera.lookAt(aim)
    world.update(pos, eye)
    if (riding) {
      $('mph').textContent = mph(run.speed)
      $('hud').classList.toggle('bottomed', run.bottomOut > 0.1)
      const airTag = run.airY > 0.08 ? '  ·  AIR' : ''
      $('metrics').textContent = `${mi(run.s)} mi  ·  ${Math.round(-run.grade)}% grade  ·  ${Math.floor(run.elapsed)}s${airTag}`
      $('progress').style.width = 100 * run.s / trail.length + '%'
    }
  }
  camera.updateProjectionMatrix()
  renderer.render(scene, camera)
  dirty = false
}

const resize = () => { renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); dirty = true }

function sheet(html) {
  pause()
  $('sheet').innerHTML = html
  if (!dialog.open) dialog.showModal()
  $('sheet').querySelector('button')?.focus()
}

function routes() {
  if (mode() === 'lab') exitLab()
  const items = trails.map(t => {
    const pts = t.data.line
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[1])
    const a = Math.min(...xs), b = Math.min(...zs)
    const k = 68 / Math.max(Math.max(...xs) - a, Math.max(...zs) - b)
    const poly = pts.map(v => [(v[0] - a) * k, (v[1] - b) * k].join(',')).join(' ')
    return `<button class="route" aria-pressed="${trail === t}" data-id="${t.data.id}">` +
      `<svg viewBox="-4 -4 76 76" width="58" height="58"><polyline stroke="currentColor" stroke-width="2.7" fill="none" stroke-linecap="round" points="${poly}"/>` +
      `<circle cx="${(xs[0] - a) * k}" cy="${(zs[0] - b) * k}" fill="currentColor" r="4"/></svg>` +
      `<span>${t.data.name}<small>${t.data.town}, ${t.data.state}</small><small>${mi(t.length)} mi · ↓ ${ft(t.drop)} ft · ${t.data.ground}</small></span>` +
      `${icon(trail === t ? 'check' : 'arrow')}</button>`
  }).join('')
  sheet(`<h2>Trail atlas</h2><p>West Coast · selected downhill sections</p>${items}<p>Choosing a trail starts at the top of its section.</p>`)
  for (const b of $('sheet').querySelectorAll('.route')) {
    b.onclick = () => { dialog.close(); load(trails.find(t => t.data.id === b.dataset.id)) }
  }
}

function help() {
  sheet(
    `<h2>Ride guide</h2>` +
    `<dl>` +
    `<dt>Start / resume</dt><dd>Enter · bottom button</dd>` +
    `<dt>Pedal / brake</dt><dd>W / S or ↑ / ↓ · RT / LT</dd>` +
    `<dt>Choose a line</dt><dd>A / D or ← / → · left stick</dd>` +
    `<dt>Change view</dt><dd>C or 1–4 · bumpers</dd>` +
    `<dt>Preload / hop</dt><dd>Shift or J · L3 (hold & release)</dd>` +
    `<dt>Trail light</dt><dd>L · cycle time of day</dd>` +
    `<dt>Bell / Mute</dt><dd>H · M (or header buttons)</dd>` +
    `<dt>Look around</dt><dd>Drag · right stick</dd>` +
    `<dt>Pause</dt><dd>Esc or Space · Menu</dd>` +
    `<dt>Bike lab</dt><dd>B · top button</dd>` +
    `<dt>Trails</dt><dd>T · left button</dd>` +
    `<dt>¼× Focus</dt><dd>F · Select / View</dd>` +
    `<dt>Retry mark</dt><dd>R · left button in Focus</dd>` +
    `<dt>Swap and retry</dt><dd>G · right button in Focus</dd>` +
    `<dt>Menus</dt><dd>D-pad, bottom to choose, right to go back</dd>` +
    `</dl>` +
    `<button id="assist"></button>` +
    `<p>Balance and trail following stay on. Assist adds corner braking and stronger centering. With it off, control your entry speed and lean into the bend. A skid or a wide line costs speed instead of ending your ride.</p>` +
    `<button id="restart">Restart section</button>` +
    `<h3>What’s real?</h3>` +
    `<p><a target="_blank" rel="noopener" href="https://services9.arcgis.com/5rkKDrGuFJxI7V5b/arcgis/rest/services/USFS_National_Forest_System_Trails/FeatureServer/0">US Forest Service</a> trail ${trail.data.cn} · ` +
    `<a href="https://registry.opendata.aws/terrain-tiles/" rel="noopener" target="_blank">Mapzen / AWS Terrain Tiles</a>, including USGS elevation data. Smoothed trail and terrain. Vegetation, surface features, equipment and ratings are simulated. Not for navigation.</p>`
  )
  const update = () => { $('assist').textContent = 'Corner assist: ' + (assist ? 'On' : 'Off') }
  update()
  $('assist').onclick = () => { assist = !assist; update(); save() }
  $('restart').onclick = () => begin(true)
}

function finish() {
  sheet(
    `<h2>Section complete</h2>` +
    `<p>${trail.data.name} · ${mi(trail.length)} mi · ↓ ${ft(trail.drop)} ft</p>` +
    `<h2>${run.elapsed.toFixed(1)} s</h2>` +
    `<p>Top speed ${mph(run.peak)} mph · ${run.jumpCount} jumps (best ${run.maxAir.toFixed(2)} s) · ${values[0].toFixed(2)} kg</p>` +
    `<div class="actions"><button class="go" id="again">Ride again</button><button id="swap">Bike lab</button></div>`
  )
  if (mark) {
    $('again').textContent = 'Retry focus'
    $('again').onclick = () => retry()
  } else {
    $('again').onclick = () => begin(true)
  }
  $('swap').onclick = () => { dialog.close(); openLab() }
}

function showStats() {
  $('stats').innerHTML = ['Mass', 'Drive', 'Grip', 'Braking', 'Comfort'].map((label, i) => {
    const x = values[i]
    const d = +(x - before[i]).toFixed(2)
    const delta = d ? `<em class="${(i ? d < 0 : d > 0) ? 'down' : ''}">${d > 0 ? '+' : ''}${d}</em>` : ''
    return `<div><span>${label}${i ? '' : ' · kg'}</span><strong>${i ? x : x.toFixed(2)}</strong><div class="bar"><b style="width:${i ? x : x * 4}%"></b></div>${delta}</div>`
  }).join('')
  $('summary').textContent = build.gear.length + ' accessories · ' + values[0].toFixed(2) + ' kg'
}

function openLab() {
  if (mode() === 'lab') return
  priorMode = mode()
  pause()
  before = values.slice()
  setMode('lab')
  showStats()
  choose()
  dirty = true
}

function exitLab() {
  if (mode() !== 'lab') return
  setMode('start')
  intro()
  dirty = true
  save()
  if (mark) $('original').disabled = JSON.stringify(build) === JSON.stringify(otherBike)
  if (priorMode === 'ride') begin()
}

const chip = (text, active, key) => `<button data-code="${key}" aria-pressed="${active}" class="${active ? 'chosen' : ''}">${text}</button>`
const swatchRow = (key, label) =>
  `<h3>${label}</h3><div class="swatches">` +
  colors.map((c, j) => `<button data-code="${key}:${j}" aria-label="${label} ${c}" aria-pressed="${c === build[key]}" style="background:${c}"></button>`).join('') +
  `<label>${icon('plus')}<input type="color" aria-label="Custom ${label}" value="${build[key]}" data-color="${key}"></label></div>`
const optionRow = (key, label, list) =>
  `<h3>${label}</h3><div class="patterns">` +
  list.map(item => chip(item.name, build[key] === item.id, `${key}:${item.id}`)).join('') +
  `</div>`

function choose() {
  const box = $('choices')
  const ref = document.activeElement?.dataset.code
  const prev = box.scrollTop
  $('tabs').innerHTML = ['Parts', 'Finish', 'Gear'].map((t, i) => chip(icon(['tool', 'paint', 'plus'][i]) + t, t === tab, t)).join('')

  if (tab === 'Parts') {
    const current = findById(parts[category], build[category])
    const presetHtml = '<h3>Quick builds</h3><div class="presets">' +
      presets.map(p => `<button data-code="preset:${p.id}" class="preset">${p.name}<small>${p.desc}</small></button>`).join('') +
      '</div>'
    const cats = '<div class="categories">' + Object.keys(parts).map(k => chip(k, k === category, k)).join('') + '</div>'
    const opts = parts[category].map(item => {
      const selected = build[category] === item.id
      const grams = item.grams - current.grams
      return `<button class="option" data-code="part:${item.id}" aria-pressed="${selected}">` +
        `<span>${item.name}<small>${item.desc}</small></span>` +
        `${selected ? icon('check') : `<b>${grams > 0 ? '+' : ''}${grams} g</b>`}</button>`
    }).join('')
    const g = guides[category]
    const tip = partTips[current.id]
    const guideHtml = g
      ? `<details class="guide"${guideOpen ? ' open' : ''}><summary><span>How to swap & tune · ${category}</span><small>${g.difficulty} · ${g.time}</small></summary><div class="guide-body">` +
        (tip ? `<div class="guide-tip"><strong>${current.name}:</strong> ${tip}</div>` : '') +
        `<div class="guide-row"><b>Tools needed</b>${g.tools}</div>` +
        `<div class="guide-row"><b>Swap steps</b>${g.swap}</div>` +
        `<div class="guide-row"><b>Quick setup</b>${g.tune}</div>` +
        `<div class="guide-row"><b>Fixes</b>${g.fixes}</div>` +
        `</div></details>`
      : ''
    box.innerHTML = presetHtml + cats + `<h3>${category}</h3>` + opts + guideHtml + '<p class="small">Tap to fit. Changes compare with your build on entry. Performance ratings are out of 100.</p>'
    const det = box.querySelector('details.guide')
    if (det) det.ontoggle = () => { guideOpen = det.open }
  } else if (tab === 'Gear') {
    box.innerHTML = '<h3>Accessories</h3>' + Object.entries(gear).map(([name, g]) =>
      `<button class="option" data-code="gear:${name}" aria-pressed="${build.gear.includes(name)}"><span>${name}<small>${g} g</small></span>${icon(build.gear.includes(name) ? 'check' : 'plus')}</button>`
    ).join('')
  } else {
    box.innerHTML =
      swatchRow('paint', 'Frame paint') +
      swatchRow('trim', 'Grips & accents') +
      optionRow('finish', 'Frame finish', finishes) +
      optionRow('pattern', 'Graphics', patterns) +
      optionRow('forkFinish', 'Fork finish', forkFinishes) +
      optionRow('sidewall', 'Tire sidewall', sidewalls) +
      optionRow('rimAccent', 'Rim accent', rimAccents) +
      swatchRow('jersey', 'Rider jersey') +
      swatchRow('helmet', 'Helmet') +
      optionRow('timeOfDay', 'Trail lighting', lightModes)
    for (const inputEl of box.querySelectorAll('input')) {
      inputEl.oninput = () => { build[inputEl.dataset.color] = inputEl.value; rebuild(); save() }
      inputEl.onchange = choose
    }
  }

  box.scrollTop = prev
  for (const btn of document.querySelectorAll('#tabs button, #choices button')) {
    const k = btn.dataset.code
    if (k === ref) btn.focus({ preventScroll: true })
    btn.onclick = () => {
      if (btn.parentElement === $('tabs')) { tab = k; box.scrollTop = 0 }
      else if (Object.hasOwn(parts, k)) category = k
      else if (k.startsWith('preset:')) {
        const p = presets.find(x => x.id === k.slice(7))
        if (p) { build = p.build(); applyLight(); rebuild(); save(); notify('Fitted · ' + p.name) }
      } else if (k.startsWith('gear:')) {
        const name = k.slice(5)
        build.gear = build.gear.includes(name) ? build.gear.filter(x => x !== name) : [...build.gear, name]
        rebuild()
        save()
      } else if (k.startsWith('part:')) {
        build[category] = k.slice(5)
        rebuild()
        save()
      } else if (k.includes(':')) {
        const [field, val] = k.split(':')
        if (['paint', 'trim', 'jersey', 'helmet'].includes(field)) build[field] = colors[Number(val)]
        else build[field] = val
        if (field === 'timeOfDay') applyLight()
        else rebuild()
        save()
      }
      choose()
    }
  }
}

function practice(active) {
  mark = active ? { ...run, acc: 0 } : null
  otherBike = active ? structuredClone(build) : null
  $('focus').setAttribute('aria-pressed', active)
  $('focus').textContent = active ? '¼×  ·  Exit focus' : '◎  Focus'
  $('original').disabled = true
  $('original').textContent = 'Original bike'
  $('practiceInfo').textContent = ''
}

function focusMode() {
  if (mode() === 'lab') return
  if (mode() === 'start') begin()
  practice(!mark)
}

function retry(swap = false) {
  if (!mark) return begin(true)
  if (swap && otherBike) {
    const old = build
    build = otherBike
    otherBike = old
    $('original').textContent = $('original').textContent === 'Original bike' ? 'New bike' : 'Original bike'
    rebuild()
    applyLight()
    save()
  }
  run = { ...mark }
  begin()
}

const input = createInput(canvas, dialog, $('bench'), {
  mode,
  pause,
  begin,
  cycleCam,
  cycleLight,
  bell: ringBell,
  toggleMute,
  routes,
  focus: focusMode,
  retry: () => retry(),
  swapRetry: () => { if (mark && !$('original').disabled) retry(true) },
  toggleLab: () => (mode() === 'lab' ? exitLab() : openLab()),
  exitLab,
  openLabFromPad: () => { openLab(); $('tabs').firstChild.focus() },
  toggleRide: () => (mode() === 'ride' ? pause() : begin()),
  setCamIndex: i => { if (cameras[i]) setCam(cameras[i]) },
  markActive: () => Boolean(mark),
  notify,
  onDeviceChange: hints,
  pan(dx, dy) {
    if (mode() === 'lab') {
      labOrbit += dx
      labTilt = clamp(labTilt + dy, -0.25, 0.9)
    } else {
      orbit = clamp(orbit + dx, -2.75, 2.75)
      tilt = clamp(tilt + dy, -0.31, 0.95)
    }
    dirty = true
  },
  zoom(delta) {
    zoom = clamp(zoom + delta, 0.53, 1.25)
    dirty = true
  },
})

$('focus').onclick = focusMode
$('retry').onclick = () => retry()
$('original').onclick = () => retry(true)
$('stock').onclick = () => {
  if (backup) { build = backup; backup = null }
  else { backup = build; build = fresh() }
  $('stock').textContent = backup ? 'Undo reset' : 'Stock'
  applyLight()
  rebuild()
  save()
  choose()
}
$('shop').onclick = openLab
$('done').onclick = exitLab
$('rideTab').onclick = () => (mode() === 'ride' ? pause() : routes())
$('go').onclick = () => begin()
$('trails').onclick = routes
$('bellBtn').onclick = ringBell
$('muteBtn').onclick = toggleMute
$('help').onclick = help
$('pause').onclick = pause
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await root.requestFullscreen()
  } catch {
    notify('Use full screen in the window controls')
  }
}
dialog.querySelector('.close').onclick = () => dialog.close()
dialog.onclick = e => { if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) dialog.close() }
for (const [k, label] of Object.entries(views)) {
  const button = document.createElement('button')
  button.dataset.cam = k
  button.innerHTML = icon(k) + label
  button.onclick = () => setCam(k)
  $('cams').append(button)
}

function tick(t) {
  const dt = Math.min((t - last) * 0.001, 0.12)
  last = t
  const controls = input.poll(dt, assist)
  if (mode() === 'ride') {
    if (!input.isHolding() && !input.isUsingPad()) {
      orbit *= Math.exp(-4 * dt)
      tilt *= Math.exp(-4 * dt)
    }
    simulate(run, trail, values, controls, mark ? dt * 0.25 : dt)
    dirty = true
    shake *= Math.exp(-14 * dt)
    if (run.hopEvent) {
      run.hopEvent = false
      audio.hop()
      const row = trail.at(run.s)
      const kick = row.p.addScaledVector(row.right, run.offset).addScaledVector(row.dir, -0.58)
      kick.y += trail.bump(run.s + PHYSICS.contactRear) + (trail.feat ? trail.feat(run.s) : 0)
      world.emitDust(kick, row.dir.clone().multiplyScalar(-1.4), 5, 0.11)
    }
    if (run.landEvent > 0) {
      const impact = run.landEvent
      const bottomed = run.bottomEvent
      run.landEvent = 0
      run.bottomEvent = false
      audio.land(impact, bottomed)
      shake = clamp(impact * (bottomed ? 0.022 : 0.012), 0.02, 0.1)
      const row = trail.at(run.s)
      const base = row.p.clone().addScaledVector(row.right, run.offset)
      const groundY = trail.bump(run.s) + (trail.feat ? trail.feat(run.s) : 0)
      base.y += groundY
      const puffs = bottomed ? 16 : 9
      world.emitDust(base.clone().addScaledVector(row.dir, -0.55), row.dir.clone().multiplyScalar(-run.speed * 0.16), puffs, bottomed ? 0.16 : 0.11)
      world.emitDust(base.clone().addScaledVector(row.dir, 0.55), row.dir.clone().multiplyScalar(-run.speed * 0.12), Math.ceil(puffs * 0.5), 0.1)
      if (bottomed) notify('Bottom out!')
    }
    audio.update({
      speed: run.speed,
      airY: run.airY,
      hub: build.Hubs,
      tire: build.Tires,
      brake: build.Brakes,
      rough: trail.data.rough,
      slip: run.slip,
      brakeFrac: run.brakeFrac,
      pedalFrac: run.pedalFrac,
      slow: Boolean(mark),
    })
    if (run.speed > 2.5 && run.airY <= 0.02) {
      dustAcc += dt * (run.speed * 0.5 + run.slip * 14)
      if (dustAcc >= 1) {
        const count = Math.min(3, Math.floor(dustAcc))
        dustAcc -= count
        const row = trail.at(run.s)
        const rear = row.p.addScaledVector(row.right, run.offset).addScaledVector(row.dir, -0.62)
        rear.y += trail.bump(run.s + PHYSICS.contactRear) + (trail.feat ? trail.feat(run.s) : 0)
        const vel = row.dir.clone().multiplyScalar(-run.speed * 0.22)
        world.emitDust(rear, vel, count, 0.07 + run.slip * 0.08)
      }
    }
    world.stepDust(dt)
    if (mark) {
      const row = trail.at(run.s)
      const ahead = trail.at(run.s + 9)
      const bend = ahead.dir.dot(row.right)
      const distance = run.speed ** 2 / (2 * stopDecel(values, run.grade))
      $('practiceInfo').textContent = `+${ft(run.s - mark.s)} ft  ·  ${Math.abs(bend) < 0.11 ? 'Straight' : bend > 0 ? 'Right bend' : 'Left bend'}  ·  Stop ≈ ${ft(distance)} ft`
    }
    if (run.s >= trail.length) finish()
    if (dt > 0.036 && ++slow === 45) {
      renderer.setPixelRatio(Math.min(1, renderer.getPixelRatio() * 0.8))
      resize()
    }
  }
  if (dirty) draw()
  requestAnimationFrame(tick)
}

function postNav() {
  if (parent === window || !trail) return
  parent.postMessage({
    type: 'astrolabe:tool-nav',
    items: trails.map(t => ({ id: t.data.id, title: t.data.name, meta: `${t.data.state} · ${t.data.town} · ${ft(t.drop)} ft` })),
    current: trail.data.id,
  }, '*')
}

addEventListener('message', e => {
  const d = e.data
  if (e.source !== parent || !d) return
  if (d.type === 'astrolabe:tool-inset') {
    for (const k of ['top', 'right', 'bottom']) root.style.setProperty('--' + k, ((k === 'right' ? d.float?.right : 0) || d[k] || 0) + 'px')
  }
  if (d.type === 'astrolabe:room') {
    root.dataset.room = d.theme
    for (const [k, v] of Object.entries(d.tokens)) root.style.setProperty('--room-' + k, v)
  }
  if (d.type === 'astrolabe:tool-nav-hello') postNav()
  if (d.type === 'astrolabe:tool-nav-go') {
    const t = trails?.find(t => t.data.id === d.id)
    if (t) { dialog.close(); load(t) }
  }
})
if (parent !== window) {
  root.classList.add('embedded')
  parent.postMessage({ type: 'astrolabe:room?' }, '*')
}

async function init() {
  const pack = await fetch('rides.json').then(r => r.json())
  trails = pack.rides.map(trace)
  renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06

  let pref = {}
  try { pref = JSON.parse(localStorage.getItem(PREF_KEY)) || {} } catch {}
  build = mergeBuild(pref.build)
  assist = pref.assist !== false
  muted = Boolean(pref.muted)
  audio.setMuted(muted)
  syncMuteBtn()
  rebuild()
  load(trails.find(t => t.data.id === pref.trail) || trails[0])
  setCam(cameras.includes(pref.view) ? pref.view : 'follow')
  hints(false)

  new ResizeObserver(resize).observe(canvas)
  resize()
  draw()
  $('loading').hidden = true
  requestAnimationFrame(tick)
}

init().catch(e => {
  console.error(e)
  $('loading').textContent = 'Could not open the ride. Check that WebGL is enabled and the local trail data is available.'
})
