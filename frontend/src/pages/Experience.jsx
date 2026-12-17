import { useCallback, useEffect } from 'react'
import GlassCursor from '../components/experience/GlassCursor'
import BoomFlash from '../components/experience/BoomFlash'
import FeedCat from '../components/experience/FeedCat'
import RoomScene from '../components/experience/RoomScene'
import ShatterCanvas from '../components/experience/ShatterCanvas'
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
import { usePointerTracker } from '../hooks/usePointerTracker'
import { useVisitTracker } from '../hooks/useVisitTracker'

const ROOM_PHASES = [
  PHASE.INTRO,
  PHASE.STRETCH,
  PHASE.AWAKE,
  PHASE.CLAWS,
  PHASE.ATTACK,
]

const Experience = () => {
  const { phase, worldStep, wakeCat, replay } = useIntroSequence()
  const { catName } = useCat()
  const pointer = usePointerTracker()
  useVisitTracker()

  const getImpact = useCallback(() => {
    const x = pointer.current.x
    const y = pointer.current.y
    return {
      x: Math.min(Math.max(x, window.innerWidth * 0.1), window.innerWidth * 0.9),
      y: Math.min(Math.max(y, window.innerHeight * 0.1), window.innerHeight * 0.9),
    }
  }, [pointer])

  const handleReplay = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    replay()
  }, [replay])

  const revealed = phase === PHASE.REVEAL
  const siteVisible = revealed || phase === PHASE.BOOM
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

      {phase === PHASE.CHAOS && <ShatterCanvas getImpact={getImpact} />}

      {phase === PHASE.WORLDS && <WorldFlip step={worldStep} catName={catName} />}

      {phase === PHASE.BOOM && <BoomFlash />}

      {revealed && <FeedCat catName={catName} />}
    </>
  )
}

export default Experience
