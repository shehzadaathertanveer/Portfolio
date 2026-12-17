import { useEffect, useRef } from 'react'
import { CAT_ANIM, getGingerCatFrame } from '../utils/gingerCat'

/**
 * MicroPixelGingerCat
 * The wandering companion: the same Bayer-dithered micro-pixel ginger tabby,
 * rendered from cached pre-dithered frames so each animation step is a single
 * drawImage (no per-frame getImageData or per-pixel fills).
 *
 * Hit-testing is done against the drawn pixels, so clicks anywhere outside the
 * cat pass straight through to the page underneath. Pressing and dragging on
 * the cat moves it anywhere on the page.
 */
export default function MicroPixelGingerCat({
  gridSize = 170,
  pixelSize = 2,
  autoWalk = true,
  walkSpeed = 0.85,
  initialPos = null,
  onPositionSave = null,
  zIndex = 55,
}) {
  const canvasRef = useRef(null)
  const saveRef = useRef(onPositionSave)
  const initialRef = useRef(initialPos)

  useEffect(() => {
    saveRef.current = onPositionSave
  }, [onPositionSave])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const canWalk = autoWalk && !reducedMotion
    const speed = reducedMotion ? 0 : walkSpeed
    const displaySize = gridSize * pixelSize

    // One grid cell = one backing-store pixel; CSS scales it with pixelated
    // rendering so the cat stays crisp and cheap to blit.
    canvas.width = gridSize
    canvas.height = gridSize
    canvas.style.width = `${displaySize}px`
    canvas.style.height = `${displaySize}px`
    canvas.style.pointerEvents = 'none'

    let currentEntry = null
    let currentKey = ''

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
    const maxX = () => Math.max(0, window.innerWidth - displaySize)
    const maxY = () => Math.max(0, window.innerHeight - displaySize)
    const restY = () => Math.max(0, window.innerHeight - displaySize - 8)

    const start = initialRef.current
    const pos = {
      x: clamp(start?.x ?? 48, 0, maxX()),
      y: clamp(start?.y ?? restY(), 0, maxY()),
    }
    let dir = 1 // 1 = facing right, -1 = facing left
    let state = canWalk ? 'walking' : 'idle' // 'walking' | 'idle' | 'dragging'
    let stateTimer = 2.8 + Math.random() * 3.4
    let animTime = 0
    let isDragging = false
    let dragPointerId = null
    const dragOffset = { x: 0, y: 0 }
    const mouse = { clientX: -9999, clientY: -9999 }
    let rafId = 0
    let lastNow = performance.now()
    let lastSyncedX = NaN
    let lastSyncedY = NaN
    let lastHidden = false
    let pointerEventsState = ''

    const syncPosition = () => {
      if (Math.abs(pos.x - lastSyncedX) < 0.01 && Math.abs(pos.y - lastSyncedY) < 0.01) return
      lastSyncedX = pos.x
      lastSyncedY = pos.y
      canvas.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`
    }
    syncPosition()

    const inCat = (clientX, clientY) => {
      if (!currentEntry) return false
      const lx = clientX - pos.x
      const ly = clientY - pos.y
      if (lx < 0 || ly < 0 || lx >= displaySize || ly >= displaySize) return false
      const gx = Math.floor(lx / pixelSize)
      const gy = Math.floor(ly / pixelSize)
      if (gx < 0 || gx >= gridSize || gy < 0 || gy >= gridSize) return false
      return currentEntry.hitMask[gy * gridSize + gx] === 1
    }

    const isHidden = () =>
      document.documentElement.dataset.roomIntro === 'true' ||
      document.documentElement.dataset.feeding === 'true'

    const applyHitState = (over) => {
      const next = isDragging ? 'drag' : over ? 'hover' : 'idle'
      if (next === pointerEventsState) return
      pointerEventsState = next
      canvas.style.pointerEvents = next === 'idle' ? 'none' : 'auto'
      canvas.style.cursor = next === 'drag' ? 'grabbing' : next === 'hover' ? 'grab' : 'default'
    }

    const refreshPointerEvents = () => {
      if (isHidden()) {
        applyHitState(false)
        if (canvas.style.opacity !== '0') canvas.style.opacity = '0'
        return
      }
      if (canvas.style.opacity !== '1') canvas.style.opacity = '1'
      if (isDragging) {
        applyHitState(false)
        return
      }
      applyHitState(inCat(mouse.clientX, mouse.clientY))
    }

    const drawStateFrame = () => {
      const walking = state === 'walking' && canWalk
      const moodKey = walking ? 'walk' : 'awake'
      const spec = CAT_ANIM[moodKey]
      const raw = Math.floor((animTime / spec.duration) * spec.frames)
      const frameIndex = ((raw % spec.frames) + spec.frames) % spec.frames
      const key = `${moodKey}|${frameIndex}|${dir}`
      if (key === currentKey) return
      const entry = getGingerCatFrame({ gridSize, mood: 'awake', frame: frameIndex, walking })
      if (!entry) return
      currentEntry = entry
      currentKey = key
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, gridSize, gridSize)
      ctx.imageSmoothingEnabled = false
      ctx.setTransform(dir, 0, 0, 1, dir === -1 ? gridSize : 0, 0)
      ctx.drawImage(entry.canvas, 0, 0)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
    }

    const onPointerMove = (event) => {
      mouse.clientX = event.clientX
      mouse.clientY = event.clientY

      if (isDragging) {
        pos.x = clamp(event.clientX - dragOffset.x, 0, maxX())
        pos.y = clamp(event.clientY - dragOffset.y, 0, maxY())
        syncPosition()
        return
      }
      if (!isHidden()) refreshPointerEvents()
    }

    const onPointerDown = (event) => {
      if (isHidden()) return
      if (event.button !== undefined && event.button !== 0 && event.pointerType === 'mouse') return
      if (isDragging) return
      if (!inCat(event.clientX, event.clientY)) return

      event.preventDefault()
      event.stopPropagation()
      isDragging = true
      dragPointerId = event.pointerId ?? null
      state = 'dragging'
      animTime = 0
      drawStateFrame()
      pointerEventsState = ''
      applyHitState(false)
      try {
        canvas.setPointerCapture?.(event.pointerId)
      } catch {
        // pointer capture can fail for non-active pointers — window listeners still work
      }
      dragOffset.x = event.clientX - pos.x
      dragOffset.y = event.clientY - pos.y
      mouse.clientX = event.clientX
      mouse.clientY = event.clientY
    }

    const finishDrag = (event) => {
      if (!isDragging) return
      if (
        event &&
        dragPointerId !== null &&
        event.pointerId !== undefined &&
        event.pointerId !== dragPointerId
      ) {
        return
      }
      isDragging = false
      dragPointerId = null
      state = canWalk ? 'walking' : 'idle'
      animTime = 0
      stateTimer = canWalk ? 1.4 + Math.random() * 1.6 : 0
      pointerEventsState = ''
      if (typeof saveRef.current === 'function') {
        saveRef.current({ x: Math.round(pos.x), y: Math.round(pos.y) })
      }
      refreshPointerEvents()
    }

    const onResize = () => {
      pos.x = clamp(pos.x, 0, maxX())
      pos.y = clamp(pos.y, 0, maxY())
      syncPosition()
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('pointerup', finishDrag)
    window.addEventListener('pointercancel', finishDrag)
    window.addEventListener('resize', onResize)

    // Main loop: movement is a cheap CSS transform, frames only redraw when
    // the animation index actually changes.
    const tick = (now) => {
      rafId = requestAnimationFrame(tick)
      const dt = Math.min((now - lastNow) / 1000, 0.05)
      lastNow = now

      if (document.hidden) return

      // Stay hidden and idle while the castle intro (or a feeding game) owns the screen.
      const hidden = isHidden()
      if (hidden) {
        if (!lastHidden) {
          lastHidden = true
          refreshPointerEvents()
        }
        return
      }
      if (lastHidden) {
        lastHidden = false
        refreshPointerEvents()
      }

      animTime += dt

      // autonomous movement
      if (!isDragging) {
        let moved = false
        if (state === 'walking' && canWalk) {
          pos.x += dir * speed * dt * 60
          moved = true
          stateTimer -= dt
          if (pos.x <= 6) {
            pos.x = 6
            dir = 1
          } else if (pos.x >= maxX() - 6) {
            pos.x = maxX() - 6
            dir = -1
          }
          if (stateTimer <= 0) {
            state = 'idle'
            animTime = 0
            stateTimer = 0.9 + Math.random() * 2.4
          }
        } else {
          stateTimer -= dt
          if (stateTimer <= 0 && canWalk) {
            state = 'walking'
            animTime = 0
            stateTimer = 3.4 + Math.random() * 4.8
            if (Math.random() < 0.3) dir *= -1
          } else if (!canWalk) {
            state = 'idle'
            stateTimer = 1
          }
        }
        if (moved) syncPosition()
      }

      drawStateFrame()
    }

    drawStateFrame()
    refreshPointerEvents()
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('pointerup', finishDrag)
      window.removeEventListener('pointercancel', finishDrag)
      window.removeEventListener('resize', onResize)
      ctx.clearRect(0, 0, gridSize, gridSize)
    }
  }, [gridSize, pixelSize, autoWalk, walkSpeed])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="micro-pixel-cat"
      style={{ zIndex }}
    />
  )
}
