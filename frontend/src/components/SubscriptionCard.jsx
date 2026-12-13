function formatCurrency(amountPaise) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amountPaise / 100)
}

function formatDate(value) {
  if (!value) return 'Not scheduled'
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date(value))
}

export default function SubscriptionCard({
  subscription,
  onEdit,
  onCancel,
  onDelete,
  upcoming = false,
  remainingDays,
}) {
  const isActive = subscription.status === 'active'

  return (
    <article className="subscription-card">
      <div className="subscription-card-heading">
        <div>
          <h3>{subscription.serviceName}</h3>
          <p>{subscription.category}</p>
        </div>
        <span className={`status-pill status-${subscription.status}`}>
          {subscription.status}
        </span>
      </div>
      <div className="subscription-card-price">
        <strong>{formatCurrency(subscription.amountPaise)}</strong>
        <span>per {subscription.billingCycle === 'yearly' ? 'year' : 'month'}</span>
      </div>
      <dl className="subscription-card-details">
        <div>
          <dt>Next renewal</dt>
          <dd>{formatDate(subscription.nextRenewalDate)}</dd>
        </div>
        {upcoming && (
          <div>
            <dt>Due in</dt>
            <dd>{remainingDays === 0 ? 'Today' : `${remainingDays} days`}</dd>
          </div>
        )}
      </dl>
      <div className="subscription-card-actions">
        {isActive && (
          <>
            <button className="text-button" onClick={onEdit} type="button">
              Edit
            </button>
            <button className="text-button" onClick={onCancel} type="button">
              Cancel subscription
            </button>
          </>
        )}
        <button className="text-button text-danger" onClick={onDelete} type="button">
          Delete
        </button>
      </div>
    </article>
  )
}
