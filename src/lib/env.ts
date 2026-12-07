const trimSlash = (value: string) => value.replace(/\/+$/, '')

export const AUTH_API_URL = trimSlash(
  import.meta.env.VITE_AUTH_API_URL ?? 'http://127.0.0.1:4610',
)

export const USER_API_URL = trimSlash(
  import.meta.env.VITE_USER_API_URL ?? 'http://127.0.0.1:4611',
)

export const SETTINGS_API_URL = trimSlash(
  import.meta.env.VITE_SETTINGS_API_URL ?? 'http://127.0.0.1:4612',
)

export const SPECFLOW_API_URL = trimSlash(
  import.meta.env.VITE_SPECFLOW_API_URL ?? 'http://127.0.0.1:4613',
)

/** 与 frontend-login-slave 共用的 localStorage JWT 键 */
export const AUTH_TOKEN_KEY = import.meta.env.VITE_AUTH_TOKEN_KEY ?? 'token'
