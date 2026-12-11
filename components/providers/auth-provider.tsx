"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import { useSWRConfig } from "swr"
import { getMe, login as apiLogin, logout as apiLogout, type LoginInput } from "@/lib/api/services/auth"
import { ApiError } from "@/lib/api/errors"
import { clearStoredSession, setStoredSession } from "@/lib/api/storage"
import { clearSwrCache } from "@/lib/swr/clear-cache"
import type { AuthUser } from "@/types"

type AuthContextValue = {
  user: AuthUser | null
  isReady: boolean
  isAuthenticated: boolean
  /** API fora do ar ao abrir: a sessão pode ser válida, então não deslogar. */
  isUnavailable: boolean
  retrySession: () => Promise<void>
  login: (input: LoginInput) => Promise<AuthUser>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [isUnavailable, setIsUnavailable] = useState(false)
  const { mutate } = useSWRConfig()

  const hydrate = useCallback(async () => {
    try {
      const me = await getMe()
      setUser(me)
      setIsUnavailable(false)
      setStoredSession("", null, me.tenant_id, me.branch_id)
    } catch (err) {
      const ended = err instanceof ApiError && (err.status === 401 || err.status === 403)
      setIsUnavailable(!ended)
      setUser(null)
      if (ended) {
        clearStoredSession()
        void clearSwrCache(mutate)
      }
    } finally {
      setIsReady(true)
    }
  }, [mutate])

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  const login = useCallback(async (input: LoginInput) => {
    const { user: u } = await apiLogin(input)
    // Limpa de novo ao entrar: uma requisição da conta anterior pode ter
    // terminado depois do logout e repovoado o cache.
    await clearSwrCache(mutate)
    setStoredSession("", null, u.tenant_id, u.branch_id)
    setIsUnavailable(false)
    setUser(u)
    return u
  }, [mutate])

  const refreshUser = useCallback(async () => {
    const me = await getMe()
    setUser(me)
  }, [])

  const logout = useCallback(async () => {
    try {
      await apiLogout()
    } catch {
      /* ignore */
    }
    clearStoredSession()
    await clearSwrCache(mutate)
    setIsUnavailable(false)
    setUser(null)
  }, [mutate])

  const value = useMemo(
    () => ({
      user,
      isReady,
      isAuthenticated: !!user,
      isUnavailable,
      retrySession: hydrate,
      login,
      logout,
      refreshUser,
    }),
    [user, isReady, isUnavailable, hydrate, login, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
