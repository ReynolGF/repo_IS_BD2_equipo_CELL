/// <reference types="vite/client" />

/**
 * Tipado de las variables de entorno de Vite expuestas al frontend.
 *
 * Solo `VITE_API_URL` está definida por la aplicación; `shared/config/env.ts` la
 * valida y aplica el valor por defecto `http://localhost:8000`.
 */
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}

/** Extiende `import.meta` con las variables de entorno tipadas de la aplicación. */
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
