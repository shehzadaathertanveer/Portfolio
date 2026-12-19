import { useCallback, useEffect, useState } from 'react'
import { contactService } from '../../services/contactService'
import Button from '../common/Button'
import Loader from '../common/Loader'

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const EMAIL_BADGES = {
  sent: {
    label: 'Emailed',
    className: 'border-emerald-300/25 bg-emerald-400/10 text-emerald-200',
  },
  pending: {
    label: 'Emailing…',
    className: 'border-amber-300/25 bg-amber-400/10 text-amber-200',
  },
  failed: {
    label: 'Email failed',
    className: 'border-red-400/25 bg-red-500/10 text-red-300',
  },
  skipped: {
    label: 'Email not configured',
    className: 'border-white/15 bg-white/[0.04] text-mist',
  },
}

const MessageInbox = ({ onUnauthorized }) => {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState(null)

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

    const loadMessages = async () => {
      try {
        const response = await contactService.getAll()
        if (cancelled) return
        setMessages(response.data ?? [])
        setError(null)
      } catch (err) {
        if (!cancelled) handleError(err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadMessages()
    return () => {
      cancelled = true
    }
  }, [reloadKey, handleError])

  const refresh = () => {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  const handleMarkRead = async (message) => {
    setBusyId(message.id)
    try {
      const response = await contactService.markAsRead(message.id)
      setMessages((prev) =>
        prev.map((item) => (item.id === message.id ? response.data : item)),
      )
    } catch (err) {
      handleError(err)
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (message) => {
    if (!window.confirm(`Delete the message from ${message.name}?`)) return
    setBusyId(message.id)
    try {
      await contactService.remove(message.id)
      setMessages((prev) => prev.filter((item) => item.id !== message.id))
    } catch (err) {
      handleError(err)
    } finally {
      setBusyId(null)
    }
  }

  const handleResend = async (message) => {
    setBusyId(message.id)
    setNotice(null)
    try {
      const response = await contactService.resend(message.id)
      const updated = response.data
      setMessages((prev) =>
        prev.map((item) => (item.id === message.id ? updated : item)),
      )
      setNotice({
        id: message.id,
        ok: updated.emailStatus === 'sent',
        text:
          updated.emailStatus === 'sent'
            ? `Notification email sent${updated.emailProvider ? ` via ${updated.emailProvider}` : ''}.`
            : updated.emailStatus === 'skipped'
              ? 'No email provider is configured on the server yet.'
              : `Email still failed: ${updated.emailError || 'unknown error'}`,
      })
    } catch (err) {
      handleError(err)
    } finally {
      setBusyId(null)
    }
  }

  const unreadCount = messages.filter((message) => !message.read).length

  return (
    <section>
      <div className="mb-6">
        <h2 className="font-serif text-3xl leading-tight text-parchment">
          Messages{' '}
          <span className="ml-1 align-middle rounded-full border border-gold/25 bg-gold/[0.08] px-2.5 py-0.5 font-sans text-xs font-semibold text-gold-light">
            {messages.length}
          </span>
          {unreadCount > 0 && (
            <span className="ml-2 align-middle rounded-full bg-gold px-2.5 py-0.5 font-sans text-xs font-semibold text-ink">
              {unreadCount} unread
            </span>
          )}
        </h2>
        <p className="mt-1 text-sm text-mist">
          Messages sent through the contact form land here.
        </p>
      </div>

      {loading && <Loader label="Loading messages..." />}

      {!loading && error && (
        <div className="rounded-2xl border border-red-400/25 bg-red-500/[0.06] p-5">
          <p className="text-sm text-red-300">{error}</p>
          <Button variant="outline" className="mt-4" onClick={refresh}>
            Try Again
          </Button>
        </div>
      )}

      {!loading && !error && messages.some((message) => ['failed', 'skipped'].includes(message.emailStatus)) && (
        <div className="mb-4 rounded-2xl border border-amber-300/25 bg-amber-400/[0.06] p-4 text-sm text-amber-100">
          <p className="font-semibold">Notification emails are not being delivered.</p>
          <p className="mt-1 leading-relaxed text-amber-100/75">
            Add <code className="rounded bg-black/30 px-1">RESEND_API_KEY</code> (or{' '}
            <code className="rounded bg-black/30 px-1">BREVO_API_KEY</code> +{' '}
            <code className="rounded bg-black/30 px-1">MAIL_FROM</code>) to the server
            environment, then use <strong>Resend email</strong> on a message below.
          </p>
        </div>
      )}

      {!loading && !error && messages.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gold/25 bg-ink-card/50 p-10 text-center">
          <p className="font-serif text-2xl text-parchment">No messages yet.</p>
          <p className="mt-2 text-sm text-mist">
            When someone uses the contact form, their note will appear here.
          </p>
        </div>
      )}

      {!loading && !error && messages.length > 0 && (
        <ul className="space-y-3">
          {messages.map((message) => {
            const emailBadge = EMAIL_BADGES[message.emailStatus]
            const emailTitle =
              message.emailStatus === 'failed'
                ? message.emailError || 'The notification email could not be delivered.'
                : message.emailStatus === 'sent'
                  ? `Delivered${message.emailProvider ? ` via ${message.emailProvider}` : ''}`
                  : undefined
            return (
            <li
              key={message.id}
              className={`rounded-2xl border p-5 backdrop-blur-sm transition-colors ${
                message.read
                  ? 'border-white/[0.08] bg-ink-card/60'
                  : 'border-gold/35 bg-gold/[0.05]'
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-xl leading-tight text-parchment">{message.name}</h3>
                    {!message.read && (
                      <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">
                        New
                      </span>
                    )}
                    {emailBadge && (
                      <span
                        title={emailTitle}
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${emailBadge.className}`}
                      >
                        {emailBadge.label}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-mist">
                    <a href={`mailto:${message.email}`} className="text-gold hover:text-gold-light">
                      {message.email}
                    </a>
                    <span className="mx-2 text-mist/40">·</span>
                    {dateFormatter.format(new Date(message.createdAt))}
                  </p>
                  {message.subject && (
                    <p className="mt-2 text-sm font-medium text-parchment/90">{message.subject}</p>
                  )}
                </div>

                <div className="flex shrink-0 gap-2">
                  {(message.emailStatus === 'failed' || message.emailStatus === 'skipped') && (
                    <button
                      type="button"
                      disabled={busyId === message.id}
                      onClick={() => handleResend(message)}
                      className="rounded-lg border border-gold/30 px-3 py-1.5 text-xs font-semibold text-gold-light transition-colors hover:border-gold hover:bg-gold/[0.08] disabled:opacity-50"
                    >
                      Resend email
                    </button>
                  )}
                  {!message.read && (
                    <button
                      type="button"
                      disabled={busyId === message.id}
                      onClick={() => handleMarkRead(message)}
                      className="rounded-lg border border-gold/30 px-3 py-1.5 text-xs font-semibold text-gold-light transition-colors hover:border-gold hover:bg-gold/[0.08] disabled:opacity-50"
                    >
                      Mark as read
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyId === message.id}
                    onClick={() => handleDelete(message)}
                    className="rounded-lg border border-red-400/25 px-3 py-1.5 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/10 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>

              <p className="mt-3 whitespace-pre-line border-t border-white/[0.06] pt-3 text-sm leading-relaxed text-mist">
                {message.message}
              </p>
              {notice?.id === message.id && (
                <p className={`mt-2 text-xs ${notice.ok ? 'text-emerald-300' : 'text-red-300'}`}>
                  {notice.text}
                </p>
              )}
            </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default MessageInbox
