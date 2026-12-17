import { useEffect, useRef } from 'react'
import {
  CAT_ANIM,
  CAT_AWAKE_EYES,
  CAT_GRID,
  CAT_VIEWBOX,
  getGingerCatFrame,
  resolveMood,
} from '../../utils/gingerCat'

/**
 * GingerCat — the shared Bayer-dithered ginger tabby that prowls the page
 * (MicroPixelGingerCat), embedded as a responsive canvas so the castle
 * intro, hero card, guide banner and feeding game all show the identical cat.
 *
 * Poses (mood): sleeping | stirring | stretching | looking | angry | leaping | eating
 * The canvas is created once and kept alive: a mood change only restarts the
 * frame clock, so the cat never blinks out or flashes a blank frame between
 * poses. Supports `lookAtPointer` for smooth, real-time feline eye tracking.
 */
export default function GingerCat({
  mood = 'awake',
  className = '',
  running = false,
  lookAtPointer = false,
  view = CAT_VIEWBOX,
}) {
  const canvasRef = useRef(null)
  const runningRef = useRef(running)
  const moodRef = useRef(mood)
  const lookRef = useRef(lookAtPointer)
  const restartRef = useRef(null)

  useEffect(() => {
    runningRef.current = running
  }, [running])

  useEffect(() => {
    lookRef.current = lookAtPointer
  }, [lookAtPointer])

  // A new mood restarts the animation clock on the same canvas. The previous
  // frame stays on screen until the new pose is drawn in the same frame.
  useEffect(() => {
    moodRef.current = mood
    restartRef.current?.()
  }, [mood])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    let width = 0
    let height = 0
    let rafId = 0
    let visible = true
    let disposed = false
    let startTime = performance.now()
    let currentFrame = -1
    let currentMoodKey = ''
    let rectCache = null

    const look = { targetX: 0, targetY: 0, x: 0, y: 0, dirty: false }

    const canTrack = (resolved) => lookRef.current && resolved === 'awake' && !reducedMotion

    const specFor = () => {
      const resolved = resolveMood(moodRef.current, runningRef.current)
      return { resolved, spec: CAT_ANIM[resolved] }
    }

    // Redraw the pupils of the awake standing pose with live pointer tracking.
    // Only the `awake` side-view pose uses these coordinates — any other pose
    // (stretching, looking, angry...) must never get an extra pair of eyes.
    const drawTrackedEyes = (frameIndex, spec, resolved) => {
      if (resolved !== 'awake' || !lookRef.current || reducedMotion) return
      if (runningRef.current) return
      const time = ((frameIndex % spec.frames) / spec.frames) * spec.duration
      const [bStart, bEnd] = CAT_AWAKE_EYES.blinkRange
      if (time > bStart && time < bEnd) return

      const bob = Math.sin(time * 1.6) * 0.7
      const headX = CAT_AWAKE_EYES.headX
      const headY = CAT_AWAKE_EYES.headY + bob * 0.85
      const sx = canvas.width / view.width
      const sy = canvas.height / view.height

      const eyes = [
        { x: headX + CAT_AWAKE_EYES.leftOffset.x, y: headY + CAT_AWAKE_EYES.leftOffset.y },
        { x: headX + CAT_AWAKE_EYES.rightOffset.x, y: headY + CAT_AWAKE_EYES.rightOffset.y },
      ]

      ctx.save()
      ctx.scale(sx, sy)
      ctx.translate(-view.x, -view.y)

      // Cover the full painted eye (iris + outline) so the tracked pupil never
      // sits on top of a second, larger eye underneath.
      for (const eye of eyes) {
        ctx.fillStyle = '#f5b027'
        ctx.beginPath()
        ctx.ellipse(eye.x, eye.y, 4.8, 4.4, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = 'rgba(78, 30, 6, 0.55)'
        ctx.lineWidth = 0.8
        ctx.stroke()

        ctx.fillStyle = '#111111'
        ctx.beginPath()
        ctx.ellipse(eye.x + look.x, eye.y + look.y, 1.6, 3.6, 0, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#ffffff'
        ctx.fillRect(eye.x + look.x - 2, eye.y + look.y - 2.4, 1.4, 1.4)
      }
      ctx.restore()
    }

    const drawFrame = (frameIndex) => {
      if (!width || !height) return
      const { resolved, spec } = specFor()
      const frame = getGingerCatFrame({
        gridSize: CAT_GRID,
        mood: runningRef.current ? 'walk' : moodRef.current,
        frame: frameIndex,
        walking: runningRef.current,
      })
      if (!frame) return
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalCompositeOperation = 'copy'
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(
        frame.canvas,
        view.x,
        view.y,
        view.width,
        view.height,
        0,
        0,
        canvas.width,
        canvas.height,
      )
      ctx.globalCompositeOperation = 'source-over'
      currentFrame = frameIndex
      currentMoodKey = `${resolved}|${runningRef.current ? 'run' : 'idle'}`
      drawTrackedEyes(frameIndex, spec, resolved)
    }

    const measure = () => {
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return false
      rectCache = rect
      const nextW = Math.max(1, Math.round(rect.width * dpr))
      const nextH = Math.max(1, Math.round(rect.height * dpr))
      if (nextW === width && nextH === height) return false
      width = nextW
      height = nextH
      canvas.width = width
      canvas.height = height
      return true
    }

    const paintAt = (now) => {
      if (!visible || !width || !height || document.hidden) return false
      if (reducedMotion) {
        if (currentFrame !== 0) drawFrame(0)
        return false
      }

      const { resolved, spec } = specFor()
      const moodKey = `${resolved}|${runningRef.current ? 'run' : 'idle'}`
      if (moodKey !== currentMoodKey) {
        // Mood changed since the last draw — begin the new pose at frame 0.
        startTime = now
        currentFrame = -1
      }

      if (canTrack(resolved)) {
        const dx = look.targetX - look.x
        const dy = look.targetY - look.y
        if (Math.abs(dx) > 0.02 || Math.abs(dy) > 0.02) {
          look.x += dx * 0.18
          look.y += dy * 0.18
          look.dirty = true
        } else if (look.dirty) {
          look.x = look.targetX
          look.y = look.targetY
        }
      }

      const elapsed = Math.max(0, (now - startTime) / 1000)
      const raw = Math.floor((elapsed / spec.duration) * spec.frames)
      if (spec.loop === false) {
        const idx = Math.min(spec.frames - 1, raw)
        if (idx !== currentFrame) drawFrame(idx)
        return idx < spec.frames - 1
      }
      const idx = raw % spec.frames
      if (idx !== currentFrame) {
        look.dirty = false
        drawFrame(idx)
      } else if (look.dirty && canTrack(resolved)) {
        look.dirty = false
        drawFrame(idx)
      }
      return true
    }

    const tick = (now) => {
      if (disposed) return
      const keepGoing = paintAt(now)
      if (keepGoing) rafId = requestAnimationFrame(tick)
    }

    const restart = () => {
      if (disposed) return
      cancelAnimationFrame(rafId)
      startTime = performance.now()
      currentFrame = -1
      currentMoodKey = ''
      // Paint immediately during the same frame so no blank canvas is shown.
      if (paintAt(startTime)) rafId = requestAnimationFrame(tick)
      else if (specFor().spec.loop !== false && !reducedMotion) {
        rafId = requestAnimationFrame(tick)
      }
    }

    restartRef.current = restart

    const resize = () => {
      if (!measure()) return
      const idx = currentFrame
      currentFrame = -1
      if (idx >= 0) drawFrame(idx)
      else paintAt(performance.now())
    }

    const onPointerMove = (event) => {
      if (!visible) return
      const rect = rectCache ?? canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const cx = rect.left + rect.width * 0.72
      const cy = rect.top + rect.height * 0.36
      const dx = event.clientX - cx
      const dy = event.clientY - cy
      const dist = Math.hypot(dx, dy) || 1
      const strength = Math.min(1, dist / 220)
      look.targetX = (dx / dist) * 1.9 * strength
      look.targetY = (dy / dist) * 1.1 * strength
      look.dirty = true
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((entry) => entry.isIntersecting)
              rectCache = canvas.getBoundingClientRect()
              if (visible) {
                cancelAnimationFrame(rafId)
                if (paintAt(performance.now()) || (specFor().spec.loop !== false && !reducedMotion)) {
                  rafId = requestAnimationFrame(tick)
                }
              }
            },
            { rootMargin: '80px' },
          )
        : null
    if (io) io.observe(canvas)

    const onScrollOrVisibility = () => {
      rectCache = canvas.getBoundingClientRect()
      if (!document.hidden && visible && specFor().spec.loop !== false && !reducedMotion) {
        cancelAnimationFrame(rafId)
        rafId = requestAnimationFrame(tick)
      }
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('scroll', onScrollOrVisibility, { passive: true })
    document.addEventListener('visibilitychange', onScrollOrVisibility)

    measure()
    restart()

    return () => {
      disposed = true
      restartRef.current = null
      cancelAnimationFrame(rafId)
      observer.disconnect()
      if (io) io.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', onScrollOrVisibility)
      document.removeEventListener('visibilitychange', onScrollOrVisibility)
    }
  }, [view])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-cat-mood={mood}
      className={`ginger-cat-canvas ${className}`}
      style={{ aspectRatio: `${view.width} / ${view.height}` }}
    />
  )
}
