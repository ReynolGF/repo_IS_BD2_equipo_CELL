import type { Permission } from "#/shared/domain/auth/Permission";

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    /** Permiso de UI requerido por la ruta; lo evalúa el layout autenticado. */
    permission?: Permission;
  }
}
