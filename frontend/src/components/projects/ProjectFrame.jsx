import ProjectArtwork from './ProjectArtwork'

const EXTERNAL_PROPS = { target: '_blank', rel: 'noreferrer noopener' }

const ProjectFrame = ({ project, index = 0, onOpen }) => {
  const { title, techStack = [], repoUrl, featured } = project
  const tone = index % 2 === 0 ? 'frame-gold' : 'frame-red'
  const subtitle =
    techStack.length > 0
      ? techStack.slice(0, 2).join(' · ')
      : featured
        ? 'Featured piece'
        : 'Selected work'

  return (
    <article className="gallery-item">
      <div className="relative w-full">
        <svg className="frame-wire" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M50 2 L27 20 M50 2 L73 20"
            fill="none"
            stroke="rgba(200,169,106,0.34)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx="50" cy="2.6" r="1.9" fill="#c8a96a" />
        </svg>

        <button
          type="button"
          className="gallery-frame"
          onClick={(event) => onOpen(project, index, event.currentTarget)}
          aria-haspopup="dialog"
          aria-label={`Step closer to ${title}`}
        >
          <span className={`frame-shell ${tone}`}>
            <span className="frame-mat">
              <span className="frame-art">
                <ProjectArtwork project={project} index={index} />
              </span>
              <span className="frame-hint" aria-hidden="true">
                Step closer
              </span>
            </span>
          </span>
        </button>
      </div>

      <div className="mt-5 flex flex-col items-center gap-1.5 text-center">
        {repoUrl ? (
          <a
            href={repoUrl}
            {...EXTERNAL_PROPS}
            aria-label={`${title} — view source code on GitHub`}
            className="group/plaque inline-flex items-center gap-1.5 rounded-sm font-serif text-xl leading-tight text-parchment transition-colors hover:text-gold-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
          >
            {title}
            <span
              aria-hidden="true"
              className="font-sans text-[11px] text-gold/75 transition-transform duration-300 group-hover/plaque:-translate-y-0.5 group-hover/plaque:translate-x-0.5"
            >
              ↗
            </span>
          </a>
        ) : (
          <span className="font-serif text-xl leading-tight text-parchment">{title}</span>
        )}
        <span className="text-[10px] font-medium uppercase tracking-[0.24em] text-mist/55">
          {subtitle}
        </span>
      </div>
    </article>
  )
}

export default ProjectFrame
