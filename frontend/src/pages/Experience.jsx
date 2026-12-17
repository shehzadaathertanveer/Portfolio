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

const ROOM_PHASES = [
  PHASE.INTRO,
  PHASE.STIR,
  PHASE.STRETCH,
  PHASE.AWAKE,
  PHASE.CLAWS,
  PHASE.ATTACK,
]

const Experience = () => {
  const { phase, worldStep, wakeCat, replay } = useIntroSequence()
  const { catName } = useCat()
  const { projects } = useProjects()
  useVisitTracker()

  // Only the projects the owner starred (max 4) appear in the world flips.
  const starredProjects = useMemo(
    () => projects.filter((project) => project.featured).slice(0, 4),
    [projects],
  )

  const handleReplay = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    replay()
  }, [replay])

  const revealed = phase === PHASE.REVEAL
  const siteVisible = revealed
  const roomVisible = ROOM_PHASES.includes(phase)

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

  return (
    <>
      <GlassCursor />

      {siteVisible && (
        <div id="top" className="relative min-h-screen bg-ink" aria-hidden={!revealed}>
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

      {roomVisible && <RoomScene phase={phase} onWake={wakeCat} catName={catName} />}

      {/* The cat punches the window and the glass cracks, shatters and whites
          out over the room. Nothing chaotic happens until the glass is gone. */}
      {phase === PHASE.ATTACK && <WindowBreak />}

      {phase === PHASE.CHAOS && <ShatterCanvas />}

      {phase === PHASE.WORLDS && (
        <WorldFlip step={worldStep} catName={catName} projects={starredProjects} />
      )}

      {phase === PHASE.HALLWAY && <HauntedHallway catName={catName} />}

      {revealed && <FeedCat catName={catName} />}
    </>
  )
}

export default Experience
