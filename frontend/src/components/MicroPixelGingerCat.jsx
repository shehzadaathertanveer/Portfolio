import { useEffect, useRef } from 'react'

/**
 * MicroPixelGingerCat
 * A procedurally drawn, Bayer-dithered micro-pixel ginger tabby that prowls the
 * bottom of the viewport. No image assets are used — the cat is painted to an
 * offscreen canvas every frame and re-sampled into a 1.5–2px pixel matrix.
 *
 * Hit-testing is done against the drawn pixels, so clicks anywhere outside the
 * cat pass straight through to the page underneath. Pressing and dragging on
 * the cat moves it anywhere on the page.
 */
export default function MicroPixelGingerCat({
  gridSize = 170,
  pixelSize = 2,
  pixelGap = 0.3,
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

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const displaySize = gridSize * pixelSize

    canvas.style.width = `${displaySize}px`
    canvas.style.height = `${displaySize}px`
    canvas.width = Math.floor(displaySize * dpr)
    canvas.height = Math.floor(displaySize * dpr)
    canvas.style.pointerEvents = 'none'
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    // Offscreen canvas where the articulated, fur-shaded cat is drawn
    const off = document.createElement('canvas')
    off.width = gridSize
    off.height = gridSize
    const offCtx = off.getContext('2d', { willReadFrequently: true })

    // 4x4 ordered-dither matrix, normalised to [-0.5, 0.5)
    const bayer4x4 = [
      [0, 8, 2, 10],
      [12, 4, 14, 6],
      [3, 11, 1, 9],
      [15, 7, 13, 5],
    ].map((row) => row.map((v) => (v + 0.5) / 16 - 0.5))

    // Static per-cell fuzz so the matrix feels like individual strands of fur
    const fuzz = new Float32Array(gridSize * gridSize)
    {
      let seed = 1337
      for (let i = 0; i < fuzz.length; i += 1) {
        seed = (seed * 1664525 + 1013904223) >>> 0
        fuzz[i] = (seed / 4294967296) * 2 - 1
      }
    }
    // Higher-frequency noise for hover scatter decisions
    const scatterNoise = new Float32Array(gridSize * gridSize)
    for (let i = 0; i < scatterNoise.length; i += 1) {
      scatterNoise[i] = Math.random()
    }

    const hitMask = new Uint8Array(gridSize * gridSize)
    const styleCache = new Map()
    const styleFor = (r, g, b, alpha) => {
      const rq = Math.max(0, Math.min(240, r)) & 0xf0
      const gq = Math.max(0, Math.min(240, g)) & 0xf0
      const bq = Math.max(0, Math.min(240, b)) & 0xf0
      const aq = alpha > 0.82 ? 3 : alpha > 0.55 ? 2 : 1
      const key = (rq << 16) | (gq << 8) | bq | (aq << 24)
      let style = styleCache.get(key)
      if (!style) {
        const a = aq === 3 ? 0.97 : aq === 2 ? 0.72 : 0.46
        style = `rgba(${rq},${gq},${bq},${a})`
        styleCache.set(key, style)
      }
      return style
    }

    // Procedural ginger tabby fur tile
    const createFurPattern = () => {
      const pCanvas = document.createElement('canvas')
      pCanvas.width = 64
      pCanvas.height = 64
      const pCtx = pCanvas.getContext('2d')

      pCtx.fillStyle = '#d96b27'
      pCtx.fillRect(0, 0, 64, 64)

      // Tabby darker ginger stripes
      pCtx.fillStyle = 'rgba(142, 46, 10, 0.4)'
      for (let y = 0; y < 64; y += 13) {
        pCtx.fillRect(0, y, 64, 4.5)
      }

      // Fine directional fur hairs
      const hairs = ['#f4a259', '#b84310', '#ffd29d', '#872c06', '#e37b30']
      let seed = 7
      for (let i = 0; i < 950; i += 1) {
        seed = (seed * 1103515245 + 12345) >>> 0
        const hx = (seed % 640) / 10
        seed = (seed * 1103515245 + 12345) >>> 0
        const hy = (seed % 640) / 10
        seed = (seed * 1103515245 + 12345) >>> 0
        const len = 1.6 + ((seed % 10) / 10) * 1.4
        pCtx.fillStyle = hairs[i % hairs.length]
        pCtx.fillRect(hx, hy, len, 0.85)
      }
      return offCtx.createPattern(pCanvas, 'repeat')
    }

    const furPattern = createFurPattern()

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
    let walkPhase = 0
    let time = 0
    let blinkUntil = 0
    let nextBlink = 2 + Math.random() * 3
    let isDragging = false
    let dragPointerId = null
    const dragOffset = { x: 0, y: 0 }
    const mouse = {
      clientX: -9999,
      clientY: -9999,
      x: -9999, // canvas-local display px
      y: -9999,
    }
    let hoverActive = false
    let hoverEnergy = 0
    let frame = 0
    let rafId = 0
    let lastNow = performance.now()
    let lastDraw = 0
    const looseParticles = []

    const syncPosition = () => {
      canvas.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`
    }
    syncPosition()

    const inCat = (clientX, clientY) => {
      const lx = clientX - pos.x
      const ly = clientY - pos.y
      if (lx < 0 || ly < 0 || lx >= displaySize || ly >= displaySize) return false
      const gx = Math.floor(lx / pixelSize)
      const gy = Math.floor(ly / pixelSize)
      if (gx < 0 || gx >= gridSize || gy < 0 || gy >= gridSize) return false
      return hitMask[gy * gridSize + gx] === 1
    }

    const palette = ['#e07a32', '#f4a259', '#ffd199', '#9e3b10', '#f59e0b']
    const pushLoose = (x, y, vx, vy, color) => {
      if (looseParticles.length >= 280) return
      looseParticles.push({
        x,
        y,
        vx,
        vy,
        life: 1,
        decay: 0.9 + Math.random() * 0.9,
        color: color ?? palette[Math.floor(Math.random() * palette.length)],
      })
    }

    const burstAround = (gx, gy, count, power = 1) => {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2
        const sp = (0.5 + Math.random() * 1.8) * power
        pushLoose(
          gx + (Math.random() - 0.5) * 12,
          gy + (Math.random() - 0.5) * 12,
          Math.cos(angle) * sp,
          Math.sin(angle) * sp - 0.4 * power,
        )
      }
    }

    const isHidden = () =>
      document.documentElement.dataset.roomIntro === 'true' ||
      document.documentElement.dataset.feeding === 'true'

    const refreshPointerEvents = () => {
      if (isHidden()) {
        hoverActive = false
        canvas.style.opacity = '0'
        canvas.style.pointerEvents = 'none'
        return
      }
      canvas.style.opacity = '1'
      if (isDragging) {
        canvas.style.pointerEvents = 'auto'
        canvas.style.cursor = 'grabbing'
        return
      }
      const over = inCat(mouse.clientX, mouse.clientY)
      hoverActive = over
      canvas.style.pointerEvents = over ? 'auto' : 'none'
      canvas.style.cursor = over ? 'grab' : 'default'
    }

    // ---------------------------------------------------------------
    // Procedural cat painting (offscreen, gridSize x gridSize)
    // ---------------------------------------------------------------
    const drawProceduralCat = () => {
      const G = gridSize
      offCtx.clearRect(0, 0, G, G)
      offCtx.save()

      if (dir === -1) {
        offCtx.translate(G, 0)
        offCtx.scale(-1, 1)
      }

      const isWalking = state === 'walking' && canWalk
      const bob = isWalking ? Math.abs(Math.sin(walkPhase)) * 2.2 : Math.sin(time * 1.6) * 0.7
      const tailWag = Math.sin(time * (isWalking ? 5.2 : 2.2)) * 9

      // Tail
      offCtx.save()
      offCtx.lineCap = 'round'
      offCtx.lineWidth = 11
      offCtx.strokeStyle = furPattern
      offCtx.beginPath()
      offCtx.moveTo(46, 114 + bob)
      offCtx.bezierCurveTo(18, 106, 14, 72 + tailWag * 0.5, 32, 54 + tailWag)
      offCtx.stroke()

      // Cream tail tip
      offCtx.lineWidth = 9
      offCtx.strokeStyle = '#fbe0bc'
      offCtx.beginPath()
      offCtx.moveTo(27, 61 + tailWag * 0.8)
      offCtx.lineTo(32, 54 + tailWag)
      offCtx.stroke()
      offCtx.restore()

      // Helper to draw a leg + white paw
      const drawLeg = (hipX, hipY, stride, isBackLayer) => {
        const swing = isWalking ? Math.sin(walkPhase + stride) * 8 : 0
        const lift = isWalking ? Math.max(0, -Math.cos(walkPhase + stride)) * 4 : 0
        const footX = hipX + swing
        const footY = 152 - lift

        offCtx.lineCap = 'round'
        offCtx.lineWidth = 10.5
        offCtx.strokeStyle = isBackLayer ? '#a84312' : furPattern
        offCtx.beginPath()
        offCtx.moveTo(hipX, hipY + bob)
        offCtx.quadraticCurveTo(hipX + swing * 0.4, (hipY + footY) * 0.5, footX, footY)
        offCtx.stroke()

        // White sock/paw
        offCtx.fillStyle = isBackLayer ? '#e5c9a8' : '#fff5e8'
        offCtx.beginPath()
        offCtx.ellipse(footX + 2, footY + 1, 6.5, 4.2, 0, 0, Math.PI * 2)
        offCtx.fill()
      }

      // Far-side legs
      drawLeg(58, 122, Math.PI, true)
      drawLeg(106, 122, 0, true)

      // Torso
      offCtx.fillStyle = furPattern
      offCtx.beginPath()
      offCtx.ellipse(84, 114 + bob, 40, 23, -0.05, 0, Math.PI * 2)
      offCtx.fill()

      // Cream chest & underbelly shading
      offCtx.fillStyle = 'rgba(255, 240, 218, 0.72)'
      offCtx.beginPath()
      offCtx.ellipse(94, 126 + bob, 28, 11, -0.08, 0, Math.PI)
      offCtx.fill()

      // Near-side legs
      drawLeg(52, 122, 0, false)
      drawLeg(102, 122, Math.PI, false)

      // Head & Neck
      const headX = 122
      const headY = 84 + bob * 0.85

      // Neck ruff
      offCtx.fillStyle = '#f7dec0'
      offCtx.beginPath()
      offCtx.ellipse(113, 102 + bob, 16, 15, 0.3, 0, Math.PI * 2)
      offCtx.fill()

      // Ears (Outer)
      offCtx.fillStyle = '#c85417'
      offCtx.beginPath()
      offCtx.moveTo(104, headY - 12)
      offCtx.lineTo(101, headY - 36)
      offCtx.lineTo(118, headY - 21)
      offCtx.closePath()
      offCtx.fill()

      offCtx.beginPath()
      offCtx.moveTo(124, headY - 20)
      offCtx.lineTo(137, headY - 36)
      offCtx.lineTo(139, headY - 11)
      offCtx.closePath()
      offCtx.fill()

      // Ears (Inner peach)
      offCtx.fillStyle = '#f2a699'
      offCtx.beginPath()
      offCtx.moveTo(106, headY - 14)
      offCtx.lineTo(104, headY - 31)
      offCtx.lineTo(115, headY - 20)
      offCtx.closePath()
      offCtx.fill()

      offCtx.beginPath()
      offCtx.moveTo(126, headY - 19)
      offCtx.lineTo(135, headY - 31)
      offCtx.lineTo(136, headY - 13)
      offCtx.closePath()
      offCtx.fill()

      // Main Head + Cheek Ruffs
      offCtx.fillStyle = furPattern
      offCtx.beginPath()
      offCtx.ellipse(headX, headY, 23, 20, 0, 0, Math.PI * 2)
      offCtx.fill()

      // Tabby "M" forehead markings
      offCtx.strokeStyle = '#8f3108'
      offCtx.lineWidth = 1.6
      offCtx.beginPath()
      offCtx.moveTo(113, headY - 12)
      offCtx.lineTo(117, headY - 8)
      offCtx.lineTo(121, headY - 12)
      offCtx.lineTo(125, headY - 8)
      offCtx.lineTo(129, headY - 12)
      offCtx.stroke()

      // White Muzzle & Chin
      offCtx.fillStyle = '#fff6eb'
      offCtx.beginPath()
      offCtx.ellipse(headX + 4, headY + 8, 12, 8.5, 0, 0, Math.PI * 2)
      offCtx.fill()

      // Cursor gaze tracking vector (mirrored together with the cat when facing left)
      const headGlobalX = pos.x + displaySize * (dir === 1 ? 122 / gridSize : 1 - 122 / gridSize)
      const headGlobalY = pos.y + displaySize * (headY / gridSize)
      const lookX = clamp(((mouse.clientX - headGlobalX) / 170) * 1.8, -1.7, 1.7) * dir
      const lookY = clamp(((mouse.clientY - headGlobalY) / 170) * 1.4, -1.25, 1.25)

      // Eyes
      const drawEye = (ex, ey) => {
        if (time < blinkUntil) {
          offCtx.strokeStyle = '#5c2208'
          offCtx.lineWidth = 1.8
          offCtx.beginPath()
          offCtx.moveTo(ex - 4.5, ey)
          offCtx.lineTo(ex + 4.5, ey)
          offCtx.stroke()
          return
        }
        // Golden amber iris
        offCtx.fillStyle = '#f5b027'
        offCtx.beginPath()
        offCtx.ellipse(ex, ey, 4.8, 4.4, 0, 0, Math.PI * 2)
        offCtx.fill()

        // Dark rim for definition
        offCtx.strokeStyle = 'rgba(78, 30, 6, 0.55)'
        offCtx.lineWidth = 0.8
        offCtx.stroke()

        // Feline vertical slit pupil
        offCtx.fillStyle = '#111111'
        offCtx.beginPath()
        offCtx.ellipse(ex + lookX, ey + lookY, 1.6, 3.6, 0, 0, Math.PI * 2)
        offCtx.fill()

        // Specular catchlight
        offCtx.fillStyle = '#ffffff'
        offCtx.fillRect(ex + lookX - 2, ey + lookY - 2.4, 1.4, 1.4)
      }

      drawEye(headX - 4, headY - 1)
      drawEye(headX + 11, headY - 1)

      // Pink Nose
      offCtx.fillStyle = '#e57c7c'
      offCtx.beginPath()
      offCtx.moveTo(headX + 3, headY + 5)
      offCtx.lineTo(headX + 8, headY + 5)
      offCtx.lineTo(headX + 5.5, headY + 8)
      offCtx.closePath()
      offCtx.fill()

      // Tiny mouth
      offCtx.strokeStyle = 'rgba(92, 34, 8, 0.75)'
      offCtx.lineWidth = 0.9
      offCtx.beginPath()
      offCtx.moveTo(headX + 5.5, headY + 8)
      offCtx.quadraticCurveTo(headX + 5.5, headY + 11, headX + 2.5, headY + 10.5)
      offCtx.moveTo(headX + 5.5, headY + 8)
      offCtx.quadraticCurveTo(headX + 5.5, headY + 11, headX + 8.5, headY + 10.5)
      offCtx.stroke()

      // Whiskers
      offCtx.strokeStyle = 'rgba(255, 250, 240, 0.85)'
      offCtx.lineWidth = 0.85
      for (let w = -1; w <= 1; w += 1) {
        offCtx.beginPath()
        offCtx.moveTo(headX + 10, headY + 7 + w * 2)
        offCtx.lineTo(headX + 28, headY + 5 + w * 4)
        offCtx.stroke()

        offCtx.beginPath()
        offCtx.moveTo(headX - 2, headY + 7 + w * 2)
        offCtx.lineTo(headX - 20, headY + 5 + w * 4)
        offCtx.stroke()
      }

      offCtx.restore()
    }

    // ---------------------------------------------------------------
    // Re-sample the offscreen painting into a dithered micro-pixel matrix
    // ---------------------------------------------------------------
    const renderMicroPixels = () => {
      const G = gridSize
      const { data } = offCtx.getImageData(0, 0, G, G)
      ctx.clearRect(0, 0, displaySize, displaySize)
      hitMask.fill(0)
      frame += 1

      const drawSize = Math.max(1, pixelSize - pixelGap)
      const inset = pixelGap / 2
      const scatterRadius = 48
      const rSq = scatterRadius * scatterRadius

      // Pointer position in cat-local grid coordinates
      const hoverGX = hoverEnergy > 0.02 ? (mouse.clientX - pos.x) / pixelSize : -9999
      const hoverGY = hoverEnergy > 0.02 ? (mouse.clientY - pos.y) / pixelSize : -9999

      for (let y = 0; y < G; y += 1) {
        const rowOffset = y * G
        const py = y * pixelSize + inset
        for (let x = 0; x < G; x += 1) {
          const idx = (rowOffset + x) * 4
          const alpha = data[idx + 3]
          if (alpha < 30) continue

          // ordered-dither tone + fur fuzz
          const bay = bayer4x4[y & 3][x & 3]
          const n = fuzz[rowOffset + x]
          const tone = bay * 30 + n * 13

          let scatter = 0
          if (hoverEnergy > 0.02) {
            const dx = x - hoverGX
            const dy = y - hoverGY
            const dSq = dx * dx + dy * dy
            if (dSq < rSq) {
              const dist = Math.sqrt(dSq)
              scatter = (1 - dist / scatterRadius) * hoverEnergy
              const prob = scatterNoise[(rowOffset + x + frame * 977) % scatterNoise.length]
              if (prob < scatter * 0.82) {
                if (prob < scatter * 0.11 && looseParticles.length < 260) {
                  const inv = 1 / Math.max(8, dist)
                  pushLoose(x, y, dx * inv * 1.1 + (Math.random() - 0.5) * 0.8, dy * inv * 1.1 - 0.5)
                }
                continue
              }
            }
          }

          let r = data[idx] + tone
          let g = data[idx + 1] + tone * 0.82
          let b = data[idx + 2] + tone * 0.6

          // occasional bright fur glints
          if (n > 0.86 && bay > 0.1) {
            r += 26
            g += 20
            b += 10
          }

          const a = alpha / 255
          ctx.fillStyle = styleFor(r, g, b, a)
          ctx.fillRect(x * pixelSize + inset, py, drawSize, drawSize)
          hitMask[rowOffset + x] = 1
        }
      }

      // Hover breathing pixels: a few fresh motes lift off the fur
      if (hoverActive && !isDragging && hoverEnergy > 0.25 && hoverGX > -100) {
        const count = hoverEnergy > 0.7 ? 2 : 1
        for (let i = 0; i < count; i += 1) {
          const ang = Math.random() * Math.PI * 2
          const rad = Math.random() * 26
          pushLoose(
            hoverGX + Math.cos(ang) * rad,
            hoverGY + Math.sin(ang) * rad,
            Math.cos(ang) * (0.4 + Math.random() * 1.1),
            Math.sin(ang) * (0.4 + Math.random() * 1.1) - 0.45,
          )
        }
      }

      // Loose micro-pixels
      for (let i = looseParticles.length - 1; i >= 0; i -= 1) {
        const p = looseParticles[i]
        const step = 0.55
        p.x += p.vx * step
        p.y += p.vy * step
        p.vy += 0.035
        p.vx *= 0.985
        p.life -= 0.045 * p.decay
        if (p.life <= 0) {
          looseParticles.splice(i, 1)
          continue
        }
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life))
        ctx.fillStyle = p.color
        ctx.fillRect(Math.round(p.x * pixelSize), Math.round(p.y * pixelSize), drawSize, drawSize)
      }
      ctx.globalAlpha = 1
    }

    // ---------------------------------------------------------------
    // Pointer interactions
    // ---------------------------------------------------------------
    const onPointerMove = (event) => {
      mouse.clientX = event.clientX
      mouse.clientY = event.clientY
      mouse.x = event.clientX - pos.x
      mouse.y = event.clientY - pos.y

      if (isDragging) {
        pos.x = clamp(event.clientX - dragOffset.x, 0, maxX())
        pos.y = clamp(event.clientY - dragOffset.y, 0, maxY())
        syncPosition()
        return
      }
      refreshPointerEvents()
    }

    const onPointerDown = (event) => {
      if (isHidden()) return
      if (event.button !== undefined && event.button !== 0 && event.pointerType === 'mouse') return
      if (isDragging) return
      if (!inCat(event.clientX, event.clientY)) return

      // Only capture when the press actually lands on a drawn cat pixel
      event.preventDefault()
      event.stopPropagation()
      isDragging = true
      dragPointerId = event.pointerId ?? null
      state = 'dragging'
      canvas.style.pointerEvents = 'auto'
      canvas.style.cursor = 'grabbing'
      try {
        canvas.setPointerCapture?.(event.pointerId)
      } catch {
        // pointer capture can fail for non-active pointers — window listeners still work
      }
      dragOffset.x = event.clientX - pos.x
      dragOffset.y = event.clientY - pos.y
      mouse.clientX = event.clientX
      mouse.clientY = event.clientY
      const gx = (event.clientX - pos.x) / pixelSize
      const gy = (event.clientY - pos.y) / pixelSize
      burstAround(gx, gy, 30, 1.25)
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
      stateTimer = canWalk ? 1.4 + Math.random() * 1.6 : 0
      canvas.style.cursor = 'grab'
      const gx = (mouse.clientX - pos.x) / pixelSize
      const gy = (mouse.clientY - pos.y) / pixelSize
      burstAround(gx, gy, 18, 0.9)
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

    // ---------------------------------------------------------------
    // Main loop
    // ---------------------------------------------------------------
    const tick = (now) => {
      rafId = requestAnimationFrame(tick)
      const dt = Math.min((now - lastNow) / 1000, 0.05)
      lastNow = now

      // Stay hidden and idle while the castle intro (or a feeding game) owns the screen.
      if (isHidden()) {
        hoverActive = false
        hoverEnergy = 0
        if (canvas.style.opacity !== '0') refreshPointerEvents()
        return
      }
      if (canvas.style.opacity === '0') refreshPointerEvents()

      time += dt

      // blink timer
      if (time >= nextBlink) {
        blinkUntil = time + 0.13
        nextBlink = time + 2.4 + Math.random() * 3.4
      }

      // autonomous movement
      if (!isDragging) {
        if (state === 'walking' && canWalk) {
          pos.x += dir * speed * dt * 60
          walkPhase += dt * 7.4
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
            stateTimer = 0.9 + Math.random() * 2.4
          }
        } else {
          stateTimer -= dt
          if (stateTimer <= 0 && canWalk) {
            state = 'walking'
            stateTimer = 3.4 + Math.random() * 4.8
            if (Math.random() < 0.3) dir *= -1
          } else if (!canWalk) {
            state = 'idle'
            stateTimer = 1
          }
        }
        syncPosition()
      }

      // hover scatter energy
      const hoverTarget = hoverActive && !isDragging ? 1 : 0
      hoverEnergy += (hoverTarget - hoverEnergy) * Math.min(1, dt * 10)

      // redraw the matrix at ~30fps (movement stays at 60fps via transform)
      if (now - lastDraw >= 32) {
        lastDraw = now
        drawProceduralCat()
        renderMicroPixels()
        if (!isDragging) refreshPointerEvents()
      }
    }

    // Kick off with one immediate paint so the first frame is never empty
    drawProceduralCat()
    renderMicroPixels()
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('pointerup', finishDrag)
      window.removeEventListener('pointercancel', finishDrag)
      window.removeEventListener('resize', onResize)
      ctx.clearRect(0, 0, displaySize, displaySize)
    }
  }, [gridSize, pixelSize, pixelGap, autoWalk, walkSpeed])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="micro-pixel-cat"
      style={{ zIndex }}
    />
  )
}
