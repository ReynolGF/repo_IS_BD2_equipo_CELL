/**
 * Componente que bloquea el contenido de una ruta cuando el rol del usuario no tiene el permiso de UI requerido. Es complementario al control del backend, que sigue siendo la autoridad final.
 */

import { Link } from "@tanstack/react-router";
import { ShieldX } from "lucide-react";
import type { PropsWithChildren } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import type { Permission } from "#/shared/domain/auth/Permission";
import { Button } from "#/shared/components/Button";
import { EmptyState } from "#/shared/components/EmptyState";
import sharedStyles from "#/shared/styles/components.module.css";

/** Complemento de UI para rutas protegidas. El backend sigue siendo la autoridad. */
export function PermissionGate({
  permission,
  children,
}: PropsWithChildren<{ permission: Permission }>) {
  const { hasPermission } = useAuthorization();

  if (!hasPermission(permission)) {
    return (
      <div className={sharedStyles.page}>
        <div className={sharedStyles.panel}>
          <EmptyState
            icon={<ShieldX size={22} aria-hidden="true" />}
            title="Esta sección no está disponible para tu perfil"
            description="La navegación y las acciones visibles dependen de los roles aprobados. Si necesitas acceso, solicita la autorización correspondiente al administrador de la planta."
            action={
              <Link to="/">
                <Button variant="secondary">Volver al panel</Button>
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return children;
}
