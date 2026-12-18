import { memo, useCallback, useEffect, useId, useRef } from 'react'
import { playSfx } from '../../utils/sound'

const VIEW_W = 200
const VIEW_H = 640
const FOLDS = 5
const TAU = Math.PI * 2
const FOLD_PHASE = -Math.PI

// Panel geometry in stage-width fractions. At rest (pulled open) the cloth
// hangs gathered at the rod end; pulled shut it spreads out and meets at the
// centre of the window. `open` and `closed` are the panel-centre positions.
const PANEL_W = 0.32
const SCALE_OPEN = 0.9
const SCALE_CLOSED = 1.035
const CENTER_OPEN = -0.1 + PANEL_W / 2 // 0.06 of the stage width
const CENTER_CLOSED = 0.5 - (PANEL_W / 2) * SCALE_CLOSED + 0.012
const TRAVEL = CENTER_CLOSED - CENTER_OPEN

// Lighting only starts dimming once the curtains come well across the glass,
// and reaches full cover as the panels meet in the centre.
const COVER_MARGIN = 0.08
const COVER_TRAVEL = 0.33
const COVER_SPAN = 0.25

const clamp = (value, min, max) => Math.max(min, Math.min(max, value))
const clamp01 = (value) => clamp(value, 0, 1)

/* ------------------------------------------------------------------ */
/*  Static cloth artwork (generated once, never touched per frame)     */
/* ------------------------------------------------------------------ */

// Velvet pleat profile: a smooth cosine running across the bolt of cloth.
const foldWave = (u) => Math.cos(u * TAU * FOLDS + FOLD_PHASE)
const hemBase = (u) => 616 - 3.6 * foldWave(u) - 2.2 * Math.sin(u * Math.PI)
const leftEdge = (y) => 5 + 2 * Math.sin((y / 610) * Math.PI)
const rightEdge = (y) => VIEW_W - 5 - 2 * Math.sin((y / 610) * Math.PI)

const PALETTE = [
  [0, [21, 4, 10]],
  [0.3, [50, 9, 20]],
  [0.56, [87, 21, 36]],
  [0.8, [126, 38, 55]],
  [1, [164, 70, 84]],
]

const mixHex = (a, b, t) =>
  `rgb(${a.map((value, i) => Math.round(value + (b[i] - value) * t)).join(',')})`

const samplePalette = (t) => {
  for (let i = 1; i < PALETTE.length; i += 1) {
    if (t <= PALETTE[i][0]) {
      const [t0, c0] = PALETTE[i - 1]
      const [t1, c1] = PALETTE[i]
      return mixHex(c0, c1, (t - t0) / (t1 - t0))
    }
  }
  return mixHex(PALETTE[PALETTE.length - 1][1], PALETTE[PALETTE.length - 1][1], 0)
}

const PLEAT_STOPS = Array.from({ length: 61 }, (_, i) => {
  const u = i / 60
  const shade = Math.pow(clamp01(0.5 + 0.5 * foldWave(u)), 0.92)
  return { offset: `${(u * 100).toFixed(2)}%`, color: samplePalette(shade) }
})

const HEM_SAMPLES = 64
const hemX = (u, y) => {
  const left = leftEdge(y)
  const right = rightEdge(y)
  return left + (right - left) * u
}

const buildHemPath = (offsetY = 0, from = 0, to = 1) => {
  const pts = []
  const count = 48
  for (let i = 0; i <= count; i += 1) {
    const u = from + ((to - from) * i) / count
    const y = hemBase(u) + offsetY
    pts.push(`${hemX(u, hemBase(u)).toFixed(2)} ${y.toFixed(2)}`)
  }
  return `M ${pts.join(' L ')}`
}

const CLOTH_PATH = (() => {
  const pts = []
  const yTop = 12
  const edgeSteps = 10
  for (let i = 0; i <= edgeSteps; i += 1) {
    const y = yTop + ((604 - yTop) * i) / edgeSteps
    pts.push(`${leftEdge(y).toFixed(2)} ${y.toFixed(2)}`)
  }
  for (let i = 0; i <= HEM_SAMPLES; i += 1) {
    const u = i / HEM_SAMPLES
    const y = hemBase(u)
    pts.push(`${hemX(u, y).toFixed(2)} ${y.toFixed(2)}`)
  }
  for (let i = edgeSteps; i >= 0; i -= 1) {
    const y = yTop + ((604 - yTop) * i) / edgeSteps
    pts.push(`${rightEdge(y).toFixed(2)} ${y.toFixed(2)}`)
  }
  return `M ${pts.join(' L ')} Z`
})()

// Curved fold crests / valleys so the pleats feel gathered at the rod.
const buildFoldLines = (positions, topPinch, bottomSpread, yOffset = 0) => {
  const parts = []
  for (const u of positions) {
    const xt = 100 + (u * VIEW_W - 100) * topPinch
    const xb = 100 + (u * VIEW_W - 100) * bottomSpread
    const yb = hemBase(u) - 12 + yOffset
    const c1x = xt - (xt - 100) * 0.03
    const c2x = xb + (xb - 100) * 0.06
    parts.push(
      `M ${xt.toFixed(2)} 14 C ${c1x.toFixed(2)} 210, ${c2x.toFixed(2)} 440, ${xb.toFixed(2)} ${yb.toFixed(2)}`,
    )
  }
  return parts.join(' ')
}

const CRESTS = Array.from({ length: FOLDS }, (_, k) => (k + 0.5) / FOLDS)
const VALLEYS = Array.from({ length: FOLDS - 1 }, (_, k) => (k + 1) / FOLDS)
const CREST_GLOW = buildFoldLines(CRESTS, 0.92, 1.04)
const CREST_LINE = buildFoldLines(CRESTS, 0.92, 1.04, -1)
const VALLEY_LINE = buildFoldLines(VALLEYS, 0.96, 1.015)
const BRAID_PATH = `M ${(rightEdge(28) - 9).toFixed(2)} 28 C ${(rightEdge(190) - 9).toFixed(2)} 190, ${(rightEdge(420) - 9).toFixed(2)} 420, ${(rightEdge(598) - 8.5).toFixed(2)} 598`
const HEM_TRIM = buildHemPath(-8)
const HEM_CORD = buildHemPath(-8.5)
const HEM_EDGE = buildHemPath(0)
const RING_XS = CRESTS.map((u) => 100 + (u * VIEW_W - 100) * 0.92)

// Two layers of hanging fringe threads under the hem (one combined path each).
const buildFringe = (density, minLen, maxLen, salt) => {
  const parts = []
  for (let i = 0; i < density; i += 1) {
    const u = (i + 0.5) / density
    const x = hemX(u, hemBase(u))
    const lean = ((i * 7 + salt) % 5) - 2
    const len = minLen + ((i * 11 + salt) % 7) * ((maxLen - minLen) / 6)
    const y = hemBase(u) + 1
    parts.push(
      `M ${x.toFixed(2)} ${y.toFixed(2)} L ${(x + lean * 0.45).toFixed(2)} ${(y + len).toFixed(2)}`,
    )
  }
  return parts.join(' ')
}
const FRINGE_BACK = buildFringe(54, 7, 12, 1)
const FRINGE_FRONT = buildFringe(36, 5, 10, 4)

/* ------------------------------------------------------------------ */
/*  Motion                                                             */
/* ------------------------------------------------------------------ */

const SPRING_STIFFNESS = 150
const SPRING_DAMPING = 13
const DRAG_LEAN = 0.0042
const MAX_DRAG_LEAN = 4.6
const HOVER_LEAN = 2.1

const Curtain = ({ side, onCoverage }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const wrapRef = useRef(null)
  const stateRef = useRef({
    p: 0,
    angle: 0,
    angleVel: 0,
    targetAngle: 0,
    dragging: false,
    startX: 0,
    startP: 0,
    lastX: 0,
    lastT: 0,
    lastVelX: 0,
    stageW: 0,
    stageLeft: 0,
    raf: 0,
    lastTime: 0,
    coverage: 0,
    reduced: false,
  })

  // Pulling the left curtain shut moves it right (+1); the right one left (-1).
  const closeDir = side === 'left' ? 1 : -1

  const applyTransform = useCallback(() => {
    const el = wrapRef.current
    const s = stateRef.current
    if (!el || !s.stageW) return
    const tx = closeDir * s.p * TRAVEL * s.stageW
    const scale = SCALE_OPEN + (SCALE_CLOSED - SCALE_OPEN) * s.p
    el.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0) rotate(${s.angle.toFixed(3)}deg) scaleX(${scale.toFixed(4)})`
  }, [closeDir])

  const reportCoverage = useCallback(
    (force = false) => {
      const s = stateRef.current
      const cover = Number(
        clamp01((s.p * COVER_TRAVEL - COVER_MARGIN) / COVER_SPAN).toFixed(3),
      )
      if (force || Math.abs(cover - s.coverage) > 0.003) {
        s.coverage = cover
        onCoverage?.(side, cover)
      }
    },
    [onCoverage, side],
  )

  const measureStage = useCallback(() => {
    const stage = wrapRef.current?.parentElement
    if (!stage) return
    const rect = stage.getBoundingClientRect()
    const s = stateRef.current
    if (rect.width > 0) {
      s.stageW = rect.width
      s.stageLeft = rect.left
    } else if (!s.stageW) {
      s.stageW = 360
    }
    applyTransform()
  }, [applyTransform])

  const tick = useCallback(
    function tickFrame(now) {
      const s = stateRef.current
      s.raf = 0
      const dt = Math.min(0.048, Math.max(0.008, (now - (s.lastTime || now)) / 1000)) || 0.016
      s.lastTime = now

      // Critically-ish damped spring gives the cloth its trailing swing and
      // settles with a small natural overshoot after a drag.
      const acc =
        -SPRING_STIFFNESS * (s.angle - s.targetAngle) - SPRING_DAMPING * s.angleVel
      s.angleVel += acc * dt
      s.angle += s.angleVel * dt
      const settled =
        Math.abs(s.angle - s.targetAngle) < 0.015 && Math.abs(s.angleVel) < 0.04
      if (settled) {
        s.angle = s.targetAngle
        s.angleVel = 0
      }
      applyTransform()
      if (!settled) s.raf = requestAnimationFrame(tickFrame)
      else s.lastTime = 0
    },
    [applyTransform],
  )

  const kick = useCallback(() => {
    const s = stateRef.current
    if (!s.raf) s.raf = requestAnimationFrame(tick)
  }, [tick])

  useEffect(() => {
    const s = stateRef.current
    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    s.reduced = reduceQuery.matches
    measureStage()
    reportCoverage(true)
    let resizeObserver
    if (typeof ResizeObserver !== 'undefined' && wrapRef.current?.parentElement) {
      resizeObserver = new ResizeObserver(() => measureStage())
      resizeObserver.observe(wrapRef.current.parentElement)
    } else {
      window.addEventListener('resize', measureStage)
    }
    const onReduceChange = (event) => {
      s.reduced = event.matches
      if (event.matches) {
        s.targetAngle = 0
        s.angle = 0
        s.angleVel = 0
        applyTransform()
      }
    }
    reduceQuery.addEventListener?.('change', onReduceChange)
    return () => {
      resizeObserver?.disconnect()
      window.removeEventListener('resize', measureStage)
      reduceQuery.removeEventListener?.('change', onReduceChange)
      if (s.raf) cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const hoverLeanFor = (clientX) => {
    const s = stateRef.current
    if (!s.stageW) return 0
    const centerFrac =
      closeDir === 1
        ? CENTER_OPEN + s.p * TRAVEL
        : 1 - (CENTER_OPEN + s.p * TRAVEL)
    const centerX = s.stageLeft + centerFrac * s.stageW
    const half = Math.max(24, (PANEL_W * s.stageW) / 2)
    return clamp((clientX - centerX) / half, -1, 1) * HOVER_LEAN
  }

  const handlePointerEnter = (event) => {
    const s = stateRef.current
    if (s.dragging || s.reduced) return
    measureStage()
    s.targetAngle = hoverLeanFor(event.clientX)
    kick()
  }

  const handlePointerMove = (event) => {
    const s = stateRef.current
    if (s.dragging || s.reduced) return
    s.targetAngle = hoverLeanFor(event.clientX)
    kick()
  }

  const handlePointerLeave = () => {
    const s = stateRef.current
    if (s.dragging) return
    s.targetAngle = 0
    kick()
  }

  const handlePointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const s = stateRef.current
    measureStage()
    const travelPx = Math.max(24, TRAVEL * s.stageW)
    s.dragging = true
    s.startX = event.clientX
    s.startP = s.p
    s.lastX = event.clientX
    s.lastT = performance.now()
    s.lastVelX = 0
    s.angleVel = 0
    s.angle = Number(s.angle) || 0
    s.targetAngle = 0
    wrapRef.current?.classList.add('is-dragging')
    try {
      wrapRef.current?.setPointerCapture?.(event.pointerId)
    } catch {
      /* pointer capture is optional */
    }

    const onMove = (moveEvent) => {
      const now = performance.now()
      const dt = Math.max(0.008, (now - s.lastT) / 1000)
      const velX = (moveEvent.clientX - s.lastX) / dt
      s.lastX = moveEvent.clientX
      s.lastT = now
      s.lastVelX = s.lastVelX * 0.55 + velX * 0.45

      const delta = ((moveEvent.clientX - s.startX) * closeDir) / travelPx
      const nextP = clamp01(s.startP + delta)
      if (nextP !== s.p) {
        s.p = nextP
        reportCoverage()
      }
      if (s.reduced) {
        s.targetAngle = 0
        s.angle = 0
        s.angleVel = 0
      } else {
        // The hem trails behind the rod while the cloth slides sideways.
        const lean = clamp(s.lastVelX * DRAG_LEAN, -MAX_DRAG_LEAN, MAX_DRAG_LEAN)
        s.targetAngle = Number(lean.toFixed(3))
      }
      applyTransform()
      kick()
    }
    const onUp = () => {
      s.dragging = false
      s.targetAngle = 0
      wrapRef.current?.classList.remove('is-dragging')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      reportCoverage(true)
      if (Math.abs(s.p - s.startP) > 0.06) {
        playSfx('curtainSwish', { pan: side === 'left' ? -0.3 : 0.3 })
      }
      if (!s.reduced) kick()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  return (
    <div
      ref={wrapRef}
      className={`curtain curtain-${side}`}
      aria-hidden="true"
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
    >
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient
            id={`${uid}-pleat`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2={VIEW_W}
            y2="0"
          >
            {PLEAT_STOPS.map((stop) => (
              <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
            ))}
          </linearGradient>
          <linearGradient
            id={`${uid}-shade`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2="0"
            y2={VIEW_H}
          >
            <stop offset="0" stopColor="#050104" stopOpacity="0.74" />
            <stop offset="0.13" stopColor="#050104" stopOpacity="0.14" />
            <stop offset="0.46" stopColor="#050104" stopOpacity="0" />
            <stop offset="0.82" stopColor="#050104" stopOpacity="0.08" />
            <stop offset="1" stopColor="#050104" stopOpacity="0.44" />
          </linearGradient>
          <radialGradient id={`${uid}-sheen`} cx="0.3" cy="0.12" r="0.78">
            <stop offset="0" stopColor="#ffe3dc" stopOpacity="0.2" />
            <stop offset="0.45" stopColor="#ffd7ce" stopOpacity="0.05" />
            <stop offset="1" stopColor="#ffd7ce" stopOpacity="0" />
          </radialGradient>
          <linearGradient
            id={`${uid}-rim`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2={VIEW_W}
            y2="0"
          >
            <stop offset="0" stopColor="#040106" stopOpacity="0.34" />
            <stop offset="0.12" stopColor="#040106" stopOpacity="0" />
            <stop offset="0.7" stopColor="#b9d3ff" stopOpacity="0" />
            <stop offset="0.9" stopColor="#b9d3ff" stopOpacity="0.06" />
            <stop offset="1" stopColor="#d4e5ff" stopOpacity="0.16" />
          </linearGradient>
          <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f2e0b4" />
            <stop offset="0.45" stopColor="#c8a96a" />
            <stop offset="1" stopColor="#6f5128" />
          </linearGradient>
          <linearGradient id={`${uid}-tassel`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#6f5128" />
            <stop offset="0.35" stopColor="#d9bc82" />
            <stop offset="0.6" stopColor="#f0dcae" />
            <stop offset="1" stopColor="#a9854c" />
          </linearGradient>
          <clipPath id={`${uid}-cloth`}>
            <path d={CLOTH_PATH} />
          </clipPath>
        </defs>

        {/* hanging fringe threads under the hem */}
        <path
          d={FRINGE_BACK}
          fill="none"
          stroke="#7b5a2f"
          strokeWidth="1.15"
          strokeLinecap="round"
          opacity="0.8"
        />
        <path
          d={FRINGE_FRONT}
          fill="none"
          stroke="#d2b175"
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.62"
        />

        {/* velvet cloth body */}
        <g clipPath={`url(#${uid}-cloth)`}>
          <path d={CLOTH_PATH} fill={`url(#${uid}-pleat)`} />

          {/* soft crease glow on the fold crests, deep shadow in the valleys */}
          <path
            d={CREST_GLOW}
            fill="none"
            stroke="#ffe1d8"
            strokeOpacity="0.075"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d={CREST_LINE}
            fill="none"
            stroke="#ffebe4"
            strokeOpacity="0.14"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d={VALLEY_LINE}
            fill="none"
            stroke="#070106"
            strokeOpacity="0.34"
            strokeWidth="5.5"
            strokeLinecap="round"
          />

          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill={`url(#${uid}-shade)`} />
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill={`url(#${uid}-sheen)`} />
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill={`url(#${uid}-rim)`} />

          {/* gilt braid running down the inner edge */}
          <path
            d={BRAID_PATH}
            fill="none"
            stroke="#6f4f29"
            strokeWidth="5.4"
            strokeOpacity="0.9"
            strokeLinecap="round"
          />
          <path
            d={BRAID_PATH}
            fill="none"
            stroke="#d9bc82"
            strokeWidth="2.1"
            strokeOpacity="0.86"
            strokeDasharray="4.5 3"
            strokeLinecap="round"
          />
          <path
            d={BRAID_PATH}
            fill="none"
            stroke="#f6e5b8"
            strokeWidth="0.7"
            strokeOpacity="0.8"
            strokeDasharray="1 7"
            strokeLinecap="round"
          />
        </g>

        {/* fringed hem with a gold border */}
        <path
          d={HEM_EDGE}
          fill="none"
          stroke="#320c15"
          strokeWidth="2.4"
          opacity="0.55"
        />
        <path
          d={HEM_TRIM}
          fill="none"
          stroke="#6f5128"
          strokeWidth="5.2"
          strokeOpacity="0.92"
          strokeLinecap="round"
        />
        <path
          d={HEM_CORD}
          fill="none"
          stroke="#e0c58f"
          strokeWidth="2"
          strokeOpacity="0.86"
          strokeDasharray="5 2.6"
          strokeLinecap="round"
        />

        {/* brass rings gathering the cloth onto the rod */}
        {RING_XS.map((x, i) => (
          <g key={i}>
            <ellipse
              cx={x}
              cy={5.5}
              rx="4.6"
              ry="8.6"
              fill="none"
              stroke={`url(#${uid}-gold)`}
              strokeWidth="2.5"
            />
            <path
              d={`M ${(x - 2.6).toFixed(2)} 0.5 Q ${(x - 4.2).toFixed(2)} 5.5 ${(x - 2.4).toFixed(2)} 10.4`}
              fill="none"
              stroke="#faedc8"
              strokeWidth="0.7"
              strokeOpacity="0.7"
              strokeLinecap="round"
            />
            <path
              d={`M ${(x - 3.4).toFixed(2)} 13.2 Q ${x.toFixed(2)} 16.4 ${(x + 3.4).toFixed(2)} 13.2`}
              fill="none"
              stroke="#080207"
              strokeWidth="1.4"
              strokeOpacity="0.4"
            />
          </g>
        ))}

        {/* gilt tassel at the inner bottom corner */}
        <g>
          <line
            x1={rightEdge(594) - 9}
            y1="594"
            x2={rightEdge(612) - 9}
            y2="612"
            stroke="#c8a96a"
            strokeWidth="1.8"
          />
          <circle cx={rightEdge(613) - 9} cy="614" r="4" fill={`url(#${uid}-tassel)`} />
          <path
            d={`M ${rightEdge(614) - 17} 618 L ${rightEdge(614) - 1} 618 L ${rightEdge(614) + 2} 636 Q ${rightEdge(614) - 9} 640 ${rightEdge(614) - 20} 636 Z`}
            fill={`url(#${uid}-tassel)`}
            stroke="#6f4f29"
            strokeWidth="0.6"
          />
          <path
            d={`M ${rightEdge(614) - 14} 620 L ${rightEdge(614) - 16} 635 M ${rightEdge(614) - 11} 620 L ${rightEdge(614) - 12} 637 M ${rightEdge(614) - 8} 620 L ${rightEdge(614) - 8} 638 M ${rightEdge(614) - 5} 620 L ${rightEdge(614) - 4} 637 M ${rightEdge(614) - 2} 620 L ${rightEdge(614)} 635`}
            fill="none"
            stroke="#5d411f"
            strokeWidth="0.8"
            opacity="0.65"
          />
          <path
            d={`M ${rightEdge(614) - 17} 618 H ${rightEdge(614) - 1}`}
            stroke="#f4e2b8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  )
}

export default memo(Curtain)
