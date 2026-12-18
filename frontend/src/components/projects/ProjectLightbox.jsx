import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { preloadImage } from '../../utils/imageCache'
import { getProjectImages, projectFullscreenImage } from '../../utils/images'
import { CornerOrnament } from './ProjectFrame'
import ProjectGallery from './ProjectGallery'

const EXTERNAL_PROPS = { target: '_blank', rel: 'noreferrer noopener' }
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * True full-screen image viewer opened by clicking a project photo. The whole
 * viewport is the image; arrows / swipe-friendly buttons step through the
 * gallery, Escape or a click anywhere steps back to the framed view.
 */
const ProjectFullscreen = ({ images, index, title, onIndexChange, onClose }) => {
  const closeRef = useRef(null)
  const previouslyFocusedRef = useRef(null)
  const count = images.length
  const active = Math.min(Math.max(index, 0), Math.max(count - 1, 0))

  const go = useCallback(
    (delta) => {
      if (count < 2) return
      onIndexChange((active + delta + count) % count)
    },
    [active, count, onIndexChange],
  )

  useEffect(() => {
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus({ preventScroll: true })
    return () => previouslyFocusedRef.current?.focus?.({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        go(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        go(1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [go])

  // Warm the neighbouring full-screen shots while one is on screen so stepping
  // through the fullscreen viewer is instant.
  useEffect(() => {
    if (count < 2) return
    const next = images[(active + 1) % count]
    const prev = images[(active - 1 + count) % count]
    for (const url of [next, prev]) {
      preloadImage({ ...projectFullscreenImage(url), priority: 'low' })
    }
  }, [active, count, images])

  if (count === 0) return null

  const src = images[active]

  return (
    <div
      className="project-fullscreen"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — full screen image`}
    >
      <button
        type="button"
        className="project-fullscreen-backdrop"
        aria-label="Exit full screen"
        onClick={onClose}
      />

      <div className="project-fullscreen-stage">
        <img
          key={src}
          {...projectFullscreenImage(src)}
          alt={`${title} screenshot ${active + 1}`}
          className="project-fullscreen-image"
          draggable="false"
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
      </div>

      <button
        ref={closeRef}
        type="button"
        className="project-fullscreen-close"
        onClick={onClose}
        aria-label="Exit full screen"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
        </svg>
      </button>

      {count > 1 && (
        <>
          <button
            type="button"
            className="project-fullscreen-nav is-prev"
            aria-label="Previous image"
            onClick={(event) => {
              event.stopPropagation()
              go(-1)
            }}
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            type="button"
            className="project-fullscreen-nav is-next"
            aria-label="Next image"
            onClick={(event) => {
              event.stopPropagation()
              go(1)
            }}
          >
            <span aria-hidden="true">›</span>
          </button>
        </>
      )}

      <span className="project-fullscreen-caption">
        {title}
        {count > 1 ? ` · ${active + 1} / ${count}` : ''}
      </span>
    </div>
  )
}

/**
 * Zoomed project view. The frame flies in from the clicked wall frame (FLIP),
 * then behaves as a larger framed piece: tapping the photo opens the
 * full-screen viewer while the live site and source code are separate,
 * explicit buttons beneath the frame.
 */
const ProjectLightbox = ({ project, index = 0, origin, onClose }) => {
  const { title, description, techStack = [], liveUrl, repoUrl, featured } = project
  const tone = index % 2 === 0 ? 'frame-gold' : 'frame-red'
  const number = String(index + 1).padStart(2, '0')
  const images = useMemo(() => getProjectImages(project), [project])

  const dialogRef = useRef(null)
  const frameRef = useRef(null)
  const closeRef = useRef(null)
  const measuredRef = useRef(false)
  const closingRef = useRef(false)
  const reduceRef = useRef(false)
  const [flip, setFlip] = useState(null)
  const [flying, setFlying] = useState(false)
  const [closing, setClosing] = useState(false)
  const [fullscreen, setFullscreen] = useState(null)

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

  // scroll lock + initial focus handling
  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })

    return () => {
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus({ preventScroll: true })
    }
  }, [])

  // keyboard controls + focus trap (scoped to the full-screen viewer when open)
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (fullscreen !== null) {
          setFullscreen(null)
          return
        }
        requestClose()
        return
      }
      if (event.key !== 'Tab') return
      const scope = fullscreen !== null ? '.project-fullscreen' : null
      const root = scope ? dialogRef.current?.querySelector(scope) : dialogRef.current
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
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [fullscreen, requestClose])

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

  const hasLinks = Boolean(liveUrl || repoUrl)

  // Portal to <body> so the sticky navbar / isolated gallery section can never
  // paint over the modal or its full-screen image viewer.
  return createPortal(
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
                <ProjectGallery
                  project={project}
                  index={index}
                  priority
                  images={images}
                  keysEnabled={fullscreen === null}
                  onExpand={(imageIndex) => setFullscreen(imageIndex)}
                />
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
            {title}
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
            {images.length > 0 ? 'Click the image to view it full screen' : 'Framed piece'}
            {images.length > 0 && hasLinks ? ' · ' : ''}
            {hasLinks ? 'use the buttons below for the live site and source' : ''}
          </p>

          {hasLinks && (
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

      {fullscreen !== null && (
        <ProjectFullscreen
          images={images}
          index={fullscreen}
          title={title}
          onIndexChange={setFullscreen}
          onClose={() => setFullscreen(null)}
        />
      )}
    </div>,
    document.body,
  )
}

export default ProjectLightbox
