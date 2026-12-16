/**
 * Estado de error reutilizable con mensaje y botón opcional de reintento; se usa en todas las vistas con consultas de datos.
 */

import { AlertCircle } from "lucide-react";
import { Button } from "./Button";
import styles from "#/shared/styles/components.module.css";

/**
 * Aviso de error de carga.
 *
 * @param props - `message` y `onRetry` opcional.
 * @returns Un bloque con `role="alert"` y botón "Reintentar" si se proporciona `onRetry`.
 */
export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className={styles.errorState} role="alert">
      <AlertCircle
        size={20}
        className={styles.errorStateIcon}
        aria-hidden="true"
      />
      <div>
        <strong>No pudimos cargar la información</strong>
        <p style={{ marginTop: 2 }}>{message}</p>
      </div>
      {onRetry ? (
        <Button
          variant="secondary"
          size="small"
          onClick={onRetry}
          style={{ marginLeft: "auto" }}
        >
          Reintentar
        </Button>
      ) : null}
    </div>
  );
}
