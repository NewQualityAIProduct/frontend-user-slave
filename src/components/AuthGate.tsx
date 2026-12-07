import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../auth/AuthContext.tsx'
import { Button } from './ui/button.tsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card.tsx'

/** 与 frontend-login-slave / 主应用对齐的事件名 */
const AUTH_LOGOUT_EVENT = 'auth:logout'

export function AuthGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const { status, token, refresh } = useAuth()
  const embedded = Boolean(window.__POWERED_BY_WUJIE__)

  const unauthenticated = !token || status === 'anonymous' || status === 'expired'

  // 会话过期：广播 auth:logout 让宿主同步清会话，
  // 否则宿主仍认为已登录，跳到 /login 又会被弹回，形成死循环。
  useEffect(() => {
    if (embedded && status === 'expired') {
      window.$wujie?.bus?.$emit(AUTH_LOGOUT_EVENT, { type: AUTH_LOGOUT_EVENT })
    }
  }, [embedded, status])

  // 无界嵌入时未登录 → 回宿主登录页；宿主路由守卫会带上 redirect。
  // 独立运行时保留原来的“需要登录”卡片。
  useEffect(() => {
    if (!embedded || status === 'loading' || !unauthenticated) return
    const jump = window.$wujie?.props?.jump
    if (typeof jump === 'function') {
      jump('/login')
    }
  }, [embedded, status, token, unauthenticated])

  if (status === 'loading') {
    return <p className="text-sm text-ink-500">{t('auth.loading')}</p>
  }

  if (unauthenticated) {
    if (embedded) {
      return <p className="text-sm text-ink-500">{t('auth.redirecting')}</p>
    }

    return (
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>{t('auth.required')}</CardTitle>
          <CardDescription>{t('auth.requiredHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => void refresh()}>
            {t('common.retry')}
          </Button>
        </CardContent>
      </Card>
    )
  }

  return children
}
