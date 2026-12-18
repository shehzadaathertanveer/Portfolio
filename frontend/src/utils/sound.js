// Tiny procedural sound engine for the Night Keep: every sound effect and the
// castle ambience are synthesised with the Web Audio API, so the site ships
// zero audio downloads. Browsers only allow audio after a gesture, so the
// engine stays dormant until the first pointer/key input.

const STORAGE_KEY = 'sa_sound_muted'

const readEnabled = () => {
  if (typeof window === 'undefined') return true
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== '1'
  } catch {
    return true
  }
}

let enabled = readEnabled()
let ctx = null
let master = null
let sfxBus = null
let hallConvolver = null
let noiseBuffer = null
let music = null
let musicRun = 0

const subscribers = new Set()
const stats = { sfxCount: 0, lastSfx: null, recent: [], lastAt: new Map() }

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const route = (audio, node, dest, pan = 0) => {
  if (pan && typeof audio.createStereoPanner === 'function') {
    const panner = audio.createStereoPanner()
    panner.pan.value = clamp(pan, -1, 1)
    node.connect(panner)
    panner.connect(dest)
  } else {
    node.connect(dest)
  }
}

const buildImpulse = (audio) => {
  const seconds = 2.4
  const length = Math.max(1, Math.floor(audio.sampleRate * seconds))
  const buffer = audio.createBuffer(2, length, audio.sampleRate)
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel)
    for (let i = 0; i < length; i += 1) {
      const decay = (1 - i / length) ** 2.6
      data[i] = (Math.random() * 2 - 1) * decay
    }
  }
  return buffer
}

const getNoise = () => {
  if (noiseBuffer) return noiseBuffer
  const length = Math.floor(ctx.sampleRate * 2)
  noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = noiseBuffer.getChannelData(0)
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1
  return noiseBuffer
}

const ensureContext = () => {
  if (ctx) return ctx
  if (typeof window === 'undefined') return null
  const AudioCtor = window.AudioContext || window.webkitAudioContext
  if (!AudioCtor) return null
  try {
    ctx = new AudioCtor()
  } catch {
    ctx = null
    return null
  }

  master = ctx.createGain()
  master.gain.value = enabled ? 0.9 : 0.0001
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -14
  limiter.knee.value = 20
  limiter.ratio.value = 4
  limiter.attack.value = 0.004
  limiter.release.value = 0.28
  master.connect(limiter)
  limiter.connect(ctx.destination)

  sfxBus = ctx.createGain()
  sfxBus.gain.value = 1
  sfxBus.connect(master)

  hallConvolver = ctx.createConvolver()
  hallConvolver.buffer = buildImpulse(ctx)
  const hallReturn = ctx.createGain()
  hallReturn.gain.value = 0.36
  hallConvolver.connect(hallReturn)
  hallReturn.connect(master)

  const sfxSpace = ctx.createGain()
  sfxSpace.gain.value = 0.15
  sfxBus.connect(sfxSpace)
  sfxSpace.connect(hallConvolver)

  return ctx
}

/* ------------------------------------------------------------------ */
/*  Synthesis helpers                                                  */
/* ------------------------------------------------------------------ */

const ping = (
  audio,
  dest,
  {
    type = 'sine',
    f0,
    f1 = f0,
    t,
    dur = 0.4,
    gain = 0.1,
    attack = 0.006,
    pan = 0,
    detune = 0,
    glide,
    filterType = 'lowpass',
    filterFreq,
    q = 0.7,
  },
) => {
  const osc = audio.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(Math.max(1, f0), t)
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + (glide ?? dur))
  if (detune) osc.detune.value = detune
  let node = osc
  if (filterFreq) {
    const filter = audio.createBiquadFilter()
    filter.type = filterType
    filter.frequency.value = filterFreq
    filter.Q.value = q
    osc.connect(filter)
    node = filter
  }
  const env = audio.createGain()
  const at = Math.min(attack, dur * 0.5)
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + at)
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  node.connect(env)
  route(audio, env, dest, pan)
  osc.start(t)
  osc.stop(t + dur + 0.04)
}

const swell = (
  audio,
  dest,
  {
    type = 'sine',
    f0,
    f1 = f0,
    t,
    dur,
    gain = 0.1,
    attack = 0.02,
    release = 0.2,
    pan = 0,
    detune = 0,
    filterType = 'lowpass',
    filterFreq,
    q = 0.5,
    glide,
  },
) => {
  const end = t + dur
  const osc = audio.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(Math.max(1, f0), t)
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + (glide ?? dur))
  if (detune) osc.detune.value = detune
  let node = osc
  if (filterFreq) {
    const filter = audio.createBiquadFilter()
    filter.type = filterType
    filter.frequency.value = filterFreq
    filter.Q.value = q
    osc.connect(filter)
    node = filter
  }
  const env = audio.createGain()
  const a = Math.min(attack, dur * 0.7)
  const r = Math.min(release, Math.max(0.02, dur - a))
  const peak = Math.max(0.0002, gain)
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(peak, t + a)
  const holdEnd = end - r
  if (holdEnd > t + a + 0.005) env.gain.setValueAtTime(peak, holdEnd)
  env.gain.exponentialRampToValueAtTime(0.0001, end)
  node.connect(env)
  route(audio, env, dest, pan)
  osc.start(t)
  osc.stop(end + 0.04)
}

const puff = (
  audio,
  dest,
  {
    t,
    dur,
    gain = 0.1,
    attack = 0.005,
    hold = 0,
    filterType = 'bandpass',
    f0 = 1000,
    f1 = f0,
    q = 1,
    pan = 0,
    glide,
  },
) => {
  const src = audio.createBufferSource()
  src.buffer = getNoise()
  src.loop = true
  const filter = audio.createBiquadFilter()
  filter.type = filterType
  filter.frequency.setValueAtTime(Math.max(20, f0), t)
  if (f1 !== f0) filter.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + (glide ?? dur))
  filter.Q.value = q
  const env = audio.createGain()
  const at = Math.max(0.002, Math.min(attack, dur * 0.8))
  const peak = Math.max(0.0002, gain)
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(peak, t + at)
  if (hold > 0) {
    const holdEnd = Math.min(t + dur - 0.02, t + at + hold)
    env.gain.setValueAtTime(peak, holdEnd)
  }
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(filter)
  filter.connect(env)
  route(audio, env, dest, pan)
  src.start(t)
  src.stop(t + dur + 0.06)
}

/* ------------------------------------------------------------------ */
/*  Sound effects                                                      */
/* ------------------------------------------------------------------ */

const SFX = {
  // --- Luna the cat -------------------------------------------------
  stir(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    ping(a, o.bus, { type: 'triangle', f0: 250, f1: 330, t, dur: 0.55, gain: 0.055 * v, attack: 0.12, filterFreq: 950 })
    ping(a, o.bus, { type: 'triangle', f0: 330, f1: 265, t: t + 0.2, dur: 0.45, gain: 0.038 * v, attack: 0.1, filterFreq: 850 })
    puff(a, o.bus, { t: t + 0.02, dur: 0.6, gain: 0.022 * v, attack: 0.16, f0: 520, f1: 780, q: 0.9 })
  },

  mrrp(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    ping(a, o.bus, { type: 'sawtooth', f0: 420, f1: 600, t, dur: 0.17, gain: 0.05 * v, attack: 0.02, filterType: 'bandpass', filterFreq: 1200, q: 3.5 })
    ping(a, o.bus, { type: 'sawtooth', f0: 600, f1: 470, t: t + 0.16, dur: 0.2, gain: 0.045 * v, attack: 0.012, filterType: 'bandpass', filterFreq: 1350, q: 3.5 })
  },

  yawn(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const dur = 1.5
    const osc = a.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(300, t)
    osc.frequency.exponentialRampToValueAtTime(430, t + 0.38)
    osc.frequency.exponentialRampToValueAtTime(270, t + 1)
    osc.frequency.exponentialRampToValueAtTime(220, t + dur)
    const vib = a.createOscillator()
    vib.frequency.value = 5.2
    const vibGain = a.createGain()
    vibGain.gain.value = 5
    vib.connect(vibGain)
    vibGain.connect(osc.detune)
    const env = a.createGain()
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.4)
    env.gain.setValueAtTime(0.16 * v, t + 0.95)
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    const f1 = a.createBiquadFilter()
    f1.type = 'bandpass'
    f1.Q.value = 4.2
    f1.frequency.setValueAtTime(760, t)
    f1.frequency.linearRampToValueAtTime(1150, t + 0.45)
    f1.frequency.linearRampToValueAtTime(520, t + dur)
    const f2 = a.createBiquadFilter()
    f2.type = 'bandpass'
    f2.Q.value = 6
    f2.frequency.setValueAtTime(1500, t)
    f2.frequency.linearRampToValueAtTime(1900, t + 0.4)
    f2.frequency.linearRampToValueAtTime(850, t + dur)
    const g1 = a.createGain()
    g1.gain.value = 0.85
    const g2 = a.createGain()
    g2.gain.value = 0.45
    osc.connect(f1)
    osc.connect(f2)
    f1.connect(g1)
    f2.connect(g2)
    g1.connect(env)
    g2.connect(env)
    env.connect(o.bus)
    osc.start(t)
    osc.stop(t + dur + 0.05)
    vib.start(t)
    vib.stop(t + dur + 0.05)
    swell(a, o.bus, { type: 'triangle', f0: 300, f1: 220, t, dur, gain: 0.03 * v, attack: 0.4, release: 0.5 })
    puff(a, o.bus, { t: t + 0.05, dur: 1.3, gain: 0.035 * v, attack: 0.35, f0: 700, f1: 480, q: 1.1 })
    ping(a, o.bus, { type: 'triangle', f0: 480, f1: 620, t: t + 1.22, dur: 0.22, gain: 0.03 * v, attack: 0.03 })
  },

  angry(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    puff(a, o.bus, { t, dur: 1.05, gain: 0.17 * v, attack: 0.05, hold: 0.28, filterType: 'highpass', f0: 2600, q: 0.7 })
    puff(a, o.bus, { t: t + 0.04, dur: 0.9, gain: 0.09 * v, attack: 0.06, hold: 0.2, f0: 4200, q: 0.9 })
    const osc = a.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(96, t)
    osc.frequency.exponentialRampToValueAtTime(72, t + 0.9)
    const lp = a.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 520
    lp.Q.value = 1.2
    const env = a.createGain()
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(0.1 * v, t + 0.1)
    env.gain.setValueAtTime(0.1 * v, t + 0.55)
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.95)
    const mod = a.createGain()
    mod.gain.value = 0.72
    const lfo = a.createOscillator()
    lfo.frequency.value = 22
    const lfoGain = a.createGain()
    lfoGain.gain.value = 0.28
    lfo.connect(lfoGain)
    lfoGain.connect(mod.gain)
    osc.connect(lp)
    lp.connect(env)
    env.connect(mod)
    mod.connect(o.bus)
    osc.start(t)
    osc.stop(t + 1)
    lfo.start(t)
    lfo.stop(t + 1)
    ping(a, o.bus, { type: 'sawtooth', f0: 180, f1: 320, t: t + 0.05, dur: 0.5, gain: 0.055 * v, attack: 0.05, filterType: 'bandpass', filterFreq: 720, q: 2.4 })
  },

  leap(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    puff(a, o.bus, { t, dur: 0.42, gain: 0.14 * v, attack: 0.09, f0: 340, f1: 2100, q: 1.2, pan: -0.25 })
    puff(a, o.bus, { t: t + 0.05, dur: 0.32, gain: 0.05 * v, attack: 0.07, f0: 900, f1: 3200, q: 0.8, pan: -0.1 })
    ping(a, o.bus, { type: 'sine', f0: 130, f1: 300, t, dur: 0.32, gain: 0.05 * v, attack: 0.06 })
  },

  impact(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    ping(a, o.bus, { type: 'sine', f0: 175, f1: 52, t, dur: 0.24, gain: 0.42 * v, attack: 0.004 })
    puff(a, o.bus, { t, dur: 0.2, gain: 0.22 * v, attack: 0.004, filterType: 'lowpass', f0: 340, q: 0.8 })
    puff(a, o.bus, { t, dur: 0.11, gain: 0.2 * v, attack: 0.003, f0: 1900, f1: 1200, q: 1.1 })
    puff(a, o.bus, { t, dur: 0.07, gain: 0.12 * v, attack: 0.002, filterType: 'highpass', f0: 3800, q: 0.7, pan: 0.15 })
    // fractures ticking out across the glass
    let delay = 0.045
    for (let i = 0; i < 8; i += 1) {
      const f = 3200 + Math.random() * 4200
      ping(a, o.bus, { type: 'triangle', f0: f, t: t + delay, dur: 0.03 + Math.random() * 0.03, gain: (0.02 + Math.random() * 0.035) * v, attack: 0.002, pan: (Math.random() * 2 - 1) * 0.8 })
      delay += 0.045 + Math.random() * 0.05
    }
    for (let i = 0; i < 4; i += 1) {
      puff(a, o.bus, { t: t + 0.08 + i * 0.11 + Math.random() * 0.03, dur: 0.05, gain: 0.035 * v, attack: 0.002, filterType: 'highpass', f0: 5000, q: 0.7, pan: (Math.random() * 2 - 1) * 0.7 })
    }
  },

  shatter(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    puff(a, o.bus, { t, dur: 0.95, gain: 0.34 * v, attack: 0.004, hold: 0.02, filterType: 'highpass', f0: 1300, q: 0.6 })
    puff(a, o.bus, { t, dur: 0.7, gain: 0.2 * v, attack: 0.003, f0: 3800, f1: 2200, q: 0.8, pan: 0.1 })
    ping(a, o.bus, { type: 'sine', f0: 140, f1: 44, t, dur: 0.38, gain: 0.34 * v, attack: 0.004 })
    puff(a, o.bus, { t, dur: 0.3, gain: 0.16 * v, attack: 0.006, filterType: 'lowpass', f0: 320, q: 0.6 })
    // glass rain
    for (let i = 0; i < 30; i += 1) {
      const start = t + 0.01 + Math.random() * 0.85
      const f = 2300 + Math.random() * 5600
      ping(a, o.bus, { type: i % 3 === 0 ? 'sine' : 'triangle', f0: f, f1: f * (0.94 + Math.random() * 0.08), t: start, dur: 0.12 + Math.random() * 0.36, gain: (0.025 + Math.random() * 0.055) * v, attack: 0.003, pan: (Math.random() * 2 - 1) * 0.85 })
    }
    for (let i = 0; i < 7; i += 1) {
      const start = t + 0.05 + Math.random() * 0.55
      const f = 1700 + Math.random() * 3000
      ping(a, o.bus, { type: 'sine', f0: f, t: start, dur: 0.5 + Math.random() * 0.5, gain: 0.018 * v, attack: 0.004, pan: (Math.random() * 2 - 1) * 0.7 })
    }
    puff(a, o.bus, { t: t + 0.1, dur: 1.1, gain: 0.055 * v, attack: 0.05, filterType: 'highpass', f0: 5200, q: 0.6 })
  },

  chaos(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    swell(a, o.bus, { type: 'sine', f0: 64, f1: 40, t, dur: 1.9, gain: 0.13 * v, attack: 0.08, release: 0.8 })
    swell(a, o.bus, { type: 'sawtooth', f0: 58, t, dur: 1.7, gain: 0.05 * v, attack: 0.1, release: 0.6, filterType: 'lowpass', filterFreq: 190, q: 0.8 })
    for (let i = 0; i < 11; i += 1) {
      const start = t + 0.05 + i * 0.15 + Math.random() * 0.04
      const f = 260 + Math.random() * 1500
      ping(a, o.bus, { type: i % 2 ? 'square' : 'sawtooth', f0: f, f1: f * (0.5 + Math.random() * 1.4), t: start, dur: 0.05 + Math.random() * 0.07, gain: 0.032 * v, attack: 0.004, filterType: 'bandpass', filterFreq: f * 1.7, q: 2.2, pan: (Math.random() * 2 - 1) * 0.7 })
    }
    puff(a, o.bus, { t: t + 0.1, dur: 1.1, gain: 0.075 * v, attack: 0.15, hold: 0.3, f0: 420, f1: 1700, q: 1.1 })
    puff(a, o.bus, { t: t + 0.75, dur: 1.1, gain: 0.09 * v, attack: 0.25, f0: 300, f1: 1200, q: 0.8 })
    for (let i = 0; i < 5; i += 1) {
      ping(a, o.bus, { type: 'triangle', f0: 880 + i * 190, f1: 520 + i * 60, t: t + 1.45 + i * 0.1, dur: 0.08, gain: 0.028 * v, attack: 0.004, pan: i % 2 ? 0.5 : -0.5 })
    }
  },

  flip(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const step = clamp(o.step ?? 0, 0, 11)
    const up = step % 2 === 0
    const f = up ? 380 + step * 55 : 1050 - step * 45
    const last = step >= 11
    ping(a, o.bus, { type: 'triangle', f0: Math.max(120, f), f1: up ? f * 1.35 : f * 0.7, t, dur: 0.13, gain: (last ? 0.06 : 0.045) * v, attack: 0.004, pan: up ? -0.35 : 0.35 })
    puff(a, o.bus, { t, dur: 0.16, gain: (last ? 0.085 : 0.055) * v, attack: 0.025, f0: up ? 650 : 2200, f1: up ? 2600 : 700, q: 1, pan: up ? 0.25 : -0.25 })
    if (last) {
      puff(a, o.bus, { t: t + 0.02, dur: 0.65, gain: 0.1 * v, attack: 0.05, filterType: 'highpass', f0: 1800, f1: 4200, q: 0.6 })
      ping(a, o.bus, { type: 'sine', f0: 587.33, f1: 880, t: t + 0.05, dur: 0.6, gain: 0.04 * v, attack: 0.05 })
    }
  },

  ghostBoo(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const syllable = (start, f0, f1, dur, gain, pan) => {
      const osc = a.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(f0, start)
      osc.frequency.exponentialRampToValueAtTime(f1, start + dur)
      const vib = a.createOscillator()
      vib.frequency.value = 5.1
      const vibGain = a.createGain()
      vibGain.gain.value = 7
      vib.connect(vibGain)
      vibGain.connect(osc.detune)
      const env = a.createGain()
      env.gain.setValueAtTime(0.0001, start)
      env.gain.exponentialRampToValueAtTime(gain, start + 0.16)
      env.gain.setValueAtTime(gain, start + dur * 0.62)
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur)
      const f1f = a.createBiquadFilter()
      f1f.type = 'bandpass'
      f1f.Q.value = 3.2
      f1f.frequency.setValueAtTime(420, start)
      f1f.frequency.linearRampToValueAtTime(560, start + 0.25)
      f1f.frequency.linearRampToValueAtTime(360, start + dur)
      const f2f = a.createBiquadFilter()
      f2f.type = 'bandpass'
      f2f.Q.value = 4.4
      f2f.frequency.setValueAtTime(780, start)
      f2f.frequency.linearRampToValueAtTime(980, start + 0.25)
      f2f.frequency.linearRampToValueAtTime(640, start + dur)
      const g1 = a.createGain()
      g1.gain.value = 0.85
      const g2 = a.createGain()
      g2.gain.value = 0.42
      osc.connect(f1f)
      osc.connect(f2f)
      f1f.connect(g1)
      g1.connect(env)
      f2f.connect(g2)
      g2.connect(env)
      route(a, env, o.bus, pan)
      osc.start(start)
      osc.stop(start + dur + 0.05)
      vib.start(start)
      vib.stop(start + dur + 0.05)

      const base = a.createOscillator()
      base.type = 'sine'
      base.frequency.setValueAtTime(f0, start)
      base.frequency.exponentialRampToValueAtTime(f1, start + dur)
      const bg = a.createGain()
      bg.gain.setValueAtTime(0.0001, start)
      bg.gain.exponentialRampToValueAtTime(0.026 * v, start + 0.16)
      bg.gain.setValueAtTime(0.026 * v, start + dur * 0.62)
      bg.gain.exponentialRampToValueAtTime(0.0001, start + dur)
      base.connect(bg)
      route(a, bg, o.bus, pan)
      base.start(start)
      base.stop(start + dur + 0.05)

      puff(a, o.bus, { t: start, dur: dur * 0.9, gain: 0.045 * v, attack: 0.15, hold: dur * 0.25, f0: 820, f1: 520, q: 1.2, pan: pan * 0.5 })
    }
    syllable(t, 196, 142, 1.05, 0.135 * v, -0.18)
    syllable(t + 0.98, 168, 118, 0.68, 0.115 * v, 0.2)
  },

  whisper(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    puff(a, o.bus, { t, dur: 1.5, gain: 0.075 * v, attack: 0.35, hold: 0.3, f0: 480, f1: 1500, q: 1.4, pan: -0.25 })
    puff(a, o.bus, { t: t + 0.2, dur: 1.3, gain: 0.045 * v, attack: 0.4, hold: 0.15, f0: 1100, f1: 600, q: 2.2, pan: 0.3 })
    ping(a, o.bus, { type: 'sine', f0: 330, f1: 280, t: t + 0.15, dur: 1.1, gain: 0.02 * v, attack: 0.3, pan: 0.1 })
  },

  lightning(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    puff(a, o.bus, { t, dur: 0.22, gain: 0.26 * v, attack: 0.004, filterType: 'highpass', f0: 1700, q: 0.6 })
    puff(a, o.bus, { t: t + 0.02, dur: 0.12, gain: 0.14 * v, attack: 0.003, f0: 3200, f1: 1800, q: 0.9, pan: 0.2 })
    ping(a, o.bus, { type: 'sawtooth', f0: 1400, f1: 130, t, dur: 0.14, gain: 0.065 * v, attack: 0.004, filterType: 'bandpass', filterFreq: 1100, q: 1.6 })
    puff(a, o.bus, { t: t + 0.09, dur: 0.07, gain: 0.11 * v, attack: 0.003, filterType: 'highpass', f0: 2600, q: 0.7 })
    puff(a, o.bus, { t: t + 0.1, dur: 2.5, gain: 0.26 * v, attack: 0.14, hold: 0.25, filterType: 'lowpass', f0: 150, f1: 85, q: 0.7, pan: -0.15 })
    puff(a, o.bus, { t: t + 0.36, dur: 2.1, gain: 0.16 * v, attack: 0.3, hold: 0.2, filterType: 'lowpass', f0: 110, f1: 70, q: 0.6, pan: 0.25 })
    ping(a, o.bus, { type: 'sine', f0: 58, f1: 34, t: t + 0.04, dur: 0.75, gain: 0.16 * v, attack: 0.02 })
  },

  handScrape(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    puff(a, o.bus, { t: t + 0.25, dur: 0.7, gain: 0.055 * v, attack: 0.12, hold: 0.15, f0: 2300, f1: 3100, q: 7, pan: 0.45 })
    ping(a, o.bus, { type: 'sawtooth', f0: 720, f1: 920, t: t + 0.3, dur: 0.55, gain: 0.032 * v, attack: 0.15, filterType: 'bandpass', filterFreq: 2600, q: 8, pan: 0.4 })
    ping(a, o.bus, { type: 'sine', f0: 140, f1: 95, t: t + 0.05, dur: 0.22, gain: 0.11 * v, attack: 0.005, pan: 0.35 })
    ping(a, o.bus, { type: 'triangle', f0: 2800, t: t + 0.52, dur: 0.12, gain: 0.02 * v, attack: 0.003, pan: 0.4 })
  },

  catAttack(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const dur = 0.62
    const osc = a.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(480, t)
    osc.frequency.exponentialRampToValueAtTime(960, t + 0.2)
    osc.frequency.exponentialRampToValueAtTime(420, t + dur)
    const bp = a.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 2.6
    bp.frequency.setValueAtTime(1100, t)
    bp.frequency.linearRampToValueAtTime(1700, t + 0.2)
    bp.frequency.linearRampToValueAtTime(760, t + dur)
    const env = a.createGain()
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(0.165 * v, t + 0.045)
    env.gain.setValueAtTime(0.165 * v, t + 0.32)
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(bp)
    bp.connect(env)
    env.connect(o.bus)
    osc.start(t)
    osc.stop(t + dur + 0.05)

    puff(a, o.bus, { t: t + 0.04, dur: 0.85, gain: 0.13 * v, attack: 0.05, hold: 0.2, filterType: 'highpass', f0: 3000, q: 0.7, pan: -0.1 })
    const swipe = (start, pan, f0, f1) => {
      puff(a, o.bus, { t: start, dur: 0.11, gain: 0.15 * v, attack: 0.006, f0, f1, q: 1.4, pan })
      ping(a, o.bus, { type: 'triangle', f0: f0 * 0.5, f1: f1 * 0.6, t: start, dur: 0.1, gain: 0.035 * v, attack: 0.005, pan })
    }
    swipe(t + 0.3, -0.45, 4200, 1300)
    swipe(t + 0.47, 0.35, 5000, 1500)
    swipe(t + 0.64, -0.1, 4600, 1100)
    ping(a, o.bus, { type: 'sawtooth', f0: 720, f1: 250, t: t + 0.82, dur: 0.8, gain: 0.06 * v, attack: 0.06, filterType: 'bandpass', filterFreq: 700, q: 2.4, pan: 0.2 })
    puff(a, o.bus, { t: t + 0.85, dur: 0.9, gain: 0.075 * v, attack: 0.08, f0: 1300, f1: 320, q: 0.9, pan: 0.25 })
    ping(a, o.bus, { type: 'sine', f0: 170, f1: 70, t: t + 0.88, dur: 0.4, gain: 0.1 * v, attack: 0.02 })
  },

  doorOpen(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const osc = a.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(150, t)
    osc.frequency.linearRampToValueAtTime(238, t + 0.42)
    osc.frequency.linearRampToValueAtTime(168, t + 0.95)
    const creakBp = a.createBiquadFilter()
    creakBp.type = 'bandpass'
    creakBp.Q.value = 7
    creakBp.frequency.setValueAtTime(760, t)
    creakBp.frequency.linearRampToValueAtTime(980, t + 0.5)
    creakBp.frequency.linearRampToValueAtTime(640, t + 1)
    const env = a.createGain()
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(0.07 * v, t + 0.18)
    env.gain.setValueAtTime(0.07 * v, t + 0.6)
    env.gain.exponentialRampToValueAtTime(0.0001, t + 1.05)
    osc.connect(creakBp)
    creakBp.connect(env)
    env.connect(o.bus)
    osc.start(t)
    osc.stop(t + 1.1)
    ping(a, o.bus, { type: 'sawtooth', f0: 108, f1: 142, t: t + 0.12, dur: 0.8, gain: 0.045 * v, attack: 0.2, filterType: 'bandpass', filterFreq: 420, q: 5 })
    puff(a, o.bus, { t, dur: 1.2, gain: 0.06 * v, attack: 0.3, hold: 0.2, filterType: 'lowpass', f0: 260, q: 0.7 })
    ping(a, o.bus, { type: 'sine', f0: 96, f1: 42, t: t + 1.02, dur: 0.3, gain: 0.2 * v, attack: 0.006 })
    puff(a, o.bus, { t: t + 1.02, dur: 0.18, gain: 0.09 * v, attack: 0.005, filterType: 'lowpass', f0: 360, q: 0.7 })
    ping(a, o.bus, { type: 'sine', f0: 587.33, t: t + 1.08, dur: 0.9, gain: 0.025 * v, attack: 0.08 })
    ping(a, o.bus, { type: 'sine', f0: 880, t: t + 1.12, dur: 0.9, gain: 0.018 * v, attack: 0.08 })
  },

  reveal(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const notes = [587.33, 698.46, 880, 1046.5, 1174.66]
    notes.forEach((f, i) => {
      ping(a, o.bus, { type: 'triangle', f0: f, t: t + i * 0.085, dur: 1.3, gain: 0.045 * v, attack: 0.006, pan: -0.5 + i * 0.25 })
      ping(a, o.bus, { type: 'sine', f0: f * 2, t: t + i * 0.085 + 0.01, dur: 0.8, gain: 0.014 * v, attack: 0.006, pan: 0.5 - i * 0.25 })
    })
    swell(a, o.bus, { type: 'sine', f0: 146.83, t, dur: 1.8, gain: 0.075 * v, attack: 0.25, release: 0.9 })
    swell(a, o.bus, { type: 'triangle', f0: 220, t, dur: 1.7, gain: 0.035 * v, attack: 0.3, release: 0.8 })
    puff(a, o.bus, { t: t + 0.05, dur: 1.2, gain: 0.05 * v, attack: 0.35, filterType: 'highpass', f0: 2400, f1: 4200, q: 0.6 })
  },

  // --- lantern, window, curtains, books ------------------------------
  lampOn(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    puff(a, o.bus, { t, dur: 0.03, gain: 0.15 * v, attack: 0.002, f0: 2400, q: 2 })
    ping(a, o.bus, { type: 'triangle', f0: 1250, f1: 900, t, dur: 0.035, gain: 0.05 * v, attack: 0.002 })
    ping(a, o.bus, { type: 'triangle', f0: 2900, t: t + 0.045, dur: 0.25, gain: 0.028 * v, attack: 0.003, pan: -0.2 })
    ping(a, o.bus, { type: 'triangle', f0: 3650, t: t + 0.1, dur: 0.22, gain: 0.022 * v, attack: 0.003, pan: 0.25 })
    swell(a, o.bus, { type: 'sine', f0: 130.81, t: t + 0.04, dur: 0.85, gain: 0.085 * v, attack: 0.12, release: 0.55 })
    ping(a, o.bus, { type: 'sine', f0: 523.25, t: t + 0.05, dur: 0.8, gain: 0.045 * v, attack: 0.03 })
    ping(a, o.bus, { type: 'sine', f0: 659.25, t: t + 0.11, dur: 0.75, gain: 0.032 * v, attack: 0.03 })
    ping(a, o.bus, { type: 'sine', f0: 783.99, t: t + 0.17, dur: 0.7, gain: 0.024 * v, attack: 0.03 })
    puff(a, o.bus, { t: t + 0.03, dur: 0.4, gain: 0.035 * v, attack: 0.06, f0: 950, f1: 1800, q: 0.8 })
  },

  lampOff(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    puff(a, o.bus, { t, dur: 0.035, gain: 0.15 * v, attack: 0.002, f0: 1700, q: 2 })
    ping(a, o.bus, { type: 'triangle', f0: 950, f1: 640, t, dur: 0.04, gain: 0.05 * v, attack: 0.002 })
    ping(a, o.bus, { type: 'triangle', f0: 2700, t: t + 0.05, dur: 0.22, gain: 0.024 * v, attack: 0.003, pan: 0.15 })
    ping(a, o.bus, { type: 'triangle', f0: 3300, t: t + 0.1, dur: 0.18, gain: 0.018 * v, attack: 0.003, pan: -0.2 })
    ping(a, o.bus, { type: 'sine', f0: 340, f1: 140, t: t + 0.03, dur: 0.32, gain: 0.08 * v, attack: 0.01 })
    ping(a, o.bus, { type: 'sine', f0: 520, f1: 250, t: t + 0.04, dur: 0.34, gain: 0.032 * v, attack: 0.015 })
    puff(a, o.bus, { t: t + 0.02, dur: 0.3, gain: 0.05 * v, attack: 0.02, filterType: 'lowpass', f0: 520, q: 0.6 })
  },

  windowOpen(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    puff(a, o.bus, { t, dur: 0.035, gain: 0.13 * v, attack: 0.003, f0: 1900, q: 2.2 })
    ping(a, o.bus, { type: 'triangle', f0: 840, f1: 620, t, dur: 0.045, gain: 0.05 * v, attack: 0.003 })
    ping(a, o.bus, { type: 'sawtooth', f0: 135, f1: 225, t: t + 0.05, dur: 0.7, gain: 0.05 * v, attack: 0.16, filterType: 'bandpass', filterFreq: 680, q: 6.5 })
    ping(a, o.bus, { type: 'sawtooth', f0: 270, f1: 430, t: t + 0.1, dur: 0.55, gain: 0.02 * v, attack: 0.16, filterType: 'bandpass', filterFreq: 1250, q: 7 })
    puff(a, o.bus, { t: t + 0.08, dur: 1.05, gain: 0.065 * v, attack: 0.25, hold: 0.15, f0: 520, f1: 980, q: 0.9 })
    puff(a, o.bus, { t: t + 0.2, dur: 0.85, gain: 0.03 * v, attack: 0.25, f0: 1500, f1: 2300, q: 0.7, pan: 0.2 })
  },

  windowClose(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    ping(a, o.bus, { type: 'sawtooth', f0: 215, f1: 125, t, dur: 0.45, gain: 0.05 * v, attack: 0.1, filterType: 'bandpass', filterFreq: 560, q: 6 })
    puff(a, o.bus, { t, dur: 0.5, gain: 0.04 * v, attack: 0.06, f0: 900, f1: 420, q: 0.8 })
    ping(a, o.bus, { type: 'sine', f0: 112, f1: 50, t: t + 0.4, dur: 0.26, gain: 0.2 * v, attack: 0.005 })
    puff(a, o.bus, { t: t + 0.4, dur: 0.14, gain: 0.1 * v, attack: 0.004, filterType: 'lowpass', f0: 320, q: 0.7 })
    puff(a, o.bus, { t: t + 0.46, dur: 0.03, gain: 0.11 * v, attack: 0.002, f0: 2300, q: 2.5 })
    ping(a, o.bus, { type: 'triangle', f0: 980, f1: 760, t: t + 0.46, dur: 0.04, gain: 0.04 * v, attack: 0.002 })
  },

  curtainSwish(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const pan = o.pan ?? 0
    puff(a, o.bus, { t, dur: 0.5, gain: 0.05 * v, attack: 0.12, hold: 0.08, f0: 620, f1: 1500, q: 0.7, pan })
    puff(a, o.bus, { t: t + 0.1, dur: 0.5, gain: 0.028 * v, attack: 0.15, f0: 1300, f1: 520, q: 1.1, pan })
  },

  bookWhoosh(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    puff(a, o.bus, { t, dur: 0.36, gain: 0.05 * v, attack: 0.06, f0: 480, f1: 1350, q: 1, pan: o.pan ?? 0 })
  },

  bookDrop(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const pan = o.pan ?? 0
    ping(a, o.bus, { type: 'sine', f0: 128, f1: 46, t, dur: 0.24, gain: 0.26 * v, attack: 0.004, pan })
    puff(a, o.bus, { t, dur: 0.14, gain: 0.16 * v, attack: 0.004, filterType: 'lowpass', f0: 250, q: 0.7, pan })
    puff(a, o.bus, { t: t + 0.008, dur: 0.13, gain: 0.085 * v, attack: 0.005, f0: 1500, f1: 900, q: 0.8, pan })
    puff(a, o.bus, { t: t + 0.085, dur: 0.1, gain: 0.04 * v, attack: 0.01, f0: 950, f1: 650, q: 0.9, pan })
  },

  // --- treats --------------------------------------------------------
  treatDrop(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    ping(a, o.bus, { type: 'sine', f0: 560, f1: 820, t, dur: 0.1, gain: 0.085 * v, attack: 0.004 })
    ping(a, o.bus, { type: 'triangle', f0: 1320, t: t + 0.035, dur: 0.18, gain: 0.026 * v, attack: 0.003, pan: 0.2 })
  },

  catMunch(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    for (let i = 0; i < 4; i += 1) {
      const start = t + i * 0.13 + Math.random() * 0.02
      const pan = i % 2 ? 0.2 : -0.2
      puff(a, o.bus, { t: start, dur: 0.07, gain: (0.06 + Math.random() * 0.025) * v, attack: 0.004, f0: 1100 + Math.random() * 600, f1: 700, q: 1.1, pan })
      ping(a, o.bus, { type: 'triangle', f0: 260 + Math.random() * 140, t: start, dur: 0.04, gain: 0.025 * v, attack: 0.003, pan })
    }
    ping(a, o.bus, { type: 'triangle', f0: 470, f1: 640, t: t + 0.58, dur: 0.22, gain: 0.05 * v, attack: 0.03 })
    ping(a, o.bus, { type: 'sine', f0: 880, t: t + 0.68, dur: 0.45, gain: 0.03 * v, attack: 0.01 })
    ping(a, o.bus, { type: 'sine', f0: 1318.5, t: t + 0.76, dur: 0.45, gain: 0.02 * v, attack: 0.01 })
  },
}

/* ------------------------------------------------------------------ */
/*  Castle ambience (very light, looping)                              */
/* ------------------------------------------------------------------ */

const BEAT = 0.75
const BAR_DUR = BEAT * 4
const MUSIC_BARS = [
  {
    bass: [73.42, 146.83],
    pad: [220.0, 293.66, 349.23, 440.0],
    melody: [
      [0, 440.0],
      [0.75, 349.23],
      [1.5, 293.66],
      [2.25, 392.0],
      [2.8, 440.0],
    ],
    bell: 587.33,
  },
  {
    bass: [116.54, 174.61],
    pad: [174.61, 233.08, 293.66, 349.23],
    melody: [
      [0, 466.16],
      [0.75, 440.0],
      [1.5, 349.23],
      [2.25, 293.66],
      [2.8, 349.23],
    ],
    bell: 698.46,
  },
  {
    bass: [98.0, 146.83],
    pad: [196.0, 233.08, 293.66, 392.0],
    melody: [
      [0, 392.0],
      [0.75, 466.16],
      [1.5, 440.0],
      [2.25, 392.0],
      [2.8, 293.66],
    ],
    bell: 783.99,
  },
  {
    bass: [130.81, 196.0],
    pad: [196.0, 261.63, 329.63, 392.0],
    melody: [
      [0, 329.63],
      [0.75, 392.0],
      [1.5, 523.25],
      [2.25, 440.0],
      [2.8, 392.0],
    ],
    bell: 659.25,
  },
]

const scheduleMusicBar = (state, barIndex, at) => {
  const a = ctx
  const bar = MUSIC_BARS[barIndex % MUSIC_BARS.length]
  const bus = state.bus

  // warm organ-like pad, overlapping gently into the next bar
  bar.pad.forEach((freq, i) => {
    const pan = [-0.3, 0.22, -0.16, 0.3][i]
    swell(a, bus, { type: 'triangle', f0: freq, t: at, dur: 3.9, gain: 0.018, attack: 1.1, release: 1.7, pan, detune: -4, filterType: 'lowpass', filterFreq: 900, q: 0.4 })
    swell(a, bus, { type: 'sine', f0: freq, t: at, dur: 3.9, gain: 0.013, attack: 1.3, release: 1.8, pan: -pan, detune: 4 })
  })

  // low root + sub sustain
  swell(a, bus, { type: 'sine', f0: bar.bass[0], t: at, dur: 3.5, gain: 0.05, attack: 0.7, release: 1.5 })
  swell(a, bus, { type: 'triangle', f0: bar.bass[1], t: at, dur: 3.4, gain: 0.022, attack: 0.9, release: 1.5, filterType: 'lowpass', filterFreq: 500, q: 0.4 })

  // sparse lute/harp-like melody with a hall echo
  bar.melody.forEach(([beat, freq], i) => {
    const t = at + beat * BEAT
    const pan = i % 2 === 0 ? -0.24 : 0.24
    ping(a, bus, { type: 'triangle', f0: freq, t, dur: 1.55, gain: 0.052, attack: 0.008, pan, filterType: 'lowpass', filterFreq: 2200, q: 0.5 })
    ping(a, bus, { type: 'sine', f0: freq * 2, t: t + 0.006, dur: 0.7, gain: 0.012, attack: 0.006, pan: -pan })
  })

  // one very soft distant bell at the top of the bar
  ping(a, bus, { type: 'sine', f0: bar.bell, t: at + 0.02, dur: 2.6, gain: 0.018, attack: 0.02, pan: 0.18 })
}

const scheduleMusic = () => {
  const state = music
  if (!state || !ctx) return
  const now = ctx.currentTime
  if (state.nextTime < now - 0.06) state.nextTime = now + 0.1
  const horizon = now + 1.5
  while (state.nextTime < horizon) {
    scheduleMusicBar(state, state.bar, state.nextTime)
    state.nextTime += BAR_DUR
    state.bar += 1
  }
}

const startMusic = () => {
  if (!enabled || !ctx || !master || music) return
  const run = ++musicRun
  const now = ctx.currentTime
  const bus = ctx.createGain()
  bus.gain.setValueAtTime(0.0001, now)
  bus.gain.exponentialRampToValueAtTime(0.62, now + 2.4)
  bus.connect(master)

  const send = ctx.createGain()
  send.gain.value = 0.38
  bus.connect(send)
  send.connect(hallConvolver)

  // faint stone-hall air / distant wind bed
  const wind = ctx.createBufferSource()
  wind.buffer = getNoise()
  wind.loop = true
  const windFilter = ctx.createBiquadFilter()
  windFilter.type = 'bandpass'
  windFilter.frequency.value = 430
  windFilter.Q.value = 0.55
  const windGain = ctx.createGain()
  windGain.gain.value = 0.016
  const windLfo = ctx.createOscillator()
  windLfo.frequency.value = 0.07
  const windLfoGain = ctx.createGain()
  windLfoGain.gain.value = 0.008
  windLfo.connect(windLfoGain)
  windLfoGain.connect(windGain.gain)
  wind.connect(windFilter)
  windFilter.connect(windGain)
  windGain.connect(bus)
  wind.start(now)
  windLfo.start(now)

  const state = { run, bus, wind, windLfo, timer: 0, nextTime: now + 0.28, bar: 0 }
  music = state
  scheduleMusic()
  state.timer = setInterval(() => {
    if (run !== musicRun) return
    scheduleMusic()
  }, 520)
}

const stopMusic = () => {
  const state = music
  if (!state || !ctx) return
  music = null
  musicRun += 1
  clearInterval(state.timer)
  const now = ctx.currentTime
  try {
    state.bus.gain.cancelScheduledValues(now)
    state.bus.gain.setValueAtTime(Math.max(0.0001, state.bus.gain.value), now)
    state.bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.35)
    state.wind.stop(now + 0.4)
    state.windLfo.stop(now + 0.4)
  } catch {
    /* nodes already finished */
  }
  setTimeout(() => {
    try {
      state.bus.disconnect()
    } catch {
      /* already gone */
    }
  }, 4500)
}

/* ------------------------------------------------------------------ */
/*  Public API                                                         */
/* ------------------------------------------------------------------ */

const notify = () => {
  subscribers.forEach((callback) => {
    try {
      callback()
    } catch {
      /* subscriber errors stay isolated */
    }
  })
}

export const subscribeSound = (callback) => {
  subscribers.add(callback)
  return () => subscribers.delete(callback)
}

export const getSoundEnabled = () => enabled

export const unlockAudio = () => {
  if (!enabled) return
  if (!ctx) ensureContext()
  if (!ctx) return
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
    ctx.resume().catch(() => {})
  }
  startMusic()
}

export const installSoundUnlock = () => {
  if (typeof window === 'undefined') return () => {}
  const onGesture = (event) => {
    // The toggle handles its own unmute explicitly; letting the global unlock
    // run first would start music for a moment while the user is muting.
    const target = event?.target
    if (target instanceof Element && target.closest('.sound-toggle')) return
    unlockAudio()
  }
  const events = ['pointerdown', 'keydown', 'touchstart']
  events.forEach((name) => window.addEventListener(name, onGesture, { capture: true, passive: true }))
  return () => {
    events.forEach((name) => window.removeEventListener(name, onGesture, { capture: true }))
  }
}

export const setSoundEnabled = (next) => {
  const value = Boolean(next)
  if (enabled === value) return enabled
  enabled = value
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? '0' : '1')
  } catch {
    /* private mode */
  }
  if (enabled) {
    if (!ctx) ensureContext()
    if (ctx) {
      const now = ctx.currentTime
      try {
        master.gain.cancelScheduledValues(now)
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now)
        master.gain.exponentialRampToValueAtTime(0.9, now + 0.16)
      } catch {
        master.gain.value = 0.9
      }
    }
    unlockAudio()
  } else {
    stopMusic()
    if (ctx) {
      const now = ctx.currentTime
      try {
        master.gain.cancelScheduledValues(now)
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now)
        master.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
      } catch {
        master.gain.value = 0.0001
      }
      setTimeout(() => {
        if (!enabled && ctx && ctx.state === 'running') ctx.suspend().catch(() => {})
      }, 320)
    }
  }
  notify()
  return enabled
}

export const toggleSound = () => setSoundEnabled(!enabled)

export const playSfx = (name, options = {}) => {
  if (!enabled) return false
  const effect = SFX[name]
  if (!effect || !ctx || !sfxBus) return false
  // React StrictMode re-runs mount effects in development; don't flam the
  // same cue twice when a component remounts within a few frames.
  const nowMs = performance.now()
  if (nowMs - (stats.lastAt.get(name) ?? -Infinity) < 60) return false
  stats.lastAt.set(name, nowMs)
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {})
  const start = ctx.currentTime + 0.004 + (options.delay || 0)
  try {
    effect(ctx, { ...options, t: start, bus: sfxBus })
  } catch {
    return false
  }
  stats.sfxCount += 1
  stats.lastSfx = name
  stats.recent.push({ name, at: Math.round(performance.now()) })
  if (stats.recent.length > 80) stats.recent.shift()
  return true
}

export const getSoundDebugState = () => ({
  enabled,
  contextState: ctx?.state ?? 'none',
  musicPlaying: Boolean(music),
  sfxCount: stats.sfxCount,
  lastSfx: stats.lastSfx,
  recent: stats.recent.slice(),
})

if (typeof window !== 'undefined') {
  window.__saSound = { getState: getSoundDebugState, playSfx, unlockAudio, setSoundEnabled, toggleSound }
}
