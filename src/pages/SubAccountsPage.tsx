import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { createSubAccount, deleteSubAccount, listSubAccounts, updateSubAccount } from '../api/users.ts'
import { Badge } from '../components/ui/badge.tsx'
import { Button } from '../components/ui/button.tsx'
import { Dialog } from '../components/ui/dialog.tsx'
import { Input } from '../components/ui/input.tsx'
import { Label } from '../components/ui/label.tsx'
import { Table, TBody, TD, TH, THead, TR } from '../components/ui/table.tsx'
import { formatDateTime } from '../lib/utils.ts'
import type { User } from '../types/models.ts'

export function SubAccountsPage() {
  const { t } = useTranslation()
  const [items, setItems] = useState<User[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    void listSubAccounts()
      .then((next) => {
        if (!cancelled) {
          setItems(next)
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : t('common.error'))
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [t])

  const openForm = (user: User | null) => {
    setEditing(user)
    setUsername(user?.username ?? '')
    setDisplayName(user?.displayName ?? '')
    setPassword('')
    setEmail('')
    setError(null)
    setOpen(true)
  }

  const submit = async () => {
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        const updated = await updateSubAccount(editing.id, { ...(editing.casdoorLinked ? {} : { username }), displayName })
        setItems((current) => current.map((item) => item.id === updated.id ? updated : item))
      } else {
        const created = await createSubAccount({
          username,
          password,
          displayName: displayName || undefined,
          email: email || undefined,
        })
        setItems((current) => [created, ...current])
      }
      setOpen(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('common.error'))
    } finally {
      setSaving(false)
    }
  }

  const changeStatus = async (user: User) => {
    if (user.enabled !== false && !window.confirm(t('subAccounts.confirmDisable'))) return
    setSaving(true)
    setError(null)
    try {
      if (user.enabled === false) {
        const updated = await updateSubAccount(user.id, { status: 'ACTIVE' })
        setItems((current) => current.map((item) => item.id === updated.id ? updated : item))
      } else {
        await deleteSubAccount(user.id)
        setItems((current) => current.map((item) => item.id === user.id ? { ...item, enabled: false } : item))
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('common.error'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl leading-tight font-semibold">{t('subAccounts.title')}</h2>
          <p className="mt-1 text-sm text-ink-500">{t('subAccounts.subtitle')}</p>
        </div>
        <Button disabled={saving} onClick={() => openForm(null)}>
          <Plus size={15} />
          {t('subAccounts.create')}
        </Button>
      </div>
      {error && !open ? <p className="ui-error mb-4" role="alert">{error}</p> : null}
      {loading ? (
        <div className="h-48 animate-pulse rounded-lg border border-ink-200 bg-paper-50" aria-label={t('common.loading')} />
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-ink-300 bg-paper-50 px-6 py-8">
          <p className="font-display text-base text-ink-700">{t('subAccounts.empty')}</p>
        </div>
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>{t('subAccounts.username')}</TH>
              <TH>{t('subAccounts.displayName')}</TH>
              <TH>{t('subAccounts.role')}</TH>
              <TH>{t('common.status')}</TH>
              <TH>{t('common.createdAt')}</TH>
              <TH>{t('common.actions')}</TH>
            </TR>
          </THead>
          <TBody>
            {items.map((user) => (
              <TR key={user.id}>
                <TD className="font-mono text-xs text-ink-600">{user.username || user.displayName || '—'}</TD>
                <TD>{user.displayName || '—'}</TD>
                <TD>{t(`role.${user.role}`)}</TD>
                <TD>
                  <Badge variant={user.enabled === false ? 'rose' : 'pine'}>
                    {user.enabled === false ? t('subAccounts.disabled') : t('subAccounts.enabled')}
                  </Badge>
                </TD>
                <TD className="font-mono text-xs text-ink-500">{formatDateTime(user.createdAt)}</TD>
                <TD className="space-x-2">
                  <Button size="sm" variant="outline" disabled={saving} onClick={() => openForm(user)}>
                    {t('subAccounts.edit')}
                  </Button>
                  <Button size="sm" variant="ghost" disabled={saving} onClick={() => void changeStatus(user)}>
                    {user.enabled === false ? t('subAccounts.enable') : t('subAccounts.disable')}
                  </Button>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} title={t(editing ? 'subAccounts.edit' : 'subAccounts.create')}>
        <div className="space-y-3">
          {error ? <p className="ui-error" role="alert">{error}</p> : null}
          <div className="grid gap-1.5">
            <Label htmlFor="account-username">{t('subAccounts.username')}</Label>
            <Input id="account-username" readOnly={editing?.casdoorLinked} value={username} onChange={(event) => setUsername(event.target.value)} />
          </div>
          {!editing ? (
            <div className="grid gap-1.5">
              <Label htmlFor="account-password">{t('subAccounts.password')}</Label>
              <Input
                id="account-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
          ) : null}
          <div className="grid gap-1.5">
            <Label htmlFor="account-displayName">{t('subAccounts.displayName')}</Label>
            <Input id="account-displayName" value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
          </div>
          {!editing ? (
            <div className="grid gap-1.5">
              <Label htmlFor="account-email">{t('subAccounts.email')}</Label>
              <Input id="account-email" value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={() => void submit()} disabled={!username.trim() || (!editing && !password) || saving}>
              {t(editing ? 'common.save' : 'common.create')}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  )
}
