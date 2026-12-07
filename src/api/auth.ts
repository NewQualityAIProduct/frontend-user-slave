import { AUTH_API_URL } from '../lib/env.ts'
import type { User } from '../types/models.ts'
import { request } from './http.ts'

function normalizeUser(raw: unknown): User {
  const record = (raw ?? {}) as Record<string, unknown>
  const nested =
    record.user && typeof record.user === 'object'
      ? (record.user as Record<string, unknown>)
      : record
  const role = String(nested.role ?? 'member')
  return {
    casdoorLinked: nested.casdoorLinked === true,
    id: String(nested.id ?? nested.userId ?? ''),
    username: String(nested.username ?? nested.name ?? ''),
    email: nested.email ? String(nested.email) : undefined,
    displayName: String(
      nested.displayName ?? nested.display_name ?? nested.name ?? nested.username ?? '',
    ),
    role:
      role === 'admin' || role === 'sub_account' || role === 'subaccount'
        ? role === 'subaccount'
          ? 'sub_account'
          : role
        : 'member',
    parentId:
      nested.parentId === undefined && nested.parent_id === undefined
        ? undefined
        : nested.parentId == null && nested.parent_id == null
          ? null
          : String(nested.parentId ?? nested.parent_id),
    enabled:
      nested.enabled !== undefined
        ? Boolean(nested.enabled)
        : nested.status !== undefined && nested.status !== null
          ? String(nested.status).toUpperCase() !== 'DISABLED'
          : undefined,
    createdAt: nested.createdAt
      ? String(nested.createdAt)
      : nested.created_at
        ? String(nested.created_at)
        : undefined,
  }
}

export async function fetchCurrentUser(): Promise<User> {
  const data = await request<unknown>(AUTH_API_URL, '/api/auth/me')
  return normalizeUser(data)
}

export { normalizeUser }
