import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cloudinarySrcSet, getProjectImages, optimizeCloudinary } from '../../utils/images'
import ProjectArtwork from './ProjectArtwork'

const SWIPE_THRESHOLD = 42

/**
 * Lightbox image slider. The gallery frame on the wall only ever shows the
 * cover image; this slider is what lets a visitor browse the rest of the
 * shots (cover first) with arrows, dots, keyboard arrows or a swipe. Tapping
 * the image itself (or the Full screen hint) opens it full screen instead of
 * navigating away.
 */
const ProjectGallery = ({
  project,
  index = 0,
  priority = false,
  onExpand,
  keysEnabled = true,
  images: imagesProp,
}) => {
  const images = useMemo(
    () => imagesProp ?? getProjectImages(project),
    [imagesProp, project],
  )
  const [current, setCurrent] = useState(0)
  const count = images.length
  const active = count > 0 ? Math.min(current, count - 1) : 0
  const suppressClickRef = useRef(false)
  const suppressTimerRef = useRef(0)

  const go = useCallback(
    (delta) => {
      if (count < 2) return
      setCurrent((value) => (value + delta + count) % count)
    },
    [count],
  )

  useEffect(
    () => () => {
      clearTimeout(suppressTimerRef.current)
    },
    [],
  )

  useEffect(() => {
    if (count < 2 || !keysEnabled) return undefined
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
  }, [count, go, keysEnabled])

  if (count === 0) {
    return <ProjectArtwork project={project} index={index} priority={priority} />
  }

  const stop = (event) => {
    event.preventDefault()
    event.stopPropagation()
  }

  const armNativeDrag = (event) => {
    event.preventDefault()
  }

  return (
    <span
      className="project-gallery"
      data-gallery-count={count}
      onPointerDown={(event) => {
        suppressClickRef.current = false
        if (count < 2) return
        event.currentTarget.dataset.swipeX = String(event.clientX)
      }}
      onPointerUp={(event) => {
        if (count < 2) return
        const start = Number(event.currentTarget.dataset.swipeX)
        if (!Number.isFinite(start)) return
        delete event.currentTarget.dataset.swipeX
        const delta = event.clientX - start
        if (Math.abs(delta) > SWIPE_THRESHOLD) {
          suppressClickRef.current = true
          clearTimeout(suppressTimerRef.current)
          suppressTimerRef.current = window.setTimeout(() => {
            suppressClickRef.current = false
          }, 80)
          go(delta < 0 ? 1 : -1)
        }
      }}
    >
      <span className="project-gallery-track" style={{ '--gallery-index': active }}>
        {images.map((src, i) => (
          <span
            key={src}
            className={`project-gallery-slide ${i === active ? 'is-active' : ''}`}
            aria-hidden={i !== active}
          >
            <img
              src={optimizeCloudinary(src, 960)}
              srcSet={cloudinarySrcSet(src, [640, 960, 1400, 1920])}
              sizes="(min-width: 700px) 640px, 86vw"
              alt=""
              loading={i === 0 || i === active ? 'eager' : 'lazy'}
              fetchPriority={i === active ? 'high' : 'auto'}
              decoding="async"
              draggable="false"
              onDragStart={armNativeDrag}
              className="project-gallery-image"
            />
          </span>
        ))}
      </span>

      {onExpand && (
        <button
          type="button"
          className="project-gallery-expand"
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            if (suppressClickRef.current) return
            onExpand(active)
          }}
          aria-label="View this image full screen"
          title="View full screen"
        >
          <span className="project-gallery-expand-hint" aria-hidden="true">
            ⤢ Full screen
          </span>
        </button>
      )}

      {count > 1 && (
        <>
          <span className="project-gallery-count" aria-hidden="true">
            {String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
          <button
            type="button"
            className="project-gallery-nav is-prev"
            aria-label="Previous image"
            onClick={(event) => {
              stop(event)
              go(-1)
            }}
          >
            <span aria-hidden="true">‹</span>
          </button>
          <button
            type="button"
            className="project-gallery-nav is-next"
            aria-label="Next image"
            onClick={(event) => {
              stop(event)
              go(1)
            }}
          >
            <span aria-hidden="true">›</span>
          </button>
          <span className="project-gallery-dots" role="tablist" aria-label="Project images">
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Show image ${i + 1} of ${count}`}
                className={`project-gallery-dot ${i === active ? 'is-active' : ''}`}
                onClick={(event) => {
                  stop(event)
                  setCurrent(i)
                }}
              />
            ))}
          </span>
        </>
      )}
    </span>
  )
}

export default ProjectGallery
