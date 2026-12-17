/**
 * Cloudinary delivery helpers. Any Cloudinary URL gets automatic format/quality
 * and a sensible width cap so the gallery stays fast; other URLs pass through.
 */
export const optimizeCloudinary = (url, width = 1200) => {
  if (typeof url !== 'string') return url
  const trimmed = url.trim()
  if (!trimmed) return trimmed
  const match = trimmed.match(
    /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i,
  )
  if (!match) return trimmed
  const [, base, rest] = match
  const first = rest.split('/')[0] ?? ''
  // Respect a transformation the owner already placed in the URL.
  if (first.includes('_') && !/^v\d+$/i.test(first)) return trimmed
  return `${base}f_auto,q_auto,w_${width},c_limit/${rest}`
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
