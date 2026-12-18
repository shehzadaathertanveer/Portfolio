import { memo, useEffect, useMemo } from 'react'
import { WORLD_STEPS, buildWorldFlashPlan } from '../../hooks/useIntroSequence'
import { playSfx } from '../../utils/sound'
import { projectCoverImage } from '../../utils/images'

const TONES = ['blue', 'red', 'green', 'violet']

const pad2 = (value) => String(value).padStart(2, '0')

const initialsOf = (title = '') =>
  title
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'SA'

const IntroWorld = memo(({ catName, finale = false }) => (
  <div className={`world-world world-intro${finale ? ' world-intro--finale' : ''}`}>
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
))

// A single starred project spotlight, dressed in the same dark-navy and gold
// language as the intro snapshot and the live portfolio.
const ProjectWorld = memo(({ project, index, total }) => {
  const tone = TONES[index % TONES.length]
  const hasProject = Boolean(project)
  const title = project?.title?.trim() || 'Selected work'
  const initials = initialsOf(title)
  const description = project?.description?.trim() || ''
  const tech = Array.isArray(project?.techStack)
    ? project.techStack.filter((item) => typeof item === 'string' && item.trim())
    : []
  const shownTech = tech.slice(0, 4)
  const extraTech = tech.length - shownTech.length
  const hasLive = Boolean(project?.liveUrl)
  const hasRepo = Boolean(project?.repoUrl)
  const hasImage = Boolean(project?.imageUrl)

  return (
    <div className={`world-world world-project world-project--${tone}`}>
      <div className="world-project-grid" aria-hidden="true" />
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

      <div className="world-project-body">
        <div className="world-project-copy">
          <p className="world-eyebrow">
            {hasProject
              ? `Starred project · Nº ${pad2(index + 1)} / ${pad2(total)}`
              : 'The Gallery · Selected work'}
          </p>
          <h2 className="world-title world-project-title">{title}</h2>
          {description && <p className="world-project-desc">{description}</p>}
          {shownTech.length > 0 && (
            <div className="world-tech">
              {shownTech.map((item) => (
                <span key={item} className="world-tech-chip">
                  {item}
                </span>
              ))}
              {extraTech > 0 && (
                <span className="world-tech-chip world-tech-chip--more">+{extraTech}</span>
              )}
            </div>
          )}
          <div className="world-actions">
            <span className="world-btn">{hasLive ? 'View live project →' : 'Featured work →'}</span>
            {hasRepo && <span className="world-btn world-btn--ghost">Source code</span>}
          </div>
          <div className="world-facts">
            <span>Lahore, PK</span>
            <span>{hasProject ? 'Starred build' : 'Portfolio gallery'}</span>
            <span>{hasImage ? 'Project cover' : 'Full-stack'}</span>
          </div>
        </div>

        <div className="world-project-stage">
          <span className="world-project-halo" aria-hidden="true" />
          <figure className={`world-portrait world-portrait--${tone}`}>
            <span className="world-portrait-no">Nº {pad2(index + 1)}</span>
            <div className="world-portrait-shot">
              {hasImage ? (
                <img
                  className="world-portrait-img"
                  {...projectCoverImage(project.imageUrl, { priority: true })}
                  alt=""
                  loading="eager"
                  decoding="async"
                />
              ) : (
                <span className="world-portrait-initials">{initials}</span>
              )}
            </div>
            <figcaption className="world-portrait-caption">
              <span className="world-portrait-title">{title}</span>
              <span className="world-portrait-tag">{shownTech[0] ?? 'Featured'}</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </div>
  )
})

/**
 * The multiverse collapse: the screen cuts between the intro snapshot and each
 * starred project in repeating cycles that accelerate every step, then fades
 * to white and hands off to the corridor. All snapshots stay mounted so the
 * rapid cuts never rebuild the DOM or re-decode images mid-cycle.
 */
const WorldFlip = ({ step, catName, projects = [] }) => {
  useEffect(() => {
    // worldStep ticks one past the final white hand-off just before the
    // hallway mounts; ignore that extra tick so the exit riser plays once.
    if (step >= WORLD_STEPS.length) return
    playSfx('flip', {
      step: Math.min(step, WORLD_STEPS.length - 1),
      total: WORLD_STEPS.length,
    })
  }, [step])

  const list = useMemo(() => projects.slice(0, 4), [projects])
  const plan = useMemo(() => buildWorldFlashPlan(list.length), [list.length])
  const totalFrames = WORLD_STEPS.length - 1
  const lastStep = WORLD_STEPS.length - 1
  const currentStep = Math.min(step, lastStep)
  const isExitFlash = currentStep >= lastStep
  const planIndex = Math.min(currentStep, plan.length - 1)
  const slot = plan[planIndex]
  const isIntro = isExitFlash || slot === 'intro'
  const projectSlot = typeof slot === 'number' ? slot : 0
  const projectIndex = list.length > 0 ? projectSlot % list.length : 0
  const durationMs = WORLD_STEPS[currentStep] ?? 120
  const kind = isIntro ? 'intro' : 'project'
  const tone = TONES[projectIndex % TONES.length]
  const cycleLen = Math.max(2, list.length + 1)
  const cycleNo = Math.floor(currentStep / cycleLen) + 1
  const cyclePos = (currentStep % cycleLen) + 1

  return (
    <div
      className={`worlds-root fixed inset-0 z-[46] overflow-hidden ${
        isIntro ? 'is-intro' : `is-project world-tone-${tone}`
      }`}
      data-world={kind}
      data-project={isIntro ? undefined : projectIndex + 1}
      data-step={currentStep}
      aria-hidden="true"
    >
      <div
        className="worlds-stage"
        style={{
          animationName: currentStep % 2 === 0 ? 'world-cut-a' : 'world-cut-b',
          animationDuration: `${Math.max(0.05, (durationMs / 1000) * 0.96)}s`,
        }}
      >
        <div className={`worlds-layer ${isIntro ? 'is-active' : ''}`}>
          <IntroWorld catName={catName} finale={isExitFlash} />
        </div>
        {list.map((item, index) => (
          <div
            key={item?.id ?? `project-${index}`}
            className={`worlds-layer ${
              !isIntro && projectIndex === index ? 'is-active' : ''
            }`}
          >
            <ProjectWorld project={item} index={index} total={list.length} />
          </div>
        ))}
        {list.length === 0 && (
          <div className={`worlds-layer ${!isIntro ? 'is-active' : ''}`}>
            <ProjectWorld project={null} index={0} total={1} />
          </div>
        )}
      </div>

      <div className="worlds-scan" />
      <div className="worlds-hud">
        <span className="worlds-hud-live">
          <span className="worlds-dot" />
          {isExitFlash
            ? 'WHITE HANDOFF'
            : `CYCLE ${pad2(cycleNo)} · ${pad2(cyclePos)}/${pad2(cycleLen)}`}
        </span>
        <span>
          {isExitFlash
            ? 'CORRIDOR.LOCK'
            : isIntro
              ? 'WORLD.INTRO'
              : `WORLD.PROJECT.${pad2(projectIndex + 1)}`}
        </span>
        <span className="worlds-hud-alert">
          {isExitFlash ? 'NEXT: EAST WING' : `CUT ${pad2(Math.min(currentStep + 1, totalFrames))}/${pad2(totalFrames)}`}
        </span>
      </div>

      <div className="worlds-frame" />
      <div className="worlds-vignette" />
      {isExitFlash && <div className="worlds-exit-flash" />}
    </div>
  )
}

export default WorldFlip
