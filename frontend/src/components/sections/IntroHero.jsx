import { useEffect, useRef, useState } from 'react'
import { useCat } from '../../context/CatContext'
import { PROFILE } from '../../utils/constants'
import Button from '../common/Button'
import GingerCat from '../experience/GingerCat'

const CAPABILITIES = [
  'Full-stack web applications',
  'Responsive, accessible interfaces',
  'REST APIs & admin dashboards',
]

const HIGHLIGHTS = [
  {
    label: 'End-to-end',
    copy: 'From the first interface to the API, database and deployment.',
  },
  {
    label: 'Built to last',
    copy: 'Readable code, clear states, validation and responsive layouts.',
  },
  {
    label: 'Ready to contribute',
    copy: 'Open to internships, freelance work and junior developer roles.',
  },
]

/**
 * Editorial introduction to the portfolio — fluid typography, responsive layout
 * and an interactive castle guardian card where Luna tracks the pointer and
 * reacts when petted.
 */
const IntroHero = () => {
  const { catName } = useCat()
  const [petted, setPetted] = useState(false)
  const timerRef = useRef(0)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const handlePet = () => {
    setPetted(true)
    clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setPetted(false), 1500)
  }

  return (
    <section id="intro" className="castle-section relative isolate overflow-hidden border-b border-white/[0.06]">
      <div
        className="pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 52% 60% at 18% 18%, rgba(200,169,106,0.15), transparent 68%), radial-gradient(ellipse 46% 58% at 88% 70%, rgba(110,138,190,0.15), transparent 70%), linear-gradient(180deg, #080d18 0%, #070b14 70%, #070b14 100%)',
        }}
      />
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-40" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(rgba(200,169,106,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(200,169,106,0.05) 1px, transparent 1px)',
            backgroundSize: '72px 72px',
            maskImage: 'radial-gradient(ellipse 70% 70% at 50% 40%, black, transparent 78%)',
          }}
        />
      </div>
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-gold/45 to-transparent"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:pb-20 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-16">
          <div className="reveal-up">
            <p className="inline-flex flex-wrap items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400/60 opacity-75 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Open for work
              <span className="h-px w-6 bg-gold/45" aria-hidden="true" />
              {PROFILE.location}
            </p>

            <h1 className="mt-5 text-balance font-serif text-[clamp(2.85rem,6.4vw,5.5rem)] leading-[0.94] tracking-[-0.02em] text-parchment">
              {PROFILE.firstName}{' '}
              <span className="block italic text-gold-light sm:inline">{PROFILE.lastName}</span>
            </h1>

            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-mist/75">
              {PROFILE.role} · {PROFILE.education}
            </p>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-mist sm:text-lg">
              {PROFILE.tagline}
            </p>

            <ul className="mt-7 grid gap-2.5 text-sm text-parchment/85 sm:max-w-lg">
              {CAPABILITIES.map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rotate-45 border border-gold/70 bg-gold/30"
                    aria-hidden="true"
                  />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button as="a" href="#projects" className="group">
                View my work
                <span
                  className="ml-1 inline-block transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden="true"
                >
                  →
                </span>
              </Button>
              <Button as="a" href="#contact" variant="outline">
                Start a conversation
              </Button>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-1 gap-4 border-t border-white/[0.07] pt-6 min-[400px]:grid-cols-3 sm:gap-5">
              {[
                { label: 'Based in', value: 'Lahore, PK' },
                { label: 'Focus', value: 'Full-stack web' },
                { label: 'Education', value: 'BSIT (ongoing)' },
              ].map((item) => (
                <div key={item.label}>
                  <dt className="text-[9px] font-semibold uppercase tracking-[0.24em] text-mist/55">
                    {item.label}
                  </dt>
                  <dd className="mt-1.5 text-sm text-parchment/90">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div
            className="reveal-up relative mx-auto w-full max-w-sm"
            style={{ '--reveal-delay': '0.1s' }}
          >
            <div
              className="pointer-events-none absolute -inset-3 rounded-[2.1rem] border border-gold/12 sm:-inset-4"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -inset-8 -z-10 rounded-full bg-[radial-gradient(circle,rgba(200,169,106,0.14),transparent_66%)]"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={handlePet}
              aria-label={`Pet ${catName} the castle guardian`}
              className="castle-panel group relative block w-full overflow-hidden text-left transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
            >
              <div className="relative flex h-64 items-end justify-center overflow-hidden bg-[radial-gradient(ellipse_72%_82%_at_50%_18%,rgba(120,150,205,0.26),transparent_70%),radial-gradient(ellipse_60%_50%_at_80%_96%,rgba(200,169,106,0.12),transparent_72%)] px-8 pb-6 sm:h-72">
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-3 rounded-[1.2rem] border border-gold/15"
                  aria-hidden="true"
                />
                <span className="pointer-events-none absolute left-6 top-5 text-[9px] font-semibold uppercase tracking-[0.28em] text-gold/80">
                  The Castle Guardian
                </span>
                <span className="pointer-events-none absolute right-6 top-5 font-mono text-[9px] uppercase tracking-[0.2em] text-mist/55">
                  Nº 01
                </span>

                {petted && (
                  <span className="speech-bubble speech-pop pointer-events-none absolute right-10 top-14 z-10 text-sm">
                    purr~ ♥
                  </span>
                )}

                <GingerCat
                  mood={petted ? 'eating' : 'awake'}
                  lookAtPointer={!petted}
                  className="badge-luna relative w-full max-w-[240px] transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              <div className="border-t border-gold/15 bg-ink/50 px-6 py-5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-serif text-2xl leading-tight text-parchment">
                    {catName}, <span className="italic text-gold-light">castle guardian</span>
                  </p>
                  <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-gold/75">
                    {petted ? 'Purring ♥' : 'Tap to pet'}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-mist">
                  She guards the castle keep and the inbox. Move your cursor to watch her follow, or feed her a treat below.
                </p>
              </div>
            </button>
          </div>
        </div>

        <div
          className="reveal-up mt-14 grid gap-4 border-t border-white/[0.07] pt-7 sm:grid-cols-3 sm:gap-6"
          style={{ '--reveal-delay': '0.16s' }}
        >
          {HIGHLIGHTS.map((item, index) => (
            <div
              key={item.label}
              className="castle-panel flex items-start gap-3.5 p-4"
            >
              <span
                className="mt-0.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-gold/75"
                aria-hidden="true"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-parchment/90">
                  {item.label}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-mist/85">{item.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default IntroHero
