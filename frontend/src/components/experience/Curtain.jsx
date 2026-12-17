import { useCallback, useEffect, useId, useRef } from 'react'

const VIEW_W = 200
const VIEW_H = 640
const STRIPS = 20
const SAMPLES = 16
const PLEATS = 6

const mix = (a, b, t) => Math.round(a + (b - a) * t)
const mixColor = (c1, c2, t) => {
  const a = [1, 3, 5].map((i) => parseInt(c1.slice(i, i + 2), 16))
  const b = [1, 3, 5].map((i) => parseInt(c2.slice(i, i + 2), 16))
  return `rgb(${a.map((v, i) => mix(v, b[i], t)).join(',')})`
}

// Deep wine velvet with a gilt braid on the inner edge.
const DARK = '#1c060d'
const MID = '#45111f'
const LIGHT = '#7e2636'
const GOLD_DARK = '#7b5f33'
const GOLD_LIGHT = '#d9bc82'

const stripColor = (index) => {
  const xn = (index + 0.5) / STRIPS
  const wave = 0.5 + 0.5 * Math.cos(xn * Math.PI * 2 * PLEATS + Math.PI)
  const lift = Math.sin(xn * Math.PI) * 0.12
  const level = Math.max(0, Math.min(1, wave + lift - 0.06))
  if (index === STRIPS - 1) {
    return mixColor(GOLD_DARK, GOLD_LIGHT, 0.25 + level * 0.65)
  }
  if (index === STRIPS - 2) {
    return mixColor('#2a0912', '#5e1826', level)
  }
  if (level < 0.5) {
    return mixColor(DARK, MID, level * 2)
  }
  return mixColor(MID, LIGHT, (level - 0.5) * 2)
}

const COLORS = Array.from({ length: STRIPS }, (_, i) => stripColor(i))

const hemAt = (xn) => 624 + 6 * Math.sin(xn * Math.PI * 5) - 5 * Math.sin(xn * Math.PI)

const shiftAt = (y, amp, bendY) => {
  const yn = y / VIEW_H
  const pin = Math.max(0, Math.min(1, y / 92))
  const gauss = Math.exp(-((yn - bendY) ** 2) / (2 * 0.2 ** 2))
  return amp * gauss * pin
}

const buildStripPath = (index, amp, bendY) => {
  const x0 = (index / STRIPS) * VIEW_W
  const x1 = ((index + 1) / STRIPS) * VIEW_W
  const xnMid = (index + 0.5) / STRIPS
  const hem = hemAt(xnMid)
  const points = []

  for (let s = 0; s <= SAMPLES; s += 1) {
    const y = (s / SAMPLES) * hem
    // slightly pinch the pleats at the rod
    const pinch = 1 - 0.06 * (1 - Math.min(1, y / 120))
    const x = VIEW_W / 2 + (x0 - VIEW_W / 2) * pinch
    points.push(`${(x + shiftAt(y, amp, bendY)).toFixed(2)} ${y.toFixed(1)}`)
  }
  for (let s = SAMPLES; s >= 0; s -= 1) {
    const y = (s / SAMPLES) * hem
    const pinch = 1 - 0.06 * (1 - Math.min(1, y / 120))
    const x = VIEW_W / 2 + (x1 - VIEW_W / 2) * pinch
    points.push(`${(x + shiftAt(y, amp, bendY)).toFixed(2)} ${y.toFixed(1)}`)
  }
  return `M ${points.join(' L ')} Z`
}

const buildHemPath = (amp, bendY, offset = -2) => {
  const pts = []
  for (let i = 0; i <= 30; i += 1) {
    const xn = i / 30
    const x = xn * VIEW_W
    const y = hemAt(xn) + offset
    pts.push(`${(x + shiftAt(y, amp, bendY)).toFixed(2)} ${y.toFixed(1)}`)
  }
  return `M ${pts.join(' L ')}`
}

// Embroidered braid running down the inner edge (right side before mirroring).
const buildBraidPath = (amp, bendY) => {
  const pts = []
  const x = VIEW_W - 8.5
  for (let i = 0; i <= 24; i += 1) {
    const y = 34 + (i / 24) * (hemAt(0.96) - 46)
    pts.push(`${(x + shiftAt(y, amp, bendY)).toFixed(2)} ${y.toFixed(1)}`)
  }
  return `M ${pts.join(' L ')}`
}

/**
 * Heavy castle drapery. Hovering makes the velvet bend locally toward the
 * pointer; dragging pulls the panel open or closed along the rod.
 */
const CLOSE_FRACTION = 0.33
const COVER_START = -0.08
const COVER_SPAN = 0.25
const clamp01 = (value) => Math.max(0, Math.min(1, value))

/**
 * Heavy castle drapery. Hovering makes the velvet bend locally toward the
 * pointer; dragging pulls the panel along its rod between the open rest stop
 * (flush with the rod ends) and the closed stop (panels meeting at the centre).
 * The panel's overlap with the glass is reported through onCoverage so the
 * room lighting can respond to how much of the window is curtained off.
 */
const Curtain = ({ side, onCoverage }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const wrapRef = useRef(null)
  const stripRefs = useRef([])
  const hemRef = useRef(null)
  const fringeRef = useRef(null)
  const braidRef = useRef(null)
  const coverageRef = useRef(0)
  const stateRef = useRef({
    open: 0,
    dragging: false,
    startX: 0,
    startOpen: 0,
    amp: 0,
    targetAmp: 0,
    bendY: 0.5,
    targetBendY: 0.5,
    raf: 0,
  })

  const dir = side === 'left' ? -1 : 1

  const paint = useCallback((amp, bendY) => {
    stripRefs.current.forEach((el, index) => {
      if (el) el.setAttribute('d', buildStripPath(index, amp, bendY))
    })
    hemRef.current?.setAttribute('d', buildHemPath(amp, bendY))
    fringeRef.current?.setAttribute('d', buildHemPath(amp, bendY, 3.5))
    braidRef.current?.setAttribute('d', buildBraidPath(amp, bendY))
  }, [])

  const stageWidth = () => wrapRef.current?.parentElement?.getBoundingClientRect().width || 1

  const applyTransform = useCallback(() => {
    const el = wrapRef.current
    if (!el) return
    const { open } = stateRef.current
    const x = dir * open * stageWidth()
    const tilt = dir * open * 1.7
    el.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) rotate(${tilt.toFixed(3)}deg)`
  }, [dir])

  const reportCoverage = useCallback(() => {
    const cover = clamp01((COVER_START - stateRef.current.open) / COVER_SPAN)
    if (Math.abs(cover - coverageRef.current) > 0.004) {
      coverageRef.current = cover
      onCoverage?.(side, Number(cover.toFixed(3)))
    }
  }, [onCoverage, side])

  const tick = useCallback(
    function tickFrame() {
      const s = stateRef.current
      s.raf = 0
      const ease = 0.16
      s.amp += (s.targetAmp - s.amp) * ease
      s.bendY += (s.targetBendY - s.bendY) * ease
      const settled =
        Math.abs(s.targetAmp - s.amp) < 0.04 && Math.abs(s.targetBendY - s.bendY) < 0.002
      if (settled) {
        s.amp = s.targetAmp
        s.bendY = s.targetBendY
      }
      paint(s.amp, s.bendY)
      if (!settled) s.raf = requestAnimationFrame(tickFrame)
    },
    [paint],
  )

  const kick = useCallback(() => {
    if (!stateRef.current.raf) stateRef.current.raf = requestAnimationFrame(tick)
  }, [tick])

  useEffect(() => {
    const state = stateRef.current
    applyTransform()
    onCoverage?.(side, 0)
    return () => {
      if (state.raf) cancelAnimationFrame(state.raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handlePointerMove = (event) => {
    const s = stateRef.current
    if (s.dragging) return
    const rect = wrapRef.current?.getBoundingClientRect()
    if (!rect) return
    const xFrac = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
    const yFrac = Math.max(0.08, Math.min(0.92, (event.clientY - rect.top) / rect.height))
    const toward = (xFrac - 0.5) * 2
    const push = (toward >= 0 ? 1 : -1) * (3.5 + Math.abs(toward) * 10)
    s.targetAmp = side === 'right' ? -push : push
    s.targetBendY = yFrac
    kick()
  }

  const handlePointerLeave = () => {
    const s = stateRef.current
    if (s.dragging) return
    s.targetAmp = 0
    kick()
  }

  const handlePointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const s = stateRef.current
    s.dragging = true
    s.startX = event.clientX
    s.startOpen = s.open
    s.targetAmp = 0
    wrapRef.current?.classList.add('is-dragging')
    applyTransform()

    const width = Math.max(1, stageWidth())
    const onMove = (moveEvent) => {
      const delta = ((moveEvent.clientX - s.startX) * dir) / width
      s.open = Math.max(-CLOSE_FRACTION, Math.min(0, s.startOpen + delta))
      applyTransform()
      reportCoverage()
    }
    const onUp = () => {
      s.dragging = false
      wrapRef.current?.classList.remove('is-dragging')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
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
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
    >
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`${uid}-shade`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#05020a" stopOpacity="0.62" />
            <stop offset="0.14" stopColor="#05020a" stopOpacity="0" />
            <stop offset="0.78" stopColor="#05020a" stopOpacity="0" />
            <stop offset="1" stopColor="#05020a" stopOpacity="0.42" />
          </linearGradient>
          <linearGradient id={`${uid}-edge`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#05020a" stopOpacity="0.36" />
            <stop offset="0.16" stopColor="#05020a" stopOpacity="0" />
            <stop offset="0.82" stopColor="#05020a" stopOpacity="0" />
            <stop offset="1" stopColor="#05020a" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        {COLORS.map((color, index) => (
          <path
            key={index}
            ref={(el) => {
              stripRefs.current[index] = el
            }}
            d={buildStripPath(index, 0, 0.5)}
            fill={color}
          />
        ))}

        {/* cloth shading + pleat shading */}
        <rect x="0" y="26" width={VIEW_W} height={VIEW_H - 26} fill={`url(#${uid}-shade)`} />
        <rect x="0" y="26" width={VIEW_W} height={VIEW_H - 26} fill={`url(#${uid}-edge)`} />

        {/* rod pocket */}
        <rect x="0" y="0" width={VIEW_W} height="26" fill="#12040a" opacity="0.72" />
        <g fill="#c8a96a" opacity="0.42">
          {[8, 34, 64, 96, 128, 160, 186].map((x) => (
            <rect key={x} x={x} y="-2" width="7" height="30" rx="3.5" />
          ))}
        </g>
        <line x1="0" y1="26" x2={VIEW_W} y2="26" stroke="rgba(230, 200, 140, 0.35)" strokeWidth="1.6" />

        {/* soft velvet sheen along the crests of the folds */}
        <g fill="none" strokeLinecap="round" stroke="#ffd9cf" strokeOpacity="0.07" strokeWidth="4.5">
          <path d="M 16 34 C 12 210 18 420 14 598" />
          <path d="M 50 34 C 46 210 52 420 48 606" />
          <path d="M 83 34 C 80 210 86 420 82 610" />
          <path d="M 117 34 C 114 210 120 420 116 610" />
          <path d="M 150 34 C 147 210 153 420 149 604" />
          <path d="M 178 34 C 176 210 180 420 177 600" />
        </g>

        {/* gilt braid along the inner edge */}
        <path
          ref={braidRef}
          d={buildBraidPath(0, 0.5)}
          fill="none"
          stroke="#d9bc82"
          strokeOpacity="0.72"
          strokeWidth="2.2"
          strokeDasharray="3 4"
          strokeLinecap="round"
        />

        {/* fringed hem with a gold border */}
        <path
          ref={fringeRef}
          d={buildHemPath(0, 0.5, 3.5)}
          fill="none"
          stroke="#b08c50"
          strokeOpacity="0.75"
          strokeWidth="6"
          strokeDasharray="1.4 4.4"
        />
        <path
          ref={hemRef}
          d={buildHemPath(0, 0.5)}
          fill="none"
          stroke="#d2b072"
          strokeOpacity="0.8"
          strokeWidth="2.6"
        />

        {/* gilt tassel on the inner corner */}
        <g transform="translate(191.5 600)" fill="#c8a96a">
          <line x1="0" y1="-6" x2="0" y2="4" stroke="#c8a96a" strokeWidth="2" />
          <circle cx="0" cy="5" r="4.2" />
          <path d="M -4.5 9 L 4.5 9 L 7 30 Q 0 35 -7 30 Z" fill="#b28a4e" />
          <path d="M -2 11 L -3.5 30 M 0 11 L 0 32 M 2 11 L 3.5 30" stroke="#7b5f33" strokeWidth="1" opacity="0.7" />
          <path d="M -4.5 9 H 4.5" stroke="#f0dcae" strokeWidth="1.6" opacity="0.8" />
        </g>
      </svg>
    </div>
  )
}

export default Curtain
