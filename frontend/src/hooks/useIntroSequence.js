import { useCallback, useEffect, useState } from 'react'
import { INTRO_KEY } from '../utils/constants'

export const PHASE = {
  INTRO: 'intro',
  WAKING: 'waking',
  JUMPING: 'jumping',
  SHATTER: 'shatter',
  PATH: 'path',
  WHITE: 'white',
  REVEAL: 'reveal',
}

const NEXT_PHASE = {
  [PHASE.WAKING]: PHASE.JUMPING,
  [PHASE.JUMPING]: PHASE.SHATTER,
  [PHASE.SHATTER]: PHASE.PATH,
  [PHASE.PATH]: PHASE.WHITE,
  [PHASE.WHITE]: PHASE.REVEAL,
}

const PHASE_DURATIONS = {
  [PHASE.WAKING]: 1000,
  [PHASE.JUMPING]: 1000,
  [PHASE.SHATTER]: 1900,
  [PHASE.PATH]: 2450,
  [PHASE.WHITE]: 950,
}

const getInitialPhase = () => {
  if (typeof window === 'undefined') return PHASE.REVEAL
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const alreadyDone = sessionStorage.getItem(INTRO_KEY) === '1'
  return prefersReduced || alreadyDone ? PHASE.REVEAL : PHASE.INTRO
}

export const useIntroSequence = () => {
  const [phase, setPhase] = useState(getInitialPhase)

  const wakeCat = useCallback(() => {
    setPhase((current) => (current === PHASE.INTRO ? PHASE.WAKING : current))
  }, [])

  const replay = useCallback(() => {
    sessionStorage.removeItem(INTRO_KEY)
    setPhase(PHASE.INTRO)
  }, [])

  useEffect(() => {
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
  }, [phase])

  return { phase, wakeCat, replay }
}
