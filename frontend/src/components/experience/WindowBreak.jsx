import { useEffect, useRef } from 'react'

// Must match PHASE_DURATIONS[PHASE.ATTACK] in useIntroSequence.
const TOTAL = 2400
const T_IMPACT = 900
const T_SHATTER = 1450
const T_FLASH = 1950

// Same glass shape as CastleWindow (viewBox 0 0 600 780). The impact point
// lines up with where Luna's extended paw lands at 37.5% of cat-leap.
const GLASS_PATH =
  'M 150 612 L 150 322 C 150 222 214 156 300 104 C 386 156 450 222 450 322 L 450 612 Z'
const IMPACT = { x: 386, y: 424 }

const SHARD_TINTS = [
  '238, 248, 255',
  '204, 228, 255',
  '222, 204, 255',
  '255, 222, 238',
  '182, 236, 255',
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

// Radial crack web: long jagged rays, offshoot fractures and the concentric
// links that turn a starburst into a proper fractured pane.
const buildCracks = (inGlass) => {
  const rng = createRng(20261217)
  const rays = []
  const rayCount = 24
  const scratch = document.createElement('canvas').getContext('2d')

  for (let i = 0; i < rayCount; i += 1) {
    const baseAngle = (i / rayCount) * Math.PI * 2 + (rng() - 0.5) * 0.2
    const points = [{ x: IMPACT.x, y: IMPACT.y }]
    let angle = baseAngle
    let radius = 0
    let x = IMPACT.x
    let y = IMPACT.y
    for (let step = 0; step < 130; step += 1) {
      radius += 4.5 + rng() * 5.5
      angle = baseAngle + (rng() - 0.5) * 0.32 + Math.sin(step * 0.62 + i) * 0.07
      x = IMPACT.x + Math.cos(angle) * radius
      y = IMPACT.y + Math.sin(angle) * radius
      if (!inGlass(scratch, x, y)) break
      points.push({ x, y })
    }
    if (points.length > 2) rays.push(points)
  }

  // Short branches splitting off the main rays.
  const branches = []
  for (const ray of rays) {
    if (ray.length < 6) continue
    const splits = 1 + Math.floor(rng() * 2)
    for (let b = 0; b < splits; b += 1) {
      const startIdx = 3 + Math.floor(rng() * (ray.length - 4))
      const start = ray[startIdx]
      let angle =
        Math.atan2(start.y - IMPACT.y, start.x - IMPACT.x) +
        (rng() > 0.5 ? 1 : -1) * (0.42 + rng() * 0.55)
      const points = [start]
      let x = start.x
      let y = start.y
      const len = 3 + Math.floor(rng() * 5)
      for (let s = 0; s < len; s += 1) {
        angle += (rng() - 0.5) * 0.48
        x += Math.cos(angle) * (5 + rng() * 5)
        y += Math.sin(angle) * (5 + rng() * 5)
        if (!inGlass(scratch, x, y)) break
        points.push({ x, y })
      }
      if (points.length > 1) branches.push(points)
    }
  }

  // Concentric web links between neighbouring rays.
  const web = []
  for (const frac of [0.16, 0.3, 0.46, 0.64, 0.8]) {
    for (let i = 0; i < rays.length; i += 1) {
      const a = rays[i]
      const b = rays[(i + 1) % rays.length]
      const pa = a[Math.min(a.length - 1, Math.floor((a.length - 1) * frac))]
      const pb = b[Math.min(b.length - 1, Math.floor((b.length - 1) * frac))]
      if (!pa || !pb) continue
      if (Math.hypot(pa.x - pb.x, pa.y - pb.y) > 170) continue
      const mx = (pa.x + pb.x) / 2
      const my = (pa.y + pb.y) / 2
      const nx = -(pb.y - pa.y)
      const ny = pb.x - pa.x
      const nl = Math.hypot(nx, ny) || 1
      const sag = (0.12 + frac * 0.2) * 26 * (i % 2 ? 1 : -1)
      web.push({
        frac,
        pts: [pa, { x: mx + (nx / nl) * sag, y: my + (ny / nl) * sag }, pb],
      })
    }
  }

  return { rays, branches, web }
}

const sampleBezier = (p0, p1, p2, p3, t) => {
  const u = 1 - t
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  }
}

// Jagged glass teeth left stuck around the frame after the pane bursts.
const buildRimTeeth = () => {
  const rng = createRng(5150)
  const anchors = []
  const pushEdge = (a, b, count) => {
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.35 + rng() * 0.3) / count
      anchors.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) })
    }
  }
  pushEdge({ x: 150, y: 610 }, { x: 150, y: 324 }, 9)
  pushEdge({ x: 450, y: 610 }, { x: 450, y: 324 }, 9)
  const archL = [
    { x: 150, y: 322 },
    { x: 150, y: 222 },
    { x: 214, y: 156 },
    { x: 300, y: 104 },
  ]
  const archR = [
    { x: 300, y: 104 },
    { x: 386, y: 156 },
    { x: 450, y: 222 },
    { x: 450, y: 322 },
  ]
  for (let i = 0; i < 10; i += 1) {
    const t = (i + 0.4 + rng() * 0.25) / 10
    anchors.push(sampleBezier(archL[0], archL[1], archL[2], archL[3], t))
    anchors.push(sampleBezier(archR[0], archR[1], archR[2], archR[3], t))
  }

  return anchors.map((p) => {
    const inwardX = 320 - p.x
    const inwardY = 392 - p.y
    const len = Math.hypot(inwardX, inwardY) || 1
    const nx = inwardX / len
    const ny = inwardY / len
    const tx = -ny
    const ty = nx
    const base = 5 + rng() * 6
    const spike = 10 + rng() * 24
    const skew = (rng() - 0.5) * 16
    return [
      { x: p.x - tx * base, y: p.y - ty * base },
      { x: p.x + nx * spike + tx * skew, y: p.y + ny * spike + ty * skew },
      { x: p.x + tx * base, y: p.y + ty * base },
    ]
  })
}

const buildShards = (inGlass, toScreen, impactScreen) => {
  const rng = createRng(90210)
  const cols = 10
  const rows = 14
  const minX = 150
  const maxX = 450
  const minY = 104
  const maxY = 612
  const dx = (maxX - minX) / cols
  const dy = (maxY - minY) / rows
  const grid = []
  for (let r = 0; r <= rows; r += 1) {
    const row = []
    for (let c = 0; c <= cols; c += 1) {
      const edge = c === 0 || c === cols || r === 0 || r === rows
      const jx = edge ? 0 : (rng() - 0.5) * dx * 0.85
      const jy = edge ? 0 : (rng() - 0.5) * dy * 0.85
      row.push({ x: minX + c * dx + jx, y: minY + r * dy + jy })
    }
    grid.push(row)
  }

  const scratch = document.createElement('canvas').getContext('2d')
  const shards = []
  const maxDist = Math.hypot(maxX - IMPACT.x, maxY - IMPACT.y)
  const pushTri = (a, b, c) => {
    const cx = (a.x + b.x + c.x) / 3
    const cy = (a.y + b.y + c.y) / 3
    if (!inGlass(scratch, cx, cy)) return
    const pa = toScreen(a.x, a.y)
    const pb = toScreen(b.x, b.y)
    const pc = toScreen(c.x, c.y)
    const sx = (pa.x + pb.x + pc.x) / 3
    const sy = (pa.y + pb.y + pc.y) / 3
    const dist = Math.hypot(sx - impactScreen.x, sy - impactScreen.y)
    const distNorm = clamp01(dist / Math.hypot(window.innerWidth, window.innerHeight) / 0.55)
    const ang =
      Math.atan2(sy - impactScreen.y, sx - impactScreen.x) + (rng() - 0.5) * 0.55
    const speed = 260 + distNorm * 1120 + rng() * 380
    shards.push({
      pts: [pa, pb, pc],
      cx: sx,
      cy: sy,
      vx: Math.cos(ang) * speed * 1.15,
      vy: Math.sin(ang) * speed - 120 - rng() * 170,
      spin: (rng() - 0.5) * 12,
      delay: clamp01(dist / Math.max(1, maxDist * 1.2)) * 0.06 + rng() * 0.025,
      life: 0.85 + rng() * 0.5,
      alpha: 0.44 + rng() * 0.32,
      tint: SHARD_TINTS[Math.floor(rng() * SHARD_TINTS.length)],
    })
  }

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const v00 = grid[r][c]
      const v10 = grid[r][c + 1]
      const v01 = grid[r + 1][c]
      const v11 = grid[r + 1][c + 1]
      if ((r + c) % 2 === 0) {
        pushTri(v00, v10, v11)
        pushTri(v00, v11, v01)
      } else {
        pushTri(v00, v10, v01)
        pushTri(v10, v11, v01)
      }
    }
  }
  return shards
}

const buildDust = (x, y, count, seed) => {
  const rng = createRng(seed)
  return Array.from({ length: count }, () => {
    const angle = rng() * Math.PI * 2
    const speed = 90 + rng() * 620
    const life = 0.35 + rng() * 0.6
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 80,
      size: 1.4 + rng() * 3.4,
      life,
      maxLife: life,
      tint: SHARD_TINTS[Math.floor(rng() * SHARD_TINTS.length)],
    }
  })
}

/**
 * The cat winds up and punches the castle window. This canvas sits above the
 * room (still visible underneath): claw slash + impact burst at the paw, a
 * spider-web of cracks racing across the glass, then the pane bursts outward
 * into flying shards with jagged teeth left on the frame, until the white
 * flash hands off to the chaos phase. No glitch chaos starts here — that only
 * begins once the screen is actually broken.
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

    const rect = stage.getBoundingClientRect()
    const toScreen = (vx, vy) => ({
      x: rect.left + (vx / 600) * rect.width,
      y: rect.top + (vy / 780) * rect.height,
    })
    const glassPath = new Path2D(GLASS_PATH)
    const inGlass = (c, vx, vy) => c.isPointInPath(glassPath, vx, vy)

    const impact = toScreen(IMPACT.x, IMPACT.y)
    const cracks = buildCracks(inGlass)
    const shards = buildShards(inGlass, toScreen, impact)
    const rimTeeth = buildRimTeeth()
    const impactDust = buildDust(impact.x, impact.y, 42, 3131)
    const shatterDust = buildDust(impact.x, impact.y, 96, 7717)

    const enterGlassSpace = () => {
      ctx.save()
      ctx.translate(rect.left, rect.top)
      ctx.scale(rect.width / 600, rect.height / 780)
    }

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

    const drawCrackLayer = (elapsed, alpha) => {
      const t = clamp01((elapsed - T_IMPACT) / 360)
      const progress = easeOutCubic(t)
      const branchP = clamp01((progress - 0.32) / 0.68)
      const webP = clamp01((progress - 0.48) / 0.52)
      const shake = Math.sin(elapsed * 0.11) * 0.9 * alpha

      enterGlassSpace()
      ctx.translate(shake, Math.cos(elapsed * 0.17) * 0.5 * alpha)
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'

      // wide cold glow behind the fractures
      ctx.strokeStyle = `rgba(150, 104, 255, ${(0.42 * alpha).toFixed(3)})`
      for (const ray of cracks.rays) {
        ctx.lineWidth = 7
        strokePolyline(ray, progress)
      }
      ctx.strokeStyle = `rgba(92, 212, 255, ${(0.32 * alpha).toFixed(3)})`
      for (const branch of cracks.branches) {
        ctx.lineWidth = 5
        strokePolyline(branch, branchP)
      }
      for (const link of cracks.web) {
        ctx.lineWidth = 3.6
        strokePolyline(link.pts, clamp01((webP - (link.frac - 0.16) * 0.5) / 0.7))
      }

      // crisp white-hot fracture core
      ctx.strokeStyle = `rgba(248, 253, 255, ${(0.97 * alpha).toFixed(3)})`
      for (const ray of cracks.rays) {
        ctx.lineWidth = 2.4
        strokePolyline(ray, progress)
      }
      for (const branch of cracks.branches) {
        ctx.lineWidth = 1.7
        strokePolyline(branch, branchP)
      }
      for (const link of cracks.web) {
        ctx.lineWidth = 1.4
        strokePolyline(link.pts, clamp01((webP - (link.frac - 0.16) * 0.5) / 0.7))
      }

      // bright star at the point of impact
      if (progress > 0.02) {
        const burst = 1 - clamp01((elapsed - T_IMPACT - 260) / 500) * 0.55
        ctx.save()
        ctx.translate(IMPACT.x, IMPACT.y)
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.9 * alpha * burst).toFixed(3)})`
        ctx.beginPath()
        for (let i = 0; i < 18; i += 1) {
          const a = (i / 18) * Math.PI * 2
          const r = i % 2 === 0 ? 14 + progress * 30 : 5 + progress * 12
          const px = Math.cos(a) * r
          const py = Math.sin(a) * r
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
      const t = clamp01((elapsed - T_IMPACT) / 420)
      if (t <= 0 || t >= 1) return
      const fade = 1 - t
      ctx.save()

      // radial flash at the paw
      const r = 26 + 150 * easeOutCubic(t)
      const grad = ctx.createRadialGradient(impact.x, impact.y, 0, impact.x, impact.y, r)
      grad.addColorStop(0, `rgba(255, 255, 255, ${(0.96 * fade).toFixed(3)})`)
      grad.addColorStop(0.24, `rgba(190, 236, 255, ${(0.68 * fade).toFixed(3)})`)
      grad.addColorStop(0.56, `rgba(164, 92, 247, ${(0.38 * fade).toFixed(3)})`)
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(impact.x, impact.y, r, 0, Math.PI * 2)
      ctx.fill()

      // star flare cross
      const flareT = clamp01(t / 0.45)
      const flareOut = 1 - flareT
      if (flareOut > 0) {
        ctx.translate(impact.x, impact.y)
        ctx.rotate(-0.32)
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.82 * flareOut).toFixed(3)})`
        for (const [len, thick, rot] of [
          [210 * easeOutCubic(flareT), 4, 0],
          [98 * easeOutCubic(flareT), 2.4, Math.PI / 2],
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
        ctx.rotate(0.32)
        ctx.translate(-impact.x, -impact.y)
      }

      // three claw slashes from the paw strike
      const slashP = easeOutCubic(clamp01(t / 0.5))
      ctx.translate(impact.x, impact.y)
      ctx.rotate(-0.42)
      ctx.lineCap = 'round'
      for (let i = -1; i <= 1; i += 1) {
        const len = (128 + i * 14) * slashP
        const yOff = i * 27
        ctx.beginPath()
        ctx.moveTo(-len / 2, yOff - 9)
        ctx.quadraticCurveTo(0, yOff - 25, len / 2, yOff + 5)
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.96 * fade).toFixed(3)})`
        ctx.lineWidth = 8.5 - Math.abs(i) * 1.4
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(-len / 2, yOff - 9)
        ctx.quadraticCurveTo(0, yOff - 25, len / 2, yOff + 5)
        ctx.strokeStyle = `rgba(255, 66, 120, ${(0.62 * fade).toFixed(3)})`
        ctx.lineWidth = 3
        ctx.stroke()
      }
      ctx.restore()
    }

    const drawDust = (particles, elapsed, startAt) => {
      const st = (elapsed - startAt) / 1000
      if (st < 0) return
      for (const p of particles) {
        const age = st - (p.delay ?? 0)
        if (age <= 0 || age > p.life) continue
        const alpha = (1 - age / p.life) * 0.9
        const x = p.x + p.vx * age
        const y = p.y + p.vy * age + 520 * age * age
        ctx.fillStyle = `rgba(${p.tint}, ${alpha.toFixed(3)})`
        ctx.fillRect(x, y, p.size, p.size)
      }
    }

    const drawGlassHole = (elapsed) => {
      const st = (elapsed - T_SHATTER) / 1000
      if (st < 0) return
      enterGlassSpace()
      ctx.save()
      ctx.clip(glassPath)

      // instant bloom as the pane lets go
      const bloom = clamp01(1 - st / 0.2)
      if (bloom > 0) {
        const g = ctx.createRadialGradient(IMPACT.x, IMPACT.y, 0, IMPACT.x, IMPACT.y, 420)
        g.addColorStop(0, `rgba(255, 255, 255, ${(0.95 * bloom * bloom).toFixed(3)})`)
        g.addColorStop(0.4, `rgba(206, 184, 255, ${(0.7 * bloom * bloom).toFixed(3)})`)
        g.addColorStop(1, 'rgba(120, 70, 230, 0)')
        ctx.fillStyle = g
        ctx.fill(glassPath)
      }

      // dark hollow expanding behind the flying shards
      const holeT = clamp01(st / 0.26)
      const holeR = 34 + 520 * easeOutCubic(holeT)
      const hole = ctx.createRadialGradient(IMPACT.x, IMPACT.y, holeR * 0.28, IMPACT.x, IMPACT.y, holeR)
      hole.addColorStop(0, 'rgba(5, 2, 16, 0.9)')
      hole.addColorStop(0.55, 'rgba(10, 4, 26, 0.72)')
      hole.addColorStop(0.86, 'rgba(30, 10, 60, 0.34)')
      hole.addColorStop(1, 'rgba(30, 10, 60, 0)')
      ctx.fillStyle = hole
      ctx.fillRect(140, 90, 320, 540)

      // lingering violet/white rim glow inside the frame
      ctx.strokeStyle = `rgba(248, 252, 255, ${(0.85 * clamp01(1 - st / 0.8)).toFixed(3)})`
      ctx.lineWidth = 6
      ctx.stroke(glassPath)
      ctx.restore()
      ctx.restore()
    }

    const drawRimTeeth = (elapsed) => {
      const st = (elapsed - T_SHATTER) / 1000
      if (st < 0) return
      const alpha = clamp01(1 - (st - 0.55) / 0.4)
      if (alpha <= 0.01) return
      enterGlassSpace()
      ctx.lineJoin = 'round'
      for (const tri of rimTeeth) {
        ctx.beginPath()
        ctx.moveTo(tri[0].x, tri[0].y)
        ctx.lineTo(tri[1].x, tri[1].y)
        ctx.lineTo(tri[2].x, tri[2].y)
        ctx.closePath()
        ctx.fillStyle = `rgba(206, 230, 255, ${(0.22 * alpha).toFixed(3)})`
        ctx.fill()
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.82 * alpha).toFixed(3)})`
        ctx.lineWidth = 1.6
        ctx.stroke()
      }
      ctx.restore()
    }

    const drawShards = (elapsed) => {
      const st = (elapsed - T_SHATTER) / 1000
      if (st < 0) return
      for (const shard of shards) {
        const t = st - shard.delay
        if (t <= 0 || t > shard.life) continue
        const lifeT = t / shard.life
        const alpha = shard.alpha * (1 - Math.max(0, (lifeT - 0.6) / 0.4))
        if (alpha <= 0.01) continue
        const ox = shard.vx * t
        const oy = shard.vy * t + 640 * t * t
        const scale = 1 - Math.min(0.24, t * 0.4)
        const rot = shard.spin * t
        ctx.save()
        ctx.translate(shard.cx + ox, shard.cy + oy)
        ctx.rotate(rot)
        ctx.scale(scale, scale)
        ctx.translate(-shard.cx, -shard.cy)
        ctx.beginPath()
        ctx.moveTo(shard.pts[0].x, shard.pts[0].y)
        ctx.lineTo(shard.pts[1].x, shard.pts[1].y)
        ctx.lineTo(shard.pts[2].x, shard.pts[2].y)
        ctx.closePath()
        ctx.fillStyle = `rgba(${shard.tint}, ${(alpha * 0.62).toFixed(3)})`
        ctx.fill()
        ctx.strokeStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.35).toFixed(3)})`
        ctx.lineWidth = 1.5
        ctx.stroke()
        // inner glint
        ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.55).toFixed(3)})`
        ctx.lineWidth = 0.8
        ctx.beginPath()
        ctx.moveTo(lerp(shard.pts[0].x, shard.pts[1].x, 0.5), lerp(shard.pts[0].y, shard.pts[1].y, 0.5))
        ctx.lineTo(shard.cx, shard.cy)
        ctx.lineTo(lerp(shard.pts[1].x, shard.pts[2].x, 0.5), lerp(shard.pts[1].y, shard.pts[2].y, 0.5))
        ctx.stroke()
        ctx.restore()
      }
    }

    const drawShockwaves = (elapsed) => {
      const st = (elapsed - T_SHATTER) / 1000
      if (st < 0 || st > 0.72) return
      const rings = [
        { delay: 0, color: '255, 255, 255', width: 5 },
        { delay: 0.06, color: '176, 110, 255', width: 3.6 },
        { delay: 0.12, color: '104, 224, 255', width: 2.6 },
      ]
      for (const ring of rings) {
        const rt = st - ring.delay
        if (rt <= 0) continue
        const alpha = Math.max(0, 1 - rt / 0.6)
        ctx.beginPath()
        ctx.arc(impact.x, impact.y, 30 + rt * 2300, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(${ring.color}, ${(0.78 * alpha).toFixed(3)})`
        ctx.lineWidth = ring.width * (0.45 + alpha)
        ctx.stroke()
      }
    }

    let rafId = 0
    const start = performance.now()

    const render = (now) => {
      const elapsed = now - start
      ctx.clearRect(0, 0, width, height)

      if (elapsed >= T_IMPACT && elapsed < T_SHATTER) {
        const pulse = 0.82 + 0.18 * Math.sin((elapsed - T_IMPACT) / 24)
        drawCrackLayer(elapsed, pulse)
        drawImpactBurst(elapsed)
        drawDust(impactDust, elapsed, T_IMPACT)
      }

      if (elapsed >= T_SHATTER) {
        drawGlassHole(elapsed)
        drawRimTeeth(elapsed)
        drawShockwaves(elapsed)
        drawShards(elapsed)
        drawDust(shatterDust, elapsed, T_SHATTER)
      }

      if (elapsed >= T_FLASH) {
        const a = easeInQuad(clamp01((elapsed - T_FLASH) / (TOTAL - T_FLASH - 30)))
        ctx.fillStyle = `rgba(255, 250, 255, ${a.toFixed(3)})`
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
