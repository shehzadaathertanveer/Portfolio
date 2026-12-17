import { useEffect, useRef, useState } from 'react'
import { NAV_LINKS, PROFILE } from '../../utils/constants'

const SECTION_IDS = NAV_LINKS.map((link) => link.href.slice(1))

const Navbar = () => {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const progressRef = useRef(null)

  // Track active section and scroll progress cleanly via rAF.
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`
      }
      setScrolled(scrollTop > 16)

      const line = 140
      let current = ''
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) current = `#${id}`
      }
      if (window.innerHeight + scrollTop >= document.documentElement.scrollHeight - 4) {
        current = NAV_LINKS[NAV_LINKS.length - 1].href
      }
      setActive((prev) => (prev === current ? prev : current))
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  // Close the mobile menu with Escape.
  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <header
      className={`castle-nav sticky top-0 z-40 border-b transition-colors duration-300 backdrop-blur-md ${
        scrolled
          ? 'border-gold/15 bg-ink/88 shadow-[0_12px_32px_-20px_rgba(0,0,0,0.9)]'
          : 'border-white/[0.06] bg-ink/75'
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8 sm:py-4">
        <a
          href="#top"
          className="group inline-flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
        >
          <span
            className="hidden h-2 w-2 rotate-45 border border-gold/80 bg-gold/30 transition-transform duration-300 group-hover:rotate-90 sm:inline-block"
            aria-hidden="true"
          />
          <span className="font-serif text-2xl leading-none text-parchment">
            Shehzada <span className="italic text-gold-light">Ather</span>
          </span>
        </a>

        <ul className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => {
            const isActive = active === link.href
            return (
              <li key={link.href}>
                <a
                  href={link.href}
                  aria-current={isActive ? 'location' : undefined}
                  className={`relative text-[11px] font-semibold uppercase tracking-[0.24em] transition-colors after:absolute after:-bottom-1.5 after:left-0 after:h-px after:bg-gold after:transition-all after:duration-300 hover:text-parchment hover:after:w-full focus-visible:outline-none focus-visible:text-gold-light ${
                    isActive ? 'text-parchment after:w-full' : 'text-mist after:w-0'
                  }`}
                >
                  {link.label}
                </a>
              </li>
            )
          })}
        </ul>

        <div className="hidden items-center gap-3 md:flex">
          <a
            href="#contact"
            className="inline-flex items-center gap-2 rounded-lg border border-gold-light/40 bg-gradient-to-b from-gold-light via-gold to-[#a8864a] px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-ink shadow-[inset_0_1px_0_rgba(255,250,235,0.55),0_12px_28px_-14px_rgba(200,169,106,0.85)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-light focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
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
        <div id="mobile-nav" className="border-t border-white/[0.06] bg-ink/95 px-5 pb-4 pt-2 md:hidden">
          <ul className="space-y-1">
            {NAV_LINKS.map((link) => {
              const isActive = active === link.href
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive ? 'location' : undefined}
                    className={`block rounded-lg px-3 py-2.5 text-[12px] font-semibold uppercase tracking-[0.2em] transition-colors hover:bg-gold/[0.06] hover:text-gold-light ${
                      isActive ? 'bg-gold/[0.06] text-gold-light' : 'text-mist'
                    }`}
                  >
                    {link.label}
                  </a>
                </li>
              )
            })}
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

      <div
        ref={progressRef}
        aria-hidden="true"
        className="pointer-events-none h-px w-full origin-left bg-gradient-to-r from-gold/60 via-gold-light to-gold/40 will-change-transform"
        style={{ transform: 'scaleX(0)' }}
      />
      <span className="sr-only">{PROFILE.name} — {PROFILE.role}</span>
    </header>
  )
}

export default Navbar
