// Procedural Web Audio API trail synthesizer (zero assets, zero dependencies).

const HUB_PROFILES = {
  standard: { poe: 36, gain: 0.14, freq: 3100, q: 2.2 },
  'high-engage': { poe: 120, gain: 0.17, freq: 4400, q: 3.1 },
  'silent-clutch': { poe: 0, gain: 0, freq: 0, q: 1 },
  'dh-boost': { poe: 48, gain: 0.15, freq: 2450, q: 1.9 },
}

const TIRE_TONE = {
  'all-terrain': 460,
  'mud-claws': 340,
  'slick-rock': 640,
  marshmallows: 270,
  'dh-casing': 360,
  'semi-slick': 580,
}

const BRAKE_FREQ = {
  'trail-180': 2450,
  'gravity-220': 1950,
  'feather-160': 2900,
  'dh-220-ice': 1850,
  'xc-carbon': 3100,
}

function makeNoiseBuffer(ctx, seconds = 2, mode = 'white') {
  const len = Math.floor(ctx.sampleRate * seconds)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  let last = 0
  let b0 = 0, b1 = 0, b2 = 0
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1
    if (mode === 'brown') {
      last = (last + 0.04 * w) / 1.04
      data[i] = Math.max(-1, Math.min(1, last * 3.2))
    } else if (mode === 'pink') {
      b0 = 0.997 * b0 + w * 0.029
      b1 = 0.985 * b1 + w * 0.032
      b2 = 0.950 * b2 + w * 0.048
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.18) * 1.4))
    } else {
      data[i] = w
    }
  }
  return buf
}

// One-revolution click train buffer so playbackRate = wheel rev/s tracks real speed accurately.
function makeHubBuffer(ctx, poe) {
  const sr = ctx.sampleRate
  const len = sr // 1 second = 1 wheel revolution at playbackRate = 1
  const buf = ctx.createBuffer(1, len, sr)
  if (!poe) return buf
  const data = buf.getChannelData(0)
  const spacing = len / poe
  const clickLen = Math.min(Math.floor(sr * 0.0045), Math.floor(spacing * 0.8))
  for (let i = 0; i < poe; i++) {
    const start = Math.floor(i * spacing)
    const jitter = 0.92 + Math.random() * 0.16
    for (let j = 0; j < clickLen && start + j < len; j++) {
      const env = Math.exp(-j / (sr * 0.0009))
      const tone = Math.sin(j * 0.42) * 0.65 + (Math.random() * 2 - 1) * 0.35
      data[start + j] += tone * env * jitter
    }
  }
  return buf
}

export function createAudio(initialMuted = false) {
  let ctx = null
  let master = null
  let muted = Boolean(initialMuted)
  let currentHub = null
  let ready = false

  // Continuous nodes
  let rollGain, rollFilter
  let skidGain, skidFilter
  let windGain, windFilter
  let brakeNoiseGain, brakeToneGain, brakeToneOsc
  let hubSrc, hubGain, hubFilter
  let noiseWhite, noisePink, noiseBrown
  const hubBuffers = new Map()

  function ensure() {
    if (ready) return true
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!Ctor) return false
    try {
      ctx = new Ctor()
      master = ctx.createGain()
      master.gain.value = muted ? 0 : 0.72
      // No DynamicsCompressorNode here: it applies automatic makeup gain,
      // which measured ~3 dB louder at the output and ate the headroom it was meant to protect
      master.connect(ctx.destination)

      noiseWhite = makeNoiseBuffer(ctx, 2, 'white')
      noisePink = makeNoiseBuffer(ctx, 2, 'pink')
      noiseBrown = makeNoiseBuffer(ctx, 2, 'brown')

      // Dirt rolling rumble
      const rollSrc = ctx.createBufferSource()
      rollSrc.buffer = noiseBrown
      rollSrc.loop = true
      rollFilter = ctx.createBiquadFilter()
      rollFilter.type = 'bandpass'
      rollFilter.frequency.value = 420
      rollFilter.Q.value = 0.7
      rollGain = ctx.createGain()
      rollGain.gain.value = 0
      rollSrc.connect(rollFilter).connect(rollGain).connect(master)
      rollSrc.start()

      // Tire skid scrape
      const skidSrc = ctx.createBufferSource()
      skidSrc.buffer = noisePink
      skidSrc.loop = true
      skidFilter = ctx.createBiquadFilter()
      skidFilter.type = 'bandpass'
      skidFilter.frequency.value = 1150
      skidFilter.Q.value = 2.0
      skidGain = ctx.createGain()
      skidGain.gain.value = 0
      skidSrc.connect(skidFilter).connect(skidGain).connect(master)
      skidSrc.start()

      // Wind rush
      const windSrc = ctx.createBufferSource()
      windSrc.buffer = noiseWhite
      windSrc.loop = true
      windFilter = ctx.createBiquadFilter()
      windFilter.type = 'bandpass'
      windFilter.frequency.value = 520
      windFilter.Q.value = 0.55
      windGain = ctx.createGain()
      windGain.gain.value = 0
      windSrc.connect(windFilter).connect(windGain).connect(master)
      windSrc.start()

      // Brake pad bite hiss + subtle metallic harmonic
      const brakeSrc = ctx.createBufferSource()
      brakeSrc.buffer = noisePink
      brakeSrc.loop = true
      const brakeBp = ctx.createBiquadFilter()
      brakeBp.type = 'highpass'
      brakeBp.frequency.value = 1800
      brakeNoiseGain = ctx.createGain()
      brakeNoiseGain.gain.value = 0
      brakeSrc.connect(brakeBp).connect(brakeNoiseGain).connect(master)
      brakeSrc.start()

      brakeToneOsc = ctx.createOscillator()
      brakeToneOsc.type = 'triangle'
      brakeToneOsc.frequency.value = 2400
      const brakeToneBp = ctx.createBiquadFilter()
      brakeToneBp.type = 'bandpass'
      brakeToneBp.frequency.value = 2400
      brakeToneBp.Q.value = 6
      brakeToneGain = ctx.createGain()
      brakeToneGain.gain.value = 0
      brakeToneOsc.connect(brakeToneBp).connect(brakeToneGain).connect(master)
      brakeToneOsc.start()

      // Freehub ratchet bus
      hubFilter = ctx.createBiquadFilter()
      hubFilter.type = 'bandpass'
      hubFilter.frequency.value = 3100
      hubFilter.Q.value = 2.2
      hubGain = ctx.createGain()
      hubGain.gain.value = 0
      hubFilter.connect(hubGain).connect(master)

      ready = true
      return true
    } catch {
      return false
    }
  }

  function unlock() {
    if (!ensure()) return
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  }

  function ensureHub(hubId) {
    if (!ready || currentHub === hubId) return
    currentHub = hubId
    const prof = HUB_PROFILES[hubId] || HUB_PROFILES.standard
    if (hubSrc) {
      try { hubSrc.stop() } catch {}
      hubSrc.disconnect()
      hubSrc = null
    }
    if (!prof.poe) {
      hubGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04)
      return
    }
    if (!hubBuffers.has(prof.poe)) hubBuffers.set(prof.poe, makeHubBuffer(ctx, prof.poe))
    hubFilter.frequency.setTargetAtTime(prof.freq, ctx.currentTime, 0.02)
    hubFilter.Q.setTargetAtTime(prof.q, ctx.currentTime, 0.02)
    hubSrc = ctx.createBufferSource()
    hubSrc.buffer = hubBuffers.get(prof.poe)
    hubSrc.loop = true
    hubSrc.connect(hubFilter)
    hubSrc.start()
  }

  function setMuted(val) {
    muted = Boolean(val)
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.03)
  }

  function toggleMute() {
    setMuted(!muted)
    return muted
  }

  function silence() {
    if (!ready || !ctx) return
    const t = ctx.currentTime
    rollGain.gain.setTargetAtTime(0, t, 0.08)
    skidGain.gain.setTargetAtTime(0, t, 0.05)
    windGain.gain.setTargetAtTime(0, t, 0.1)
    brakeNoiseGain.gain.setTargetAtTime(0, t, 0.05)
    brakeToneGain.gain.setTargetAtTime(0, t, 0.05)
    hubGain.gain.setTargetAtTime(0, t, 0.06)
  }

  function update(s) {
    if (!ready || !ctx || ctx.state !== 'running') return
    const t = ctx.currentTime
    const speed = s.speed || 0
    const air = s.airY > 0.02
    const hubId = s.hub || 'standard'
    const tireId = s.tire || 'all-terrain'
    const brakeId = s.brake || 'trail-180'
    const rough = s.rough ?? 0.5
    const slip = s.slip || 0
    const brakeFrac = s.brakeFrac || 0
    const pedalFrac = s.pedalFrac || 0
    const slowFactor = s.slow ? 0.55 : 1

    ensureHub(hubId)
    const speedNorm = Math.min(1, speed / 18)

    // Dirt rolling noise (muted mid-air)
    const rollTarget = air ? 0 : Math.min(0.42, (0.04 + speedNorm * 0.28 + rough * 0.09) * Math.min(1, speed / 2))
    const baseTireFreq = TIRE_TONE[tireId] || 460
    rollFilter.frequency.setTargetAtTime(baseTireFreq + speed * 26 + rough * 180, t, 0.06)
    rollGain.gain.setTargetAtTime(rollTarget, t, 0.06)

    // Skid scrape
    const skidTarget = air ? 0 : Math.min(0.28, slip * 0.34 * Math.min(1, speed / 2.2))
    skidFilter.frequency.setTargetAtTime(880 + slip * 520 + speed * 28, t, 0.04)
    skidGain.gain.setTargetAtTime(skidTarget, t, 0.04)

    // Brake bite + subtle metallic rotor sheen
    const brakeActive = air ? 0 : brakeFrac * Math.min(1, speed / 2.2)
    brakeNoiseGain.gain.setTargetAtTime(brakeActive * 0.14, t, 0.04)
    const bf = (BRAKE_FREQ[brakeId] || 2450) + brakeFrac * 180
    brakeToneOsc.frequency.setTargetAtTime(bf, t, 0.05)
    brakeToneGain.gain.setTargetAtTime(Math.max(0, brakeActive - 0.18) * 0.018, t, 0.06)

    // Wind rush (slightly brighter mid-air)
    const windTarget = Math.min(0.26, Math.pow(speedNorm, 1.55) * (air ? 0.28 : 0.2))
    windFilter.frequency.setTargetAtTime(280 + speed * 58 + (air ? 180 : 0), t, 0.08)
    windGain.gain.setTargetAtTime(windTarget, t, 0.08)

    // Freehub buzz (audible when coasting or airborne)
    const prof = HUB_PROFILES[hubId] || HUB_PROFILES.standard
    if (hubSrc && prof.poe) {
      const coasting = Math.max(0, 1 - pedalFrac * 1.9)
      const wheelRps = Math.max(0.25, (speed / (2 * Math.PI * 0.363)) * slowFactor)
      hubSrc.playbackRate.setTargetAtTime(wheelRps, t, 0.05)
      const boost = air ? 1.35 : 1
      // faster playback pitches the clicks out of the fixed shell bandpass, so the buzz
      // measured ~10 dB quieter at 16 m/s than at 4 while dirt and wind rose. Lift it with speed
      const hubTarget = prof.gain * coasting * boost * Math.min(1, speed / 1.8) * (1 + speedNorm * 8)
      hubGain.gain.setTargetAtTime(Math.min(2.2, hubTarget), t, 0.05)
    }
  }

  function land(impact = 3, bottomedOut = false) {
    unlock()
    if (!ready || !ctx || ctx.state !== 'running' || muted) return
    const t = ctx.currentTime
    const amt = Math.min(1, Math.max(0.2, impact / 6.5))

    // Low earthy thump
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(105 + amt * 28, t)
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.16)
    g.gain.setValueAtTime(0.44 * amt, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19)
    osc.connect(g).connect(master)
    osc.start(t)
    osc.stop(t + 0.21)

    // Gravel crunch splash
    const n = ctx.createBufferSource()
    n.buffer = noisePink
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.setValueAtTime(680, t)
    f.Q.value = 0.8
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.26 * amt, t)
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.17)
    n.connect(f).connect(ng).connect(master)
    n.start(t)
    n.stop(t + 0.19)

    // Metallic/rubber stopper clunk when hitting full suspension travel
    if (bottomedOut) {
      const bo = ctx.createOscillator()
      const bg = ctx.createGain()
      bo.type = 'triangle'
      bo.frequency.setValueAtTime(195, t)
      bo.frequency.exponentialRampToValueAtTime(68, t + 0.09)
      bg.gain.setValueAtTime(0.32, t)
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.11)
      bo.connect(bg).connect(master)
      bo.start(t)
      bo.stop(t + 0.12)
    }
  }

  function hop() {
    unlock()
    if (!ready || !ctx || ctx.state !== 'running' || muted) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(115, t)
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.09)
    g.gain.setValueAtTime(0.14, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11)
    osc.connect(g).connect(master)
    osc.start(t)
    osc.stop(t + 0.12)
  }

  function bell(hasBrassBell = true) {
    unlock()
    if (!ready || !ctx || ctx.state !== 'running' || muted) return
    const t = ctx.currentTime
    const gainScale = hasBrassBell ? 1 : 0.72
    // Classic brass bicycle bell inharmonic partials
    const partials = [
      [2160, 0.22, 1.35],
      [4328, 0.12, 0.95],
      [5870, 0.075, 0.62],
      [8650, 0.04, 0.36],
    ]
    for (const [freq, amp, dur] of partials) {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(amp * gainScale, t + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      osc.connect(g).connect(master)
      osc.start(t)
      osc.stop(t + dur + 0.02)
    }
    // Tiny hammer striker tick
    const tick = ctx.createBufferSource()
    tick.buffer = noiseWhite
    const tf = ctx.createBiquadFilter()
    tf.type = 'highpass'
    tf.frequency.value = 3800
    const tg = ctx.createGain()
    tg.gain.setValueAtTime(0.08 * gainScale, t)
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.015)
    tick.connect(tf).connect(tg).connect(master)
    tick.start(t)
    tick.stop(t + 0.02)
  }

  return {
    unlock,
    update,
    silence,
    land,
    hop,
    bell,
    setMuted,
    toggleMute,
    isMuted: () => muted,
    dispose() {
      if (ctx) {
        ctx.close().catch(() => {})
        ctx = null
        ready = false
      }
    },
  }
}
