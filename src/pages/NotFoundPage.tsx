import type { CSSProperties } from 'react'

const wrapStyle: CSSProperties = {
  minHeight: '100vh',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 12,
  fontFamily: "'IBM Plex Sans', system-ui, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif",
  color: '#6d6658',
  background: '#f6f1e6',
}

const codeStyle: CSSProperties = {
  margin: 0,
  fontFamily: "'Source Serif 4', Georgia, 'Noto Serif SC', 'Songti SC', 'SimSun', serif",
  fontSize: 72,
  fontWeight: 600,
  lineHeight: 1,
  color: '#1c1914',
}

/**
 * 独立运行且未登录时的兜底页：
 * 子应用不允许脱离主应用（http://localhost:5173）直接通过端口访问。
 */
export function NotFoundPage() {
  return (
    <div style={wrapStyle}>
      <p style={codeStyle}>404</p>
      <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#3f3a32' }}>
        页面不存在或无权访问
      </p>
      <p style={{ margin: 0, fontSize: 13 }}>
        子应用不支持通过本端口单独访问，请从主应用进入。
      </p>
    </div>
  )
}