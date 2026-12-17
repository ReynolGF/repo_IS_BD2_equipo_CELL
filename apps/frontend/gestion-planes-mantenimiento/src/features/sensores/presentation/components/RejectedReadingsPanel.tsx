/**
 * Tabla de lecturas rechazadas por el backend para el sistema seleccionado (fecha de recepción, motivo y contenido original).
 */

import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { EmptyState } from "#/shared/components/EmptyState";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import type {
  RejectedReading,
  RejectedReadingsPage,
} from "../../domain/entities/sensorReading";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensor-readings.module.css";

interface RejectedReadingsPanelProps {
  data: RejectedReadingsPage | undefined;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
}

/** Tabla de lecturas rechazadas por el backend para el sistema seleccionado. */
export function RejectedReadingsPanel({
  data,
  isPending,
  isError,
  onRetry,
}: RejectedReadingsPanelProps) {
  const rejectedColumns: Column<RejectedReading>[] = [
    {
      key: "receivedAt",
      header: "Recibida",
      accessor: (row) => row.receivedAt,
      sortable: true,
      render: (row) => formatDateTime(row.receivedAt),
    },
    {
      key: "reason",
      header: "Motivo de rechazo",
      accessor: (row) => row.reason,
      render: (row) => (
        <span className={styles.rejectReason}>{row.reason}</span>
      ),
    },
    {
      key: "raw",
      header: "Contenido original",
      accessor: (row) => row.raw,
      render: (row) => <code className={styles.rawCode}>{row.raw}</code>,
    },
  ];

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Lecturas rechazadas</h2>
          <p className={sharedStyles.panelSubtitle}>
            Registros descartados por el backend para el sistema seleccionado.
          </p>
        </div>
        <Badge tone="neutral">{data?.total ?? 0} rechazadas</Badge>
      </div>
      <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
        {isPending ? (
          <LoadingState label="Cargando lecturas rechazadas…" />
        ) : isError ? (
          <ErrorState
            message="No fue posible cargar las lecturas rechazadas."
            onRetry={onRetry}
          />
        ) : data && data.items.length > 0 ? (
          <DataTable
            rows={data.items}
            columns={rejectedColumns}
            getRowId={(row) =>
              `${row.receivedAt.toISOString()}-${row.reason}-${row.raw.slice(0, 16)}`
            }
            caption="Lecturas rechazadas del sistema"
            initialSort={{ key: "receivedAt", direction: "desc" }}
            emptyMessage="No hay lecturas rechazadas."
          />
        ) : (
          <EmptyState
            title="Sin lecturas rechazadas"
            description="Las lecturas inválidas enviadas al backend aparecerán aquí."
          />
        )}
      </div>
    </section>
  );
}
