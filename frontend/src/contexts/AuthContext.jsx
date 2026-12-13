import {
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { auth, firebaseConfigError } from '../firebase'
import { AuthContext } from './AuthContextValue'
import { getFriendlyAuthError } from './authErrors'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(auth))
  const [authError, setAuthError] = useState('')
  const [profileWarning, setProfileWarning] = useState('')

  useEffect(() => {
    if (!auth) return undefined

    const unsubscribe = onAuthStateChanged(
      auth,
      (authenticatedUser) => {
        setUser(authenticatedUser)
        setAuthError('')
        setLoading(false)
      },
      (error) => {
        setUser(null)
        setAuthError(getFriendlyAuthError(error))
        setLoading(false)
      },
    )

    return unsubscribe
  }, [])

  function ensureAuthConfigured() {
    if (!auth) {
      throw new Error(firebaseConfigError)
    }
  }

  async function register({ name, email, password }) {
    ensureAuthConfigured()
    setProfileWarning('')
    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      password,
    )
    if (name.trim()) {
      try {
        await updateProfile(credential.user, { displayName: name.trim() })
      } catch {
        setProfileWarning(
          'Your account was created, but your display name could not be updated.',
        )
      }
    }
    return credential.user
  }

  async function login(email, password) {
    ensureAuthConfigured()
    const credential = await signInWithEmailAndPassword(auth, email, password)
    return credential.user
  }

  async function logout() {
    ensureAuthConfigured()
    await signOut(auth)
    setProfileWarning('')
  }

  const value = useMemo(
    () => ({
      user,
      loading,
      authError,
      configurationError: firebaseConfigError,
      profileWarning,
      register,
      login,
      logout,
    }),
    [user, loading, authError, profileWarning],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
