import { PROFILE } from '../../utils/constants'
import Button from '../common/Button'

const QUICK_FACTS = [
  { label: 'Location', value: 'Lahore, PK' },
  { label: 'Education', value: 'BSIT (in progress)' },
  { label: 'Core stack', value: 'MERN' },
  { label: 'Availability', value: 'Open to work' },
]

const STRENGTHS = [
  {
    title: 'Responsive interfaces',
    copy: 'Mobile-first layouts built with modern JavaScript, semantic HTML and CSS — usable from small phones up to wide desktops.',
  },
  {
    title: 'Full-stack features',
    copy: 'REST APIs, MongoDB models, authentication, validation and admin dashboards that connect cleanly to the front end.',
  },
  {
    title: 'Dependable forms & data',
    copy: 'Contact flows, file-free inputs and API requests with clear loading, success and error states that actually reach their destination.',
  },
  {
    title: 'Performance & accessibility',
    copy: 'Fast-loading pages, keyboard-friendly controls, visible focus states and reduced-motion support as part of the build.',
  },
]

const ROLES = ['Front-end Developer', 'Full-stack Developer (MERN)', 'Freelance Web Developer']

/**
 * About section — a straightforward, hiring-focused summary of who Shehzada
 * is, what he builds and what kind of work he is looking for.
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
      <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <div className="reveal-up">
          <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">
            <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
            About
          </p>
          <h2 className="mt-4 text-balance font-serif text-4xl leading-[1.04] text-parchment sm:text-5xl">
            Clean interfaces, <span className="italic text-gold-light">reliable back ends</span>.
          </h2>

          <div className="mt-6 space-y-4 text-sm leading-relaxed text-mist sm:text-[15px]">
            <p>
              I&apos;m <strong className="font-semibold text-parchment">{PROFILE.name}</strong>, a web
              developer and {PROFILE.education} based in {PROFILE.location}. I build responsive
              responsive front-end interfaces and complete web applications with Node.js, Express
              and MongoDB.
            </p>
            <p>
              My work focuses on the details that make a product dependable: clear layouts that
              work on every screen, fast-loading pages, accessible controls, validated forms and
              APIs with consistent responses and sensible error handling.
            </p>
            <p>
              I&apos;m currently open to internships, junior front-end or full-stack roles, and
              freelance projects — from business sites and portfolios to admin dashboards and
              custom web applications.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button as="a" href="#projects" className="group">
              View projects
              <span
                className="ml-1 inline-block transition-transform duration-300 group-hover:translate-x-0.5"
                aria-hidden="true"
              >
                →
              </span>
            </Button>
            <Button as="a" href="#contact" variant="outline">
              Contact me
            </Button>
          </div>
        </div>

        <aside className="reveal-up lg:pt-6" style={{ animationDelay: '0.1s' }}>
          <div className="rounded-3xl border border-gold/20 bg-ink-card/75 p-6 shadow-[0_40px_90px_-48px_rgba(0,0,0,0.95)] sm:p-7">
            <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-gold">
                  Profile
                </p>
                <p className="mt-1 font-serif text-2xl text-parchment">
                  {PROFILE.firstName} <span className="italic text-gold-light">{PROFILE.lastName}</span>
                </p>
                <p className="mt-1 text-xs text-mist">
                  {PROFILE.role} · {PROFILE.education}
                </p>
              </div>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-gold/30 bg-gradient-to-br from-gold/25 to-gold/[0.04] font-serif text-xl text-gold-light">
                SA
              </span>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-3">
              {QUICK_FACTS.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-4"
                >
                  <dt className="text-[9px] font-semibold uppercase tracking-[0.22em] text-mist/55">
                    {fact.label}
                  </dt>
                  <dd className="mt-1.5 text-[15px] font-medium leading-snug text-parchment">
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 rounded-2xl border border-white/[0.06] bg-ink/55 px-4 py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-mist/55">
                Open to
              </p>
              <ul className="mt-3 space-y-2 text-[13px] text-parchment/85">
                {ROLES.map((role) => (
                  <li key={role} className="flex items-center gap-2.5">
                    <span className="h-px w-4 bg-gold/60" aria-hidden="true" />
                    {role}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {['Internships', 'Freelance', 'Remote-friendly'].map((chip) => (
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

      {/* strengths */}
      <div className="mt-16 border-t border-white/[0.06] pt-10 sm:mt-20">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <h3 className="font-serif text-2xl text-parchment sm:text-3xl">
            What I bring to a <span className="italic text-gold-light">project</span>
          </h3>
          <p className="max-w-md text-sm leading-relaxed text-mist">
            Practical skills for building and improving real web products.
          </p>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STRENGTHS.map((item, index) => (
            <article
              key={item.title}
              className="rounded-2xl border border-white/[0.07] bg-white/[0.022] p-5"
            >
              <span className="font-mono text-[10px] tracking-[0.22em] text-gold/80">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h4 className="mt-2.5 text-sm font-semibold text-parchment">{item.title}</h4>
              <p className="mt-2 text-[12.5px] leading-relaxed text-mist">{item.copy}</p>
            </article>
          ))}
        </div>
      </div>
    </div>
  </section>
)

export default AboutJourney
