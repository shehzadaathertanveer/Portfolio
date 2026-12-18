import { useEffect } from 'react'
import { visitService } from '../services/visitService'
import { getVisitorId } from '../utils/visitor'

const SESSION_FLAG = 'sa_visit_tracked'
const HEARTBEAT_MS = 30 * 1000

// Shared across StrictMode's double effect and SPA remounts so a session is
// only ever counted once; presence refreshes chain after it settles.
let trackPromise = null

const readPath = () =>
  typeof window !== 'undefined' ? window.location.pathname : '/'

const sendHeartbeat = () => {
  if (typeof window === 'undefined') return
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
  visitService
    .heartbeat({
      visitorId: getVisitorId(),
      path: readPath(),
    })
    .catch(() => {
      // Presence is best-effort; it must never interrupt browsing.
    })
}

const ensureVisitTracked = () => {
  if (trackPromise) return trackPromise

  let shouldTrack = true
  try {
    if (sessionStorage.getItem(SESSION_FLAG) === '1') {
      shouldTrack = false
    } else {
      sessionStorage.setItem(SESSION_FLAG, '1')
    }
  } catch {
    // Storage unavailable (private mode etc.) — still count once per page load.
  }

  if (!shouldTrack) {
    trackPromise = Promise.resolve()
    return trackPromise
  }

  trackPromise = visitService
    .track({
      visitorId: getVisitorId(),
      path: readPath(),
      referrer: typeof document !== 'undefined' ? document.referrer || '' : '',
    })
    .catch(() => {
      // Analytics should never break the portfolio experience.
    })

  return trackPromise
}

export const useVisitTracker = () => {
  // Record the visit once per browser session, then start refreshing presence.
  useEffect(() => {
    let active = true
    ensureVisitTracked().then(() => {
      if (active) sendHeartbeat()
    })
    return () => {
      active = false
    }
  }, [])

  // Refresh presence while the tab is open so the studio can show live viewers.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    const timer = window.setInterval(sendHeartbeat, HEARTBEAT_MS)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') sendHeartbeat()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])
}
