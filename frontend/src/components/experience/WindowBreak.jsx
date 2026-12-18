import { useEffect, useRef } from 'react'
import { playSfx } from '../../utils/sound'

// Must match PHASE_DURATIONS[PHASE.ATTACK] in useIntroSequence.
const TOTAL = 2600
const T_IMPACT = 1220
const T_SHATTER = 1650
const T_FLASH = 2280

// Where Luna's striking paw meets the glass in .window-stage viewBox space
// (600 x 780) — lines up with the cat-leap peak at 47% of the attack.
const IMPACT_VIEW = { x: 398, y: 416 }

const SHARD_TINTS = [
  '214, 236, 255',
  '178, 214, 255',
  '240, 248, 255',
  '255, 236, 210',
  '198, 208, 255',
  '164, 198, 245',
]

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const easeOutCubic = (t) => 1 - (1 - t) ** 3
const easeInQuad = (t) => t * t
const lerp = (a, b, t) => a + (b - a) * t

const createRng = (seed) => {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

// ------------------------------------------------------------------
// Crack web: long, slightly kinked radial splits across the whole glass
// sheet, secondary branches and concentric web links that turn a starburst
// into fractured safety glass.
// ------------------------------------------------------------------
const buildCracks = (width, height, ix, iy) => {
  const rng = createRng(20261218)
  const rays = []
  const branches = []
  const rayCount = 20
  const out = (x, y) => x < -60 || x > width + 60 || y < -60 || y > height + 60

  for (let i = 0; i < rayCount; i += 1) {
    const base = (i / rayCount) * Math.PI * 2 + (rng() - 0.5) * 0.14
    const pts = [{ x: ix, y: iy }]
    let r = 0
    let x = ix
    let y = iy
    while (pts.length < 150) {
      r += 15 + rng() * 15
      const angle =
        base + Math.sin(r * 0.016 + i * 1.3) * 0.045 + (rng() - 0.5) * 0.085
      x = ix + Math.cos(angle) * r
      y = iy + Math.sin(angle) * r
      if (out(x, y)) break
      pts.push({ x, y })
    }
    if (pts.length > 2) rays.push({ pts, base })
  }

  // short splits forking off the main fractures
  for (let i = 0; i < rays.length; i += 1) {
    const ray = rays[i]
    if (ray.pts.length < 6) continue
    const forks = rng() > 0.35 ? 2 : 1
    for (let f = 0; f < forks; f += 1) {
      const startIdx = 3 + Math.floor(rng() * Math.max(1, ray.pts.length - 5))
      const start = ray.pts[startIdx]
      let angle = ray.base + (rng() > 0.5 ? 1 : -1) * (0.3 + rng() * 0.45)
      const pts = [start]
      let bx = start.x
      let by = start.y
      const steps = 2 + Math.floor(rng() * 4)
      for (let s = 0; s < steps; s += 1) {
        angle += (rng() - 0.5) * 0.28
        bx += Math.cos(angle) * (13 + rng() * 12)
        by += Math.sin(angle) * (13 + rng() * 12)
        if (out(bx, by)) break
        pts.push({ x: bx, y: by })
      }
      if (pts.length > 1) branches.push({ pts, startIdx })
    }
  }

  // web links between neighbouring rays at a few radii
  const web = []
  const linkFracs = [0.055, 0.11, 0.2, 0.33, 0.5, 0.72]
  for (const frac of linkFracs) {
    for (let i = 0; i < rays.length; i += 1) {
      const a = rays[i]
      const b = rays[(i + 1) % rays.length]
      const pa = a.pts[Math.max(1, Math.min(a.pts.length - 1, Math.round((a.pts.length - 1) * frac)))]
      const pb = b.pts[Math.max(1, Math.min(b.pts.length - 1, Math.round((b.pts.length - 1) * frac)))]
      if (!pa || !pb) continue
      const chord = Math.hypot(pa.x - pb.x, pa.y - pb.y)
      if (chord > Math.min(width, height) * 0.46) continue
      // pull the link slightly toward the impact for a cracked-glass sag
      const mx = (pa.x + pb.x) / 2
      const my = (pa.y + pb.y) / 2
      const pull = 0.05 + frac * 0.08
      web.push({
        pts: [pa, { x: lerp(mx, ix, pull), y: lerp(my, iy, pull) }, pb],
        frac,
      })
    }
  }

  return { rays, branches, web }
}

// ------------------------------------------------------------------
// Full-screen glass pane shatters into a radial mesh: tiny pieces crushed
// at the impact point, larger slabs toward the edges of the screen.
// ------------------------------------------------------------------
const buildShards = (width, height, ix, iy) => {
  const rng = createRng(90210)
  const maxR =
    Math.hypot(Math.max(ix, width - ix), Math.max(iy, height - iy)) * 1.06
  const rayCount = 26
  const angles = Array.from(
    { length: rayCount },
    (_, i) => (i / rayCount) * Math.PI * 2 + (rng() - 0.5) * 0.16,
  )
  const ringFactors = [0.02, 0.055, 0.11, 0.2, 0.33, 0.5, 0.72, 1.0, 1.34]
  const vertices = ringFactors.map((factor, ring) =>
    angles.map((angle) => {
      const jitter = ring === 0 ? 0.55 : 0.86 + rng() * 0.28
      const radius = maxR * factor * jitter
      return { x: ix + Math.cos(angle) * radius, y: iy + Math.sin(angle) * radius }
    }),
  )

  const inView = (x, y) => x > -220 && x < width + 220 && y > -220 && y < height + 220
  const shards = []

  const pushShard = (points, ring, tint) => {
    const cx = points.reduce((s, p) => s + p.x, 0) / points.length
    const cy = points.reduce((s, p) => s + p.y, 0) / points.length
    if (!inView(cx, cy)) return
    const dx = cx - ix
    const dy = cy - iy
    const dist = Math.hypot(dx, dy) || 1
    const angle = Math.atan2(dy, dx) + (rng() - 0.5) * 0.3
    const speed = 120 + (dist / maxR) * 760 + rng() * 210
    shards.push({
      pts: points,
      cx,
      cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed * 0.82 - 70 - rng() * 90,
      spin: (rng() - 0.5) * 4.4,
      delay: rng() * 0.03 + (ring < 2 ? 0 : 0.012),
      life: 0.95 + rng() * 0.55,
      alpha: 0.3 + rng() * 0.34,
      tint,
    })
  }

  for (let ring = 0; ring < ringFactors.length - 1; ring += 1) {
    for (let i = 0; i < rayCount; i += 1) {
      const j = (i + 1) % rayCount
      const a = vertices[ring][i]
      const b = vertices[ring + 1][i]
      const c = vertices[ring + 1][j]
      const d = vertices[ring][j]
      const tint = SHARD_TINTS[Math.floor(rng() * SHARD_TINTS.length)]
      if (ring <= 1) {
        // split the crushed centre into small triangular bits
        const mid = ring === 0 ? vertices[1][j] : { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 }
        pushShard([a, b, mid], ring, tint)
        pushShard([a, mid, d], ring, tint)
        pushShard([b, c, mid], ring, SHARD_TINTS[Math.floor(rng() * SHARD_TINTS.length)])
      } else if (ring >= 5 && (i + ring) % 2 === 0) {
        // split the biggest outer slabs once for a finer breakup
        const mid = { x: (a.x + b.x + c.x + d.x) / 4, y: (a.y + b.y + c.y + d.y) / 4 }
        pushShard([a, b, mid], ring, tint)
        pushShard([b, c, mid], ring, tint)
        pushShard([c, d, mid], ring, SHARD_TINTS[Math.floor(rng() * SHARD_TINTS.length)])
        pushShard([d, a, mid], ring, tint)
      } else {
        pushShard([a, b, c, d], ring, tint)
      }
    }
  }
  return shards
}

const buildSparks = (x, y, count, seed) => {
  const rng = createRng(seed)
  return Array.from({ length: count }, () => {
    const angle = rng() * Math.PI * 2
    const speed = 80 + rng() * 560
    const life = 0.3 + rng() * 0.55
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      size: 1.2 + rng() * 2.8,
      life,
      maxLife: life,
      tint: SHARD_TINTS[Math.floor(rng() * SHARD_TINTS.length)],
    }
  })
}

/**
 * The cat charges and punches the window, and the whole screen is a glass
 * pane: fractures race across the entire viewport from the paw impact, then
 * the full pane bursts into flying shards (revealing the room cracking apart
 * beneath) with jagged rim glints and dust, before the white flash hand-off
 * into the flash chaos. No glitch chaos happens before the break.
 */
const WindowBreak = () => {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const stage = document.querySelector('.window-stage')
    if (!canvas || !stage) return undefined
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const width = window.innerWidth
    const height = window.innerHeight
    canvas.width = Math.floor(width * dpr)
    canvas.height = Math.floor(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const readImpact = () => {
      const rect = stage.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        return {
          x: rect.left + (IMPACT_VIEW.x / 600) * rect.width,
          y: rect.top + (IMPACT_VIEW.y / 780) * rect.height,
        }
      }
      return { x: width * 0.55, y: height * 0.52 }
    }
    const impact = readImpact()
    const cracks = buildCracks(width, height, impact.x, impact.y)
    const shards = buildShards(width, height, impact.x, impact.y)
    const impactSparks = buildSparks(impact.x, impact.y, 46, 3131)
    const shatterSparks = buildSparks(impact.x, impact.y, 90, 7717)

    const strokePolyline = (points, progress) => {
      if (points.length < 2 || progress <= 0) return
      const lastIndex = (points.length - 1) * progress
      const whole = Math.floor(lastIndex)
      const frac = lastIndex - whole
      ctx.beginPath()
      ctx.moveTo(points[0].x, points[0].y)
      for (let i = 1; i <= whole; i += 1) ctx.lineTo(points[i].x, points[i].y)
      if (whole + 1 < points.length && frac > 0) {
        const a = points[whole]
        const b = points[whole + 1]
        ctx.lineTo(a.x + (b.x - a.x) * frac, a.y + (b.y - a.y) * frac)
      }
      ctx.stroke()
    }

    const drawGlassSheen = (elapsed) => {
      // subtle pane reflections so the whole viewport reads as glass
      const shimmer = 0.5 + 0.5 * Math.sin(elapsed * 0.0022)
      ctx.save()
      ctx.fillStyle = `rgba(196, 222, 255, ${(0.035 + shimmer * 0.018).toFixed(3)})`
      ctx.beginPath()
      ctx.moveTo(width * 0.1, 0)
      ctx.lineTo(width * 0.26, 0)
      ctx.lineTo(width * 0.02, height)
      ctx.lineTo(-width * 0.16, height)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = `rgba(196, 222, 255, ${(0.024 + shimmer * 0.012).toFixed(3)})`
      ctx.beginPath()
      ctx.moveTo(width * 0.34, 0)
      ctx.lineTo(width * 0.39, 0)
      ctx.lineTo(width * 0.15, height)
      ctx.lineTo(width * 0.09, height)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }

    const drawCracks = (elapsed) => {
      const t = clamp01((elapsed - T_IMPACT) / 460)
      const progress = easeOutCubic(t)
      const pulse = 0.84 + 0.16 * Math.sin((elapsed - T_IMPACT) / 28)
      const jitterX = Math.sin(elapsed * 0.13) * 1.1 * pulse
      const jitterY = Math.cos(elapsed * 0.19) * 0.8 * pulse

      ctx.save()
      ctx.translate(jitterX, jitterY)
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'

      // cool outer bloom behind the fractures
      ctx.strokeStyle = `rgba(150, 204, 255, ${(0.26 * pulse).toFixed(3)})`
      for (const ray of cracks.rays) {
        ctx.lineWidth = 4.4
        strokePolyline(ray.pts, progress)
      }
      for (const b of cracks.branches) {
        ctx.lineWidth = 2.6
        strokePolyline(b.pts, clamp01((progress - 0.22) / 0.62))
      }
      for (const link of cracks.web) {
        ctx.lineWidth = 2.2
        strokePolyline(link.pts, clamp01((progress - link.frac * 0.45 - 0.16) / 0.55))
      }

      // crisp white-hot fracture lines
      ctx.strokeStyle = `rgba(246, 252, 255, ${(0.94 * pulse).toFixed(3)})`
      for (const ray of cracks.rays) {
        ctx.lineWidth = 1.9
        strokePolyline(ray.pts, progress)
      }
      for (const b of cracks.branches) {
        ctx.lineWidth = 1.25
        strokePolyline(b.pts, clamp01((progress - 0.22) / 0.62))
      }
      for (const link of cracks.web) {
        ctx.lineWidth = 1.05
        strokePolyline(link.pts, clamp01((progress - link.frac * 0.45 - 0.16) / 0.55))
      }

      // crushed frost halo around the impact
      const haloR = 60 + 90 * progress
      const halo = ctx.createRadialGradient(
        impact.x,
        impact.y,
        0,
        impact.x,
        impact.y,
        haloR,
      )
      halo.addColorStop(0, `rgba(255, 255, 255, ${(0.5 * progress * pulse).toFixed(3)})`)
      halo.addColorStop(0.35, `rgba(190, 228, 255, ${(0.22 * progress * pulse).toFixed(3)})`)
      halo.addColorStop(1, 'rgba(150, 200, 255, 0)')
      ctx.fillStyle = halo
      ctx.beginPath()
      ctx.arc(impact.x, impact.y, haloR, 0, Math.PI * 2)
      ctx.fill()

      // bright star at the point of impact
      if (progress > 0.02) {
        const burst = 1 - clamp01((elapsed - T_IMPACT - 280) / 560) * 0.6
        ctx.save()
        ctx.translate(impact.x, impact.y)
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.9 * burst).toFixed(3)})`
        ctx.beginPath()
        for (let i = 0; i < 16; i += 1) {
          const a = (i / 16) * Math.PI * 2
          const rr = i % 2 === 0 ? 12 + progress * 22 : 4 + progress * 8
          const px = Math.cos(a) * rr
          const py = Math.sin(a) * rr
          if (i === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }
      ctx.restore()
    }

    const drawImpactBurst = (elapsed) => {
      const t = clamp01((elapsed - T_IMPACT) / 460)
      if (t <= 0 || t >= 1) return
      const fade = 1 - t
      ctx.save()

      // radial flash at the paw
      const r = 30 + 170 * easeOutCubic(t)
      const grad = ctx.createRadialGradient(
        impact.x,
        impact.y,
        0,
        impact.x,
        impact.y,
        r,
      )
      grad.addColorStop(0, `rgba(255, 255, 255, ${(0.95 * fade).toFixed(3)})`)
      grad.addColorStop(0.24, `rgba(198, 236, 255, ${(0.62 * fade).toFixed(3)})`)
      grad.addColorStop(0.58, `rgba(138, 170, 255, ${(0.28 * fade).toFixed(3)})`)
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(impact.x, impact.y, r, 0, Math.PI * 2)
      ctx.fill()

      // sharp star flare
      const flareOut = 1 - clamp01(t / 0.42)
      if (flareOut > 0) {
        ctx.translate(impact.x, impact.y)
        ctx.rotate(-0.34)
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.86 * flareOut).toFixed(3)})`
        for (const [len, thick, rot] of [
          [230 * easeOutCubic(clamp01(t / 0.42)), 3.6, 0],
          [104 * easeOutCubic(clamp01(t / 0.42)), 2.2, Math.PI / 2],
        ]) {
          ctx.save()
          ctx.rotate(rot)
          ctx.beginPath()
          ctx.moveTo(-len, 0)
          ctx.lineTo(0, -thick)
          ctx.lineTo(len, 0)
          ctx.lineTo(0, thick)
          ctx.closePath()
          ctx.fill()
          ctx.restore()
        }
        ctx.rotate(0.34)
        ctx.translate(-impact.x, -impact.y)
      }

      // three long claw slashes from the paw strike
      const slashP = easeOutCubic(clamp01(t / 0.48))
      ctx.translate(impact.x, impact.y)
      ctx.rotate(-0.4)
      ctx.lineCap = 'round'
      for (let i = -1; i <= 1; i += 1) {
        const len = (190 + i * 18) * slashP
        const yOff = i * 30
        const a = `rgba(255, 255, 255, ${(0.95 * fade).toFixed(3)})`
        for (const [w, col] of [
          [9.5 - Math.abs(i) * 1.2, a],
          [3.2, `rgba(120, 206, 255, ${(0.6 * fade).toFixed(3)})`],
        ]) {
          ctx.beginPath()
          ctx.moveTo(-len / 2, yOff - 10)
          ctx.quadraticCurveTo(0, yOff - 28, len / 2, yOff + 6)
          ctx.strokeStyle = col
          ctx.lineWidth = w
          ctx.stroke()
        }
      }
      ctx.restore()
    }

    const drawSparks = (particles, elapsed, startAt) => {
      const st = (elapsed - startAt) / 1000
      if (st < 0) return
      for (const p of particles) {
        const age = st - (p.delay ?? 0)
        if (age <= 0 || age > p.life) continue
        const alpha = (1 - age / p.life) * 0.85
        const x = p.x + p.vx * age
        const y = p.y + p.vy * age + 460 * age * age
        ctx.fillStyle = `rgba(${p.tint}, ${alpha.toFixed(3)})`
        ctx.fillRect(x, y, p.size, p.size)
      }
    }

    const drawShards = (elapsed) => {
      const st = (elapsed - T_SHATTER) / 1000
      if (st < 0) return
      const masterFade = clamp01(1 - (st - 0.72) / 0.38)
      if (masterFade <= 0.01) return
      ctx.save()
      ctx.lineJoin = 'round'
      for (const shard of shards) {
        const t = st - shard.delay
        if (t <= 0 || t > shard.life) continue
        const lifeT = t / shard.life
        const alpha =
          shard.alpha * masterFade * (1 - Math.max(0, (lifeT - 0.55) / 0.45))
        if (alpha <= 0.012) continue
        const ox = shard.vx * t
        const oy = shard.vy * t + 620 * t * t
        const scale = 1 - Math.min(0.22, t * 0.26)
        const rot = shard.spin * t
        ctx.save()
        ctx.translate(shard.cx + ox, shard.cy + oy)
        ctx.rotate(rot)
        ctx.scale(scale, scale)
        ctx.translate(-shard.cx, -shard.cy)

        ctx.beginPath()
        ctx.moveTo(shard.pts[0].x, shard.pts[0].y)
        for (let i = 1; i < shard.pts.length; i += 1) {
          ctx.lineTo(shard.pts[i].x, shard.pts[i].y)
        }
        ctx.closePath()
        ctx.fillStyle = `rgba(${shard.tint}, ${Math.min(0.72, alpha * 0.85).toFixed(3)})`
        ctx.fill()
        ctx.strokeStyle = `rgba(240, 250, 255, ${Math.min(1, alpha * 2.1).toFixed(3)})`
        ctx.lineWidth = 1.2
        ctx.stroke()

        // glint line across the shard
        if (shard.pts.length >= 3) {
          const p0 = shard.pts[0]
          const p1 = shard.pts[1]
          ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.55).toFixed(3)})`
          ctx.lineWidth = 0.7
          ctx.beginPath()
          ctx.moveTo(lerp(p0.x, p1.x, 0.2), lerp(p0.y, p1.y, 0.2))
          ctx.lineTo(shard.cx, shard.cy)
          ctx.stroke()
        }
        ctx.restore()
      }
      ctx.restore()
    }

    const drawShatterBurst = (elapsed) => {
      const st = (elapsed - T_SHATTER) / 1000
      if (st < 0 || st > 0.65) return
      ctx.save()
      // quick bloom at the impact
      const bloom = clamp01(1 - st / 0.22)
      if (bloom > 0) {
        const g = ctx.createRadialGradient(
          impact.x,
          impact.y,
          0,
          impact.x,
          impact.y,
          420,
        )
        g.addColorStop(0, `rgba(255, 255, 255, ${(0.9 * bloom * bloom).toFixed(3)})`)
        g.addColorStop(0.4, `rgba(198, 228, 255, ${(0.45 * bloom * bloom).toFixed(3)})`)
        g.addColorStop(1, 'rgba(140, 170, 255, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(impact.x, impact.y, 420, 0, Math.PI * 2)
        ctx.fill()
      }
      // single clean shockwave ring (not a stack of giant circles)
      const ringT = st / 0.55
      if (ringT < 1) {
        const alpha = (1 - ringT) ** 1.6
        ctx.beginPath()
        ctx.arc(impact.x, impact.y, 26 + ringT * 560, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(226, 244, 255, ${(0.5 * alpha).toFixed(3)})`
        ctx.lineWidth = 2.4 * (0.5 + alpha)
        ctx.stroke()
      }
      // brief bright edge glint along the screen border as the pane lets go
      const rim = clamp01(1 - st / 0.18)
      if (rim > 0) {
        ctx.strokeStyle = `rgba(240, 250, 255, ${(0.55 * rim).toFixed(3)})`
        ctx.lineWidth = 5
        ctx.strokeRect(2.5, 2.5, width - 5, height - 5)
      }
      ctx.restore()
    }

    let rafId = 0
    let impactSounded = false
    let shatterSounded = false
    const start = performance.now()

    const render = (now) => {
      const elapsed = now - start

      // The paw thump/crack and the single pane shatter follow the canvas
      // timeline, so audio and visuals stay frame-accurate.
      if (!impactSounded && elapsed >= T_IMPACT) {
        impactSounded = true
        playSfx('impact')
      }
      if (!shatterSounded && elapsed >= T_SHATTER) {
        shatterSounded = true
        playSfx('shatter')
      }

      ctx.clearRect(0, 0, width, height)

      if (elapsed < T_SHATTER) {
        drawGlassSheen(elapsed)
      }

      if (elapsed >= T_IMPACT && elapsed < T_SHATTER) {
        drawCracks(elapsed)
        drawImpactBurst(elapsed)
        drawSparks(impactSparks, elapsed, T_IMPACT)
      }

      if (elapsed >= T_SHATTER) {
        // As the pane lets go, the room behind it sinks into the dark — the
        // scenery is carried off with the glass instead of just sitting there.
        const dim = easeOutCubic(clamp01((elapsed - T_SHATTER) / 560)) * 0.66
        ctx.fillStyle = `rgba(4, 5, 12, ${dim.toFixed(3)})`
        ctx.fillRect(0, 0, width, height)
        drawShatterBurst(elapsed)
        drawShards(elapsed)
        drawSparks(shatterSparks, elapsed, T_SHATTER)
      }

      if (elapsed >= T_FLASH) {
        const a = easeInQuad(clamp01((elapsed - T_FLASH) / (TOTAL - T_FLASH - 70)))
        ctx.fillStyle = `rgba(255, 252, 255, ${a.toFixed(3)})`
        ctx.fillRect(0, 0, width, height)
      }

      if (elapsed < TOTAL + 80) {
        rafId = requestAnimationFrame(render)
      } else {
        ctx.clearRect(0, 0, width, height)
      }
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [])

  return (
    <div className="window-break fixed inset-0 z-[40] overflow-hidden pointer-events-none" aria-hidden="true">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  )
}

export default WindowBreak
