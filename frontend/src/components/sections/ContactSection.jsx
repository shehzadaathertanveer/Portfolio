import { useCat } from '../../context/CatContext'
import { useContactForm } from '../../hooks/useContactForm'
import { PROFILE } from '../../utils/constants'
import Button from '../common/Button'

const iconProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'h-4 w-4',
}

const icons = {
  mail: (
    <svg {...iconProps} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  ),
  phone: (
    <svg {...iconProps} aria-hidden="true">
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
    </svg>
  ),
  github: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
      <path d="M12 .5a12 12 0 0 0-3.79 23.4c.6.1.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.3.76-1.6-2.67-.3-5.47-1.34-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.53.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.65.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.6-2.8 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.69.83.58A12 12 0 0 0 12 .5Z" />
    </svg>
  ),
  linkedin: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
      <path d="M4.98 3.5A2.5 2.5 0 1 1 0 3.5a2.5 2.5 0 0 1 4.98 0ZM.24 8.25h4.5V24h-4.5V8.25Zm7.5 0h4.31v2.15h.06c.6-1.13 2.07-2.32 4.26-2.32 4.55 0 5.39 2.99 5.39 6.88V24h-4.5v-7.1c0-1.7-.03-3.88-2.36-3.88-2.37 0-2.73 1.85-2.73 3.76V24h-4.5V8.25Z" />
    </svg>
  ),
}

const hasRealPhone = (phone = '') =>
  phone.trim().length > 0 && !/0{5,}/.test(phone.replace(/\D/g, ''))

const githubHandle = (url = '') => {
  try {
    const segment = new URL(url).pathname.split('/').filter(Boolean).pop()
    return segment ? `@${segment}` : 'GitHub'
  } catch {
    return 'GitHub'
  }
}

const buildContactLinks = (socials, email) => [
  ...(email
    ? [
        {
          label: 'Email',
          value: email,
          href: `mailto:${email}`,
          icon: icons.mail,
        },
      ]
    : []),
  ...(hasRealPhone(socials.phone)
    ? [
        {
          label: 'Phone',
          value: socials.phone,
          href: `tel:${socials.phone.replace(/[^\d+]/g, '')}`,
          icon: icons.phone,
        },
      ]
    : []),
  ...(socials.github
    ? [
        {
          label: 'GitHub',
          value: githubHandle(socials.github),
          href: socials.github,
          icon: icons.github,
          external: true,
        },
      ]
    : []),
  ...(socials.linkedin
    ? [
        {
          label: 'LinkedIn',
          value: 'Shehzada Ather',
          href: socials.linkedin,
          icon: icons.linkedin,
          external: true,
        },
      ]
    : []),
]

const inputId = (name) => `contact-${name}`

const ContactSection = () => {
  const { form, status, handleChange, handleSubmit } = useContactForm()
  const { catName, socials: siteSocials } = useCat()
  const socials = { ...PROFILE, ...siteSocials }
  const contactLinks = buildContactLinks(socials, socials.email)

  return (
    <section id="contact" className="castle-section relative overflow-hidden py-20 sm:py-28">
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 44% 50% at 10% 28%, rgba(200, 169, 106, 0.1), transparent 70%), radial-gradient(ellipse 42% 46% at 92% 78%, rgba(110, 138, 190, 0.1), transparent 70%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          {/* Info column */}
          <div className="reveal-up">
            <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.34em] text-gold">
              <span className="h-px w-8 bg-gold/50" aria-hidden="true" />
              Contact
            </p>
            <h2 className="mt-4 font-serif text-4xl leading-[1.04] text-parchment sm:text-5xl">
              Let&apos;s build something <span className="italic text-gold-light">together</span>.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-mist sm:text-base">
              Have a role, project or question? Send a note below and it lands directly in my
              private inbox — I&apos;ll get back to you.
            </p>

            <div className="castle-panel mt-9 p-5 sm:p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gradient-to-br from-gold/25 to-gold/[0.04] font-serif text-2xl leading-none text-gold-light">
                  SA
                </div>
                <div>
                  <p className="font-semibold tracking-wide text-parchment">{PROFILE.name}</p>
                  <p className="text-sm text-mist">
                    {PROFILE.role} · {PROFILE.education}
                  </p>
                  <p className="mt-0.5 text-xs text-mist/70">{PROFILE.location}</p>
                </div>
              </div>

              <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {contactLinks.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      {...(link.external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
                      className="group/link flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3 transition-colors hover:border-gold/40 hover:bg-gold/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/15 bg-gold/[0.07] text-gold transition-colors group-hover/link:border-gold/40 group-hover/link:text-gold-light">
                        {link.icon}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-mist/65">
                          {link.label}
                        </span>
                        <span className="block truncate text-[13px] font-medium text-parchment/90">
                          {link.value}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Form column */}
          <form
            onSubmit={handleSubmit}
            noValidate={false}
            className="reveal-up castle-panel self-start p-6 sm:p-8"
            style={{ '--reveal-delay': '0.08s' }}
          >
            <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-white/[0.06] pb-5">
              <h3 className="font-serif text-2xl text-parchment">Send a note</h3>
              <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-mist/50">
                Every message reaches me
              </span>
            </div>

            <div className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor={inputId('name')} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mist">
                    Name
                  </label>
                  <input
                    id={inputId('name')}
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={80}
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Your name"
                    className="contact-input"
                  />
                </div>
                <div>
                  <label htmlFor={inputId('email')} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mist">
                    Email
                  </label>
                  <input
                    id={inputId('email')}
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={120}
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className="contact-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={inputId('subject')} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mist">
                  Subject
                </label>
                <input
                  id={inputId('subject')}
                  name="subject"
                  type="text"
                  maxLength={150}
                  value={form.subject}
                  onChange={handleChange}
                  placeholder="Project inquiry"
                  className="contact-input"
                />
              </div>

              <div>
                <label htmlFor={inputId('message')} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mist">
                  Message
                </label>
                <textarea
                  id={inputId('message')}
                  name="message"
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={6}
                  value={form.message}
                  onChange={handleChange}
                  placeholder="Tell me about your idea..."
                  className="contact-input resize-y"
                />
              </div>
            </div>

            {status.success && (
              <p
                role="status"
                className="mt-5 rounded-xl border border-gold/35 bg-gold/[0.08] px-4 py-3 text-sm text-gold-light"
              >
                Message delivered! {catName} will make sure I read it soon.
              </p>
            )}

            {status.error && (
              <p
                role="alert"
                className="mt-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
              >
                {status.error}
              </p>
            )}

            <Button type="submit" disabled={status.submitting} className="mt-6 w-full">
              {status.submitting ? 'Sending...' : 'Send Message'}
            </Button>
            <p className="mt-3.5 text-center text-[11px] tracking-wide text-mist/60">
              Your message goes straight to my private inbox.
            </p>
          </form>
        </div>
      </div>
    </section>
  )
}

export default ContactSection
