import { useEffect, useRef, useState } from 'react'
import { playSfx } from '../../utils/sound'
import GlitchChaos from './GlitchChaos'

// Fits exactly inside the 2000ms CHAOS phase.
const TOTAL = 2000
const BURST_AT = 20
const WHITE_HANDOFF_MS = 200
const CLOSING_BLOOM_MS = 280
const GRAVITY = 420
const MAX_PARTICLES = 118

// Electric purple / red / green plus hot white and a little antique gold.
const NEON = ['255, 45, 85', '57, 255, 136', '180, 92, 255', '255, 255, 255', '255, 209, 102', '92, 225, 230']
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

// Short white-hot stutter pulses layered over the meltdown.
const PULSE_TIMES = [170, 520, 840, 1140, 1400, 1620]
const PULSE_MS = 85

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
    const speed = 140 + Math.random() * 1240
    const life = 0.42 + Math.random() * 0.9
    particles.push({
      x: ix + (Math.random() - 0.5) * 30,
      y: iy + (Math.random() - 0.5) * 30,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 90,
      size: 2 + Math.floor(Math.random() * 6) * 2,
      life,
      maxLife: life,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
    })
  }
  return particles
}

const buildLasers = (width, height, ix, iy) => {
  const len = Math.hypot(width, height) * 1.6
  const burst = [0, 1, 2, 3, 4].map((i) => ({
    start: 0,
    duration: 340 + Math.random() * 240,
    cx: ix,
    cy: iy,
    angle: (Math.PI / 5) * i + Math.random() * 0.4,
    len,
    color: NEON[i % 5],
    width: 3 + Math.random() * 3.5,
    drift: (Math.random() - 0.5) * 3,
    burst: true,
  }))
  const sweeping = Array.from({ length: 13 }, (_, i) => ({
    start: 50 + i * 105 + Math.random() * 55,
    duration: 240 + Math.random() * 280,
    cx: width * (0.06 + Math.random() * 0.88),
    cy: height * (0.08 + Math.random() * 0.84),
    angle: Math.random() * Math.PI,
    len,
    color: NEON[(i + 1) % 6],
    width: 1.8 + Math.random() * 4.2,
    drift: (Math.random() - 0.5) * 2.2,
    burst: false,
  }))
  return [...burst, ...sweeping]
}

const drawLaser = (ctx, laser, e, screenFade) => {
  const lt = e - laser.start
  if (lt < 0 || lt > laser.duration) return
  const lp = lt / laser.duration
  const alpha = Math.sin(Math.PI * lp) * screenFade
  if (alpha <= 0.01) return
  const angle = laser.angle + lp * laser.drift
  const dx = (Math.cos(angle) * laser.len) / 2
  const dy = (Math.sin(angle) * laser.len) / 2
  const x1 = laser.cx - dx
  const y1 = laser.cy - dy
  const x2 = laser.cx + dx
  const y2 = laser.cy + dy

  const grad = ctx.createLinearGradient(x1, y1, x2, y2)
  grad.addColorStop(0, `rgba(${laser.color}, 0)`)
  grad.addColorStop(0.22, `rgba(${laser.color}, ${(0.6 * alpha).toFixed(3)})`)
  grad.addColorStop(0.46, `rgba(${laser.color}, ${alpha.toFixed(3)})`)
  grad.addColorStop(0.5, `rgba(255, 255, 255, ${Math.min(1, alpha + 0.18).toFixed(3)})`)
  grad.addColorStop(0.54, `rgba(${laser.color}, ${alpha.toFixed(3)})`)
  grad.addColorStop(0.78, `rgba(${laser.color}, ${(0.6 * alpha).toFixed(3)})`)
  grad.addColorStop(1, `rgba(${laser.color}, 0)`)

  ctx.save()
  ctx.lineCap = 'round'
  ctx.strokeStyle = grad
  // hot outer bloom
  ctx.globalAlpha = 0.24
  ctx.lineWidth = laser.width * (laser.burst ? 7 : 5)
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  // bright core
  ctx.globalAlpha = 1
  ctx.lineWidth = laser.width * (0.75 + 0.45 * Math.sin(Math.PI * lp))
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.restore()
}

// Digital shock rings radiating from the breach point (pure lines, no shards).
const drawShockRings = (ctx, e, ix, iy, maxR, screenFade) => {
  const rings = [
    { start: 30, dur: 640, color: '255, 255, 255' },
    { start: 250, dur: 620, color: '180, 92, 255' },
    { start: 470, dur: 580, color: '255, 45, 85' },
    { start: 700, dur: 540, color: '57, 255, 136' },
  ]
  for (const ring of rings) {
    const p = (e - ring.start) / ring.dur
    if (p < 0 || p > 1) continue
    const radius = 16 + easeOutCubic(p) * maxR
    const alpha = (1 - p) * 0.85 * screenFade
    if (alpha <= 0.01) continue
    ctx.save()
    ctx.beginPath()
    ctx.arc(ix, iy, radius, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(${ring.color}, ${(alpha * 0.32).toFixed(3)})`
    ctx.lineWidth = 10 * (1 - p) + 2
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(ix, iy, radius, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(${ring.color}, ${alpha.toFixed(3)})`
    ctx.lineWidth = 3.5 * (1 - p) + 0.8
    ctx.stroke()
    ctx.restore()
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
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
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
      const closing = Math.max(0, (elapsed - (TOTAL - CLOSING_BLOOM_MS)) / CLOSING_BLOOM_MS)
      const screenFade = 1 - closing * closing

      if (!particles) particles = spawnBurst(ix, iy)

      // ------- glitch slices + lasers -------
      const world = Math.floor(e / 24)
      ctx.save()

      // horizontal RGB glitch bars with red / cyan chromatic echoes
      const barCount = 2 + Math.floor(beatRand(world * 1.7) * 4)
      for (let i = 0; i < barCount; i += 1) {
        const seed = world * 13.3 + i * 7.1
        const barY = beatRand(seed) * height
        const barH = 3 + beatRand(seed + 1.3) * 46
        const barX = beatRand(seed + 2.1) * width * 0.4 - width * 0.12
        const barW = width * (0.48 + beatRand(seed + 3.7) * 0.9)
        const barColor = NEON[Math.floor(beatRand(seed + 4.4) * 5)]
        const alpha = (0.1 + beatRand(seed + 5.9) * 0.22) * screenFade
        ctx.fillStyle = `rgba(${barColor}, ${alpha.toFixed(3)})`
        ctx.fillRect(barX, barY, barW, barH)
        if (i % 2 === 0) {
          const shift = 8 + beatRand(seed + 6.3) * 34
          ctx.fillStyle = `rgba(255, 45, 85, ${(alpha * 0.55).toFixed(3)})`
          ctx.fillRect(barX - shift, barY, barW, Math.max(2, barH * 0.55))
          ctx.fillStyle = `rgba(92, 225, 230, ${(alpha * 0.55).toFixed(3)})`
          ctx.fillRect(barX + shift, barY, barW, Math.max(2, barH * 0.55))
        }
      }

      // bright neon blocks snapping in and out
      for (let i = 0; i < 5; i += 1) {
        const seed = world * 9.7 + i * 17.3
        if (beatRand(seed + 8.1) < 0.34) continue
        const bw = 40 + beatRand(seed + 1.1) * width * 0.22
        const bh = 18 + beatRand(seed + 2.2) * 90
        const bx = beatRand(seed + 3.3) * (width - bw)
        const by = beatRand(seed + 4.4) * (height - bh)
        const color = NEON[Math.floor(beatRand(seed + 5.5) * 6)]
        ctx.fillStyle = `rgba(${color}, ${((0.1 + beatRand(seed + 6.6) * 0.22) * screenFade).toFixed(3)})`
        ctx.fillRect(bx, by, bw, bh)
      }

      // sweeping laser beams
      for (const laser of lasers) drawLaser(ctx, laser, e, screenFade)

      // digital shock rings from the breach
      drawShockRings(ctx, e, ix, iy, maxRingRadius, screenFade)

      // dark tear bars for extra corruption
      if (beatRand(world * 2.3) > 0.55) {
        ctx.fillStyle = `rgba(4, 0, 10, ${((0.24 + beatRand(world) * 0.22) * screenFade).toFixed(3)})`
        ctx.fillRect(0, beatRand(world * 3.1) * height, width, 2 + beatRand(world * 5.7) * 14)
      }

      // ------- wild pixel burst -------
      for (const p of particles) {
        p.life -= dt
        if (p.life <= 0) continue
        p.x += p.vx * dt
        p.y += p.vy * dt + GRAVITY * 0.35 * dt * dt * 10
        p.vx *= 0.986
        p.vy *= 0.986
        const alpha = Math.min(1, p.life / p.maxLife)
        ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(2)})`
        const s = p.size * (0.65 + alpha * 0.55)
        ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s)
      }
      ctx.restore()

      // short white-hot stutter pulses layered through the meltdown
      if (elapsed >= BURST_AT) {
        for (const at of PULSE_TIMES) {
          const since = elapsed - at
          if (since < 0 || since > PULSE_MS) continue
          const pa = (1 - since / PULSE_MS) ** 2 * 0.42 * screenFade
          ctx.fillStyle = `rgba(255, 250, 255, ${pa.toFixed(3)})`
          ctx.fillRect(0, 0, width, height)
          break
        }
      }

      // white hand-off carried over from the window shatter
      if (elapsed < WHITE_HANDOFF_MS) {
        const wa = 1 - easeOutCubic(elapsed / WHITE_HANDOFF_MS)
        ctx.fillStyle = `rgba(255, 250, 255, ${wa.toFixed(3)})`
        ctx.fillRect(0, 0, width, height)
      }

      // closing white bloom that hands off to the white world-flip path
      if (closing > 0) {
        ctx.fillStyle = `rgba(255, 247, 235, ${(closing * closing * 0.94).toFixed(3)})`
        ctx.fillRect(0, 0, width, height)
      }

      if (elapsed < TOTAL + 40) {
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
