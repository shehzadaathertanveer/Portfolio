import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { authService } from '../../services/authService'
import { ADMIN_EMAIL } from '../../utils/constants'
import Button from '../common/Button'
import PasswordInput from './PasswordInput'

const labelClass = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mist'

const AdminLogin = ({ onSuccess }) => {
  const [params, setParams] = useSearchParams()
  const resetToken = params.get('reset')
  const [view, setView] = useState('login')
  const [form, setForm] = useState({ username: ADMIN_EMAIL, password: '' })
  const [forgotEmail, setForgotEmail] = useState(ADMIN_EMAIL)
  const [resetForm, setResetForm] = useState({ password: '', confirm: '' })
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [forgotSent, setForgotSent] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const activeView = resetToken ? 'reset' : view

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleResetChange = (event) => {
    const { name, value } = event.target
    setResetForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    setNotice(null)
    try {
      const response = await authService.login(form)
      authService.setToken(response.data.token)
      onSuccess(response.data.username)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleForgotSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    setForgotSent(null)
    try {
      const response = await authService.forgotPassword(forgotEmail.trim())
      setForgotSent(response.message)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleResetSubmit = async (event) => {
    event.preventDefault()
    setError(null)
    if (resetForm.password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    if (resetForm.password !== resetForm.confirm) {
      setError('The two passwords do not match')
      return
    }
    setSubmitting(true)
    try {
      const response = await authService.resetPassword({
        token: resetToken,
        newPassword: resetForm.password,
      })
      setResetForm({ password: '', confirm: '' })
      setParams({}, { replace: true })
      setView('login')
      setNotice(response.message || 'Password updated. You can sign in now.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const clearResetAndGoLogin = () => {
    setError(null)
    setNotice(null)
    if (resetToken) setParams({}, { replace: true })
    setView('login')
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-xl border border-gold/40 bg-gradient-to-br from-gold/25 via-gold/[0.08] to-transparent shadow-[0_18px_40px_-18px_rgba(200,169,106,0.6)]">
          <span className="font-serif text-3xl leading-none text-gold-light">SA</span>
          <span
            className="absolute -inset-1.5 rounded-2xl border border-gold/15"
            aria-hidden="true"
          />
        </div>
        <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.34em] text-gold">
          Private studio
        </p>
      </div>

      {activeView === 'login' && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-white/[0.08] bg-ink-card/85 p-6 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.95)] backdrop-blur-sm sm:p-8"
        >
          <div>
            <h1 className="font-serif text-3xl leading-tight text-parchment">Welcome back</h1>
            <p className="mt-1.5 text-sm text-mist">
              Sign in to manage projects, messages and visitor insights.
            </p>
          </div>

          {notice && (
            <p
              role="status"
              className="rounded-xl border border-gold/35 bg-gold/[0.08] px-4 py-3 text-sm text-gold-light"
            >
              {notice}
            </p>
          )}

          <div>
            <label htmlFor="admin-username" className={labelClass}>
              Email
            </label>
            <input
              id="admin-username"
              name="username"
              type="email"
              autoComplete="username"
              required
              value={form.username}
              onChange={handleChange}
              placeholder={ADMIN_EMAIL}
              className="contact-input"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <label htmlFor="admin-password" className={`${labelClass} mb-0`}>
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setError(null)
                  setNotice(null)
                  setForgotSent(null)
                  setForgotEmail(form.username || ADMIN_EMAIL)
                  setView('forgot')
                }}
                className="text-[11px] font-semibold text-gold/85 transition-colors hover:text-gold-light focus-visible:outline-none focus-visible:underline"
              >
                Forgot password?
              </button>
            </div>
            <PasswordInput
              id="admin-password"
              name="password"
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>
      )}

      {activeView === 'forgot' && (
        <form
          onSubmit={handleForgotSubmit}
          className="space-y-5 rounded-2xl border border-white/[0.08] bg-ink-card/85 p-6 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.95)] backdrop-blur-sm sm:p-8"
        >
          <div>
            <h1 className="font-serif text-3xl leading-tight text-parchment">Forgot password</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-mist">
              Enter the admin email address and we&apos;ll send a secure reset link to that inbox.
            </p>
          </div>

          <div>
            <label htmlFor="admin-forgot-email" className={labelClass}>
              Email
            </label>
            <input
              id="admin-forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={forgotEmail}
              onChange={(event) => setForgotEmail(event.target.value)}
              placeholder={ADMIN_EMAIL}
              className="contact-input"
            />
          </div>

          {forgotSent && (
            <p
              role="status"
              className="rounded-xl border border-gold/35 bg-gold/[0.08] px-4 py-3 text-sm leading-relaxed text-gold-light"
            >
              {forgotSent}
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Sending link...' : 'Send Reset Link'}
          </Button>

          <button
            type="button"
            onClick={clearResetAndGoLogin}
            className="mx-auto block text-xs font-semibold uppercase tracking-[0.14em] text-mist transition-colors hover:text-gold-light"
          >
            ← Back to sign in
          </button>
        </form>
      )}

      {activeView === 'reset' && (
        <form
          onSubmit={handleResetSubmit}
          className="space-y-5 rounded-2xl border border-white/[0.08] bg-ink-card/85 p-6 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.95)] backdrop-blur-sm sm:p-8"
        >
          <div>
            <h1 className="font-serif text-3xl leading-tight text-parchment">Choose a new password</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-mist">
              Your reset link is valid for 30 minutes and can only be used once.
            </p>
          </div>

          <div>
            <label htmlFor="admin-reset-password" className={labelClass}>
              New password
            </label>
            <PasswordInput
              id="admin-reset-password"
              name="password"
              value={resetForm.password}
              onChange={handleResetChange}
              autoComplete="new-password"
              minLength={8}
              placeholder="At least 8 characters"
            />
          </div>

          <div>
            <label htmlFor="admin-reset-confirm" className={labelClass}>
              Confirm new password
            </label>
            <PasswordInput
              id="admin-reset-confirm"
              name="confirm"
              value={resetForm.confirm}
              onChange={handleResetChange}
              autoComplete="new-password"
              minLength={8}
              placeholder="Repeat the new password"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Updating password...' : 'Update Password'}
          </Button>

          <button
            type="button"
            onClick={clearResetAndGoLogin}
            className="mx-auto block text-xs font-semibold uppercase tracking-[0.14em] text-mist transition-colors hover:text-gold-light"
          >
            ← Back to sign in
          </button>
        </form>
      )}
    </div>
  )
}

export default AdminLogin
