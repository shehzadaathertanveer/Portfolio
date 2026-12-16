import { useEffect } from 'react'
import { visitService } from '../services/visitService'
import { getVisitorId } from '../utils/visitor'

const SESSION_FLAG = 'sa_visit_tracked'

// Module-level guard so React StrictMode's double effect never double-counts a visit.
let trackedInMemory = false

export const useVisitTracker = () => {
  useEffect(() => {
    if (trackedInMemory) return
    trackedInMemory = true

    try {
      if (sessionStorage.getItem(SESSION_FLAG) === '1') return
      sessionStorage.setItem(SESSION_FLAG, '1')
    } catch {
      // Storage unavailable (private mode etc.) — still count the visit once per page load.
    }

    visitService
      .track({
        visitorId: getVisitorId(),
        path: window.location.pathname,
        referrer: document.referrer || '',
      })
      .catch(() => {
        // Analytics should never break the portfolio experience.
      })
  }, [])
}
