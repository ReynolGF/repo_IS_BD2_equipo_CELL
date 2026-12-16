/**
 * Modal base para vistas de detalle: resuelve los estados de carga y error y delega el contenido al componente que lo usa.
 */

import type { ReactNode } from "react";
import { Modal } from "./Modal";
import { ErrorState } from "./ErrorState";
import { LoadingState } from "./LoadingState";
import styles from "#/shared/styles/components.module.css";

interface DetailModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  loading?: boolean;
  loadingLabel?: string;
  error?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

/** Modal base para vistas de detalle: resuelve carga, error y contenido. */
export function DetailModal({
  open,
  onClose,
  title,
  description,
  loading = false,
  loadingLabel = "Cargando detalle…",
  error = false,
  errorMessage = "No fue posible cargar el detalle.",
  onRetry,
  footer,
  children,
}: DetailModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={footer}
    >
      {loading ? <LoadingState label={loadingLabel} /> : null}
      {!loading && error ? (
        <ErrorState message={errorMessage} onRetry={onRetry} />
      ) : null}
      {!loading && !error ? (
        <div className={styles.detailBody}>{children}</div>
      ) : null}
    </Modal>
  );
}
