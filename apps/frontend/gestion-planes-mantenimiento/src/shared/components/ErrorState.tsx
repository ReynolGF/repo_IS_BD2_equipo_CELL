import { AlertCircle } from "lucide-react";
import { Button } from "./Button";
import styles from "#/shared/styles/components.module.css";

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
