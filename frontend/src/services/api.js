import { auth, firebaseConfigError } from '../firebase'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || ''

function createApiError(code, status, message, details = null) {
  return Object.assign(new Error(message), { code, status, details })
}

async function readResponseBody(response) {
  const body = await response.text()
  if (!body) return null

  try {
    return JSON.parse(body)
  } catch {
    return body
  }
}

function getErrorMessage(body, status) {
  if (typeof body === 'string' && body.trim()) return body
  if (body && typeof body === 'object') {
    if (typeof body.error === 'string' && body.error) return body.error
    if (typeof body.message === 'string' && body.message) return body.message
  }
  return `The request failed with status ${status}.`
}

export async function apiRequest(path, options = {}) {
  if (!auth) {
    throw createApiError(
      'FIREBASE_UNAVAILABLE',
      null,
      firebaseConfigError || 'Firebase authentication is unavailable.',
    )
  }

  const user = auth.currentUser
  if (!user) {
    throw createApiError(
      'AUTH_REQUIRED',
      null,
      'Sign in before making authenticated API requests.',
    )
  }

  let token
  try {
    token = await user.getIdToken()
  } catch {
    throw createApiError(
      'TOKEN_ERROR',
      null,
      'Your session could not be verified. Please sign in again.',
    )
  }

  let response
  try {
    response = await fetch(`${apiBaseUrl}/api${path}`, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${token}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
    })
  } catch {
    throw createApiError(
      'NETWORK_ERROR',
      null,
      'Could not reach SubTrack. Check your connection and try again.',
    )
  }

  if (response.status === 204) return null
  const body = await readResponseBody(response)

  if (!response.ok) {
    throw createApiError(
      'HTTP_ERROR',
      response.status,
      getErrorMessage(body, response.status),
      body && typeof body === 'object' ? body.details || null : null,
    )
  }

  return body
}
