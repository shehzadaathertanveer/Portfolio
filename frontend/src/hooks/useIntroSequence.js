import { useCallback, useEffect, useState } from 'react'
import { INTRO_KEY } from '../utils/constants'

export const PHASE = {
  INTRO: 'intro',
  YAWN: 'yawn',
  ANGRY: 'angry',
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
  [PHASE.YAWN]: PHASE.ANGRY,
  [PHASE.ANGRY]: PHASE.ATTACK,
  [PHASE.ATTACK]: PHASE.CHAOS,
  [PHASE.CHAOS]: PHASE.WORLDS,
  [PHASE.BOOM]: PHASE.REVEAL,
}

export const PHASE_DURATIONS = {
  [PHASE.YAWN]: 1500,
  [PHASE.ANGRY]: 850,
  [PHASE.ATTACK]: 850,
  [PHASE.CHAOS]: 3000,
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
    setPhase((current) => (current === PHASE.INTRO ? PHASE.YAWN : current))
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
