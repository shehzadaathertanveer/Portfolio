import { useCallback, useEffect, useRef, useState } from 'react'
import { PHASE } from '../../hooks/useIntroSequence'
import { PROFILE } from '../../utils/constants'
import { preloadGingerCatMoods } from '../../utils/gingerCat'
import { createRandom } from '../../utils/random'
import { playSfx } from '../../utils/sound'
import CastleBackdrop from './CastleBackdrop'
import CastleBanner from './CastleBanner'
import Curtain from './Curtain'
import WindowScene from './CastleWindow'
import GingerCat from './GingerCat'
import RoomTable from './RoomTable'

const random = createRandom(41)

const DREAM_MOTES = Array.from({ length: 8 }, (_, id) => ({
  id,
  left: Number((6 + random() * 88).toFixed(1)),
  top: Number((34 + random() * 60).toFixed(1)),
  size: Number((3 + random() * 5).toFixed(1)),
  x: Math.round((random() - 0.5) * 64),
  y: Math.round(90 + random() * 150),
  duration: Number((12 + random() * 10).toFixed(1)),
  delay: Number((-random() * 16).toFixed(1)),
  alpha: Number((0.26 + random() * 0.34).toFixed(2)),
  cool: random() > 0.65,
}))

const CAT_MOOD = {
  [PHASE.INTRO]: 'sleeping',
  [PHASE.STIR]: 'stirring',
  [PHASE.STRETCH]: 'stretching',
  [PHASE.AWAKE]: 'looking',
  [PHASE.CLAWS]: 'angry',
  [PHASE.ATTACK]: 'leaping',
}

const CAT_BUBBLE = {
  [PHASE.STIR]: '…',
  [PHASE.STRETCH]: 'aaaawn…',
  [PHASE.AWAKE]: '…?!',
  [PHASE.CLAWS]: 'HSSSS!',
}

const clamp01 = (value) => Math.max(0, Math.min(1, value))

/**
 * The castle chamber. There is no intro copy on this first page any more:
 * the stage belongs to the playable objects — the sleeping cat, the casement
 * window, the sliding velvet curtains and the brass lantern.
 */
const RoomScene = ({ phase, onWake, onSkip, catName = 'Luna' }) => {
  const [stirring, setStirring] = useState(false)
  const [windowOpen, setWindowOpen] = useState(false)
  const [lampOn, setLampOn] = useState(true)
  const rootRef = useRef(null)
  const veilRef = useRef(null)
  const windowLightRef = useRef(null)
  const lampLightRef = useRef(null)
  const coverRef = useRef({ left: 0, right: 0 })
  const lightRef = useRef({ lampOn: true, windowOpen: false })
  const lightRafRef = useRef(0)
  const varsRef = useRef({ lamp: -1, window: -1, darkness: -1 })
  const varsDirtyRef = useRef(true)

  const awake = phase !== PHASE.INTRO && phase !== PHASE.STIR
  const waking = phase === PHASE.STIR
  const jumping = phase === PHASE.ATTACK
  const mood = CAT_MOOD[phase] ?? 'sleeping'

  // Warm the cached wake-up poses while she sleeps so phase transitions stay smooth.
  useEffect(
    () =>
      preloadGingerCatMoods([
        'sleeping',
        'stirring',
        'stretching',
        'looking',
        'angry',
        'leaping',
      ]),
    [],
  )

  // Every beat of Luna's wake-up story has its own little voice.
  useEffect(() => {
    const cue = {
      [PHASE.STIR]: 'stir',
      [PHASE.STRETCH]: 'yawn',
      [PHASE.AWAKE]: 'mrrp',
      [PHASE.CLAWS]: 'angry',
      [PHASE.ATTACK]: 'leap',
    }[phase]
    if (cue) playSfx(cue)
  }, [phase])

  // Lighting is derived from the three interactive objects:
  // lantern on/off, window sashes open/closed and how much glass the curtains hide.
  // Writing the CSS variables straight to the root keeps curtain drags off the
  // React render path — moving the cloth never re-renders the whole chamber.
  const applyLighting = useCallback(() => {
    lightRafRef.current = 0
    const el = rootRef.current
    if (!el) return
    const { left, right } = coverRef.current
    const coverAvg = (left + right) / 2
    const lampLevel = lightRef.current.lampOn ? 1 : 0
    const windowLight = (lightRef.current.windowOpen ? 1 : 0.22) * (1 - 0.88 * coverAvg)
    // The lantern is the main light source, so turning it off (or shutting the
    // curtains) makes a dramatic, clearly visible change — never pitch black.
    const roomLevel = clamp01(0.08 + 0.66 * lampLevel + 0.32 * windowLight)
    const darkness = Math.min(0.88, 1 - roomLevel)
    // Only rewrite the inherited custom properties on settled/state changes:
    // they are only read by the three light layers, so a curtain drag can stay
    // on composited opacity writes and never invalidate style for the chamber.
    if (varsDirtyRef.current) {
      varsDirtyRef.current = false
      const vars = varsRef.current
      if (vars.lamp !== lampLevel) {
        vars.lamp = lampLevel
        el.style.setProperty('--lamp-glow', String(lampLevel))
      }
      const winFixed = Number(windowLight.toFixed(3))
      if (vars.window !== winFixed) {
        vars.window = winFixed
        el.style.setProperty('--window-glow', String(winFixed))
      }
      const darkFixed = Number(darkness.toFixed(3))
      if (vars.darkness !== darkFixed) {
        vars.darkness = darkFixed
        el.style.setProperty('--darkness', String(darkFixed))
      }
    }
    // Drive the three full-screen light layers with opacity directly so a
    // curtain drag only repaints those composited layers instead of restyling
    // every descendant that reads the custom properties.
    if (veilRef.current) veilRef.current.style.opacity = String(Number((darkness * 0.72).toFixed(3)))
    if (windowLightRef.current) {
      windowLightRef.current.style.opacity = String(Number((windowLight * 1.05).toFixed(3)))
    }
    if (lampLightRef.current) lampLightRef.current.style.opacity = String(lampLevel)
  }, [])

  const handleCoverage = useCallback(
    (side, value, final = false) => {
      if (coverRef.current[side] === value) {
        if (final) {
          varsDirtyRef.current = true
          if (!lightRafRef.current) lightRafRef.current = requestAnimationFrame(applyLighting)
        }
        return
      }
      coverRef.current[side] = value
      if (final) varsDirtyRef.current = true
      if (!lightRafRef.current) {
        lightRafRef.current = requestAnimationFrame(applyLighting)
      }
    },
    [applyLighting],
  )

  useEffect(() => {
    lightRef.current.lampOn = lampOn
    lightRef.current.windowOpen = windowOpen
    varsDirtyRef.current = true
    if (lightRafRef.current) {
      cancelAnimationFrame(lightRafRef.current)
      lightRafRef.current = 0
    }
    applyLighting()
  }, [applyLighting, lampOn, windowOpen])

  useEffect(
    () => () => {
      if (lightRafRef.current) cancelAnimationFrame(lightRafRef.current)
    },
    [],
  )

  const handleWindowToggle = useCallback(() => {
    // Read the ref so quick repeated clicks never act on a stale closure.
    const next = !lightRef.current.windowOpen
    lightRef.current.windowOpen = next
    setWindowOpen(next)
    playSfx(next ? 'windowOpen' : 'windowClose')
  }, [])

  const handleLampToggle = useCallback(() => {
    const next = !lightRef.current.lampOn
    lightRef.current.lampOn = next
    setLampOn(next)
    playSfx(next ? 'lampOn' : 'lampOff')
  }, [])

  const wake = () => {
    if (phase === PHASE.INTRO) onWake()
  }

  const handleCatKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      wake()
    }
  }

  const bubble = CAT_BUBBLE[phase] ?? null

  return (
    <div
      ref={rootRef}
      className={`room-scene fixed inset-0 z-30 overflow-hidden text-parchment ${
        lampOn ? 'lamp-on' : 'lamp-off'
      } ${windowOpen ? 'is-window-open' : 'is-window-shut'} ${jumping ? 'room-shake' : ''}`}
    >
      <CastleBackdrop />

      {/* dream dust drifting through the keep */}
      <div className="pointer-events-none absolute inset-0 z-[4] overflow-hidden" aria-hidden="true">
        {DREAM_MOTES.map((mote) => (
          <span
            key={mote.id}
            className={`dream-mote ${mote.cool ? 'is-cool' : ''}`}
            style={{
              left: `${mote.left}%`,
              top: `${mote.top}%`,
              width: `${mote.size}px`,
              height: `${mote.size}px`,
              '--mote-x': `${mote.x}px`,
              '--mote-y': `${mote.y}px`,
              '--mote-duration': `${mote.duration}s`,
              '--mote-delay': `${mote.delay}s`,
              '--mote-alpha': mote.alpha,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1400px] flex-col px-5 pb-4 pt-5 sm:px-8 lg:px-10">
        <header className="relative z-10 flex shrink-0 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-serif text-xl leading-none text-parchment">
              SA<span className="text-gold">.</span>
            </span>
            <span className="hidden items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-mist/75 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-gold/80" aria-hidden="true" />
              {PROFILE.location}
            </span>
          </div>
          {onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-ink/75 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-light backdrop-blur-sm transition-colors hover:border-gold hover:bg-gold/15 hover:text-parchment focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
            >
              Skip to portfolio <span aria-hidden="true">→</span>
            </button>
          )}
        </header>

        <div className="room-main">
          <div className="room-orbit">
            <div className="room-flank room-flank--left">
              <CastleBanner />
            </div>

            <div className="window-stage">
              <WindowScene open={windowOpen} onToggle={handleWindowToggle} />

              <Curtain side="left" onCoverage={handleCoverage} />
              <Curtain side="right" onCoverage={handleCoverage} />

              {/* Luna — the same micro-pixel ginger cat that walks the site, seated on the sill */}
              <svg className="scene-svg scene-cat" viewBox="0 0 600 780" aria-hidden="true">
                <defs>
                  <filter id="luna-shadow" x="-30%" y="-80%" width="160%" height="260%">
                    <feGaussianBlur stdDeviation="5" />
                  </filter>
                </defs>
                <ellipse cx="300" cy="716" rx="92" ry="5" fill="#000" opacity="0.5" filter="url(#luna-shadow)" />
              </svg>

              <div
                className={`cat-actor scene-cat-actor cat-mood-${mood} ${awake ? 'cat-awake' : ''} ${
                  stirring && !awake && !waking ? 'cat-hover' : ''
                } ${waking ? 'cat-waking' : ''} ${phase === PHASE.STRETCH ? 'cat-yawn' : ''} ${
                  phase === PHASE.CLAWS ? 'cat-angry' : ''
                } ${jumping ? 'cat-leap' : ''}`}
                role="button"
                tabIndex={awake ? -1 : 0}
                aria-label={`Wake ${catName} the cat`}
                onPointerEnter={() => {
                  if (!awake) setStirring(true)
                }}
                onPointerLeave={() => setStirring(false)}
                onFocus={() => {
                  if (!awake) setStirring(true)
                }}
                onBlur={() => setStirring(false)}
                onClick={wake}
                onKeyDown={handleCatKeyDown}
              >
                <div className="cat-stir h-full w-full">
                  <div className="cat-breathe h-full w-full">
                    <GingerCat
                      mood={mood}
                      lookAtPointer={awake}
                      className="ginger-cat-fill"
                    />
                  </div>
                </div>
              </div>

              {phase === PHASE.INTRO && (
                <>
                  <div
                    className="pointer-events-none absolute left-[60%] top-[60%] font-serif italic text-gold-light/85"
                    aria-hidden="true"
                  >
                    <span className="cat-zzz absolute text-sm" style={{ '--zzz-delay': '0s' }}>
                      z
                    </span>
                    <span className="cat-zzz absolute -left-3 -top-4 text-base" style={{ '--zzz-delay': '0.75s' }}>
                      z
                    </span>
                    <span className="cat-zzz absolute -left-6 -top-8 text-lg" style={{ '--zzz-delay': '1.5s' }}>
                      Z
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={wake}
                    className="room-wake-pill"
                  >
                    <span className="room-wake-dot" aria-hidden="true" />
                    Tap to wake {catName}
                  </button>
                </>
              )}

              {bubble && (
                <span className="speech-bubble speech-pop pointer-events-none absolute left-[62%] top-[62%]">
                  {bubble}
                </span>
              )}
            </div>

            {/* carved table and castle lantern centered to the right of the window */}
            <div className="room-flank room-flank--right">
              <RoomTable on={lampOn} onToggle={handleLampToggle} />
            </div>
          </div>
        </div>

        <footer className="relative z-10 flex shrink-0 items-center justify-center gap-3 text-[9px] uppercase tracking-[0.22em] text-mist/55 sm:justify-between sm:text-[10px]">
          <span className="hidden sm:inline">The Night Keep · Lahore</span>
          <span className="text-center" aria-live="polite">
            {phase === PHASE.INTRO
              ? `Click ${catName} to wake her · pull the lantern cord`
              : phase === PHASE.STIR || phase === PHASE.STRETCH
                ? `${catName} is waking up…`
                : 'Drag the curtains · click the window · pull the cord'}
          </span>
          <span className="hidden whitespace-nowrap md:inline">Tap the window · light the lantern</span>
        </footer>
      </div>

      {/* lighting layers: darkness veil + warm lantern wash + cool moonlight */}
      <div ref={veilRef} className="room-light-layer room-dark-veil" aria-hidden="true" />
      <div ref={windowLightRef} className="room-light-layer room-light-window" aria-hidden="true" />
      <div ref={lampLightRef} className="room-light-layer room-light-lamp" aria-hidden="true" />
    </div>
  )
}

export default RoomScene
