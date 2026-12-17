import { useCat } from '../../context/CatContext'
import { PROFILE } from '../../utils/constants'

const YEAR = new Date().getFullYear()

const Footer = ({ onReplay }) => {
  const { socials: siteSocials } = useCat()
  const socials = { ...PROFILE, ...siteSocials }
  const links = [
    ...(socials.github
      ? [{ label: 'GitHub', href: socials.github, external: true }]
      : []),
    ...(socials.linkedin
      ? [{ label: 'LinkedIn', href: socials.linkedin, external: true }]
      : []),
    ...(socials.email
      ? [
          {
            label: 'Email',
            href: `mailto:${socials.email}`,
            external: false,
          },
        ]
      : []),
    ...(socials.phone
      ? [
          {
            label: 'Phone',
            href: `tel:${socials.phone.replace(/[^\d+]/g, '')}`,
            external: false,
          },
        ]
      : []),
  ]

  return (
    <footer className="castle-footer relative border-t border-gold/15 bg-ink">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/45 to-transparent"
        aria-hidden="true"
      />
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-5 py-9 sm:px-8 md:flex-row">
        <p className="text-center font-serif text-lg text-parchment/85 sm:text-left">
          Ac {YEAR} {PROFILE.name}. <span className="text-mist">The Night Keep · Lahore, Pakistan.</span>
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-[11px] font-semibold uppercase tracking-[0.22em]">
          {links.map((social) => (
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
              className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-ink-card/70 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-light transition-colors hover:border-gold hover:bg-gold/[0.1] hover:text-parchment focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
            >
              <span aria-hidden="true">↺</span> Return to Keep
            </button>
          )}
        </div>
      </div>
    </footer>
  )
}

export default Footer
