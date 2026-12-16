import { useState } from 'react'
import { authService } from '../../services/authService'
import Button from '../common/Button'

const AdminLogin = ({ onSuccess }) => {
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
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

        <div>
          <label
            htmlFor="admin-username"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mist"
          >
            Username
          </label>
          <input
            id="admin-username"
            name="username"
            type="text"
            autoComplete="username"
            required
            value={form.username}
            onChange={handleChange}
            placeholder="admin"
            className="contact-input"
          />
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mist"
          >
            Password
          </label>
          <input
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={handleChange}
            placeholder="••••••••••••"
            className="contact-input"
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
    </div>
  )
}

export default AdminLogin
