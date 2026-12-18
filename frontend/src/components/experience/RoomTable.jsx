import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { playSfx } from '../../utils/sound'

const CORD_MAX = 96
const CORD_TOGGLE = 36
const VIEW_W = 240
const VIEW_H = 306
// The table SVG uses viewBox="0 -26 240 306", so view-box y maps to
// (y + 26) / 306 of the wrap height.
const TABLE_Y_OFFSET = 26
const CORD_ANCHOR = { x: 166, y: 178 }
const CORD_REST = { x: 166, y: 250 }

// Books rest on the tabletop in the same view-box coordinates as the old
// static stack. They can be dragged off the table and thrown to the floor.
const TABLE_BOOKS = [
  { id: 'burgundy', label: 'Burgundy ledger', x: 24, y: 163, w: 68, h: 13, restRot: -1.4, spin: 14 },
  { id: 'teal', label: 'Green folio', x: 30, y: 151, w: 58, h: 12, restRot: 1.1, spin: 22 },
  { id: 'leather', label: 'Leather pocket book', x: 38, y: 141, w: 44, h: 10, restRot: -0.8, spin: 9 },
]

const clampNum = (value, min, max) => Math.min(Math.max(value, min), max)

const bookBoxStyle = ({ x, y, w, h }) => ({
  left: `${(x / VIEW_W) * 100}%`,
  top: `${((y + TABLE_Y_OFFSET) / VIEW_H) * 100}%`,
  width: `${(w / VIEW_W) * 100}%`,
  height: `${(h / VIEW_H) * 100}%`,
})

/**
 * One draggable book. Pointer movement pulls it off the tabletop with the
 * cursor; releasing beyond the table edge tumbles it down onto the floor
 * where it stays for good. Releasing on the table settles it back onto its
 * spot. The lamp table itself never moves.
 */
const TableBook = ({ book, wrapRef }) => {
  const [phase, setPhase] = useState('table')
  const [committed, setCommitted] = useState(() => ({ x: 0, y: 0, rot: book.restRot }))
  const btnRef = useRef(null)
  const tfRef = useRef({ x: 0, y: 0, rot: book.restRot })
  const rafRef = useRef(0)
  const dragCleanupRef = useRef(null)

  const apply = (next) => {
    tfRef.current = next
    const el = btnRef.current
    if (el) {
      el.style.transform = `translate3d(${next.x.toFixed(2)}px, ${next.y.toFixed(2)}px, 0) rotate(${next.rot.toFixed(2)}deg)`
    }
  }

  const stopAnim = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
  }

  useEffect(
    () => () => {
      stopAnim()
      dragCleanupRef.current?.()
    },
    [],
  )

  const metrics = () => {
    const wrap = wrapRef.current
    if (!wrap) return null
    const rect = wrap.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    return {
      rect,
      w: rect.width,
      h: rect.height,
      baseCx: ((book.x + book.w / 2) / VIEW_W) * rect.width,
      baseCy: ((book.y + book.h / 2 + TABLE_Y_OFFSET) / VIEW_H) * rect.height,
      bookW: (book.w / VIEW_W) * rect.width,
    }
  }

  const settleOnTable = (from, targetX, targetY) => {
    stopAnim()
    const started = performance.now()
    const duration = 420
    setPhase('settle')
    const step = (now) => {
      const t = Math.min(1, (now - started) / duration)
      const ease = 1 - (1 - t) ** 3
      const wobble = Math.sin(t * Math.PI * 2.5) * (1 - t) * 3
      apply({
        x: from.x + (targetX - from.x) * ease,
        y: from.y + (targetY - from.y) * ease,
        rot: from.rot + (book.restRot - from.rot) * ease + wobble,
      })
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else {
        rafRef.current = 0
        apply({ x: targetX, y: targetY, rot: book.restRot })
        setCommitted({ x: targetX, y: targetY, rot: book.restRot })
        setPhase('table')
      }
    }
    rafRef.current = requestAnimationFrame(step)
  }

  const fallToFloor = (from, to, lift) => {
    stopAnim()
    const started = performance.now()
    const duration = 680
    setPhase('falling')
    playSfx('bookWhoosh', { pan: to.x >= from.x ? 0.25 : -0.25 })
    const step = (now) => {
      const t = Math.min(1, (now - started) / duration)
      const glide = 1 - (1 - t) ** 2
      const x = from.x + (to.x - from.x) * glide
      // Gravity curve + a little upward arc from the throw velocity.
      const y = from.y + (to.y - from.y) * t * t - lift * Math.sin(Math.PI * t) * (0.35 + 0.65 * (1 - t * 0.4))
      const rot = from.rot + (to.rot - from.rot) * (0.25 * t + 0.75 * (1 - (1 - t) ** 2))
      apply({ x, y, rot })
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else {
        rafRef.current = 0
        apply({ x: to.x, y: to.y, rot: to.rot })
        setCommitted({ x: to.x, y: to.y, rot: to.rot })
        setPhase('floor')
        playSfx('bookDrop', { pan: to.x >= from.x ? 0.25 : -0.25 })
      }
    }
    rafRef.current = requestAnimationFrame(step)
  }

  const handlePointerDown = (event) => {
    if (phase === 'falling') return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const m = metrics()
    if (!m) return
    event.preventDefault()
    event.stopPropagation()
    stopAnim()
    const start = tfRef.current
    const drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      baseX: start.x,
      baseY: start.y,
      baseRot: start.rot,
      lastX: event.clientX,
      lastY: event.clientY,
      lastT: performance.now(),
      vx: 0,
      vy: 0,
      dx: 0,
      moved: false,
    }
    setPhase('drag')

    const onMove = (moveEvent) => {
      if (moveEvent.pointerId !== drag.pointerId) return
      moveEvent.preventDefault()
      const now = performance.now()
      const dt = Math.max(1, now - drag.lastT)
      drag.vx = drag.vx * 0.62 + ((moveEvent.clientX - drag.lastX) / dt) * 1000 * 0.38
      drag.vy = drag.vy * 0.62 + ((moveEvent.clientY - drag.lastY) / dt) * 1000 * 0.38
      drag.lastX = moveEvent.clientX
      drag.lastY = moveEvent.clientY
      drag.lastT = now
      const dx = moveEvent.clientX - drag.startX
      const dy = moveEvent.clientY - drag.startY
      drag.dx = dx
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) drag.moved = true
      apply({
        x: drag.baseX + dx,
        y: drag.baseY + dy,
        rot: drag.baseRot + clampNum(dx * 0.16, -18, 18),
      })
    }

    const finish = (endEvent) => {
      if (endEvent && endEvent.pointerId !== undefined && endEvent.pointerId !== drag.pointerId) return
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
      dragCleanupRef.current = null

      const fresh = metrics()
      if (!fresh) {
        settleOnTable(tfRef.current, 0, 0)
        return
      }
      const current = tfRef.current
      const cx = fresh.baseCx + current.x
      const cy = fresh.baseCy + current.y
      const onTable =
        cx >= fresh.w * 0.04 &&
        cx <= fresh.w * 0.96 &&
        cy >= fresh.h * 0.32 &&
        cy <= fresh.h * 0.72

      if (onTable) {
        // Rest cleanly on the tabletop at the chosen horizontal spot.
        const maxTableOffset = fresh.w * 0.32
        const targetX = clampNum(current.x, -maxTableOffset * 0.45, maxTableOffset)
        const targetY = clampNum(current.y, -18, 10)
        settleOnTable(current, targetX, targetY)
        return
      }

      // Released past the table edge: carry the throw's momentum and let the
      // book tumble down to the floor, where it remains grab-able.
      const dir =
        Math.abs(drag.vx) > 90 ? Math.sign(drag.vx) : drag.dx >= 0 || cx > fresh.w * 0.5 ? 1 : -1
      let targetCx = cx + clampNum(drag.vx * 0.13, -fresh.w * 0.7, fresh.w * 0.7)
      if (Math.abs(drag.vx) < 90) targetCx += dir * fresh.w * 0.14
      const targetClientX = clampNum(
        fresh.rect.left + targetCx,
        20 + fresh.bookW / 2,
        window.innerWidth - 20 - fresh.bookW / 2,
      )
      targetCx = targetClientX - fresh.rect.left
      const floorCy = fresh.h * 0.955
      const to = {
        x: targetCx - fresh.baseCx,
        y: floorCy - fresh.baseCy,
        rot: book.restRot + dir * (360 + book.spin),
      }
      const lift = clampNum(-drag.vy * 0.03 + 16, 8, 96)
      void drag.moved
      fallToFloor(current, to, lift)
    }

    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
    dragCleanupRef.current = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
    }
  }

  return (
    <button
      ref={btnRef}
      type="button"
      className={`table-book table-book--${book.id} ${phase === 'drag' ? 'is-dragging' : ''} ${
        phase === 'floor' ? 'is-floor' : ''
      }`}
      style={{
        ...bookBoxStyle(book),
        transform: `translate3d(${committed.x.toFixed(2)}px, ${committed.y.toFixed(2)}px, 0) rotate(${committed.rot.toFixed(2)}deg)`,
      }}
      aria-label={`Move the ${book.label.toLowerCase()}`}
      title={`Drag the ${book.label.toLowerCase()} anywhere — onto the floor or back on the table`}
      onClick={(event) => event.preventDefault()}
      onPointerDown={handlePointerDown}
      onDragStart={(event) => event.preventDefault()}
    >
      <span className="table-book-band" aria-hidden="true" />
    </button>
  )
}

const TableBooks = ({ wrapRef }) => (
  <div className="table-books" aria-label="Books on the table">
    {TABLE_BOOKS.map((book) => (
      <TableBook key={book.id} book={book} wrapRef={wrapRef} />
    ))}
  </div>
)

/**
 * A carved gothic side table holding a brass castle lantern and a stack of
 * well-worn books. Clicking the table (or the pull cord) toggles the lantern.
 * The cord can be dragged freely in any direction — the string stays attached
 * to the lantern, stretches with the bead, springs back, and a proper pull
 * toggles the lamp just like a real lantern chain.
 */
const RoomTable = ({ on, onToggle }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const id = (name) => `${uid}-${name}`

  const wrapRef = useRef(null)
  const svgRef = useRef(null)
  const dragRef = useRef(null)
  const offsetRef = useRef({ x: 0, y: 0 })
  const springRef = useRef(0)
  const justToggledRef = useRef(false)
  const suppressTimerRef = useRef(0)
  const [dragging, setDragging] = useState(false)

  // Direct SVG element refs so cord dragging & spring-back never re-render React.
  const cordRefs = useRef({
    shadow: null,
    gold: null,
    dash: null,
    glow: null,
    pulse: null,
    beadGroup: null,
    tassel: null,
    hitLine: null,
    hitDot: null,
  })

  const paintCord = useCallback((next) => {
    offsetRef.current = next
    const beadX = CORD_REST.x + next.x
    const beadY = CORD_REST.y + next.y
    const vx = beadX - CORD_ANCHOR.x
    const vy = beadY - CORD_ANCHOR.y
    const cordLength = Math.hypot(vx, vy)
    const ux = cordLength > 0.001 ? vx / cordLength : 0
    const uy = cordLength > 0.001 ? vy / cordLength : 1
    const tasselAngle = cordLength > 0.5 ? (Math.atan2(vy, vx) * 180) / Math.PI - 90 : 0
    const stringEndX = (beadX - ux * 4.6).toFixed(2)
    const stringEndY = (beadY - uy * 4.6).toFixed(2)
    const dashStartX = (CORD_ANCHOR.x + ux * 5).toFixed(2)
    const dashStartY = (CORD_ANCHOR.y + uy * 5).toFixed(2)
    const dashEndX = (beadX - ux * 12.5).toFixed(2)
    const dashEndY = (beadY - uy * 12.5).toFixed(2)
    const hitEndX = (beadX + ux * 18).toFixed(2)
    const hitEndY = (beadY + uy * 18).toFixed(2)
    const bx = beadX.toFixed(2)
    const by = beadY.toFixed(2)
    const r = cordRefs.current

    if (r.shadow) {
      r.shadow.setAttribute('x2', stringEndX)
      r.shadow.setAttribute('y2', stringEndY)
      r.shadow.setAttribute('opacity', cordLength > 6 ? '0.92' : '0')
    }
    if (r.gold) {
      r.gold.setAttribute('x2', stringEndX)
      r.gold.setAttribute('y2', stringEndY)
      r.gold.setAttribute('opacity', cordLength > 6 ? '1' : '0')
    }
    if (r.dash) {
      r.dash.setAttribute('x1', dashStartX)
      r.dash.setAttribute('y1', dashStartY)
      r.dash.setAttribute('x2', dashEndX)
      r.dash.setAttribute('y2', dashEndY)
      r.dash.setAttribute('opacity', cordLength > 24 ? '0.9' : '0')
    }
    if (r.glow) {
      r.glow.setAttribute('cx', bx)
      r.glow.setAttribute('cy', by)
    }
    if (r.pulse) {
      r.pulse.setAttribute('cx', bx)
      r.pulse.setAttribute('cy', by)
    }
    if (r.beadGroup) {
      r.beadGroup.setAttribute('transform', `translate(${bx} ${by})`)
    }
    if (r.tassel) {
      r.tassel.setAttribute('transform', `translate(${bx} ${by}) rotate(${tasselAngle.toFixed(1)})`)
    }
    if (r.hitLine) {
      r.hitLine.setAttribute('x2', hitEndX)
      r.hitLine.setAttribute('y2', hitEndY)
    }
    if (r.hitDot) {
      r.hitDot.setAttribute('cx', bx)
      r.hitDot.setAttribute('cy', by)
    }
  }, [])

  const stopSpring = useCallback(() => {
    if (springRef.current) {
      cancelAnimationFrame(springRef.current)
      springRef.current = 0
    }
  }, [])

  useEffect(
    () => () => {
      stopSpring()
      clearTimeout(suppressTimerRef.current)
    },
    [stopSpring],
  )

  const suppressClick = useCallback((ms = 160) => {
    justToggledRef.current = true
    clearTimeout(suppressTimerRef.current)
    suppressTimerRef.current = setTimeout(() => {
      justToggledRef.current = false
    }, ms)
  }, [])

  const springBack = useCallback(
    (from) => {
      stopSpring()
      const fromLength = Math.hypot(from.x, from.y)
      if (fromLength <= 0.5) {
        paintCord({ x: 0, y: 0 })
        return
      }
      const startedAt = performance.now()
      const run = (now) => {
        const t = Math.min(1, (now - startedAt) / 680)
        // Damped elastic return: snaps back quickly, wobbles slightly, settles.
        const k = Math.exp(-5.6 * t) * (0.72 + 0.28 * Math.cos(10 * t))
        paintCord({ x: from.x * k, y: from.y * k })
        if (t < 1) {
          springRef.current = requestAnimationFrame(run)
        } else {
          springRef.current = 0
          paintCord({ x: 0, y: 0 })
        }
      }
      springRef.current = requestAnimationFrame(run)
    },
    [paintCord, stopSpring],
  )

  const handleCordPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.stopPropagation()
    const svg = svgRef.current
    const rect = svg?.getBoundingClientRect()
    if (!rect || rect.height === 0) return
    stopSpring()
    const base = offsetRef.current
    const drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      baseX: base.x,
      baseY: base.y,
      perPxX: VIEW_W / rect.width,
      perPxY: VIEW_H / rect.height,
    }
    dragRef.current = drag
    setDragging(true)

    const onMove = (moveEvent) => {
      if (drag.pointerId !== undefined && moveEvent.pointerId !== drag.pointerId) return
      let nx = drag.baseX + (moveEvent.clientX - drag.startX) * drag.perPxX
      let ny = drag.baseY + (moveEvent.clientY - drag.startY) * drag.perPxY
      const length = Math.hypot(nx, ny)
      if (length > CORD_MAX) {
        nx = (nx / length) * CORD_MAX
        ny = (ny / length) * CORD_MAX
      }
      paintCord({ x: nx, y: ny })
    }

    const onEnd = (endEvent) => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
      if (
        endEvent?.pointerId !== undefined &&
        drag.pointerId !== undefined &&
        endEvent.pointerId !== drag.pointerId
      ) {
        return
      }
      if (dragRef.current !== drag) return
      dragRef.current = null
      setDragging(false)
      const released = offsetRef.current
      const pulled = Math.hypot(released.x, released.y)
      if (pulled >= CORD_TOGGLE) {
        suppressClick()
        onToggle?.()
      } else if (pulled > 4) {
        // A short drag just plays with the cord — it should not count as a click.
        suppressClick()
      }
      springBack(released)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
  }

  const handleCordClick = (event) => {
    event.stopPropagation()
    if (justToggledRef.current) {
      justToggledRef.current = false
      clearTimeout(suppressTimerRef.current)
      return
    }
    onToggle?.()
  }

  const beadX = CORD_REST.x
  const beadY = CORD_REST.y
  const stringEndX = beadX
  const stringEndY = beadY - 4.6
  const dashStartX = CORD_ANCHOR.x
  const dashStartY = CORD_ANCHOR.y + 5
  const dashEndX = beadX
  const dashEndY = beadY - 12.5
  const hitEndX = beadX
  const hitEndY = beadY + 18
  const cordLength = CORD_REST.y - CORD_ANCHOR.y

  return (
    <div className="room-table-wrap" ref={wrapRef}>
      <button
        type="button"
        className="room-table"
        onClick={onToggle}
        aria-pressed={on}
        aria-label={on ? 'Turn the lantern off' : 'Turn the lantern on'}
        title={on ? 'Turn the lantern off' : 'Turn the lantern on'}
      >
        <svg viewBox="0 -26 240 306" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id={id('woodTop')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8a6038" />
              <stop offset="0.5" stopColor="#5d3d20" />
              <stop offset="1" stopColor="#3a2513" />
            </linearGradient>
            <linearGradient id={id('woodFront')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4a3019" />
              <stop offset="0.55" stopColor="#2e1c0e" />
              <stop offset="1" stopColor="#1a0f07" />
            </linearGradient>
            <linearGradient id={id('woodLeg')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#1c1008" />
              <stop offset="0.4" stopColor="#4a3019" />
              <stop offset="0.72" stopColor="#33200f" />
              <stop offset="1" stopColor="#140c06" />
            </linearGradient>
            <linearGradient id={id('woodApron')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3b2613" />
              <stop offset="1" stopColor="#1d1108" />
            </linearGradient>
            <linearGradient id={id('brass')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#6f5328" />
              <stop offset="0.3" stopColor="#d9bd84" />
              <stop offset="0.52" stopColor="#f0dcae" />
              <stop offset="0.78" stopColor="#a17d45" />
              <stop offset="1" stopColor="#5a421e" />
            </linearGradient>
            <linearGradient id={id('roof')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e6cf9d" />
              <stop offset="0.35" stopColor="#a58147" />
              <stop offset="1" stopColor="#5c421f" />
            </linearGradient>
            <linearGradient id={id('glassOn')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff6dc" />
              <stop offset="0.5" stopColor="#ffd98d" />
              <stop offset="1" stopColor="#e8a94b" />
            </linearGradient>
            <linearGradient id={id('glassOff')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3d4c65" />
              <stop offset="1" stopColor="#1b2538" />
            </linearGradient>
            <radialGradient id={id('halo')} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffe6b0" stopOpacity="0.9" />
              <stop offset="0.4" stopColor="#ffcf80" stopOpacity="0.34" />
              <stop offset="1" stopColor="#ffcf80" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={id('pool')} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffd897" stopOpacity="0.55" />
              <stop offset="1" stopColor="#ffd897" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={id('flame')} cx="0.5" cy="0.65" r="0.6">
              <stop offset="0" stopColor="#fffbe8" />
              <stop offset="0.5" stopColor="#ffd27a" />
              <stop offset="1" stopColor="#ff9d3c" />
            </radialGradient>
            <radialGradient id={id('bead')} cx="0.36" cy="0.32" r="0.72">
              <stop offset="0" stopColor="#fff3cf" />
              <stop offset="0.45" stopColor="#d9b877" />
              <stop offset="1" stopColor="#6f5328" />
            </radialGradient>
          </defs>

          {/* floor shadow */}
          <ellipse cx="120" cy="266" rx="104" ry="8" fill="#000" opacity="0.5" />

          {/* back stretcher + legs */}
          <path d="M 54 238 H 186" stroke="#1c1008" strokeWidth="7" opacity="0.85" />
          <path d="M 54 236.5 H 186" stroke="rgba(220, 180, 120, 0.18)" strokeWidth="1.2" />

          {/* carved legs */}
          <path d="M 36 206 H 58 L 55 242 L 48 262 H 37 Z" fill={`url(#${id('woodLeg')})`} />
          <path d="M 204 206 H 182 L 185 242 L 192 262 H 203 Z" fill={`url(#${id('woodLeg')})`} />
          <path d="M 42 214 V 254 M 198 214 V 254" stroke="rgba(220, 180, 120, 0.12)" strokeWidth="1.4" />

          {/* gothic apron */}
          <rect x="16" y="200" width="208" height="24" rx="1.5" fill={`url(#${id('woodApron')})`} />
          <rect x="16" y="200" width="208" height="2.4" fill="rgba(0, 0, 0, 0.4)" />
          <g fill="none" stroke="rgba(200, 169, 106, 0.5)" strokeWidth="1.4">
            <path d="M 42 214 V 211 Q 52 201 62 211 V 214" />
            <path d="M 78 214 V 211 Q 88 201 98 211 V 214" />
            <path d="M 142 214 V 211 Q 152 201 162 211 V 214" />
            <path d="M 178 214 V 211 Q 188 201 198 211 V 214" />
            <path d="M 120 202 L 128 212 L 120 222 L 112 212 Z" />
          </g>
          <circle cx="120" cy="212" r="2.6" fill="#c8a96a" opacity="0.8" />

          {/* table top */}
          <polygon points="16,176 224,176 234,190 6,190" fill={`url(#${id('woodTop')})`} />
          <polygon points="16,176 224,176 226,179 14,179" fill="rgba(240, 210, 160, 0.28)" />
          <rect x="6" y="190" width="228" height="11" rx="1.5" fill="#24150b" />
          <rect x="6" y="190" width="228" height="2.4" fill="rgba(0, 0, 0, 0.45)" />
          <line x1="18" y1="195" x2="222" y2="195" stroke="rgba(200, 169, 106, 0.24)" strokeWidth="1.2" />

          {/* warm pool on the table top */}
          <ellipse
            className="lamp-bulb-glow"
            cx="138"
            cy="182"
            rx="78"
            ry="9"
            fill={`url(#${id('pool')})`}
            style={{ opacity: on ? 1 : 0 }}
          />

          {/* lantern — sized to sit comfortably on the tabletop (the stack of
              books beside it is interactive and draggable) */}
          <g transform="translate(138 176) scale(1.12) translate(-138 -176)">
            {/* lantern halo */}
            <circle
              className="lamp-bulb-glow"
              cx="138"
              cy="108"
              r="88"
              fill={`url(#${id('halo')})`}
              style={{ opacity: on ? 1 : 0 }}
            />

            {/* lantern handle + finial */}
            <path
              d="M 122 64 C 122 30 154 30 154 64"
              fill="none"
              stroke={`url(#${id('brass')})`}
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <circle cx="138" cy="36" r="4" fill={`url(#${id('brass')})`} />

            {/* lantern roof */}
            <path d="M 100 88 L 138 60 L 176 88 Z" fill={`url(#${id('roof')})`} />
            <path d="M 138 61 L 138 88" stroke="rgba(255, 244, 214, 0.35)" strokeWidth="1.6" />
            <path d="M 100 88 L 138 60" stroke="rgba(255, 244, 214, 0.4)" strokeWidth="1.4" />
            <rect x="102" y="85" width="72" height="6" rx="2.5" fill={`url(#${id('brass')})`} />
            <circle cx="100" cy="88" r="4" fill={`url(#${id('brass')})`} />
            <circle cx="176" cy="88" r="4" fill={`url(#${id('brass')})`} />

            {/* glass housing */}
            <path
              d="M 106 91 H 170 L 162 136 H 114 Z"
              fill={on ? `url(#${id('glassOn')})` : `url(#${id('glassOff')})`}
              style={{ transition: 'fill 0.5s ease' }}
            />

            {/* candle flame */}
            <g className={`lantern-flame ${on ? 'is-on' : ''}`}>
              <path
                d="M 138 94 C 129 105 131 119 138 127 C 145 119 147 105 138 94 Z"
                fill={`url(#${id('flame')})`}
              />
              <path
                d="M 138 104 C 134 110 135 118 138 122 C 141 118 142 110 138 104 Z"
                fill="#fff8e2"
                opacity="0.9"
              />
            </g>

            {/* metal cage */}
            <path
              d="M 125 91 L 130 136 M 151 91 L 146 136"
              stroke="#6d5329"
              strokeWidth="2.6"
              opacity="0.85"
            />
            <rect x="135.5" y="91" width="5" height="46" fill="#7a5d2e" />
            <rect x="137" y="91" width="1.6" height="46" fill="rgba(255, 236, 190, 0.4)" />
            <rect x="105" y="92" width="66" height="2.2" fill="rgba(255, 240, 205, 0.25)" />
            <rect x="111" y="133" width="54" height="6" rx="2" fill={`url(#${id('brass')})`} />

            {/* lantern base + stem */}
            <rect x="133" y="139" width="10" height="22" fill={`url(#${id('brass')})`} />
            <circle cx="138" cy="153" r="6.4" fill={`url(#${id('brass')})`} />
            <circle cx="136.4" cy="151.4" r="2" fill="rgba(255, 244, 214, 0.55)" />
            <path d="M 120 165 H 156 L 166 176 H 110 Z" fill={`url(#${id('brass')})`} />
            <rect x="108" y="175" width="60" height="5" rx="2.5" fill="#5a421e" />
            <rect x="122" y="166" width="32" height="2" rx="1" fill="rgba(255, 244, 214, 0.35)" />
          </g>
        </svg>
      </button>

      {/* pull cord: draggable in any direction; the string stretches and springs back */}
      <button
        type="button"
        className={`lamp-cord ${dragging ? 'is-pulling' : ''} ${on ? 'is-on' : 'is-off'}`}
        aria-label={`Pull the lantern cord to turn the lantern ${on ? 'off' : 'on'}`}
        aria-pressed={on}
        title={`Pull the cord — lantern ${on ? 'on' : 'off'}`}
        onClick={handleCordClick}
        onPointerDown={handleCordPointerDown}
      >
        <svg
          ref={svgRef}
          viewBox="0 -26 240 306"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={id('cordGold')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#8a6a37" />
              <stop offset="0.35" stopColor="#fff1c9" />
              <stop offset="0.62" stopColor="#e6c88a" />
              <stop offset="1" stopColor="#7a5a2c" />
            </linearGradient>
            <radialGradient id={id('beadBig')} cx="0.34" cy="0.28" r="0.78">
              <stop offset="0" stopColor="#fff8df" />
              <stop offset="0.36" stopColor="#f0d391" />
              <stop offset="0.72" stopColor="#b98f4d" />
              <stop offset="1" stopColor="#5b411c" />
            </radialGradient>
          </defs>

          {/* brass anchor ring under the lantern base */}
          <circle cx="166" cy="178" r="3.6" fill="none" stroke="#24150a" strokeWidth="3.4" />
          <circle
            cx="166"
            cy="178"
            r="3.6"
            fill="none"
            stroke={`url(#${id('cordGold')})`}
            strokeWidth="1.8"
          />
          <circle cx="164.8" cy="176.8" r="1" fill="rgba(255, 248, 226, 0.8)" />

          {/* prominent braided string + bead, tracking the bead in any direction */}
          <line
            ref={(el) => { cordRefs.current.shadow = el }}
            x1={CORD_ANCHOR.x}
            y1={CORD_ANCHOR.y}
            x2={stringEndX}
            y2={stringEndY}
            stroke="#120b05"
            strokeWidth="5.6"
            strokeLinecap="round"
            opacity={cordLength > 6 ? 0.92 : 0}
          />
          <line
            ref={(el) => { cordRefs.current.gold = el }}
            x1={CORD_ANCHOR.x}
            y1={CORD_ANCHOR.y}
            x2={stringEndX}
            y2={stringEndY}
            stroke={`url(#${id('cordGold')})`}
            strokeWidth="3.4"
            strokeLinecap="round"
            opacity={cordLength > 6 ? 1 : 0}
          />
          <line
            ref={(el) => { cordRefs.current.dash = el }}
            x1={dashStartX}
            y1={dashStartY}
            x2={dashEndX}
            y2={dashEndY}
            stroke="rgba(255, 248, 222, 0.85)"
            strokeWidth="1"
            strokeDasharray="3 3.4"
            strokeLinecap="round"
            opacity={cordLength > 24 ? 0.9 : 0}
          />

          {/* soft halo + attention ring around the bead */}
          <circle
            ref={(el) => { cordRefs.current.glow = el }}
            className="lamp-cord-glow"
            cx={beadX}
            cy={beadY}
            r="13"
            fill="rgba(255, 214, 130, 0.3)"
            style={{ opacity: on && !dragging ? 1 : 0 }}
          />
          {!dragging && (
            <circle
              ref={(el) => { cordRefs.current.pulse = el }}
              className="lamp-cord-pulse"
              cx={beadX}
              cy={beadY}
              r="12"
              fill="none"
              stroke="rgba(246, 224, 174, 0.75)"
              strokeWidth="1.3"
            />
          )}

          {/* big brass bead */}
          <g
            ref={(el) => { cordRefs.current.beadGroup = el }}
            transform={`translate(${beadX} ${beadY})`}
          >
            <circle cx="0" cy="0" r="9.4" fill="#140c05" opacity="0.9" />
            <circle
              className="lamp-cord-bead"
              cx="0"
              cy="0"
              r="7.4"
              fill={`url(#${id('beadBig')})`}
              stroke="rgba(255, 244, 214, 0.55)"
              strokeWidth="0.9"
            />
            <circle cx="-2.3" cy="-2.4" r="1.9" fill="rgba(255, 252, 238, 0.88)" />
            <circle cx="3" cy="2.6" r="1" fill="rgba(70, 45, 14, 0.55)" />
          </g>

          {/* tassel hanging along the pull direction */}
          <g
            ref={(el) => { cordRefs.current.tassel = el }}
            transform={`translate(${beadX} ${beadY}) rotate(0)`}
          >
            <path
              d="M -5.8 5.6 H 5.8 L 8.2 17.4 Q 0 21.6 -8.2 17.4 Z"
              fill="#b28a4e"
              stroke="#5a421e"
              strokeWidth="0.7"
            />
            <path
              d="M -3.1 6.6 L -4.5 17.2 M 0 6.6 L 0 18.4 M 3.1 6.6 L 4.5 17.2"
              stroke="#6b4e24"
              strokeWidth="0.9"
              opacity="0.8"
              fill="none"
            />
            <path d="M -5.8 5.8 H 5.8" stroke="#fff1c9" strokeWidth="0.8" opacity="0.65" />
          </g>

          {/* generous invisible hit area along the whole chain and around the bead */}
          <line
            ref={(el) => { cordRefs.current.hitLine = el }}
            className="lamp-cord-hit"
            x1={CORD_ANCHOR.x}
            y1={CORD_ANCHOR.y - 8}
            x2={hitEndX}
            y2={hitEndY}
          />
          <circle
            ref={(el) => { cordRefs.current.hitDot = el }}
            className="lamp-cord-hit-dot"
            cx={beadX}
            cy={beadY}
            r="24"
          />
        </svg>
      </button>

      {/* draggable, throwable books sitting on the tabletop */}
      <TableBooks wrapRef={wrapRef} />
    </div>
  )
}

export default RoomTable
