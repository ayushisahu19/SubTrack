
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import SubscriptionCard from '../components/SubscriptionCard'
import SubscriptionForm from '../components/SubscriptionForm'
import { useAuth } from '../contexts/useAuth'
import {
  cancelSubscription,
  createSubscription,
  deleteSubscription,
  getLeakageReport,
  getSubscriptionSummary,
  listSubscriptions,
  listUpcomingRenewals,
  updateSubscription,
} from '../services/subscriptions'

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000

function formatCurrency(amountPaise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amountPaise / 100)
}

function getFindingLabel(type) {
  const labels = {
    functional_overlap: 'Possible duplicate',
    bundle_overlap: 'Included in another plan',
    dormant: 'Possibly unused',
  }

  return labels[type] || 'Subscription alert'
}

export default function DashboardPage() {
  const { user, logout, profileWarning } = useAuth()
  const [subscriptions, setSubscriptions] = useState([])
  const [summary, setSummary] = useState(null)
  const [upcomingRenewals, setUpcomingRenewals] = useState([])
  const [leakageReport, setLeakageReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [formMode, setFormMode] = useState(null)
  const [formError, setFormError] = useState('')
  const [formValidationErrors, setFormValidationErrors] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [refreshVersion, setRefreshVersion] = useState(0)

  const refreshDashboard = useCallback(() => {
    setLoading(true)
    setLoadError('')
    setRefreshVersion((version) => version + 1)
  }, [])

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      try {
        const [
          subscriptionResponse,
          summaryResponse,
          upcomingResponse,
          leakageResponse,
        ] = await Promise.all([
          listSubscriptions(),
          getSubscriptionSummary(),
          listUpcomingRenewals(),
          getLeakageReport(),
        ])

        if (!active) return

        setNow(Date.now())
        setSubscriptions(subscriptionResponse.subscriptions)
        setSummary(summaryResponse.summary)
        setUpcomingRenewals(upcomingResponse.upcomingRenewals)
        setLeakageReport(leakageResponse)
        setLoadError('')
      } catch (error) {
        if (active) setLoadError(error.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()

    return () => {
      active = false
    }
  }, [refreshVersion])

  useEffect(() => {
    const clockInterval = window.setInterval(
      () => setNow(Date.now()),
      60 * 1000,
    )

    return () => window.clearInterval(clockInterval)
  }, [])

  const upcoming = useMemo(
    () =>
      upcomingRenewals
        .map((subscription) => {
          const renewalTime = new Date(subscription.nextRenewalDate).getTime()
          const timeRemaining = renewalTime - now

          return {
            subscription,
            timeRemaining,
            remainingDays: Math.max(
              0,
              Math.ceil(timeRemaining / DAY_IN_MILLISECONDS),
            ),
          }
        })
        .filter(
          ({ timeRemaining }) =>
            timeRemaining >= 0 &&
            timeRemaining <= 7 * DAY_IN_MILLISECONDS,
        )
        .sort(
          (left, right) =>
            left.timeRemaining - right.timeRemaining,
        ),
    [now, upcomingRenewals],
  )

  async function handleFormSubmit(subscription) {
    setFormError('')
    setFormValidationErrors([])
    setSubmitting(true)

    try {
      if (formMode && typeof formMode === 'object') {
        await updateSubscription(formMode._id, subscription)
      } else {
        await createSubscription(subscription)
      }

      setFormMode(null)
      refreshDashboard()
    } catch (error) {
      setFormError(error.message)
      setFormValidationErrors(error.details || [])
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCancel(subscription) {
    if (
      !window.confirm(
        `Cancel ${subscription.serviceName}? It will remain in your records.`,
      )
    ) {
      return
    }

    setActionError('')

    try {
      await cancelSubscription(subscription._id)
      refreshDashboard()
    } catch (error) {
      setActionError(error.message)
    }
  }

  async function handleDelete(subscription) {
    if (
      !window.confirm(
        `Permanently delete ${subscription.serviceName} from your records?`,
      )
    ) {
      return
    }

    setActionError('')

    try {
      await deleteSubscription(subscription._id)
      refreshDashboard()
    } catch (error) {
      setActionError(error.message)
    }
  }

  async function handleLogout() {
    setActionError('')

    try {
      await logout()
    } catch {
      setActionError('We could not sign you out. Please try again.')
    }
  }

  function openCreateForm() {
    setFormError('')
    setFormValidationErrors([])
    setFormMode('create')
  }

  function openEditForm(subscription) {
    setFormError('')
    setFormValidationErrors([])
    setFormMode(subscription)
  }

  function closeForm() {
    if (!submitting) setFormMode(null)
  }

  return (
    <main className="dashboard-shell">
      <header className="dashboard-header">
        <Link className="brand dashboard-brand" to="/dashboard">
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
        </Link>

        <div className="account-actions">
          <span className="account-email">{user?.email}</span>
          <button
            className="logout-button"
            onClick={handleLogout}
            type="button"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="dashboard-content">
        <div className="dashboard-title-row">
          <div>
            <span className="form-kicker">YOUR OVERVIEW</span>
            <h1>
              Welcome{user?.displayName ? `, ${user.displayName}` : ''}.
            </h1>
            <p>Track recurring costs and see what is coming up next.</p>
          </div>

          <button
            className="submit-button add-subscription-button"
            onClick={openCreateForm}
            type="button"
          >
            Add subscription
          </button>
        </div>

        {profileWarning && (
          <p className="form-error" role="status">
            {profileWarning}
          </p>
        )}

        {actionError && (
          <p className="form-error" role="alert">
            {actionError}
          </p>
        )}

        {loadError && (
          <div className="dashboard-alert" role="alert">
            <p>{loadError}</p>
            <button
              className="text-button"
              onClick={refreshDashboard}
              type="button"
            >
              Try again
            </button>
          </div>
        )}

        {/* Spending summaries */}
        <section className="summary-grid" aria-label="Spending summaries">
          <article className="summary-card">
            <span>Monthly equivalent</span>
            <strong>
              {loading || !summary
                ? '—'
                : formatCurrency(summary.monthlyEquivalentPaise)}
            </strong>
            <small>Active subscriptions, annual plans divided by 12</small>
          </article>

          <article className="summary-card">
            <span>Annual equivalent</span>
            <strong>
              {loading || !summary
                ? '—'
                : formatCurrency(summary.annualEquivalentPaise)}
            </strong>
            <small>Monthly equivalent multiplied by 12</small>
          </article>

          <article className="summary-card">
            <span>Active subscriptions</span>
            <strong>
              {loading
                ? '—'
                : subscriptions.filter(
                    (item) => item.status === 'active',
                  ).length}
            </strong>
            <small>Cancelled subscriptions are excluded</small>
          </article>
        </section>

        {/* Subscription leakage detection */}
        <section
          className="dashboard-section leakage-section"
          aria-labelledby="leakage-heading"
        >
          <div className="section-heading">
            <div>
              <span className="form-kicker">SMART ANALYSIS</span>
              <h2 id="leakage-heading">
                Subscription leakage insights
              </h2>
              <p>
                Identify overlapping plans and opportunities to reduce
                spending.
              </p>
            </div>
          </div>

          <div className="leakage-panel">
            {loading ? (
              <p className="dashboard-message" aria-live="polite">
                Analyzing your subscriptions...
              </p>
            ) : !leakageReport ? (
              <p className="dashboard-message">
                Leakage insights are currently unavailable.
              </p>
            ) : (
              <>
                <div className="leakage-savings">
                  <div>
                    <span className="leakage-label">
                      POTENTIAL ANNUAL SAVINGS
                    </span>
                    <strong>
                      {formatCurrency(
                        leakageReport.potentialAnnualSavingsPaise || 0,
                      )}
                    </strong>
                    <p>
                      Estimated savings from reviewing flagged
                      subscriptions. Actual savings depend on your plan
                      and usage.
                    </p>
                  </div>

                  <div
                    className="leakage-savings-icon"
                    aria-hidden="true"
                  >
                    ₹
                  </div>
                </div>

                <div className="leakage-divider" />

                <div className="leakage-findings-heading">
                  <div>
                    <h3>Detected opportunities</h3>
                    <p>
                      {leakageReport.findings?.length || 0}{' '}
                      potential issues found
                    </p>
                  </div>

                  <span className="leakage-count">
                    {leakageReport.findings?.length || 0}
                  </span>
                </div>

                {leakageReport.findings?.length > 0 ? (
                  <div className="leakage-findings">
                    {leakageReport.findings.map((finding, index) => (
                      <article
                        className="leakage-finding"
                        key={`${finding.type}-${index}`}
                      >
                        <div
                          className="leakage-finding-icon"
                          aria-hidden="true"
                        >
                          {finding.type === 'functional_overlap'
                            ? '↔'
                            : finding.type === 'bundle_overlap'
                              ? '▣'
                              : '◷'}
                        </div>

                        <div className="leakage-finding-content">
                          <div className="leakage-finding-title">
                            <h4>{finding.title}</h4>
                            <span
                              className={`severity-pill severity-${finding.severity}`}
                            >
                              {getFindingLabel(finding.type)}
                            </span>
                          </div>

                          <p>{finding.description}</p>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="leakage-empty">
                    <span aria-hidden="true">✓</span>
                    <div>
                      <strong>No overlaps detected</strong>
                      <p>
                        Your subscriptions currently have no detected
                        overlaps.
                      </p>
                    </div>
                  </div>
                )}

                <p className="leakage-disclaimer">
                  Insights are suggestions, not automatic cancellation
                  recommendations. Verify your plan benefits before
                  cancelling.
                </p>
              </>
            )}
          </div>
        </section>

        {/* Upcoming renewals */}
        <section
          className="dashboard-section"
          aria-labelledby="renewals-heading"
        >
          <div className="section-heading">
            <div>
              <h2 id="renewals-heading">Upcoming renewals</h2>
              <p>Renewals due in the next 7 days</p>
            </div>
          </div>

          {loading ? (
            <p className="dashboard-message" aria-live="polite">
              Loading renewals...
            </p>
          ) : upcoming.length === 0 ? (
            <p className="dashboard-message">
              No renewals due in the next 7 days.
            </p>
          ) : (
            <div className="subscription-grid">
              {upcoming.map(({ subscription, remainingDays }) => (
                <SubscriptionCard
                  key={subscription._id}
                  onCancel={() => handleCancel(subscription)}
                  onDelete={() => handleDelete(subscription)}
                  onEdit={() => openEditForm(subscription)}
                  remainingDays={remainingDays}
                  subscription={subscription}
                  upcoming
                />
              ))}
            </div>
          )}
        </section>

        {/* All subscriptions */}
        <section
          className="dashboard-section"
          aria-labelledby="subscriptions-heading"
        >
          <div className="section-heading">
            <div>
              <h2 id="subscriptions-heading">Your subscriptions</h2>
              <p>
                {subscriptions.length} saved subscription
                {subscriptions.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          {loading ? (
            <p className="dashboard-message" aria-live="polite">
              Loading subscriptions...
            </p>
          ) : subscriptions.length === 0 ? (
            <div className="empty-state dashboard-empty-state">
              <span className="empty-icon" aria-hidden="true">
                ↻
              </span>
              <h2>No subscriptions yet</h2>
              <p>
                Add your first subscription to see real spending and
                renewal details here.
              </p>
              <button
                className="text-button"
                onClick={openCreateForm}
                type="button"
              >
                Add a subscription
              </button>
            </div>
          ) : (
            <div className="subscription-grid">
              {subscriptions.map((subscription) => (
                <SubscriptionCard
                  key={subscription._id}
                  onCancel={() => handleCancel(subscription)}
                  onDelete={() => handleDelete(subscription)}
                  onEdit={() => openEditForm(subscription)}
                  subscription={subscription}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Add / Edit subscription dialog */}
      {formMode && (
        <div className="dialog-backdrop">
          <section
            aria-labelledby="subscription-form-title"
            aria-modal="true"
            className="subscription-dialog"
            role="dialog"
          >
            <div className="dialog-heading">
              <h2 id="subscription-form-title">
                {typeof formMode === 'object'
                  ? 'Edit subscription'
                  : 'Add subscription'}
              </h2>

              <button
                aria-label="Close form"
                className="dialog-close"
                disabled={submitting}
                onClick={closeForm}
                type="button"
              >
                ×
              </button>
            </div>

            <SubscriptionForm
              error={formError}
              initialValue={
                typeof formMode === 'object' ? formMode : null
              }
              onCancel={closeForm}
              onSubmit={handleFormSubmit}
              submitting={submitting}
              validationErrors={formValidationErrors}
            />
          </section>
        </div>
      )}
    </main>
  )
}
