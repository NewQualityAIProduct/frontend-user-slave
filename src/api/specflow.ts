import { SPECFLOW_API_URL } from '../lib/env.ts'
import type { Grant, GrantPermission, Group } from '../types/models.ts'
import { asList, request } from './http.ts'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function unwrapSingle(raw: unknown, key: string): unknown {
  return isRecord(raw) && isRecord(raw[key]) ? raw[key] : raw
}

function str(value: unknown, fallback = ''): string {
  return value === undefined || value === null ? fallback : String(value)
}

function toBackendPermission(permission: GrantPermission): string {
  if (permission === 'edit') return 'WRITE'
  if (permission === 'admin') return 'ADMIN'
  return 'READ'
}

function toFrontendPermission(value: unknown): GrantPermission {
  const text = str(value).toUpperCase()
  if (text === 'WRITE' || text === 'EDIT') return 'edit'
  if (text === 'ADMIN') return 'admin'
  return 'view'
}

function normalizeGroup(raw: unknown): Group {
  const record = isRecord(unwrapSingle(raw, 'group')) ? (unwrapSingle(raw, 'group') as Record<string, unknown>) : {}
  return {
    id: str(record.id ?? record.groupId),
    name: str(record.name ?? record.title),
    description: record.description ? str(record.description) : undefined,
    ownerId: record.ownerId || record.owner_id ? str(record.ownerId ?? record.owner_id) : undefined,
    ownerName: record.ownerName || record.owner_name ? str(record.ownerName ?? record.owner_name) : undefined,
    requirementCount:
      typeof record.requirementCount === 'number'
        ? record.requirementCount
        : typeof record.requirement_count === 'number'
          ? record.requirement_count
          : undefined,
    createdAt: record.createdAt || record.created_at ? str(record.createdAt ?? record.created_at) : undefined,
    updatedAt: record.updatedAt || record.updated_at ? str(record.updatedAt ?? record.updated_at) : undefined,
  }
}

function normalizeGrant(raw: unknown): Grant {
  const source = unwrapSingle(raw, 'grant')
  const record = isRecord(source) ? source : {}
  const grantee = isRecord(record.grantee) ? record.grantee : {}
  const isGroupGrant =
    str(record.resourceType ?? record.resource_type).toUpperCase() === 'GROUP' ||
    (!record.resourceType && !record.resource_type && !!record.groupId)
  const resourceKey = isGroupGrant ? record.resourceId ?? record.resource_id : undefined
  return {
    id: str(record.id ?? record.grantId),
    roleId: record.roleId ? str(record.roleId) : undefined,
    groupId: str(record.groupId ?? record.group_id ?? resourceKey),
    userId: str(record.granteeId ?? record.grantee_id ?? record.userId ?? grantee.id),
    username: grantee.username ? str(grantee.username) : record.username ? str(record.username) : undefined,
    displayName: grantee.name
      ? str(grantee.name)
      : record.displayName || record.display_name
        ? str(record.displayName ?? record.display_name)
        : undefined,
    permission: toFrontendPermission(record.permission ?? record.role),
    createdAt: record.createdAt || record.created_at ? str(record.createdAt ?? record.created_at) : undefined,
  }
}

export async function listGroups(): Promise<Group[]> {
  const payload = await request<unknown>(SPECFLOW_API_URL, '/api/groups')
  return asList<unknown>(payload).map(normalizeGroup)
}

export async function getGroup(id: string): Promise<Group> {
  const payload = await request<unknown>(SPECFLOW_API_URL, `/api/groups/${id}`)
  return normalizeGroup(payload)
}

export async function listGrants(resourceId: string, resourceType: 'GROUP' | 'REQUIREMENT'): Promise<Grant[]> {
  const payload = await request<unknown>(SPECFLOW_API_URL, '/api/grants', {
    query: { resourceType, resourceId },
  })
  return asList<unknown>(payload).map(normalizeGrant)
}

export async function createGrant(input: {
  resourceId: string
  resourceType: 'GROUP' | 'REQUIREMENT'
  userId?: string
  roleId?: string
  permission: GrantPermission
}): Promise<Grant> {
  const payload = await request<unknown>(SPECFLOW_API_URL, '/api/grants', {
    method: 'POST',
    body: {
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      roleId: input.roleId,
      granteeId: input.userId,
      permission: toBackendPermission(input.permission),
    },
  })
  return normalizeGrant(payload)
}

export async function deleteGrant(id: string): Promise<void> {
  await request<unknown>(SPECFLOW_API_URL, `/api/grants/${id}`, { method: 'DELETE' })
}

export async function getRequirement(id: string): Promise<Group> {
  const payload = await request<unknown>(SPECFLOW_API_URL, `/api/requirements/${id}`)
  const record = unwrapSingle(payload, 'requirement')
  if (!isRecord(record)) throw new Error('Requirement unavailable')
  return { id: str(record.id ?? record.requirementId), name: str(record.title) }
}
