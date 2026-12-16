/**
 * Layout de la rama `/_authenticated`: envuelve las páginas en `AppShell` y aplica el `PermissionGate` correspondiente al permiso declarado en `staticData.permission` de la ruta activa.
 */

import { Outlet, useMatches } from "@tanstack/react-router";
import type { Permission } from "#/shared/domain/auth/Permission";
import { AppShell } from "./AppShell";
import { PermissionGate } from "./PermissionGate";

/**
 * Guard centralizado de rutas: cada ruta declara su permiso en `staticData` y
 * este layout aplica `PermissionGate` una sola vez para toda la rama activa.
 */
export function AuthenticatedLayout() {
  const matches = useMatches();
  const requiredPermission = [...matches]
    .reverse()
    .map((match) => match.staticData?.permission)
    .find((permission): permission is Permission => Boolean(permission));

  return (
    <AppShell>
      {requiredPermission ? (
        <PermissionGate permission={requiredPermission}>
          <Outlet />
        </PermissionGate>
      ) : (
        <Outlet />
      )}
    </AppShell>
  );
}
