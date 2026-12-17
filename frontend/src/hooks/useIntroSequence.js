import { useCallback, useEffect, useState } from 'react'
import { INTRO_KEY } from '../utils/constants'

export const PHASE = {
  INTRO: 'intro',
  STIR: 'stir',
  STRETCH: 'stretch',
  AWAKE: 'awake',
  CLAWS: 'claws',
  ATTACK: 'attack',
  CHAOS: 'chaos',
  WORLDS: 'worlds',
  HALLWAY: 'hallway',
  REVEAL: 'reveal',
}

// The meltdown flips between the intro world and the projects world, four
// cycles, each one faster than the last, before the hallway takes over.
export const WORLD_STEPS = [480, 480, 350, 350, 250, 250, 170, 170]
export const WORLD_CYCLES = WORLD_STEPS.length / 2
export const WORLD_TOTAL_MS = WORLD_STEPS.reduce((sum, step) => sum + step, 0)

const NEXT_PHASE = {
  [PHASE.STIR]: PHASE.STRETCH,
  [PHASE.STRETCH]: PHASE.AWAKE,
  [PHASE.AWAKE]: PHASE.CLAWS,
  [PHASE.CLAWS]: PHASE.ATTACK,
  [PHASE.ATTACK]: PHASE.CHAOS,
  [PHASE.CHAOS]: PHASE.WORLDS,
  [PHASE.HALLWAY]: PHASE.REVEAL,
}

// Wake-up story (deliberately unhurried so she really wakes up):
// stir -> slow stretch + yawn that settles back onto her paws -> looks around
// -> claws out -> winds up and punches the window; the glass cracks, shatters
// and whites out -> rapid flashing meltdown (flashing only, no cards) ->
// multiverse flips -> the East Wing corridor -> the site fades in through the
// light of the open door.
export const PHASE_DURATIONS = {
  [PHASE.STIR]: 900,
  [PHASE.STRETCH]: 3200,
  [PHASE.AWAKE]: 1600,
  [PHASE.CLAWS]: 1500,
  [PHASE.ATTACK]: 2400,
  [PHASE.CHAOS]: 3000,
  [PHASE.HALLWAY]: 16500,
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
    setPhase((current) => (current === PHASE.INTRO ? PHASE.STIR : current))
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
        setPhase(PHASE.HALLWAY)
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
