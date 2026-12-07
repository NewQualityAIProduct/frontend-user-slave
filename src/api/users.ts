import { USER_API_URL } from '../lib/env.ts'
import type { User } from '../types/models.ts'
import { normalizeUser } from './auth.ts'
import { asList, request } from './http.ts'

export async function listUsers(query?: string): Promise<User[]> {
  const payload = await request<unknown>(USER_API_URL, '/api/users', {
    query: { q: query },
  })
  return asList<unknown>(payload).map(normalizeUser)
}

export async function listSubAccounts(): Promise<User[]> {
  const payload = await request<unknown>(USER_API_URL, '/api/users/sub-accounts')
  return asList<unknown>(payload).map(normalizeUser)
}

export interface CreateSubAccountInput {
  username: string
  password: string
  displayName?: string
  email?: string
}

export async function createSubAccount(input: CreateSubAccountInput): Promise<User> {
  const payload = await request<unknown>(USER_API_URL, '/api/users/sub-accounts', {
    method: 'POST',
    body: input,
  })
  return normalizeUser(payload)
}

/** 子账号修改走专用路由 PATCH /api/users/sub-accounts/:id（username/displayName/status） */
export async function updateSubAccount(
  id: string,
  patch: { username?: string; displayName?: string; status?: 'ACTIVE' | 'DISABLED' },
): Promise<User> {
  const payload = await request<unknown>(USER_API_URL, `/api/users/sub-accounts/${id}`, {
    method: 'PATCH',
    body: patch,
  })
  return normalizeUser(payload)
}

/** 后端 DELETE 语义是「停用」而非物理删除 */
export async function deleteSubAccount(id: string): Promise<void> {
  await request<unknown>(USER_API_URL, `/api/users/sub-accounts/${id}`, { method: 'DELETE' })
}
