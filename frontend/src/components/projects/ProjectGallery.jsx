import { useCallback, useEffect, useMemo, useState } from 'react'
import { getProjectImages, optimizeCloudinary } from '../../utils/images'
import ProjectArtwork from './ProjectArtwork'

/**
 * Lightbox image slider. The gallery frame on the wall only ever shows the
 * cover image; this slider is what lets a visitor browse the rest of the
 * shots (cover first) with arrows, dots, keyboard arrows or a swipe.
 */
const ProjectGallery = ({ project, index = 0, priority = false }) => {
  const images = useMemo(() => getProjectImages(project), [project])
  const [current, setCurrent] = useState(0)
  const count = images.length
  const active = count > 0 ? Math.min(current, count - 1) : 0

  const go = useCallback(
    (delta) => {
      if (count < 2) return
      setCurrent((value) => (value + delta + count) % count)
    },
    [count],
  )

  useEffect(() => {
    if (count < 2) return undefined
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
  }, [count, go])

  if (count === 0) {
    return <ProjectArtwork project={project} index={index} priority={priority} />
  }

  const stop = (event) => {
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    <span
      className="project-gallery"
      data-gallery-count={count}
      onPointerDown={(event) => {
        if (count < 2) return
        event.currentTarget.dataset.swipeX = String(event.clientX)
      }}
      onPointerUp={(event) => {
        if (count < 2) return
        const start = Number(event.currentTarget.dataset.swipeX)
        if (!Number.isFinite(start)) return
        delete event.currentTarget.dataset.swipeX
        const delta = event.clientX - start
        if (Math.abs(delta) > 42) go(delta < 0 ? 1 : -1)
      }}
    >
      <span
        className="project-gallery-track"
        style={{ '--gallery-index': active }}
      >
        {images.map((src, i) => (
          <span
            key={src}
            className={`project-gallery-slide ${i === active ? 'is-active' : ''}`}
            aria-hidden={i !== active}
          >
            <img
              src={optimizeCloudinary(src, 1400)}
              alt=""
              loading={priority && i === 0 ? 'eager' : 'lazy'}
              decoding="async"
              draggable="false"
              className="project-gallery-image"
            />
          </span>
        ))}
      </span>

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
