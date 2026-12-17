import { useCallback, useEffect, useState } from 'react'
import { feedService } from '../../services/feedService'
import { settingService } from '../../services/settingService'
import { useCat } from '../../context/CatContext'
import Loader from '../common/Loader'

const FEED_CARDS = [
  { key: 'totalFeeds', label: 'Total feeds', hint: 'Treats eaten' },
  { key: 'uniqueFeeders', label: 'Unique feeders', hint: 'Distinct visitors' },
  { key: 'todayFeeds', label: 'Today', hint: 'Since midnight' },
]

/**
 * Studio panel for the studio cat: rename her across the whole site and see
 * how many visitors have fed her a treat.
 */
const LunaPanel = ({ onUnauthorized }) => {
  const { catName, setCatName } = useCat()
  const [name, setName] = useState(catName)
  const [saving, setSaving] = useState(false)
  const [nameError, setNameError] = useState(null)
  const [saved, setSaved] = useState(false)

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

    const load = async () => {
      try {
        const [statsResponse, settingsResponse] = await Promise.all([
          feedService.getStats(),
          settingService.get(),
        ])
        if (cancelled) return
        setStats(statsResponse.data ?? null)
        const remoteName = settingsResponse.data?.catName
        if (remoteName) {
          setName(remoteName)
          setCatName(remoteName)
        }
        setError(null)
      } catch (err) {
        if (!cancelled) handleError(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [reloadKey, handleError, setCatName])

  const refresh = () => {
    setLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  const handleSaveName = async (event) => {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setNameError('The cat needs a name.')
      return
    }
    setSaving(true)
    setNameError(null)
    setSaved(false)
    try {
      const response = await settingService.update({ catName: trimmed })
      const updated = response.data?.catName ?? trimmed
      setCatName(updated)
      setName(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 2600)
    } catch (err) {
      if (err.status === 401) {
        onUnauthorized()
        return
      }
      setNameError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const days = stats?.last7Days ?? []
  const maxFeeds = Math.max(1, ...days.map((day) => day.feeds ?? 0))

  return (
    <div className="grid gap-5">
      <section className="rounded-2xl border border-white/[0.08] bg-ink-card/70 p-5 backdrop-blur-sm sm:p-6">
        <h2 className="font-serif text-2xl leading-tight text-parchment">The studio cat</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-mist">
          This name is shared everywhere — the sill in the castle intro, the intro hero, the
          guide banner and the 404 page.
        </p>

        <form onSubmit={handleSaveName} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="cat-name"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mist"
            >
              Cat name
            </label>
            <input
              id="cat-name"
              name="catName"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={24}
              minLength={1}
              required
              placeholder="Luna"
              className="contact-input"
              autoComplete="off"
            />
          </div>
          <button
            type="submit"
            id="cat-name-save"
            disabled={saving}
            className="rounded-lg bg-gold px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-ink transition-colors hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save name'}
          </button>
        </form>

        {nameError && (
          <p role="alert" className="mt-3 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
            {nameError}
          </p>
        )}
        {saved && (
          <p role="status" className="mt-3 rounded-xl border border-gold/35 bg-gold/[0.08] px-4 py-2.5 text-sm text-gold-light">
            Saved — she now answers to {catName}.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-white/[0.08] bg-ink-card/70 p-5 backdrop-blur-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl leading-tight text-parchment">Treats fed to {catName}</h2>
            <p className="mt-0.5 text-xs text-mist">
              Every time a visitor plays the feeding game and she eats the treat, it lands here.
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

        {loading && !stats && <Loader label="Loading feed stats..." />}

        {error && !loading && (
          <div className="rounded-xl border border-red-400/25 bg-red-500/[0.06] p-4">
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        {stats && (
          <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {FEED_CARDS.map((card) => (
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
                  Peak: <span className="font-semibold text-gold-light">{maxFeeds}</span>
                </p>
              </div>

              <div className="flex items-end gap-2 sm:gap-3">
                {days.map((day, index) => {
                  const isToday = index === days.length - 1
                  const feeds = day.feeds ?? 0
                  const height = feeds > 0 ? Math.max(8, Math.round((feeds / maxFeeds) * 100)) : 3
                  return (
                    <div key={day.date} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                      <span className="font-mono text-[10px] text-mist">{feeds}</span>
                      <div className="flex h-24 w-full items-end justify-center">
                        <div
                          title={`${day.date}: ${feeds} treat${feeds === 1 ? '' : 's'}`}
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
    </div>
  )
}

export default LunaPanel
