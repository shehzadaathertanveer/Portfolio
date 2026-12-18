// Procedural sound engine for the Night Keep. Every sound effect and the
// castle theme are synthesised with the Web Audio API, so the site ships zero
// audio downloads. Browsers only allow audio after a gesture, so the engine
// stays dormant until the first pointer/key input. The main theme begins only
// once the visitor has passed through the door and reached the portfolio.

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
let themeDesired = false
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
const mtof = (midi) => 440 * 2 ** ((midi - 69) / 12)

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
  // A stone hall: a few early reflections, then a smooth dark tail. Kept
  // fairly short so the convolution stays cheap on the audio thread.
  const seconds = 1.9
  const length = Math.max(1, Math.floor(audio.sampleRate * seconds))
  const buffer = audio.createBuffer(2, length, audio.sampleRate)
  const reflections = [0.018, 0.043, 0.077, 0.121, 0.176, 0.251]
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel)
    for (let i = 0; i < length; i += 1) {
      const progress = i / length
      const decay = (1 - progress) ** 2.8
      data[i] = (Math.random() * 2 - 1) * decay * 0.72
    }
    reflections.forEach((offset, index) => {
      const at = Math.floor((offset + channel * 0.006) * audio.sampleRate)
      if (at < length) data[at] += (index % 2 ? -1 : 1) * (0.42 - index * 0.05)
    })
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
  limiter.threshold.value = -13
  limiter.knee.value = 18
  limiter.ratio.value = 3.6
  limiter.attack.value = 0.004
  limiter.release.value = 0.24
  master.connect(limiter)
  limiter.connect(ctx.destination)

  sfxBus = ctx.createGain()
  sfxBus.gain.value = 1
  sfxBus.connect(master)

  hallConvolver = ctx.createConvolver()
  hallConvolver.buffer = buildImpulse(ctx)
  const hallReturn = ctx.createGain()
  hallReturn.gain.value = 0.34
  hallConvolver.connect(hallReturn)
  hallReturn.connect(master)

  const sfxSpace = ctx.createGain()
  sfxSpace.gain.value = 0.13
  sfxBus.connect(sfxSpace)
  sfxSpace.connect(hallConvolver)

  return ctx
}

/* ------------------------------------------------------------------ */
/*  Synthesis primitives                                               */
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
    hold = 0,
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
  const holdEnd = Math.min(t + dur - r, t + a + hold)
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
    playbackRate = 1,
  },
) => {
  const src = audio.createBufferSource()
  src.buffer = getNoise()
  src.loop = true
  src.playbackRate.value = playbackRate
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

// A plucked string: a handful of decaying partials plus a tiny pick transient.
const pluck = (audio, dest, { freq, t, gain = 0.05, dur = 1.6, pan = 0, bright = 1 }) => {
  const partials = [
    [1, 1, 1],
    [2, 0.42, 0.74],
    [3, 0.24, 0.56],
    [4, 0.13, 0.42],
    [5, 0.075, 0.32],
    [6, 0.045, 0.25],
  ]
  partials.forEach(([mult, amp, decay], i) => {
    ping(audio, dest, {
      type: i === 0 ? 'triangle' : 'sine',
      f0: freq * mult,
      t: t + i * 0.0025,
      dur: Math.max(0.14, dur * decay),
      gain: gain * amp * (i > 2 ? bright : 1),
      attack: 0.004,
      pan: pan + (i % 2 ? 0.045 : -0.045),
    })
  })
  puff(audio, dest, {
    t,
    dur: 0.022,
    gain: gain * 0.38,
    attack: 0.001,
    filterType: 'bandpass',
    f0: clamp(freq * 6, 500, 6800),
    q: 1.3,
    pan,
  })
}

// Inharmonic bell / chime partials for distant tower bells and magical sparkle.
const bell = (audio, dest, { freq, t, gain = 0.03, dur = 2.6, pan = 0 }) => {
  const partials = [
    [1, 1, 1],
    [2.02, 0.32, 0.72],
    [2.76, 0.2, 0.5],
    [4.07, 0.11, 0.36],
    [5.43, 0.065, 0.26],
    [8.21, 0.035, 0.18],
  ]
  partials.forEach(([mult, amp, decay], i) => {
    ping(audio, dest, {
      type: 'sine',
      f0: freq * mult,
      t: t + i * 0.004,
      dur: dur * decay,
      gain: gain * amp,
      attack: i === 0 ? 0.008 : 0.004,
      pan: pan + (i % 2 ? 0.12 : -0.12),
    })
  })
}

// A soft low thump used for body impacts, doors and the distant drum.
const thump = (audio, dest, { t, f0 = 150, f1 = 45, dur = 0.3, gain = 0.3, pan = 0, type = 'sine' }) => {
  ping(audio, dest, { type, f0, f1, t, dur, gain, attack: 0.004, pan })
}

// Formant voice: a buzzy glottal source pushed through moving vocal-tract
// resonances, with optional breath noise, vibrato, flutter and jitter. Powers
// the cat vocalisations, the ghost and the ghostly moans.
const voice = (
  audio,
  dest,
  {
    t,
    dur,
    pitch,
    formants = [],
    gain = 0.1,
    attack = 0.03,
    hold = 0,
    pan = 0,
    vibrato = 0,
    vibratoRate = 5.2,
    jitter = 0,
    breath = 0,
    breathFreq = 1100,
    breathQ = 1,
    type = 'sawtooth',
    body = 0.24,
    flutter = 0,
    flutterRate = 24,
    flutterDepth = 0.45,
    sub = 0,
  },
) => {
  const first = pitch?.[0]?.[1] ?? 220
  const osc = audio.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(Math.max(1, first), t)
  pitch?.slice(1).forEach(([dt, freq]) => {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freq), t + Math.max(0.002, dt))
  })

  const mix = audio.createGain()
  mix.gain.value = 1

  if (vibrato) {
    const lfo = audio.createOscillator()
    lfo.frequency.value = vibratoRate
    const lg = audio.createGain()
    lg.gain.value = vibrato
    lfo.connect(lg)
    lg.connect(osc.detune)
    lfo.start(t)
    lfo.stop(t + dur + 0.06)
  }
  if (jitter) {
    const lfo = audio.createOscillator()
    lfo.type = 'triangle'
    lfo.frequency.value = 17
    const lg = audio.createGain()
    lg.gain.value = jitter
    lfo.connect(lg)
    lg.connect(osc.detune)
    lfo.start(t)
    lfo.stop(t + dur + 0.06)
  }

  if (body > 0) {
    const lp = audio.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 680
    lp.Q.value = 0.6
    const bg = audio.createGain()
    bg.gain.value = body
    osc.connect(lp)
    lp.connect(bg)
    bg.connect(mix)
  }

  formants.forEach((fm) => {
    const path = fm.path?.length
      ? fm.path
      : [
          [0, fm.f ?? 800],
          [1, fm.f1 ?? fm.f ?? 800],
        ]
    const bp = audio.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = fm.q ?? 5
    bp.frequency.setValueAtTime(Math.max(40, path[0][1]), t)
    path.slice(1).forEach(([frac, freq]) => {
      bp.frequency.exponentialRampToValueAtTime(Math.max(40, freq), t + Math.max(0.002, dur * frac))
    })
    const fg = audio.createGain()
    fg.gain.value = fm.g ?? 1
    osc.connect(bp)
    bp.connect(fg)
    fg.connect(mix)
  })

  if (sub > 0) {
    const s = audio.createOscillator()
    s.type = 'sine'
    s.frequency.setValueAtTime(Math.max(1, first * 0.5), t)
    pitch?.slice(1).forEach(([dt, freq]) => {
      s.frequency.exponentialRampToValueAtTime(Math.max(1, freq * 0.5), t + Math.max(0.002, dt))
    })
    const sg = audio.createGain()
    sg.gain.value = sub
    s.connect(sg)
    sg.connect(mix)
    s.start(t)
    s.stop(t + dur + 0.06)
  }

  if (breath > 0) {
    const src = audio.createBufferSource()
    src.buffer = getNoise()
    src.loop = true
    const bp = audio.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = breathFreq
    bp.Q.value = breathQ
    const bg = audio.createGain()
    bg.gain.value = breath
    src.connect(bp)
    bp.connect(bg)
    bg.connect(mix)
    src.start(t)
    src.stop(t + dur + 0.08)
  }

  const env = audio.createGain()
  const peak = Math.max(0.0002, gain)
  const at = Math.min(attack, dur * 0.6)
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(peak, t + at)
  if (hold > 0) {
    const holdEnd = Math.min(t + at + hold, t + dur - 0.025)
    if (holdEnd > t + at + 0.004) env.gain.setValueAtTime(peak, holdEnd)
  }
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  mix.connect(env)

  let tail = env
  if (flutter > 0) {
    const tr = audio.createGain()
    const depth = clamp(flutterDepth, 0, 0.95)
    tr.gain.value = 1 - depth * 0.5
    const lfo = audio.createOscillator()
    lfo.type = 'sine'
    lfo.frequency.value = flutterRate
    const lg = audio.createGain()
    lg.gain.value = depth * 0.5
    lfo.connect(lg)
    lg.connect(tr.gain)
    lfo.start(t)
    lfo.stop(t + dur + 0.06)
    env.connect(tr)
    tail = tr
  }

  route(audio, tail, dest, pan)
  osc.start(t)
  osc.stop(t + dur + 0.06)
}

// Stick-slip creak: a low sawtooth dragged through a narrow resonance. Used
// for the window casements, the heavy door and the scraping hand.
const creak = (
  audio,
  dest,
  {
    t,
    dur,
    pitch,
    res,
    resTo = res,
    q = 11,
    gain = 0.07,
    pan = 0,
    flutter = 14,
    flutterDepth = 0.35,
    type = 'sawtooth',
    resCurve = 'exp',
  },
) => {
  const osc = audio.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(Math.max(10, pitch[0][1]), t)
  pitch.slice(1).forEach(([dt, f]) => {
    osc.frequency.linearRampToValueAtTime(Math.max(10, f), t + dt)
  })
  const bp = audio.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = q
  bp.frequency.setValueAtTime(res, t)
  if (resTo !== res) {
    if (resCurve === 'exp') bp.frequency.exponentialRampToValueAtTime(resTo, t + dur)
    else bp.frequency.linearRampToValueAtTime(resTo, t + dur)
  }
  const env = audio.createGain()
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.14, dur * 0.25))
  env.gain.setValueAtTime(gain, t + dur * 0.72)
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  const tr = audio.createGain()
  tr.gain.value = 1 - flutterDepth * 0.5
  const lfo = audio.createOscillator()
  lfo.type = 'triangle'
  lfo.frequency.value = flutter
  const lg = audio.createGain()
  lg.gain.value = flutterDepth * 0.5
  lfo.connect(lg)
  lg.connect(tr.gain)
  osc.connect(bp)
  bp.connect(env)
  env.connect(tr)
  route(audio, tr, dest, pan)
  osc.start(t)
  osc.stop(t + dur + 0.05)
  lfo.start(t)
  lfo.stop(t + dur + 0.05)
}

/* ------------------------------------------------------------------ */
/*  Sound effects — Luna's wake-up and the glass break                 */
/* ------------------------------------------------------------------ */

const SFX = {
  stir(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Soft sleeping breath, a sleepy purr, and a tiny questioning "mm".
    voice(a, o.bus, {
      t,
      dur: 0.72,
      pitch: [[0, 46], [0.4, 54], [0.72, 48]],
      formants: [{ f: 280, q: 2, g: 0.4 }],
      gain: 0.07 * v,
      attack: 0.16,
      hold: 0.25,
      release: 0.25,
      body: 1,
      flutter: 0.85,
      flutterRate: 21,
      flutterDepth: 0.8,
      pan: -0.08,
    })
    puff(a, o.bus, { t: t + 0.04, dur: 0.62, gain: 0.04 * v, attack: 0.18, hold: 0.12, f0: 420, f1: 760, q: 0.8, pan: -0.05 })
    voice(a, o.bus, {
      t: t + 0.38,
      dur: 0.34,
      pitch: [[0, 245], [0.12, 315], [0.34, 268]],
      formants: [{ path: [[0, 560], [0.4, 760], [1, 520]], q: 5, g: 0.75 }, { f: 1650, q: 6, g: 0.35 }],
      gain: 0.035 * v,
      attack: 0.05,
      hold: 0.08,
      release: 0.16,
      breath: 0.08,
      breathFreq: 1400,
      vibrato: 12,
      pan: -0.05,
    })
    puff(a, o.bus, { t: t + 0.02, dur: 0.78, gain: 0.018 * v, attack: 0.22, f0: 2600, q: 0.6 })
  },

  yawn(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const dur = 1.62
    // Long open-mouthed yawn: the pitch arches up then falls, formants open
    // wide and close again, with a breathy exhale and a small closing "mew".
    voice(a, o.bus, {
      t,
      dur,
      pitch: [[0, 225], [0.22, 280], [0.55, 455], [0.95, 390], [1.3, 255], [1.62, 190]],
      formants: [
        { path: [[0, 520], [0.25, 760], [0.48, 1080], [0.78, 820], [1, 430]], q: 4.4, g: 0.95 },
        { path: [[0, 1300], [0.28, 1750], [0.5, 2250], [0.8, 1500], [1, 880]], q: 5.5, g: 0.55 },
        { path: [[0, 2500], [0.4, 3300], [1, 2150]], q: 6, g: 0.22 },
      ],
      gain: 0.17 * v,
      attack: 0.3,
      hold: 0.42,
      release: 0.55,
      vibrato: 20,
      vibratoRate: 5.4,
      jitter: 10,
      breath: 0.085,
      breathFreq: 1150,
      breathQ: 0.8,
      body: 0.32,
      sub: 0.25,
      pan: -0.04,
    })
    puff(a, o.bus, { t: t + 0.12, dur: 1.35, gain: 0.055 * v, attack: 0.38, hold: 0.18, f0: 760, f1: 430, q: 0.8 })
    puff(a, o.bus, { t: t + 0.35, dur: 0.9, gain: 0.017 * v, attack: 0.3, f0: 2800, f1: 1800, q: 0.6, pan: 0.2 })
    // content little closing chirp
    voice(a, o.bus, {
      t: t + 1.34,
      dur: 0.3,
      pitch: [[0, 470], [0.09, 650], [0.22, 590], [0.3, 450]],
      formants: [{ path: [[0, 780], [0.5, 1150], [1, 700]], q: 5, g: 0.8 }, { f: 2050, q: 6, g: 0.36 }],
      gain: 0.052 * v,
      attack: 0.035,
      hold: 0.08,
      release: 0.13,
      vibrato: 15,
      pan: 0.08,
    })
  },

  mrrp(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // A rolled, trilling greeting: rapid lip flutter carries the pitch up.
    voice(a, o.bus, {
      t,
      dur: 0.36,
      pitch: [[0, 350], [0.08, 520], [0.16, 640], [0.26, 590], [0.36, 470]],
      formants: [
        { path: [[0, 520], [0.3, 860], [0.7, 1020], [1, 700]], q: 5.5, g: 0.95 },
        { path: [[0, 1500], [0.3, 2150], [0.75, 2420], [1, 1850]], q: 6.5, g: 0.55 },
        { f: 3150, q: 7, g: 0.18 },
      ],
      gain: 0.125 * v,
      attack: 0.025,
      hold: 0.17,
      release: 0.13,
      vibrato: 22,
      vibratoRate: 7.5,
      flutter: 0.8,
      flutterRate: 27,
      flutterDepth: 0.78,
      breath: 0.045,
      breathFreq: 1900,
      body: 0.2,
      pan: -0.06,
    })
    voice(a, o.bus, {
      t: t + 0.02,
      dur: 0.2,
      pitch: [[0, 175], [0.1, 255], [0.2, 230]],
      formants: [{ f: 480, q: 4, g: 0.65 }, { f: 1050, q: 5, g: 0.32 }],
      gain: 0.035 * v,
      attack: 0.02,
      hold: 0.06,
      release: 0.08,
      flutter: 0.7,
      flutterRate: 27,
      body: 0.3,
    })
  },

  angry(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // An escalating warning hiss with a throaty growl underneath.
    puff(a, o.bus, { t, dur: 1.08, gain: 0.24 * v, attack: 0.045, hold: 0.3, filterType: 'highpass', f0: 2500, q: 0.65, pan: -0.08 })
    puff(a, o.bus, { t: t + 0.06, dur: 0.82, gain: 0.16 * v, attack: 0.08, hold: 0.2, f0: 5200, f1: 4300, q: 0.9, pan: 0.14 })
    for (let i = 0; i < 5; i += 1) {
      puff(a, o.bus, { t: t + 0.08 + i * 0.14, dur: 0.1, gain: 0.1 * v, attack: 0.006, filterType: 'highpass', f0: 3900 + i * 250, q: 0.8, pan: i % 2 ? 0.25 : -0.25 })
    }
    voice(a, o.bus, {
      t: t + 0.03,
      dur: 1.05,
      pitch: [[0, 86], [0.28, 78], [0.65, 68], [1.05, 58]],
      formants: [
        { path: [[0, 360], [0.4, 460], [1, 320]], q: 3.6, g: 0.9 },
        { path: [[0, 900], [0.4, 1120], [1, 760]], q: 4.4, g: 0.6 },
        { f: 2300, q: 5, g: 0.2 },
      ],
      gain: 0.15 * v,
      attack: 0.09,
      hold: 0.36,
      release: 0.45,
      vibrato: 18,
      jitter: 24,
      flutter: 0.75,
      flutterRate: 29,
      flutterDepth: 0.62,
      breath: 0.12,
      breathFreq: 850,
      body: 0.5,
      sub: 0.5,
    })
    puff(a, o.bus, { t, dur: 0.22, gain: 0.07 * v, attack: 0.004, filterType: 'highpass', f0: 6000, q: 0.7, pan: 0.3 })
    // short spitting crackle at the end
    for (let i = 0; i < 3; i += 1) {
      puff(a, o.bus, { t: t + 0.82 + i * 0.07, dur: 0.06, gain: 0.13 * v, attack: 0.002, filterType: 'highpass', f0: 4200 - i * 350, q: 0.8, pan: 0.2 - i * 0.15 })
    }
  },

  leap(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Claws pushing off, cloth and air rushing past, a small determined huff.
    puff(a, o.bus, { t, dur: 0.48, gain: 0.18 * v, attack: 0.085, f0: 320, f1: 2600, q: 1.1, pan: -0.28 })
    puff(a, o.bus, { t: t + 0.05, dur: 0.38, gain: 0.09 * v, attack: 0.07, f0: 900, f1: 3600, q: 0.8, pan: -0.1 })
    puff(a, o.bus, { t: t + 0.02, dur: 0.3, gain: 0.035 * v, attack: 0.04, hold: 0.1, f0: 2400, f1: 1200, q: 0.8, pan: 0.25 })
    thump(a, o.bus, { t, f0: 145, f1: 64, dur: 0.2, gain: 0.16 * v })
    for (let i = 0; i < 3; i += 1) {
      ping(a, o.bus, { type: 'triangle', f0: 2200 + i * 340, f1: 1300, t: t + i * 0.025, dur: 0.03, gain: 0.026 * v, attack: 0.002, pan: -0.3 + i * 0.25 })
    }
    voice(a, o.bus, {
      t: t + 0.04,
      dur: 0.3,
      pitch: [[0, 290], [0.1, 470], [0.3, 260]],
      formants: [{ path: [[0, 620], [0.5, 980], [1, 600]], q: 4.5, g: 0.8 }, { f: 1800, q: 5, g: 0.35 }],
      gain: 0.055 * v,
      attack: 0.03,
      hold: 0.09,
      release: 0.13,
      breath: 0.08,
      breathFreq: 1700,
    })
  },

  impact(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Cat body hitting glass: heavy dull thud, frame knock, then the first
    // sharp crack and stress ticks racing across the pane.
    thump(a, o.bus, { t, f0: 190, f1: 44, dur: 0.34, gain: 0.58 * v })
    puff(a, o.bus, { t, dur: 0.24, gain: 0.34 * v, attack: 0.004, filterType: 'lowpass', f0: 460, f1: 160, q: 0.7 })
    ping(a, o.bus, { type: 'triangle', f0: 165, f1: 112, t: t + 0.012, dur: 0.13, gain: 0.16 * v, attack: 0.002, pan: -0.12 })
    puff(a, o.bus, { t: t + 0.015, dur: 0.15, gain: 0.11 * v, attack: 0.003, f0: 720, f1: 420, q: 1.6, pan: -0.12 })
    // glass crack transient
    puff(a, o.bus, { t: t + 0.008, dur: 0.07, gain: 0.3 * v, attack: 0.0015, filterType: 'highpass', f0: 3000, q: 0.6, pan: 0.15 })
    puff(a, o.bus, { t: t + 0.01, dur: 0.12, gain: 0.16 * v, attack: 0.003, f0: 2300, f1: 1300, q: 1.4 })
    ping(a, o.bus, { type: 'triangle', f0: 3600, f1: 3450, t: t + 0.01, dur: 0.14, gain: 0.09 * v, attack: 0.001, pan: 0.12 })
    ping(a, o.bus, { type: 'sine', f0: 5200, t: t + 0.018, dur: 0.2, gain: 0.055 * v, attack: 0.001, pan: -0.18 })
    // branching cracks
    let delay = 0.055
    for (let i = 0; i < 8; i += 1) {
      const f = 2900 + Math.random() * 4600
      const pan = (Math.random() * 2 - 1) * 0.8
      ping(a, o.bus, { type: i % 2 ? 'triangle' : 'sine', f0: f, f1: f * (0.97 + Math.random() * 0.06), t: t + delay, dur: 0.035 + Math.random() * 0.04, gain: (0.04 + Math.random() * 0.05) * v, attack: 0.0015, pan })
      puff(a, o.bus, { t: t + delay, dur: 0.045, gain: 0.06 * v, attack: 0.0015, filterType: 'highpass', f0: 4800, q: 0.7, pan })
      delay += 0.045 + Math.random() * 0.06
    }
    // a few loose fragments dropping in the frame
    for (let i = 0; i < 4; i += 1) {
      ping(a, o.bus, { type: 'sine', f0: 1700 + Math.random() * 1400, t: t + 0.38 + i * 0.12 + Math.random() * 0.05, dur: 0.16, gain: 0.022 * v, attack: 0.002, pan: (Math.random() * 2 - 1) * 0.6 })
    }
  },

  shatter(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Pane giving way: sharp crack, low boom, then a wide cascade of shards.
    puff(a, o.bus, { t, dur: 0.16, gain: 0.42 * v, attack: 0.002, filterType: 'highpass', f0: 2400, q: 0.55 })
    puff(a, o.bus, { t: t + 0.01, dur: 1.05, gain: 0.26 * v, attack: 0.004, hold: 0.04, f0: 3300, f1: 1900, q: 0.65, pan: 0.08 })
    puff(a, o.bus, { t: t + 0.02, dur: 0.8, gain: 0.15 * v, attack: 0.01, filterType: 'highpass', f0: 5200, q: 0.6, pan: -0.2 })
    thump(a, o.bus, { t, f0: 155, f1: 38, dur: 0.46, gain: 0.42 * v })
    puff(a, o.bus, { t, dur: 0.36, gain: 0.22 * v, attack: 0.006, filterType: 'lowpass', f0: 340, f1: 140, q: 0.6 })
    // Initial bright shard spray
    for (let i = 0; i < 28; i += 1) {
      const start = t + 0.005 + Math.random() ** 1.4 * 0.95
      const f = 1900 + Math.random() * 6800
      const pan = (Math.random() * 2 - 1) * 0.9
      const ring = 0.8 + Math.random() * 0.45
      const length = 0.08 + Math.random() * 0.34
      ping(a, o.bus, { type: i % 3 === 0 ? 'sine' : 'triangle', f0: f, f1: f * ring, t: start, dur: length, gain: (0.032 + Math.random() * 0.07) * v, attack: 0.002, pan })
      if (i % 5 === 0) {
        ping(a, o.bus, { type: 'sine', f0: f * 1.52, t: start + 0.004, dur: length * 0.6, gain: 0.022 * v, attack: 0.002, pan: -pan })
      }
    }
    // Tinkling debris skittering across the floorboards
    for (let i = 0; i < 12; i += 1) {
      const start = t + 0.32 + Math.random() * 1.25
      const f = 1500 + Math.random() * 3600
      ping(a, o.bus, { type: 'sine', f0: f, f1: f * 0.985, t: start, dur: 0.09 + Math.random() * 0.16, gain: (0.014 + Math.random() * 0.022) * v, attack: 0.003, pan: (Math.random() * 2 - 1) * 0.85 })
    }
    puff(a, o.bus, { t: t + 0.45, dur: 1.15, gain: 0.025 * v, attack: 0.2, filterType: 'highpass', f0: 6200, q: 0.5, pan: 0.1 })
    puff(a, o.bus, { t: t + 0.05, dur: 0.9, gain: 0.05 * v, attack: 0.04, f0: 900, f1: 420, q: 0.6 })
  },

  chaos(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Post-shatter meltdown: a tape-stopping bass descent in D minor,
    // accelerating glitch stutters and a strained circuit whine, then a warm
    // inhale that lifts into the world-cycle montage. Dark and rhythmic rather
    // than a wall of noise, so it reads clearly after the glass break.
    swell(a, o.bus, { type: 'sine', f0: 84, f1: 28, t, dur: 2.08, gain: 0.2 * v, attack: 0.05, release: 0.85 })
    for (let i = 0; i < 2; i += 1) {
      swell(a, o.bus, {
        type: 'sawtooth',
        f0: 55 - i * 3,
        f1: 30 - i * 2,
        t,
        dur: 1.95,
        gain: 0.03 * v,
        attack: 0.12,
        release: 0.7,
        filterType: 'lowpass',
        filterFreq: 210,
        q: 1.2,
        pan: i ? 0.32 : -0.32,
        detune: i ? 12 : -9,
      })
    }
    // Tape-stop descending bass steps: D3 C3 Bb2 A2 G2 F2 D2.
    const bassSteps = [50, 48, 46, 45, 43, 41, 38]
    bassSteps.forEach((midi, i) => {
      const start = t + 0.02 + i * 0.19
      const f = mtof(midi)
      ping(a, o.bus, {
        type: 'sawtooth',
        f0: f,
        f1: f * 0.68,
        t: start,
        dur: 0.17,
        gain: 0.052 * v,
        attack: 0.004,
        filterType: 'lowpass',
        filterFreq: 520 - i * 34,
        q: 2.1,
        pan: i % 2 ? 0.24 : -0.24,
      })
      ping(a, o.bus, {
        type: 'triangle',
        f0: f * 2,
        f1: f * 1.36,
        t: start,
        dur: 0.11,
        gain: 0.026 * v,
        attack: 0.003,
        pan: i % 2 ? -0.2 : 0.2,
      })
    })
    // Accelerating glitch groove: D-minor arp blips with soft digital ticks.
    const arp = [74, 77, 81, 79, 74, 72, 77, 76]
    let at = t + 0.08
    let gap = 0.17
    for (let i = 0; i < 16; i += 1) {
      const f = mtof(arp[i % arp.length] + (i > 11 ? -12 : 0))
      const pan = i % 2 ? 0.44 : -0.44
      ping(a, o.bus, {
        type: i % 4 === 0 ? 'square' : 'triangle',
        f0: f,
        f1: f * (i % 3 === 0 ? 0.5 : 0.82),
        t: at,
        dur: Math.min(0.11, 0.045 + gap * 0.35),
        gain: (i % 4 === 0 ? 0.024 : 0.03) * v,
        attack: 0.002,
        filterType: 'bandpass',
        filterFreq: Math.min(3600, f * 2.4),
        q: 3.4,
        pan,
      })
      puff(a, o.bus, {
        t: at,
        dur: 0.035,
        gain: 0.04 * v,
        attack: 0.0015,
        filterType: 'highpass',
        f0: 4200 + (i % 3) * 500,
        q: 0.65,
        pan: -pan,
      })
      if (i % 4 === 0) {
        thump(a, o.bus, { t: at, f0: 96, f1: 52, dur: 0.12, gain: 0.1 * v })
      }
      at += gap
      gap = Math.max(0.055, gap * 0.915)
    }
    // Strained circuit whine winding down while pressure builds underneath.
    for (let i = 0; i < 2; i += 1) {
      swell(a, o.bus, {
        type: 'sawtooth',
        f0: 740 + i * 5,
        f1: 110 + i * 6,
        t: t + 0.04,
        dur: 1.45,
        gain: 0.023 * v,
        attack: 0.08,
        release: 0.5,
        filterType: 'lowpass',
        filterFreq: 900,
        q: 3.4,
        pan: i ? 0.2 : -0.2,
        detune: i ? -11 : 9,
      })
    }
    puff(a, o.bus, { t: t + 0.15, dur: 1.45, gain: 0.075 * v, attack: 0.25, hold: 0.35, f0: 280, f1: 3200, q: 1.7, pan: 0.1, glide: 1.45 })
    puff(a, o.bus, { t: t + 0.4, dur: 1.2, gain: 0.045 * v, attack: 0.2, hold: 0.3, f0: 720, f1: 5200, q: 2.4, pan: -0.25, glide: 1.2 })
    // Gloved electrical crackles, kept short and glassy.
    for (let i = 0; i < 4; i += 1) {
      puff(a, o.bus, {
        t: t + 0.28 + i * 0.32,
        dur: 0.085,
        gain: 0.036 * v,
        attack: 0.002,
        filterType: 'bandpass',
        f0: 3800 - i * 320,
        f1: 1800,
        q: 3.8,
        pan: i % 2 ? 0.55 : -0.55,
      })
    }
    // Final inhale / harmonic lift handing over to the world-cycle cuts.
    puff(a, o.bus, { t: t + 1.33, dur: 0.69, gain: 0.1 * v, attack: 0.2, hold: 0.06, filterType: 'highpass', f0: 700, f1: 5200, q: 0.8 })
    ping(a, o.bus, { type: 'triangle', f0: 293.66, f1: 587.33, t: t + 1.35, dur: 0.64, gain: 0.04 * v, attack: 0.28, pan: -0.12, filterType: 'lowpass', filterFreq: 1800 })
    ping(a, o.bus, { type: 'sine', f0: 440, f1: 880, t: t + 1.38, dur: 0.6, gain: 0.03 * v, attack: 0.26, pan: 0.12 })
  },

  flip(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const total = Math.max(2, o.total ?? 12)
    const step = clamp(o.step ?? 0, 0, total - 1)
    const up = step % 2 === 0
    const f = up ? 340 + step * 40 : 1180 - step * 34
    const last = step >= total - 1
    // Whoosh sweeping with the cut, a tuned blip, and on the final white
    // hand-off a bright riser + chime cluster into the corridor.
    puff(a, o.bus, { t, dur: 0.17, gain: (last ? 0.12 : 0.06) * v, attack: 0.02, f0: up ? 480 : 2700, f1: up ? 2800 : 620, q: 1.2, pan: up ? -0.35 : 0.35 })
    ping(a, o.bus, { type: 'triangle', f0: Math.max(130, f), f1: up ? f * 1.42 : f * 0.68, t, dur: 0.11, gain: (last ? 0.06 : 0.04) * v, attack: 0.004, pan: up ? -0.3 : 0.3 })
    ping(a, o.bus, { type: 'sine', f0: Math.max(130, f) * 2.02, t: t + 0.01, dur: 0.08, gain: 0.013 * v, attack: 0.003, pan: up ? 0.25 : -0.25 })
    if (last) {
      puff(a, o.bus, { t: t + 0.02, dur: 0.68, gain: 0.15 * v, attack: 0.06, hold: 0.08, filterType: 'highpass', f0: 1600, f1: 5200, q: 0.6 })
      ;[587.33, 880, 1174.66, 1479.98].forEach((note, i) => {
        pluck(a, o.bus, { freq: note, t: t + 0.05 + i * 0.05, gain: 0.035 * v, dur: 0.85, pan: -0.3 + i * 0.2 })
      })
    }
  },
  ghostBoo(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Two falling, breathy syllables: "boooo ... boo", with a hollow hall echo.
    const syllable = (start, dur, top, bottom, gain, p) => {
      // soft lip "b" pop
      puff(a, o.bus, { t: start, dur: 0.05, gain: 0.1 * v, attack: 0.004, filterType: 'lowpass', f0: 260, f1: 120, q: 0.8, pan: p })
      voice(a, o.bus, {
        t: start + 0.015,
        dur,
        pitch: [[0, top * 1.08], [0.12, top], [dur * 0.55, top * 0.86], [dur, bottom]],
        formants: [
          { path: [[0, 280], [0.18, 420], [0.68, 330], [1, 255]], q: 4.2, g: 1 },
          { path: [[0, 620], [0.18, 880], [0.68, 740], [1, 580]], q: 5.2, g: 0.62 },
          { path: [[0, 1900], [0.25, 2400], [1, 1850]], q: 6, g: 0.16 },
        ],
        gain: gain * 1.3 * v,
        attack: 0.075,
        hold: dur * 0.36,
        release: dur * 0.38,
        vibrato: 26,
        vibratoRate: 4.9,
        jitter: 11,
        breath: 0.14,
        breathFreq: 720,
        breathQ: 0.9,
        body: 0.42,
        sub: 0.42,
        pan: p,
      })
      // airy whorl behind the voice
      puff(a, o.bus, { t: start + 0.03, dur: dur * 0.94, gain: 0.055 * v, attack: 0.18, hold: dur * 0.2, f0: 640, f1: 360, q: 1.3, pan: p * 0.6 })
      // distant reflection of the moan
      voice(a, o.bus, {
        t: start + 0.24,
        dur,
        pitch: [[0, top * 1.04], [dur * 0.55, top * 0.82], [dur, bottom * 0.96]],
        formants: [{ f: 330, q: 4, g: 0.8 }, { f: 740, q: 5, g: 0.45 }],
        gain: gain * 0.22 * v,
        attack: 0.18,
        hold: dur * 0.25,
        release: dur * 0.4,
        vibrato: 22,
        breath: 0.1,
        breathFreq: 600,
        body: 0.5,
        pan: -p * 0.9,
      })
    }
    syllable(t, 1.18, 205, 128, 0.22, -0.2)
    syllable(t + 1.08, 0.76, 188, 112, 0.18, 0.22)
    puff(a, o.bus, { t: t + 0.05, dur: 1.9, gain: 0.04 * v, attack: 0.4, f0: 480, f1: 290, q: 1.8, pan: 0.1 })
  },

  whisper(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Unintelligible whispering: breathy noise shaped into four syllables.
    const syllables = [
      [0, 0.23, 700, 1250, -0.3, 0.8],
      [0.27, 0.19, 1150, 1850, 0.28, 0.65],
      [0.48, 0.27, 600, 1050, -0.15, 0.75],
      [0.8, 0.34, 950, 1500, 0.34, 0.55],
    ]
    syllables.forEach(([offset, dur, f0, f1, pan, g], i) => {
      puff(a, o.bus, { t: t + offset, dur, gain: 0.11 * g * v, attack: 0.035, hold: dur * 0.28, f0, f1, q: 4.5, pan })
      if (i % 2 === 0) {
        puff(a, o.bus, { t: t + offset + 0.015, dur: dur * 0.8, gain: 0.055 * g * v, attack: 0.04, hold: dur * 0.2, f0: f1 * 1.9, q: 8, pan: -pan })
      }
      // faint sibilant consonant
      puff(a, o.bus, { t: t + offset - 0.02, dur: 0.08, gain: 0.035 * g * v, attack: 0.01, filterType: 'highpass', f0: 4800, q: 0.8, pan })
    })
    puff(a, o.bus, { t: t + 0.08, dur: 1.25, gain: 0.035 * v, attack: 0.35, f0: 430, f1: 620, q: 1.1, pan: 0.1 })
    ping(a, o.bus, { type: 'sine', f0: 310, f1: 240, t: t + 0.2, dur: 1.05, gain: 0.016 * v, attack: 0.25, pan: 0.15 })
  },

  lightning(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Tearing electric crack followed by a long rolling peal of thunder.
    puff(a, o.bus, { t, dur: 0.14, gain: 0.36 * v, attack: 0.002, filterType: 'highpass', f0: 2400, q: 0.55, pan: -0.1 })
    puff(a, o.bus, { t: t + 0.015, dur: 0.22, gain: 0.22 * v, attack: 0.003, f0: 3800, f1: 1700, q: 0.8, pan: 0.25 })
    ping(a, o.bus, { type: 'sawtooth', f0: 1700, f1: 110, t, dur: 0.16, gain: 0.1 * v, attack: 0.002, filterType: 'bandpass', filterFreq: 1300, q: 1.8 })
    for (let i = 0; i < 4; i += 1) {
      puff(a, o.bus, { t: t + 0.03 + i * 0.035, dur: 0.06, gain: 0.12 * v, attack: 0.002, filterType: 'highpass', f0: 3400 - i * 200, q: 0.7, pan: i % 2 ? 0.3 : -0.3 })
    }
    // rolling thunder body
    puff(a, o.bus, { t: t + 0.08, dur: 2.8, gain: 0.34 * v, attack: 0.12, hold: 0.25, filterType: 'lowpass', f0: 170, f1: 62, q: 0.55, pan: -0.2 })
    puff(a, o.bus, { t: t + 0.38, dur: 2.45, gain: 0.2 * v, attack: 0.3, hold: 0.18, filterType: 'lowpass', f0: 115, f1: 52, q: 0.6, pan: 0.28 })
    puff(a, o.bus, { t: t + 0.85, dur: 1.9, gain: 0.12 * v, attack: 0.25, hold: 0.15, filterType: 'lowpass', f0: 90, f1: 46, q: 0.5, pan: -0.15 })
    thump(a, o.bus, { t: t + 0.03, f0: 66, f1: 30, dur: 0.85, gain: 0.2 * v })
    thump(a, o.bus, { t: t + 0.52, f0: 52, f1: 27, dur: 1.1, gain: 0.1 * v, pan: 0.2 })
  },

  handScrape(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // A bony hand clawing along the window frame: four grinding strokes.
    thump(a, o.bus, { t: t + 0.04, f0: 150, f1: 82, dur: 0.18, gain: 0.14 * v, pan: 0.35 })
    for (let i = 0; i < 4; i += 1) {
      const start = t + 0.24 + i * 0.155
      const pan = 0.42 - i * 0.05
      // stick-slip drag
      creak(a, o.bus, {
        t: start,
        dur: 0.17,
        pitch: [[0, 110 + i * 13], [0.08, 150 + i * 11], [0.17, 122 + i * 8]],
        res: 1900 + i * 190,
        resTo: 2700 + i * 130,
        q: 9,
        gain: 0.075 * v,
        pan,
        flutter: 34,
        flutterDepth: 0.5,
      })
      puff(a, o.bus, { t: start, dur: 0.16, gain: 0.085 * v, attack: 0.018, hold: 0.05, f0: 2400, f1: 3100, q: 5.5, pan })
      // nail tick
      ping(a, o.bus, { type: 'triangle', f0: 2500 + i * 260, f1: 2100, t: start + 0.04, dur: 0.035, gain: 0.03 * v, attack: 0.002, pan })
      thump(a, o.bus, { t: start, f0: 128, f1: 76, dur: 0.12, gain: 0.055 * v, pan })
    }
    puff(a, o.bus, { t: t + 0.3, dur: 0.9, gain: 0.022 * v, attack: 0.2, f0: 900, q: 1.2, pan: 0.35 })
    ping(a, o.bus, { type: 'sine', f0: 2860, t: t + 0.53, dur: 0.16, gain: 0.022 * v, attack: 0.003, pan: 0.4 })
  },

  catAttack(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Fierce yowl, spitting hiss, three claw swipes, then the ghost bursting
    // into a vanishing wail.
    voice(a, o.bus, {
      t,
      dur: 0.98,
      pitch: [[0, 430], [0.12, 860], [0.34, 1220], [0.6, 980], [0.82, 690], [0.98, 430]],
      formants: [
        { path: [[0, 850], [0.25, 1450], [0.6, 1250], [1, 720]], q: 4.4, g: 1 },
        { path: [[0, 1750], [0.3, 2850], [0.65, 2350], [1, 1500]], q: 5.2, g: 0.65 },
        { path: [[0, 3100], [0.4, 3800], [1, 2700]], q: 6, g: 0.2 },
      ],
      gain: 0.22 * v,
      attack: 0.04,
      hold: 0.28,
      release: 0.34,
      vibrato: 30,
      vibratoRate: 6.4,
      jitter: 22,
      flutter: 0.45,
      flutterRate: 31,
      flutterDepth: 0.3,
      breath: 0.1,
      breathFreq: 1900,
      body: 0.24,
      sub: 0.2,
    })
    puff(a, o.bus, { t: t + 0.03, dur: 0.95, gain: 0.2 * v, attack: 0.035, hold: 0.28, filterType: 'highpass', f0: 2900, q: 0.65, pan: -0.08 })
    puff(a, o.bus, { t: t + 0.1, dur: 0.6, gain: 0.12 * v, attack: 0.05, hold: 0.15, f0: 5200, f1: 3900, q: 1, pan: 0.16 })
    // claw swipes with little thumps
    const swipe = (start, pan, f0, f1) => {
      puff(a, o.bus, { t: start, dur: 0.12, gain: 0.22 * v, attack: 0.006, f0, f1, q: 1.3, pan })
      ping(a, o.bus, { type: 'triangle', f0: f0 * 0.48, f1: f1 * 0.62, t: start, dur: 0.1, gain: 0.045 * v, attack: 0.004, pan })
      thump(a, o.bus, { t: start + 0.015, f0: 160, f1: 70, dur: 0.16, gain: 0.16 * v, pan })
      for (let i = 0; i < 3; i += 1) {
        ping(a, o.bus, { type: 'sine', f0: 2600 + i * 640, t: start + 0.005 + i * 0.012, dur: 0.05, gain: 0.026 * v, attack: 0.002, pan: pan + (i - 1) * 0.1 })
      }
    }
    swipe(t + 0.28, -0.42, 4600, 1200)
    swipe(t + 0.47, 0.38, 5400, 1400)
    swipe(t + 0.65, -0.08, 4900, 1100)
    // ghost dissolving
    voice(a, o.bus, {
      t: t + 0.78,
      dur: 1.05,
      pitch: [[0, 650], [0.2, 520], [0.6, 290], [1.05, 150]],
      formants: [
        { path: [[0, 760], [0.4, 560], [1, 320]], q: 4.5, g: 0.9 },
        { path: [[0, 1800], [0.4, 1300], [1, 720]], q: 5, g: 0.5 },
      ],
      gain: 0.09 * v,
      attack: 0.07,
      hold: 0.18,
      release: 0.62,
      vibrato: 35,
      vibratoRate: 3.8,
      breath: 0.14,
      breathFreq: 900,
      body: 0.36,
      pan: 0.22,
    })
    puff(a, o.bus, { t: t + 0.82, dur: 1.15, gain: 0.12 * v, attack: 0.08, hold: 0.15, f0: 1500, f1: 320, q: 0.8, pan: 0.25 })
    thump(a, o.bus, { t: t + 0.86, f0: 120, f1: 38, dur: 0.55, gain: 0.2 * v })
    puff(a, o.bus, { t: t + 1.28, dur: 0.7, gain: 0.05 * v, attack: 0.14, filterType: 'highpass', f0: 3200, q: 0.6, pan: 0.1 })
  },

  doorOpen(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Iron latch, then two creaking hinges as the heavy oak door swings in.
    thump(a, o.bus, { t, f0: 185, f1: 86, dur: 0.2, gain: 0.24 * v, pan: -0.1 })
    puff(a, o.bus, { t, dur: 0.1, gain: 0.18 * v, attack: 0.003, f0: 1600, f1: 900, q: 1.8, pan: -0.1 })
    ping(a, o.bus, { type: 'triangle', f0: 760, f1: 540, t: t + 0.015, dur: 0.05, gain: 0.06 * v, attack: 0.002, pan: -0.05 })
    creak(a, o.bus, {
      t: t + 0.12,
      dur: 1.0,
      pitch: [[0, 112], [0.35, 165], [0.7, 186], [1, 138]],
      res: 620,
      resTo: 1020,
      q: 12,
      gain: 0.095 * v,
      pan: -0.18,
      flutter: 13,
      flutterDepth: 0.36,
    })
    creak(a, o.bus, {
      t: t + 0.2,
      dur: 0.86,
      pitch: [[0, 228], [0.3, 324], [0.65, 356], [0.86, 276]],
      res: 1480,
      resTo: 2080,
      q: 14,
      gain: 0.038 * v,
      pan: -0.08,
      flutter: 17,
      flutterDepth: 0.32,
    })
    swell(a, o.bus, { type: 'sawtooth', f0: 62, f1: 81, t: t + 0.16, dur: 0.86, gain: 0.03 * v, attack: 0.2, release: 0.4, filterType: 'bandpass', filterFreq: 300, q: 4.5, pan: -0.1 })
    puff(a, o.bus, { t: t + 0.2, dur: 1.2, gain: 0.07 * v, attack: 0.35, hold: 0.12, filterType: 'lowpass', f0: 300, f1: 760, q: 0.7, pan: -0.05 })
    // door reaches the stop
    thump(a, o.bus, { t: t + 1.03, f0: 104, f1: 40, dur: 0.34, gain: 0.3 * v })
    puff(a, o.bus, { t: t + 1.03, dur: 0.2, gain: 0.14 * v, attack: 0.004, filterType: 'lowpass', f0: 380, q: 0.7 })
    puff(a, o.bus, { t: t + 1.1, dur: 0.03, gain: 0.08 * v, attack: 0.002, f0: 2100, q: 2, pan: 0.15 })
    // soft enchanted harp notes as the way opens
    ;[440, 587.33, 698.46, 880].forEach((freq, i) => {
      pluck(a, o.bus, { freq, t: t + 1.08 + i * 0.085, gain: 0.035 * v, dur: 1.25, pan: -0.25 + i * 0.17 })
    })
  },

  reveal(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // The castle opens into light: rising harp glissando, warm D-major choir
    // swell and a shower of tiny tower-bell sparkles.
    const run = [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66, 1479.98]
    run.forEach((freq, i) => {
      harpNote(a, o.bus, { freq, t: t + i * 0.062, gain: 0.075 * v, dur: 1.8, pan: -0.48 + i * 0.135 })
      ping(a, o.bus, { type: 'sine', f0: freq * 2, t: t + i * 0.062 + 0.012, dur: 0.65, gain: 0.014 * v, attack: 0.004, pan: 0.45 - i * 0.13 })
    })
    // choir-like pad (D major add9)
    ;[146.83, 220, 293.66, 369.99, 440].forEach((freq, i) => {
      swell(a, o.bus, { type: 'sawtooth', f0: freq, t: t + 0.02, dur: 2.6, gain: (i === 0 ? 0.045 : 0.023) * v, attack: 0.55, release: 1.2, filterType: 'lowpass', filterFreq: 950 + i * 90, q: 0.8, pan: -0.35 + i * 0.18, detune: i % 2 ? 7 : -6 })
      swell(a, o.bus, { type: 'triangle', f0: freq, t: t + 0.05, dur: 2.5, gain: 0.02 * v, attack: 0.5, release: 1.1, pan: 0.35 - i * 0.18, detune: 4 })
    })
    bell(a, o.bus, { freq: 1174.66, t: t + 0.55, gain: 0.04 * v, dur: 2.4, pan: 0.28 })
    bell(a, o.bus, { freq: 1760, t: t + 0.78, gain: 0.024 * v, dur: 2.0, pan: -0.25 })
    puff(a, o.bus, { t: t + 0.04, dur: 1.7, gain: 0.075 * v, attack: 0.4, hold: 0.15, filterType: 'highpass', f0: 2300, f1: 5600, q: 0.55 })
    // shimmering high pings
    for (let i = 0; i < 8; i += 1) {
      const f = 1900 + Math.random() * 2600
      ping(a, o.bus, { type: 'sine', f0: f, t: t + 0.25 + Math.random() * 1.1, dur: 0.35 + Math.random() * 0.4, gain: 0.014 * v, attack: 0.006, pan: (Math.random() * 2 - 1) * 0.8 })
    }
    thump(a, o.bus, { t: t + 0.02, f0: 92, f1: 42, dur: 1.1, gain: 0.12 * v })
  },
  /* --- lantern, casement, curtains, books, treats ------------------- */
  lampOn(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Brass switch click, glass chimney ring, then a warm filament bloom.
    puff(a, o.bus, { t, dur: 0.025, gain: 0.2 * v, attack: 0.0015, filterType: 'highpass', f0: 2800, q: 0.8 })
    ping(a, o.bus, { type: 'triangle', f0: 1320, f1: 880, t, dur: 0.03, gain: 0.065 * v, attack: 0.0015 })
    thump(a, o.bus, { t, f0: 210, f1: 120, dur: 0.07, gain: 0.08 * v })
    ping(a, o.bus, { type: 'sine', f0: 2860, t: t + 0.045, dur: 0.42, gain: 0.04 * v, attack: 0.002, pan: -0.22 })
    ping(a, o.bus, { type: 'sine', f0: 3740, t: t + 0.09, dur: 0.32, gain: 0.026 * v, attack: 0.002, pan: 0.24 })
    ping(a, o.bus, { type: 'triangle', f0: 5120, t: t + 0.13, dur: 0.22, gain: 0.013 * v, attack: 0.002, pan: 0.05 })
    // warm hum swell
    swell(a, o.bus, { type: 'sine', f0: 130.81, t: t + 0.03, dur: 0.95, gain: 0.1 * v, attack: 0.16, release: 0.55 })
    swell(a, o.bus, { type: 'triangle', f0: 196, t: t + 0.05, dur: 0.9, gain: 0.035 * v, attack: 0.2, release: 0.5, filterType: 'lowpass', filterFreq: 600 })
    ;[523.25, 659.25, 783.99].forEach((freq, i) => {
      ping(a, o.bus, { type: 'sine', f0: freq, t: t + 0.055 + i * 0.065, dur: 0.95 - i * 0.08, gain: (0.04 - i * 0.008) * v, attack: 0.025, pan: -0.2 + i * 0.2 })
    })
    puff(a, o.bus, { t: t + 0.04, dur: 0.5, gain: 0.03 * v, attack: 0.1, f0: 850, f1: 1900, q: 0.8 })
  },

  lampOff(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Switch click, filament cooling with a falling hum and a little glass tick.
    puff(a, o.bus, { t, dur: 0.028, gain: 0.2 * v, attack: 0.0015, filterType: 'highpass', f0: 1900, q: 0.8 })
    ping(a, o.bus, { type: 'triangle', f0: 980, f1: 610, t, dur: 0.035, gain: 0.065 * v, attack: 0.0015 })
    thump(a, o.bus, { t, f0: 180, f1: 100, dur: 0.07, gain: 0.075 * v })
    ping(a, o.bus, { type: 'sine', f0: 2640, t: t + 0.05, dur: 0.34, gain: 0.032 * v, attack: 0.002, pan: 0.18 })
    ping(a, o.bus, { type: 'triangle', f0: 3420, t: t + 0.1, dur: 0.24, gain: 0.018 * v, attack: 0.002, pan: -0.2 })
    ping(a, o.bus, { type: 'sine', f0: 360, f1: 118, t: t + 0.03, dur: 0.42, gain: 0.095 * v, attack: 0.012 })
    ping(a, o.bus, { type: 'sine', f0: 540, f1: 210, t: t + 0.045, dur: 0.38, gain: 0.036 * v, attack: 0.016 })
    puff(a, o.bus, { t: t + 0.02, dur: 0.38, gain: 0.055 * v, attack: 0.02, filterType: 'lowpass', f0: 560, f1: 220, q: 0.6 })
    // tiny metallic filament ping as it cools
    ping(a, o.bus, { type: 'sine', f0: 1640, f1: 1520, t: t + 0.2, dur: 0.35, gain: 0.012 * v, attack: 0.004, pan: 0.1 })
  },

  windowOpen(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Latch, wooden casement creak, then a gust of cool night air.
    puff(a, o.bus, { t, dur: 0.035, gain: 0.17 * v, attack: 0.002, f0: 2000, q: 2.2 })
    ping(a, o.bus, { type: 'triangle', f0: 870, f1: 620, t, dur: 0.045, gain: 0.065 * v, attack: 0.002 })
    thump(a, o.bus, { t: t + 0.005, f0: 175, f1: 105, dur: 0.09, gain: 0.09 * v })
    creak(a, o.bus, {
      t: t + 0.06,
      dur: 0.72,
      pitch: [[0, 118], [0.3, 168], [0.62, 198], [0.72, 160]],
      res: 560,
      resTo: 1080,
      q: 10.5,
      gain: 0.08 * v,
      pan: 0.16,
      flutter: 15,
      flutterDepth: 0.34,
    })
    creak(a, o.bus, {
      t: t + 0.12,
      dur: 0.58,
      pitch: [[0, 236], [0.28, 336], [0.58, 286]],
      res: 1320,
      resTo: 1860,
      q: 12,
      gain: 0.03 * v,
      pan: 0.24,
      flutter: 18,
      flutterDepth: 0.3,
    })
    // night wind pouring through
    puff(a, o.bus, { t: t + 0.1, dur: 1.45, gain: 0.11 * v, attack: 0.35, hold: 0.22, f0: 420, f1: 920, q: 0.75, pan: 0.12 })
    puff(a, o.bus, { t: t + 0.28, dur: 1.25, gain: 0.045 * v, attack: 0.32, f0: 1300, f1: 2400, q: 1.1, pan: 0.28 })
    // faint whistling draught through the gap
    ping(a, o.bus, { type: 'sine', f0: 640, f1: 720, t: t + 0.35, dur: 0.7, gain: 0.02 * v, attack: 0.25, pan: 0.2 })
    ping(a, o.bus, { type: 'triangle', f0: 1280, f1: 1430, t: t + 0.42, dur: 0.5, gain: 0.008 * v, attack: 0.2, pan: 0.18 })
  },

  windowClose(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Casement swings shut: descending creak, soft wooden thud, latch snap.
    creak(a, o.bus, {
      t,
      dur: 0.44,
      pitch: [[0, 188], [0.2, 146], [0.44, 112]],
      res: 1040,
      resTo: 560,
      q: 10.5,
      gain: 0.075 * v,
      pan: 0.14,
      flutter: 16,
      flutterDepth: 0.34,
    })
    puff(a, o.bus, { t, dur: 0.55, gain: 0.055 * v, attack: 0.05, hold: 0.1, f0: 1050, f1: 380, q: 0.8, pan: 0.1 })
    thump(a, o.bus, { t: t + 0.37, f0: 122, f1: 48, dur: 0.28, gain: 0.28 * v })
    puff(a, o.bus, { t: t + 0.37, dur: 0.17, gain: 0.14 * v, attack: 0.003, filterType: 'lowpass', f0: 360, f1: 170, q: 0.7 })
    // latch click + glass rattle
    puff(a, o.bus, { t: t + 0.43, dur: 0.035, gain: 0.14 * v, attack: 0.002, f0: 2200, q: 2.4 })
    ping(a, o.bus, { type: 'triangle', f0: 1020, f1: 740, t: t + 0.43, dur: 0.045, gain: 0.055 * v, attack: 0.002 })
    ping(a, o.bus, { type: 'sine', f0: 2620, t: t + 0.46, dur: 0.22, gain: 0.018 * v, attack: 0.002, pan: -0.2 })
    ping(a, o.bus, { type: 'triangle', f0: 3340, t: t + 0.5, dur: 0.18, gain: 0.012 * v, attack: 0.002, pan: 0.2 })
  },

  curtainSwish(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const pan = o.pan ?? 0
    // Heavy velvet sweeping across its brass rings.
    puff(a, o.bus, { t, dur: 0.62, gain: 0.075 * v, attack: 0.13, hold: 0.09, f0: 520, f1: 1350, q: 0.75, pan })
    puff(a, o.bus, { t: t + 0.09, dur: 0.55, gain: 0.04 * v, attack: 0.14, f0: 1320, f1: 520, q: 1.05, pan: pan - 0.12 })
    // rings clinking softly along the rod
    for (let i = 0; i < 4; i += 1) {
      ping(a, o.bus, { type: 'sine', f0: 2600 + i * 340, t: t + 0.05 + i * 0.075, dur: 0.09, gain: 0.012 * v, attack: 0.002, pan: pan + (i % 2 ? 0.1 : -0.1) })
    }
  },

  bookWhoosh(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const pan = o.pan ?? 0
    // A heavy tome slipping and falling: falling air rush + pages fluttering.
    puff(a, o.bus, { t, dur: 0.4, gain: 0.085 * v, attack: 0.05, hold: 0.04, f0: 1450, f1: 420, q: 1.05, pan })
    puff(a, o.bus, { t: t + 0.06, dur: 0.32, gain: 0.035 * v, attack: 0.04, hold: 0.08, f0: 2500, f1: 1500, q: 2.4, pan: pan * 0.6 })
    ping(a, o.bus, { type: 'triangle', f0: 240, f1: 150, t, dur: 0.2, gain: 0.025 * v, attack: 0.03, pan })
    for (let i = 0; i < 4; i += 1) {
      puff(a, o.bus, { t: t + 0.12 + i * 0.055, dur: 0.055, gain: 0.024 * v, attack: 0.008, f0: 2600 + i * 330, q: 1.6, pan: pan + (i % 2 ? 0.1 : -0.1) })
    }
  },

  bookDrop(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    const pan = o.pan ?? 0
    // Heavy leather cover smacks the floorboards: deep thump, page slap,
    // a small bounce and settling leather creak.
    thump(a, o.bus, { t, f0: 132, f1: 43, dur: 0.28, gain: 0.36 * v, pan })
    puff(a, o.bus, { t, dur: 0.16, gain: 0.23 * v, attack: 0.003, filterType: 'lowpass', f0: 300, f1: 130, q: 0.7, pan })
    puff(a, o.bus, { t: t + 0.008, dur: 0.16, gain: 0.135 * v, attack: 0.004, f0: 1750, f1: 850, q: 0.85, pan })
    // wooden floor resonance
    ping(a, o.bus, { type: 'triangle', f0: 185, f1: 155, t: t + 0.005, dur: 0.22, gain: 0.07 * v, attack: 0.004, pan })
    for (let i = 0; i < 3; i += 1) {
      ping(a, o.bus, { type: 'sine', f0: 620 + i * 170, f1: 520, t: t + 0.015 + i * 0.012, dur: 0.09, gain: 0.018 * v, attack: 0.003, pan })
    }
    // bounce
    thump(a, o.bus, { t: t + 0.2, f0: 108, f1: 52, dur: 0.15, gain: 0.12 * v, pan })
    puff(a, o.bus, { t: t + 0.2, dur: 0.13, gain: 0.07 * v, attack: 0.005, f0: 1250, f1: 720, q: 0.9, pan })
    puff(a, o.bus, { t: t + 0.36, dur: 0.3, gain: 0.04 * v, attack: 0.03, hold: 0.06, f0: 1050, f1: 650, q: 1.2, pan })
  },

  treatDrop(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Tiny treat landing on stone with a bright little "tk".
    ping(a, o.bus, { type: 'triangle', f0: 640, f1: 920, t, dur: 0.085, gain: 0.085 * v, attack: 0.002 })
    ping(a, o.bus, { type: 'sine', f0: 1480, t: t + 0.028, dur: 0.2, gain: 0.03 * v, attack: 0.002, pan: 0.2 })
    puff(a, o.bus, { t: t + 0.01, dur: 0.05, gain: 0.035 * v, attack: 0.004, f0: 3200, q: 1.6, pan: 0.15 })
  },

  catMunch(a, o) {
    const { t } = o
    const v = o.volume ?? 1
    // Crunch-crunch-crunch on a biscuit, then a happy little trill and purr.
    for (let i = 0; i < 5; i += 1) {
      const start = t + i * 0.125 + Math.random() * 0.015
      const pan = i % 2 ? 0.16 : -0.16
      for (let j = 0; j < 2; j += 1) {
        puff(a, o.bus, { t: start + j * 0.035, dur: 0.055, gain: (0.085 + Math.random() * 0.035) * v, attack: 0.003, hold: 0.01, f0: 1250 + Math.random() * 950, f1: 650, q: 1.3, pan })
      }
      ping(a, o.bus, { type: 'triangle', f0: 240 + Math.random() * 150, t: start, dur: 0.04, gain: 0.03 * v, attack: 0.002, pan })
      thump(a, o.bus, { t: start, f0: 170, f1: 95, dur: 0.05, gain: 0.035 * v, pan })
    }
    voice(a, o.bus, {
      t: t + 0.66,
      dur: 0.36,
      pitch: [[0, 420], [0.12, 650], [0.28, 590], [0.36, 480]],
      formants: [{ path: [[0, 620], [0.5, 980], [1, 700]], q: 5, g: 0.9 }, { f: 2100, q: 6, g: 0.45 }],
      gain: 0.075 * v,
      attack: 0.03,
      hold: 0.12,
      release: 0.16,
      vibrato: 22,
      flutter: 0.65,
      flutterRate: 26,
      flutterDepth: 0.6,
      breath: 0.04,
      breathFreq: 1800,
    })
    voice(a, o.bus, {
      t: t + 0.9,
      dur: 0.55,
      pitch: [[0, 48], [0.4, 55], [0.55, 50]],
      formants: [{ f: 280, q: 2, g: 0.4 }],
      gain: 0.04 * v,
      attack: 0.12,
      hold: 0.2,
      release: 0.2,
      body: 1,
      flutter: 0.85,
      flutterRate: 22,
      flutterDepth: 0.8,
    })
  },
}
/* ------------------------------------------------------------------ */
/*  Castle theme — a gentle medieval ballad that starts on the reveal  */
/* ------------------------------------------------------------------ */

const BEAT = 60 / 76
const BAR_DUR = BEAT * 4

// Eight-bar D-minor theme: Dm – Bb – F – C | Dm – Gm – Bb – A.
// Each bar carries a warm string pad, plucked harp arpeggio, a recorder-like
// melody, low bass and a very soft heartbeat drum.
const THEME_BARS = [
  {
    bass: 38,
    pad: [50, 57, 62, 65],
    arp: [50, 57, 62, 65, 69, 65, 62, 57],
    melody: [[0, 69, 1], [1, 74, 1], [2, 77, 1], [3, 76, 0.5], [3.5, 74, 0.5]],
    bell: 74,
  },
  {
    bass: 34,
    pad: [46, 53, 58, 62],
    arp: [46, 53, 58, 62, 65, 62, 58, 53],
    melody: [[0, 74, 1], [1, 72, 1], [2, 70, 1], [3, 69, 0.5], [3.5, 72, 0.5]],
    bell: 70,
  },
  {
    bass: 41,
    pad: [53, 57, 60, 65],
    arp: [53, 57, 60, 65, 69, 65, 60, 57],
    melody: [[0, 69, 1], [1, 72, 1], [2, 77, 1.5], [3.5, 76, 0.5]],
    bell: 77,
  },
  {
    bass: 36,
    pad: [48, 52, 55, 60],
    arp: [48, 52, 55, 60, 64, 60, 55, 52],
    melody: [[0, 76, 1], [1, 79, 1], [2, 76, 1], [3, 72, 1]],
    bell: 72,
  },
  {
    bass: 38,
    pad: [50, 57, 62, 65],
    arp: [50, 57, 62, 65, 69, 65, 62, 57],
    melody: [[0, 74, 1], [1, 77, 1], [2, 81, 1.25], [3.25, 79, 0.375], [3.625, 77, 0.375]],
    bell: 74,
  },
  {
    bass: 43,
    pad: [43, 50, 55, 58],
    arp: [43, 50, 55, 58, 62, 58, 55, 50],
    melody: [[0, 79, 1], [1, 77, 1], [2, 74, 1], [3, 70, 0.5], [3.5, 74, 0.5]],
    bell: 79,
  },
  {
    bass: 34,
    pad: [46, 53, 58, 62],
    arp: [46, 53, 58, 62, 65, 62, 58, 53],
    melody: [[0, 77, 1], [1, 76, 1], [2, 74, 0.5], [2.5, 72, 0.5], [3, 70, 1]],
    bell: 74,
  },
  {
    bass: 45,
    pad: [45, 52, 57, 61],
    arp: [45, 52, 57, 61, 64, 61, 57, 52],
    melody: [[0, 69, 1.5], [1.5, 73, 1], [2.5, 76, 1], [3.5, 69, 0.5]],
    bell: 69,
  },
]

// Lightweight harp voice for the theme (fewer partials than the SFX pluck).
const harpNote = (a, dest, { freq, t, gain = 0.045, dur = 1.7, pan = 0 }) => {
  ping(a, dest, { type: 'triangle', f0: freq, t, dur, gain, attack: 0.004, pan })
  ping(a, dest, { type: 'sine', f0: freq * 2, t: t + 0.003, dur: dur * 0.55, gain: gain * 0.3, attack: 0.003, pan: -pan })
  puff(a, dest, { t, dur: 0.018, gain: gain * 0.24, attack: 0.001, filterType: 'bandpass', f0: clamp(freq * 5.5, 650, 5200), q: 1.2, pan })
}

const fluteNote = (a, dest, { freq, t, dur, gain = 0.055, pan = 0 }) => {
  const osc = a.createOscillator()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(freq, t)
  const lfo = a.createOscillator()
  lfo.frequency.value = 5.1
  const lg = a.createGain()
  lg.gain.value = 6.5
  lfo.connect(lg)
  lg.connect(osc.detune)
  const env = a.createGain()
  const attack = 0.06
  const release = Math.min(0.2, dur * 0.35)
  env.gain.setValueAtTime(0.0001, t)
  env.gain.exponentialRampToValueAtTime(gain, t + attack)
  const holdEnd = Math.max(t + attack + 0.01, t + dur - release)
  env.gain.setValueAtTime(gain, holdEnd)
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(env)
  route(a, env, dest, pan)
  osc.start(t)
  osc.stop(t + dur + 0.04)
  lfo.start(t)
  lfo.stop(t + dur + 0.04)
  // breathy chiff (the octave harmonic is covered by a tiny sine ping)
  puff(a, dest, { t, dur: Math.min(0.55, dur), gain: gain * 0.16, attack: 0.05, f0: freq * 2, f1: freq * 1.8, q: 1.1, pan })
}

const softDrum = (a, dest, { t, gain = 0.035, pan = 0 }) => {
  thump(a, dest, { t, f0: 78, f1: 44, dur: 0.42, gain, pan })
  puff(a, dest, { t, dur: 0.14, gain: gain * 0.28, attack: 0.01, filterType: 'lowpass', f0: 260, q: 0.6, pan })
}

const scheduleMusicBar = (state, barIndex, at) => {
  const a = ctx
  const bar = THEME_BARS[barIndex % THEME_BARS.length]
  const pass = Math.floor(barIndex / THEME_BARS.length)
  const bus = state.bus

  // 1. warm string / organ pad
  bar.pad.forEach((midi, i) => {
    const freq = mtof(midi)
    const pan = [-0.32, 0.24, -0.16, 0.3][i]
    swell(a, bus, { type: 'triangle', f0: freq, t: at, dur: 3.65, gain: 0.022, attack: 0.7, release: 1.35, pan, detune: -4 })
    if (i < 2) {
      swell(a, bus, { type: 'sawtooth', f0: freq, t: at, dur: 3.55, gain: 0.007, attack: 0.85, release: 1.3, pan: -pan, detune: 5, filterType: 'lowpass', filterFreq: 560, q: 0.6 })
    }
  })

  // 2. low bowed bass
  const bassFreq = mtof(bar.bass)
  swell(a, bus, { type: 'sine', f0: bassFreq, t: at, dur: 3.3, gain: 0.062, attack: 0.28, release: 1.1 })
  swell(a, bus, { type: 'sawtooth', f0: bassFreq * 2, t: at, dur: 2.9, gain: 0.012, attack: 0.45, release: 1.1, filterType: 'lowpass', filterFreq: 280, q: 0.7 })

  // 3. harp arpeggio in gentle eighth notes
  bar.arp.forEach((midi, i) => {
    const accent = i === 0 || i === 4 ? 1.18 : i === 2 || i === 6 ? 0.95 : 0.78
    harpNote(a, bus, {
      freq: mtof(midi),
      t: at + i * (BEAT / 2),
      gain: 0.044 * accent,
      dur: 1.75,
      pan: i % 2 === 0 ? -0.26 : 0.26,
    })
  })

  // 4. main melody on a soft recorder / flute
  bar.melody.forEach(([beat, midi, beats], i) => {
    fluteNote(a, bus, {
      freq: mtof(midi),
      t: at + beat * BEAT,
      dur: Math.min(2.1, Math.max(0.24, beats * BEAT * 0.94)),
      gain: 0.057,
      pan: i % 2 === 0 ? 0.09 : -0.09,
    })
  })

  // 5. second time around, a quiet high descant answers the melody
  if (pass % 2 === 1) {
    ;[0.5, 1.5, 2.5, 3.5].forEach((beat, i) => {
      const midi = bar.arp[(i * 2 + 4) % bar.arp.length] + 12
      harpNote(a, bus, { freq: mtof(midi), t: at + beat * BEAT, gain: 0.018, dur: 1.35, pan: i % 2 ? 0.4 : -0.4 })
    })
  }

  // 6. very soft heartbeat drum
  softDrum(a, bus, { t: at, gain: 0.036, pan: -0.04 })
  softDrum(a, bus, { t: at + BEAT * 2, gain: 0.022, pan: 0.06 })

  // 7. sparse distant bell every four bars
  if (barIndex % 4 === 0) {
    bell(a, bus, { freq: mtof(bar.bell + 12), t: at + 0.02, gain: 0.016, dur: 3.1, pan: 0.22 })
  }
}

const scheduleMusic = () => {
  const state = music
  if (!state || !ctx) return
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
  const now = ctx.currentTime
  if (state.nextTime < now - 0.06) state.nextTime = now + 0.15
  const horizon = now + 1.4
  while (state.nextTime < horizon) {
    scheduleMusicBar(state, state.bar, state.nextTime)
    state.nextTime += BAR_DUR
    state.bar += 1
  }
}

const startMusic = () => {
  if (!enabled || !ctx || !master || !themeDesired || music) return
  const run = ++musicRun
  const now = ctx.currentTime
  const bus = ctx.createGain()
  bus.gain.setValueAtTime(0.0001, now)
  // Intimate volume: clearly present, never louder than the effects.
  bus.gain.exponentialRampToValueAtTime(0.72, now + 2.2)
  bus.connect(master)

  const send = ctx.createGain()
  send.gain.value = 0.3
  bus.connect(send)
  send.connect(hallConvolver)

  // faint stone-hall air / distant night wind bed
  const wind = ctx.createBufferSource()
  wind.buffer = getNoise()
  wind.loop = true
  const windFilter = ctx.createBiquadFilter()
  windFilter.type = 'bandpass'
  windFilter.frequency.value = 390
  windFilter.Q.value = 0.55
  const windGain = ctx.createGain()
  windGain.gain.value = 0.011
  const windLfo = ctx.createOscillator()
  windLfo.frequency.value = 0.07
  const windLfoGain = ctx.createGain()
  windLfoGain.gain.value = 0.005
  windLfo.connect(windLfoGain)
  windLfoGain.connect(windGain.gain)
  wind.connect(windFilter)
  windFilter.connect(windGain)
  windGain.connect(bus)
  wind.start(now)
  windLfo.start(now)

  const state = { run, bus, wind, windLfo, timer: 0, nextTime: now + 0.25, bar: 0 }
  music = state
  scheduleMusic()
  state.timer = setInterval(() => {
    if (run !== musicRun) return
    scheduleMusic()
  }, 700)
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
    state.bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.3)
    state.wind.stop(now + 0.36)
    state.windLfo.stop(now + 0.36)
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

// Called by the experience once the visitor has passed the door and reached
// the portfolio. Before that the site stays quiet apart from story effects.
export const setThemePlaying = (next) => {
  const value = Boolean(next)
  if (themeDesired === value) return
  themeDesired = value
  if (value) {
    if (enabled && ctx) startMusic()
  } else {
    stopMusic()
  }
}

export const unlockAudio = () => {
  if (!enabled) return
  if (!ctx) ensureContext()
  if (!ctx) return
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
    ctx.resume().catch(() => {})
  }
  if (themeDesired) startMusic()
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
  // same cue twice when a component remounts within a few frames. Stepped
  // cues (world flips) key by step so the fastest cuts never drop a beat.
  const statKey = typeof options.step === 'number' ? `${name}:${options.step}` : name
  const nowMs = performance.now()
  if (nowMs - (stats.lastAt.get(statKey) ?? -Infinity) < 60) return false
  stats.lastAt.set(statKey, nowMs)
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
  themeDesired,
  musicPlaying: Boolean(music),
  musicBar: music?.bar ?? 0,
  sfxCount: stats.sfxCount,
  lastSfx: stats.lastSfx,
  recent: stats.recent.slice(),
})

if (typeof window !== 'undefined') {
  window.__saSound = { getState: getSoundDebugState, playSfx, unlockAudio, setSoundEnabled, toggleSound, setThemePlaying }
}




