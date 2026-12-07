import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { fetchCurrentUser } from '../api/auth.ts'
import { ApiError } from '../api/http.ts'
import { AUTH_TOKEN_KEY } from '../lib/env.ts'
import { readAuthToken, writeAuthToken } from '../lib/storage.ts'
import type { User } from '../types/models.ts'

export type AuthStatus = 'loading' | 'anonymous' | 'authenticated' | 'expired' | 'error'

interface AuthContextValue {
  status: AuthStatus
  token: string | null
  user: User | null
  error: string | null
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function applySessionResult(
  setToken: (value: string | null) => void,
  setUser: (value: User | null) => void,
  setError: (value: string | null) => void,
  setStatus: (value: AuthStatus) => void,
  nextToken: string | null,
  user: User | null,
  error: string | null,
  status: AuthStatus,
) {
  setToken(nextToken)
  setUser(user)
  setError(error)
  setStatus(status)
}

async function resolveSession(): Promise<{
  token: string | null
  user: User | null
  error: string | null
  status: AuthStatus
}> {
  const nextToken = readAuthToken()
  if (!nextToken) {
    return { token: null, user: null, error: null, status: 'anonymous' }
  }
  try {
    const me = await fetchCurrentUser()
    return { token: nextToken, user: me, error: null, status: 'authenticated' }
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 401) {
      writeAuthToken(null)
      return { token: null, user: null, error: cause.message, status: 'expired' }
    }
    return {
      token: nextToken,
      user: null,
      error: cause instanceof Error ? cause.message : 'auth error',
      status: 'error',
    }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(() => (readAuthToken() ? 'loading' : 'anonymous'))
  const [token, setToken] = useState<string | null>(() => readAuthToken())
  const [user, setUser] = useState<User | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const next = await resolveSession()
    applySessionResult(
      setToken,
      setUser,
      setError,
      setStatus,
      next.token,
      next.user,
      next.error,
      next.status,
    )
  }, [])

  useEffect(() => {
    let cancelled = false
    void resolveSession().then((next) => {
      if (cancelled) {
        return
      }
      applySessionResult(
        setToken,
        setUser,
        setError,
        setStatus,
        next.token,
        next.user,
        next.error,
        next.status,
      )
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === AUTH_TOKEN_KEY ||
        event.key === 'token' ||
        event.key === 'access_token' ||
        event.key === 'accessToken' ||
        event.key === null
      ) {
        void refresh()
      }
    }
    window.addEventListener('storage', onStorage)

    const onToken = (...args: unknown[]) => {
      const first = args[0]
      if (typeof first === 'string' && first.trim()) {
        writeAuthToken(first)
      } else if (first && typeof first === 'object') {
        // auth:success 事件负载：{ type, token, user }
        const payload = first as { token?: string }
        if (payload.token?.trim()) writeAuthToken(payload.token)
      }
      void refresh()
    }
    const onLogout = () => {
      writeAuthToken(null)
      void refresh()
    }
    const bus = window.$wujie?.bus
    bus?.$on('auth:token', onToken)
    bus?.$on('login', onToken)
    bus?.$on('logout', onLogout)
    // 与 frontend-login-slave / 主应用对齐的事件名
    bus?.$on('auth:success', onToken)
    bus?.$on('auth:logout', onLogout)

    return () => {
      window.removeEventListener('storage', onStorage)
      bus?.$off('auth:token', onToken)
      bus?.$off('login', onToken)
      bus?.$off('logout', onLogout)
      bus?.$off('auth:success', onToken)
      bus?.$off('auth:logout', onLogout)
    }
  }, [refresh])

  const value = useMemo<AuthContextValue>(
    () => ({ status, token, user, error, refresh }),
    [status, token, user, error, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
