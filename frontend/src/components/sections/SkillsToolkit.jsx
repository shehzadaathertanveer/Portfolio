import Button from '../common/Button'

const SKILL_GROUPS = [
  {
    title: 'Frontend',
    summary: 'Building responsive, accessible interfaces.',
    skills: [
      'React',
      'JavaScript (ES6+)',
      'HTML5',
      'CSS3',
      'Tailwind CSS',
      'Responsive design',
      'Canvas & SVG',
    ],
  },
  {
    title: 'Backend',
    summary: 'APIs, data models and authentication.',
    skills: [
      'Node.js',
      'Express.js',
      'MongoDB',
      'Mongoose',
      'REST APIs',
      'JWT authentication',
      'Input validation',
      'Error handling',
    ],
  },
  {
    title: 'Tools & workflow',
    summary: 'How the work gets built, tested and shipped.',
    skills: [
      'Git',
      'GitHub',
      'Vite',
      'Browser DevTools',
      'Debugging',
      'Performance checks',
      'Accessibility',
      'Responsive testing',
    ],
  },
]

const SERVICES = [
  {
    title: 'Full-stack web applications',
    copy: 'Complete full-stack applications with a modern JavaScript front end, REST API, database models, authentication and an admin area where needed.',
  },
  {
    title: 'Front-end development',
    copy: 'Responsive interfaces built with reusable components, clean layout structure, clear UI states and accessible controls.',
  },
  {
    title: 'Landing pages & portfolio sites',
    copy: 'Fast, mobile-friendly marketing and personal sites with clear structure, strong typography and a working contact flow.',
  },
  {
    title: 'Fixes & improvements',
    copy: 'Responsive layout fixes, UI polish, API integration and performance cleanup for an existing site or web application.',
  },
]

const PROCESS = [
  {
    step: '01',
    title: 'Scope',
    copy: 'We agree on the goal, pages, features and timeline before any code is written.',
  },
  {
    step: '02',
    title: 'Plan',
    copy: 'I map out the page structure, data and components so the build stays focused.',
  },
  {
    step: '03',
    title: 'Build',
    copy: 'Work moves in small, visible milestones so you can review and give feedback early.',
  },
  {
    step: '04',
    title: 'Review & launch',
    copy: 'I test responsive layouts and core flows, fix issues and hand over the finished site.',
  },
]

/**
 * Skills, services and working process — the practical, hiring-focused side
 * of the portfolio.
 */
const SkillsToolkit = () => (
  <section id="skills" className="relative isolate overflow-hidden border-y border-gold/10 bg-ink-soft py-20 sm:py-24 lg:py-28">
    <div
      className="pointer-events-none absolute inset-0 -z-10"
      aria-hidden="true"
      style={{
        background:
          'radial-gradient(ellipse 42% 52% at 12% 18%, rgba(200, 169, 106, 0.11), transparent 70%), radial-gradient(ellipse 44% 54% at 90% 72%, rgba(110, 138, 190, 0.12), transparent 72%)',
      }}
    />

    <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
      <div className="reveal-up mx-auto max-w-2xl text-center">
        <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">
          <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
          Skills &amp; Services
          <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
        </p>
        <h2 className="mt-4 text-balance font-serif text-4xl leading-[1.04] text-parchment sm:text-5xl">
          The stack I use, and <span className="italic text-gold-light">how I can help</span>.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-mist sm:text-[15px]">
          A focused toolkit for building and improving modern web applications.
        </p>
      </div>

      {/* skill groups */}
      <div className="mt-14 grid gap-5 md:grid-cols-3">
        {SKILL_GROUPS.map((group, index) => (
          <article
            key={group.title}
            className="reveal-up rounded-2xl border border-white/[0.08] bg-ink-card/70 p-6 shadow-[0_34px_80px_-48px_rgba(0,0,0,0.95)]"
            style={{ animationDelay: `${index * 0.07}s` }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-gold">
                  {String(index + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-1.5 font-serif text-2xl leading-tight text-parchment">
                  {group.title}
                </h3>
                <p className="mt-1.5 text-[12.5px] text-mist">{group.summary}</p>
              </div>
            </div>

            <ul className="mt-5 flex flex-wrap gap-2">
              {group.skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-lg border border-white/[0.09] bg-white/[0.03] px-2.5 py-1.5 text-[12px] font-medium text-parchment/85"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      {/* services */}
      <div className="mt-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">
              <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
              Services
            </p>
            <h3 className="mt-3 font-serif text-3xl text-parchment sm:text-4xl">
              Work I can take on.
            </h3>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-mist">
            Clear deliverables, agreed scope and a finished result that works on real devices.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {SERVICES.map((service, index) => (
            <article
              key={service.title}
              className="group relative flex flex-col rounded-2xl border border-white/[0.07] bg-ink/55 p-5 transition-colors hover:border-gold/35 hover:bg-gold/[0.045] sm:p-6"
            >
              <span className="font-mono text-[10px] tracking-[0.22em] text-gold/80">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h4 className="mt-3 font-serif text-2xl leading-tight text-parchment">
                {service.title}
              </h4>
              <p className="mt-2.5 text-[13px] leading-relaxed text-mist">{service.copy}</p>
              <a
                href="#contact"
                className="mt-5 inline-flex items-center gap-2 self-start text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-light transition-colors hover:text-parchment"
              >
                Discuss a project
                <span className="transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true">
                  →
                </span>
              </a>
            </article>
          ))}
        </div>
      </div>

      {/* process */}
      <div className="mt-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">
              <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
              Process
            </p>
            <h3 className="mt-3 font-serif text-3xl text-parchment sm:text-4xl">
              Four clear stages.
            </h3>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-mist">
            The same approach for a small landing page or a larger full-stack build.
          </p>
        </div>

        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS.map((item) => (
            <li
              key={item.step}
              className="relative rounded-2xl border border-white/[0.07] bg-ink-card/60 p-5"
            >
              <span className="font-serif text-4xl leading-none text-gold/35">{item.step}</span>
              <h4 className="mt-4 text-sm font-semibold text-parchment">{item.title}</h4>
              <p className="mt-2 text-[12.5px] leading-relaxed text-mist">{item.copy}</p>
            </li>
          ))}
        </ol>
      </div>

      {/* CTA */}
      <div className="mt-14 flex flex-col items-start justify-between gap-5 rounded-3xl border border-gold/25 bg-gradient-to-br from-gold/[0.12] via-ink-card/80 to-ink-card/60 px-6 py-6 sm:flex-row sm:items-center sm:px-8 sm:py-7">
        <div>
          <p className="font-serif text-2xl leading-tight text-parchment sm:text-3xl">
            Have a project or role in mind? <span className="italic text-gold-light">Let&apos;s talk.</span>
          </p>
          <p className="mt-1.5 text-sm text-mist">
            Send a short note with what you need and I&apos;ll get back to you.
          </p>
        </div>
        <Button as="a" href="#contact" className="group shrink-0">
          Get in touch
          <span
            className="ml-1 inline-block transition-transform duration-300 group-hover:translate-x-0.5"
            aria-hidden="true"
          >
            →
          </span>
        </Button>
      </div>
    </div>
  </section>
)

export default SkillsToolkit
