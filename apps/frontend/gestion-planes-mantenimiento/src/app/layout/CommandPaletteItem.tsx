/**
 * Elemento individual de la paleta de comandos. Oculta la opción si el usuario no tiene el permiso de UI requerido por la ruta.
 */

import { useNavigate } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import styles from "./CommandPalette.module.css";
import type { NavRoute } from "./navigation";

interface CommandPaletteItemProps {
  route: NavRoute;
  section: string;
  onSelect: () => void;
}

/**
 * Botón de resultado de la paleta de comandos.
 *
 * @param props - `route` (ruta de navegación), `section` (nombre de la sección) y `onSelect` (callback para cerrar la paleta).
 * @returns El elemento de lista o `null` si el rol no tiene el permiso `route.permission`.
 * Utiliza `useAuthorization` y `useNavigate` de TanStack Router.
 */
export function CommandPaletteItem({
  route,
  section,
  onSelect,
}: CommandPaletteItemProps) {
  const navigate = useNavigate();
  const { hasPermission } = useAuthorization();
  if (!hasPermission(route.permission)) return null;

  const Icon = route.Icon;
  return (
    <li>
      <button
        type="button"
        className={styles.item}
        onClick={() => {
          onSelect();
          void navigate({ to: route.to });
        }}
      >
        <span className={styles.itemIcon}>
          <Icon size={17} aria-hidden="true" />
        </span>
        <span className={styles.itemText}>
          <strong>{route.label}</strong>
          <small>{section}</small>
        </span>
        <ChevronRight size={15} aria-hidden="true" />
      </button>
    </li>
  );
}
