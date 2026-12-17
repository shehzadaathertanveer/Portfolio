import { useEffect, useRef } from 'react'

const COLORS = ['230, 210, 164', '200, 169, 106', '244, 239, 228', '214, 226, 255']
const MAX_PARTICLES = 36

/**
 * GPU-composited warm gold aura + sparse dust motes trailing the cursor.
 * The ambient glow runs purely on a CSS transform layer (zero canvas fill cost)
 * and the mote canvas stops its rAF loop completely when particles fade out.
 */
const GlassCursor = () => {
  const glowRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const glowEl = glowRef.current
    const canvas = canvasRef.current
    if (!glowEl || !canvas) return undefined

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
      // 1x backing store is plenty for 2-3px dust motes and keeps GPU blit light.
      canvas.width = width
      canvas.height = height
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
    }

    const spawnParticle = (x, y, energy = 1) => {
      if (particles.length >= MAX_PARTICLES) return
      const life = 0.5 + Math.random() * 0.5
      particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 30 * energy,
        vy: (Math.random() - 0.5) * 30 * energy - 12,
        size: Math.random() > 0.72 ? 3 : 2,
        life,
        maxLife: life,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      })
    }

    const onPointerMove = (event) => {
      pointer.x = event.clientX
      pointer.y = event.clientY
      if (!hasMoved) {
        hasMoved = true
        glow.x = pointer.x
        glow.y = pointer.y
        glowEl.style.opacity = '1'
      }
      ensureLoop()

      if (!lastSpawn) {
        lastSpawn = { x: pointer.x, y: pointer.y }
        return
      }

      const dx = pointer.x - lastSpawn.x
      const dy = pointer.y - lastSpawn.y
      const distance = Math.hypot(dx, dy)
      if (distance < 18) return

      if (Math.random() > Math.min(1, distance / 85)) {
        lastSpawn = { x: pointer.x, y: pointer.y }
        return
      }

      spawnParticle(lastSpawn.x + dx * 0.5, lastSpawn.y + dy * 0.5, Math.min(1.2, 0.6 + distance / 130))
      lastSpawn = { x: pointer.x, y: pointer.y }
    }

    const render = (now) => {
      if (document.hidden) {
        running = false
        rafId = 0
        return
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      let active = false
      if (hasMoved) {
        const ease = 1 - Math.pow(0.84, dt * 60)
        glow.x += (pointer.x - glow.x) * ease
        glow.y += (pointer.y - glow.y) * ease
        const remaining = Math.hypot(pointer.x - glow.x, pointer.y - glow.y)
        if (remaining > 0.4) {
          active = true
        } else {
          glow.x = pointer.x
          glow.y = pointer.y
        }
        glowEl.style.transform = `translate3d(${glow.x.toFixed(1)}px, ${glow.y.toFixed(1)}px, 0) translate(-50%, -50%)`
      }

      if (particles.length > 0) {
        ctx.clearRect(0, 0, width, height)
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
          p.vx *= 0.94
          p.vy = p.vy * 0.94 + 16 * dt

          const alpha = Math.min(1, p.life / p.maxLife)
          ctx.fillStyle = `rgba(${p.color}, ${(alpha * 0.78).toFixed(3)})`
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size)
        }
        if (particles.length === 0) {
          ctx.clearRect(0, 0, width, height)
        }
      }

      if (active) {
        rafId = requestAnimationFrame(render)
      } else {
        running = false
        rafId = 0
      }
    }

    function ensureLoop() {
      if (running || document.hidden) return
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
    <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" aria-hidden="true">
      <div
        ref={glowRef}
        className="absolute left-0 top-0 h-[240px] w-[240px] rounded-full opacity-0 transition-opacity duration-300 will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(230, 210, 164, 0.12) 0%, rgba(200, 169, 106, 0.045) 42%, transparent 72%)',
        }}
      />
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  )
}

export default GlassCursor
