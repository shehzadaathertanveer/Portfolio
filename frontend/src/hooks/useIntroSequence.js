import { useCallback, useEffect, useState } from 'react'
import { INTRO_KEY } from '../utils/constants'

export const PHASE = {
  INTRO: 'intro',
  STRETCH: 'stretch',
  AWAKE: 'awake',
  CLAWS: 'claws',
  ATTACK: 'attack',
  CHAOS: 'chaos',
  WORLDS: 'worlds',
  BOOM: 'boom',
  REVEAL: 'reveal',
}

// The meltdown flips between the intro world and the projects world, four
// cycles, each one faster than the last, before the screen blows out white.
export const WORLD_STEPS = [480, 480, 350, 350, 250, 250, 170, 170]
export const WORLD_CYCLES = WORLD_STEPS.length / 2

const NEXT_PHASE = {
  [PHASE.STRETCH]: PHASE.AWAKE,
  [PHASE.AWAKE]: PHASE.CLAWS,
  [PHASE.CLAWS]: PHASE.ATTACK,
  [PHASE.ATTACK]: PHASE.CHAOS,
  [PHASE.CHAOS]: PHASE.WORLDS,
  [PHASE.BOOM]: PHASE.REVEAL,
}

// Wake-up story: stretch + yawn -> eyes open -> claws out -> leap at the
// screen -> shatter + chaos (2s) -> multiverse flips -> white BOOM -> site.
export const PHASE_DURATIONS = {
  [PHASE.STRETCH]: 1600,
  [PHASE.AWAKE]: 900,
  [PHASE.CLAWS]: 950,
  [PHASE.ATTACK]: 800,
  [PHASE.CHAOS]: 2000,
  [PHASE.BOOM]: 850,
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const getInitialPhase = () => {
  if (typeof window === 'undefined') return PHASE.REVEAL
  const alreadyDone = sessionStorage.getItem(INTRO_KEY) === '1'
  return prefersReducedMotion() || alreadyDone ? PHASE.REVEAL : PHASE.INTRO
}

export const useIntroSequence = () => {
  const [phase, setPhase] = useState(getInitialPhase)
  const [worldStep, setWorldStep] = useState(0)

  const wakeCat = useCallback(() => {
    setPhase((current) => (current === PHASE.INTRO ? PHASE.STRETCH : current))
  }, [])

  const replay = useCallback(() => {
    sessionStorage.removeItem(INTRO_KEY)
    setWorldStep(0)
    setPhase(PHASE.INTRO)
  }, [])

  useEffect(() => {
    // Reduced motion never plays the meltdown: clicking the cat in the quiet
    // room (after an explicit replay) hands straight over to the revealed page.
    if (phase !== PHASE.INTRO && phase !== PHASE.REVEAL && prefersReducedMotion()) {
      sessionStorage.setItem(INTRO_KEY, '1')
      setPhase(PHASE.REVEAL)
      return undefined
    }

    if (phase === PHASE.WORLDS) {
      if (worldStep >= WORLD_STEPS.length) {
        setPhase(PHASE.BOOM)
        return undefined
      }
      const timer = setTimeout(() => setWorldStep((step) => step + 1), WORLD_STEPS[worldStep])
      return () => clearTimeout(timer)
    }

    const duration = PHASE_DURATIONS[phase]
    if (!duration) return undefined

    const timer = setTimeout(() => {
      const next = NEXT_PHASE[phase]
      if (next === PHASE.REVEAL) {
        sessionStorage.setItem(INTRO_KEY, '1')
      }
      setPhase(next)
    }, duration)

    return () => clearTimeout(timer)
  }, [phase, worldStep])

  return { phase, worldStep, wakeCat, replay }
}
