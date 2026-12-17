import { PROFILE } from '../../utils/constants'

const YEAR = new Date().getFullYear()

const socials = [
  { label: 'GitHub', href: PROFILE.github, external: true },
  { label: 'LinkedIn', href: PROFILE.linkedin, external: true },
  { label: 'Email', href: `mailto:${PROFILE.email}`, external: false },
]

const Footer = ({ onReplay }) => (
  <footer className="border-t border-white/[0.06] bg-ink">
    <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-5 py-9 sm:px-8 md:flex-row">
      <p className="text-center font-serif text-lg text-parchment/80 sm:text-left">
        © {YEAR} {PROFILE.name}. <span className="text-mist">Built with React, Node.js, Express &amp; MongoDB.</span>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[11px] font-semibold uppercase tracking-[0.22em]">
        {socials.map((social) => (
          <a
            key={social.label}
            href={social.href}
            {...(social.external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
            className="text-mist transition-colors hover:text-gold-light focus-visible:outline-none focus-visible:text-gold-light"
          >
            {social.label}
          </a>
        ))}
        {onReplay && (
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-2 rounded-full border border-gold/25 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-parchment/85 transition-colors hover:border-gold hover:bg-gold/[0.06] hover:text-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
          >
            <span aria-hidden="true">↻</span> Replay intro
          </button>
        )}
      </div>
    </div>
  </footer>
)

export default Footer
