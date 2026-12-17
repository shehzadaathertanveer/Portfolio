import { useCallback, useEffect, useState } from 'react'
import { useCat } from '../../context/CatContext'
import { authService } from '../../services/authService'
import { settingService } from '../../services/settingService'
import { DEFAULT_SOCIALS } from '../../utils/constants'
import PasswordInput from './PasswordInput'

const labelClass = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mist'
const inputClass = 'contact-input'

const SOCIAL_FIELDS = [
  {
    key: 'github',
    label: 'GitHub URL',
    id: 'settings-github',
    type: 'url',
    placeholder: 'https://github.com/your-username',
    hint: 'Shown in the contact panel and footer.',
  },
  {
    key: 'linkedin',
    label: 'LinkedIn URL',
    id: 'settings-linkedin',
    type: 'url',
    placeholder: 'https://www.linkedin.com/in/your-profile',
    hint: 'Linked from the contact panel and footer.',
  },
  {
    key: 'email',
    label: 'Contact email',
    id: 'settings-email',
    type: 'email',
    placeholder: 'you@example.com',
    hint: 'Used for the public email link (contact form messages are emailed separately).',
  },
  {
    key: 'phone',
    label: 'Phone number',
    id: 'settings-phone',
    type: 'tel',
    placeholder: '+92 300 1234567',
    hint: 'Optional — leave empty to hide the phone link from the portfolio.',
  },
]

const SiteSettingsPanel = ({ onUnauthorized }) => {
  const { refresh } = useCat()
  const [socials, setSocials] = useState(DEFAULT_SOCIALS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)

  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' })
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordError, setPasswordError] = useState(null)
  const [passwordSaved, setPasswordSaved] = useState(null)

  const handleAuthError = useCallback(
    (err) => {
      if (err.status === 401) {
        onUnauthorized()
        return true
      }
      return false
    },
    [onUnauthorized],
  )

  useEffect(() => {
    let cancelled = false
    settingService
      .get()
      .then((response) => {
        if (cancelled) return
        const next = response.data?.socials ?? {}
        setSocials({ ...DEFAULT_SOCIALS, ...next })
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleSocialChange = (event) => {
    const { name, value } = event.target
    setSocials((prev) => ({ ...prev, [name]: value }))
    setSaved(false)
    setError(null)
  }

  const handleSocialsSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const response = await settingService.update({ socials })
      const next = response.data?.socials ?? socials
      setSocials({ ...DEFAULT_SOCIALS, ...next })
      await refresh()
      setSaved('Social links saved. The portfolio now uses these links.')
    } catch (err) {
      if (handleAuthError(err)) return
      const details = err.errors?.length ? ` (${err.errors.join('; ')})` : ''
      setError(`${err.message}${details}`)
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = (event) => {
    const { name, value } = event.target
    setPasswords((prev) => ({ ...prev, [name]: value }))
    setPasswordError(null)
    setPasswordSaved(null)
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()
    setPasswordError(null)
    setPasswordSaved(null)
    if (passwords.next.length < 8) {
      setPasswordError('New password must be at least 8 characters')
      return
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordError('The new passwords do not match')
      return
    }
    setPasswordSaving(true)
    try {
      const response = await authService.changePassword({
        currentPassword: passwords.current,
        newPassword: passwords.next,
      })
      setPasswords({ current: '', next: '', confirm: '' })
      setPasswordSaved(response.message || 'Password changed successfully')
    } catch (err) {
      if (handleAuthError(err)) return
      setPasswordError(err.message)
    } finally {
      setPasswordSaving(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form
        onSubmit={handleSocialsSubmit}
        className="rounded-2xl border border-white/[0.08] bg-ink-card/85 p-5 sm:p-6"
      >
        <div>
          <h2 className="font-serif text-2xl text-parchment">Social links &amp; contact</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-mist">
            These links power the contact panel and footer across the portfolio.
          </p>
        </div>

        {loading ? (
          <p className="mt-5 text-sm text-mist">Loading settings...</p>
        ) : (
          <div className="mt-5 space-y-4">
            {SOCIAL_FIELDS.map((field) => (
              <div key={field.key}>
                <label htmlFor={field.id} className={labelClass}>
                  {field.label}
                </label>
                <input
                  id={field.id}
                  name={field.key}
                  type={field.type}
                  value={socials[field.key] ?? ''}
                  onChange={handleSocialChange}
                  placeholder={field.placeholder}
                  className={inputClass}
                />
                <p className="mt-1.5 text-xs text-mist/65">{field.hint}</p>
              </div>
            ))}
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </p>
        )}
        {saved && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-gold/35 bg-gold/[0.08] px-4 py-3 text-sm text-gold-light"
          >
            {saved}
          </p>
        )}

        <button
          type="submit"
          id="settings-save-socials"
          disabled={saving || loading}
          className="mt-5 inline-flex items-center justify-center rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save Links'}
        </button>
      </form>

      <form
        onSubmit={handlePasswordSubmit}
        className="rounded-2xl border border-white/[0.08] bg-ink-card/85 p-5 sm:p-6"
      >
        <div>
          <h2 className="font-serif text-2xl text-parchment">Change password</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-mist">
            Your admin sign-in stays tied to the email address. Choose a strong password of at
            least 8 characters.
          </p>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="settings-current-password" className={labelClass}>
              Current password
            </label>
            <PasswordInput
              id="settings-current-password"
              name="current"
              value={passwords.current}
              onChange={handlePasswordChange}
              autoComplete="current-password"
              placeholder="Current password"
            />
          </div>
          <div>
            <label htmlFor="settings-new-password" className={labelClass}>
              New password
            </label>
            <PasswordInput
              id="settings-new-password"
              name="next"
              value={passwords.next}
              onChange={handlePasswordChange}
              autoComplete="new-password"
              minLength={8}
              placeholder="At least 8 characters"
            />
          </div>
          <div>
            <label htmlFor="settings-confirm-password" className={labelClass}>
              Confirm new password
            </label>
            <PasswordInput
              id="settings-confirm-password"
              name="confirm"
              value={passwords.confirm}
              onChange={handlePasswordChange}
              autoComplete="new-password"
              minLength={8}
              placeholder="Repeat the new password"
            />
          </div>
        </div>

        {passwordError && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {passwordError}
          </p>
        )}
        {passwordSaved && (
          <p
            role="status"
            className="mt-4 rounded-xl border border-gold/35 bg-gold/[0.08] px-4 py-3 text-sm text-gold-light"
          >
            {passwordSaved}
          </p>
        )}

        <button
          type="submit"
          id="settings-save-password"
          disabled={passwordSaving}
          className="mt-5 inline-flex items-center justify-center rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-60"
        >
          {passwordSaving ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  )
}

export default SiteSettingsPanel
