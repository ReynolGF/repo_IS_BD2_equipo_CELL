/**
 * Estado vacío reutilizable con icono, título, descripción y acción opcional.
 */

import { Inbox } from "lucide-react";
import type { ReactNode } from "react";
import styles from "#/shared/styles/components.module.css";

/**
 * Mensaje de lista o resultado vacío.
 *
 * @param props - `title`, `description`, `action` e `icon`.
 * @returns Bloque visual con el icono por defecto `Inbox`.
 */
export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className={styles.emptyState}>
      <div className={styles.emptyIcon}>
        {icon ?? <Inbox size={22} aria-hidden="true" />}
      </div>
      <p className={styles.emptyTitle}>{title}</p>
      {description ? <p className={styles.emptyText}>{description}</p> : null}
      {action}
    </div>
  );
}
