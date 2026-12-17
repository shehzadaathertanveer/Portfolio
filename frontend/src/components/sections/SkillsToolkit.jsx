import Button from '../common/Button'

const SKILL_GROUPS = [
  {
    title: 'Frontend',
    kicker: 'Interfaces that feel alive',
    skills: [
      { name: 'React', level: 90 },
      { name: 'JavaScript (ES2022+)', level: 88 },
      { name: 'Tailwind CSS v4', level: 90 },
      { name: 'HTML5 & modern CSS', level: 92 },
      { name: 'Canvas, SVG & motion', level: 80 },
    ],
  },
  {
    title: 'Backend',
    kicker: 'APIs that stay dependable',
    skills: [
      { name: 'Node.js & Express', level: 84 },
      { name: 'MongoDB & Mongoose', level: 82 },
      { name: 'REST API design', level: 86 },
      { name: 'JWT auth & access control', level: 80 },
      { name: 'Validation & error handling', level: 83 },
    ],
  },
  {
    title: 'Workflow',
    kicker: 'Craft beyond the code',
    skills: [
      { name: 'Git & GitHub', level: 88 },
      { name: 'Responsive & mobile-first UI', level: 90 },
      { name: 'Accessibility basics', level: 82 },
      { name: 'Performance profiling', level: 78 },
      { name: 'Figma & design handoff', level: 76 },
    ],
  },
]

const SERVICES = [
  {
    title: 'MERN web applications',
    copy: 'Full-stack apps with a React front end, Express API, MongoDB models and secure auth — built to be used, not just demoed.',
  },
  {
    title: 'Portfolio & landing experiences',
    copy: 'Editorial, fast-loading sites with a clear story, sharp typography and memorable details that make visitors stay.',
  },
  {
    title: 'UI engineering & polish',
    copy: 'Taking an existing product from “it works” to “it feels great”: responsive layout, states, motion, accessibility and speed.',
  },
  {
    title: 'APIs & studio dashboards',
    copy: 'Clean REST endpoints, admin panels, contact/analytics tooling and the small internal systems that keep a project running.',
  },
]

const PROCESS = [
  {
    step: '01',
    title: 'Listen & plan',
    copy: 'We agree on the goal, audience and scope before touching code. Small questions early save big changes later.',
  },
  {
    step: '02',
    title: 'Shape the flow',
    copy: 'Structure, content and visual direction come together in a simple, testable outline of every screen.',
  },
  {
    step: '03',
    title: 'Build in the open',
    copy: 'Clean components, real data from day one, and steady progress you can see and react to as it grows.',
  },
  {
    step: '04',
    title: 'Test & ship',
    copy: 'Responsive checks, accessibility, performance passes and end-to-end flows — then launch and stay close for fixes.',
  },
]

/**
 * Skills, services and working process — the practical half of the story.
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
          Toolkit &amp; Services
          <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
        </p>
        <h2 className="mt-4 font-serif text-4xl leading-[1.02] text-parchment sm:text-5xl">
          Full-stack range, <span className="italic text-gold-light">front-end</span> obsession.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-mist sm:text-[15px]">
          One person who can take an idea from a rough sketch to a deployed product — and enjoy
          every layer in between.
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
                  {group.title}
                </p>
                <h3 className="mt-1.5 font-serif text-2xl leading-tight text-parchment">
                  {group.kicker}
                </h3>
              </div>
              <span className="font-mono text-[11px] tracking-[0.2em] text-mist/45">
                {String(index + 1).padStart(2, '0')}
              </span>
            </div>

            <ul className="mt-6 space-y-4">
              {group.skills.map((skill) => (
                <li key={skill.name}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[13px] font-medium text-parchment/90">{skill.name}</span>
                    <span className="font-mono text-[10px] text-mist/55">{skill.level}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-gold-dark via-gold to-gold-light"
                      style={{ width: `${skill.level}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      {/* services */}
      <div className="mt-20 grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
        <div>
          <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">
            <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
            How I can help
          </p>
          <h3 className="mt-4 font-serif text-3xl leading-[1.06] text-parchment sm:text-4xl">
            Services built around <span className="italic text-gold-light">real outcomes</span>.
          </h3>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-mist">
            Every engagement starts with the same question: what should someone feel or be able to
            do when this is finished? Everything else follows from that.
          </p>
          <div className="mt-7 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-mist/55">
              Good fit for
            </p>
            <ul className="mt-3 grid gap-2 text-[13px] text-parchment/85 sm:grid-cols-2">
              {[
                'Personal portfolio',
                'Startup landing page',
                'Small SaaS dashboard',
                'College / final-year project',
                'Business site refresh',
                'Front-end rescue work',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-gold" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {SERVICES.map((service, index) => (
            <article
              key={service.title}
              className="group relative flex flex-col rounded-2xl border border-white/[0.07] bg-ink/55 p-5 transition-colors hover:border-gold/35 hover:bg-gold/[0.045]"
            >
              <span className="font-mono text-[10px] tracking-[0.22em] text-gold/80">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h4 className="mt-3 font-serif text-2xl leading-tight text-parchment">
                {service.title}
              </h4>
              <p className="mt-2.5 text-[13px] leading-relaxed text-mist">{service.copy}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-light opacity-80 transition-opacity group-hover:opacity-100">
                Discuss a project
                <span aria-hidden="true">→</span>
              </span>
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
              The process
            </p>
            <h3 className="mt-3 font-serif text-3xl text-parchment sm:text-4xl">
              Four steps, <span className="italic text-gold-light">zero mystery</span>.
            </h3>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-mist">
            Clear milestones and steady communication, whether it is a one-week landing page or a
            multi-month application.
          </p>
        </div>

        <ol className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            Have something in mind? <span className="italic text-gold-light">Let&apos;s build it.</span>
          </p>
          <p className="mt-1.5 text-sm text-mist">
            Tell me what you are making — I&apos;ll tell you honestly how I can help.
          </p>
        </div>
        <Button as="a" href="#contact" className="group shrink-0">
          Start a conversation
          <span className="ml-2 inline-block transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true">
            →
          </span>
        </Button>
      </div>
    </div>
  </section>
)

export default SkillsToolkit
