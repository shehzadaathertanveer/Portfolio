import { useEffect, useRef, useState } from 'react'
import { playSfx } from '../../utils/sound'
import GlitchChaos from './GlitchChaos'

// Fits exactly inside the 2000ms CHAOS phase.
const TOTAL = 2000
const BURST_AT = 20
const WHITE_HANDOFF_MS = 180
const FADE_OUT_MS = 260
const GRAVITY = 420
const MAX_PARTICLES = 52

// Electric purple / red / green plus hot white and a little antique gold.
const NEON = ['255, 45, 85', '57, 255, 136', '180, 92, 255', '255, 255, 255', '255, 209, 102', '92, 225, 230']
const NEON_RGB = NEON.map((color) => `rgb(${color})`)
const PALETTE = [
  ...NEON,
  ...NEON,
  ...NEON,
  '255, 45, 85',
  '57, 255, 136',
  '180, 92, 255',
  '255, 250, 238',
  '230, 210, 164',
]
const PALETTE_RGB = PALETTE.map((color) => `rgb(${color})`)

const SHOCK_RINGS = [
  { start: 30, dur: 640, rgb: '255, 255, 255' },
  { start: 250, dur: 620, rgb: '180, 92, 255' },
  { start: 470, dur: 580, rgb: '255, 45, 85' },
  { start: 700, dur: 540, rgb: '57, 255, 136' },
]

const easeOutCubic = (t) => 1 - (1 - t) ** 3
const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

// Small deterministic hash so glitch beats are stable within a frame index.
const beatRand = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

const spawnBurst = (ix, iy) => {
  const particles = []
  for (let i = 0; i < MAX_PARTICLES; i += 1) {
    const angle = Math.random() * Math.PI * 2
    const speed = 140 + Math.random() * 1180
    const life = 0.42 + Math.random() * 0.9
    particles.push({
      x: ix + (Math.random() - 0.5) * 30,
      y: iy + (Math.random() - 0.5) * 30,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 90,
      size: 2 + Math.floor(Math.random() * 5) * 2,
      life,
      maxLife: life,
      rgb: PALETTE_RGB[Math.floor(Math.random() * PALETTE_RGB.length)],
    })
  }
  return particles
}

const buildLasers = (width, height, ix, iy) => {
  const len = Math.hypot(width, height) * 1.55
  const burst = [0, 1, 2, 3].map((i) => ({
    start: 0,
    duration: 340 + Math.random() * 240,
    cx: ix,
    cy: iy,
    angle: (Math.PI / 4) * i + Math.random() * 0.4,
    len,
    rgb: NEON_RGB[i % 4],
    width: 3 + Math.random() * 3.5,
    drift: (Math.random() - 0.5) * 3,
    burst: true,
  }))
  const sweeping = Array.from({ length: 5 }, (_, i) => ({
    start: 70 + i * 250 + Math.random() * 60,
    duration: 260 + Math.random() * 260,
    cx: width * (0.08 + Math.random() * 0.84),
    cy: height * (0.1 + Math.random() * 0.8),
    angle: Math.random() * Math.PI,
    len,
    rgb: NEON_RGB[(i + 1) % 6],
    width: 1.8 + Math.random() * 3.6,
    drift: (Math.random() - 0.5) * 2.2,
    burst: false,
  }))
  return [...burst, ...sweeping]
}

// Flat stroked beams: no per-frame gradients or shadowBlur, just three cheap
// composited strokes (soft halo, colored core, hot white center).
const drawLaser = (ctx, laser, e, fade) => {
  const lt = e - laser.start
  if (lt < 0 || lt > laser.duration) return
  const lp = lt / laser.duration
  const alpha = Math.sin(Math.PI * lp) * fade
  if (alpha <= 0.01) return
  const angle = laser.angle + lp * laser.drift
  const half = laser.len / 2
  const dx = Math.cos(angle) * half
  const dy = Math.sin(angle) * half
  const x1 = laser.cx - dx
  const y1 = laser.cy - dy
  const x2 = laser.cx + dx
  const y2 = laser.cy + dy

  ctx.strokeStyle = laser.rgb
  ctx.globalAlpha = alpha * 0.2
  ctx.lineWidth = laser.width * (laser.burst ? 6 : 4)
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()

  ctx.globalAlpha = alpha
  ctx.lineWidth = laser.width * (0.72 + 0.4 * Math.sin(Math.PI * lp))
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()

  ctx.strokeStyle = '#ffffff'
  ctx.globalAlpha = alpha * 0.55
  ctx.lineWidth = Math.max(0.7, laser.width * 0.32)
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

// Digital shock rings radiating from the breach point (pure lines, no shards).
const drawShockRings = (ctx, e, ix, iy, maxR, fade) => {
  for (const ring of SHOCK_RINGS) {
    const p = (e - ring.start) / ring.dur
    if (p < 0 || p > 1) continue
    const radius = 16 + easeOutCubic(p) * maxR
    const alpha = (1 - p) * 0.85 * fade
    if (alpha <= 0.01) continue
    ctx.strokeStyle = `rgb(${ring.rgb})`
    ctx.globalAlpha = alpha * 0.32
    ctx.lineWidth = 10 * (1 - p) + 2
    ctx.beginPath()
    ctx.arc(ix, iy, radius, 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = alpha
    ctx.lineWidth = 3.5 * (1 - p) + 0.8
    ctx.beginPath()
    ctx.arc(ix, iy, radius, 0, Math.PI * 2)
    ctx.stroke()
  }
}

// Where the cat punched the glass (same point as WindowBreak).
const readWindowImpact = (width, height) => {
  const stage = document.querySelector('.window-stage')
  if (stage) {
    const rect = stage.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: rect.left + (398 / 600) * rect.width,
        y: rect.top + (416 / 780) * rect.height,
      }
    }
  }
  return { x: width * 0.5, y: height * 0.44 }
}

const ShatterCanvas = () => {
  const canvasRef = useRef(null)
  const [reduced] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    if (reduced) return undefined

    const ctx = canvas.getContext('2d')
    const width = window.innerWidth
    const height = window.innerHeight
    // 1.25x keeps the neon edges crisp without paying for 4K fill rates.
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25)
    canvas.width = Math.floor(width * dpr)
    canvas.height = Math.floor(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const raw = readWindowImpact(width, height)
    const ix = clamp(raw.x, width * 0.1, width * 0.9)
    const iy = clamp(raw.y, height * 0.1, height * 0.9)
    const maxRingRadius = Math.hypot(width, height) * 0.72

    const lasers = buildLasers(width, height, ix, iy)
    let particles = null
    let rafId = 0
    let lastNow = performance.now()
    const start = lastNow

    // The pane already shattered once during the attack (WindowBreak). This
    // phase is the glitch meltdown only — it must never replay the break.
    playSfx('chaos')

    const render = (now) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05)
      lastNow = now
      const elapsed = Math.max(0, now - start)

      ctx.clearRect(0, 0, width, height)

      const e = Math.max(0, elapsed - BURST_AT)
      const closing = clamp((elapsed - (TOTAL - FADE_OUT_MS)) / FADE_OUT_MS, 0, 1)
      const fade = 1 - closing * closing

      if (!particles) particles = spawnBurst(ix, iy)

      ctx.lineCap = 'round'

      // ------- stale glitch slices + bars -------
      const world = Math.floor(e / 26)
      const barCount = 2 + Math.floor(beatRand(world * 1.7) * 3)
      for (let i = 0; i < barCount; i += 1) {
        const seed = world * 13.3 + i * 7.1
        const barY = beatRand(seed) * height
        const barH = 3 + beatRand(seed + 1.3) * 42
        const barX = beatRand(seed + 2.1) * width * 0.4 - width * 0.12
        const barW = width * (0.48 + beatRand(seed + 3.7) * 0.9)
        const colorIndex = Math.floor(beatRand(seed + 4.4) * 5)
        const alpha = (0.1 + beatRand(seed + 5.9) * 0.2) * fade
        ctx.fillStyle = NEON_RGB[colorIndex]
        ctx.globalAlpha = alpha
        ctx.fillRect(barX, barY, barW, barH)
        if (i % 2 === 0) {
          const shift = 8 + beatRand(seed + 6.3) * 30
          ctx.globalAlpha = alpha * 0.5
          ctx.fillStyle = 'rgb(255, 45, 85)'
          ctx.fillRect(barX - shift, barY, barW, Math.max(2, barH * 0.55))
          ctx.fillStyle = 'rgb(92, 225, 230)'
          ctx.fillRect(barX + shift, barY, barW, Math.max(2, barH * 0.55))
        }
      }

      // corrupt macro-blocks snapping in and out
      for (let i = 0; i < 4; i += 1) {
        const seed = world * 9.7 + i * 17.3
        if (beatRand(seed + 8.1) < 0.36) continue
        const bw = 40 + beatRand(seed + 1.1) * width * 0.2
        const bh = 18 + beatRand(seed + 2.2) * 80
        const bx = beatRand(seed + 3.3) * (width - bw)
        const by = beatRand(seed + 4.4) * (height - bh)
        ctx.fillStyle = NEON_RGB[Math.floor(beatRand(seed + 5.5) * 6)]
        ctx.globalAlpha = (0.1 + beatRand(seed + 6.6) * 0.2) * fade
        ctx.fillRect(bx, by, bw, bh)
      }

      // sweeping laser beams
      for (const laser of lasers) drawLaser(ctx, laser, e, fade)

      // digital shock rings from the breach
      drawShockRings(ctx, e, ix, iy, maxRingRadius, fade)

      // dark tear bar for extra corruption
      if (beatRand(world * 2.3) > 0.55) {
        ctx.fillStyle = 'rgb(4, 0, 10)'
        ctx.globalAlpha = (0.24 + beatRand(world) * 0.2) * fade
        ctx.fillRect(0, beatRand(world * 3.1) * height, width, 2 + beatRand(world * 5.7) * 12)
      }

      // ------- pixel spark burst -------
      ctx.lineCap = 'butt'
      for (const p of particles) {
        p.life -= dt
        if (p.life <= 0) continue
        p.x += p.vx * dt
        p.y += p.vy * dt + GRAVITY * 0.35 * dt * dt * 10
        p.vx *= 0.986
        p.vy *= 0.986
        const alpha = Math.min(1, p.life / p.maxLife)
        ctx.fillStyle = p.rgb
        ctx.globalAlpha = alpha
        const s = p.size * (0.65 + alpha * 0.55)
        ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s)
      }

      // white hand-off carried over from the window shatter
      if (elapsed < WHITE_HANDOFF_MS) {
        const wa = 1 - easeOutCubic(elapsed / WHITE_HANDOFF_MS)
        ctx.globalAlpha = 1
        ctx.fillStyle = `rgba(255, 250, 255, ${wa.toFixed(3)})`
        ctx.fillRect(0, 0, width, height)
      }

      ctx.globalAlpha = 1

      if (elapsed < TOTAL + 30) {
        rafId = requestAnimationFrame(render)
      } else {
        ctx.clearRect(0, 0, width, height)
      }
    }

    rafId = requestAnimationFrame(render)

    return () => cancelAnimationFrame(rafId)
  }, [reduced])

  if (reduced) return null

  return (
    <div className="shatter-root fixed inset-0 z-[45] overflow-hidden" aria-hidden="true">
      <GlitchChaos />
      <canvas ref={canvasRef} className="shatter-canvas pointer-events-none absolute inset-0" />
    </div>
  )
}

export default ShatterCanvas
