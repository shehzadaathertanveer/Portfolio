import { useCallback, useEffect, useState } from 'react'
import GlassCursor from '../components/experience/GlassCursor'
import RoomScene from '../components/experience/RoomScene'
import PathScene from '../components/experience/PathScene'
import ShatterCanvas from '../components/experience/ShatterCanvas'
import Footer from '../components/layout/Footer'
import Navbar from '../components/layout/Navbar'
import CatGuide from '../components/sections/CatGuide'
import ContactSection from '../components/sections/ContactSection'
import ProjectsWall from '../components/sections/ProjectsWall'
import { PHASE, useIntroSequence } from '../hooks/useIntroSequence'
import { usePointerTracker } from '../hooks/usePointerTracker'
import { useVisitTracker } from '../hooks/useVisitTracker'

const Experience = () => {
  const { phase, wakeCat, replay } = useIntroSequence()
  const pointer = usePointerTracker()
  useVisitTracker()
  const [curtainDone, setCurtainDone] = useState(() => phase === PHASE.REVEAL)

  const getImpact = useCallback(() => {
    const x = pointer.current.x
    const y = pointer.current.y
    return {
      x: Math.min(Math.max(x, window.innerWidth * 0.1), window.innerWidth * 0.9),
      y: Math.min(Math.max(y, window.innerHeight * 0.1), window.innerHeight * 0.9),
    }
  }, [pointer])

  const handleReplay = useCallback(() => {
    setCurtainDone(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
    replay()
  }, [replay])

  const revealed = phase === PHASE.REVEAL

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

  const showCurtain =
    phase === PHASE.PATH || phase === PHASE.WHITE || (revealed && !curtainDone)

  const curtainClass =
    phase === PHASE.REVEAL ? 'curtain-out' : phase === PHASE.PATH ? 'curtain-in' : 'opacity-100'

  return (
    <>
      <GlassCursor />

      {revealed && (
        <div id="top" className="relative min-h-screen bg-ink">
          <Navbar />
          <main>
            <ProjectsWall />
            <CatGuide />
            <ContactSection />
          </main>
          <Footer onReplay={handleReplay} />
        </div>
      )}

      {!revealed &&
        phase !== PHASE.SHATTER &&
        phase !== PHASE.PATH &&
        phase !== PHASE.WHITE && <RoomScene phase={phase} onWake={wakeCat} />}

      {phase === PHASE.SHATTER && <ShatterCanvas getImpact={getImpact} />}

      {(phase === PHASE.PATH || phase === PHASE.WHITE) && <PathScene />}

      {showCurtain && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[60] bg-white ${curtainClass}`}
          onAnimationEnd={() => {
            if (phase === PHASE.REVEAL) setCurtainDone(true)
          }}
        />
      )}
    </>
  )
}

export default Experience
