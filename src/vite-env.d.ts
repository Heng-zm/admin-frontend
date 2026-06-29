/// <reference types="vite/client" />
declare module '*.css';
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_API_BASE_URL_SECONDARY?: string;
  readonly VITE_API_BASE_URLS?: string;
}
interface ImportMeta { readonly env: ImportMetaEnv; }
