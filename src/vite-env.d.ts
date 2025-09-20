/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE: string
  readonly VITE_BUILD_VERSION: string
  readonly VITE_ORIENTATION: string
  readonly VITE_MOUSE_CONTROLS: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
