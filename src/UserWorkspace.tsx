import { useEffect, useState, useSyncExternalStore, type FormEvent, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { createGrant, deleteGrant, getGroup, getRequirement, listGrants, listGroups } from './api/specflow.ts'
import { directory, type DirectoryRole } from './api/directory.ts'
import { OrganizationPage } from './pages/OrganizationPage.tsx'
import { listUsers } from './api/users.ts'
import { Button } from './components/ui/button.tsx'
import { Label } from './components/ui/label.tsx'
import { Select } from './components/ui/select.tsx'
import { Table, TBody, TD, TH, THead, TR } from './components/ui/table.tsx'
import { SubAccountsPage } from './pages/SubAccountsPage.tsx'
import type { Grant, GrantPermission, Group, User } from './types/models.ts'

const prefix = window.__POWERED_BY_WUJIE__ ? '/users' : ''
const grantsPath = prefix + '/grants'

const noSubscription = () => () => {}
const standalonePath = () => window.location.pathname

function hostHref(path: string) {
  return window.$wujie?.props?.routing?.createHref(path) ?? path
}

function follow(event: MouseEvent<HTMLAnchorElement>) {
  const jump = window.$wujie?.props?.jump
  if (!jump || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
  event.preventDefault()
  const { pathname, search } = new URL(event.currentTarget.href)
  jump(pathname + search)
}

export function UserWorkspace() {
  const { t } = useTranslation()
  const routing = window.$wujie?.props?.routing
  const hostPath = useSyncExternalStore(routing?.subscribe ?? noSubscription, routing?.getPath ?? standalonePath)
  const path = hostPath.split('?')[0].slice(prefix.length) || '/'
  const match = /^\/grants(?:\/(requirements\/)?([^/]+))?\/?$/.exec(path)
  const organization = path === '/organization'
  const resourceId = match?.[2]
  const resourceType = match?.[1] ? 'REQUIREMENT' : 'GROUP'
  const tabClass = (active: boolean) =>
    'rounded-md px-3 py-2 text-sm font-medium ' + (active ? 'bg-vermilion-100 text-vermilion-800' : 'hover:bg-paper-50')

  return (
    <>
      <header className="mb-6 border-b border-ink-200 pb-4">
        <h1 className="mb-4 font-display text-3xl font-semibold">{t('access.title')}</h1>
        <nav className="flex flex-wrap gap-2" aria-label={t('access.title')}>
          <a href={hostHref(prefix || '/')} onClick={follow} className={tabClass(!match && !organization)} aria-current={!match && !organization ? 'page' : undefined}>{t('nav.subAccounts')}</a>
          <a href={hostHref(grantsPath)} onClick={follow} className={tabClass(!!match)} aria-current={match ? 'page' : undefined}>{t('access.grants')}</a>
          <a href={hostHref(prefix + '/organization')} onClick={follow} className={tabClass(organization)} aria-current={organization ? 'page' : undefined}>{t('organization.title')}</a>
        </nav>
      </header>
      {organization ? <OrganizationPage /> : match ? (resourceId ? <ResourceGrants key={resourceType + resourceId} resourceId={resourceId} resourceType={resourceType} /> : <GroupList />) : <SubAccountsPage />}
    </>
  )
}

function GroupList() {
  const { t } = useTranslation()
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void listGroups().then((items) => { if (active) setGroups(items) }).catch((cause: Error) => { if (active) setError(cause.message) })
    return () => { active = false }
  }, [])
  return (
    <section>
      <h2 className="mb-4 font-display text-xl font-semibold">{t('access.selectGroup')}</h2>
      {error ? <p role="alert">{error}</p> : !groups ? <p role="status">{t('common.loading')}</p> :
        <ul className="grid gap-2 sm:grid-cols-2">
          {groups.map((group) => <li key={group.id}><a className="block rounded-md border border-ink-200 bg-paper-white p-4 hover:border-vermilion-500" href={hostHref(grantsPath + '/' + encodeURIComponent(group.id))} onClick={follow}>{group.name}</a></li>)}
          {groups.length === 0 ? <li>{t('access.noGroups')}</li> : null}
        </ul>}
    </section>
  )
}

function ResourceGrants({ resourceId, resourceType }: { resourceId: string; resourceType: 'GROUP' | 'REQUIREMENT' }) {
  const { t } = useTranslation()
  const [resource, setResource] = useState<Group | null>(null)
  const [roles, setRoles] = useState<DirectoryRole[]>([])
  const [roleError, setRoleError] = useState('')
  const [subject, setSubject] = useState<'user' | 'role'>('user')
  const [grants, setGrants] = useState<Grant[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [userId, setUserId] = useState('')
  const [permission, setPermission] = useState<GrantPermission>('view')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    const target = resourceType === 'GROUP' ? getGroup(resourceId) : getRequirement(resourceId)
    void directory.roles().then(({ roles }) => { if (active) setRoles(roles.filter((role) => role.enabled)) })
      .catch((cause: Error) => { if (active) setRoleError(cause.message) })
    void Promise.all([target, listGrants(resourceId, resourceType), listUsers()])
      .then(([nextGroup, nextGrants, nextUsers]) => {
        if (!active) return
        setResource(nextGroup)
        setGrants(nextGrants)
        setUsers(nextUsers)
      })
      .catch((cause: Error) => { if (active) setError(cause.message) })
    return () => { active = false }
  }, [resourceId, resourceType])

  async function mutate(operation: () => Promise<unknown>) {
    setBusy(true)
    setError('')
    try {
      await operation()
      setGrants(await listGrants(resourceId, resourceType))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('common.error'))
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!userId || busy) return
    void mutate(async () => {
      await createGrant({ resourceId, resourceType, permission, ...(subject === 'role' ? { roleId: userId } : { userId }) })
      setUserId('')
    })
  }

  return (
    <section className="space-y-4">
      <a className="text-sm text-vermilion-800 underline" href={hostHref(grantsPath)} onClick={follow}>{t('access.selectGroup')}</a>
      {error ? <p className="ui-error" role="alert">{!resource ? t('access.unavailable') + ' ' : ''}{error}</p> : null}
      {!resource && !error ? <p role="status">{t('common.loading')}</p> : null}
      {resource ? (
        <>
          <header className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold">{resource.name}</h2>
            {window.__POWERED_BY_WUJIE__ ? <a className="text-sm text-vermilion-800 underline" href={hostHref('/specflow/' + (resourceType === 'GROUP' ? 'groups/' : 'requirements/') + encodeURIComponent(resource.id))} onClick={follow}>{t(resourceType === 'GROUP' ? 'access.back' : 'organization.backRequirement')}</a> : null}
          </header>
          <form onSubmit={submit} className="flex flex-wrap items-end gap-3 rounded-lg border border-ink-200 bg-paper-white p-4">
            <div className="grid gap-1.5">
              <Label htmlFor="grant-subject">{t('organization.granteeType')}</Label>
              <Select id="grant-subject" value={subject} onChange={(event) => {
                setSubject(event.target.value as 'user' | 'role')
                setUserId('')
              }}>
                <option value="user">{t('groupDetail.grantUser')}</option>
                <option value="role">{t('organization.role')}</option>
              </Select>
            </div>
            <div className="grid flex-1 gap-1.5">
              <Label htmlFor="grant-user">{t(subject === 'role' ? 'organization.role' : 'groupDetail.grantUser')}</Label>
              <Select id="grant-user" value={userId} onChange={(event) => setUserId(event.target.value)}>
                <option value="">{t(subject === 'role' ? 'organization.selectRole' : 'groupDetail.userIdPlaceholder')}</option>
                {subject === 'role' ? roles.map((role) => <option key={role.id} value={role.id}>{role.displayName || role.name}</option>) : users.map((user) => <option key={user.id} value={user.id}>{user.displayName || user.username}</option>)}
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="grant-permission">{t('groupDetail.permission')}</Label>
              <Select id="grant-permission" value={permission} onChange={(event) => setPermission(event.target.value as GrantPermission)}>
                <option value="view">{t('groupDetail.view')}</option>
                <option value="edit">{t('groupDetail.edit')}</option>
                <option value="admin">{t('groupDetail.admin')}</option>
              </Select>
            </div>
            <Button type="submit" disabled={busy || !userId}>{t('groupDetail.addGrant')}</Button>
          </form>
          {subject === 'role' && roleError ? <p className="ui-error" role="alert">{roleError}</p> : null}
          {grants.length === 0 ? <p>{t('groupDetail.emptyGrants')}</p> : (
            <Table>
              <THead><TR><TH>{t('subAccounts.username')}</TH><TH>{t('groupDetail.permission')}</TH><TH>{t('common.actions')}</TH></TR></THead>
              <TBody>
                {grants.map((grant) => (
                  <TR key={grant.id}>
                    <TD>{grant.roleId ? roles.find((role) => role.id === grant.roleId)?.displayName || grant.roleId : grant.displayName || grant.username || grant.userId}</TD>
                    <TD>{t('groupDetail.' + grant.permission)}</TD>
                    <TD><Button size="sm" variant="ghost" disabled={busy} onClick={() => void mutate(() => deleteGrant(grant.id))}>{t('access.revoke')}</Button></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </>
      ) : null}
    </section>
  )
}
