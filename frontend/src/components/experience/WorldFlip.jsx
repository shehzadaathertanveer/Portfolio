import { useEffect } from 'react'
import { WORLD_CYCLES, WORLD_STEPS } from '../../hooks/useIntroSequence'
import { playSfx } from '../../utils/sound'
import { projectCoverImage } from '../../utils/images'

const TONES = ['blue', 'red', 'green', 'violet']

const IntroWorld = ({ catName }) => (
  <div className="world-world world-intro">
    <div className="world-nav">
      <span className="world-logo">
        Shehzada <em>Ather</em>.
      </span>
      <span className="world-links">
        <span>Keep</span>
        <span>Gallery</span>
        <span>Contact</span>
      </span>
      <span className="world-hire">Send Envoy</span>
    </div>
    <div className="world-hero">
      <p className="world-eyebrow">Full-stack developer · Lahore</p>
      <h2 className="world-title">
        Shehzada <em>Ather</em>
      </h2>
      <p className="world-copy">
        I build responsive interfaces and complete web applications — from the first layout
        to the deployed product.
      </p>
      <div className="world-actions">
        <span className="world-btn">View projects →</span>
        <span className="world-btn world-btn--ghost">Contact me</span>
      </div>
      <div className="world-facts">
        <span>Lahore, PK</span>
        <span>Full-stack</span>
        <span>{catName}</span>
      </div>
    </div>
    <div className="world-cat-card">
      <span className="world-cat-label">Castle guardian</span>
      <span className="world-cat-name">{catName}</span>
      <span className="world-cat-dots">· · ·</span>
    </div>
  </div>
)

const ProjectsWorld = ({ projects = [] }) => {
  const list = projects.slice(0, 4)

  return (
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
        <p className="world-eyebrow">Starred work</p>
        <h2 className="world-title">
          Work hung in the <em>great hall</em>.
        </h2>
      </div>
      <div className={`world-grid ${list.length === 0 ? 'world-grid--empty' : ''}`}>
        {list.length === 0 ? (
          <div className="world-frame world-frame--blue">
            <span className="world-frame-no">The Gallery</span>
            <span className="world-frame-initials">SA</span>
            <span className="world-frame-title">Selected work</span>
          </div>
        ) : (
          list.map((project, index) => {
            const title = project.title ?? 'Untitled'
            const initials = title
              .split(' ')
              .map((word) => word[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()
            return (
              <div
                key={project.id ?? title}
                className={`world-frame world-frame--${TONES[index % TONES.length]}`}
              >
                {project.imageUrl && (
                  <img
                    className="world-frame-img"
                    {...projectCoverImage(project.imageUrl)}
                    alt=""
                    loading="eager"
                    decoding="async"
                  />
                )}
                <span className="world-frame-no">Nº {String(index + 1).padStart(2, '0')}</span>
                {!project.imageUrl && (
                  <span className="world-frame-initials">{initials}</span>
                )}
                <span className="world-frame-title">{title}</span>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

/**
 * The multiverse collapse: the screen flips between the intro world and the
 * starred-projects world, faster every cycle. Purely decorative snapshots, so
 * the flip stays light and never touches the live page underneath.
 */
const WorldFlip = ({ step, catName, projects = [] }) => {
  useEffect(() => {
    playSfx('flip', { step: Math.min(step, WORLD_STEPS.length - 1) })
  }, [step])

  const isExitFlash = step >= WORLD_CYCLES * 2
  const isIntro = step % 2 === 0
  const cycle = Math.min(WORLD_CYCLES, Math.floor(step / 2) + 1)
  const speed = 1 - (cycle - 1) * 0.16

  return (
    <div
      className={`worlds-root fixed inset-0 z-[46] overflow-hidden ${isIntro ? 'is-intro' : 'is-projects'}`}
      data-world={isIntro ? 'intro' : 'projects'}
      aria-hidden="true"
    >
      <div key={step} className="worlds-stage" style={{ animationDuration: `${Math.max(0.18, speed)}s` }}>
        {isIntro ? <IntroWorld catName={catName} /> : <ProjectsWorld projects={projects} />}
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
        <span className="worlds-hud-alert">REALITY COLLAPSE</span>
      </div>

      <div className="worlds-frame" />
      <div className="worlds-vignette" />
      {isExitFlash && <div className="worlds-exit-flash" />}
    </div>
  )
}

export default WorldFlip
