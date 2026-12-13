
import { useState } from 'react'
import { searchServices } from '../data/serviceSuggestions'

function getDateValue(value) {
  if (!value) return ''

  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10)
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return date.toISOString().slice(0, 10)
}

export default function SubscriptionForm({
  initialValue,
  error,
  validationErrors,
  submitting,
  onCancel,
  onSubmit,
}) {
  const [serviceName, setServiceName] = useState(
    initialValue?.serviceName || '',
  )
  const [category, setCategory] = useState(
    initialValue?.category || '',
  )
  const [amount, setAmount] = useState(
    initialValue ? (initialValue.amountPaise / 100).toFixed(2) : '',
  )
  const [billingCycle, setBillingCycle] = useState(
    initialValue?.billingCycle || 'monthly',
  )
  const [lastBilledDate, setLastBilledDate] = useState(
    getDateValue(initialValue?.lastBilledDate),
  )
  const [isTrial, setIsTrial] = useState(
    initialValue?.isTrial || false,
  )
  const [formError, setFormError] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [activeSuggestion, setActiveSuggestion] = useState(-1)

  const suggestions = searchServices(serviceName)

  function getValidationMessage(path) {
    return validationErrors?.find(
      (detail) => detail.path === path,
    )?.message
  }

  function selectService(service) {
    setServiceName(service.name)
    setCategory(service.category)
    setShowSuggestions(false)
    setActiveSuggestion(-1)
  }

  function handleServiceKeyDown(event) {
    if (!showSuggestions || suggestions.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveSuggestion((current) =>
        current < suggestions.length - 1 ? current + 1 : 0,
      )
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveSuggestion((current) =>
        current > 0 ? current - 1 : suggestions.length - 1,
      )
    }

    if (event.key === 'Enter' && activeSuggestion >= 0) {
      event.preventDefault()
      selectService(suggestions[activeSuggestion])
    }

    if (event.key === 'Escape') {
      setShowSuggestions(false)
      setActiveSuggestion(-1)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    if (!lastBilledDate) {
      setFormError('Please select a valid last billed date.')
      return
    }

    const amountPaise = Math.round(Number(amount) * 100)

    if (!Number.isSafeInteger(amountPaise) || amountPaise < 0) {
      setFormError('Enter a valid price with up to two decimal places.')
      return
    }

    if (amountPaise === 0 && !isTrial) {
      setFormError(
        'Mark this subscription as a free trial to use a zero price.',
      )
      return
    }

    await onSubmit({
      serviceName: serviceName.trim(),
      category: category.trim(),
      amountPaise,
      billingCycle,
      lastBilledDate,
      isTrial,
    })
  }

  return (
    <form className="subscription-form" onSubmit={handleSubmit}>
      <label className="service-name-field">
        <span>Subscription name</span>
        <input
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={showSuggestions && suggestions.length > 0}
          aria-controls="service-suggestions"
          maxLength={100}
          name="serviceName"
          onChange={(event) => {
            setServiceName(event.target.value)
            setShowSuggestions(true)
            setActiveSuggestion(-1)
          }}
          onKeyDown={handleServiceKeyDown}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => {
            // Allow suggestion click to run before hiding the list.
            window.setTimeout(() => setShowSuggestions(false), 120)
          }}
          required
          role="combobox"
          value={serviceName}
        />

        {showSuggestions && suggestions.length > 0 && (
          <ul
            className="service-suggestions"
            id="service-suggestions"
            role="listbox"
          >
            {suggestions.map((service, index) => (
              <li
                key={service.name}
                aria-selected={activeSuggestion === index}
                className={
                  activeSuggestion === index ? 'active' : ''
                }
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectService(service)}
                role="option"
              >
                <span>{service.name}</span>
                <small>{service.category}</small>
              </li>
            ))}
          </ul>
        )}

        {getValidationMessage('serviceName') && (
          <small>{getValidationMessage('serviceName')}</small>
        )}
      </label>

      <label>
        <span>Category</span>
        <input
          maxLength={50}
          name="category"
          onChange={(event) => setCategory(event.target.value)}
          required
          value={category}
        />
        {getValidationMessage('category') && (
          <small>{getValidationMessage('category')}</small>
        )}
      </label>

      <div className="subscription-form-row">
        <label>
          <span>Price (INR)</span>
          <input
            inputMode="decimal"
            min="0"
            name="amount"
            onChange={(event) => setAmount(event.target.value)}
            required
            step="0.01"
            type="number"
            value={amount}
          />
          {getValidationMessage('amountPaise') && (
            <small>{getValidationMessage('amountPaise')}</small>
          )}
        </label>

        <label>
          <span>Billing cycle</span>
          <select
            name="billingCycle"
            onChange={(event) => setBillingCycle(event.target.value)}
            value={billingCycle}
          >
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </label>
      </div>

      <label>
        <span>Last billed date</span>
        <input
          name="lastBilledDate"
          onChange={(event) => setLastBilledDate(event.target.value)}
          required
          type="date"
          value={lastBilledDate}
        />
        {getValidationMessage('lastBilledDate') && (
          <small>{getValidationMessage('lastBilledDate')}</small>
        )}
      </label>

      <label className="trial-checkbox">
        <input
          checked={isTrial}
          name="isTrial"
          onChange={(event) => setIsTrial(event.target.checked)}
          type="checkbox"
        />
        <span>This is a free trial</span>
      </label>

      {(formError || error) && (
        <p className="form-error" role="alert">
          {formError || error}
        </p>
      )}

      {validationErrors?.length > 0 && (
        <ul className="validation-list" aria-label="Validation errors">
          {validationErrors.map((detail) => (
            <li key={`${detail.path}-${detail.message}`}>
              {detail.message}
            </li>
          ))}
        </ul>
      )}

      <div className="form-actions">
        <button
          className="secondary-button"
          onClick={onCancel}
          type="button"
        >
          Cancel
        </button>

        <button
          className="submit-button"
          disabled={submitting}
          type="submit"
        >
          {submitting
            ? 'Saving...'
            : initialValue
              ? 'Save changes'
              : 'Add subscription'}
        </button>
      </div>
    </form>
  )
}
