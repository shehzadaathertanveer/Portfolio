import { useRef, useState } from 'react'
import { PHASE } from '../../hooks/useIntroSequence'
import { CAT_NAME, PROFILE } from '../../utils/constants'
import { createRandom } from '../../utils/random'
import CastleBackdrop from './CastleBackdrop'
import CastleBanner from './CastleBanner'
import Curtain from './Curtain'
import WindowScene from './CastleWindow'
import PixelLuna from './PixelLuna'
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

const HINTS = {
  [PHASE.INTRO]: {
    desktop: `${CAT_NAME} is asleep on the sill — hover to stir her, click to wake her.`,
    mobile: `Tap ${CAT_NAME} to wake her.`,
  },
  [PHASE.WAKING]: {
    desktop: 'Her eyes are open — she is looking right at you.',
    mobile: 'Her eyes are open — she sees you.',
  },
  [PHASE.JUMPING]: {
    desktop: 'Look out — she leaps!',
    mobile: 'Look out!',
  },
}

const RoomScene = ({ phase, onWake }) => {
  const catActorRef = useRef(null)
  const [stirring, setStirring] = useState(false)
  const [windowOpen, setWindowOpen] = useState(false)
  const [lampOn, setLampOn] = useState(true)

  const awake = phase !== PHASE.INTRO
  const waking = phase === PHASE.WAKING
  const jumping = phase === PHASE.JUMPING
  const hint = HINTS[phase] ?? HINTS[PHASE.INTRO]

  const handleLook = (event) => {
    const actor = catActorRef.current
    if (!actor || !awake) return
    const rect = actor.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const cx = rect.left + rect.width * 0.42
    const cy = rect.top + rect.height * 0.42
    const dx = Math.max(-1, Math.min(1, (event.clientX - cx) / (window.innerWidth * 0.32)))
    const dy = Math.max(-1, Math.min(1, (event.clientY - cy) / (window.innerHeight * 0.32)))
    actor.style.setProperty('--look-x', `${(dx * 2.6).toFixed(2)}px`)
    actor.style.setProperty('--look-y', `${(dy * 1.9).toFixed(2)}px`)
  }

  const wake = () => {
    if (phase === PHASE.INTRO) onWake()
  }

  const handleCatKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      wake()
    }
  }

  return (
    <div
      className={`room-scene room-ambient fixed inset-0 z-30 overflow-hidden text-parchment ${
        lampOn ? 'lamp-on' : ''
      } ${windowOpen ? 'is-window-open' : ''} ${jumping ? 'room-shake' : ''}`}
      onPointerMove={handleLook}
    >
      <CastleBackdrop />
      <div className="lamp-ambient" aria-hidden="true" />
      <div className="moon-spill" aria-hidden="true" />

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
        <header className="flex shrink-0 items-center justify-between">
          <span className="font-serif text-xl leading-none text-parchment">
            SA<span className="text-gold">.</span>
          </span>
          <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-mist/75">
            <span className="h-1.5 w-1.5 rounded-full bg-gold/80" aria-hidden="true" />
            {PROFILE.location}
          </span>
        </header>

        <div className="room-main">
          <div
            className={`room-copy transition-all duration-500 ease-out ${
              jumping ? 'pointer-events-none -translate-y-2 opacity-0 blur-[2px]' : 'opacity-100'
            }`}
          >
            <div
              className="mb-4 flex items-center justify-center gap-2.5 lg:justify-start"
              aria-hidden="true"
            >
              <span className="h-px w-9 bg-gradient-to-r from-transparent to-gold/70" />
              <span className="h-1.5 w-1.5 rotate-45 border border-gold/80 bg-gold/20" />
              <span className="h-px w-9 bg-gradient-to-l from-transparent to-gold/70" />
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-gold sm:text-[11px]">
              {PROFILE.role} <span className="text-mist/50">·</span> {PROFILE.education}
            </p>
            <h1 className="mt-3 font-serif text-[2.45rem] leading-[0.98] tracking-[-0.01em] text-parchment sm:text-5xl xl:text-[3.65rem]">
              {PROFILE.firstName} <span className="italic text-gold-light">{PROFILE.lastName}</span>
            </h1>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-mist sm:text-base lg:mx-0">
              {PROFILE.tagline}
            </p>
            <div className="mt-5 flex min-h-[1.5rem] items-start justify-center gap-2.5 text-xs leading-relaxed text-mist/85 sm:text-[13px] lg:justify-start">
              <span
                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold sm:mt-0 ${
                  phase === PHASE.INTRO ? 'animate-pulse' : ''
                }`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{hint.desktop}</span>
              <span className="sm:hidden">{hint.mobile}</span>
            </div>
          </div>

          <div className="room-orbit">
            <CastleBanner />

            <div className="window-stage">
              <WindowScene open={windowOpen} onToggle={() => setWindowOpen((value) => !value)} />

              <Curtain side="left" />
              <Curtain side="right" />

              {/* Luna — crisp pixel sprite resting on the stone sill */}
              <svg className="scene-svg scene-cat" viewBox="0 0 600 780" aria-hidden="true">
                <defs>
                  <filter id="luna-shadow" x="-30%" y="-80%" width="160%" height="260%">
                    <feGaussianBlur stdDeviation="5" />
                  </filter>
                </defs>
                <ellipse cx="300" cy="652" rx="122" ry="5.5" fill="#000" opacity="0.5" filter="url(#luna-shadow)" />
                <g transform="translate(159.2 496) scale(4.4)">
                  <g
                    ref={catActorRef}
                    className={`cat-actor ${awake ? 'cat-awake' : ''} ${
                      stirring && !awake ? 'cat-hover' : ''
                    } ${jumping ? 'cat-leap' : ''}`}
                    role="button"
                    tabIndex={awake ? -1 : 0}
                    aria-label={`Wake ${CAT_NAME} the cat`}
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
                    <rect x="0" y="0" width="64" height="36" fill="transparent" />
                    <g className="cat-stir">
                      <PixelLuna mood={awake ? 'awake' : 'sleeping'} />
                    </g>
                  </g>
                </g>
              </svg>

              {phase === PHASE.INTRO && (
                <div
                  className="pointer-events-none absolute left-[62%] top-[58%] font-serif italic text-gold-light/85"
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

              {waking && (
                <span className="speech-bubble speech-pop pointer-events-none absolute left-[9%] top-[59%]">
                  mrrp?
                </span>
              )}
            </div>

            {/* carved table and castle lantern to the right of the window */}
            <RoomTable on={lampOn} onToggle={() => setLampOn((value) => !value)} />
          </div>
        </div>

        <footer className="relative z-10 flex shrink-0 items-center justify-center gap-3 text-[9px] uppercase tracking-[0.22em] text-mist/50 sm:justify-between sm:text-[10px]">
          <span className="hidden sm:inline">The Night Keep · Lahore</span>
          <span className="hidden md:inline">Drag the curtains · hover makes them bend</span>
          <span className="whitespace-nowrap">Tap the window · light the lantern</span>
        </footer>
      </div>
    </div>
  )
}

export default RoomScene
