import { AUTH_API_URL } from '../lib/env.ts'
import { request } from './http.ts'

export type DirectoryRole = {
  id: string
  name: string
  displayName: string
  enabled: boolean
  users?: string[]
}
export type DirectoryPermission = {
  name: string
  displayName: string
  roles?: string[]
  resources?: string[]
  actions?: string[]
}
type Member = { id: string; name: string }
type Model = { name: string; displayName: string }

export const directory = {
  roles: () =>
    request<{ roles: DirectoryRole[]; admin: boolean }>(
      AUTH_API_URL,
      '/api/directory/roles',
    ),
  permissions: () =>
    request<{ permissions: DirectoryPermission[] }>(
      AUTH_API_URL,
      '/api/directory/permissions',
    ),
  members: () =>
    request<{ members: Member[] }>(AUTH_API_URL, '/api/directory/members'),
  models: () =>
    request<{ models: Model[] }>(AUTH_API_URL, '/api/directory/models'),
  createRole: (name: string, displayName: string) =>
    request(AUTH_API_URL, '/api/directory/roles', {
      method: 'POST',
      body: { name, displayName },
    }),
  membership: (role: string, identity: string, enabled: boolean) =>
    request(
      AUTH_API_URL,
      '/api/directory/roles/' + encodeURIComponent(role) + '/membership',
      {
        method: 'POST',
        body: { identity, enabled },
      },
    ),
  createPermission: (body: {
    name: string
    role: string
    model: string
    resources: string[]
    actions: string[]
  }) =>
    request(AUTH_API_URL, '/api/directory/permissions', {
      method: 'POST',
      body,
    }),
  bindPermission: (name: string, role: string, enabled: boolean) =>
    request(
      AUTH_API_URL,
      '/api/directory/permissions/' + encodeURIComponent(name) + '/roles',
      {
        method: 'POST',
        body: { role, enabled },
      },
    ),
}
