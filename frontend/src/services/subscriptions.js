
import { apiRequest } from './api'

const subscriptionsPath = '/subscriptions'

export function listSubscriptions() {
  return apiRequest(subscriptionsPath)
}

export function getSubscriptionSummary() {
  return apiRequest(`${subscriptionsPath}/summary`)
}

export function listUpcomingRenewals() {
  return apiRequest(`${subscriptionsPath}/upcoming`)
}

export function getLeakageReport() {
  return apiRequest(`${subscriptionsPath}/leakage`)
}

export function createSubscription(subscription) {
  return apiRequest(subscriptionsPath, {
    method: 'POST',
    body: JSON.stringify(subscription),
  })
}

export function updateSubscription(id, updates) {
  return apiRequest(`${subscriptionsPath}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  })
}

export function cancelSubscription(id) {
  return apiRequest(`${subscriptionsPath}/${id}/cancel`, {
    method: 'PATCH',
  })
}

export function deleteSubscription(id) {
  return apiRequest(`${subscriptionsPath}/${id}`, {
    method: 'DELETE',
  })
}
