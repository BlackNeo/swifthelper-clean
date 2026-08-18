import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { authStore, type AuthSession, type LoginResult } from '../lib/auth'

type AuthContextValue = {
  session: AuthSession | null
  login: (identifier: string, pin: string) => Promise<LoginResult>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null)

  const login = useCallback(async (identifier: string, pin: string) => {
    // L'horloge réelle est injectée ici uniquement ; la logique `auth.ts` reste pure.
    const result = await authStore.login(identifier, pin, new Date().getTime())
    if (result.ok) {
      setSession(result.session)
    }
    return result
  }, [])

  const logout = useCallback(() => {
    setSession((current) => {
      if (current) {
        authStore.logout(current.sessionId)
      }
      return null
    })
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ session, login, logout }),
    [session, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuthContext(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuthContext doit être utilisé dans un AuthProvider')
  }
  return context
}
