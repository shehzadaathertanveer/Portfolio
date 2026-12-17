import { useCat } from '../../context/CatContext'
import { PROFILE } from '../../utils/constants'
import Button from '../common/Button'
import { PixelLunaBadge } from '../experience/PixelLuna'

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
            'radial-gradient(ellipse 52% 60% at 18% 18%, rgba(200,169,106,0.12), transparent 68%), radial-gradient(ellipse 46% 58% at 88% 70%, rgba(110,138,190,0.12), transparent 70%), linear-gradient(180deg, #080d18 0%, #070b14 70%, #070b14 100%)',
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

      <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-16 lg:pb-24">
        <div className="reveal-up">
          <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">
            <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
            {PROFILE.role} · {PROFILE.education}
          </p>
          <h1 className="mt-5 font-serif text-[3.2rem] leading-[0.94] tracking-[-0.015em] text-parchment sm:text-7xl lg:text-[5.2rem]">
            {PROFILE.firstName} <span className="italic text-gold-light">{PROFILE.lastName}</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-mist sm:text-lg">
            {PROFILE.tagline}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button as="a" href="#projects">
              View the work
              <span className="ml-2 inline-block transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true">
                →
              </span>
            </Button>
            <Button as="a" href="#contact" variant="outline">
              Say hello
            </Button>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/[0.07] pt-6">
            {[
              { label: 'Based in', value: PROFILE.location },
              { label: 'Stack', value: 'MERN' },
              { label: 'Studio cat', value: catName },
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

        <div className="reveal-up relative mx-auto w-full max-w-sm" style={{ animationDelay: '0.12s' }}>
          <div className="absolute -inset-4 rounded-[2rem] border border-gold/10" aria-hidden="true" />
          <div className="relative overflow-hidden rounded-[1.6rem] border border-gold/25 bg-ink-card/80 shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9)] backdrop-blur-sm">
            <div className="relative flex h-64 items-end justify-center overflow-hidden bg-[radial-gradient(ellipse_70%_80%_at_50%_20%,rgba(110,138,190,0.22),transparent_70%)] px-6 pb-6">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
              <span className="pointer-events-none absolute left-5 top-5 text-[9px] font-semibold uppercase tracking-[0.28em] text-mist/55">
                The Night Keep
              </span>
              <PixelLunaBadge awake className="badge-luna h-auto w-full max-w-[220px] drop-shadow-[0_16px_24px_rgba(0,0,0,0.55)]" />
            </div>
            <div className="border-t border-white/[0.07] px-6 py-5">
              <p className="font-serif text-2xl leading-tight text-parchment">
                {catName}, <span className="italic text-gold-light">studio cat</span>
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-mist">
                She sleeps on the castle sill, judges your cursor, and leads visitors to the
                contact den. Feed her a treat if she lets you.
              </p>
            </div>
          </div>
          <span className="absolute -right-3 -top-3 rounded-full border border-gold/30 bg-ink px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-gold-light shadow-lg">
            Open for work
          </span>
        </div>
      </div>
    </section>
  )
}

export default IntroHero
