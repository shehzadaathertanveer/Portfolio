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
    const loop = spec.loop !== false && !reducedMotion
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    let width = 0
    let height = 0
    let timer = 0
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

    const scheduleNext = () => {
      if (disposed || !loop) return
      clearTimeout(timer)
      const now = performance.now()
      const elapsed = (now - startTime) / 1000
      const nextIndex = Math.floor((elapsed / spec.duration) * spec.frames) + 1
      const nextAt = startTime + (nextIndex / spec.frames) * spec.duration * 1000
      const delay = Math.max(24, nextAt - now + 2)
      timer = setTimeout(() => {
        if (disposed) return
        if (!visible || document.hidden) {
          scheduleNext()
          return
        }
        const e = (performance.now() - startTime) / 1000
        const idx = Math.floor((e / spec.duration) * spec.frames) % spec.frames
        if (idx !== currentFrame) drawFrame(idx)
        scheduleNext()
      }, delay)
    }

    const paintAt = (now) => {
      if (!loop) {
        if (spec.loop === false && !reducedMotion) {
          const e = (now - startTime) / 1000
          const idx = Math.min(spec.frames - 1, Math.floor((e / spec.duration) * spec.frames))
          if (idx !== currentFrame) drawFrame(idx)
          if (idx < spec.frames - 1) scheduleStep()
        } else {
          drawFrame(0)
        }
        return
      }
      const e = (now - startTime) / 1000
      const idx = Math.floor((e / spec.duration) * spec.frames) % spec.frames
      if (idx !== currentFrame) drawFrame(idx)
    }

    const scheduleStep = () => {
      if (disposed || !visible || document.hidden) return
      clearTimeout(timer)
      const now = performance.now()
      const e = (now - startTime) / 1000
      const nextIndex = Math.floor((e / spec.duration) * spec.frames) + 1
      const nextAt = startTime + (nextIndex / spec.frames) * spec.duration * 1000
      const delay = Math.max(24, nextAt - now + 2)
      timer = setTimeout(() => {
        if (disposed) return
        if (!visible || document.hidden) return
        paintAt(performance.now())
      }, delay)
    }

    const restart = () => {
      clearTimeout(timer)
      startTime = performance.now()
      currentFrame = -1
      paintAt(startTime)
      if (spec.loop !== false && !reducedMotion) scheduleNext()
      else if (spec.loop === false && !reducedMotion) scheduleStep()
    }

    const resize = () => {
      if (!measure()) return
      if (currentFrame >= 0) {
        const idx = currentFrame
        currentFrame = -1
        drawFrame(idx)
      } else {
        paintAt(performance.now())
      }
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((entry) => entry.isIntersecting)
              if (visible && currentFrame < 0) paintAt(performance.now())
              else if (
                visible &&
                spec.loop === false &&
                !reducedMotion &&
                currentFrame < spec.frames - 1
              ) {
                scheduleStep()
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
      clearTimeout(timer)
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
