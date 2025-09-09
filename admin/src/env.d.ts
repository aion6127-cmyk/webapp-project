/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly MAPBOX_ACCESS_TOKEN?: string
  readonly MAPBOX_SECRET_TOKEN?: string
  readonly MAPBOX_STYLE?: string
  readonly VITE_MAPBOX_TOKEN?: string
  readonly VITE_MAPBOX_STYLE?: string
}
interface ImportMeta { readonly env: ImportMetaEnv }
