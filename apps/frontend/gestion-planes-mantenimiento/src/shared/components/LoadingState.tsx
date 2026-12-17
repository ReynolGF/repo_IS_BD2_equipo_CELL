/**
 * Indicador de carga accesible con texto configurable.
 */

import { Loader2 } from "lucide-react";
import styles from "#/shared/styles/components.module.css";

/**
 * Estado de carga con spinner.
 *
 * @param props - `label` (texto mostrado; por defecto "Cargando información.").
 * @returns Un bloque `role="status"` con `aria-live="polite"`.
 */
export function LoadingState({
  label = "Cargando información…",
}: {
  label?: string;
}) {
  return (
    <div className={styles.emptyState} role="status" aria-live="polite">
      <Loader2 size={22} className="spin" aria-hidden="true" />
      <p className={styles.emptyText}>{label}</p>
    </div>
  );
}
