import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getFriendlyAuthError } from '../contexts/authErrors'
import { useAuth } from '../contexts/useAuth'

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path
          d="M7 17.5 13 23l12-14"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
        />
      </svg>
    </span>
  )
}

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { user, loading, configurationError, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!loading && user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    if (configurationError) return
    setError('')
    setSubmitting(true)

    try {
      if (isRegister) {
        await register({ name, email, password })
      } else {
        await login(email, password)
      }
      const destination = location.state?.from?.pathname || '/dashboard'
      navigate(destination, { replace: true })
    } catch (authError) {
      setError(getFriendlyAuthError(authError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-layout">
      <aside className="auth-story">
        <Link className="brand" to="/login" aria-label="SubTrack home">
          <BrandMark />
          <span>subtrack</span>
        </Link>

        <div className="story-content">
          <span className="eyebrow">YOUR MONEY, IN RHYTHM</span>
          <h1>Small charges.<br />Big picture.</h1>
          <p>
            Get a clearer view of the subscriptions you use and the ones you
            might have forgotten.
          </p>
          <div className="story-note">
            <span className="note-icon" aria-hidden="true">↗</span>
            <span>Make every recurring expense count.</span>
          </div>
        </div>
        <span className="story-footer">A little more clarity, every month.</span>
        <div className="story-orb story-orb-one" />
        <div className="story-orb story-orb-two" />
      </aside>

      <section className="auth-panel">
        <div className="auth-mobile-brand">
          <BrandMark />
          <span>subtrack</span>
        </div>
        <div className="auth-form-wrap">
          <span className="form-kicker">{isRegister ? 'GET STARTED' : 'WELCOME BACK'}</span>
          <h2>{isRegister ? 'Create your account' : 'Sign in to SubTrack'}</h2>
          <p className="form-intro">
            {isRegister
              ? 'A clearer picture of your subscriptions starts here.'
              : 'Pick up where you left off and see your subscriptions.'}
          </p>

          {configurationError && (
            <p className="form-error" role="alert">
              <span aria-hidden="true">!</span>
              {configurationError}
            </p>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {isRegister && (
              <label>
                <span>Your name</span>
                <input
                  autoComplete="name"
                  name="name"
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Alex Morgan"
                  required
                  value={name}
                />
              </label>
            )}
            <label>
              <span>Email address</span>
              <input
                autoComplete="email"
                name="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={email}
              />
            </label>
            <label>
              <span>Password</span>
              <input
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                minLength={isRegister ? 6 : undefined}
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isRegister ? 'At least 6 characters' : 'Enter your password'}
                required
                type="password"
                value={password}
              />
            </label>

            {error && (
              <p className="form-error" role="alert">
                <span aria-hidden="true">!</span>
                {error}
              </p>
            )}

            <button
              className="submit-button"
              disabled={submitting || Boolean(configurationError)}
              type="submit"
            >
              {submitting
                ? 'Please wait…'
                : isRegister
                  ? 'Create account'
                  : 'Sign in'}
              {!submitting && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to SubTrack?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
          <p className="auth-terms">
            By continuing, you agree to use SubTrack responsibly and keep your
            account details secure.
          </p>
        </div>
        <span className="auth-copyright">© {new Date().getFullYear()} SubTrack</span>
      </section>
    </main>
  )
}
