import { useCallback, useEffect, useState } from 'react'
import { visitService } from '../../services/visitService'
import Loader from '../common/Loader'

const STAT_CARDS = [
  { key: 'onlineVisitors', label: 'Online now', hint: 'Active in the last 2 min', live: true },
  { key: 'totalVisits', label: 'Total visits', hint: 'All time' },
  { key: 'uniqueVisitors', label: 'Unique visitors', hint: 'Distinct browsers' },
  { key: 'todayVisits', label: 'Today', hint: 'Since midnight' },
]

const LIVE_POLL_MS = 20 * 1000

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

  useEffect(() => {
    if (!visitorsOpen) return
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
  }, [visitorsOpen, reloadKey, onUnauthorized])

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

  const refresh = () => {
    setLoading(true)
    setError(null)
    setVisitorsError(null)
    setReloadKey((key) => key + 1)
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
      // Clipboard permissions may be blocked; the IP stays visible in the row.
    }
  }

  const days = stats?.last7Days ?? []
  const maxVisits = Math.max(1, ...days.map((day) => day.visits))
  const visitorList = visitors?.visitors ?? []
  const liveList = live?.visitors ?? []
  const onlineCount = live?.online ?? stats?.onlineVisitors ?? 0
  const onlineIds = new Set(liveList.map((visitor) => visitor.id))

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
            onClick={() => setVisitorsOpen((open) => !open)}
            aria-expanded={visitorsOpen}
            aria-controls="all-visitors"
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              visitorsOpen
                ? 'border-gold/60 bg-gold/10 text-gold-light'
                : 'border-gold/35 text-gold-light hover:border-gold/60 hover:bg-gold/10'
            }`}
          >
            {visitorsOpen ? 'Hide all visitors' : 'View all visitors'}
          </button>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="rounded-lg border border-white/10 px-3.5 py-2 text-xs font-semibold text-parchment transition-colors hover:border-gold/50 hover:text-gold-light disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : '↻ Refresh'}
          </button>
        </div>
      </div>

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
            {liveList.map((viewer) => (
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
          </ul>
        )}
      </div>

      {visitorsOpen && (
        <div
          id="all-visitors"
          className="mt-4 overflow-hidden rounded-2xl border border-white/[0.07] bg-ink/60"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3.5 sm:px-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-mist/70">
                All visitors
              </p>
              <p className="mt-1 text-sm text-parchment">
                {visitors
                  ? `${visitors.totalVisitors} visitor${visitors.totalVisitors === 1 ? '' : 's'} · ${visitors.totalVisits} visit${visitors.totalVisits === 1 ? '' : 's'} · ${visitors.uniqueIps} unique IP${visitors.uniqueIps === 1 ? '' : 's'}`
                  : 'Every visitor who has opened your portfolio.'}
              </p>
            </div>
            {visitors && visitors.returningVisitors > 0 && (
              <span className="rounded-full border border-gold/25 bg-gold/[0.08] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-light">
                {visitors.returningVisitors} returning
              </span>
            )}
          </div>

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
            <p className="px-4 py-6 text-sm text-mist sm:px-5">
              No visits have been recorded yet. Share your portfolio link and new visitors will
              appear here.
            </p>
          )}

          {visitorList.length > 0 && (
            <ul className="divide-y divide-white/[0.06]">
              {visitorList.map((visitor) => {
                const isOpen = selectedId === visitor.id
                const isOnline = visitor.online || onlineIds.has(visitor.id)
                return (
                  <li key={visitor.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(isOpen ? null : visitor.id)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03] sm:px-5"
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
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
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
                      <span
                        aria-hidden="true"
                        className={`shrink-0 text-lg text-mist/60 transition-transform ${
                          isOpen ? 'rotate-90' : ''
                        }`}
                      >
                        ›
                      </span>
                    </button>

                    {isOpen && (
                      <div className="border-t border-white/[0.06] bg-ink/45 px-4 py-4 sm:px-5">
                        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          <Detail label="IP address">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="break-all font-mono text-parchment">
                                {visitor.ip || 'Not recorded'}
                              </span>
                              {visitor.ip && (
                                <button
                                  type="button"
                                  onClick={() => copyIp(visitor)}
                                  className="rounded-md border border-white/10 px-2 py-0.5 text-[10px] font-semibold text-mist transition-colors hover:border-gold/40 hover:text-gold-light"
                                >
                                  {copiedId === visitor.id ? 'Copied' : 'Copy IP'}
                                </button>
                              )}
                            </span>
                          </Detail>
                          <Detail label="Number of visits">
                            {visitor.visits} total ·{' '}
                            {visitor.returning ? 'returning visitor' : 'first-time visitor'}
                          </Detail>
                          <Detail label="Visitor ID">
                            <span className="break-all font-mono text-[11px]">
                              {visitor.visitorId}
                            </span>
                          </Detail>
                          <Detail label="Device">{visitor.device}</Detail>
                          <Detail label="Browser">{visitor.browser}</Detail>
                          <Detail label="Operating system">{visitor.os}</Detail>
                          <Detail label="First seen">{formatDateTime(visitor.firstVisit)}</Detail>
                          <Detail label="Last seen">
                            {formatDateTime(visitor.lastSeenAt || visitor.lastVisit)}
                          </Detail>
                          <Detail label="Last page">
                            <span className="break-all font-mono text-[11px]">
                              {visitor.lastPath}
                            </span>
                          </Detail>
                          {visitor.firstIp && visitor.firstIp !== visitor.ip && (
                            <Detail label="First IP">
                              <span className="break-all font-mono text-[11px]">
                                {visitor.firstIp}
                              </span>
                            </Detail>
                          )}
                          {visitor.referrer && (
                            <Detail label="Came from">
                              <span className="break-all">{visitor.referrer}</span>
                            </Detail>
                          )}
                          <Detail
                            label="Pages viewed"
                            className="sm:col-span-2 lg:col-span-3"
                          >
                            <span className="flex flex-wrap gap-1.5">
                              {visitor.paths.map((path) => (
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

                        {visitor.sharedIpVisitors > 1 && (
                          <p className="mt-3 text-[11px] text-mist/70">
                            {visitor.sharedIpVisitors} different visitors have browsed from this IP
                            address. They are kept apart using their browser visitor ID and device
                            details.
                          </p>
                        )}

                        {visitor.userAgent && (
                          <p className="mt-3 break-all text-[10px] leading-relaxed text-mist/45">
                            {visitor.userAgent}
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

export default VisitStats
