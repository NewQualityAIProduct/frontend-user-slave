import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { directory } from '../api/directory.ts'
import { Button } from '../components/ui/button.tsx'
import { Input } from '../components/ui/input.tsx'
import { Select } from '../components/ui/select.tsx'

async function loadDirectory() {
  const access = await directory.roles()
  if (!access.admin)
    return { ...access, permissions: [], members: [], models: [] }
  const [permissions, members, models] = await Promise.all([
    directory.permissions(),
    directory.members(),
    directory.models(),
  ])
  return { ...access, ...permissions, ...members, ...models }
}

export function OrganizationPage() {
  const { t } = useTranslation()
  const [data, setData] = useState<Awaited<ReturnType<typeof loadDirectory>>>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState('')
  const [member, setMember] = useState('')
  const [policy, setPolicy] = useState('')
  const role = data?.roles.find((item) => item.id === selected)
  const fail = (cause: unknown) =>
    setError(cause instanceof Error ? cause.message : String(cause))

  useEffect(() => {
    let active = true
    void loadDirectory()
      .then((next) => {
        if (active) setData(next)
      })
      .catch((cause: Error) => {
        if (active) setError(cause.message)
      })
    return () => {
      active = false
    }
  }, [])

  async function mutate(save: () => Promise<unknown>) {
    setBusy(true)
    setError('')
    try {
      await save()
      setData(await loadDirectory())
    } catch (cause) {
      fail(cause)
    } finally {
      setBusy(false)
    }
  }

  function createRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void mutate(() =>
      directory.createRole(
        String(form.get('name')),
        String(form.get('displayName')),
      ),
    )
  }

  function createPermission(
    event: FormEvent<HTMLFormElement>,
    roleName: string,
  ) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const entries = (field: string) =>
      String(form.get(field))
        .split(/[,，]/)
        .map((value) => value.trim())
        .filter(Boolean)
    void mutate(() =>
      directory.createPermission({
        name: String(form.get('name')),
        role: roleName,
        model: String(form.get('model')),
        resources: entries('resources'),
        actions: entries('actions'),
      }),
    )
  }

  const panel = 'space-y-3 rounded-lg border border-ink-200 bg-paper-white p-4'
  const title = 'font-display text-lg font-semibold'
  return (
    <section className="space-y-4">
      <h2 className="font-display text-2xl font-semibold">
        {t('organization.title')}
      </h2>
      {error ? (
        <p className="ui-error" role="alert">
          {error}
        </p>
      ) : null}
      {!error && !data ? <p role="status">{t('common.loading')}</p> : null}
      {data?.admin ? (
        <form className={panel} onSubmit={createRole}>
          <h3 className={title}>{t('organization.createRole')}</h3>
          <div className="grid gap-2 sm:grid-cols-3">
            <label>
              {t('organization.key')}
              <Input name="name" required />
            </label>
            <label>
              {t('subAccounts.displayName')}
              <Input name="displayName" />
            </label>
            <Button className="self-end" type="submit" disabled={busy}>
              {t('common.create')}
            </Button>
          </div>
        </form>
      ) : null}
      {data ? (
        <div className={panel}>
          <label>
            {t('organization.role')}
            <Select
              value={selected}
              onChange={(event) => {
                setSelected(event.target.value)
                setMember('')
                setPolicy('')
              }}
            >
              <option value="">{t('organization.selectRole')}</option>
              {data.roles.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.displayName || item.name}
                </option>
              ))}
            </Select>
          </label>
        </div>
      ) : null}
      {data?.admin && role ? (
        <>
          <div className={panel}>
            <h3 className={title}>{t('organization.members')}</h3>
            <div className="flex gap-2">
              <Select
                aria-label={t('organization.members')}
                value={member}
                onChange={(event) => setMember(event.target.value)}
              >
                <option value="">{t('organization.selectMember')}</option>
                {data.members
                  .filter((item) => !role.users?.includes(item.id))
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </Select>
              <Button
                disabled={!member || busy}
                onClick={() =>
                  void mutate(async () => {
                    await directory.membership(role.name, member, true)
                    setMember('')
                  })
                }
              >
                {t('organization.add')}
              </Button>
            </div>
            <ul className="divide-y divide-ink-100">
              {role.users?.map((identity) => (
                <li
                  className="flex items-center justify-between gap-2 py-1"
                  key={identity}
                >
                  {data.members.find((item) => item.id === identity)?.name ||
                    identity}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() =>
                      void mutate(() =>
                        directory.membership(role.name, identity, false),
                      )
                    }
                  >
                    {t('access.revoke')}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
          <div className={panel}>
            <h3 className={title}>{t('organization.permissions')}</h3>
            <div className="flex gap-2">
              <Select
                aria-label={t('organization.permissions')}
                value={policy}
                onChange={(event) => setPolicy(event.target.value)}
              >
                <option value="">{t('organization.selectPermission')}</option>
                {data.permissions
                  .filter((item) => !item.roles?.includes(role.id))
                  .map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.displayName || item.name}
                    </option>
                  ))}
              </Select>
              <Button
                disabled={!policy || busy}
                onClick={() =>
                  void mutate(async () => {
                    await directory.bindPermission(policy, role.name, true)
                    setPolicy('')
                  })
                }
              >
                {t('organization.add')}
              </Button>
            </div>
            <ul className="divide-y divide-ink-100">
              {data.permissions
                .filter((item) => item.roles?.includes(role.id))
                .map((item) => (
                  <li
                    className="flex items-center justify-between gap-2 py-1"
                    key={item.name}
                  >
                    <div>
                      <p>{item.displayName || item.name}</p>
                      <p className="text-sm text-ink-600">
                        {item.resources?.join(', ')} ·{' '}
                        {item.actions?.join(', ')}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() =>
                        void mutate(() =>
                          directory.bindPermission(item.name, role.name, false),
                        )
                      }
                    >
                      {t('access.revoke')}
                    </Button>
                  </li>
                ))}
            </ul>
          </div>
          <form
            className={panel}
            onSubmit={(event) => createPermission(event, role.name)}
          >
            <h3 className={title}>{t('organization.createPermission')}</h3>
            {data.models.length === 0 ? (
              <p>{t('organization.noModels')}</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                <label>
                  {t('organization.key')}
                  <Input name="name" required />
                </label>
                <label>
                  {t('organization.model')}
                  <Select name="model" required>
                    {data.models.map((item) => (
                      <option key={item.name} value={item.name}>
                        {item.displayName || item.name}
                      </option>
                    ))}
                  </Select>
                </label>
                <label>
                  {t('organization.resources')}
                  <Input name="resources" required />
                </label>
                <label>
                  {t('organization.actions')}
                  <Input name="actions" required />
                </label>
                <Button type="submit" disabled={busy}>
                  {t('common.create')}
                </Button>
              </div>
            )}
          </form>
        </>
      ) : null}
    </section>
  )
}
