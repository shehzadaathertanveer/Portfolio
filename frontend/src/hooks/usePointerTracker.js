import { useEffect, useRef } from 'react'

export const usePointerTracker = () => {
  const pointer = useRef({
    x: typeof window === 'undefined' ? 0 : window.innerWidth / 2,
    y: typeof window === 'undefined' ? 0 : window.innerHeight / 2,
  })

  useEffect(() => {
    const update = (event) => {
      pointer.current = { x: event.clientX, y: event.clientY }
    }

    window.addEventListener('pointermove', update, { passive: true })
    window.addEventListener('pointerdown', update, { passive: true })

    return () => {
      window.removeEventListener('pointermove', update)
      window.removeEventListener('pointerdown', update)
    }
  }, [])

  return pointer
}
