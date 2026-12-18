import ProjectArtwork from './ProjectArtwork'

const EXTERNAL_PROPS = { target: '_blank', rel: 'noreferrer noopener' }

export const CornerOrnament = ({ className }) => (
  <svg className={className} viewBox="0 0 36 36" aria-hidden="true" focusable="false">
    <path
      d="M2 34 V11 C2 6 6 2 11 2 H34"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M7 34 V14 C7 10 10 7 14 7 H34"
      fill="none"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeLinecap="round"
      opacity="0.65"
    />
    <path
      d="M13 24 C15 18 19 14 24 13 M13 24 C18 25 22 23 24 19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      opacity="0.8"
    />
    <circle cx="13" cy="24" r="1.6" fill="currentColor" />
    <circle cx="24" cy="13" r="1.6" fill="currentColor" />
  </svg>
)

const ProjectFrame = ({ project, index = 0, onOpen }) => {
  const { title, techStack = [], liveUrl, repoUrl, featured } = project
  const tone = index % 2 === 0 ? 'frame-gold' : 'frame-red'
  const subtitle =
    techStack.length > 0
      ? techStack.slice(0, 2).join(' · ')
      : featured
        ? 'Starred piece'
        : 'Selected work'

  return (
    <article
      className="reveal-up gallery-item"
      style={{ '--reveal-delay': `${(index % 3) * 0.07}s` }}
    >
      <div className="relative w-full">
        <svg className="frame-wire" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M50 2 L27 20 M50 2 L73 20"
            fill="none"
            stroke="rgba(200,169,106,0.4)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx="50" cy="2.6" r="2.2" fill="#c8a96a" />
        </svg>

        <button
          type="button"
          className="gallery-frame"
          onClick={(event) => onOpen(project, index, event.currentTarget)}
          aria-haspopup="dialog"
          aria-label={`Step closer to ${title}`}
        >
          <span className={`frame-shell royal-frame ${tone}`}>
            <CornerOrnament className="frame-corner frame-corner--tl" />
            <CornerOrnament className="frame-corner frame-corner--tr" />
            <CornerOrnament className="frame-corner frame-corner--bl" />
            <CornerOrnament className="frame-corner frame-corner--br" />
            <span className="frame-mat">
              <span className="frame-art">
                <ProjectArtwork project={project} index={index} priority={index < 3} />
              </span>
              <span className="frame-hint" aria-hidden="true">
                View piece
              </span>
            </span>
          </span>
        </button>
      </div>

      <div className="frame-plaque">
        <span className="frame-plaque-title">
          {featured && (
            <span className="frame-star" title="Starred project" aria-label="Starred project">
              ★
            </span>
          )}
          {title}
        </span>
        <span className="frame-plaque-sub">{subtitle}</span>
        {(liveUrl || repoUrl) && (
          <span className="frame-plaque-links">
            {liveUrl && (
              <a href={liveUrl} {...EXTERNAL_PROPS} aria-label={`${title} — open the live site`}>
                Live site <span aria-hidden="true">↗</span>
              </a>
            )}
            {repoUrl && (
              <a href={repoUrl} {...EXTERNAL_PROPS} aria-label={`${title} — view source code`}>
                Source <span aria-hidden="true">↗</span>
              </a>
            )}
          </span>
        )}
      </div>
    </article>
  )
}

export default ProjectFrame
