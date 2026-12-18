import { useCallback, useEffect, useRef, useState } from 'react'
import { feedService } from '../../services/feedService'
import { preloadGingerCatMoods } from '../../utils/gingerCat'
import { playSfx } from '../../utils/sound'
import { getVisitorId } from '../../utils/visitor'
import GingerCat from './GingerCat'

const HEARTS = Array.from({ length: 8 }, (_, id) => ({
  id,
  dx: (id - 3.5) * 16,
  delay: id * 0.075,
}))

const TreatIcon = ({ className = '' }) => (
  <svg viewBox="0 0 16 10" className={className} shapeRendering="crispEdges" aria-hidden="true">
    <rect x="0" y="3" width="3" height="4" fill="#c8a96a" />
    <rect x="1" y="2" width="2" height="6" fill="#e6d2a4" />
    <rect x="3" y="1" width="8" height="8" fill="#3a2012" />
    <rect x="4" y="2" width="7" height="6" fill="#e08a45" />
    <rect x="5" y="3" width="5" height="2" fill="#ffd08a" />
    <rect x="11" y="1" width="2" height="8" fill="#3a2012" />
    <rect x="13" y="0" width="3" height="5" fill="#e08a45" />
    <rect x="13" y="5" width="3" height="5" fill="#e08a45" />
    <rect x="6" y="4" width="1" height="1" fill="#2b170d" />
  </svg>
)

/**
 * Feed Luna. Pressing the button hands the visitor a pixel treat that tracks
 * the cursor; Luna pads after it wherever it moves. Clicking drops the treat,
 * she runs over, eats it, and the feed is counted for the studio dashboard.
 */
const FeedCat = ({ catName = 'Luna' }) => {
  const [active, setActive] = useState(false)
  const [dropped, setDropped] = useState(false)
  const [eating, setEating] = useState(false)
  const [moving, setMoving] = useState(false)
  const [toast, setToast] = useState(null)

  const treatRef = useRef(null)
  const actorRef = useRef(null)
  const flipRef = useRef(null)
  const lastPointer = useRef({ x: 0, y: 0 })

  const activeRef = useRef(false)
  const droppedRef = useRef(false)
  const eatingRef = useRef(false)
  const movingRef = useRef(false)
  const fedRef = useRef(false)
  const dropPoint = useRef({ x: 0, y: 0 })
  const pointer = useRef({ x: 0, y: 0 })
  const timers = useRef([])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    lastPointer.current = {
      x: window.innerWidth * 0.62,
      y: window.innerHeight * 0.58,
    }
    const track = (event) => {
      lastPointer.current = { x: event.clientX, y: event.clientY }
    }
    window.addEventListener('pointermove', track, { passive: true })
    return () => window.removeEventListener('pointermove', track)
  }, [])

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => clearTimeout(id))
    timers.current = []
  }, [])

  const reset = useCallback(() => {
    clearTimers()
    activeRef.current = false
    droppedRef.current = false
    eatingRef.current = false
    fedRef.current = false
    setActive(false)
    setDropped(false)
    setEating(false)
    setToast(null)
    if (typeof document !== 'undefined') {
      delete document.documentElement.dataset.feeding
    }
  }, [clearTimers])

  useEffect(() => () => clearTimers(), [clearTimers])

  // Warm the happy munching pose so the first treat never stutters.
  useEffect(() => preloadGingerCatMoods(['eating']), [])

  useEffect(() => {
    if (!active) return undefined

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    activeRef.current = true
    droppedRef.current = false
    eatingRef.current = false
    fedRef.current = false
    document.documentElement.dataset.feeding = 'true'
    const previousCursor = document.body.style.cursor
    document.body.style.cursor = 'crosshair'

    const saved = window.__lunaPos
    const startX = saved?.x ?? window.innerWidth / 2
    const startY = saved?.y ?? window.innerHeight - 130
    const cat = { x: startX, y: startY }
    let dir = 1
    pointer.current = {
      x: Math.max(40, Math.min(window.innerWidth - 40, lastPointer.current.x)),
      y: Math.max(80, Math.min(window.innerHeight - 120, lastPointer.current.y)),
    }

    let dragPointer = null

    const placeTreat = (x, y) => {
      const el = treatRef.current
      if (el) el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
    }
    const placeCat = () => {
      const el = actorRef.current
      if (!el) return
      el.style.transform = `translate3d(${cat.x.toFixed(1)}px, ${cat.y.toFixed(1)}px, 0) translate(-50%, -78%)`
      if (flipRef.current) flipRef.current.style.transform = `scaleX(${dir})`
    }

    const clampPoint = (x, y) => ({
      x: Math.max(16, Math.min(window.innerWidth - 16, x)),
      y: Math.max(64, Math.min(window.innerHeight - 24, y)),
    })

    const moveTreatTo = (x, y) => {
      const point = clampPoint(x, y)
      pointer.current = point
      lastPointer.current = point
      placeTreat(point.x, point.y)
      return point
    }

    const dropTreat = (x, y) => {
      if (droppedRef.current || eatingRef.current) return
      const point = moveTreatTo(x, y)
      droppedRef.current = true
      dropPoint.current = { x: point.x, y: point.y }
      setDropped(true)
      playSfx('treatDrop')
    }

    moveTreatTo(pointer.current.x, pointer.current.y)
    placeCat()

    const onPointerMove = (event) => {
      if (droppedRef.current || eatingRef.current) return
      if (event.pointerType === 'mouse') {
        if (dragPointer !== null) return
      } else if (dragPointer === null || event.pointerId !== dragPointer) {
        return
      }
      moveTreatTo(event.clientX, event.clientY)
    }

    const onPointerDown = (event) => {
      if (droppedRef.current || eatingRef.current) return
      if (event.target instanceof Element && event.target.closest('.feed-cancel-btn, .sound-toggle')) return
      if (event.button !== undefined && event.button !== 0 && event.pointerType === 'mouse') return
      if (dragPointer !== null) return
      event.preventDefault()
      event.stopPropagation()

      if (event.pointerType === 'mouse') {
        dropTreat(event.clientX, event.clientY)
        return
      }

      // Touch/pen: let the treat follow the finger, then drop it on release.
      dragPointer = event.pointerId ?? 0
      moveTreatTo(event.clientX, event.clientY)
    }

    const onPointerUp = (event) => {
      if (dragPointer === null || event.pointerId !== dragPointer) return
      dragPointer = null
      if (droppedRef.current || eatingRef.current) return
      event.preventDefault()
      dropTreat(event.clientX, event.clientY)
    }

    const onPointerCancel = (event) => {
      if (dragPointer !== null && event.pointerId === dragPointer) dragPointer = null
    }

    const onClick = (event) => {
      if (event.target instanceof Element && event.target.closest('.feed-cancel-btn, .sound-toggle')) return
      // Tapping anywhere drops the treat; never let the same tap activate the
      // page control underneath the transparent overlay.
      event.preventDefault()
      event.stopPropagation()
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        reset()
      }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('pointerup', onPointerUp, true)
    window.addEventListener('pointercancel', onPointerCancel, true)
    window.addEventListener('click', onClick, true)
    window.addEventListener('keydown', onKeyDown)

    let rafId = 0
    let last = performance.now()
    // Fast, smooth chase: quick enough to feel like a cat pouncing on a treat
    // without teleporting, and a touch quicker when motion is reduced.
    const speed = reduced ? 1750 : 1080
    let animating = false

    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (!eatingRef.current) {
        const target = droppedRef.current
          ? { x: dropPoint.current.x, y: dropPoint.current.y + 10 }
          : { x: pointer.current.x, y: pointer.current.y + 26 }
        const dx = target.x - cat.x
        const dy = target.y - cat.y
        const dist = Math.hypot(dx, dy)

        // Hysteresis stops the run cycle from flickering when she arrives.
        const moving = dist > 10
        const prevX = cat.x
        if (moving) {
          const step = Math.min(dist, speed * dt)
          cat.x += (dx / dist) * step
          cat.y += (dy / dist) * step
        } else {
          cat.x = target.x
          cat.y = target.y
        }
        // Face the direction she is actually travelling, with a small dead
        // zone so she never flickers while padding straight up or down.
        const travelX = cat.x - prevX
        if (travelX > 0.75) dir = 1
        else if (travelX < -0.75) dir = -1
        if (animating !== moving) {
          animating = moving
          movingRef.current = moving
          setMoving(moving)
        }
        placeCat()

        if (droppedRef.current && dist < 40) {
          eatingRef.current = true
          if (animating) {
            animating = false
            movingRef.current = false
            setMoving(false)
          }
          setEating(true)
          playSfx('catMunch')
          if (!fedRef.current) {
            fedRef.current = true
            const x = cat.x
            const y = cat.y
            if (treatRef.current) {
              treatRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(0.2)`
              treatRef.current.style.opacity = '0'
            }
            setToast(`${catName} loved it! Treat delivered.`)
            feedService.track({ visitorId: getVisitorId() }).catch(() => {})
            timers.current.push(setTimeout(reset, 2050))
          }
        }
      }
      rafId = requestAnimationFrame(frame)
    }
    rafId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('pointerup', onPointerUp, true)
      window.removeEventListener('pointercancel', onPointerCancel, true)
      window.removeEventListener('click', onClick, true)
      window.removeEventListener('keydown', onKeyDown)
      delete document.documentElement.dataset.feeding
      document.body.style.cursor = previousCursor
      activeRef.current = false
    }
  }, [active, catName, reset])

  const startFeeding = (event) => {
    event.preventDefault()
    event.stopPropagation()
    setDropped(false)
    setEating(false)
    setToast(null)
    setActive(true)
  }

  return (
    <>
      {!active && (
        <button
          id="feed-cat-btn"
          type="button"
          className="feed-cat-btn"
          onClick={startFeeding}
          aria-label={`Feed ${catName} a treat`}
          title="Carry a treat to her — follow the cursor, click to drop it"
        >
          <TreatIcon className="h-3.5 w-auto" />
          Feed {catName}
        </button>
      )}

      {active && (
        <div className="feed-overlay" aria-live="polite">
          <div className="feed-banner">
            {dropped ? (
              eating ? (
                <span>{toast ?? `${catName} is eating…`}</span>
              ) : (
                <span>{catName} is on her way to the treat…</span>
              )
            ) : (
              <span className="inline-flex flex-wrap items-center justify-center gap-2">
                <span>
                  Move pointer — <strong>click</strong> (or tap) to drop treat
                </span>
                <button
                  type="button"
                  onClick={reset}
                  className="feed-cancel-btn pointer-events-auto cursor-pointer rounded-full border border-gold/35 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-light hover:border-gold hover:bg-gold/15"
                >
                  Cancel
                </button>
              </span>
            )}
          </div>

          {!eating && (
            <div ref={treatRef} className={`feed-treat ${dropped ? 'is-dropped' : ''}`}>
              <TreatIcon className="feed-treat-svg" />
            </div>
          )}

          <div ref={actorRef} className="feed-cat-actor">
            <div ref={flipRef} className="feed-cat-flip">
              <div
                className={`feed-cat-svg ${moving ? 'is-running' : ''} ${eating ? 'is-eating' : ''}`}
                aria-hidden="true"
              >
                <GingerCat
                  mood={eating ? 'eating' : 'awake'}
                  running={moving}
                  className="feed-cat-canvas"
                />
              </div>
            </div>
            {eating && (
              <div className="feed-hearts" aria-hidden="true">
                {HEARTS.map((heart) => (
                  <span
                    key={heart.id}
                    className="feed-heart"
                    style={{ '--heart-dx': `${heart.dx}px`, '--heart-delay': `${heart.delay}s` }}
                  >
                    ♥
                  </span>
                ))}
              </div>
            )}
          </div>

          {toast && <div className="feed-toast">{toast}</div>}
        </div>
      )}
    </>
  )
}

export default FeedCat
