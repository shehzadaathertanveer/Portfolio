import { WORLD_CYCLES } from '../../hooks/useIntroSequence'

const PROJECT_PREVIEWS = [
  { title: 'Portfolio Website', tone: 'blue' },
  { title: 'ShopStack E-Commerce', tone: 'red' },
  { title: 'TaskFlow API', tone: 'green' },
  { title: 'DevConnect', tone: 'violet' },
  { title: 'WeatherLens', tone: 'teal' },
  { title: 'NoteKeeper', tone: 'amber' },
]

const IntroWorld = ({ catName }) => (
  <div className="world-world world-intro">
    <div className="world-nav">
      <span className="world-logo">
        Shehzada <em>Ather</em>.
      </span>
      <span className="world-links">
        <span>Intro</span>
        <span>Projects</span>
        <span>Contact</span>
      </span>
      <span className="world-hire">Hire Me</span>
    </div>
    <div className="world-hero">
      <p className="world-eyebrow">Web Developer · BSIT Student</p>
      <h2 className="world-title">
        Shehzada <em>Ather</em>
      </h2>
      <p className="world-copy">
        From Lahore, Pakistan — I design and build playful, high-performance web experiences
        that people remember.
      </p>
      <div className="world-actions">
        <span className="world-btn">View the work →</span>
        <span className="world-btn world-btn--ghost">Say hello</span>
      </div>
      <div className="world-facts">
        <span>Lahore, PK</span>
        <span>MERN</span>
        <span>{catName}</span>
      </div>
    </div>
    <div className="world-cat-card">
      <span className="world-cat-label">The studio cat</span>
      <span className="world-cat-name">{catName}</span>
      <span className="world-cat-dots">· · ·</span>
    </div>
  </div>
)

const ProjectsWorld = () => (
  <div className="world-world world-projects">
    <div className="world-bricks" aria-hidden="true" />
    <div className="world-nav">
      <span className="world-logo">
        Shehzada <em>Ather</em>.
      </span>
      <span className="world-links">
        <span>Intro</span>
        <span>Projects</span>
        <span>Contact</span>
      </span>
      <span className="world-hire">Hire Me</span>
    </div>
    <div className="world-wall-head">
      <p className="world-eyebrow">The Wall</p>
      <h2 className="world-title">
        Step closer to <em>the work</em>.
      </h2>
    </div>
    <div className="world-grid">
      {PROJECT_PREVIEWS.map((project, index) => (
        <div key={project.title} className={`world-frame world-frame--${project.tone}`}>
          <span className="world-frame-no">Nº {String(index + 1).padStart(2, '0')}</span>
          <span className="world-frame-initials">
            {project.title
              .split(' ')
              .map((word) => word[0])
              .join('')
              .slice(0, 2)}
          </span>
          <span className="world-frame-title">{project.title}</span>
        </div>
      ))}
    </div>
  </div>
)

/**
 * The multiverse collapse: the screen flips between the intro world and the
 * projects world, faster every cycle. Purely decorative snapshots, so the flip
 * stays light and never touches the live page underneath.
 */
const WorldFlip = ({ step, catName }) => {
  const isIntro = step % 2 === 0
  const cycle = Math.min(WORLD_CYCLES, Math.floor(step / 2) + 1)
  const speed = 1 - (cycle - 1) * 0.18

  return (
    <div
      className={`worlds-root fixed inset-0 z-[46] overflow-hidden ${isIntro ? 'is-intro' : 'is-projects'}`}
      data-world={isIntro ? 'intro' : 'projects'}
      aria-hidden="true"
    >
      <div key={step} className="worlds-stage" style={{ animationDuration: `${Math.max(0.14, speed)}s` }}>
        {isIntro ? <IntroWorld catName={catName} /> : <ProjectsWorld />}
      </div>

      <div key={`flash-${step}`} className="worlds-flash" />
      <div className="worlds-rgb" />
      <div className="worlds-scan" />
      <div className="worlds-tear" />

      <div className="worlds-hud">
        <span className="worlds-hud-live">
          <span className="worlds-dot" /> REALITY {String(cycle).padStart(2, '0')} /{' '}
          {String(WORLD_CYCLES).padStart(2, '0')}
        </span>
        <span>{isIntro ? 'WORLD.INTRO' : 'WORLD.PROJECTS'}</span>
        <span className="worlds-hud-alert">MULTIVERSE COLLAPSE</span>
      </div>

      <div className="worlds-frame" />
      <div className="worlds-vignette" />
    </div>
  )
}

export default WorldFlip
