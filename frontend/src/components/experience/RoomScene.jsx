import { useCallback, useEffect, useMemo, useState } from 'react'
import { PHASE } from '../../hooks/useIntroSequence'
import { PROFILE } from '../../utils/constants'
import { preloadGingerCatMoods } from '../../utils/gingerCat'
import { createRandom } from '../../utils/random'
import CastleBackdrop from './CastleBackdrop'
import CastleBanner from './CastleBanner'
import Curtain from './Curtain'
import WindowScene from './CastleWindow'
import GingerCat from './GingerCat'
import RoomTable from './RoomTable'

const random = createRandom(41)

const DREAM_MOTES = Array.from({ length: 14 }, (_, id) => ({
  id,
  left: Number((4 + random() * 92).toFixed(1)),
  top: Number((34 + random() * 62).toFixed(1)),
  size: Number((3 + random() * 6).toFixed(1)),
  x: Math.round((random() - 0.5) * 70),
  y: Math.round(90 + random() * 170),
  duration: Number((11 + random() * 12).toFixed(1)),
  delay: Number((-random() * 18).toFixed(1)),
  alpha: Number((0.28 + random() * 0.4).toFixed(2)),
  cool: random() > 0.68,
}))

const CAT_MOOD = {
  [PHASE.INTRO]: 'sleeping',
  [PHASE.STRETCH]: 'stretching',
  [PHASE.AWAKE]: 'awake',
  [PHASE.CLAWS]: 'angry',
  [PHASE.ATTACK]: 'leaping',
}

const CAT_BUBBLE = {
  [PHASE.STRETCH]: 'aaaawn…',
  [PHASE.CLAWS]: 'HSSSS!',
}

const clamp01 = (value) => Math.max(0, Math.min(1, value))

/**
 * The castle chamber. There is no intro copy on this first page any more:
 * the stage belongs to the playable objects — the sleeping cat, the casement
 * window, the sliding velvet curtains and the brass lantern.
 */
const RoomScene = ({ phase, onWake, catName = 'Luna' }) => {
  const [stirring, setStirring] = useState(false)
  const [windowOpen, setWindowOpen] = useState(false)
  const [lampOn, setLampOn] = useState(true)
  const [cover, setCover] = useState({ left: 0, right: 0 })

  const awake = phase !== PHASE.INTRO
  const jumping = phase === PHASE.ATTACK
  const mood = CAT_MOOD[phase] ?? 'sleeping'

  // Warm the cached wake-up poses while she sleeps so phase transitions stay smooth.
  useEffect(
    () => preloadGingerCatMoods(['stretching', 'awake', 'angry', 'leaping', 'eating']),
    [],
  )

  const handleCoverage = useCallback((side, value) => {
    setCover((prev) => (prev[side] === value ? prev : { ...prev, [side]: value }))
  }, [])

  // Lighting is derived from the three interactive objects:
  // lantern on/off, window sashes open/closed and how much glass the curtains hide.
  const light = useMemo(() => {
    const coverAvg = (cover.left + cover.right) / 2
    const lampLevel = lampOn ? 1 : 0
    const windowLight = (windowOpen ? 1 : 0.22) * (1 - 0.88 * coverAvg)
    const roomLevel = clamp01(0.2 + 0.5 * lampLevel + 0.34 * windowLight)
    return {
      lamp: lampLevel,
      window: Number(windowLight.toFixed(3)),
      darkness: Number((1 - roomLevel).toFixed(3)),
    }
  }, [cover, lampOn, windowOpen])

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
      className={`room-scene fixed inset-0 z-30 overflow-hidden text-parchment ${
        lampOn ? 'lamp-on' : 'lamp-off'
      } ${windowOpen ? 'is-window-open' : 'is-window-shut'} ${jumping ? 'room-shake' : ''}`}
      style={{
        '--lamp-glow': light.lamp,
        '--window-glow': light.window,
        '--darkness': light.darkness,
      }}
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

      {/* the first flickers of the meltdown as Luna leaps */}
      {jumping && (
        <div className="room-chaos" aria-hidden="true">
          <span
            className="room-chaos-bar"
            style={{ top: '16%', height: '2.6%', '--bar-color': 'rgba(168, 85, 247, 0.75)', animationDelay: '0s' }}
          />
          <span
            className="room-chaos-bar"
            style={{ top: '38%', height: '1.6%', '--bar-color': 'rgba(255, 45, 85, 0.72)', animationDelay: '.07s' }}
          />
          <span
            className="room-chaos-bar"
            style={{ top: '57%', height: '3.4%', '--bar-color': 'rgba(57, 255, 136, 0.62)', animationDelay: '.14s' }}
          />
          <span
            className="room-chaos-bar"
            style={{ top: '81%', height: '2%', '--bar-color': 'rgba(255, 255, 255, 0.55)', animationDelay: '.21s' }}
          />
          <span
            className="room-chaos-laser"
            style={{ top: '22%', '--laser-color': '#ff2d55', '--laser-angle': '18deg', animationDelay: '.05s' }}
          />
          <span
            className="room-chaos-laser"
            style={{ top: '72%', '--laser-color': '#39ff88', '--laser-angle': '-14deg', animationDelay: '.12s' }}
          />
          <span
            className="room-chaos-laser"
            style={{ top: '48%', '--laser-color': '#b45cff', '--laser-angle': '4deg', animationDelay: '.2s' }}
          />
        </div>
      )}

      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1400px] flex-col px-5 pb-4 pt-5 sm:px-8 lg:px-10">
        <header className="relative flex shrink-0 items-center justify-between">
          <span className="font-serif text-xl leading-none text-parchment">
            SA<span className="text-gold">.</span>
          </span>
          <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-mist/75">
            <span className="h-1.5 w-1.5 rounded-full bg-gold/80" aria-hidden="true" />
            {PROFILE.location}
          </span>
        </header>

        <div className="room-main">
          <div className="room-orbit">
            <CastleBanner />

            <div className="window-stage">
              <WindowScene open={windowOpen} onToggle={() => setWindowOpen((value) => !value)} />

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
                  stirring && !awake ? 'cat-hover' : ''
                } ${phase === PHASE.STRETCH ? 'cat-yawn' : ''} ${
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
              )}

              {bubble && (
                <span className="speech-bubble speech-pop pointer-events-none absolute left-[62%] top-[62%]">
                  {bubble}
                </span>
              )}
            </div>

            {/* carved table and castle lantern to the right of the window */}
            <RoomTable on={lampOn} onToggle={() => setLampOn((value) => !value)} />
          </div>
        </div>

        <footer className="relative z-10 flex shrink-0 items-center justify-center gap-3 text-[9px] uppercase tracking-[0.22em] text-mist/55 sm:justify-between sm:text-[10px]">
          <span className="hidden sm:inline">The Night Keep · Lahore</span>
          <span className="text-center" aria-live="polite">
            {phase === PHASE.INTRO
              ? `Click ${catName} to wake her · drag the curtains`
              : 'Drag the curtains · click the window · light the lantern'}
          </span>
          <span className="hidden whitespace-nowrap md:inline">Tap the window · light the lantern</span>
        </footer>
      </div>

      {/* lighting layers: darkness veil + warm lantern wash + cool moonlight */}
      <div className="room-light-layer room-dark-veil" aria-hidden="true" />
      <div className="room-light-layer room-light-window" aria-hidden="true" />
      <div className="room-light-layer room-light-lamp" aria-hidden="true" />
    </div>
  )
}

export default RoomScene
