import { PROFILE } from '../../utils/constants'

const STATS = [
  { value: '06', label: 'Featured builds' },
  { value: '04', label: 'Years learning & shipping' },
  { value: '24h', label: 'Typical reply window' },
  { value: '∞', label: 'Treats the studio cat accepts' },
]

const CURRENTLY = [
  'Finishing my BSIT degree in Lahore',
  'Building full-stack apps with React, Node & MongoDB',
  'Experimenting with canvas, pixel art and playful motion',
  'Open to internships, freelance builds and good problems',
]

const TIMELINE = [
  {
    year: '2022',
    tag: 'Foundations',
    title: 'First lines of code',
    copy: 'Started with HTML and CSS, taking apart pages to understand how layout, type and colour actually work together.',
  },
  {
    year: '2023',
    tag: 'The browser',
    title: 'JavaScript in motion',
    copy: 'Moved from static pages to interactive interfaces — DOM events, fetch, state, and the first small games and tools.',
  },
  {
    year: '2024',
    tag: 'Component craft',
    title: 'React & design systems',
    copy: 'Learned to think in components, props and reusable patterns, pairing clean UI with accessible, responsive structure.',
  },
  {
    year: '2025',
    tag: 'Full-stack',
    title: 'The MERN stack',
    copy: 'Built complete products end to end: Express APIs, MongoDB models, JWT auth, admin dashboards and deployment basics.',
  },
  {
    year: '2026',
    tag: 'Studio',
    title: 'Playful portfolio & experiments',
    copy: 'This castle, its resident cat and the studio behind it — a place to ship polished work and try ideas that feel alive.',
  },
]

const BEYOND = ['Interface design', 'Pixel art', 'Game feel', 'Open source', 'Accessibility', 'Performance', 'Chai & late-night debugging']

/**
 * About + journey section — the story behind the portfolio, the road so far
 * and a few numbers that summarise where I am right now.
 */
const AboutJourney = () => (
  <section id="about" className="relative isolate overflow-hidden border-b border-white/[0.06] py-20 sm:py-24 lg:py-28">
    <div
      className="pointer-events-none absolute inset-0 -z-10"
      aria-hidden="true"
      style={{
        background:
          'radial-gradient(ellipse 44% 46% at 84% 12%, rgba(200, 169, 106, 0.1), transparent 70%), radial-gradient(ellipse 42% 50% at 8% 82%, rgba(110, 138, 190, 0.1), transparent 72%), linear-gradient(180deg, #070b14 0%, #080d19 50%, #070b14 100%)',
      }}
    />

    <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
      <div className="grid gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
        <div className="reveal-up">
          <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">
            <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
            About &amp; Journey
          </p>
          <h2 className="mt-4 font-serif text-4xl leading-[1.02] text-parchment sm:text-5xl lg:text-[3.5rem]">
            Curious by default, <span className="italic text-gold-light">obsessive</span> about craft.
          </h2>

          <div className="mt-6 space-y-4 text-sm leading-relaxed text-mist sm:text-[15px]">
            <p>
              I&apos;m <strong className="font-semibold text-parchment">{PROFILE.name}</strong> — a{' '}
              {PROFILE.education} and web developer based in {PROFILE.location}. I sit
              where thoughtful design meets dependable engineering — building interfaces that feel
              effortless, load fast, and leave a little personality behind.
            </p>
            <p>
              My work lives mostly in the MERN stack: React on the front, Node, Express and MongoDB
              on the back. I care about the whole journey — the first impression, the tiny hover
              state, the empty state when there is no data yet, and the API that quietly keeps it
              all honest.
            </p>
            <p>
              When I&apos;m not studying or shipping a feature, I&apos;m usually pulling apart a
              creative interaction to see how it ticks. That habit is why this site has a castle
              chamber, a cat who refuses to stay asleep, and a studio dashboard behind the curtain.
            </p>
          </div>

          <figure className="mt-8 border-l-2 border-gold/50 pl-5">
            <blockquote className="font-serif text-2xl leading-snug text-parchment/95 sm:text-[1.7rem]">
              &ldquo;Good software should feel obvious to use and impossible to forget.&rdquo;
            </blockquote>
            <figcaption className="mt-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-mist/60">
              Working principle · {PROFILE.location}
            </figcaption>
          </figure>

          <div className="mt-9">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-mist/55">
              Currently
            </p>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {CURRENTLY.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3 text-[13px] leading-snug text-parchment/85"
                >
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold/80" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="reveal-up lg:pt-10" style={{ animationDelay: '0.1s' }}>
          <div className="rounded-3xl border border-gold/20 bg-ink-card/75 p-6 shadow-[0_40px_90px_-48px_rgba(0,0,0,0.95)] sm:p-7">
            <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-gold">
                  At a glance
                </p>
                <p className="mt-1 font-serif text-2xl text-parchment">
                  {PROFILE.firstName} <span className="italic text-gold-light">{PROFILE.lastName}</span>
                </p>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-gold/30 bg-gradient-to-br from-gold/25 to-gold/[0.04] font-serif text-xl text-gold-light">
                SA
              </span>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-3">
              {STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-4"
                >
                  <dt className="sr-only">{stat.label}</dt>
                  <dd className="font-serif text-3xl leading-none text-gold-light">{stat.value}</dd>
                  <dd className="mt-2 text-[11px] leading-snug text-mist">{stat.label}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 rounded-2xl border border-white/[0.06] bg-ink/55 px-4 py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-mist/55">
                Roles I enjoy
              </p>
              <ul className="mt-3 space-y-2 text-[13px] text-parchment/85">
                {['Front-end developer', 'Full-stack MERN builder', 'UI-minded problem solver'].map((role) => (
                  <li key={role} className="flex items-center gap-2.5">
                    <span className="h-px w-4 bg-gold/60" aria-hidden="true" />
                    {role}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {['Lahore, PK', 'Remote friendly', 'Open to work'].map((chip) => (
                <span
                  key={chip}
                  className="rounded-full border border-gold/25 bg-gold/[0.06] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-light"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* timeline */}
      <div className="mt-20 sm:mt-24">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">
              <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
              The road so far
            </p>
            <h3 className="mt-3 font-serif text-3xl text-parchment sm:text-4xl">
              A short <span className="italic text-gold-light">timeline</span>.
            </h3>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-mist">
            Still early in the story — but every step has added a tool, a habit or a scar that shows
            up in the work.
          </p>
        </div>

        <ol className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {TIMELINE.map((item, index) => (
            <li
              key={item.year}
              className="relative flex flex-col rounded-2xl border border-white/[0.07] bg-white/[0.022] p-5 transition-colors hover:border-gold/35 hover:bg-gold/[0.045]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs tracking-[0.18em] text-gold-light">{item.year}</span>
                <span className="h-2 w-2 rounded-full border border-gold/60 bg-ink" aria-hidden="true" />
              </div>
              <span className="mt-2 text-[9px] font-semibold uppercase tracking-[0.24em] text-mist/55">
                {String(index + 1).padStart(2, '0')} · {item.tag}
              </span>
              <h4 className="mt-2 font-serif text-xl leading-tight text-parchment">{item.title}</h4>
              <p className="mt-2 text-[12.5px] leading-relaxed text-mist">{item.copy}</p>
            </li>
          ))}
        </ol>
      </div>

      {/* off the clock */}
      <div className="mt-12 flex flex-col gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-gold">
            Off the clock
          </p>
          <p className="mt-1 text-sm text-mist">
            The side quests that keep the main quest interesting.
          </p>
        </div>
        <ul className="flex flex-wrap gap-2">
          {BEYOND.map((item) => (
            <li
              key={item}
              className="rounded-full border border-white/[0.08] bg-ink/60 px-3 py-1.5 text-[11px] text-parchment/80"
            >
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
)

export default AboutJourney
