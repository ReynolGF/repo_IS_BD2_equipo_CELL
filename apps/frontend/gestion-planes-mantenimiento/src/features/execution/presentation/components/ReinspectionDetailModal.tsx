/**
 * Modal de detalle de una reinspección cargado bajo demanda con `GET /reinspections/{id}`.
 */

import { Modal } from "#/shared/components/Modal";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { useCompatReinspection } from "../hooks/useCompatReinspection";
import styles from "../styles/execution.module.css";

interface ReinspectionDetailModalProps {
  open: boolean;
  reinspectionId: string | null;
  onClose: () => void;
}

/**
 * Detalle de reinspección.
 *
 * @param props - `open`, `reinspectionId` y `onClose`.
 * Solo consulta cuando el modal está abierto.
 */
export function ReinspectionDetailModal({
  open,
  reinspectionId,
  onClose,
}: ReinspectionDetailModalProps) {
  const query = useCompatReinspection(
    open ? (reinspectionId ?? undefined) : undefined,
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Detalle de la reinspección"
      description="Consulta devuelta por GET /reinspections/{id}."
    >
      {query.isPending ? (
        <LoadingState label="Cargando detalle de la reinspección…" />
      ) : null}
      {query.isError ? (
        <ErrorState
          message="No fue posible obtener el detalle de la reinspección."
          onRetry={() => void query.refetch()}
        />
      ) : null}
      {query.data ? (
        <dl className={styles.detailList}>
          <div>
            <dt>Plan</dt>
            <dd>
              {query.data.planCode ?? query.data.planId} ·{" "}
              {query.data.lineName ?? "Línea"}
            </dd>
          </div>
          <div>
            <dt>Operario</dt>
            <dd>{query.data.operatorName ?? query.data.operatorId}</dd>
          </div>
          <div>
            <dt>Estado</dt>
            <dd>{query.data.status}</dd>
          </div>
          <div>
            <dt>Solicitada</dt>
            <dd>{formatDateTime(query.data.createdAt)}</dd>
          </div>
          {query.data.closedAt ? (
            <div>
              <dt>Resuelta</dt>
              <dd>{formatDateTime(query.data.closedAt)}</dd>
            </div>
          ) : null}
          {query.data.supportTechnicianName ? (
            <div>
              <dt>Apoyo técnico</dt>
              <dd>{query.data.supportTechnicianName}</dd>
            </div>
          ) : null}
          {query.data.resolverTechnicianName ? (
            <div>
              <dt>Técnico resolutor</dt>
              <dd>{query.data.resolverTechnicianName}</dd>
            </div>
          ) : null}
          {query.data.taskTitle ? (
            <div className={styles.detailWide}>
              <dt>Tarea</dt>
              <dd>{query.data.taskTitle}</dd>
            </div>
          ) : null}
          <div className={styles.detailWide}>
            <dt>Motivo</dt>
            <dd>{query.data.reason}</dd>
          </div>
          {query.data.result ? (
            <div className={styles.detailWide}>
              <dt>Resultado</dt>
              <dd>{query.data.result}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
    </Modal>
  );
}
