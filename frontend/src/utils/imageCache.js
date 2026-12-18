import {
  getProjectImages,
  projectCoverImage,
  projectGalleryImage,
} from './images'

// Module-level cache of in-flight / completed preloads. Images are requested
// with the same srcset + sizes as the real <img> elements, so the browser picks
// the identical optimized URL and serves the <img> from its HTTP/decode cache.
const preloads = new Map()

const specKey = ({ src, srcSet = '', sizes = '' }) => `${src}|${sizes}|${srcSet}`

const waitForIdle = (timeout = 1200) =>
  new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve()
      return
    }
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => resolve(), { timeout })
    } else {
      window.setTimeout(resolve, 160)
    }
  })

/**
 * Warm one image (or responsive image candidate) in the browser cache.
 * Resolves to true when loaded/decoded and false when the URL fails; failures
 * are evicted so a later render can retry normally.
 */
export const preloadImage = ({ src, srcSet, sizes, priority = 'auto' } = {}) => {
  if (typeof window === 'undefined' || typeof src !== 'string' || !src) {
    return Promise.resolve(false)
  }

  const key = specKey({ src, srcSet, sizes })
  const existing = preloads.get(key)
  if (existing) return existing

  const promise = new Promise((resolve) => {
    const img = new window.Image()
    img.decoding = 'async'
    try {
      img.fetchPriority = priority
    } catch {
      // Older browsers ignore fetchPriority.
    }

    const settle = (ok) => {
      if (!ok) preloads.delete(key)
      resolve(ok)
    }

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(
          () => settle(true),
          () => settle(true),
        )
      } else {
        settle(true)
      }
    }
    img.onerror = () => settle(false)

    if (sizes) img.sizes = sizes
    if (srcSet) img.srcset = srcSet
    img.src = src
  })

  preloads.set(key, promise)
  return promise
}

const loadInPool = async (specs, limit, isCancelled) => {
  if (specs.length === 0) return
  let cursor = 0
  const worker = async () => {
    while (!isCancelled()) {
      const index = cursor
      cursor += 1
      if (index >= specs.length) return
      await preloadImage(specs[index])
    }
  }
  const workers = Math.max(1, Math.min(limit, specs.length))
  await Promise.allSettled(Array.from({ length: workers }, worker))
}

const galleryBudget = () => {
  if (typeof navigator === 'undefined') return Infinity
  const connection =
    navigator.connection || navigator.mozConnection || navigator.webkitConnection
  if (!connection) return Infinity
  if (connection.saveData) return 0
  const type = connection.effectiveType || ''
  if (type.includes('2g')) return 0
  if (type === '3g') return 16
  return Infinity
}

/**
 * Background-warm the project wall covers and gallery shots. Covers load first
 * (high priority for the first row), then the remaining gallery images load at
 * low priority while the browser is idle. Returns a cancel function used by
 * effect cleanups so leaving the page stops queued work.
 */
export const warmProjectImages = (projects = []) => {
  if (typeof window === 'undefined' || !Array.isArray(projects) || projects.length === 0) {
    return () => {}
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return () => {}
  }

  let cancelled = false
  const covers = []
  const gallery = []
  const seenCovers = new Set()
  const seenGallery = new Set()

  projects.forEach((project, index) => {
    const images = getProjectImages(project)
    if (images.length === 0) return

    const coverUrl = images[0]
    if (!seenCovers.has(coverUrl)) {
      seenCovers.add(coverUrl)
      const priority = index < 3
      covers.push({
        ...projectCoverImage(coverUrl, { priority }),
        priority: priority ? 'high' : 'auto',
      })
    }

    // Warm every shot (including the cover) at the lightbox slider's size too,
    // because its responsive `sizes` differ from the wall frame.
    for (const url of images) {
      if (seenGallery.has(url)) continue
      seenGallery.add(url)
      gallery.push({
        ...projectGalleryImage(url),
        priority: 'low',
      })
    }
  })

  const budget = galleryBudget()
  const galleryQueue = Number.isFinite(budget) ? gallery.slice(0, budget) : gallery

  const run = async () => {
    await loadInPool(covers, 3, () => cancelled)
    if (cancelled || galleryQueue.length === 0) return
    await waitForIdle()
    if (cancelled) return
    await loadInPool(galleryQueue, 2, () => cancelled)
  }
  run()

  return () => {
    cancelled = true
  }
}
