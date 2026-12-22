// Pure catalog data, shared constants, stats math, and save migration (no Three.js dependency).

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

export const PHYSICS = {
  gravity: 9.81,
  dt: 1 / 100,
  rearAxleX: -0.58,
  frontAxleX: 0.635,
  contactRear: -0.59,
  contactFront: 0.64,
  wheelbase: 1.23,
  axleHeight: 0.363,
  mulletRearHeight: 0.344,
  maxOffset: 1.46,
  baseStop: 3,
  brakeStopScale: 0.077,
  baseFriction: 0.47,
  gripFrictionScale: 0.0054,
}

export const parts = {
  Frame: [
    { id: 'alloy-trail', name: 'Alloy trail', desc: 'Balanced · 140 mm', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0, tube: 0.034 },
    { id: 'carbon-xc', name: 'Carbon XC', desc: 'Light, efficient · 110 mm', grams: -1050, drive: 12, grip: -4, brake: 0, comfort: -12, tube: 0.043 },
    { id: 'steel-enduro', name: 'Steel enduro', desc: 'Stable at speed · 165 mm', grams: 920, drive: -5, grip: 6, brake: 0, comfort: 10, tube: 0.025 },
    { id: 'carbon-enduro', name: 'Carbon enduro', desc: 'Slack & stiff · 160 mm', grams: -280, drive: 4, grip: 7, brake: 0, comfort: 7, tube: 0.046 },
    { id: 'titanium-trail', name: 'Titanium trail', desc: 'Brushed Ti · supple 140 mm', grams: 310, drive: 3, grip: 3, brake: 0, comfort: 8, tube: 0.031, rawTi: true },
  ],
  Fork: [
    { id: 'air-150', name: 'Air 150', desc: 'Progressive trail tune', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0 },
    { id: 'factory-180', name: 'Factory 180', desc: 'Gold stanchions · long travel', grams: 410, drive: -3, grip: 4, brake: 0, comfort: 13 },
    { id: 'left-field', name: 'Left field', desc: 'Single-sided · 120 mm', grams: -360, drive: 6, grip: -2, brake: 0, comfort: -9 },
    { id: 'dual-crown-200', name: 'Dual crown 200', desc: 'Double-clamp DH · plush', grams: 790, drive: -6, grip: 6, brake: 0, comfort: 18 },
    { id: 'inverted-160', name: 'Inverted 160', desc: 'Upside-down stiffness', grams: 260, drive: -1, grip: 5, brake: 0, comfort: 9 },
  ],
  Shock: [
    { id: 'inline-air', name: 'Inline air', desc: 'Responsive over rollers', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0 },
    { id: 'copper-coil', name: 'Copper coil', desc: 'Plush on successive hits', grams: 345, drive: -3, grip: 5, brake: 0, comfort: 10 },
    { id: 'race-air', name: 'Race air', desc: 'Firm pedal platform', grams: -105, drive: 7, grip: -3, brake: 0, comfort: -7 },
    { id: 'piggyback-air', name: 'Piggyback air', desc: 'High-volume reservoir', grams: 125, drive: 0, grip: 3, brake: 0, comfort: 7 },
    { id: 'dh-steel-coil', name: 'DH steel coil', desc: 'Progressive big-hit spring', grams: 520, drive: -5, grip: 6, brake: 0, comfort: 15 },
  ],
  Wheels: [
    { id: 'trail-29', name: 'Trail 29″', desc: 'Alloy hoops, 28 spokes', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0, rimThick: 0.014, spokes: 28, smallRear: false },
    { id: 'carbon-29', name: 'Carbon 29″', desc: 'Fast rolling · deep rims', grams: -410, drive: 8, grip: 0, brake: 0, comfort: -2, rimThick: 0.022, spokes: 28, smallRear: false },
    { id: 'mullet', name: 'Mullet', desc: '27.5″ rear · agile in bends', grams: -195, drive: 4, grip: 5, brake: 0, comfort: -3, rimThick: 0.014, spokes: 28, smallRear: true },
    { id: 'dh-275', name: 'DH 27.5″', desc: 'Burly 32-spoke alloy', grams: 460, drive: -5, grip: 7, brake: 0, comfort: 6, rimThick: 0.016, spokes: 32, smallRear: true },
    { id: 'aero-carbon', name: 'Aero carbon', desc: 'Deep race profile', grams: -520, drive: 11, grip: -2, brake: 0, comfort: -4, rimThick: 0.028, spokes: 28, smallRear: false },
  ],
  Tires: [
    { id: 'all-terrain', name: 'All terrain', desc: '2.4″ · balanced tread', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0, section: 0.032, treadW: 0.01 },
    { id: 'mud-claws', name: 'Mud claws', desc: '2.6″ · soft knobbies', grams: 385, drive: -9, grip: 14, brake: 6, comfort: 5, section: 0.039, treadW: 0.022 },
    { id: 'slick-rock', name: 'Slick rock', desc: '2.2″ · low profile', grams: -320, drive: 11, grip: -9, brake: -4, comfort: -5, section: 0.028, treadW: 0.008 },
    { id: 'marshmallows', name: 'Marshmallows', desc: '3.0″ · flotation casing', grams: 760, drive: -12, grip: 9, brake: 3, comfort: 12, section: 0.049, treadW: 0.012 },
    { id: 'dh-casing', name: 'DH casing', desc: '2.5″ · dual-ply grip', grams: 540, drive: -7, grip: 13, brake: 5, comfort: 6, section: 0.041, treadW: 0.018 },
    { id: 'semi-slick', name: 'Semi-slick', desc: '2.3″ · fast rear roller', grams: -180, drive: 9, grip: -4, brake: -2, comfort: -2, section: 0.031, treadW: 0.006 },
  ],
  Brakes: [
    { id: 'trail-180', name: 'Trail 180', desc: 'Twin piston · 180 mm', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0, rotor: 0.09, orangeCaliper: false, fins: false },
    { id: 'gravity-220', name: 'Gravity 220', desc: '4 piston · oversized discs', grams: 210, drive: 0, grip: 2, brake: 17, comfort: 0, rotor: 0.11, orangeCaliper: true, fins: false },
    { id: 'feather-160', name: 'Feather 160', desc: 'Lightweight race rotors', grams: -145, drive: 2, grip: 0, brake: -12, comfort: 0, rotor: 0.08, orangeCaliper: false, fins: false },
    { id: 'dh-220-ice', name: 'DH 220 ice', desc: 'Finned heatsink · 220 mm', grams: 295, drive: 0, grip: 3, brake: 22, comfort: 1, rotor: 0.118, orangeCaliper: true, fins: true },
    { id: 'xc-carbon', name: 'XC carbon', desc: 'Feather levers · 160 mm', grams: -215, drive: 4, grip: 0, brake: -8, comfort: 0, rotor: 0.08, orangeCaliper: false, fins: false },
  ],
  Gearing: [
    { id: 'eagle-range', name: 'Eagle range', desc: '1 × 12 · 32 tooth', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0, chainRadius: 0.071 },
    { id: 'sprinter', name: 'Sprinter', desc: '36 tooth · tall gears', grams: 80, drive: 9, grip: -2, brake: 0, comfort: 0, chainRadius: 0.083 },
    { id: 'singlespeed', name: 'Singlespeed', desc: '1 cog · no derailleur', grams: -630, drive: -8, grip: 0, brake: 0, comfort: 0, chainRadius: 0.068 },
    { id: 'wireless-12s', name: 'Wireless 12s', desc: 'Electronic crisp shift', grams: -110, drive: 6, grip: 0, brake: 0, comfort: 1, chainRadius: 0.075 },
    { id: 'gearbox', name: 'Gearbox', desc: 'Sealed mid-frame drive', grams: 640, drive: 3, grip: 2, brake: 0, comfort: 4, chainRadius: 0.066 },
  ],
  Stem: [
    { id: 'trail-45', name: 'Trail 45', desc: '45 mm · balanced cockpit', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0, length: 0.075 },
    { id: 'direct-30', name: 'Direct 30', desc: '30 mm · snappy steer', grams: -35, drive: 0, grip: 4, brake: 0, comfort: 1, length: 0.05 },
    { id: 'xc-75', name: 'XC 75', desc: '75 mm · steep reach', grams: 25, drive: 4, grip: -2, brake: 0, comfort: -3, length: 0.105 },
  ],
  Hubs: [
    { id: 'standard', name: 'Standard', desc: '36 POE · steel axle', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0 },
    { id: 'high-engage', name: 'High engage', desc: '120 POE · instant drive', grams: -65, drive: 6, grip: 1, brake: 0, comfort: 0 },
    { id: 'silent-clutch', name: 'Silent clutch', desc: 'Zero drag · quiet coast', grams: -30, drive: 5, grip: 0, brake: 0, comfort: 2 },
    { id: 'dh-boost', name: 'DH boost', desc: 'Oversized sealed bearings', grams: 95, drive: -2, grip: 2, brake: 0, comfort: 3 },
  ],
  Bars: [
    { id: 'riser', name: 'Riser', desc: '780 mm · neutral sweep', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0, stemY: 0.96, width: 0.39, sweepX: -0.026, riseY: 0.016 },
    { id: 'wide-carbon', name: 'Wide carbon', desc: '820 mm · extra leverage', grams: -76, drive: 0, grip: 6, brake: 0, comfort: 2, stemY: 0.99, width: 0.41, sweepX: -0.026, riseY: 0.016 },
    { id: 'klunker', name: 'Klunker', desc: 'Cruiser sweep · chrome', grams: 365, drive: -3, grip: -2, brake: 0, comfort: 6, stemY: 1.05, width: 0.356, sweepX: -0.124, riseY: 0.016 },
    { id: 'carbon-aero', name: 'Carbon aero', desc: '760 mm · low race sweep', grams: -125, drive: 4, grip: -1, brake: 0, comfort: -2, stemY: 0.93, width: 0.38, sweepX: 0.02, riseY: -0.01 },
    { id: 'moto-high-rise', name: 'Moto high-rise', desc: '800 mm · upright control', grams: 190, drive: -1, grip: 3, brake: 0, comfort: 5, stemY: 1.07, width: 0.4, sweepX: -0.04, riseY: 0.078 },
  ],
  Saddle: [
    { id: 'trail-dropper', name: 'Trail dropper', desc: '150 mm post', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0, saddleY: 0.89 },
    { id: 'carbon-perch', name: 'Carbon perch', desc: 'Race width · high post', grams: -290, drive: 4, grip: -2, brake: 0, comfort: -4, saddleY: 0.95 },
    { id: 'couch-potato', name: 'Couch potato', desc: 'Wide leather sprung seat', grams: 470, drive: -3, grip: 0, brake: 0, comfort: 8, saddleY: 0.88 },
    { id: 'dropper-200', name: 'Dropper 200', desc: 'Long-drop slammed post', grams: 95, drive: 0, grip: 2, brake: 0, comfort: 5, saddleY: 0.83 },
    { id: 'dirt-jump', name: 'Dirt jump', desc: 'Compact padded perch', grams: -185, drive: 1, grip: 3, brake: 0, comfort: 2, saddleY: 0.81 },
  ],
  Pedals: [
    { id: 'flats', name: 'Flats', desc: 'Pinned alloy', grams: 0, drive: 0, grip: 0, brake: 0, comfort: 0 },
    { id: 'clipless', name: 'Clipless', desc: 'Titanium axle', grams: -125, drive: 5, grip: 0, brake: 0, comfort: 0 },
    { id: 'bear-traps', name: 'Bear traps', desc: 'Oversized platform', grams: 125, drive: 0, grip: 3, brake: 0, comfort: 1 },
    { id: 'enduro-clip', name: 'Enduro clip', desc: 'Platform + clip hybrid', grams: 35, drive: 4, grip: 2, brake: 0, comfort: 1 },
    { id: 'composite-wide', name: 'Composite wide', desc: 'Grippy nylon pins', grams: -90, drive: 1, grip: 2, brake: 0, comfort: 2 },
  ],
}

export const gear = {
  'Water bottle': 590,
  'Bar roll': 740,
  'Trail light': 105,
  'Lucky duck': 52,
  'Mudguard': 136,
  'Front fender': 68,
  'Brass bell': 61,
  'Saddle bag': 390,
  'Frame bag': 420,
  'Tool strap': 165,
  'GPS unit': 82,
  'Rear rack': 690,
  'Handlebar basket': 880,
  'Race flag': 95,
}

export const colors = [
  '#f45720', '#fdc644', '#c7ec53', '#38896e', '#22c5c6',
  '#355aaf', '#ae84f4', '#f890bc', '#e9e2cc', '#232c2b',
]

export const patterns = [
  { id: 'solid', name: 'Solid' },
  { id: 'rally', name: 'Rally' },
  { id: 'contour', name: 'Contour' },
  { id: 'two-tone', name: 'Two tone' },
  { id: 'topo', name: 'Topo' },
  { id: 'fade', name: 'Fade' },
  { id: 'splatter', name: 'Splatter' },
]

export const finishes = [
  { id: 'gloss', name: 'Gloss', rough: 0.2, metal: 0.28 },
  { id: 'satin', name: 'Satin', rough: 0.42, metal: 0.34 },
  { id: 'matte', name: 'Matte', rough: 0.76, metal: 0.06 },
  { id: 'metallic', name: 'Metallic', rough: 0.26, metal: 0.78 },
]

export const forkFinishes = [
  { id: 'match', name: 'Match' },
  { id: 'black', name: 'Black' },
  { id: 'silver', name: 'Silver' },
  { id: 'gold', name: 'Gold' },
  { id: 'copper', name: 'Copper' },
]

export const sidewalls = [
  { id: 'tan', name: 'Tan', color: 0xb48854 },
  { id: 'black', name: 'Black', color: null },
  { id: 'cream', name: 'Cream', color: 0xefe7cf },
  { id: 'grey', name: 'Grey', color: 0x737975 },
]

export const rimAccents = [
  { id: 'trim', name: 'Trim' },
  { id: 'stealth', name: 'Stealth' },
  { id: 'white', name: 'White' },
  { id: 'gold', name: 'Gold' },
]

export const lightModes = [
  { id: 'morning', name: 'Morning', dir: [0.58, 0.64, -0.5], sun: 0xffe1ac, sunI: 2.25, sky: 0xfffafa, ground: 0xd5b593, hemiI: 1.62, zenith: [0.102, 0.32, 0.53], fog: 0xdadfce, fogD: 0.00031, dark: 0.05 },
  { id: 'midday', name: 'Midday', dir: [0.24, 0.92, -0.32], sun: 0xfff7e8, sunI: 2.55, sky: 0xffffff, ground: 0xcfc1a6, hemiI: 1.82, zenith: [0.12, 0.38, 0.66], fog: 0xd4e2ea, fogD: 0.00024, dark: 0 },
  { id: 'golden', name: 'Golden', dir: [0.78, 0.28, -0.54], sun: 0xffb86c, sunI: 2.65, sky: 0xffebd2, ground: 0xb88961, hemiI: 1.35, zenith: [0.21, 0.28, 0.46], fog: 0xebd1ab, fogD: 0.00042, dark: 0.32 },
  { id: 'overcast', name: 'Overcast', dir: [0.1, 0.95, -0.2], sun: 0xd9e1e6, sunI: 1.15, sky: 0xdbe2e5, ground: 0x93988e, hemiI: 1.95, zenith: [0.38, 0.44, 0.49], fog: 0xbac3c5, fogD: 0.00056, dark: 0.18 },
  { id: 'dusk', name: 'Dusk', dir: [-0.72, 0.17, 0.66], sun: 0xeb9e7d, sunI: 0.95, sky: 0x7e8aa6, ground: 0x3c3734, hemiI: 0.68, zenith: [0.07, 0.1, 0.22], fog: 0x52566e, fogD: 0.00062, dark: 0.92 },
]

export const findById = (list, id) => list.find(item => item.id === id) || list[0]
export const getPart = (build, category) => findById(parts[category], build[category])

export const fresh = () => ({
  ...Object.fromEntries(Object.keys(parts).map(k => [k, parts[k][0].id])),
  gear: [],
  paint: colors[0],
  trim: colors[1],
  pattern: 'rally',
  finish: 'satin',
  forkFinish: 'match',
  sidewall: 'tan',
  rimAccent: 'trim',
  jersey: '#c95428',
  helmet: '#f6eccf',
  timeOfDay: 'morning',
})

export const presets = [
  {
    id: 'trail-stock',
    name: 'Trail stock',
    desc: 'Balanced daily driver',
    build: () => fresh(),
  },
  {
    id: 'enduro-shred',
    name: 'Enduro shred',
    desc: 'Dual-crown · coil · DH grip',
    build: () => ({
      ...fresh(),
      Frame: 'carbon-enduro',
      Fork: 'dual-crown-200',
      Shock: 'dh-steel-coil',
      Wheels: 'dh-275',
      Tires: 'dh-casing',
      Brakes: 'dh-220-ice',
      Gearing: 'wireless-12s',
      Stem: 'direct-30',
      Hubs: 'dh-boost',
      Bars: 'moto-high-rise',
      Saddle: 'dropper-200',
      Pedals: 'enduro-clip',
      gear: ['Front fender', 'Mudguard', 'Tool strap'],
      paint: '#22c5c6',
      trim: '#f45720',
      pattern: 'fade',
      finish: 'matte',
      forkFinish: 'gold',
      sidewall: 'black',
      rimAccent: 'trim',
      jersey: '#1f3a3d',
      helmet: '#f45720',
    }),
  },
  {
    id: 'xc-rocket',
    name: 'XC rocket',
    desc: 'Ultralight · fast rolling',
    build: () => ({
      ...fresh(),
      Frame: 'carbon-xc',
      Fork: 'left-field',
      Shock: 'race-air',
      Wheels: 'aero-carbon',
      Tires: 'slick-rock',
      Brakes: 'xc-carbon',
      Gearing: 'sprinter',
      Stem: 'xc-75',
      Hubs: 'high-engage',
      Bars: 'carbon-aero',
      Saddle: 'carbon-perch',
      Pedals: 'clipless',
      gear: ['Water bottle', 'GPS unit'],
      paint: '#c7ec53',
      trim: '#232c2b',
      pattern: 'topo',
      finish: 'gloss',
      forkFinish: 'black',
      sidewall: 'tan',
      rimAccent: 'stealth',
      jersey: '#232c2b',
      helmet: '#c7ec53',
    }),
  },
  {
    id: 'bikepacker',
    name: 'Bikepacker',
    desc: 'Bags · rack · klunker bars',
    build: () => ({
      ...fresh(),
      Frame: 'titanium-trail',
      Fork: 'air-150',
      Shock: 'piggyback-air',
      Wheels: 'trail-29',
      Tires: 'marshmallows',
      Brakes: 'gravity-220',
      Gearing: 'gearbox',
      Stem: 'trail-45',
      Hubs: 'silent-clutch',
      Bars: 'klunker',
      Saddle: 'couch-potato',
      Pedals: 'composite-wide',
      gear: ['Water bottle', 'Bar roll', 'Frame bag', 'Saddle bag', 'Rear rack', 'Trail light', 'Brass bell', 'Lucky duck'],
      paint: '#38896e',
      trim: '#fdc644',
      pattern: 'two-tone',
      finish: 'satin',
      forkFinish: 'copper',
      sidewall: 'cream',
      rimAccent: 'gold',
      jersey: '#46533d',
      helmet: '#e9e2cc',
    }),
  },
]

const BASE_STATS = { grams: 14450, drive: 66, grip: 69, brake: 70, comfort: 62 }

export function stats(b) {
  let grams = BASE_STATS.grams
  let drive = BASE_STATS.drive
  let grip = BASE_STATS.grip
  let brake = BASE_STATS.brake
  let comfort = BASE_STATS.comfort
  for (const cat of Object.keys(parts)) {
    const p = getPart(b, cat)
    grams += p.grams
    drive += p.drive
    grip += p.grip
    brake += p.brake
    comfort += p.comfort
  }
  for (const name of b.gear || []) grams += gear[name] || 0
  return [
    grams / 1000,
    clamp(drive, 10, 100),
    clamp(grip, 10, 100),
    clamp(brake, 10, 100),
    clamp(comfort, 10, 100),
  ]
}

export function stopDecel(values, gradePercent) {
  const stop = Math.min(
    PHYSICS.baseStop + values[3] * PHYSICS.brakeStopScale,
    PHYSICS.gravity * (PHYSICS.baseFriction + values[2] * PHYSICS.gripFrictionScale)
  )
  return Math.max(0.5, stop - PHYSICS.gravity * gradePercent / 100)
}

function resolveOptionId(list, value) {
  if (typeof value === 'string' && list.some(item => item.id === value)) return value
  if (Number.isInteger(value) && list[value]) return list[value].id
  return list[0].id
}

export function mergeBuild(saved) {
  const b = fresh()
  if (!saved || typeof saved !== 'object') return b
  for (const [cat, list] of Object.entries(parts)) {
    if (cat in saved) b[cat] = resolveOptionId(list, saved[cat])
  }
  if (Array.isArray(saved.gear)) {
    b.gear = saved.gear.filter(k => Object.hasOwn(gear, k))
  }
  for (const k of ['paint', 'trim', 'jersey', 'helmet']) {
    if (typeof saved[k] === 'string' && /^#[0-9a-f]{6}$/i.test(saved[k])) b[k] = saved[k]
  }
  const optionLists = { pattern: patterns, finish: finishes, forkFinish: forkFinishes, sidewall: sidewalls, rimAccent: rimAccents, timeOfDay: lightModes }
  for (const [k, list] of Object.entries(optionLists)) {
    if (k in saved) b[k] = resolveOptionId(list, saved[k])
  }
  return b
}
