import { AUTH_TOKEN_KEY } from './env.ts'

const TOKEN_FALLBACKS = [AUTH_TOKEN_KEY, 'access_token', 'accessToken'] as const

function fromWujieProps(): string | null {
  const props = window.$wujie?.props ?? window.__WUJIE?.props
  const candidate = props?.token ?? props?.accessToken
  return candidate?.trim() ? candidate : null
}

export function readAuthToken(): string | null {
  const fromProps = fromWujieProps()
  if (fromProps) {
    return fromProps
  }

  for (const key of TOKEN_FALLBACKS) {
    const value = window.localStorage.getItem(key)
    if (value?.trim()) {
      return value
    }
  }
  return null
}

export function writeAuthToken(token: string | null): void {
  if (token) {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token)
    return
  }
  for (const key of TOKEN_FALLBACKS) {
    window.localStorage.removeItem(key)
  }
}

export function readRefreshToken(): string | null {
  return window.localStorage.getItem('refresh_token')
}
