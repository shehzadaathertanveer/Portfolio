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

// The meltdown snaps between the intro snapshot and one dedicated snapshot
// per starred project, then rips through them twice at an accelerating pace.
// The final entry is the bright hold that hands off to the haunted hallway.
export const WORLD_SLOTS = 4
export const WORLD_CYCLES = 2
export const WORLD_STEPS = [150, 150, 135, 135, 120, 120, 105, 105, 92, 92, 80, 80, 70, 70, 520]
export const WORLD_TOTAL_MS = WORLD_STEPS.reduce((sum, step) => sum + step, 0)

// One plan entry per timed step except the final exit flash. Built from the
// actual number of starred projects so every flash spotlights real work (no
// empty/duplicate "Nº 04/03" slots when fewer than four are starred).
export const buildWorldFlashPlan = (projectCount = 0) => {
  const target = Math.max(1, WORLD_STEPS.length - 1)
  const count = Math.max(1, Math.min(WORLD_SLOTS, projectCount || 1))
  const plan = []
  for (let i = 0; i < count && plan.length < target; i += 1) {
    plan.push('intro', i)
  }
  if (plan.length < target && plan[plan.length - 1] !== 'intro') {
    plan.push('intro')
  }
  let next = 0
  while (plan.length < target - 1) {
    plan.push(next % count)
    next += 1
  }
  while (plan.length < target) plan.push('intro')
  return plan
}

const NEXT_PHASE = {
  [PHASE.STIR]: PHASE.STRETCH,
  [PHASE.STRETCH]: PHASE.AWAKE,
  [PHASE.AWAKE]: PHASE.CLAWS,
  [PHASE.CLAWS]: PHASE.ATTACK,
  [PHASE.ATTACK]: PHASE.CHAOS,
  [PHASE.CHAOS]: PHASE.WORLDS,
  [PHASE.HALLWAY]: PHASE.REVEAL,
}

// Deliberate, well-defined wake-up & spooky hallway story (skippable anytime):
// stir (2.6s) -> stretch + yawn (4.2s) -> look at screen (2.4s) -> claws out (2.2s)
// -> window punch & shatter (2.6s) -> chaos (2s) -> world flips + bright flash
// (~2s) -> slow spooky East Wing corridor (19.2s) -> castle portfolio reveal.
export const PHASE_DURATIONS = {
  [PHASE.STIR]: 2600,
  [PHASE.STRETCH]: 4200,
  [PHASE.AWAKE]: 2400,
  [PHASE.CLAWS]: 2200,
  [PHASE.ATTACK]: 2600,
  [PHASE.CHAOS]: 2000,
  [PHASE.HALLWAY]: 19200,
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
    if (prefersReducedMotion()) {
      sessionStorage.setItem(INTRO_KEY, '1')
      setPhase(PHASE.REVEAL)
      return
    }
    setPhase((current) => (current === PHASE.INTRO ? PHASE.STIR : current))
  }, [])

  const skip = useCallback(() => {
    sessionStorage.setItem(INTRO_KEY, '1')
    setWorldStep(0)
    setPhase(PHASE.REVEAL)
  }, [])

  const replay = useCallback(() => {
    sessionStorage.removeItem(INTRO_KEY)
    setWorldStep(0)
    setPhase(PHASE.INTRO)
  }, [])

  useEffect(() => {
    if (phase === PHASE.INTRO || phase === PHASE.REVEAL) return undefined

    if (phase === PHASE.WORLDS) {
      if (worldStep >= WORLD_STEPS.length) {
        const timer = setTimeout(() => setPhase(PHASE.HALLWAY), 0)
        return () => clearTimeout(timer)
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

  return { phase, worldStep, wakeCat, skip, replay }
}
