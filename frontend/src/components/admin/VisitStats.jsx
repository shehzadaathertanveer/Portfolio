import { useCallback, useEffect, useState } from 'react'
import { visitService } from '../../services/visitService'
import Loader from '../common/Loader'

const STAT_CARDS = [
  { key: 'totalVisits', label: 'Total visits', hint: 'All time' },
  { key: 'uniqueVisitors', label: 'Unique visitors', hint: 'Distinct devices' },
  { key: 'todayVisits', label: 'Today', hint: 'Since midnight' },
]

const VisitStats = ({ onUnauthorized }) => {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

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

  const refresh = () => {
    setLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  const days = stats?.last7Days ?? []
  const maxVisits = Math.max(1, ...days.map((day) => day.visits))

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-ink-card/70 p-5 backdrop-blur-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl leading-tight text-parchment">Visitor insights</h2>
          <p className="mt-0.5 text-xs text-mist">
            Live traffic on your public portfolio, tracked from the first visit.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="rounded-lg border border-white/10 px-3.5 py-2 text-xs font-semibold text-parchment transition-colors hover:border-gold/50 hover:text-gold-light disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </div>

      {loading && !stats && <Loader label="Loading visitor stats..." />}

      {error && !loading && (
        <div className="rounded-xl border border-red-400/25 bg-red-500/[0.06] p-4">
          <p className="text-sm text-red-300">{error}</p>
        </div>
      )}

      {stats && (
        <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {STAT_CARDS.map((card) => (
              <div
                key={card.key}
                className="rounded-2xl border border-white/[0.07] bg-ink/60 px-4 py-3.5"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-mist/70">
                  {card.label}
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-serif text-3xl leading-none text-gold-light">
                    {stats[card.key] ?? 0}
                  </span>
                  <span className="text-[11px] text-mist/70">{card.hint}</span>
                </div>
              </div>
            ))}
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
    </section>
  )
}

export default VisitStats
