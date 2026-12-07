import { StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import App from './App.tsx'
import { subscribeLanguage } from './i18n/index.ts'
import './index.css'

let stopLanguage: (() => void) | undefined
let root: Root | undefined

function render() {
  const container = document.getElementById('root')
  if (!container) {
    return
  }

  // 保活（alive）模式下实例会留在内存中，避免重复 createRoot
  if (root) {
    return
  }

  stopLanguage = subscribeLanguage()
  if (window.__POWERED_BY_WUJIE__) container.dataset.embedded = 'true'
  root = createRoot(container)
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

function unmount() {
  stopLanguage?.()
  stopLanguage = undefined
  root?.unmount()
  root = undefined
}

if (window.__POWERED_BY_WUJIE__) {
  window.__WUJIE_MOUNT = render
  window.__WUJIE_UNMOUNT = unmount
  // Vite 异步加载，fiber 可能先于本模块执行；无界 mount 自带去重标记
  window.__WUJIE.mount()
} else {
  render()
}
