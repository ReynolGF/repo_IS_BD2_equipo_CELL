/**
 * Augmentación de tipos de TanStack Router para declarar `staticData.permission` en las rutas. Se importa por efecto secundario en `router.tsx`.
 */

import type { Permission } from "#/shared/domain/auth/Permission";

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    /** Permiso de UI requerido por la ruta; lo evalúa el layout autenticado. */
    permission?: Permission;
  }
}
