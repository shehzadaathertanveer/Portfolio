import { useCallback, useEffect, useMemo } from 'react'
import GlassCursor from '../components/experience/GlassCursor'
import FeedCat from '../components/experience/FeedCat'
import HauntedHallway from '../components/experience/HauntedHallway'
import RoomScene from '../components/experience/RoomScene'
import ShatterCanvas from '../components/experience/ShatterCanvas'
import WindowBreak from '../components/experience/WindowBreak'
import WorldFlip from '../components/experience/WorldFlip'
import Footer from '../components/layout/Footer'
import Navbar from '../components/layout/Navbar'
import SoundToggle from '../components/layout/SoundToggle'
import IntroHero from '../components/sections/IntroHero'
import AboutJourney from '../components/sections/AboutJourney'
import SkillsToolkit from '../components/sections/SkillsToolkit'
import CatGuide from '../components/sections/CatGuide'
import ContactSection from '../components/sections/ContactSection'
import ProjectsWall from '../components/sections/ProjectsWall'
import { useCat } from '../context/CatContext'
import { PHASE, useIntroSequence } from '../hooks/useIntroSequence'
import { useProjects } from '../hooks/useProjects'
import { useVisitTracker } from '../hooks/useVisitTracker'
import { setThemePlaying } from '../utils/sound'
import { warmProjectImages } from '../utils/imageCache'

const ROOM_PHASES = [
  PHASE.INTRO,
  PHASE.STIR,
  PHASE.STRETCH,
  PHASE.AWAKE,
  PHASE.CLAWS,
  PHASE.ATTACK,
]

const Experience = () => {
  const { phase, worldStep, wakeCat, skip, replay } = useIntroSequence()
  const { catName } = useCat()
  const { projects } = useProjects()
  useVisitTracker()

  // Only the projects the owner starred (max 4) appear in the world flips.
  const starredProjects = useMemo(
    () => projects.filter((project) => project.featured).slice(0, 4),
    [projects],
  )

  // Warm project covers first, then the gallery shots, in the browser cache so
  // the wall and lightbox open instantly (also feeds the intro world flips).
  useEffect(() => {
    if (projects.length === 0) return undefined
    return warmProjectImages(projects)
  }, [projects])

  const handleReplay = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    replay()
  }, [replay])

  const revealed = phase === PHASE.REVEAL
  const siteVisible = revealed
  const roomVisible = ROOM_PHASES.includes(phase)
  const sequencePlaying = phase !== PHASE.INTRO && phase !== PHASE.REVEAL

  // The castle theme starts only when the visitor reaches the portfolio after
  // Luna has opened the door, and stops again if they replay the story.
  useEffect(() => {
    setThemePlaying(revealed)
  }, [revealed])

  useEffect(() => {
    if (revealed) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [revealed])

  // Keep the wandering companion cat off the stage while the castle intro plays.
  useEffect(() => {
    const root = document.documentElement
    if (revealed) root.removeAttribute('data-room-intro')
    else root.setAttribute('data-room-intro', 'true')
    return () => root.removeAttribute('data-room-intro')
  }, [revealed])

  // Scroll-triggered reveal observer for all .reveal-up blocks once the site appears.
  useEffect(() => {
    if (!siteVisible) return undefined
    const currentNodes = Array.from(document.querySelectorAll('.reveal-up'))
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || typeof IntersectionObserver === 'undefined') {
      currentNodes.forEach((node) => node.classList.add('is-revealed'))
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed')
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
    )

    const track = (node) => {
      if (!(node instanceof HTMLElement) || !node.classList.contains('reveal-up')) return
      if (node.dataset.revealTracked === '1' || node.classList.contains('is-revealed')) return
      node.dataset.revealTracked = '1'
      const rect = node.getBoundingClientRect()
      if (rect.top < window.innerHeight * 0.95) {
        // Give the browser one frame at the hidden state so the reveal animates.
        requestAnimationFrame(() => node.classList.add('is-revealed'))
      } else {
        observer.observe(node)
      }
    }

    currentNodes.forEach(track)

    // Blocks that mount later (e.g. projects fetched from the API) still need
    // to be observed, otherwise they sit at opacity 0 on the wall.
    const mutation = new MutationObserver((records) => {
      for (const record of records) {
        for (const added of record.addedNodes) {
          if (added.nodeType !== 1) continue
          if (added.classList.contains('reveal-up')) track(added)
          added.querySelectorAll?.('.reveal-up').forEach(track)
        }
      }
    })
    mutation.observe(document.body, { childList: true, subtree: true })

    return () => {
      mutation.disconnect()
      observer.disconnect()
    }
  }, [siteVisible])

  return (
    <>
      <GlassCursor />
      <SoundToggle />

      {siteVisible && (
        <div id="top" className="relative min-h-dvh bg-ink" aria-hidden={!revealed}>
          <Navbar />
          <main>
            <IntroHero />
            <AboutJourney />
            <ProjectsWall />
            <SkillsToolkit />
            <CatGuide />
            <ContactSection />
          </main>
          <Footer onReplay={handleReplay} />
        </div>
      )}

      {roomVisible && (
        <RoomScene phase={phase} onWake={wakeCat} onSkip={skip} catName={catName} />
      )}

      {phase === PHASE.ATTACK && <WindowBreak />}

      {phase === PHASE.CHAOS && <ShatterCanvas />}

      {phase === PHASE.WORLDS && (
        <WorldFlip step={worldStep} catName={catName} projects={starredProjects} />
      )}

      {phase === PHASE.HALLWAY && <HauntedHallway catName={catName} />}

      {sequencePlaying && !roomVisible && (
        <button
          type="button"
          onClick={skip}
          className="fixed right-4 top-4 z-[65] inline-flex items-center gap-2 rounded-full border border-gold/35 bg-ink/85 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-light backdrop-blur-md transition-colors hover:border-gold hover:bg-gold/15 hover:text-parchment focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 sm:right-6 sm:top-6"
        >
          Skip intro <span aria-hidden="true">→</span>
        </button>
      )}

      {revealed && <FeedCat catName={catName} />}
    </>
  )
}

export default Experience
