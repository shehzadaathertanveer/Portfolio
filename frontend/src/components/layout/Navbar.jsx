import { useState } from 'react'
import { NAV_LINKS, PROFILE } from '../../utils/constants'

const Navbar = () => {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink/85 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <a
          href="#top"
          className="group inline-flex items-baseline gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
        >
          <span className="font-serif text-2xl leading-none text-parchment">
            Shehzada <span className="italic text-gold-light">Ather</span>
          </span>
          <span className="hidden h-1.5 w-1.5 rounded-full bg-gold transition-colors group-hover:bg-gold-light sm:inline-block" aria-hidden="true" />
        </a>

        <ul className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="relative text-[11px] font-semibold uppercase tracking-[0.24em] text-mist transition-colors after:absolute after:-bottom-1.5 after:left-0 after:h-px after:w-0 after:bg-gold after:transition-all after:duration-300 hover:text-parchment hover:after:w-full focus-visible:outline-none focus-visible:text-gold-light"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 md:flex">
          <a
            href="#contact"
            className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-ink shadow-[0_12px_28px_-14px_rgba(200,169,106,0.8)] transition-colors hover:bg-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-light focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            Hire Me
          </a>
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gold/20 text-parchment transition-colors hover:border-gold/50 md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label="Toggle navigation menu"
          aria-expanded={open}
          aria-controls="mobile-nav"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
            {open ? (
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </nav>

      {open && (
        <div id="mobile-nav" className="border-t border-white/[0.06] px-5 pb-4 pt-2 md:hidden">
          <ul className="space-y-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-[12px] font-semibold uppercase tracking-[0.2em] text-mist transition-colors hover:bg-gold/[0.06] hover:text-gold-light"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li className="pt-1">
              <a
                href="#contact"
                onClick={() => setOpen(false)}
                className="block rounded-lg bg-gold px-3 py-2.5 text-center text-[12px] font-bold uppercase tracking-[0.2em] text-ink"
              >
                Hire Me
              </a>
            </li>
          </ul>
        </div>
      )}

      <span className="sr-only">{PROFILE.name} — {PROFILE.role}</span>
    </header>
  )
}

export default Navbar
