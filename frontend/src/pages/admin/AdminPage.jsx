import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminDashboard from '../../components/admin/AdminDashboard'
import AdminLogin from '../../components/admin/AdminLogin'
import Loader from '../../components/common/Loader'
import { authService } from '../../services/authService'

const hasResetToken = () => {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).has('reset')
}

const AdminPage = () => {
  const [authState, setAuthState] = useState(() =>
    hasResetToken() ? 'guest' : authService.getToken() ? 'checking' : 'guest',
  )
  const [username, setUsername] = useState('')

  useEffect(() => {
    if (authState !== 'checking') return undefined

    let cancelled = false
    authService
      .me()
      .then((response) => {
        if (cancelled) return
        setUsername(response.data.username)
        setAuthState('authed')
      })
      .catch(() => {
        if (cancelled) return
        authService.clearToken()
        setAuthState('guest')
      })

    return () => {
      cancelled = true
    }
  }, [authState])

  const handleLoginSuccess = useCallback((name) => {
    setUsername(name)
    setAuthState('authed')
  }, [])

  const handleLogout = useCallback(() => {
    authService.clearToken()
    setUsername('')
    setAuthState('guest')
  }, [])

  return (
    <div className="room-ambient relative min-h-screen overflow-hidden bg-ink text-parchment">
      <header className="relative z-10 border-b border-white/[0.06] bg-ink/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <Link
            to="/"
            className="inline-flex items-baseline gap-2 rounded-sm font-serif text-2xl leading-none text-parchment focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
          >
            SA<span className="text-gold">.</span>
            <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.28em] text-mist">
              Studio
            </span>
          </Link>
          <Link
            to="/"
            className="text-[11px] font-semibold uppercase tracking-[0.2em] text-mist transition-colors hover:text-gold-light"
          >
            ← Back to portfolio
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        {authState === 'checking' && <Loader label="Checking your session..." />}
        {authState === 'guest' && <AdminLogin onSuccess={handleLoginSuccess} />}
        {authState === 'authed' && (
          <AdminDashboard username={username} onLogout={handleLogout} />
        )}
      </main>
    </div>
  )
}

export default AdminPage
