/**
 * Cloudinary delivery helpers. Any Cloudinary URL gets automatic format and
 * high-quality compression plus a width cap so screenshots stay crisp while
 * the gallery loads fast; other URLs pass through untouched.
 */
const CLOUDINARY_RE = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i

const cloudinaryParts = (url) => {
  if (typeof url !== 'string') return null
  const trimmed = url.trim()
  if (!trimmed) return null
  const match = trimmed.match(CLOUDINARY_RE)
  if (!match) return null
  const [, base, rest] = match
  const first = rest.split('/')[0] ?? ''
  // Respect a transformation the owner already placed in the URL.
  if (first.includes('_') && !/^v\d+$/i.test(first)) return null
  return { base, rest }
}

const QUALITY = 'q_auto:best'

// Shared responsive presets so preloaded images match the exact candidate the
// browser picks for the rendered <img> (no duplicate network requests).
export const PROJECT_COVER_WIDTHS = [480, 720, 960, 1400, 1920]
export const PROJECT_COVER_SIZES = '(min-width: 1024px) 360px, (min-width: 640px) 44vw, 92vw'
export const PROJECT_GALLERY_WIDTHS = [640, 960, 1400, 1920]
export const PROJECT_GALLERY_SIZES = '(min-width: 700px) 640px, 86vw'
export const PROJECT_FULLSCREEN_WIDTHS = [960, 1400, 1920, 2560]

export const optimizeCloudinary = (url, width = 1400) => {
  if (typeof url !== 'string') return url
  const parts = cloudinaryParts(url)
  if (!parts) return url.trim()
  // `f_auto` serves AVIF/WebP when supported and `q_auto:best` keeps UI text
  // and screenshots sharp instead of over-compressing them.
  return `${parts.base}f_auto,${QUALITY},w_${width},c_limit/${parts.rest}`
}

/**
 * Responsive Cloudinary `srcset` for crisp rendering at every density.
 * Returns `undefined` for non-Cloudinary URLs so callers can fall back to `src`.
 */
export const cloudinarySrcSet = (url, widths = [480, 720, 960, 1400, 1920]) => {
  if (!cloudinaryParts(url)) return undefined
  return widths.map((width) => `${optimizeCloudinary(url, width)} ${width}w`).join(', ')
}

/**
 * Cover first, then extra gallery shots, de-duplicated and cleaned up.
 */
export const getProjectImages = (project) => {
  const list = [project?.imageUrl, ...(project?.images ?? [])]
  const seen = new Set()
  const out = []
  for (const raw of list) {
    if (typeof raw !== 'string') continue
    const url = raw.trim()
    if (!url || seen.has(url)) continue
    seen.add(url)
    out.push(url)
  }
  return out
}

export const isCloudinaryUrl = (url) =>
  typeof url === 'string' && /^https?:\/\/res\.cloudinary\.com\//i.test(url.trim())

/**
 * Image attribute presets consumed by both the components and the preloader.
 * Centralising them guarantees the warmed candidate matches the rendered one.
 */
export const projectCoverImage = (url, { priority = false } = {}) => ({
  src: optimizeCloudinary(url, priority ? 1400 : 960),
  srcSet: cloudinarySrcSet(url, PROJECT_COVER_WIDTHS),
  sizes: PROJECT_COVER_SIZES,
})

export const projectGalleryImage = (url) => ({
  src: optimizeCloudinary(url, 960),
  srcSet: cloudinarySrcSet(url, PROJECT_GALLERY_WIDTHS),
  sizes: PROJECT_GALLERY_SIZES,
})

export const projectFullscreenImage = (url) => ({
  src: optimizeCloudinary(url, 1920),
  srcSet: cloudinarySrcSet(url, PROJECT_FULLSCREEN_WIDTHS),
  sizes: '100vw',
})
