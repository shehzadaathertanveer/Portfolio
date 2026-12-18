import { useState } from 'react'
import { cloudinarySrcSet, optimizeCloudinary } from '../../utils/images'

const PALETTES = [
  { from: '#14263f', to: '#0a1526', accent: '#e9d6ab', glow: 'rgba(126, 160, 220, 0.36)' },
  { from: '#3c151b', to: '#1b0a0d', accent: '#f2d8b2', glow: 'rgba(224, 122, 92, 0.3)' },
  { from: '#13291f', to: '#091712', accent: '#ead7a8', glow: 'rgba(124, 194, 164, 0.26)' },
  { from: '#2a1836', to: '#130b1b', accent: '#efdcc5', glow: 'rgba(184, 134, 224, 0.28)' },
  { from: '#0f262c', to: '#07161a', accent: '#e9d6ab', glow: 'rgba(114, 194, 204, 0.26)' },
  { from: '#2f1c10', to: '#160d08', accent: '#f3deb8', glow: 'rgba(224, 164, 104, 0.3)' },
]

const initialsFor = (title) => {
  const words = (title ?? '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return 'N°'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

/**
 * Project cover: uses imageUrl when present, otherwise a generated editorial poster.
 */
const ProjectArtwork = ({ project, index = 0, priority = false }) => {
  const [failed, setFailed] = useState(false)
  const { title = 'Untitled', techStack = [], imageUrl, featured } = project
  const palette = PALETTES[index % PALETTES.length]
  const number = String(index + 1).padStart(2, '0')

  if (imageUrl && !failed) {
    return (
      <span className="poster-image-wrap">
        <img
          src={optimizeCloudinary(imageUrl, priority ? 1400 : 960)}
          srcSet={cloudinarySrcSet(imageUrl, [480, 720, 960, 1400, 1920])}
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 44vw, 92vw"
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'low' : 'auto'}
          decoding="async"
          className="poster-image"
          onError={() => setFailed(true)}
        />
      </span>
    )
  }

  return (
    <span
      className="poster"
      style={{
        '--poster-from': palette.from,
        '--poster-to': palette.to,
        '--poster-accent': palette.accent,
        '--poster-glow': palette.glow,
      }}
      aria-hidden="true"
    >
      <span className="poster-glow" />
      <span className="poster-grain" />
      <span className="poster-rule" />
      <span className="poster-no">N° {number}</span>
      {featured && <span className="poster-featured">★ Starred</span>}
      <span className="poster-mono">{initialsFor(title)}</span>
      <span className="poster-title">{title}</span>
      {techStack.length > 0 && (
        <span className="poster-stack">{techStack.slice(0, 3).join(' · ')}</span>
      )}
    </span>
  )
}

export default ProjectArtwork
