/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_AUTH_API_URL?: string
  readonly VITE_USER_API_URL?: string
  readonly VITE_SETTINGS_API_URL?: string
  readonly VITE_SPECFLOW_API_URL?: string
  readonly VITE_AUTH_TOKEN_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
