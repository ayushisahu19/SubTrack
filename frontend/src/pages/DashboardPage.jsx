import { useState } from 'react'
import { useAuth } from '../contexts/useAuth'

export default function DashboardPage() {
  const { user, logout, profileWarning } = useAuth()
  const [error, setError] = useState('')

  async function handleLogout() {
    setError('')
    try {
      await logout()
    } catch {
      setError('We could not sign you out. Please try again.')
    }
  }

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <a className="brand dashboard-brand" href="/dashboard">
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
          <span>subtrack</span>
        </a>
        <div className="account-actions">
          <span className="account-email">{user?.email}</span>
          <button className="logout-button" onClick={handleLogout} type="button">
            Sign out
          </button>
        </div>
      </header>
      <section className="dashboard-content">
        <span className="form-kicker">YOUR OVERVIEW</span>
        <h1>Welcome{user?.displayName ? `, ${user.displayName}` : ''}.</h1>
        <p>Your account is ready. Subscription tracking will appear here.</p>
        {profileWarning && (
          <p className="form-error" role="status">
            {profileWarning}
          </p>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">↻</span>
          <h2>Your subscriptions, all in one place.</h2>
          <p>There’s nothing to show yet. Your dashboard is ready when you are.</p>
        </div>
      </section>
    </main>
  )
}
