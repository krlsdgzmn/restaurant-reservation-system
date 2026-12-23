import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'

const STORAGE_KEY = 'restaurant_staff_session_token'

export interface AdminUser {
  _id: string
  name: string
  email: string
  role: 'admin' | 'staff'
  isActive: boolean
  createdAt: number
}

interface AdminSessionContextValue {
  sessionToken: string | null
  user: AdminUser | null
  isLoading: boolean
  setSessionToken: (token: string | null) => void
  signOut: () => Promise<void>
}

const AdminSessionContext = createContext<AdminSessionContextValue | null>(null)

export function AdminSessionProvider({ children }: { children: ReactNode }) {
  const [sessionToken, setSessionTokenState] = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      setSessionTokenState(saved)
    } catch {
      setSessionTokenState(null)
    } finally {
      setHydrated(true)
    }
  }, [])

  const setSessionToken = useCallback((token: string | null) => {
    setSessionTokenState(token)
    try {
      if (token) {
        window.localStorage.setItem(STORAGE_KEY, token)
      } else {
        window.localStorage.removeItem(STORAGE_KEY)
      }
    } catch {
      // Ignore storage failures in restricted browser modes
    }
  }, [])

  const meResult = useQuery(
    api.auth.me,
    hydrated && sessionToken ? { sessionToken } : 'skip',
  )

  const logoutMutation = useMutation(api.auth.logout)

  // Clear invalid/expired token automatically
  useEffect(() => {
    if (hydrated && sessionToken && meResult === null) {
      setSessionToken(null)
    }
  }, [hydrated, sessionToken, meResult, setSessionToken])

  const signOut = useCallback(async () => {
    const tokenToRevoke = sessionToken
    setSessionToken(null)
    if (tokenToRevoke) {
      try {
        await logoutMutation({ sessionToken: tokenToRevoke })
      } catch {
        // Best-effort server revocation
      }
    }
  }, [logoutMutation, sessionToken, setSessionToken])

  const isLoading = !hydrated || (Boolean(sessionToken) && meResult === undefined)
  const user: AdminUser | null =
    sessionToken && meResult ? (meResult as AdminUser) : null

  const value = useMemo<AdminSessionContextValue>(
    () => ({
      sessionToken,
      user,
      isLoading,
      setSessionToken,
      signOut,
    }),
    [sessionToken, user, isLoading, setSessionToken, signOut],
  )

  return (
    <AdminSessionContext.Provider value={value}>
      {children}
    </AdminSessionContext.Provider>
  )
}

export function useAdminSession(): AdminSessionContextValue {
  const ctx = useContext(AdminSessionContext)
  if (!ctx) {
    throw new Error('useAdminSession must be used inside AdminSessionProvider')
  }
  return ctx
}
