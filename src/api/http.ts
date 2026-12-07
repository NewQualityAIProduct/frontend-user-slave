import { readAuthToken, readRefreshToken, writeAuthToken } from '../lib/storage.ts'
import { AUTH_API_URL } from '../lib/env.ts'

export class ApiError extends Error {
  status: number
  body: unknown

  constructor(message: string, status: number, body?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

type Json = Record<string, unknown>

const isRecord = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function unwrapData<T>(payload: unknown): T {
  if (isRecord(payload)) {
    if ('data' in payload) {
      return payload.data as T
    }
    if ('result' in payload) {
      return payload.result as T
    }
  }
  return payload as T
}

export function asList<T>(payload: unknown): T[] {
  const data = unwrapData<unknown>(payload)
  if (Array.isArray(data)) {
    return data as T[]
  }
  if (isRecord(data)) {
    if (Array.isArray(data.items)) {
      return data.items as T[]
    }
    if (Array.isArray(data.results)) {
      return data.results as T[]
    }
    if (Array.isArray(data.list)) {
      return data.list as T[]
    }
    if (Array.isArray(data.users)) {
      return data.users as T[]
    }
    if (Array.isArray(data.groups)) {
      return data.groups as T[]
    }
    if (Array.isArray(data.requirements)) {
      return data.requirements as T[]
    }
    if (Array.isArray(data.grants)) {
      return data.grants as T[]
    }
    if (Array.isArray(data.servers)) {
      return data.servers as T[]
    }
    if (Array.isArray(data.tools)) {
      return data.tools as T[]
    }
  }
  return []
}

function errorMessage(payload: unknown, fallback: string): string {
  if (typeof payload === 'string' && payload.trim()) {
    return payload
  }
  if (isRecord(payload)) {
    for (const key of ['message', 'detail', 'error', 'msg'] as const) {
      const value = payload[key]
      if (typeof value === 'string' && value.trim()) {
        return value
      }
    }
  }
  return fallback
}

export interface RequestOptions {
  method?: string
  body?: unknown
  query?: Record<string, string | number | boolean | undefined | null>
  token?: string | null
  skipAuth?: boolean
}

function buildUrl(
  baseUrl: string,
  path: string,
  query?: RequestOptions['query'],
): string {
  const url = new URL(path.startsWith('http') ? path : `${baseUrl}${path}`)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') {
        continue
      }
      url.searchParams.set(key, String(value))
    }
  }
  return url.toString()
}

let refreshing: Promise<string | null> | null = null

async function tryRefreshToken(): Promise<string | null> {
  const refreshToken = readRefreshToken()
  if (!refreshToken) {
    return null
  }
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const response = await fetch(`${AUTH_API_URL}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken, refresh_token: refreshToken }),
        })
        if (!response.ok) {
          return null
        }
        const payload: unknown = await response.json().catch(() => null)
        const data = unwrapData<Json>(payload)
        const next =
          (typeof data.accessToken === 'string' && data.accessToken) ||
          (typeof data.token === 'string' && data.token) ||
          (typeof data.access_token === 'string' && data.access_token) ||
          null
        if (next) {
          writeAuthToken(next)
        }
        return next
      } catch {
        return null
      } finally {
        refreshing = null
      }
    })()
  }
  return refreshing
}

export async function request<T>(
  baseUrl: string,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const token = options.skipAuth ? null : (options.token ?? readAuthToken())
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const execute = (authToken: string | null) => {
    const nextHeaders = { ...headers }
    if (authToken) {
      nextHeaders.Authorization = `Bearer ${authToken}`
    } else if (options.skipAuth) {
      delete nextHeaders.Authorization
    }
    return fetch(buildUrl(baseUrl, path, options.query), {
      method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
      headers: nextHeaders,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  }

  let response = await execute(token)
  if (response.status === 401 && !options.skipAuth) {
    const next = await tryRefreshToken()
    if (next) {
      response = await execute(next)
    }
  }

  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text) as unknown
    } catch {
      payload = text
    }
  }

  if (!response.ok) {
    throw new ApiError(
      errorMessage(payload, `HTTP ${response.status}`),
      response.status,
      payload,
    )
  }

  if (isRecord(payload)) {
    const code = payload.code
    if (typeof code === 'number' && code !== 0) {
      throw new ApiError(errorMessage(payload, `code ${code}`), response.status, payload)
    }
    if (payload.success === false) {
      throw new ApiError(errorMessage(payload, 'request failed'), response.status, payload)
    }
  }

  return unwrapData<T>(payload)
}
