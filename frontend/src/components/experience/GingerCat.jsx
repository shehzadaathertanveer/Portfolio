import { useEffect, useRef } from 'react'
import {
  CAT_ANIM,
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
 * Poses (mood): sleeping | stretching | awake | angry | leaping
 * Frames are pre-rendered once and blitted as cached bitmaps, so each cat
 * costs one drawImage per animation step instead of repainting pixels.
 */
export default function GingerCat({
  mood = 'awake',
  className = '',
  running = false,
  view = CAT_VIEWBOX,
}) {
  const canvasRef = useRef(null)
  const runningRef = useRef(running)

  useEffect(() => {
    runningRef.current = running
  }, [running])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return undefined

    const resolved = resolveMood(mood, running)
    const spec = CAT_ANIM[resolved]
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

    const drawFrame = (frameIndex) => {
      if (!width || !height) return
      const frame = getGingerCatFrame({
        gridSize: CAT_GRID,
        mood: runningRef.current ? 'walk' : mood,
        frame: frameIndex,
        walking: runningRef.current,
      })
      if (!frame) return
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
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
      currentFrame = frameIndex
    }

    const measure = () => {
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return false
      const nextW = Math.max(1, Math.round(rect.width * dpr))
      const nextH = Math.max(1, Math.round(rect.height * dpr))
      if (nextW === width && nextH === height) return false
      width = nextW
      height = nextH
      canvas.width = width
      canvas.height = height
      return true
    }

    // rAF-driven clock: no timer drift, no catch-up bursts after a stall, and
    // the browser pauses it automatically in background tabs. A frame is only
    // painted when its index actually advances.
    const paintAt = (now) => {
      if (!visible || !width || !height) return false
      if (reducedMotion) {
        if (currentFrame !== 0) drawFrame(0)
        return false
      }
      const elapsed = Math.max(0, (now - startTime) / 1000)
      const raw = Math.floor((elapsed / spec.duration) * spec.frames)
      if (spec.loop === false) {
        const idx = Math.min(spec.frames - 1, raw)
        if (idx !== currentFrame) drawFrame(idx)
        return idx < spec.frames - 1
      }
      const idx = raw % spec.frames
      if (idx !== currentFrame) drawFrame(idx)
      return true
    }

    const tick = (now) => {
      if (disposed) return
      const keepGoing = paintAt(now)
      if (keepGoing) rafId = requestAnimationFrame(tick)
    }

    const restart = () => {
      cancelAnimationFrame(rafId)
      startTime = performance.now()
      currentFrame = -1
      if (paintAt(startTime)) rafId = requestAnimationFrame(tick)
      else if (spec.loop !== false && !reducedMotion) rafId = requestAnimationFrame(tick)
    }

    const resize = () => {
      if (!measure()) return
      const idx = currentFrame
      currentFrame = -1
      if (idx >= 0) drawFrame(idx)
      else paintAt(performance.now())
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((entry) => entry.isIntersecting)
              if (visible) {
                // Resume the loop; paused non-loop moods continue from elapsed time.
                cancelAnimationFrame(rafId)
                if (paintAt(performance.now()) || (spec.loop !== false && !reducedMotion)) {
                  rafId = requestAnimationFrame(tick)
                }
              }
            },
            { rootMargin: '80px' },
          )
        : null
    if (io) io.observe(canvas)

    measure()
    restart()

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      observer.disconnect()
      if (io) io.disconnect()
    }
  }, [mood, running, view])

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
