import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CornerOrnament } from './ProjectFrame'
import ProjectGallery from './ProjectGallery'

const EXTERNAL_PROPS = { target: '_blank', rel: 'noreferrer noopener' }
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Zoomed project view. The frame flies in from the clicked wall frame (FLIP),
 * then behaves as a larger framed piece: the artwork opens the live site and
 * the title below opens the source code.
 */
const ProjectLightbox = ({ project, index = 0, origin, onClose }) => {
  const { title, description, techStack = [], liveUrl, repoUrl, featured } = project
  const primaryUrl = liveUrl || repoUrl
  const tone = index % 2 === 0 ? 'frame-gold' : 'frame-red'
  const number = String(index + 1).padStart(2, '0')

  const dialogRef = useRef(null)
  const frameRef = useRef(null)
  const closeRef = useRef(null)
  const measuredRef = useRef(false)
  const closingRef = useRef(false)
  const reduceRef = useRef(false)
  const [flip, setFlip] = useState(null)
  const [flying, setFlying] = useState(false)
  const [closing, setClosing] = useState(false)

  useLayoutEffect(() => {
    if (measuredRef.current) return
    measuredRef.current = true
    reduceRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const el = frameRef.current
    if (!el || !origin) return
    const target = el.getBoundingClientRect()
    if (!target.width || !target.height) return
    const gx = origin.left + origin.width / 2 - (target.left + target.width / 2)
    const gy = origin.top + origin.height / 2 - (target.top + target.height / 2)
    const gs = origin.width / target.width
    setFlip({
      gx: Math.round(gx * 10) / 10,
      gy: Math.round(gy * 10) / 10,
      gs: Math.round(gs * 1000) / 1000,
    })
    if (!reduceRef.current) setFlying(true)
  }, [origin])

  const closeTimerRef = useRef(0)

  useEffect(() => () => clearTimeout(closeTimerRef.current), [])

  const requestClose = useCallback(() => {
    if (closingRef.current) return
    if (reduceRef.current) {
      onClose()
      return
    }
    closingRef.current = true
    setClosing(true)
    closeTimerRef.current = window.setTimeout(onClose, 400)
  }, [onClose])

  // scroll lock, focus handling and keyboard controls
  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        requestClose()
        return
      }
      if (event.key !== 'Tab') return
      const root = dialogRef.current
      if (!root) return
      const nodes = Array.from(root.querySelectorAll(FOCUSABLE)).filter(
        (node) => node.getClientRects().length > 0,
      )
      if (nodes.length === 0) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      const active = document.activeElement
      if (event.shiftKey) {
        if (active === first || !root.contains(active)) {
          event.preventDefault()
          last.focus()
        }
      } else if (active === last || !root.contains(active)) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus({ preventScroll: true })
    }
  }, [requestClose])

  const handleFrameAnimEnd = (event) => {
    if (event.target !== event.currentTarget) return
    if (closingRef.current) {
      clearTimeout(closeTimerRef.current)
      onClose()
    }
  }

  const frameClass = `zoom-frame ${flying && !closing ? 'is-flying' : ''} ${
    closing ? 'is-leaving' : ''
  }`
  const frameStyle = flip
    ? { '--gx': `${flip.gx}px`, '--gy': `${flip.gy}px`, '--gs': flip.gs }
    : undefined

  return (
    <div
      ref={dialogRef}
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      tabIndex={-1}
    >
      <button
        type="button"
        className={`lightbox-backdrop ${closing ? 'is-closing' : ''}`}
        aria-label="Close project"
        tabIndex={-1}
        onClick={requestClose}
      />

      <div className="lightbox-inner">
        <button
          ref={closeRef}
          type="button"
          className="lightbox-close"
          onClick={requestClose}
          aria-label="Close project"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>

        <div ref={frameRef} className={frameClass} style={frameStyle} onAnimationEnd={handleFrameAnimEnd}>
          <span className={`frame-shell royal-frame ${tone}`}>
            <CornerOrnament className="frame-corner frame-corner--tl" />
            <CornerOrnament className="frame-corner frame-corner--tr" />
            <CornerOrnament className="frame-corner frame-corner--bl" />
            <CornerOrnament className="frame-corner frame-corner--br" />
            <span className="frame-mat">
              <span className="frame-art">
                <ProjectGallery project={project} index={index} priority />
                {primaryUrl && (
                  <a
                    href={primaryUrl}
                    {...EXTERNAL_PROPS}
                    className="frame-art-link"
                    aria-label={`${liveUrl ? 'Open the live site for' : 'Open the code for'} ${title}`}
                  />
                )}
              </span>
            </span>
          </span>
        </div>

        <div className={`lightbox-info ${closing ? 'is-closing' : ''}`}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-gold">
            N° {number}
            {featured ? ' · ★ Starred' : ''}
          </p>
          <h3 id="lightbox-title" className="mt-2 font-serif text-3xl leading-tight text-parchment sm:text-4xl">
            {repoUrl ? (
              <a
                href={repoUrl}
                {...EXTERNAL_PROPS}
                className="rounded-sm transition-colors hover:text-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
              >
                {title}
                <span className="ml-2 align-middle font-sans text-sm text-gold/80" aria-hidden="true">
                  ↗
                </span>
              </a>
            ) : (
              title
            )}
          </h3>

          {techStack.length > 0 && (
            <ul className="mt-4 flex flex-wrap justify-center gap-2">
              {techStack.map((tech) => (
                <li
                  key={tech}
                  className="rounded-full border border-gold/20 bg-gold/[0.06] px-3 py-1 text-[11px] font-medium tracking-wide text-gold-light/90"
                >
                  {tech}
                </li>
              ))}
            </ul>
          )}

          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-mist sm:text-[15px]">
            {description}
          </p>

          <p className="mt-6 text-[10px] font-semibold uppercase leading-relaxed tracking-[0.2em] text-mist/55 sm:text-[11px]">
            {primaryUrl
              ? liveUrl
                ? 'Click the frame for the live site'
                : 'Click the frame for the source code'
              : 'Framed piece'}
            {repoUrl ? <span className="text-mist/35"> · </span> : null}
            {repoUrl ? 'click the name for GitHub' : null}
          </p>

          {(liveUrl || repoUrl) && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {liveUrl && (
                <a
                  href={liveUrl}
                  {...EXTERNAL_PROPS}
                  className="inline-flex items-center gap-2 rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-light focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                >
                  Visit live site <span aria-hidden="true">↗</span>
                </a>
              )}
              {repoUrl && (
                <a
                  href={repoUrl}
                  {...EXTERNAL_PROPS}
                  className="inline-flex items-center gap-2 rounded-lg border border-gold/35 px-5 py-2.5 text-sm font-semibold text-parchment transition-colors hover:border-gold hover:text-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
                >
                  View code <span aria-hidden="true">↗</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProjectLightbox
