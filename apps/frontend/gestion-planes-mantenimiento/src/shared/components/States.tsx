import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "./Button";
import styles from "#/shared/styles/components.module.css";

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
