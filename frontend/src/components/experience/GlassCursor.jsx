import { useEffect, useRef } from 'react'

const COLORS = ['230, 210, 164', '200, 169, 106', '244, 239, 228', '214, 226, 255']
const MAX_PARTICLES = 90

/**
 * Warm gold glow with a few sparse ivory/gold dust motes trailing the cursor.
 */
const GlassCursor = () => {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!finePointer || reducedMotion) return undefined

    const ctx = canvas.getContext('2d')
    const particles = []
    const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    const glow = { x: pointer.x, y: pointer.y }
    let lastSpawn = null
    let hasMoved = false
    let width = window.innerWidth
    let height = window.innerHeight
    let rafId = 0
    let running = false
    let lastTime = performance.now()

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (hasMoved) ensureLoop()
    }

    const spawnParticle = (x, y, energy = 1) => {
      if (particles.length >= MAX_PARTICLES) return
      const life = 0.55 + Math.random() * 0.6
      particles.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 34 * energy,
        vy: (Math.random() - 0.5) * 34 * energy - 14,
        size: Math.random() > 0.72 ? 3 : 2,
        life,
        maxLife: life,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        twinkle: Math.random() > 0.55,
      })
    }

    const onPointerMove = (event) => {
      pointer.x = event.clientX
      pointer.y = event.clientY
      hasMoved = true
      ensureLoop()

      if (!lastSpawn) {
        lastSpawn = { x: pointer.x, y: pointer.y }
        return
      }

      const dx = pointer.x - lastSpawn.x
      const dy = pointer.y - lastSpawn.y
      const distance = Math.hypot(dx, dy)
      if (distance < 14) return

      // keep the trail sparse and calm
      if (Math.random() > Math.min(1, distance / 70)) {
        lastSpawn = { x: pointer.x, y: pointer.y }
        return
      }

      const count = Math.min(2, 1 + Math.floor(distance / 90))
      const energy = Math.min(1.3, 0.6 + distance / 120)
      for (let i = 0; i < count; i += 1) {
        const t = (i + 1) / count
        spawnParticle(lastSpawn.x + dx * t, lastSpawn.y + dy * t, energy)
      }
      lastSpawn = { x: pointer.x, y: pointer.y }
    }

    // Only burn frames while the glow is catching up or motes are alive; once
    // everything settles the final frame stays on the canvas and the RAF stops.
    const render = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      ctx.clearRect(0, 0, width, height)

      let active = false
      if (hasMoved) {
        const ease = 1 - Math.pow(0.88, dt * 60)
        glow.x += (pointer.x - glow.x) * ease
        glow.y += (pointer.y - glow.y) * ease
        const remaining = Math.hypot(pointer.x - glow.x, pointer.y - glow.y)
        if (remaining > 0.35) {
          active = true
        } else {
          glow.x = pointer.x
          glow.y = pointer.y
        }

        ctx.globalCompositeOperation = 'lighter'
        const radius = 130
        const gradient = ctx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, radius)
        gradient.addColorStop(0, 'rgba(230, 210, 164, 0.16)')
        gradient.addColorStop(0.4, 'rgba(200, 169, 106, 0.06)')
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = gradient
        ctx.fillRect(glow.x - radius, glow.y - radius, radius * 2, radius * 2)
        ctx.globalCompositeOperation = 'source-over'
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i]
        p.life -= dt
        if (p.life <= 0) {
          particles.splice(i, 1)
          continue
        }
        active = true
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vx *= 0.95
        p.vy = p.vy * 0.95 + 18 * dt

        const alpha = Math.min(1, p.life / p.maxLife)
        const flicker = p.twinkle ? 0.7 + 0.3 * Math.sin(now * 0.004 + p.x) : 1
        ctx.fillStyle = `rgba(${p.color}, ${(alpha * flicker * 0.85).toFixed(3)})`
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size)
      }

      if (active) {
        rafId = requestAnimationFrame(render)
      } else {
        running = false
        rafId = 0
      }
    }

    function ensureLoop() {
      if (running) return
      running = true
      lastTime = performance.now()
      rafId = requestAnimationFrame(render)
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    return () => {
      running = false
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[80]"
    />
  )
}

export default GlassCursor
