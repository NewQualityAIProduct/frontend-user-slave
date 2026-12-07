export const USER_ROLES = ['admin', 'member', 'sub_account'] as const
export type UserRole = (typeof USER_ROLES)[number]

export const GRANT_PERMISSIONS = ['view', 'edit', 'admin'] as const
export type GrantPermission = (typeof GRANT_PERMISSIONS)[number]

export const REQUIREMENT_STATUSES = ['draft', 'active', 'deprecated'] as const
export type RequirementStatus = (typeof REQUIREMENT_STATUSES)[number]

export interface User {
  casdoorLinked?: boolean
  id: string
  username: string
  email?: string
  displayName: string
  role: UserRole
  parentId?: string | null
  enabled?: boolean
  createdAt?: string
}

export interface Group {
  id: string
  name: string
  description?: string
  ownerId?: string
  ownerName?: string
  requirementCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface Requirement {
  id: string
  groupId: string
  key?: string
  title: string
  content: string
  status: RequirementStatus
  mentionedIds: string[]
  createdBy?: string
  createdByName?: string
  createdAt?: string
  updatedAt?: string
}

export interface Grant {
  roleId?: string
  id: string
  groupId: string
  userId: string
  username?: string
  displayName?: string
  permission: GrantPermission
  createdAt?: string
}

export interface LineageNode {
  id: string
  title: string
  key?: string
  groupId?: string
  status?: RequirementStatus | string
}

export interface LineageEdge {
  source: string
  target: string
}

export interface LineageGraph {
  nodes: LineageNode[]
  edges: LineageEdge[]
}

export interface McpTool {
  name: string
  description?: string
  inputSchema?: Record<string, unknown>
}

export interface McpInvokeResult {
  ok: boolean
  tool: string
  content?: unknown
  error?: string
}

export interface PageResult<T> {
  items: T[]
  total?: number
}
