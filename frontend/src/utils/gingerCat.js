/**
 * Shared procedural ginger tabby painter.
 *
 * One painter draws every appearance of the studio cat — the sleeping loaf on
 * the castle sill, the stretch + yawn wake-up, the angry claws-out warning, the
 * leaping attack, the companion that prowls the page and the treat-chasing cat
 * in the feeding game — so it is literally the same cat everywhere.
 *
 * Performance: poses are painted once to an offscreen grid, resampled into a
 * Bayer-dithered pixel bitmap and cached as tiny 170×170 canvases. Components
 * only blit a cached frame with a single nearest-neighbour drawImage call.
 */

export const CAT_GRID = 170

// Tight crop around the painted cat (grid coordinates), with a little extra
// room at the bottom for the sleeping loaf's tail hanging off the sill.
export const CAT_VIEWBOX = Object.freeze({ x: 4, y: 36, width: 162, height: 132 })

// Animation specs: frame count + loop duration in seconds.
export const CAT_ANIM = Object.freeze({
  sleeping: { frames: 10, duration: 4.2, loop: true },
  stirring: { frames: 24, duration: 2.0, loop: false },
  stretching: { frames: 36, duration: 3.6, loop: false },
  looking: { frames: 20, duration: 2.0, loop: false },
  awake: { frames: 18, duration: 4.8, loop: true },
  angry: { frames: 16, duration: 1.6, loop: true },
  leaping: { frames: 30, duration: 2.6, loop: false },
  walk: { frames: 12, duration: 0.78, loop: true },
  eating: { frames: 10, duration: 0.85, loop: true },
})

// Eye positions in CAT_GRID coordinates for standing awake pose (used by
// GingerCat for smooth pointer eye-tracking without invalidating the cache).
export const CAT_AWAKE_EYES = Object.freeze({
  headX: 122,
  headY: 84,
  leftOffset: { x: -4, y: -1 },
  rightOffset: { x: 11, y: -1 },
  blinkRange: [2.25, 2.5],
})

const MOOD_ALIAS = {
  yawning: 'stretching',
  claws: 'angry',
  walking: 'walk',
  idling: 'awake',
  happy: 'eating',
  googly: 'eating',
}

export function resolveMood(mood = 'awake', walking = false) {
  if (walking) return 'walk'
  const mapped = MOOD_ALIAS[mood] ?? mood
  return CAT_ANIM[mapped] ? mapped : 'awake'
}

// 4x4 ordered-dither matrix, normalised to [-0.5, 0.5)
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
].map((row) => row.map((v) => (v + 0.5) / 16 - 0.5))

const lerp = (a, b, t) => a + (b - a) * t
const clamp01 = (v) => Math.max(0, Math.min(1, v))
const smooth = (a, b, t) => {
  const x = clamp01((t - a) / (b - a))
  return x * x * (3 - 2 * x)
}

// Procedural ginger tabby fur tile
const createFurPattern = (ctx) => {
  const pCanvas = document.createElement('canvas')
  pCanvas.width = 64
  pCanvas.height = 64
  const pCtx = pCanvas.getContext('2d')

  pCtx.fillStyle = '#d96b27'
  pCtx.fillRect(0, 0, 64, 64)

  // Tabby darker ginger stripes
  pCtx.fillStyle = 'rgba(142, 46, 10, 0.4)'
  for (let y = 0; y < 64; y += 13) {
    pCtx.fillRect(0, y, 64, 4.5)
  }

  // Fine directional fur hairs
  const hairs = ['#f4a259', '#b84310', '#ffd29d', '#872c06', '#e37b30']
  let seed = 7
  for (let i = 0; i < 950; i += 1) {
    seed = (seed * 1103515245 + 12345) >>> 0
    const hx = (seed % 640) / 10
    seed = (seed * 1103515245 + 12345) >>> 0
    const hy = (seed % 640) / 10
    seed = (seed * 1103515245 + 12345) >>> 0
    const len = 1.6 + ((seed % 10) / 10) * 1.4
    pCtx.fillStyle = hairs[i % hairs.length]
    pCtx.fillRect(hx, hy, len, 0.85)
  }
  return ctx.createPattern(pCanvas, 'repeat')
}

export function createGingerCatPainter(gridSize = CAT_GRID) {
  const off = document.createElement('canvas')
  off.width = gridSize
  off.height = gridSize
  const offCtx = off.getContext('2d', { willReadFrequently: true })
  if (!offCtx) return null

  const furPattern = createFurPattern(offCtx)

  // Static per-cell fuzz so the matrix feels like individual strands of fur
  const fuzz = new Float32Array(gridSize * gridSize)
  {
    let seed = 1337
    for (let i = 0; i < fuzz.length; i += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0
      fuzz[i] = (seed / 4294967296) * 2 - 1
    }
  }

  const darkStripe = '#a13c0f'
  const deeper = '#86300a'
  const cream = '#fff6eb'
  const creamShade = '#f3d9b8'
  const pink = '#f2a699'
  const nosePink = '#e57c7c'
  const ink = '#47210c'
  const tooth = '#fffaf0'

  // ----------------------------------------------------------------
  // Reusable bits
  // ----------------------------------------------------------------
  const drawWhiskers = (ctx, ox, oy, reachL = 28, reachR = 30) => {
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.88)'
    ctx.lineWidth = 0.95
    ctx.lineCap = 'round'
    for (let w = -1; w <= 1; w += 1) {
      ctx.beginPath()
      ctx.moveTo(ox, oy + w * 2.2)
      ctx.lineTo(ox - reachL, oy - 1.5 + w * 4.4)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(ox, oy - 0.8 + w * 2)
      ctx.lineTo(ox + reachR, oy - 2.5 + w * 4.2)
      ctx.stroke()
    }
    ctx.restore()
  }

  const drawOmegaMouth = (ctx, noseX, noseY, lineWidth = 1.05) => {
    ctx.save()
    ctx.strokeStyle = 'rgba(92, 34, 8, 0.78)'
    ctx.lineWidth = lineWidth
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(noseX, noseY + 0.4)
    ctx.quadraticCurveTo(noseX - 0.4, noseY + 3.6, noseX - 3.4, noseY + 3.2)
    ctx.moveTo(noseX, noseY + 0.4)
    ctx.quadraticCurveTo(noseX + 0.4, noseY + 3.6, noseX + 3.4, noseY + 3.2)
    ctx.stroke()
    ctx.restore()
  }

  const drawToes = (ctx, x, y, width, count = 2, alpha = 0.48) => {
    ctx.save()
    ctx.strokeStyle = `rgba(120, 60, 25, ${alpha})`
    ctx.lineWidth = 0.7
    ctx.lineCap = 'round'
    for (let i = 0; i < count; i += 1) {
      const tx = x + ((i + 0.5) / count - 0.5) * width
      ctx.beginPath()
      ctx.moveTo(tx, y - 2.1)
      ctx.lineTo(tx, y + 1.9)
      ctx.stroke()
    }
    ctx.restore()
  }

  const drawEarSet = (ctx, hx, hy, { flat = false, tilt = 0 } = {}) => {
    ctx.save()
    ctx.translate(hx, hy)
    ctx.rotate(tilt)

    // Far (left) ear
    ctx.fillStyle = '#cf5a19'
    ctx.beginPath()
    if (flat) {
      ctx.moveTo(-15, -10)
      ctx.lineTo(-10, -24)
      ctx.lineTo(1, -13)
    } else {
      ctx.moveTo(-16, -12)
      ctx.lineTo(-12, -35)
      ctx.lineTo(-1, -16)
    }
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = pink
    ctx.beginPath()
    if (flat) {
      ctx.moveTo(-11, -12.5)
      ctx.lineTo(-9, -20)
      ctx.lineTo(-2.5, -14)
    } else {
      ctx.moveTo(-12.8, -15.5)
      ctx.lineTo(-11, -28)
      ctx.lineTo(-5, -18)
    }
    ctx.closePath()
    ctx.fill()

    // Near (right) ear — mirrored shape, so both ears read as a clean pair
    ctx.fillStyle = '#e07a32'
    ctx.beginPath()
    if (flat) {
      ctx.moveTo(1, -13)
      ctx.lineTo(13, -24)
      ctx.lineTo(18, -10)
    } else {
      ctx.moveTo(0, -16)
      ctx.lineTo(12, -36)
      ctx.lineTo(17, -11)
    }
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = pink
    ctx.beginPath()
    if (flat) {
      ctx.moveTo(4.5, -13.5)
      ctx.lineTo(11, -20)
      ctx.lineTo(14, -12)
    } else {
      ctx.moveTo(3.5, -17.5)
      ctx.lineTo(10.5, -28.5)
      ctx.lineTo(13.5, -14.5)
    }
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }

  const drawForeheadM = (ctx, hx, hy, s = 1, alpha = 1) => {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.55 * s
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(hx - 7.4 * s, hy - 12.6 * s)
    ctx.lineTo(hx - 4.6 * s, hy - 8.6 * s)
    ctx.lineTo(hx - 2.2 * s, hy - 12.9 * s)
    ctx.lineTo(hx + 0.4 * s, hy - 8.4 * s)
    ctx.lineTo(hx + 2.9 * s, hy - 12.7 * s)
    ctx.lineTo(hx + 5.4 * s, hy - 8.8 * s)
    ctx.lineTo(hx + 7.8 * s, hy - 12.4 * s)
    ctx.stroke()
    ctx.restore()
  }

  // ----------------------------------------------------------------
  // Standing / walking / angry cat (side view, facing right)
  // ----------------------------------------------------------------
  const drawStanding = (
    ctx,
    { walking, walkPhase, time, mood, lookX, lookY, blink, claws = 0, loving = false, frontFace = false },
  ) => {
    const angry = mood === 'angry'
    const isWalking = walking && !angry
    const bob = isWalking
      ? Math.abs(Math.sin(walkPhase)) * 2.2
      : loving
        ? Math.abs(Math.sin(time * 7.4)) * 1.6
        : Math.sin(time * 1.6) * 0.7
    const tailWag = Math.sin(time * (isWalking ? 5.2 : angry ? 6.4 : loving ? 5.6 : 2.2)) * (angry ? 5.5 : 9)

    // Tail (puffed & raised when angry)
    ctx.save()
    ctx.lineCap = 'round'
    if (angry) {
      ctx.lineWidth = 13.5
      ctx.strokeStyle = furPattern
      ctx.beginPath()
      ctx.moveTo(46, 112 + bob)
      ctx.bezierCurveTo(20, 102, 12, 68 + tailWag * 0.4, 30, 50 + tailWag * 0.6)
      ctx.stroke()
      // bristles along the tail
      ctx.strokeStyle = '#b84312'
      ctx.lineWidth = 1.4
      for (let i = 0; i < 6; i += 1) {
        const a = 0.18 + i * 0.13
        const x = lerp(46, 30, a) - Math.sin(a * Math.PI) * 22
        const y = lerp(112, 50, a) + Math.cos(a * Math.PI) * 6
        ctx.beginPath()
        ctx.moveTo(x - 6, y + 1)
        ctx.lineTo(x - 10, y - 3)
        ctx.stroke()
      }
      ctx.lineWidth = 9
      ctx.strokeStyle = '#fbe0bc'
      ctx.beginPath()
      ctx.moveTo(25, 58 + tailWag * 0.5)
      ctx.lineTo(30, 50 + tailWag * 0.6)
      ctx.stroke()
    } else {
      ctx.lineWidth = 11
      ctx.strokeStyle = furPattern
      ctx.beginPath()
      ctx.moveTo(46, 114 + bob)
      ctx.bezierCurveTo(18, 106, 14, 72 + tailWag * 0.5, 32, 54 + tailWag)
      ctx.stroke()
      ctx.lineWidth = 9
      ctx.strokeStyle = '#fbe0bc'
      ctx.beginPath()
      ctx.moveTo(27, 61 + tailWag * 0.8)
      ctx.lineTo(32, 54 + tailWag)
      ctx.stroke()
    }
    ctx.restore()

    // Legs + white paws
    const drawLeg = (hipX, hipY, stride, isBackLayer) => {
      const swing = isWalking ? Math.sin(walkPhase + stride) * 8 : 0
      const lift = isWalking ? Math.max(0, -Math.cos(walkPhase + stride)) * 4 : 0
      const footX = hipX + swing
      const footY = 152 - lift

      ctx.lineCap = 'round'
      ctx.lineWidth = 10.5
      ctx.strokeStyle = isBackLayer ? '#a84312' : furPattern
      ctx.beginPath()
      ctx.moveTo(hipX, hipY + bob)
      ctx.quadraticCurveTo(hipX + swing * 0.4, (hipY + footY) * 0.5, footX, footY)
      ctx.stroke()

      ctx.fillStyle = isBackLayer ? '#e5c9a8' : '#fff5e8'
      ctx.beginPath()
      ctx.ellipse(footX + 2, footY + 1, 6.5, 4.2, 0, 0, Math.PI * 2)
      ctx.fill()
    }

    // Far-side legs
    drawLeg(58, 122, Math.PI, true)
    drawLeg(106, 122, 0, true)

    // Torso
    ctx.fillStyle = furPattern
    ctx.beginPath()
    ctx.ellipse(84, 114 + bob, 40, 23, -0.05, 0, Math.PI * 2)
    ctx.fill()

    // Hackles — bristling fur spikes along the spine when angry
    if (angry) {
      const spikes = [
        [62, 98 + bob, 3.6, 6.4, -0.35],
        [74, 93 + bob, 3.7, 7.4, -0.22],
        [87, 91.5 + bob, 3.7, 7.8, -0.08],
        [99, 93 + bob, 3.5, 7.2, 0.08],
        [110, 97 + bob, 3.2, 6.2, 0.22],
      ]
      for (const [x, y, hw, h, tilt] of spikes) {
        ctx.fillStyle = furPattern
        ctx.beginPath()
        ctx.moveTo(x - hw, y + 4)
        ctx.lineTo(x + tilt * 6, y - h)
        ctx.lineTo(x + hw, y + 4.4)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = '#b84312'
        ctx.lineWidth = 1.1
        ctx.stroke()
      }
    }

    // Cream chest & underbelly shading
    ctx.fillStyle = 'rgba(255, 240, 218, 0.72)'
    ctx.beginPath()
    ctx.ellipse(94, 126 + bob, 28, 11, -0.08, 0, Math.PI)
    ctx.fill()

    // Near-side legs
    drawLeg(52, 122, 0, false)
    drawLeg(102, 122, Math.PI, false)

    // Claws out — rolling out the nails
    if (claws > 0.02) {
      const clawLen = 8.4 * claws
      const paws = [
        { x: 102, y: 152, back: true },
        { x: 106, y: 152, back: false },
        { x: 52, y: 152, back: false },
      ]
      for (const paw of paws) {
        for (let i = -1; i <= 1; i += 1) {
          const cy = paw.y + 1.2 + i * 2.0
          const front = paw.back ? 0 : 1
          ctx.beginPath()
          ctx.moveTo(paw.x + 4 + front, cy - 1.35)
          ctx.lineTo(paw.x + 5 + front + clawLen, cy + 0.9 + i * 0.8)
          ctx.lineTo(paw.x + 4 + front, cy + 1.35)
          ctx.closePath()
          ctx.fillStyle = tooth
          ctx.fill()
          ctx.strokeStyle = 'rgba(60, 26, 10, 0.72)'
          ctx.lineWidth = 0.65
          ctx.stroke()
        }
      }
    }

    // Head & Neck
    const headX = frontFace ? 118 : 122
    const headY = (frontFace ? 82 : 84) + bob * 0.85

    // Neck ruff
    ctx.fillStyle = '#f7dec0'
    ctx.beginPath()
    ctx.ellipse(frontFace ? 116 : 113, 102 + bob, 16, 15, frontFace ? 0.1 : 0.3, 0, Math.PI * 2)
    ctx.fill()
    if (angry) {
      // bristling cheek / neck ruffs
      ctx.fillStyle = furPattern
      for (const [x, y, dx, dy] of [
        [100, 96, -9, -4],
        [104, 106, -10, 2],
        [108, 114, -9, 5],
      ]) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + dx, y + dy)
        ctx.lineTo(x + 2, y + 6)
        ctx.closePath()
        ctx.fill()
      }
    }

    drawEarSet(ctx, headX, headY, { flat: angry, tilt: angry ? 0.06 : frontFace ? -0.04 : 0 })

    // Main head
    ctx.fillStyle = furPattern
    ctx.beginPath()
    ctx.ellipse(headX, headY, frontFace ? 24 : 23, 20.5, 0, 0, Math.PI * 2)
    ctx.fill()

    // Crown highlight
    ctx.fillStyle = 'rgba(255, 195, 120, 0.24)'
    ctx.beginPath()
    ctx.ellipse(headX - 1, headY - 11, 7.5, 3.4, -0.04, 0, Math.PI * 2)
    ctx.fill()

    drawForeheadM(ctx, headX, headY, 1)

    // Cheek fluff
    ctx.fillStyle = furPattern
    ctx.beginPath()
    ctx.moveTo(headX - 20, headY + 1)
    ctx.lineTo(headX - 29, headY + 4)
    ctx.lineTo(headX - 19, headY + 9)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(headX + 19, headY + 1)
    ctx.lineTo(headX + 28, headY + 5)
    ctx.lineTo(headX + 18, headY + 9)
    ctx.closePath()
    ctx.fill()

    // White muzzle & chin
    ctx.fillStyle = cream
    ctx.beginPath()
    ctx.ellipse(frontFace ? headX : headX + 5, headY + 8, 13, 8.6, 0, 0, Math.PI * 2)
    ctx.fill()

    // Eyes
    const drawEye = (ex, ey, side) => {
      if (loving) {
        // Affectionate heart eyes: soft rose hearts that pulse gently while
        // she munches her treat. No googly sclera, no wobbling pupils.
        const pulse = 1 + Math.sin(time * 6.2 + (side === 'left' ? 0 : 0.9)) * 0.075
        ctx.save()
        ctx.translate(ex + 0.4, ey + 0.3)
        ctx.scale(0.95 * pulse, 0.95 * pulse)
        ctx.beginPath()
        ctx.moveTo(0, 3.7)
        ctx.bezierCurveTo(-5.0, -0.1, -4.9, -4.9, -2.2, -5.1)
        ctx.bezierCurveTo(-0.9, -5.2, 0, -4.2, 0, -3.1)
        ctx.bezierCurveTo(0, -4.2, 0.9, -5.2, 2.2, -5.1)
        ctx.bezierCurveTo(4.9, -4.9, 5.0, -0.1, 0, 3.7)
        ctx.closePath()
        ctx.fillStyle = '#ff5878'
        ctx.fill()
        ctx.strokeStyle = '#7d2038'
        ctx.lineWidth = 0.95
        ctx.lineJoin = 'round'
        ctx.stroke()
        // catchlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
        ctx.beginPath()
        ctx.ellipse(-1.8, -2.4, 0.95, 1.3, -0.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
        return
      }
      if (blink) {
        ctx.strokeStyle = '#5c2208'
        ctx.lineWidth = 1.9
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(ex - 4.5, ey + 0.4)
        ctx.quadraticCurveTo(ex, ey + 2.4, ex + 4.5, ey + 0.4)
        ctx.stroke()
        return
      }

      // Golden amber iris (hot red-orange when angry)
      ctx.fillStyle = angry ? '#ff4a2e' : '#f5b027'
      ctx.beginPath()
      ctx.ellipse(ex, ey, 4.8, 4.4, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(78, 30, 6, 0.55)'
      ctx.lineWidth = 0.8
      ctx.stroke()

      // Feline vertical slit pupil
      ctx.fillStyle = '#111111'
      ctx.beginPath()
      ctx.ellipse(ex + lookX, ey + lookY, 1.6, 3.6, 0, 0, Math.PI * 2)
      ctx.fill()

      // Specular catchlight
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(ex + lookX - 2, ey + lookY - 2.4, 1.4, 1.4)

      if (angry) {
        ctx.strokeStyle = '#4a1a06'
        ctx.lineWidth = 2.4
        ctx.lineCap = 'round'
        ctx.beginPath()
        if (side === 'left') {
          ctx.moveTo(ex - 5.4, ey - 6.6)
          ctx.lineTo(ex + 4.6, ey - 2.8)
        } else {
          ctx.moveTo(ex - 4.6, ey - 2.8)
          ctx.lineTo(ex + 5.4, ey - 6.6)
        }
        ctx.stroke()
      }
    }

    if (loving) {
      // Warm blush on both cheeks for a soft, smitten expression.
      ctx.fillStyle = 'rgba(255, 132, 152, 0.42)'
      ctx.beginPath()
      ctx.ellipse(headX - 16, headY + 7.5, 5.4, 3.1, -0.14, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(headX + 19, headY + 8, 5.4, 3.1, 0.12, 0, Math.PI * 2)
      ctx.fill()
    }

    drawEye(frontFace ? headX - 8 : headX - 4, headY - 1, 'left')
    drawEye(frontFace ? headX + 8 : headX + 11, headY - 1, 'right')

    // Pink nose
    const noseX = frontFace ? headX : headX + 5.5
    const noseY = headY + 5.5
    ctx.fillStyle = nosePink
    ctx.beginPath()
    ctx.moveTo(noseX - 2.6, noseY)
    ctx.lineTo(noseX + 2.8, noseY)
    ctx.lineTo(noseX + 0.1, noseY + 3.2)
    ctx.closePath()
    ctx.fill()

    if (angry) {
      // Snarl with tiny fangs
      ctx.fillStyle = '#2e0e06'
      ctx.beginPath()
      ctx.ellipse(noseX + 0.6, noseY + 7.2, 4.6, 3.4, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = tooth
      ctx.beginPath()
      ctx.moveTo(noseX - 2.8, noseY + 4.6)
      ctx.lineTo(noseX - 0.4, noseY + 4.6)
      ctx.lineTo(noseX - 1.6, noseY + 7.4)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(noseX + 1.2, noseY + 4.6)
      ctx.lineTo(noseX + 3.6, noseY + 4.6)
      ctx.lineTo(noseX + 2.4, noseY + 7.4)
      ctx.closePath()
      ctx.fill()
    } else if (loving) {
      // Sweet little chewing mouth with a happy pink tongue — no fangs, no
      // gawping open jaw. The chew settles and rises softly.
      const chew = 0.5 + 0.5 * Math.sin(time * 8.8)
      const open = 1.0 + chew * 1.5
      ctx.fillStyle = '#5a1a26'
      ctx.beginPath()
      ctx.ellipse(noseX + 0.3, noseY + 5.1 + chew * 0.5, 3.5, open, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ff8fa0'
      ctx.beginPath()
      ctx.ellipse(noseX + 0.3, noseY + 6.2 + chew * 1.1, 2.2, Math.max(0.7, open * 0.52), 0, 0, Math.PI * 2)
      ctx.fill()
      // Up-turned smile corners
      ctx.strokeStyle = 'rgba(92, 34, 8, 0.8)'
      ctx.lineWidth = 1.05
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(noseX - 3.8, noseY + 4.2)
      ctx.quadraticCurveTo(noseX - 4.7, noseY + 5.3, noseX - 3.4, noseY + 5.7)
      ctx.moveTo(noseX + 4.4, noseY + 4.2)
      ctx.quadraticCurveTo(noseX + 5.3, noseY + 5.3, noseX + 4.0, noseY + 5.7)
      ctx.stroke()
    } else {
      drawOmegaMouth(ctx, noseX, noseY, 0.95)
    }

    // Whiskers fan out from the pads beside the nose
    drawWhiskers(ctx, noseX, noseY, {
      left: frontFace ? 21 : 15,
      right: frontFace ? 21 : 24,
    })
  }

  // ----------------------------------------------------------------
  // Sleeping loaf — curled on the sill, head resting, tail hanging
  // ----------------------------------------------------------------
  const drawSleeping = (ctx, { time, wake = 0 }) => {
    const rouse = smooth(0.04, 0.94, wake)
    const headLift = rouse * 9
    const eyeOpen = smooth(0.4, 0.86, wake)
    const breathe = Math.sin(time * 1.5) * 1.25 * (1 - rouse * 0.35)
    const tailSway = Math.sin(time * 1.7) * 3.4 * (0.6 + rouse * 0.5)
    const earTwitch =
      Math.max(0, Math.sin(time * 0.9 - 1.2) ** 24) * 0.07 +
      Math.max(0, Math.sin(wake * Math.PI * 3.2) ** 12) * 0.09

    // Tail draping off the rear-left edge of the sill
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineWidth = 11.5
    ctx.strokeStyle = furPattern
    ctx.beginPath()
    ctx.moveTo(58, 140)
    ctx.bezierCurveTo(38, 136, 22, 138 + tailSway * 0.4, 20, 153 + tailSway)
    ctx.quadraticCurveTo(19.6, 158 + tailSway, 23, 160.5 + tailSway)
    ctx.stroke()
    // darker tail rings
    ctx.strokeStyle = 'rgba(134, 48, 10, 0.55)'
    ctx.lineWidth = 10.5
    for (const [ax, ay, bx, by] of [
      [40, 137, 36, 140],
      [29, 142, 26, 148],
    ]) {
      ctx.beginPath()
      ctx.moveTo(ax, ay + tailSway * 0.2)
      ctx.lineTo(bx, by + tailSway * 0.4)
      ctx.stroke()
    }
    // cream tip
    ctx.strokeStyle = '#fbe0bc'
    ctx.lineWidth = 9.5
    ctx.beginPath()
    ctx.moveTo(20.4, 151 + tailSway)
    ctx.quadraticCurveTo(19.8, 156 + tailSway, 23, 159.5 + tailSway)
    ctx.stroke()
    ctx.restore()

    // Body loaf mound (rises & falls with breathing)
    ctx.fillStyle = furPattern
    ctx.beginPath()
    ctx.moveTo(42, 154)
    ctx.bezierCurveTo(33, 142, 35, 121 + breathe, 51, 111 + breathe)
    ctx.bezierCurveTo(64, 102 + breathe, 86, 100 + breathe, 103, 104 + breathe)
    ctx.bezierCurveTo(118, 108 + breathe, 128, 118, 132, 134)
    ctx.lineTo(134, 154)
    ctx.closePath()
    ctx.fill()

    // Haunch / hind thigh curve
    ctx.fillStyle = furPattern
    ctx.beginPath()
    ctx.ellipse(67, 131 + breathe * 0.4, 24, 21, -0.12, 0, Math.PI * 2)
    ctx.fill()
    ctx.save()
    ctx.strokeStyle = darkStripe
    ctx.lineWidth = 2.3
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(52, 119 + breathe)
    ctx.bezierCurveTo(78, 116 + breathe, 92, 130, 86, 150)
    ctx.stroke()
    ctx.restore()

    // Tabby stripes along the back
    ctx.save()
    ctx.strokeStyle = darkStripe
    ctx.lineWidth = 2.6
    ctx.lineCap = 'round'
    const stripes = [
      [56, 113 + breathe, 57, 126 + breathe * 0.6, 52, 138],
      [72, 107 + breathe, 73, 121 + breathe * 0.5, 68, 133],
      [89, 104 + breathe, 90, 118 + breathe * 0.4, 86, 130],
      [105, 105 + breathe, 106, 117 + breathe * 0.3, 103, 127],
    ]
    stripes.forEach(([x0, y0, cx, cy, x1, y1], i) => {
      ctx.strokeStyle = i % 2 ? deeper : darkStripe
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.quadraticCurveTo(cx + 2, cy, x1, y1)
      ctx.stroke()
    })
    ctx.restore()

    // Cream belly edge + tucked hind paw peeking out
    ctx.fillStyle = creamShade
    ctx.beginPath()
    ctx.ellipse(84, 150.5, 15, 5.2, -0.04, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = cream
    ctx.beginPath()
    ctx.ellipse(80, 153.2, 8.6, 4.1, -0.03, 0, Math.PI * 2)
    ctx.fill()
    drawToes(ctx, 80, 153.2, 9, 2, 0.42)

    // Chest / bib tucked under the chin
    ctx.fillStyle = creamShade
    ctx.beginPath()
    ctx.ellipse(121, 145, 16, 10, -0.06, 0, Math.PI * 2)
    ctx.fill()

    // Front paws tucked together under the chin, reaching right
    ctx.fillStyle = creamShade
    ctx.beginPath()
    ctx.ellipse(136, 153.5, 11.5, 5.4, 0.02, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = cream
    ctx.beginPath()
    ctx.ellipse(147, 152.6, 12.4, 5.6, 0.02, 0, Math.PI * 2)
    ctx.fill()
    drawToes(ctx, 147, 152.6, 12, 2, 0.45)

    // Head resting low, nestled against the body — lifts slowly as she rouses
    const hx = 126 + rouse * 1.5
    const hy = 132 - headLift + breathe * 0.35
    drawEarSet(ctx, hx, hy, { tilt: earTwitch + 0.05 - rouse * 0.04 })

    // head
    ctx.fillStyle = furPattern
    ctx.beginPath()
    ctx.ellipse(hx, hy, 21.5, 18.4, 0, 0, Math.PI * 2)
    ctx.fill()
    // crown highlight
    ctx.fillStyle = 'rgba(255, 195, 120, 0.24)'
    ctx.beginPath()
    ctx.ellipse(hx + 1, hy - 10, 7, 3.1, -0.03, 0, Math.PI * 2)
    ctx.fill()
    drawForeheadM(ctx, hx, hy, 0.92, 0.95)

    // cheek fluff
    ctx.fillStyle = furPattern
    ctx.beginPath()
    ctx.moveTo(hx - 19, hy + 1)
    ctx.lineTo(hx - 27, hy + 4.5)
    ctx.lineTo(hx - 17.5, hy + 9)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(hx + 19, hy - 0.5)
    ctx.lineTo(hx + 26.5, hy + 3)
    ctx.lineTo(hx + 18.5, hy + 8)
    ctx.closePath()
    ctx.fill()

    // cream muzzle
    ctx.fillStyle = cream
    ctx.beginPath()
    ctx.ellipse(hx + 8, hy + 8.4, 13, 8.6, 0, 0, Math.PI * 2)
    ctx.fill()

    // Eyes: closed content arcs while deeply asleep, then heavy half-lidded
    // amber eyes that slowly peel open as she rouses.
    ctx.save()
    ctx.lineCap = 'round'
    if (eyeOpen < 0.04) {
      ctx.strokeStyle = ink
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(hx - 10.4, hy - 1.4)
      ctx.quadraticCurveTo(hx - 5.8, hy + 2.9, hx - 1.4, hy - 1.0)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(hx + 4.4, hy - 2.2)
      ctx.quadraticCurveTo(hx + 8.8, hy + 2.0, hx + 13.0, hy - 1.6)
      ctx.stroke()
    } else {
      const eyeH = 1.2 + eyeOpen * 3.1
      for (const [ex, ey, tilt] of [
        [hx - 6.2, hy - 1.2, -0.08],
        [hx + 8.6, hy - 1.6, 0.06],
      ]) {
        ctx.save()
        ctx.translate(ex, ey)
        ctx.rotate(tilt)
        ctx.fillStyle = '#f2a81f'
        ctx.beginPath()
        ctx.ellipse(0, 0, 4.3, eyeH, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = 'rgba(78, 30, 6, 0.55)'
        ctx.lineWidth = 0.7
        ctx.stroke()
        ctx.fillStyle = '#111111'
        ctx.beginPath()
        ctx.ellipse(0.3, 0.3, 1.35, Math.min(2.5, eyeH * 0.74), 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(-1.8, -1.8, 1.1, 1.1)
        // heavy sleepy upper lid
        ctx.strokeStyle = ink
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(-4.9, -eyeH - 0.8)
        ctx.quadraticCurveTo(0, -eyeH - 2.1, 4.9, -eyeH - 0.8)
        ctx.stroke()
        ctx.restore()
      }
    }
    ctx.restore()

    // pink nose + omega mouth
    const nx = hx + 9
    const ny = hy + 4.8
    ctx.fillStyle = nosePink
    ctx.beginPath()
    ctx.moveTo(nx - 2.7, ny)
    ctx.lineTo(nx + 2.7, ny)
    ctx.lineTo(nx, ny + 3.0)
    ctx.closePath()
    ctx.fill()
    drawOmegaMouth(ctx, nx, ny + 0.4, 0.9)

    // whiskers
    drawWhiskers(ctx, nx, ny, { left: 15, right: 24 })
  }

  // ----------------------------------------------------------------
  // Stretch + yawn — rises from the loaf into a big morning stretch
  // ----------------------------------------------------------------
  const drawStretching = (ctx, { time }) => {
    const t = clamp01(time / CAT_ANIM.stretching.duration)
    const rise = smooth(0.02, 0.34, t)
    const reach = smooth(0.06, 0.46, t) * (1 - smooth(0.7, 0.92, t) * 0.88)
    const yawn = smooth(0.26, 0.44, t) * (1 - smooth(0.7, 0.92, t))
    const relax = smooth(0.86, 1, t)
    const settle = smooth(0.7, 0.93, t)
    const strain = Math.sin(t * 46) * 0.5 * yawn
    const sway = Math.sin(time * 3.1) * 1.6

    // ---- Tail: moves from hanging off the sill to a tall happy curl ----
    const p0 = { x: lerp(58, 60, rise), y: lerp(140, 108, rise) - relax * 5 }
    const c1 = { x: lerp(38, 34, rise), y: lerp(136, 102, rise) - relax * 4 }
    const c2 = { x: lerp(22, 24, rise), y: lerp(140 + 1.5, 66, rise) }
    const p3 = { x: lerp(20, 40 + sway, rise), y: lerp(155 + sway, 48 + sway, rise) + relax * 8 }
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineWidth = 11.2
    ctx.strokeStyle = furPattern
    ctx.beginPath()
    ctx.moveTo(p0.x, p0.y)
    ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, p3.x, p3.y)
    ctx.stroke()
    // cream tip at the end of the tail
    ctx.strokeStyle = '#fbe0bc'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(lerp(p3.x, c2.x, 0.22), lerp(p3.y, c2.y, 0.22))
    ctx.lineTo(p3.x, p3.y)
    ctx.stroke()
    ctx.restore()

    // ---- Hind legs (appear as she pushes her rump up) ----
    if (rise > 0.08) {
      const hipY = 126 - 14 * rise
      const legAlpha = smooth(0.08, 0.4, rise)
      ctx.save()
      ctx.globalAlpha = legAlpha
      ctx.lineCap = 'round'
      ctx.lineWidth = 10.5
      ctx.strokeStyle = '#a84312'
      ctx.beginPath()
      ctx.moveTo(82, hipY + 4)
      ctx.quadraticCurveTo(85, 140, 86, 151)
      ctx.stroke()
      ctx.fillStyle = '#e5c9a8'
      ctx.beginPath()
      ctx.ellipse(89, 152.5, 6.3, 4.2, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = furPattern
      ctx.beginPath()
      ctx.moveTo(64, hipY + 2)
      ctx.quadraticCurveTo(63, 140, 60, 151)
      ctx.stroke()
      ctx.fillStyle = '#fff5e8'
      ctx.beginPath()
      ctx.ellipse(62, 152.5, 6.8, 4.4, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // ---- Body mound: rump lifts high, chest dips low, paws reach ahead ----
    // As the yawn finishes she settles back over her paws so the hand-off to
    // the standing idle pose is a smooth, continuous motion.
    const rumpLift = 20 * rise * (1 - settle * 0.55)
    const backDip = 5 * rise * (1 - settle * 0.35)
    ctx.fillStyle = furPattern
    ctx.beginPath()
    ctx.moveTo(45, 154)
    ctx.bezierCurveTo(36, 142, 38, 118 - rumpLift, 56, 108 - rumpLift)
    ctx.bezierCurveTo(72, 99 - rumpLift, 92, 100 - rumpLift * 0.55, 108, 113 - backDip)
    ctx.bezierCurveTo(120, 122 - backDip * 0.3, 130, 134, 126, 146)
    ctx.lineTo(124, 154)
    ctx.closePath()
    ctx.fill()

    // haunch hint
    ctx.save()
    ctx.strokeStyle = darkStripe
    ctx.lineWidth = 2.2
    ctx.lineCap = 'round'
    ctx.globalAlpha = 0.9
    ctx.beginPath()
    ctx.moveTo(53, 116 - rumpLift * 0.95)
    ctx.bezierCurveTo(78, 110 - rumpLift * 0.95, 90, 126 - rumpLift * 0.45, 84, 148)
    ctx.stroke()
    ctx.restore()

    // stripes following the stretching back
    ctx.save()
    ctx.strokeStyle = darkStripe
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    const stripes = [
      [60, 110 - rumpLift, 61, 123 - rumpLift * 0.8, 56, 137 - rumpLift * 0.3],
      [76, 102 - rumpLift * 0.85, 77, 116 - rumpLift * 0.7, 72, 131 - rumpLift * 0.25],
      [92, 101 - rumpLift * 0.45, 93, 114 - rumpLift * 0.35, 89, 128],
      [107, 110 - backDip, 108, 120 - backDip * 0.6, 105, 131],
    ]
    stripes.forEach(([x0, y0, cx, cy, x1, y1], i) => {
      ctx.strokeStyle = i % 2 ? deeper : darkStripe
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.quadraticCurveTo(cx + 2, cy, x1, y1)
      ctx.stroke()
    })
    ctx.restore()

    // cream chest / bib under the lowered chest
    ctx.fillStyle = creamShade
    ctx.beginPath()
    ctx.ellipse(119, 142, 14, 9, -0.1, 0, Math.PI * 2)
    ctx.fill()

    // ---- Front legs stretching far forward across the sill ----
    const pawX = lerp(132, 156, reach)
    const pawY = lerp(152.5, 153.2, reach) + settle * 1.2
    ctx.save()
    ctx.lineCap = 'round'
    // far leg
    ctx.lineWidth = 9.8
    ctx.strokeStyle = '#c98854'
    ctx.beginPath()
    ctx.moveTo(113, 137)
    ctx.quadraticCurveTo(lerp(124, 139, reach), 145, pawX - 8, pawY - 0.8)
    ctx.stroke()
    ctx.fillStyle = '#ead0af'
    ctx.beginPath()
    ctx.ellipse(pawX - 6, pawY, 6.4, 3.9, 0, 0, Math.PI * 2)
    ctx.fill()

    // near leg
    ctx.lineWidth = 10.5
    ctx.strokeStyle = furPattern
    ctx.beginPath()
    ctx.moveTo(119, 137)
    ctx.quadraticCurveTo(lerp(130, 146, reach), 146.5, pawX + 2, pawY)
    ctx.stroke()
    ctx.fillStyle = cream
    ctx.beginPath()
    ctx.ellipse(pawX + 5, pawY + 0.4, 7.2, 4.3, 0.02, 0, Math.PI * 2)
    ctx.fill()
    drawToes(ctx, pawX + 5, pawY + 0.4, 7.5, 2, 0.42)
    ctx.restore()

    // ---- Head: tilts up and yawns, then levels out toward the stand pose ----
    const hx = 129 + 3 * rise + strain * 0.4 - settle * 7
    const hy = 133 - 11.5 * rise + strain * 0.5 - settle * 2
    const tilt = -(0.04 + 0.16 * rise + 0.04 * yawn) * (1 - settle * 0.86)

    ctx.save()
    ctx.translate(hx, hy)
    ctx.rotate(tilt)

    // ears (pull back a touch while yawning)
    const earBack = yawn * 0.16
    drawEarSet(ctx, 0, 0, { tilt: earBack })

    // head
    ctx.fillStyle = furPattern
    ctx.beginPath()
    ctx.ellipse(0, 0, 21.3, 18.6, 0, 0, Math.PI * 2)
    ctx.fill()
    // crown highlight
    ctx.fillStyle = 'rgba(255, 195, 120, 0.24)'
    ctx.beginPath()
    ctx.ellipse(1, -10, 7, 3.1, -0.03, 0, Math.PI * 2)
    ctx.fill()
    drawForeheadM(ctx, 0, 0, 0.94, 0.95)

    // cheek fluff
    ctx.fillStyle = furPattern
    ctx.beginPath()
    ctx.moveTo(-19, 1)
    ctx.lineTo(-27, 4.5)
    ctx.lineTo(-17.5, 9)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(19, -0.5)
    ctx.lineTo(26.5, 3)
    ctx.lineTo(18.5, 8)
    ctx.closePath()
    ctx.fill()

    // cream muzzle
    ctx.fillStyle = cream
    ctx.beginPath()
    ctx.ellipse(8, 8.4, 13, 8.6, 0, 0, Math.PI * 2)
    ctx.fill()

    // eyes: squeezed tight while yawning, otherwise closed/content
    ctx.save()
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.65
    ctx.lineCap = 'round'
    if (yawn > 0.18) {
      ctx.beginPath()
      ctx.moveTo(-11.4, -0.2)
      ctx.quadraticCurveTo(-6.6, -4.6, -2.0, -0.6)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(3.2, -1.2)
      ctx.quadraticCurveTo(7.8, -5.3, 12.6, -1.4)
      ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.moveTo(-10.4, -1.4)
      ctx.quadraticCurveTo(-5.8, 2.9, -1.4, -1.0)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(4.4, -2.2)
      ctx.quadraticCurveTo(8.8, 2.0, 13.0, -1.6)
      ctx.stroke()
    }
    ctx.restore()

    // pink nose
    const nx = 9
    const ny = 4.8
    ctx.fillStyle = nosePink
    ctx.beginPath()
    ctx.moveTo(nx - 2.7, ny)
    ctx.lineTo(nx + 2.7, ny)
    ctx.lineTo(nx, ny + 3.0)
    ctx.closePath()
    ctx.fill()

    if (yawn > 0.05) {
      // wide-open yawn
      const mouthY = ny + 4.2
      ctx.save()
      ctx.fillStyle = '#3a1208'
      ctx.beginPath()
      ctx.ellipse(nx - 0.4, mouthY + 1.5 + yawn * 1.6, 3.4 + yawn * 2.9, 1.6 + yawn * 6.2, 0.14, 0, Math.PI * 2)
      ctx.fill()
      // tongue
      ctx.fillStyle = '#ef8a8a'
      ctx.beginPath()
      ctx.ellipse(nx - 1.6, mouthY + 3.4 + yawn * 3.6, 1.6 + yawn * 1.7, 1.0 + yawn * 2.5, 0.14, 0, Math.PI * 2)
      ctx.fill()
      // tiny fangs
      ctx.fillStyle = tooth
      ctx.beginPath()
      ctx.moveTo(nx - 4.0, mouthY - 0.6)
      ctx.lineTo(nx - 2.3, mouthY - 0.2)
      ctx.lineTo(nx - 3.3, mouthY + 1.8 + yawn)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(nx + 2.0, mouthY - 0.8)
      ctx.lineTo(nx + 3.7, mouthY - 0.9)
      ctx.lineTo(nx + 2.9, mouthY + 1.4 + yawn)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    } else {
      drawOmegaMouth(ctx, nx, ny + 0.4, 0.9)
    }

    drawWhiskers(ctx, nx, ny, { left: 15, right: 24 })
    ctx.restore()
  }

  // ----------------------------------------------------------------
  // Window attack — deep crouch, charging launch, paw impact at 0.47
  // (~1400ms), strain through the shatter at 0.62 (~1850ms), recoil.
  // ----------------------------------------------------------------
  const drawLeaping = (ctx, { time }) => {
    const p = clamp01(time / CAT_ANIM.leaping.duration)
    const crouch = smooth(0.02, 0.12, p) * (1 - smooth(0.14, 0.26, p))
    const leanBack = smooth(0, 0.08, p) * (1 - smooth(0.1, 0.22, p))
    const lunge = smooth(0.2, 0.47, p) * (1 - smooth(0.66, 0.94, p))
    const arm = smooth(0.24, 0.47, p) * (1 - smooth(0.6, 0.84, p))
    const strike = smooth(0.41, 0.47, p) * (1 - smooth(0.52, 0.66, p))
    const settle = smooth(0.66, 0.94, p)
    const shake = Math.sin(time * 62) * 0.55 * strike

    // Speed streaks and kicked-up dust behind the charging pounce.
    if (lunge > 0.06) {
      ctx.save()
      ctx.lineCap = 'round'
      const streakA = clamp01(lunge) * (1 - settle)
      for (let i = 0; i < 5; i += 1) {
        const y = 88 + i * 10 + Math.sin(i * 1.7 + time * 9) * 1.5
        const len = (18 + i * 4) * streakA
        ctx.strokeStyle = `rgba(255, 236, 198, ${(0.4 * streakA).toFixed(3)})`
        ctx.lineWidth = 1.7 - i * 0.16
        ctx.beginPath()
        ctx.moveTo(54 - len, y)
        ctx.lineTo(54 + 2, y - 1.5)
        ctx.stroke()
      }
      // little dust puffs at the launch point
      ctx.fillStyle = `rgba(214, 196, 166, ${(0.28 * streakA).toFixed(3)})`
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath()
        ctx.arc(56 + i * 7 - lunge * 12, 150 - i * 5 - lunge * 4, 4.5 - i * 0.7, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    // Body: crouch deep like a spring, then launch up-right with the spine
    // stretched and the head tilted toward the glass.
    ctx.save()
    const pivotX = 82
    const pivotY = 128
    ctx.translate(pivotX, pivotY)
    ctx.translate(0, 9 * crouch - 9 * lunge)
    ctx.rotate(0.07 * leanBack + 0.05 * crouch - 0.34 * lunge)
    ctx.scale(
      1 + 0.08 * crouch - 0.04 * lunge + 0.03 * strike,
      1 - 0.15 * crouch + 0.1 * lunge,
    )
    ctx.translate(-pivotX, -pivotY)

    drawStanding(ctx, {
      walking: false,
      walkPhase: 0,
      time,
      mood: 'angry',
      lookX: 1.1 * arm,
      lookY: -0.7 * arm,
      blink: false,
      claws: 1,
      loving: false,
    })
    ctx.restore()

    // Forelegs reach out in unscaled space so the striking paw always lands on
    // the glass impact point (view 157, 82) while the head stays clear of it.
    const drawPawArm = (reach, lift, scale, back) => {
      const shoulder = { x: lerp(112, 104, lunge), y: lerp(112, 94, lunge) }
      const rest = back ? { x: 114, y: 126 } : { x: 118, y: 130 }
      const hit = back ? { x: 147, y: 92 } : { x: 157, y: 82 }
      const r = clamp01(reach)
      const pawX = lerp(rest.x, hit.x, r) + shake
      const pawY = lerp(rest.y, hit.y, r) - Math.sin(r * Math.PI) * 11 * lift
      const ctrlX = lerp(shoulder.x, pawX, 0.5)
      const ctrlY = lerp(shoulder.y, pawY, 0.5) - (4 * r + 7 * lift) * lift
      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      // dark outline under the fur for crisp silhouette
      ctx.strokeStyle = 'rgba(74, 26, 8, 0.85)'
      ctx.lineWidth = (11.6 + 2) * scale
      ctx.beginPath()
      ctx.moveTo(shoulder.x, shoulder.y)
      ctx.quadraticCurveTo(ctrlX, ctrlY, pawX, pawY)
      ctx.stroke()
      ctx.strokeStyle = back ? '#bd5a20' : furPattern
      ctx.lineWidth = 11.6 * scale
      ctx.beginPath()
      ctx.moveTo(shoulder.x, shoulder.y)
      ctx.quadraticCurveTo(ctrlX, ctrlY, pawX, pawY)
      ctx.stroke()

      // cream paw mitten
      const angle = Math.atan2(pawY - ctrlY, pawX - ctrlX)
      ctx.translate(pawX, pawY)
      ctx.rotate(angle + shake * 0.02)
      ctx.fillStyle = back ? '#ecd3b4' : cream
      ctx.beginPath()
      ctx.ellipse(1.8 * scale, 0, 8.2 * scale, 6.1 * scale, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(96, 46, 18, 0.72)'
      ctx.lineWidth = 1
      ctx.stroke()
      // toe beans hint
      ctx.strokeStyle = 'rgba(120, 62, 26, 0.45)'
      ctx.lineWidth = 0.8
      ctx.beginPath()
      ctx.moveTo(4.2 * scale, -2.6 * scale)
      ctx.lineTo(6.2 * scale, -2.4 * scale)
      ctx.moveTo(4.6 * scale, 0)
      ctx.lineTo(6.8 * scale, 0)
      ctx.moveTo(4.2 * scale, 2.4 * scale)
      ctx.lineTo(6.2 * scale, 2.3 * scale)
      ctx.stroke()

      // claws out
      if (reach > 0.22) {
        const clawLen = 7.6 * clamp01((reach - 0.22) / 0.4) * scale
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath()
          ctx.moveTo(6.2 * scale, 1.6 + i * 2.4)
          ctx.lineTo(6.2 * scale + clawLen, 2.7 + i * 3.3 * scale)
          ctx.lineTo(6.2 * scale, 1.6 + i * 2.4 + 1.7 * scale)
          ctx.closePath()
          ctx.fillStyle = tooth
          ctx.fill()
          ctx.strokeStyle = 'rgba(56, 24, 8, 0.75)'
          ctx.lineWidth = 0.6
          ctx.stroke()
        }
        // swipe smear trailing off the paw
        if (reach > 0.5 && lunge > 0.25) {
          ctx.strokeStyle = `rgba(255, 244, 220, ${(0.5 * lunge).toFixed(3)})`
          ctx.lineWidth = 1.2
          for (let i = -1; i <= 1; i += 1) {
            ctx.beginPath()
            ctx.moveTo(-10 - i * 3, i * 5.2)
            ctx.lineTo(-26 - i * 4, i * 6.4 + 1)
            ctx.stroke()
          }
        }
      }
      ctx.restore()
    }

    drawPawArm(arm * 0.86, 0.55, 0.88, true)
    drawPawArm(arm, 1, 1, false)

    // impact glint at the moment the paw lands
    if (strike > 0.02) {
      const gx = 157.5
      const gy = 81
      ctx.save()
      ctx.translate(gx, gy)
      ctx.strokeStyle = `rgba(255, 252, 235, ${(0.95 * strike).toFixed(3)})`
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.9 * strike).toFixed(3)})`
      ctx.lineCap = 'round'
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 + 0.35
        const r1 = 7 + 4 * strike
        const r2 = r1 + (i % 2 === 0 ? 11 : 6) * strike
        ctx.lineWidth = i % 2 === 0 ? 2 : 1.2
        ctx.beginPath()
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1)
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2)
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(0, 0, 3.5 + 3 * strike, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // tiny landing settle
    if (settle > 0 && settle < 1) {
      ctx.save()
      ctx.fillStyle = `rgba(210, 190, 160, ${(0.22 * settle * (1 - settle) * 4).toFixed(3)})`
      ctx.beginPath()
      ctx.ellipse(84, 155, 48 + 8 * settle, 5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  // ----------------------------------------------------------------
  // Public paint
  // ----------------------------------------------------------------
  const layerA = document.createElement('canvas')
  layerA.width = gridSize
  layerA.height = gridSize
  const layerACtx = layerA.getContext('2d')
  const layerB = document.createElement('canvas')
  layerB.width = gridSize
  layerB.height = gridSize
  const layerBCtx = layerB.getContext('2d')

  const drawPose = (ctx, opts = {}) => {
    const {
      dir = 1,
      walking = false,
      walkPhase = 0,
      time = 0,
      mood = 'awake',
      lookX = 0,
      lookY = 0,
      blink = false,
      wake = 0,
    } = opts
    const G = gridSize
    ctx.clearRect(0, 0, G, G)
    ctx.save()

    if (dir === -1) {
      ctx.translate(G, 0)
      ctx.scale(-1, 1)
    }

    if (mood === 'sleeping' || mood === 'stirring') {
      drawSleeping(ctx, { time, wake: mood === 'stirring' ? wake : 0 })
    } else if (mood === 'stretching' || mood === 'yawning') {
      drawStretching(ctx, { time })
    } else if (mood === 'leaping') {
      drawLeaping(ctx, { time })
    } else if (mood === 'looking') {
      drawStanding(ctx, {
        walking: false,
        walkPhase: 0,
        time,
        mood: 'awake',
        lookX,
        lookY,
        blink,
        claws: 0,
        loving: false,
        frontFace: true,
      })
    } else {
      const angry = mood === 'angry'
      const claws = mood === 'angry' ? clamp01((time - 0.12) / 0.42) : 0
      drawStanding(ctx, {
        walking,
        walkPhase,
        time,
        mood: angry ? 'angry' : 'awake',
        lookX,
        lookY,
        blink,
        claws,
        loving: mood === 'eating',
      })
    }

    ctx.restore()
  }

  const paint = (opts = {}) => {
    drawPose(offCtx, opts)
  }

  // Cross-dissolve between two poses into the offscreen buffer so cached
  // frames can hand off from one mood to the next without a hard cut.
  const paintBlend = (optsA, optsB, alpha = 0.5) => {
    const G = gridSize
    const a = clamp01(alpha)
    drawPose(layerACtx, optsA)
    drawPose(layerBCtx, optsB)
    offCtx.clearRect(0, 0, G, G)
    if (a < 1) {
      offCtx.globalAlpha = 1 - a
      offCtx.drawImage(layerA, 0, 0)
    }
    if (a > 0) {
      offCtx.globalAlpha = a
      offCtx.drawImage(layerB, 0, 0)
    }
    offCtx.globalAlpha = 1
  }

  /**
   * Resample the current offscreen painting into a crisp grid-sized pixel
   * canvas (one cell = one pixel) plus its alpha hit-mask.
   */
  const snapshot = () => {
    const G = gridSize
    const src = offCtx.getImageData(0, 0, G, G).data
    const out = new ImageData(G, G)
    const dst = out.data
    const hitMask = new Uint8Array(G * G)

    for (let y = 0; y < G; y += 1) {
      const rowOffset = y * G
      for (let x = 0; x < G; x += 1) {
        const cell = rowOffset + x
        const idx = cell * 4
        const alpha = src[idx + 3]
        if (alpha < 30) continue

        const bay = BAYER_4X4[y & 3][x & 3]
        const n = fuzz[cell]
        const tone = bay * 30 + n * 13

        let r = src[idx] + tone
        let g = src[idx + 1] + tone * 0.82
        let b = src[idx + 2] + tone * 0.6

        if (n > 0.86 && bay > 0.1) {
          r += 26
          g += 20
          b += 10
        }

        dst[idx] = r < 0 ? 0 : r > 255 ? 255 : r
        dst[idx + 1] = g < 0 ? 0 : g > 255 ? 255 : g
        dst[idx + 2] = b < 0 ? 0 : b > 255 ? 255 : b
        const aq = alpha > 210 ? 247 : alpha > 140 ? 184 : 117
        dst[idx + 3] = aq
        hitMask[cell] = 1
      }
    }

    const canvas = document.createElement('canvas')
    canvas.width = G
    canvas.height = G
    const cctx = canvas.getContext('2d')
    cctx.putImageData(out, 0, 0)
    return { canvas, hitMask }
  }

  return { paint, paintBlend, snapshot }
}

// ------------------------------------------------------------------
// Module-level frame cache shared by every cat on the page
// ------------------------------------------------------------------
const painterCache = new Map()
const frameCache = new Map()

const getPainter = (gridSize) => {
  if (typeof document === 'undefined') return null
  let painter = painterCache.get(gridSize)
  if (!painter) {
    painter = createGingerCatPainter(gridSize)
    if (painter) painterCache.set(gridSize, painter)
  }
  return painter
}

export const getCatFrameCount = (mood, walking = false) => {
  const spec = CAT_ANIM[resolveMood(mood, walking)] ?? CAT_ANIM.awake
  return spec.frames
}

export const isLoopingMood = (mood, walking = false) => {
  const spec = CAT_ANIM[resolveMood(mood, walking)] ?? CAT_ANIM.awake
  return spec.loop !== false
}

export function getGingerCatFrame({ gridSize = CAT_GRID, mood = 'awake', frame = 0, walking = false } = {}) {
  const resolved = resolveMood(mood, walking)
  const spec = CAT_ANIM[resolved]
  const count = spec.frames
  const f = ((Math.floor(frame) % count) + count) % count
  const key = `${gridSize}|${resolved}|${f}`
  const cached = frameCache.get(key)
  if (cached) return cached

  const painter = getPainter(gridSize)
  if (!painter) return null

  const time = (f / count) * spec.duration
  if (resolved === 'walk') {
    painter.paint({
      dir: 1,
      walking: true,
      walkPhase: (f / count) * Math.PI * 4,
      time,
      mood: 'awake',
    })
  } else if (resolved === 'awake') {
    painter.paint({
      dir: 1,
      walking: false,
      time,
      mood: 'awake',
      blink: time > 2.25 && time < 2.5,
    })
  } else if (resolved === 'stirring') {
    painter.paint({
      dir: 1,
      walking: false,
      time,
      mood: 'stirring',
      wake: clamp01(time / spec.duration),
    })
  } else if (resolved === 'looking') {
    // Wide-eyed gaze straight at the visitor before she snaps angry.
    const t = clamp01(time / spec.duration)
    const lookX = t < 0.3 ? lerp(0.8, 0, t / 0.3) : 0
    const lookY = t > 0.65 ? -0.35 : 0
    painter.paint({
      dir: 1,
      walking: false,
      time,
      mood: 'looking',
      lookX,
      lookY,
      blink: time > 0.95 && time < 1.15,
    })
  } else if (resolved === 'stretching') {
    // Solid opaque stretch + yawn (no alpha cross-dissolve ghosting).
    painter.paint({ dir: 1, walking: false, time, mood: 'stretching' })
  } else if (resolved === 'angry') {
    // Solid opaque angry hiss with claws rolling out.
    painter.paint({ dir: 1, walking: false, time, mood: 'angry' })
  } else if (resolved === 'leaping') {
    painter.paint({ dir: 1, walking: false, time, mood: 'leaping' })
  } else {
    painter.paint({ dir: 1, walking: false, time, mood: resolved })
  }

  const entry = { ...painter.snapshot(), spec, resolved }
  frameCache.set(key, entry)
  return entry
}

/**
 * Warm the shared frame cache in tiny idle slices so the first wake-up or
 * mood change never pays the paint + dither cost on a visible frame.
 */
export function preloadGingerCatMoods(moods = ['sleeping', 'awake', 'walk', 'eating']) {
  if (typeof window === 'undefined') return () => {}
  const queue = []
  for (const mood of moods) {
    const resolved = resolveMood(mood, mood === 'walk')
    const spec = CAT_ANIM[resolved]
    if (!spec) continue
    for (let f = 0; f < spec.frames; f += 1) queue.push({ resolved, frame: f })
  }

  let cancelled = false
  let timer = 0
  let idleId = 0

  const schedule = () => {
    if (cancelled) return
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(step, { timeout: 120 })
    } else {
      timer = window.setTimeout(step, 20)
    }
  }

  // Warm the cache in short time-sliced chunks so we never block input or paint.
  const step = () => {
    timer = 0
    idleId = 0
    if (cancelled) return
    const startedAt = performance.now()
    let worked = 0
    while (queue.length > 0 && worked < 4 && performance.now() - startedAt < 5) {
      const item = queue.shift()
      getGingerCatFrame({
        mood: item.resolved,
        frame: item.frame,
        walking: item.resolved === 'walk',
      })
      worked += 1
    }
    if (queue.length > 0) schedule()
  }

  schedule()

  return () => {
    cancelled = true
    if (timer) window.clearTimeout(timer)
    if (idleId && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleId)
    }
  }
}
