import { useEffect, useRef, useState } from 'react'
import { useCat } from '../../context/CatContext'
import Button from '../common/Button'
import GingerCat from '../experience/GingerCat'

const CatGuide = () => {
  const { catName } = useCat()
  const [petted, setPetted] = useState(false)
  const timerRef = useRef(0)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const handlePet = () => {
    setPetted(true)
    clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setPetted(false), 1400)
  }

  return (
    <section
      aria-label="Follow the cat to the contact section"
      className="castle-section relative overflow-hidden border-y border-gold/10 bg-ink-soft"
    >
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 40% 130% at 18% 50%, rgba(200, 169, 106, 0.1), transparent 70%), radial-gradient(ellipse 36% 120% at 86% 50%, rgba(110, 138, 190, 0.1), transparent 70%)',
        }}
      />

      <div className="reveal-up relative z-10 mx-auto flex max-w-6xl flex-col items-center gap-7 px-5 py-10 sm:flex-row sm:justify-between sm:px-8">
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:gap-7 sm:text-left">
          <button
            type="button"
            onClick={handlePet}
            aria-label={`Pet ${catName}`}
            className="group relative flex h-24 w-32 shrink-0 items-end justify-center overflow-hidden rounded-2xl border border-gold/25 bg-ink/75 p-2 shadow-[inset_0_2px_14px_rgba(0,0,0,0.6)] transition-colors hover:border-gold/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 sm:h-28 sm:w-36"
          >
            <span className="pointer-events-none absolute inset-x-3 top-2 h-px bg-gold/15" aria-hidden="true" />
            <GingerCat
              mood={petted ? 'eating' : 'awake'}
              lookAtPointer={!petted}
              className="badge-luna h-full w-auto max-w-full transition-transform duration-300 group-hover:scale-105"
            />
          </button>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">
              The Castle Guardian · Ready when you are
            </p>
            <p className="mt-1.5 font-serif text-2xl leading-tight text-parchment sm:text-3xl">
              Have a role or project in mind? <span className="italic text-gold-light">Let&apos;s talk.</span>
            </p>
            <p className="mt-1.5 text-sm text-mist">
              {petted
                ? `${catName} purrs in approval — drop your note below.`
                : `Send a message and ${catName} will make sure it reaches me.`}
            </p>
          </div>
        </div>

        <Button as="a" href="#contact" className="group shrink-0">
          Contact me
          <span className="inline-block transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden="true">
            ↓
          </span>
        </Button>
      </div>
    </section>
  )
}

export default CatGuide
