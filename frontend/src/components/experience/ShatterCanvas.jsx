import { useEffect, useRef, useState } from 'react'
import GlitchChaos from './GlitchChaos'

// Fits inside the 2000ms CHAOS phase: a quick spider-web crack, then ~1.85s of
// shattering glass, lasers and glitch bursts before the closing white bloom.
const CRACK_MS = 150
const EXPLODE_MS = 1850
const TOTAL = CRACK_MS + EXPLODE_MS
const GRAVITY = 420
const MAX_PARTICLES = 170

// Electric purple / red / green plus hot white and a little antique gold.
const NEON = ['255, 45, 85', '57, 255, 136', '180, 92, 255', '255, 255, 255', '255, 209, 102', '92, 225, 230']
const PALETTE = [
  ...NEON,
  ...NEON,
  '255, 45, 85',
  '57, 255, 136',
  '180, 92, 255',
  '255, 250, 238',
  '230, 210, 164',
]

const easeOutCubic = (t) => 1 - (1 - t) ** 3
const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

// Small deterministic hash so glitch beats are stable within a frame index.
const beatRand = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

const buildShards = (ix, iy, width, height) => {
  const maxR = Math.max(
    Math.hypot(ix, iy),
    Math.hypot(width - ix, iy),
    Math.hypot(ix, height - iy),
    Math.hypot(width - ix, height - iy),
  )
  const ringFactors = [0.085, 0.3, 0.62, 1.05]
  const rayCount = 24
  const angles = Array.from(
    { length: rayCount },
    (_, i) => (i / rayCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.2,
  )

  const vertices = ringFactors.map((factor, ring) =>
    angles.map((angle) => {
      const jitter = ring === 0 ? 1 : 0.84 + Math.random() * 0.32
      const radius = maxR * factor * jitter
      return { x: ix + Math.cos(angle) * radius, y: iy + Math.sin(angle) * radius }
    }),
  )

  const shards = []
  for (let ring = 0; ring < ringFactors.length - 1; ring += 1) {
    for (let i = 0; i < rayCount; i += 1) {
      const j = (i + 1) % rayCount
      const points = [
        vertices[ring][i],
        vertices[ring + 1][i],
        vertices[ring + 1][j],
        vertices[ring][j],
      ]
      const cx = points.reduce((sum, p) => sum + p.x, 0) / points.length
      const cy = points.reduce((sum, p) => sum + p.y, 0) / points.length
      const dx = cx - ix
      const dy = cy - iy
      const dist = Math.hypot(dx, dy) || 1
      const speed = 190 + (ring + 1) * 230 + Math.random() * 230

      shards.push({
        points,
        cx,
        cy,
        vx: (dx / dist) * speed + (Math.random() - 0.5) * 140,
        vy: (dy / dist) * speed + (Math.random() - 0.5) * 140 - 70,
        rot: (Math.random() - 0.5) * 5.2,
        tint: NEON[Math.floor(Math.random() * NEON.length)],
        delay: Math.random() * 0.06,
      })
    }
  }
  return shards
}

const spawnBurst = (ix, iy) => {
  const particles = []
  for (let i = 0; i < MAX_PARTICLES; i += 1) {
    const angle = Math.random() * Math.PI * 2
    const speed = 100 + Math.random() * 1080
    const life = 0.55 + Math.random() * 0.95
    particles.push({
      x: ix + (Math.random() - 0.5) * 26,
      y: iy + (Math.random() - 0.5) * 26,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 80,
      size: 2 + Math.floor(Math.random() * 5) * 2,
      life,
      maxLife: life,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
    })
  }
  return particles
}

const buildLasers = (width, height, ix, iy) => {
  const len = Math.hypot(width, height) * 1.55
  const burst = [0, 1, 2, 3].map((i) => ({
    start: 0,
    duration: 420 + Math.random() * 260,
    cx: ix,
    cy: iy,
    angle: Math.random() * Math.PI,
    len,
    color: NEON[i % 3],
    width: 4 + Math.random() * 4,
    drift: (Math.random() - 0.5) * 2.4,
    burst: true,
  }))
  const sweeping = Array.from({ length: 10 }, (_, i) => ({
    start: 50 + i * 158 + Math.random() * 60,
    duration: 300 + Math.random() * 320,
    cx: width * (0.06 + Math.random() * 0.88),
    cy: height * (0.1 + Math.random() * 0.8),
    angle: Math.random() * Math.PI,
    len,
    color: NEON[(i + 1) % NEON.length],
    width: 1.8 + Math.random() * 4,
    drift: (Math.random() - 0.5) * 1.6,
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
  grad.addColorStop(0.24, `rgba(${laser.color}, ${(0.55 * alpha).toFixed(3)})`)
  grad.addColorStop(0.46, `rgba(${laser.color}, ${alpha.toFixed(3)})`)
  grad.addColorStop(0.5, `rgba(255, 255, 255, ${Math.min(1, alpha + 0.15).toFixed(3)})`)
  grad.addColorStop(0.54, `rgba(${laser.color}, ${alpha.toFixed(3)})`)
  grad.addColorStop(0.76, `rgba(${laser.color}, ${(0.55 * alpha).toFixed(3)})`)
  grad.addColorStop(1, `rgba(${laser.color}, 0)`)

  ctx.save()
  ctx.lineCap = 'round'
  ctx.strokeStyle = grad
  // hot outer bloom
  ctx.globalAlpha = 0.2
  ctx.lineWidth = laser.width * (laser.burst ? 6.5 : 4.5)
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  // bright core
  ctx.globalAlpha = 1
  ctx.lineWidth = laser.width * (0.75 + 0.4 * Math.sin(Math.PI * lp))
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.restore()
}

const ShatterCanvas = ({ getImpact }) => {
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

    const raw = getImpact()
    const ix = clamp(raw.x, width * 0.1, width * 0.9)
    const iy = clamp(raw.y, height * 0.1, height * 0.9)

    const shards = buildShards(ix, iy, width, height)
    const lasers = buildLasers(width, height, ix, iy)
    let particles = null
    let rafId = 0
    let lastNow = performance.now()
    const start = lastNow

    const drawShardPath = (points) => {
      ctx.beginPath()
      points.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y)
        else ctx.lineTo(point.x, point.y)
      })
      ctx.closePath()
    }

    const render = (now) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05)
      lastNow = now
      const elapsed = Math.max(0, now - start)

      ctx.clearRect(0, 0, width, height)

      if (elapsed < CRACK_MS) {
        // Phase 1: neon cracks spider out from the impact point
        const p = easeOutCubic(elapsed / CRACK_MS)

        ctx.save()
        for (const shard of shards) {
          const scaled = shard.points.map((point) => ({
            x: ix + (point.x - ix) * p,
            y: iy + (point.y - iy) * p,
          }))
          drawShardPath(scaled)
          ctx.fillStyle = 'rgba(168, 85, 247, 0.08)'
          ctx.fill()
          ctx.strokeStyle = `rgba(${shard.tint}, ${(0.45 + 0.5 * p).toFixed(3)})`
          ctx.lineWidth = 1.6
          ctx.stroke()
        }

        // Impact bloom: hot core with colour fringe
        const flashRadius = 50 + 220 * p
        const flash = ctx.createRadialGradient(ix, iy, 0, ix, iy, flashRadius)
        flash.addColorStop(0, `rgba(255, 250, 244, ${(0.95 * (1 - p * 0.3)).toFixed(3)})`)
        flash.addColorStop(0.22, `rgba(255, 45, 85, ${(0.55 * (1 - p * 0.4)).toFixed(3)})`)
        flash.addColorStop(0.5, `rgba(168, 85, 247, ${(0.35 * (1 - p * 0.5)).toFixed(3)})`)
        flash.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = flash
        ctx.beginPath()
        ctx.arc(ix, iy, flashRadius, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      } else {
        // Phase 2: full system meltdown
        const e = elapsed - CRACK_MS
        const t = e / 1000
        const chaos = Math.min(1, e / 180)
        const fade = Math.max(0, 1 - Math.min(1, e / EXPLODE_MS) ** 2.4)
        const tail = e > EXPLODE_MS - 230 ? (e - (EXPLODE_MS - 230)) / 230 : 0
        const screenFade = Math.max(0, 1 - tail)

        if (!particles) particles = spawnBurst(ix, iy)

        // ------- glitch slices + lasers -------
        const world = Math.floor(e / 34)
        ctx.save()

        // horizontal RGB glitch bars
        const barCount = 2 + Math.floor(beatRand(world * 1.7) * 5)
        for (let i = 0; i < barCount; i += 1) {
          const seed = world * 13.3 + i * 7.1
          const barY = beatRand(seed) * height
          const barH = 3 + beatRand(seed + 1.3) * 54
          const barX = beatRand(seed + 2.1) * width * 0.35 - width * 0.1
          const barW = width * (0.5 + beatRand(seed + 3.7) * 0.8)
          const barColor = NEON[Math.floor(beatRand(seed + 4.4) * 4)]
          ctx.fillStyle = `rgba(${barColor}, ${(0.12 + beatRand(seed + 5.9) * 0.26).toFixed(3)})`
          ctx.fillRect(barX, barY, barW, barH)
        }

        // sweeping laser beams
        for (const laser of lasers) drawLaser(ctx, laser, e, screenFade)

        // ------- exploding glass shards -------
        for (const shard of shards) {
          const st = Math.max(0, t - shard.delay)
          if (st <= 0) continue
          const ox = shard.vx * st
          const oy = shard.vy * st + GRAVITY * st * st
          ctx.save()
          ctx.translate(shard.cx + ox, shard.cy + oy)
          ctx.rotate(shard.rot * st)
          ctx.translate(-shard.cx, -shard.cy)
          drawShardPath(shard.points)
          ctx.fillStyle = `rgba(${shard.tint}, ${(0.12 * fade).toFixed(3)})`
          ctx.fill()
          ctx.strokeStyle = `rgba(${shard.tint}, ${(0.92 * fade).toFixed(3)})`
          ctx.lineWidth = 1.8
          ctx.stroke()
          ctx.restore()
        }

        // triple shockwave rings
        if (t < 0.62) {
          const ringAlpha = Math.max(0, 1 - t / 0.62)
          const rings = [
            { color: '255, 45, 85', delay: 0, width: 4 },
            { color: '57, 255, 136', delay: 0.08, width: 2.6 },
            { color: '180, 92, 255', delay: 0.16, width: 3.2 },
          ]
          for (const ring of rings) {
            const rt = t - ring.delay
            if (rt <= 0) continue
            ctx.beginPath()
            ctx.arc(ix, iy, 30 + rt * 1650, 0, Math.PI * 2)
            ctx.strokeStyle = `rgba(${ring.color}, ${(0.75 * ringAlpha).toFixed(3)})`
            ctx.lineWidth = ring.width
            ctx.stroke()
          }
        }

        // opening flash right where the glass bursts
        if (t < 0.24) {
          const fa = 1 - t / 0.24
          ctx.fillStyle = `rgba(255, 240, 250, ${(0.72 * fa * fa).toFixed(3)})`
          ctx.fillRect(0, 0, width, height)
        }

        // dark tear bars for extra corruption
        if (beatRand(world * 2.3) > 0.45) {
          ctx.fillStyle = `rgba(4, 0, 10, ${(0.3 + beatRand(world) * 0.26).toFixed(3)})`
          ctx.fillRect(0, beatRand(world * 3.1) * height, width, 2 + beatRand(world * 5.7) * 16)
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
          ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size)
        }
        ctx.restore()

        // closing white bloom that hands off to the white path
        if (tail > 0) {
          ctx.fillStyle = `rgba(255, 247, 235, ${(tail * tail * 0.94).toFixed(3)})`
          ctx.fillRect(0, 0, width, height)
        }

        // keep a reference so chaos ramps in cleanly
        void chaos
      }

      if (elapsed < TOTAL + 40) {
        rafId = requestAnimationFrame(render)
      } else {
        ctx.clearRect(0, 0, width, height)
      }
    }

    rafId = requestAnimationFrame(render)

    return () => cancelAnimationFrame(rafId)
  }, [getImpact, reduced])

  if (reduced) return null

  return (
    <div className="shatter-root fixed inset-0 z-[45] overflow-hidden" aria-hidden="true">
      <GlitchChaos />
      <canvas ref={canvasRef} className="shatter-canvas pointer-events-none absolute inset-0" />
    </div>
  )
}

export default ShatterCanvas
