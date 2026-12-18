import { useEffect, useRef } from 'react'
import { CAT_ANIM, getGingerCatFrame } from '../utils/gingerCat'

const PET_LINES = ['purr~', 'mew!', '♥', 'mrrp~', '*headbutt*']

/**
 * MicroPixelGingerCat
 * The wandering companion: crisp Bayer-dithered ginger tabby rendered from
 * pre-dithered frames with smooth velocity easing, gravity + squash/stretch
 * landing physics, click-to-pet reactions, and double-click cursor-following.
 *
 * Hit-testing checks bounding box first and pixel hit-mask second, so pointer
 * events anywhere outside the cat pass straight through to the page.
 */
export default function MicroPixelGingerCat({
  gridSize = 170,
  pixelSize = 1,
  autoWalk = true,
  walkSpeed = 0.95,
  initialPos = null,
  onPositionSave = null,
  zIndex = 55,
}) {
  const shellRef = useRef(null)
  const canvasRef = useRef(null)
  const bubbleRef = useRef(null)
  const saveRef = useRef(onPositionSave)
  const initialRef = useRef(initialPos)

  useEffect(() => {
    saveRef.current = onPositionSave
  }, [onPositionSave])

  useEffect(() => {
    const shell = shellRef.current
    const canvas = canvasRef.current
    const bubble = bubbleRef.current
    if (!shell || !canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const canWalk = autoWalk && !reducedMotion
    const baseSpeed = reducedMotion ? 0 : walkSpeed * 64
    const displaySize = gridSize * pixelSize

    // 1:1 grid cell to canvas pixel + CSS pixelated scaling prevents shimmer.
    canvas.width = gridSize
    canvas.height = gridSize
    shell.style.width = `${displaySize}px`
    shell.style.height = `${displaySize}px`
    shell.style.pointerEvents = 'none'

    let currentEntry = null
    let currentKey = ''

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
    const maxX = () => Math.max(0, window.innerWidth - displaySize)
    const maxY = () => Math.max(0, window.innerHeight - displaySize)
    const restY = () => Math.max(0, window.innerHeight - displaySize - 6)
    const buttonSafeMaxX = () => {
      // Keep autonomous idle resting clear of the bottom-right Feed button.
      const safe = window.innerWidth - displaySize - 172
      return safe > 120 ? safe : maxX()
    }

    const start = initialRef.current
    const pos = {
      x: clamp(start?.x ?? 36, 0, maxX()),
      y: clamp(start?.y ?? restY(), 0, maxY()),
    }
    let vx = 0
    let vy = 0
    let scaleX = 1
    let scaleY = 1
    let tilt = 0
    let dir = 1
    let state = canWalk ? 'walking' : 'idle' // 'walking' | 'idle' | 'dragging' | 'falling'
    let stateTimer = 2.6 + Math.random() * 2.8
    let animTime = 0
    let happyTimer = 0
    let followMode = false
    let petIndex = 0
    let bubbleTimer = 0

    let isDragging = false
    let dragPointerId = null
    let dragStart = { x: 0, y: 0 }
    let dragMoved = false
    let lastClickAt = 0
    const dragOffset = { x: 0, y: 0 }
    const mouse = { clientX: -9999, clientY: -9999 }

    let rafId = 0
    let lastNow = performance.now()
    let lastHidden = false
    let pointerEventsState = ''
    let lastTransform = ''

    const showBubble = (text, duration = 1.45) => {
      if (!bubble) return
      bubble.textContent = text
      bubble.classList.add('is-visible')
      bubbleTimer = duration
    }

    const hideBubble = () => {
      if (!bubble) return
      bubble.classList.remove('is-visible')
      bubbleTimer = 0
    }

    const syncTransform = (force = false) => {
      const rx = pos.x.toFixed(1)
      const ry = pos.y.toFixed(1)
      const sx = scaleX.toFixed(3)
      const sy = scaleY.toFixed(3)
      const rt = tilt.toFixed(2)
      const next = `translate3d(${rx}px, ${ry}px, 0) scale(${sx}, ${sy}) rotate(${rt}deg)`
      if (!force && next === lastTransform) return
      lastTransform = next
      shell.style.transform = next
      window.__lunaPos = {
        x: pos.x + displaySize * 0.5,
        y: pos.y + displaySize * 0.78,
      }
    }
    syncTransform(true)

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
      shell.style.pointerEvents = next === 'idle' ? 'none' : 'auto'
      shell.style.cursor = next === 'drag' ? 'grabbing' : next === 'hover' ? 'grab' : 'default'
    }

    const refreshPointerEvents = () => {
      if (isHidden()) {
        applyHitState(false)
        if (shell.style.opacity !== '0') shell.style.opacity = '0'
        return
      }
      if (shell.style.opacity !== '1') shell.style.opacity = '1'
      if (isDragging) {
        applyHitState(false)
        return
      }
      applyHitState(inCat(mouse.clientX, mouse.clientY))
    }

    const drawStateFrame = () => {
      const walking =
        (state === 'walking' || (followMode && Math.abs(vx) > 6)) &&
        canWalk &&
        !isDragging &&
        state !== 'falling'
      const moodKey = happyTimer > 0 && !walking ? 'eating' : walking ? 'walk' : 'awake'
      const spec = CAT_ANIM[moodKey]
      const raw = Math.floor((animTime / spec.duration) * spec.frames)
      const frameIndex = ((raw % spec.frames) + spec.frames) % spec.frames
      const key = `${moodKey}|${frameIndex}|${dir}`
      if (key === currentKey) return
      const entry = getGingerCatFrame({
        gridSize,
        mood: moodKey === 'eating' ? 'eating' : 'awake',
        frame: frameIndex,
        walking,
      })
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

    const triggerPetReaction = () => {
      const now = performance.now()
      const isDoubleTap = now - lastClickAt < 340
      lastClickAt = now

      if (isDoubleTap && canWalk) {
        followMode = !followMode
        showBubble(followMode ? 'following you~' : 'prowling~', 1.5)
        happyTimer = 0.85
        vy = -120
        return
      }

      happyTimer = 1.15
      vy = -150
      scaleX = 1.07
      scaleY = 0.93
      showBubble(PET_LINES[petIndex % PET_LINES.length], 1.35)
      petIndex += 1
    }

    const onPointerMove = (event) => {
      mouse.clientX = event.clientX
      mouse.clientY = event.clientY

      if (isDragging) {
        const nextX = clamp(event.clientX - dragOffset.x, 0, maxX())
        const nextY = clamp(event.clientY - dragOffset.y, 0, maxY())
        const dx = nextX - pos.x
        if (Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > 5) {
          dragMoved = true
        }
        if (dx > 1.5) dir = 1
        else if (dx < -1.5) dir = -1
        tilt = clamp(dx * 0.45, -10, 10)
        pos.x = nextX
        pos.y = nextY
        syncTransform()
        drawStateFrame()
        return
      }
      if (!isHidden()) refreshPointerEvents()
    }

    const onPointerDown = (event) => {
      if (isHidden()) return
      if (event.button !== undefined && event.button !== 0 && event.pointerType === 'mouse') return
      if (isDragging) return
      // Never steal taps from buttons/links when she wanders across them (the
      // Feed button sits in the same corner she rests on narrow screens).
      if (event.target instanceof Element && event.target.closest(
        'button, a, input, textarea, select, label, [role="button"], .sound-toggle',
      )) return
      if (!inCat(event.clientX, event.clientY)) return

      event.preventDefault()
      event.stopPropagation()
      isDragging = true
      dragPointerId = event.pointerId ?? null
      dragStart = { x: event.clientX, y: event.clientY }
      dragMoved = false
      state = 'dragging'
      vx = 0
      vy = 0
      scaleX = 0.96
      scaleY = 1.06
      animTime = 0
      drawStateFrame()
      pointerEventsState = ''
      applyHitState(false)
      try {
        shell.setPointerCapture?.(event.pointerId)
      } catch {
        // window listeners still handle release cleanly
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
      tilt = 0
      scaleX = 1
      scaleY = 1

      if (!dragMoved) {
        state = canWalk ? 'idle' : 'idle'
        stateTimer = 1.4
        triggerPetReaction()
      } else if (pos.y < restY() - 8) {
        // Dropped mid-air: fall smoothly to the bottom sill with gravity.
        state = 'falling'
        vy = 40
      } else {
        pos.y = restY()
        state = canWalk ? 'walking' : 'idle'
        stateTimer = canWalk ? 1.8 + Math.random() * 1.8 : 0
      }

      animTime = 0
      pointerEventsState = ''
      if (typeof saveRef.current === 'function') {
        saveRef.current({ x: Math.round(pos.x), y: Math.round(pos.y) })
      }
      refreshPointerEvents()
    }

    const onResize = () => {
      pos.x = clamp(pos.x, 0, maxX())
      pos.y = state === 'dragging' ? clamp(pos.y, 0, maxY()) : restY()
      syncTransform(true)
    }

    const scheduleLoop = () => {
      if (!rafId && !document.hidden && !isHidden()) {
        lastNow = performance.now()
        rafId = requestAnimationFrame(tick)
      }
    }

    const tick = (now) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05)
      lastNow = now

      if (document.hidden || isHidden()) {
        rafId = 0
        if (!lastHidden) {
          lastHidden = true
          refreshPointerEvents()
        }
        return
      }
      rafId = requestAnimationFrame(tick)

      if (lastHidden) {
        lastHidden = false
        refreshPointerEvents()
      }

      animTime += dt
      if (happyTimer > 0) happyTimer = Math.max(0, happyTimer - dt)
      if (bubbleTimer > 0) {
        bubbleTimer -= dt
        if (bubbleTimer <= 0) hideBubble()
      }

      // Smoothly relax squash & stretch back to (1, 1)
      scaleX += (1 - scaleX) * Math.min(1, dt * 12)
      scaleY += (1 - scaleY) * Math.min(1, dt * 12)
      if (!isDragging) tilt += (0 - tilt) * Math.min(1, dt * 10)

      if (!isDragging) {
        const floor = restY()

        // Vertical gravity / hop physics
        if (pos.y < floor || vy < 0) {
          vy += 1550 * dt
          pos.y += vy * dt
          if (pos.y >= floor) {
            pos.y = floor
            if (vy > 180) {
              // Squash gently on landing
              scaleX = 1.09
              scaleY = 0.91
            }
            vy = 0
            if (state === 'falling') {
              state = canWalk ? 'walking' : 'idle'
              stateTimer = 1.5 + Math.random() * 2.2
            }
          }
        }

        // Horizontal movement
        if (followMode && canWalk && mouse.clientX > 0) {
          const targetX = clamp(mouse.clientX - displaySize * 0.5, 6, maxX() - 6)
          const diff = targetX - pos.x
          if (Math.abs(diff) > 26) {
            dir = diff > 0 ? 1 : -1
            const desiredVx = dir * baseSpeed * 1.45
            vx += (desiredVx - vx) * Math.min(1, dt * 8)
            state = 'walking'
          } else {
            vx += (0 - vx) * Math.min(1, dt * 10)
            state = 'idle'
          }
          pos.x = clamp(pos.x + vx * dt, 6, maxX() - 6)
        } else if (state === 'walking' && canWalk) {
          const limitRight = buttonSafeMaxX()
          const desiredVx = dir * baseSpeed
          vx += (desiredVx - vx) * Math.min(1, dt * 7)
          pos.x += vx * dt
          stateTimer -= dt
          if (pos.x <= 8) {
            pos.x = 8
            dir = 1
          } else if (pos.x >= limitRight) {
            pos.x = limitRight
            dir = -1
          }
          if (stateTimer <= 0) {
            state = 'idle'
            animTime = 0
            stateTimer = 1.4 + Math.random() * 2.6
          }
        } else {
          vx += (0 - vx) * Math.min(1, dt * 9)
          pos.x = clamp(pos.x + vx * dt, 8, maxX() - 8)
          // Face the pointer subtly when idle and nearby
          if (mouse.clientX > 0) {
            const dx = mouse.clientX - (pos.x + displaySize * 0.5)
            if (Math.abs(dx) > 48 && Math.abs(dx) < 260) {
              dir = dx > 0 ? 1 : -1
            }
          }
          stateTimer -= dt
          if (stateTimer <= 0 && canWalk) {
            state = 'walking'
            animTime = 0
            stateTimer = 3.2 + Math.random() * 4.4
            if (Math.random() < 0.32) dir *= -1
          } else if (!canWalk) {
            state = 'idle'
            stateTimer = 1
          }
        }

        syncTransform()
      }

      drawStateFrame()
    }

    const onVisibility = () => {
      if (!document.hidden) scheduleLoop()
    }

    const attrObserver = new MutationObserver(() => {
      if (!isHidden()) {
        refreshPointerEvents()
        scheduleLoop()
      } else {
        refreshPointerEvents()
      }
    })
    attrObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-room-intro', 'data-feeding'],
    })

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('pointerup', finishDrag)
    window.addEventListener('pointercancel', finishDrag)
    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)

    drawStateFrame()
    refreshPointerEvents()
    scheduleLoop()

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      attrObserver.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('pointerup', finishDrag)
      window.removeEventListener('pointercancel', finishDrag)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
      ctx.clearRect(0, 0, gridSize, gridSize)
    }
  }, [gridSize, pixelSize, autoWalk, walkSpeed])

  return (
    <div
      ref={shellRef}
      aria-hidden="true"
      className="micro-pixel-cat"
      style={{ zIndex }}
      title="Click to pet · Drag to move · Double-click to follow"
    >
      <span ref={bubbleRef} className="micro-cat-bubble" />
      <canvas ref={canvasRef} className="micro-pixel-cat-canvas" />
    </div>
  )
}
