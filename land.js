import * as T from './three.module.min.js'
import { clamp, lightModes, findById, buildFeatures, featureHeight, featureSlope } from './catalog.js'

const mix = T.MathUtils.lerp
const V = T.Vector3
const C = T.Color
const tau = 2 * Math.PI

function rng(s) {
  return () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296)
}

function texture(size, paint) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  paint(c.getContext('2d'), size, rng(150))
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}

const dirt = texture(512, (c, n, r) => {
  c.fillStyle = '#c19a70'
  c.fillRect(0, 0, n, n)
  for (let i = 0; i < 46000; i++) {
    const x = n * r(), y = n * r(), s = i < 300 ? 12 + r() * 42 : i < 1700 ? r() * 6 : r() * 1.7
    c.fillStyle = r() < 0.5 ? '#4f3a24' : '#ffeac0'
    c.globalAlpha = i < 300 ? 0.05 : 0.15 + r() * 0.32
    if (i < 1700) {
      c.beginPath()
      c.ellipse(x, y, s * 0.7, s, r(), 0, tau)
      c.fill()
    } else {
      c.fillRect(x, y, s, s + r() * 2)
    }
  }
  for (let i = 0; i < 500; i++) {
    const x = r() * n, y = r() * n
    if (Math.abs(x - 256) < 90 && r() < 0.9) continue
    c.fillStyle = r() < 0.5 ? '#715f47' : '#ead2ab'
    c.globalAlpha = 0.69
    c.beginPath()
    c.ellipse(x, y, 1 + r() * 2, 1 + r() * 4, r() * tau, 0, tau)
    c.fill()
  }
})

const floorTex = texture(256, (c, n, r) => {
  c.fillStyle = '#edd8ab'
  c.fillRect(0, 0, n, n)
  for (let i = 0; i < 11000; i++) {
    c.globalAlpha = 0.12 + r() * 0.22
    c.fillStyle = r() < 0.6 ? '#624d38' : '#fff9dc'
    const s = i < 120 ? 9 : r() * 3
    c.beginPath()
    c.ellipse(r() * n, r() * n, s, s * r() + 1, tau * r(), 0, tau)
    c.fill()
  }
})

const pine = texture(512, (c, n, r) => {
  c.fillStyle = '#443629'
  c.fillRect(250, 55, 12, 457)
  c.fillStyle = '#ad805b'
  c.fillRect(259, 127, 4, 385)
  for (let i = 0; i < 150; i++) {
    const y = 6 + r() * 371
    const sign = i % 2 ? 1 : -1
    const w = sign * (12 + y * 0.54) * (0.34 + r() * 0.67)
    const dy = 5 + Math.abs(w) * (0.07 + r() * 0.29)
    const shade = ['#1c382e', '#35472d', '#324f36', '#4d6136', '#213f32'][i % 5]
    c.beginPath()
    c.moveTo(256, y)
    c.quadraticCurveTo(256 + w * 0.6, y + dy * 1.6, 256 + w, y + dy)
    c.strokeStyle = '#412e20'
    c.lineWidth = 2
    c.stroke()
    for (let j = 0; j < 85; j++) {
      const t = r(), x = 256 + w * t, h = y + dy * t * (2.7 - 1.7 * t)
      const height = (3 + r() * (8 + y * 0.06)) * (1.2 - t * 0.62)
      c.strokeStyle = j % 4 ? shade : sign > 0 ? '#7c8545' : '#4e693f'
      c.lineWidth = 1 + r() * 2
      for (let k = 0; k < 5; k++) {
        c.beginPath()
        c.moveTo(x, h)
        c.lineTo(x + sign * (r() - 0.2) * height * 1.32, h + height * (r() * 1.35 - 0.55))
        c.stroke()
      }
    }
  }
})

const grass = texture(128, (c, n, r) => {
  for (let j = 0; j < 90; j++) {
    const x = r() * n, h = 12 + r() * 106
    c.fillStyle = ['#d0a951', '#6b752d', '#878b3b', '#b1aa4e', '#6f562e'][j % 5]
    c.beginPath()
    c.moveTo(x, n)
    c.lineTo(x + (x - 64) * r(), n - h)
    c.lineTo(x + 4, n)
    c.fill()
  }
})

export const contact = texture(128, c => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#1a1209cc')
  g.addColorStop(1, '#1a110900')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})

export const turntable = texture(512, c => {
  const g = c.createRadialGradient(256, 256, 30, 256, 256, 250)
  g.addColorStop(0, '#17211d99')
  g.addColorStop(0.55, '#26342e55')
  g.addColorStop(1, '#17211d00')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)
  c.strokeStyle = '#d3f17748'
  c.lineWidth = 2.5
  c.beginPath()
  c.arc(256, 256, 214, 0, tau)
  c.stroke()
  c.strokeStyle = '#ffffff22'
  c.lineWidth = 1.5
  c.beginPath()
  c.arc(256, 256, 184, 0, tau)
  c.stroke()
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24
    c.strokeStyle = i % 6 === 0 ? '#d3f17766' : '#ffffff25'
    c.lineWidth = i % 6 === 0 ? 2.5 : 1.5
    c.beginPath()
    c.moveTo(256 + Math.cos(a) * 198, 256 + Math.sin(a) * 198)
    c.lineTo(256 + Math.cos(a) * 214, 256 + Math.sin(a) * 214)
    c.stroke()
  }
})

function sample(g, x, z) {
  const n = g.side
  const a = clamp(x / g.step + n / 2 - 0.5, 0, n - 1.001)
  const b = clamp(z / g.step + n / 2 - 0.5, 0, n - 1.001)
  const i = Math.floor(a) + Math.floor(b) * n
  const f = a % 1
  const h = g.heights
  return mix(mix(h[i], h[i + 1], f), mix(h[i + n], h[i + n + 1], f), b % 1) / 10
}

function mesh(scene, p, uv, col, ix, tex) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  if (tex) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  g.computeVertexNormals()
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex, vertexColors: true, side: T.DoubleSide }))
  m.receiveShadow = true
  scene.add(m)
}

function scatter(scene, geo, mat, items, shadows) {
  const batches = new Map()
  const q = new T.Object3D()
  for (const item of items) {
    const key = Math.floor(item[0] / 75) + ',' + Math.floor(item[2] / 75)
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key).push(item)
  }
  for (const rows of batches.values()) {
    const m = new T.InstancedMesh(geo, mat, rows.length)
    rows.forEach(([x, y, z, w, h, d, angle, c, tiltZ = 0], i) => {
      q.position.set(x, y, z)
      q.scale.set(w, h, d)
      q.rotation.set(0, angle, tiltZ)
      q.updateMatrix()
      m.setMatrixAt(i, q.matrix)
      m.setColorAt(i, c)
    })
    m.castShadow = shadows
    m.receiveShadow = !mat.map
    scene.add(m)
  }
}

export function trace(data) {
  const raw = data.line.map(([x, z, h]) => new V(x, h, z))
  const curve = new T.CatmullRomCurve3(raw.map((p, i) => {
    let h = 0, x = 0, z = 0
    for (let j = -3; j <= 3; j++) {
      const v = raw[clamp(i + j, 0, raw.length - 1)]
      h += v.y * (4 - Math.abs(j)) / 16
      if (Math.abs(j) <= 1) {
        x += v.x * (2 - Math.abs(j)) / 4
        z += v.z * (2 - Math.abs(j)) / 4
      }
    }
    return i === 0 || i === raw.length - 1 ? p : new V(x, h, z)
  }))
  curve.arcLengthDivisions = 1800
  const length = Math.round(curve.getLength())
  const points = curve.getSpacedPoints(length)
  const rows = points.map((p, i) => {
    const dir = points[Math.min(i + 2, length)].clone().sub(points[Math.max(0, i - 2)]).normalize()
    const right = new V(-dir.z, 0, dir.x).normalize()
    return { p, dir, right }
  })
  function at(d) {
    const f = clamp(d, 0, length - 0.0001)
    const i = Math.floor(f), a = rows[i], b = rows[i + 1]
    const dir = a.dir.clone().lerp(b.dir, f - i).normalize()
    const p = a.p.clone().lerp(b.p, f - i)
    if (d < 0 || d > length) p.addScaledVector(dir, d - f)
    return { dir, p, right: new V(-dir.z, 0, dir.x).normalize() }
  }
  const features = buildFeatures(data, at, length)
  const feat = d => featureHeight(features, d)
  const featSlope = d => featureSlope(features, d)
  const bump = d => data.rough * (0.057 * Math.sin(d * 1.17) + 0.032 * Math.sin(2.6 * d) + 0.08 * Math.cos(d * 0.61))
  return { data, rows, length, at, bump, features, feat, featSlope, drop: raw[0].y - raw.at(-1).y }
}

export function landscape(trail) {
  const scene = new T.Scene()
  const { data, at, length, bump } = trail
  const rand = rng(Math.floor(data.line[0][2] * 100))
  const dry = data.id === 'winks'
  const dense = data.id === 'divide'
  const warm = data.id === 'freund'
  const baseFog = warm ? 0xedd8b1 : dense ? 0xb6caca : 0xdadfce

  scene.fog = new T.FogExp2(baseFog, 0.00031)
  scene.background = new C(baseFog)
  const sunDir = new V(0.58, 0.64, -0.5).normalize()
  const hemi = new T.HemisphereLight(0xfffafa, 0xd5b593, 1.62)
  scene.add(hemi)

  const sun = new T.DirectionalLight(0xffe1ac, 2.25)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -21, right: 21, bottom: -21, top: 21, near: 1, far: 125 })
  sun.shadow.normalBias = 0.024
  sun.shadow.bias = -0.00034
  sun.shadow.camera.updateProjectionMatrix()
  scene.add(sun, sun.target)

  const skyUniforms = { skyline: { value: new C(baseFog) }, zenith: { value: new V(0.102, 0.32, 0.53) }, sun: { value: sunDir } }
  const sky = new T.Mesh(new T.SphereGeometry(14400, 32, 18), new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v; uniform vec3 skyline,zenith,sun;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.23,75.78)))*3456.16);}
    float field(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
    void main(){vec3 d=normalize(v);float h=max(0.,d.y);float s=max(dot(sun,d),0.);
    vec3 col=mix(skyline,zenith,smoothstep(-.08,.62,h));
    vec2 p=d.xz*vec2(1.,1.7)/(h+.012)*2.3;float f=field(p)*.56+field(p*2.6)*.26+field(p*6.)*.13+field(p*14.)*.05;
    col=mix(col,vec3(1.,.93,.81),.6*smoothstep(.48,.8,f)*smoothstep(.04,.35,h));
    gl_FragColor=vec4(col+vec3(1.,.79,.43)*(.29*pow(s,9.)+1.2*pow(s,560.)),1.);
    #include <colorspace_fragment>
    }`,
  }))
  sky.renderOrder = -2
  scene.add(sky)

  let darkness = 0.05
  function setLight(id) {
    const p = findById(lightModes, id)
    sunDir.set(...p.dir).normalize()
    sun.color.setHex(p.sun)
    sun.intensity = p.sunI
    hemi.color.setHex(p.sky)
    hemi.groundColor.setHex(p.ground)
    hemi.intensity = p.hemiI
    const fogCol = new C(p.id === 'morning' ? baseFog : p.fog)
    scene.fog.color.copy(fogCol)
    scene.fog.density = p.fogD
    scene.background.copy(fogCol)
    skyUniforms.skyline.value.copy(fogCol)
    skyUniforms.zenith.value.set(...p.zenith)
    skyUniforms.sun.value.copy(sunDir)
    darkness = p.dark
    return darkness
  }

  const line = Array.from({ length: length + 71 }, (_, i) => at(i - 35))
  const bins = new Map()
  for (const row of line) {
    const a = Math.floor(row.p.x / 12), b = Math.floor(row.p.z / 12)
    for (let i = a - 1; i <= a + 1; i++) {
      for (let j = b - 1; j <= b + 1; j++) {
        const k = i * 1000 + j
        if (!bins.has(k)) bins.set(k, [])
        bins.get(k).push(row)
      }
    }
  }

  function closest(x, z) {
    const group = bins.get(1000 * Math.floor(x / 12) + Math.floor(z / 12))
    let nearest = null, dd = Infinity
    if (group) {
      for (const v of group) {
        const d = (v.p.x - x) ** 2 + (v.p.z - z) ** 2
        if (d < dd) { dd = d; nearest = v }
      }
    }
    return [Math.sqrt(dd), nearest]
  }

  function height(x, z) {
    const edge = Math.max(Math.abs(x), Math.abs(z))
    const h = mix(sample(data.near, x, z), sample(data.far, x, z), clamp((edge - 540) / 135, 0, 1))
    const [d, near] = closest(x, z)
    const noise = 0.21 * Math.cos(x * 0.55) * Math.sin(z * 0.66) + 0.11 * Math.sin(x * 1.6 + z * 0.83)
    return d < 10 ? mix(near.p.y - 0.38, h + noise, T.MathUtils.smoothstep(d, 4, 10)) : h + noise
  }

  for (const distant of [true, false]) {
    const p = [], col = [], ix = [], uv = []
    const n = distant ? 208 : 440, step = distant ? 90 : 3.25
    for (let j = 0; j <= n; j++) {
      for (let i = 0; i <= n; i++) {
        const x = (i - n / 2) * step, z = (j - n / 2) * step
        const h = distant ? sample(data.far, x, z) - 9 : height(x, z)
        p.push(x, h, z)
        uv.push(x / 5, z / 5)
        const c = new C(distant ? 0x42605a : dry ? 0xa79263 : dense ? 0x697250 : warm ? 0x9b8d52 : 0x958459)
        c.multiplyScalar(0.84 + 0.14 * Math.sin(z / 48) * Math.cos(x / 63) + rand() * 0.25)
        col.push(c.r, c.g, c.b)
        const a = j * (n + 1) + i
        if (i * j && (!distant || Math.max(Math.abs(x - step / 2), Math.abs(z - step / 2)) > 540)) {
          ix.push(a - n - 2, a - 1, a, a - n - 2, a, a - n - 1)
        }
      }
    }
    mesh(scene, p, uv, col, ix, distant ? null : floorTex)
  }

  const p = [], uv = [], col = [], ix = []
  const strips = [-8, -5, -3, -1.68, -1.3, -1, -0.52, 0, 0.52, 1, 1.3, 1.68, 3, 5, 8]
  const stones = [], grassRows = [], trees = [], trunks = [], logs = []

  for (let i = 0; i < line.length; i++) {
    const row = line[i], s = i - 35, w = 1 + 0.08 * Math.sin(i * 0.38) + 0.065 * Math.sin(i * 0.17)
    const prevR = line[Math.max(0, i - 3)], nextR = line[Math.min(line.length - 1, i + 3)]
    const turn = nextR.dir.dot(prevR.right) / 6
    const bermStrength = clamp((Math.abs(turn) - 0.015) * 16, 0, 1)
    for (let j = 0; j < strips.length; j++) {
      const a = strips[j], d = Math.abs(a), v = row.p.clone().addScaledVector(row.right, a * w)
      const outside = turn !== 0 && Math.sign(a) === -Math.sign(turn) ? clamp(d / 1.68, 0, 1) * Math.max(0, 1 - Math.max(0, d - 1.68) / 2) : 0
      const bermLift = bermStrength * outside * 0.34
      const featLift = trail.feat(s) * clamp(1 - Math.max(0, d - 1.0) / 1.4, 0, 1)
      const h = v.y + bump(s) + bermLift + featLift - d * 0.025 + (d > 1 ? 0.086 * Math.sin(i * 0.67 + j) * Math.min(1, d - 1) : 0)
      v.y = mix(h, height(v.x, v.z) - (d === 8 ? 0.42 : 0), T.MathUtils.smoothstep(d, 3, 8))
      p.push(v.x, v.y, v.z)
      uv.push(a / 3 + 0.5, s / 4)
      const factor = d < 1 ? 1.04 : d < 1.32 ? 0.8 : d < 1.7 ? 0.68 : 0.85
      const c = new C(d > 1.5 ? 0xb5b17d : dense ? 0xc8ac95 : dry ? 0xf6d0a1 : 0xe9d1b4).multiplyScalar(factor * (0.83 + rand() * 0.23))
      col.push(c.r, c.g, c.b)
      const k = i * strips.length + j
      if (i * j) ix.push(k - 16, k - 1, k, k - 16, k, k - 15)
    }
    for (let j = 0; j < 24; j++) {
      const sgn = rand() < 0.5 ? -1 : 1, x = sgn * (1.38 * w + rand() ** 1.6 * 5.8), a = Math.abs(x)
      const v = row.p.clone().addScaledVector(row.right, x).addScaledVector(row.dir, rand() - 0.5)
      if (closest(v.x, v.z)[0] < 1.32) continue
      const h = mix(v.y + bump(s) - 0.08, height(v.x, v.z), T.MathUtils.smoothstep(a / w, 3, 8))
      if (j < 4) {
        const size = (a > 2.6 ? 0.85 : 0.14) * rand() ** 2 + 0.04
        stones.push([v.x, h, v.z, size, size * (0.5 + rand()), size * 0.82, rand() * tau, new C(0x8b8478).multiplyScalar(0.48 + rand() * 0.77), 0])
      } else {
        const size = 0.12 + rand() * 0.47
        grassRows.push([v.x, h + size * 0.35, v.z, size * 1.7, size, 1, rand() * tau, new C(dry ? 0xe7bc99 : dense ? 0x9ebc84 : 0xf8e8be).multiplyScalar(0.7 + rand() * 0.45), 0])
      }
    }
    if (i % 14 === 0 && rand() < (dense ? 0.65 : 0.35)) {
      const sgn = rand() < 0.5 ? -1 : 1, dist = 2.2 + rand() * 3.6
      const v = row.p.clone().addScaledVector(row.right, sgn * dist)
      if (closest(v.x, v.z)[0] >= 1.9) {
        const len = 1.6 + rand() * 2.4, r = 0.11 + rand() * 0.13
        logs.push([v.x, height(v.x, v.z) + r * 0.55, v.z, r, len, r, rand() * tau, new C(dense ? 0x4b3b2c : 0x634d37).multiplyScalar(0.75 + rand() * 0.35), Math.PI / 2])
      }
    }
    if (i % 2 === 0) {
      for (let j = 0; j < 3; j++) {
        const v = row.p.clone().addScaledVector(row.right, (rand() - 0.5) * 2.45)
        const a = 0.016 + rand() * 0.057
        stones.push([v.x, v.y + bump(s) - 0.024, v.z, a, 0.55 * a, 0.75 * a, tau * rand(), new C(0x74634c), 0])
      }
    }
  }
  mesh(scene, p, uv, col, ix, dirt)

  for (let i = 0; i < 14200; i++) {
    const local = i < 1750, ref = line[Math.floor(rand() * line.length)]
    const x = local ? ref.p.x + (rand() - 0.5) * 82 : (rand() - 0.5) * 1320
    const z = local ? ref.p.z + (rand() - 0.5) * 82 : (rand() - 0.5) * 1320
    const [d] = closest(x, z)
    const fromStart = Math.hypot(x - line[35].p.x, z - line[35].p.z)
    if (d < 6.9 || rand() < (dry ? 0.52 : warm ? 0.33 : 0.1) || Math.sin(x * 0.032) + Math.cos(z * 0.028) > 1.52) continue
    const y = height(x, z)
    if (fromStart < 120 && y < line[35].p.y + 4 && rand() < 0.955) continue
    const h = (dense ? 1.3 : dry ? 0.78 : 1) * (0.6 + rand() * 0.9) * 12
    const w = h * (rand() * 0.19 + 0.32), rot = rand() * tau
    const c = new C(warm ? 0xefdb96 : dense ? 0x96af9f : 0xe3daaf).multiplyScalar(0.64 + rand() * 0.56)
    for (let a = 0; a < 2; a++) trees.push([x, y + h * 0.46, z, w, h, 1, rot + a * Math.PI / 2, c, 0])
    if (local || d < 28) trunks.push([x, y + h * 0.25, z, w * 0.026, h * 0.59, w * 0.026, rot, new C(0x533625), 0])
  }

  const leaves = map => new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.39 })
  scatter(scene, new T.PlaneGeometry(), leaves(pine), trees, true)
  scatter(scene, new T.CylinderGeometry(0.68, 1, 1, 7), new T.MeshLambertMaterial(), trunks, true)
  scatter(scene, new T.CylinderGeometry(0.82, 1, 1, 7), new T.MeshLambertMaterial(), logs, true)
  scatter(scene, new T.PlaneGeometry(), leaves(grass), grassRows, false)
  scatter(scene, new T.DodecahedronGeometry(1, 0), new T.MeshStandardMaterial({ flatShading: true, roughness: 0.85 }), stones, true)

  // Timber drop decks & lip markers so kickers and drops read clearly from afar.
  const dropPlanks = []
  const lipBeams = []
  const stakes = []
  for (const f of trail.features) {
    if (f.kind === 'drop') {
      const steps = 4
      for (let k = 0; k < steps; k++) {
        const sd = f.s + f.len + (k + 0.5) * (f.deck / steps)
        const row = at(sd)
        const yaw = -Math.atan2(row.dir.z, row.dir.x)
        dropPlanks.push([row.p.x, row.p.y + bump(sd) + f.h - 0.03, row.p.z, 0.32, 0.08, 2.35, yaw, new C(0x8e6b48).multiplyScalar(0.85 + (k % 2) * 0.16), 0])
      }
      const edgeRow = at(f.s + f.len + f.deck)
      const eyaw = -Math.atan2(edgeRow.dir.z, edgeRow.dir.x)
      lipBeams.push([edgeRow.p.x, edgeRow.p.y + bump(f.s + f.len + f.deck) + f.h - 0.02, edgeRow.p.z, 0.18, 0.12, 2.42, eyaw, new C(0xd99b52), 0])
      for (const side of [-1.42, 1.42]) {
        const sp = edgeRow.p.clone().addScaledVector(edgeRow.right, side)
        stakes.push([sp.x, edgeRow.p.y + f.h + 0.32, sp.z, 0.055, 0.72, 0.055, 0, new C(0xf4a438), 0])
      }
    } else if (f.kind === 'kicker') {
      const lipRow = at(f.s + f.len)
      const lyaw = -Math.atan2(lipRow.dir.z, lipRow.dir.x)
      lipBeams.push([lipRow.p.x, lipRow.p.y + bump(f.s + f.len) + f.h - 0.05, lipRow.p.z, 0.16, 0.1, 2.15, lyaw, new C(0xc28f58), 0])
      for (const side of [-1.35, 1.35]) {
        const sp = lipRow.p.clone().addScaledVector(lipRow.right, side)
        stakes.push([sp.x, lipRow.p.y + f.h + 0.25, sp.z, 0.05, 0.56, 0.05, 0, new C(0xd3f177), 0])
      }
    }
  }
  if (dropPlanks.length) scatter(scene, new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.88 }), dropPlanks, true)
  if (lipBeams.length) scatter(scene, new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: 0.78 }), lipBeams, true)
  if (stakes.length) scatter(scene, new T.CylinderGeometry(1, 1, 1, 8), new T.MeshStandardMaterial({ roughness: 0.5 }), stakes, true)

  // Soft radial rear-wheel dust roost pool.
  const dustMax = 64
  const dustColor = dry ? 0xd6b485 : dense ? 0x8a7961 : warm ? 0xc7ae7c : 0xbca37b
  const dustTex = texture(128, c => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 62)
    g.addColorStop(0, 'rgba(255,248,234,0.82)')
    g.addColorStop(0.45, 'rgba(245,232,210,0.45)')
    g.addColorStop(1, 'rgba(245,232,210,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  dustTex.wrapS = dustTex.wrapT = T.ClampToEdgeWrapping
  const dustMat = new T.MeshBasicMaterial({ color: dustColor, map: dustTex, transparent: true, opacity: 0.38, depthWrite: false, side: T.DoubleSide })
  const dustMesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), dustMat, dustMax)
  dustMesh.frustumCulled = false
  scene.add(dustMesh)

  const dust = Array.from({ length: dustMax }, () => ({ life: 0, max: 1, p: new V(), v: new V(), s: 0.05 }))
  let dustHead = 0, lastEye = null
  const dustTmp = new T.Object3D()
  for (let i = 0; i < dustMax; i++) {
    dustTmp.scale.set(0, 0, 0)
    dustTmp.updateMatrix()
    dustMesh.setMatrixAt(i, dustTmp.matrix)
  }
  dustMesh.instanceMatrix.needsUpdate = true

  function emitDust(origin, vel, count = 1, size = 0.09) {
    for (let i = 0; i < count; i++) {
      const d = dust[dustHead]
      dustHead = (dustHead + 1) % dustMax
      d.life = d.max = 0.42 + Math.random() * 0.45
      d.p.copy(origin).add(new V((Math.random() - 0.5) * 0.16, 0.06 + Math.random() * 0.08, (Math.random() - 0.5) * 0.16))
      d.v.copy(vel).add(new V((Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.85, (Math.random() - 0.5) * 0.8))
      d.s = size * (0.75 + Math.random() * 0.6)
    }
  }

  function stepDust(dt) {
    let dirty = false
    for (let i = 0; i < dustMax; i++) {
      const d = dust[i]
      if (d.life <= 0) continue
      dirty = true
      d.life -= dt
      if (d.life <= 0) {
        dustTmp.scale.set(0, 0, 0)
      } else {
        d.p.addScaledVector(d.v, dt)
        d.v.multiplyScalar(1 - dt * 2.4)
        d.v.y += dt * 0.4
        const t = 1 - d.life / d.max
        const sc = d.s * (1 + t * 3.1) * (1 - t * 0.75)
        dustTmp.position.copy(d.p)
        dustTmp.scale.set(sc * 1.6, sc * 1.2, sc * 1.6)
        if (lastEye) dustTmp.lookAt(lastEye)
      }
      dustTmp.updateMatrix()
      dustMesh.setMatrixAt(i, dustTmp.matrix)
    }
    if (dirty) dustMesh.instanceMatrix.needsUpdate = true
  }

  return {
    scene,
    sun,
    sky,
    height,
    setLight,
    emitDust,
    stepDust,
    getDarkness: () => darkness,
    update(center, eye) {
      lastEye = eye
      sun.target.position.copy(center)
      sun.position.copy(center).addScaledVector(sunDir, 60)
      sky.position.copy(eye)
    },
    dispose() {
      const m = new Set(), g = new Set()
      scene.traverse(o => {
        if (o.material) m.add(o.material)
        if (o.geometry) g.add(o.geometry)
        if (o.isInstancedMesh) o.dispose()
      })
      dustTex.dispose()
      m.forEach(v => v.dispose())
      g.forEach(v => v.dispose())
      sun.shadow.dispose()
    },
  }
}
