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
 * The editorial introduction to the portfolio. It no longer sits on the room
 * landing (that stage belongs to the playable objects); it is the first thing
 * the visitor sees after Luna breaks the castle and the meltdown lands them on
 * the real site.
 */
const IntroHero = () => {
  const { catName } = useCat()

  return (
    <section id="intro" className="relative isolate overflow-hidden border-b border-white/[0.06]">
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

      <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-14 sm:px-8 sm:pt-20 lg:pb-20">
        <div className="grid gap-12 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-16">
          <div className="reveal-up">
            <p className="inline-flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full rounded-full bg-gold/60 opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
              </span>
              Open for work
              <span className="h-px w-7 bg-gold/45" aria-hidden="true" />
              {PROFILE.location}
            </p>

            <h1 className="mt-5 text-balance font-serif text-[3.3rem] leading-[0.92] tracking-[-0.02em] text-parchment sm:text-7xl lg:text-[5.6rem]">
              {PROFILE.firstName} <span className="block italic text-gold-light sm:inline">
                {PROFILE.lastName}
              </span>
            </h1>

            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-mist/70">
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

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-5 border-t border-white/[0.07] pt-6">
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
            style={{ animationDelay: '0.12s' }}
          >
            <div
              className="absolute -inset-4 rounded-[2.2rem] border border-gold/12"
              aria-hidden="true"
            />
            <div
              className="absolute -inset-8 -z-10 rounded-full bg-[radial-gradient(circle,rgba(200,169,106,0.14),transparent_66%)]"
              aria-hidden="true"
            />
            <div className="relative overflow-hidden rounded-[1.7rem] border border-gold/30 bg-ink-card/95 shadow-[0_45px_110px_-45px_rgba(0,0,0,0.95)]">
              <div className="relative flex h-72 items-end justify-center overflow-hidden bg-[radial-gradient(ellipse_72%_82%_at_50%_18%,rgba(120,150,205,0.28),transparent_70%),radial-gradient(ellipse_60%_50%_at_80%_96%,rgba(200,169,106,0.12),transparent_72%)] px-8 pb-6">
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-3 rounded-[1.2rem] border border-gold/15"
                  aria-hidden="true"
                />
                <span className="pointer-events-none absolute left-6 top-5 text-[9px] font-semibold uppercase tracking-[0.28em] text-gold/75">
                  The studio guardian
                </span>
                <span className="pointer-events-none absolute right-6 top-5 font-mono text-[9px] uppercase tracking-[0.2em] text-mist/50">
                  Nº 01
                </span>
                <GingerCat mood="awake" className="badge-luna relative w-full max-w-[250px]" />
              </div>
              <div className="border-t border-gold/15 bg-ink/45 px-6 py-5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-serif text-2xl leading-tight text-parchment">
                    {catName}, <span className="italic text-gold-light">studio cat</span>
                  </p>
                  <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-mist/55">
                    On duty
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-mist">
                  She guards the castle and the inbox. Feed her a treat while you browse the work.
                </p>
              </div>
            </div>
            <span className="absolute -right-3 -top-3 inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-ink px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-gold-light shadow-lg">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              Open for work
            </span>
          </div>
        </div>

        <div className="reveal-up mt-14 grid gap-4 border-t border-white/[0.07] pt-7 sm:grid-cols-3 sm:gap-8">
          {HIGHLIGHTS.map((item, index) => (
            <div key={item.label} className="flex items-start gap-3.5">
              <span
                className="mt-0.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-gold/70"
                aria-hidden="true"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-parchment/85">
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
