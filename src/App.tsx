import { AuthGate } from './components/AuthGate.tsx'
import { AuthProvider } from './auth/AuthContext.tsx'
import { readAuthToken } from './lib/storage.ts'
import { NotFoundPage } from './pages/NotFoundPage.tsx'
import { UserWorkspace } from './UserWorkspace.tsx'

export default function App() {
  if (!window.__POWERED_BY_WUJIE__ && !readAuthToken()) return <NotFoundPage />

  return (
    <AuthProvider>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
        <AuthGate><UserWorkspace /></AuthGate>
      </main>
    </AuthProvider>
  )
}
