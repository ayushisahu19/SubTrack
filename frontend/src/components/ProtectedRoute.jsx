import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/useAuth'

export function AuthStateError({ message }) {
  return (
    <main className="loading-screen" role="alert">
      <span className="loading-mark" aria-hidden="true">
        !
      </span>
      <p>{message}</p>
      <button
        className="logout-button"
        onClick={() => window.location.reload()}
        type="button"
      >
        Try again
      </button>
    </main>
  )
}

export function AuthLoading() {
  return (
    <main className="loading-screen" aria-live="polite">
      <span className="loading-mark" aria-hidden="true">
        S
      </span>
      <p>Loading your account…</p>
    </main>
  )
}

export function ProtectedRoute({ children }) {
  const { user, loading, authError } = useAuth()
  const location = useLocation()

  if (loading) return <AuthLoading />
  if (authError) return <AuthStateError message={authError} />
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return children
}

export function GuestRoute({ children }) {
  const { user, loading, authError, configurationError } = useAuth()
  if (loading) return <AuthLoading />
  if (authError) return <AuthStateError message={authError} />
  if (configurationError) return children
  if (user) return <Navigate to="/dashboard" replace />
  return children
}
