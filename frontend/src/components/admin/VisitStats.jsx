import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { visitService } from '../../services/visitService'
import Loader from '../common/Loader'

const STAT_CARDS = [
  { key: 'onlineVisitors', label: 'Online now', hint: 'Active in the last 2 min', live: true },
  { key: 'totalVisits', label: 'Total visits', hint: 'All time' },
  { key: 'uniqueVisitors', label: 'Unique visitors', hint: 'Distinct browsers' },
  { key: 'todayVisits', label: 'Today', hint: 'Since midnight' },
]

const LIVE_POLL_MS = 20 * 1000
const LIVE_PREVIEW_COUNT = 4
const RESET_PHRASE = 'RESET'

const formatDateTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const formatAgo = (value) => {
  if (!value) return 'just now'
  const time = new Date(value).getTime()
  if (!Number.isFinite(time)) return 'just now'
  const seconds = Math.max(0, Math.round((Date.now() - time) / 1000))
  if (seconds < 45) return 'just now'
  if (seconds < 90) return '1 min ago'
  return `${Math.round(seconds / 60)} min ago`
}

const DEVICE_MARK = {
  Desktop: 'PC',
  Mobile: 'MOB',
  Tablet: 'TAB',
  Bot: 'BOT',
}

const Detail = ({ label, children, className = '' }) => (
  <div className={className}>
    <dt className="text-[10px] font-semibold uppercase tracking-[0.18em] text-mist/60">
      {label}
    </dt>
    <dd className="mt-1 text-sm text-parchment/90">{children}</dd>
  </div>
)

const CloseIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    className="h-4 w-4"
    aria-hidden="true"
  >
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)

const VisitStats = ({ onUnauthorized }) => {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [live, setLive] = useState(null)

  const [visitorsOpen, setVisitorsOpen] = useState(false)
  const [visitors, setVisitors] = useState(null)
  const [visitorsLoading, setVisitorsLoading] = useState(false)
  const [visitorsError, setVisitorsError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [copiedId, setCopiedId] = useState(null)

  const [resetOpen, setResetOpen] = useState(false)
  const [resetStep, setResetStep] = useState('warn')
  const [resetInput, setResetInput] = useState('')
  const [resetting, setResetting] = useState(false)
  const [resetError, setResetError] = useState(null)
  const [notice, setNotice] = useState('')

  const handleError = useCallback(
    (err) => {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      setError(err.message)
    },
    [onUnauthorized],
  )

  useEffect(() => {
    let cancelled = false

    const loadStats = async () => {
      try {
        const response = await visitService.getStats()
        if (cancelled) return
        setStats(response.data)
        setError(null)
      } catch (err) {
        if (!cancelled) handleError(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadStats()
    return () => {
      cancelled = true
    }
  }, [reloadKey, handleError])

  // The visitor directory is loaded on demand for the popup (and for the reset
  // confirmation summary), never rendered inline on the studio dashboard.
  useEffect(() => {
    if (!visitorsOpen && !resetOpen) return undefined
    let cancelled = false

    const loadVisitors = async () => {
      setVisitorsLoading(true)
      try {
        const response = await visitService.getVisitors()
        if (cancelled) return
        setVisitors(response.data)
        setVisitorsError(null)
      } catch (err) {
        if (cancelled) return
        if (err.status === 401) {
          onUnauthorized()
          return
        }
        setVisitorsError(err.message)
      } finally {
        if (!cancelled) setVisitorsLoading(false)
      }
    }

    loadVisitors()
    return () => {
      cancelled = true
    }
  }, [visitorsOpen, resetOpen, reloadKey, onUnauthorized])

  // Live presence: poll while the studio is visible and refresh right away
  // when the tab returns from the background.
  useEffect(() => {
    let cancelled = false

    const loadLive = async () => {
      if (document.visibilityState === 'hidden') return
      try {
        const response = await visitService.getLive()
        if (!cancelled) setLive(response.data)
      } catch (err) {
        if (!cancelled && err.status === 401) onUnauthorized()
      }
    }

    loadLive()
    const timer = window.setInterval(loadLive, LIVE_POLL_MS)
    const onVisibility = () => {
      if (document.visibilityState === 'visible') loadLive()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelled = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [reloadKey, onUnauthorized])

  // Escape closes the topmost popup and body scroll is paused while one is open.
  useEffect(() => {
    if (!visitorsOpen && !resetOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (resetOpen) {
        if (!resetting) setResetOpen(false)
        return
      }
      if (selectedId) {
        setSelectedId(null)
      } else {
        setVisitorsOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [visitorsOpen, resetOpen, selectedId, resetting])

  useEffect(() => {
    if (!visitorsOpen && !resetOpen) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [visitorsOpen, resetOpen])

  useEffect(() => {
    if (!notice) return undefined
    const timer = window.setTimeout(() => setNotice(''), 4500)
    return () => window.clearTimeout(timer)
  }, [notice])

  const refresh = () => {
    setLoading(true)
    setError(null)
    setVisitorsError(null)
    setReloadKey((key) => key + 1)
  }

  const openVisitors = () => {
    setSelectedId(null)
    setVisitorsError(null)
    setVisitorsOpen(true)
  }

  const closeVisitors = () => {
    setVisitorsOpen(false)
    setSelectedId(null)
  }

  const closeReset = () => {
    if (resetting) return
    setResetOpen(false)
    setResetStep('warn')
    setResetInput('')
    setResetError(null)
  }

  const openReset = () => {
    setResetStep('warn')
    setResetInput('')
    setResetError(null)
    setResetOpen(true)
  }

  const confirmReset = async () => {
    if (resetInput.trim().toUpperCase() !== RESET_PHRASE || resetting) return
    setResetting(true)
    setResetError(null)
    try {
      const response = await visitService.clearAll()
      const deleted = response?.data?.deleted ?? 0
      setResetting(false)
      setResetOpen(false)
      setResetStep('warn')
      setResetInput('')
      setVisitorsOpen(false)
      setSelectedId(null)
      setVisitors(null)
      setLive({ online: 0, visitors: [] })
      setLoading(true)
      setReloadKey((key) => key + 1)
      setNotice(
        deleted > 0
          ? `Visitor history cleared — ${deleted} record${deleted === 1 ? '' : 's'} removed.`
          : 'Visitor history is already empty.',
      )
    } catch (err) {
      setResetting(false)
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      setResetError(err.message)
    }
  }

  const copyIp = async (visitor) => {
    if (!visitor.ip) return
    try {
      await navigator.clipboard.writeText(visitor.ip)
      setCopiedId(visitor.id)
      window.setTimeout(() => {
        setCopiedId((current) => (current === visitor.id ? null : current))
      }, 1600)
    } catch {
      // Clipboard permissions may be blocked; the IP stays visible in the popup.
    }
  }

  const days = stats?.last7Days ?? []
  const maxVisits = Math.max(1, ...days.map((day) => day.visits))
  const visitorList = visitors?.visitors ?? []
  const liveList = live?.visitors ?? []
  const onlineCount = live?.online ?? stats?.onlineVisitors ?? 0
  const onlineIds = new Set(liveList.map((visitor) => visitor.id))
  const selectedVisitor = visitorList.find((visitor) => visitor.id === selectedId) ?? null
  const resetReady = resetInput.trim().toUpperCase() === RESET_PHRASE

  const closeOnBackdrop = (event, close) => {
    if (event.target === event.currentTarget) close()
  }

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-ink-card/70 p-5 backdrop-blur-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl leading-tight text-parchment">Visitor insights</h2>
          <p className="mt-0.5 text-xs text-mist">
            Live traffic on your public portfolio, tracked from the first visit.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openVisitors}
            aria-haspopup="dialog"
            aria-expanded={visitorsOpen}
            aria-controls="all-visitors"
            className="rounded-lg border border-gold/35 px-3.5 py-2 text-xs font-semibold text-gold-light transition-colors hover:border-gold/60 hover:bg-gold/10"
          >
            View all visitors
          </button>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="rounded-lg border border-white/10 px-3.5 py-2 text-xs font-semibold text-parchment transition-colors hover:border-gold/50 hover:text-gold-light disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : '↻ Refresh'}
          </button>
          <button
            type="button"
            onClick={openReset}
            aria-haspopup="dialog"
            aria-label="Reset all visitor history"
            className="rounded-lg border border-red-400/25 px-3.5 py-2 text-xs font-semibold text-red-200/85 transition-colors hover:border-red-400/50 hover:bg-red-500/10 hover:text-red-200"
          >
            Reset history
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-300/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-100"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="rounded-md p-1 text-emerald-100/70 transition-colors hover:text-emerald-100"
            aria-label="Dismiss notice"
          >
            <CloseIcon />
          </button>
        </div>
      )}

      {loading && !stats && <Loader label="Loading visitor stats..." />}

      {error && !loading && (
        <div className="rounded-xl border border-red-400/25 bg-red-500/[0.06] p-4">
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

      {stats && (
        <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {STAT_CARDS.map((card) => {
              const value = card.live ? onlineCount : (stats[card.key] ?? 0)
              return (
                <div
                  key={card.key}
                  className="rounded-2xl border border-white/[0.07] bg-ink/60 px-4 py-3.5"
                >
                  <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-mist/70">
                    {card.live && (
                      <span className="relative flex h-2 w-2" aria-hidden="true">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                      </span>
                    )}
                    {card.label}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-serif text-3xl leading-none text-gold-light">
                      {value}
                    </span>
                    <span className="text-[11px] text-mist/70">{card.hint}</span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-ink/60 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-mist/70">
                Last 7 days
              </p>
              <p className="text-[11px] text-mist/70">
                Peak: <span className="font-semibold text-gold-light">{maxVisits}</span>
              </p>
            </div>

            <div className="flex items-end gap-2 sm:gap-3">
              {days.map((day, index) => {
                const isToday = index === days.length - 1
                const height = day.visits > 0 ? Math.max(8, Math.round((day.visits / maxVisits) * 100)) : 3
                return (
                  <div key={day.date} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                    <span className="font-mono text-[10px] text-mist">{day.visits}</span>
                    <div className="flex h-24 w-full items-end justify-center">
                      <div
                        title={`${day.date}: ${day.visits} visit${day.visits === 1 ? '' : 's'}`}
                        className={`w-full max-w-8 rounded-t-sm transition-all duration-500 ${
                          isToday
                            ? 'bg-gradient-to-t from-gold-dark to-gold-light'
                            : 'bg-gradient-to-t from-[#3b4a66] to-[#7f95bd]'
                        }`}
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-medium ${
                        isToday ? 'text-gold-light' : 'text-mist/65'
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 overflow-hidden rounded-2xl border border-white/[0.07] bg-ink/60">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-mist/70">
                Live now
              </p>
              <p className="mt-0.5 text-sm text-parchment">
                {onlineCount === 0
                  ? 'No one is browsing the portfolio right now.'
                  : `${onlineCount} ${onlineCount === 1 ? 'viewer is' : 'viewers are'} on the site right now.`}
              </p>
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-[0.16em] text-mist/55">
            refreshes every {Math.round(LIVE_POLL_MS / 1000)}s
          </span>
        </div>

        {liveList.length > 0 && (
          <ul className="divide-y divide-white/[0.06]">
            {liveList.slice(0, LIVE_PREVIEW_COUNT).map((viewer) => (
              <li
                key={viewer.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[11px] sm:px-5"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-300/25 bg-emerald-400/10 text-[8px] font-semibold uppercase tracking-wide text-emerald-200">
                  {DEVICE_MARK[viewer.device] ?? '??'}
                </span>
                <span className="font-mono text-parchment">
                  {viewer.ip || 'Anonymous visitor'}
                </span>
                <span className="text-mist/75">
                  {viewer.browser} on {viewer.os} · {viewer.device}
                </span>
                <span className="rounded-md border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-mist">
                  {viewer.path}
                </span>
                <span className="ml-auto whitespace-nowrap text-emerald-200/90">
                  Active {formatAgo(viewer.lastSeenAt)}
                </span>
              </li>
            ))}
            {liveList.length > LIVE_PREVIEW_COUNT && (
              <li className="px-4 py-2 text-[11px] text-mist/75 sm:px-5">
                +{liveList.length - LIVE_PREVIEW_COUNT} more online —{' '}
                <button
                  type="button"
                  onClick={openVisitors}
                  className="font-semibold text-gold-light underline-offset-2 hover:underline"
                >
                  open the visitor directory
                </button>
              </li>
            )}
          </ul>
        )}
      </div>

      {/* Visitor directory popup — keeps the main studio page compact */}
      {visitorsOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6"
            onMouseDown={(event) => closeOnBackdrop(event, closeVisitors)}
          >
          <div
            id="all-visitors"
            role="dialog"
            aria-modal="true"
            aria-labelledby="visitors-dialog-title"
            className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-gold/25 bg-[#0a1120] shadow-2xl shadow-black/60 sm:max-h-[86vh] sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4 sm:px-6">
              <div className="min-w-0">
                {selectedVisitor ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-light transition-colors hover:text-parchment"
                    >
                      ← All visitors
                    </button>
                    <h3
                      id="visitors-dialog-title"
                      className="font-serif text-2xl leading-tight text-parchment"
                    >
                      Visitor details
                    </h3>
                    <p className="mt-1 break-all font-mono text-xs text-mist">
                      {selectedVisitor.ip || 'IP not recorded'}
                    </p>
                  </>
                ) : (
                  <>
                    <h3
                      id="visitors-dialog-title"
                      className="font-serif text-2xl leading-tight text-parchment"
                    >
                      All visitors
                    </h3>
                    <p className="mt-1 text-xs text-mist">
                      {visitors
                        ? `${visitors.totalVisitors} visitor${visitors.totalVisitors === 1 ? '' : 's'} · ${visitors.totalVisits} visit${visitors.totalVisits === 1 ? '' : 's'} · ${visitors.uniqueIps} unique IP${visitors.uniqueIps === 1 ? '' : 's'}`
                        : 'Every visitor who has opened your portfolio.'}
                    </p>
                  </>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {visitors && visitors.returningVisitors > 0 && !selectedVisitor && (
                  <span className="hidden rounded-full border border-gold/25 bg-gold/[0.08] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-light sm:inline-flex">
                    {visitors.returningVisitors} returning
                  </span>
                )}
                <button
                  type="button"
                  onClick={closeVisitors}
                  className="rounded-lg border border-white/10 p-2 text-mist transition-colors hover:border-gold/40 hover:text-gold-light"
                  aria-label="Close visitor directory"
                >
                  <CloseIcon />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {!selectedVisitor && (
                <>
                  {visitorsLoading && !visitors && (
                    <div className="p-5">
                      <Loader label="Loading visitors..." />
                    </div>
                  )}

                  {visitorsError && !visitorsLoading && (
                    <div className="p-4 sm:p-5">
                      <div className="rounded-xl border border-red-400/25 bg-red-500/[0.06] p-4">
                        <p className="text-sm text-red-300">{visitorsError}</p>
                      </div>
                    </div>
                  )}

                  {visitors && !visitorsLoading && visitorList.length === 0 && (
                    <p className="px-5 py-8 text-sm text-mist sm:px-6">
                      No visits have been recorded yet. Share your portfolio link and new
                      visitors will appear here.
                    </p>
                  )}

                  {visitorList.length > 0 && (
                    <ul className="divide-y divide-white/[0.06]">
                      {visitorList.map((visitor) => {
                        const isOnline = visitor.online || onlineIds.has(visitor.id)
                        return (
                          <li key={visitor.id}>
                            <button
                              type="button"
                              onClick={() => setSelectedId(visitor.id)}
                              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.04] sm:px-6"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[9px] font-semibold uppercase tracking-wide text-gold-light">
                                {DEVICE_MARK[visitor.device] ?? '??'}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span className="font-mono text-sm font-medium text-parchment">
                                    {visitor.ip || 'IP not recorded'}
                                  </span>
                                  {isOnline && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-emerald-200">
                                      <span
                                        className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                                        aria-hidden="true"
                                      />
                                      Online
                                    </span>
                                  )}
                                  {visitor.returning && (
                                    <span className="rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-gold-light">
                                      Returning
                                    </span>
                                  )}
                                  {visitor.sharedIpVisitors > 1 && (
                                    <span className="rounded-full border border-sky-300/25 bg-sky-400/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-sky-200">
                                      Shared IP · {visitor.sharedIpVisitors}
                                    </span>
                                  )}
                                </span>
                                <span className="mt-0.5 block truncate text-[11px] text-mist/80">
                                  {visitor.browser} on {visitor.os} · {visitor.device} · Last seen{' '}
                                  {formatDateTime(visitor.lastSeenAt || visitor.lastVisit)}
                                </span>
                              </span>
                              <span className="shrink-0 text-right">
                                <span className="block font-serif text-2xl leading-none text-gold-light">
                                  {visitor.visits}
                                </span>
                                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-mist/65">
                                  {visitor.visits === 1 ? 'visit' : 'visits'}
                                </span>
                              </span>
                              <span aria-hidden="true" className="shrink-0 text-lg text-mist/60">
                                ›
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </>
              )}

              {selectedVisitor && (
                <div className="px-5 py-5 sm:px-6">
                  <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Detail label="IP address">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="break-all font-mono text-parchment">
                          {selectedVisitor.ip || 'Not recorded'}
                        </span>
                        {selectedVisitor.ip && (
                          <button
                            type="button"
                            onClick={() => copyIp(selectedVisitor)}
                            className="rounded-md border border-white/10 px-2 py-0.5 text-[10px] font-semibold text-mist transition-colors hover:border-gold/40 hover:text-gold-light"
                          >
                            {copiedId === selectedVisitor.id ? 'Copied' : 'Copy IP'}
                          </button>
                        )}
                      </span>
                    </Detail>
                    <Detail label="Number of visits">
                      {selectedVisitor.visits} total ·{' '}
                      {selectedVisitor.returning ? 'returning visitor' : 'first-time visitor'}
                    </Detail>
                    <Detail label="Visitor ID">
                      <span className="break-all font-mono text-[11px]">
                        {selectedVisitor.visitorId}
                      </span>
                    </Detail>
                    <Detail label="Device">{selectedVisitor.device}</Detail>
                    <Detail label="Browser">{selectedVisitor.browser}</Detail>
                    <Detail label="Operating system">{selectedVisitor.os}</Detail>
                    <Detail label="First seen">
                      {formatDateTime(selectedVisitor.firstVisit)}
                    </Detail>
                    <Detail label="Last seen">
                      {formatDateTime(selectedVisitor.lastSeenAt || selectedVisitor.lastVisit)}
                    </Detail>
                    <Detail label="Last page">
                      <span className="break-all font-mono text-[11px]">
                        {selectedVisitor.lastPath}
                      </span>
                    </Detail>
                    {selectedVisitor.firstIp &&
                      selectedVisitor.firstIp !== selectedVisitor.ip && (
                        <Detail label="First IP">
                          <span className="break-all font-mono text-[11px]">
                            {selectedVisitor.firstIp}
                          </span>
                        </Detail>
                      )}
                    {selectedVisitor.referrer && (
                      <Detail label="Came from">
                        <span className="break-all">{selectedVisitor.referrer}</span>
                      </Detail>
                    )}
                    <Detail
                      label="Pages viewed"
                      className="sm:col-span-2 lg:col-span-3"
                    >
                      <span className="flex flex-wrap gap-1.5">
                        {selectedVisitor.paths.map((path) => (
                          <span
                            key={path}
                            className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[11px] text-mist"
                          >
                            {path}
                          </span>
                        ))}
                      </span>
                    </Detail>
                  </dl>

                  {selectedVisitor.sharedIpVisitors > 1 && (
                    <p className="mt-4 text-[11px] text-mist/70">
                      {selectedVisitor.sharedIpVisitors} different visitors have browsed from this
                      IP address. They are kept apart using their browser visitor ID and device
                      details.
                    </p>
                  )}

                  {selectedVisitor.userAgent && (
                    <p className="mt-4 break-all text-[10px] leading-relaxed text-mist/45">
                      {selectedVisitor.userAgent}
                    </p>
                  )}
                </div>
              )}
            </div>

            {!selectedVisitor && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-white/[0.02] px-5 py-3.5 sm:px-6">
                <p className="text-[11px] text-mist/70">
                  Visitor history lives here so the main studio stays uncluttered.
                </p>
                <button
                  type="button"
                  onClick={openReset}
                  className="rounded-lg border border-red-400/25 px-3 py-1.5 text-[11px] font-semibold text-red-200/85 transition-colors hover:border-red-400/50 hover:bg-red-500/10 hover:text-red-200"
                >
                  Reset history
                </button>
              </div>
            )}
          </div>
          </div>,
          document.body,
        )}

      {/* Two-phase reset confirmation popup */}
      {resetOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onMouseDown={(event) => closeOnBackdrop(event, closeReset)}
          >
            <div
              role="alertdialog"
            aria-modal="true"
            aria-labelledby="reset-history-title"
            aria-describedby="reset-history-desc"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-red-400/25 bg-[#0a1120] shadow-2xl shadow-black/70"
          >
            <div className="flex items-start gap-3 border-b border-white/[0.08] px-5 py-4">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-red-400/30 bg-red-500/10 text-red-200">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <path d="M4 7h16M9 7V5h6v2M6.5 7l.8 12h9.4l.8-12M10 11v5M14 11v5" />
                </svg>
              </span>
              <div className="min-w-0">
                <h3
                  id="reset-history-title"
                  className="font-serif text-xl leading-tight text-parchment"
                >
                  {resetStep === 'warn' ? 'Reset visitor history?' : 'Confirm permanent reset'}
                </h3>
                <p id="reset-history-desc" className="mt-1 text-xs leading-relaxed text-mist">
                  {resetStep === 'warn'
                    ? 'This wipes the entire visitor directory so tracking starts fresh.'
                    : 'This action cannot be undone. Type the word below to delete everything.'}
                </p>
              </div>
            </div>

            <div className="px-5 py-4">
              {resetStep === 'warn' ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-red-400/20 bg-red-500/[0.06] px-4 py-3 text-xs leading-relaxed text-red-100/90">
                    Every recorded visit, visit count, IP address, browser/device detail and live
                    presence entry will be permanently deleted.
                    {visitors && (
                      <>
                        {' '}
                        Currently stored:{' '}
                        <span className="font-semibold text-parchment">
                          {visitors.totalVisitors} visitor
                          {visitors.totalVisitors === 1 ? '' : 's'}
                        </span>{' '}
                        and{' '}
                        <span className="font-semibold text-parchment">
                          {visitors.totalVisits} visit
                          {visitors.totalVisits === 1 ? '' : 's'}
                        </span>
                        .
                      </>
                    )}
                  </div>
                  {visitorsError && (
                    <p className="text-xs text-amber-200/90">
                      Counts could not be loaded ({visitorsError}), but all stored history will
                      still be deleted.
                    </p>
                  )}
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={closeReset}
                      className="rounded-lg border border-white/10 px-3.5 py-2 text-xs font-semibold text-parchment transition-colors hover:border-gold/40 hover:text-gold-light"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setResetStep('confirm')
                        setResetInput('')
                        setResetError(null)
                      }}
                      className="rounded-lg border border-red-400/40 bg-red-500/15 px-3.5 py-2 text-xs font-semibold text-red-100 transition-colors hover:bg-red-500/25"
                    >
                      Continue
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault()
                    confirmReset()
                  }}
                  className="space-y-3"
                >
                  <label
                    htmlFor="reset-history-input"
                    className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-mist/75"
                  >
                    Type {RESET_PHRASE} to confirm
                  </label>
                  <input
                    id="reset-history-input"
                    type="text"
                    value={resetInput}
                    onChange={(event) => setResetInput(event.target.value)}
                    autoFocus
                    autoComplete="off"
                    spellCheck={false}
                    disabled={resetting}
                    placeholder={RESET_PHRASE}
                    className="w-full rounded-xl border border-white/12 bg-ink/70 px-3.5 py-2.5 font-mono text-sm tracking-[0.18em] text-parchment outline-none transition-colors placeholder:text-mist/30 focus:border-red-400/60 focus:ring-2 focus:ring-red-400/20 disabled:opacity-60"
                  />
                  {resetError && (
                    <p className="rounded-lg border border-red-400/25 bg-red-500/[0.08] px-3 py-2 text-xs text-red-200">
                      {resetError}
                    </p>
                  )}
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setResetStep('warn')
                        setResetInput('')
                        setResetError(null)
                      }}
                      disabled={resetting}
                      className="rounded-lg border border-white/10 px-3.5 py-2 text-xs font-semibold text-parchment transition-colors hover:border-gold/40 hover:text-gold-light disabled:opacity-50"
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      disabled={!resetReady || resetting}
                      className="rounded-lg border border-red-400/50 bg-red-500/20 px-3.5 py-2 text-xs font-semibold text-red-100 transition-colors hover:bg-red-500/30 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {resetting ? 'Resetting...' : 'Delete all history'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>,
          document.body,
        )}
    </section>
  )
}

export default VisitStats
