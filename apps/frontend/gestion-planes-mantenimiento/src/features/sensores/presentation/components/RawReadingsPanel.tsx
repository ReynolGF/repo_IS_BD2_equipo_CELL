/**
 * Tabla paginada de lecturas crudas del sistema seleccionado, con selector de tamaño de página y paginación anterior/siguiente sobre el reducer de lecturas.
 */

import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { EmptyState } from "#/shared/components/EmptyState";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { formatNumber } from "#/shared/utils/formatNumber";
import {
  RAW_SENSOR_LABELS,
  RAW_SENSOR_UNITS,
  type SystemReading,
  type SystemReadingsPage,
} from "../../domain/entities/sensorReading";
import { useReadingsDispatch, useReadingsState } from "../state/readingsContext";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensor-readings.module.css";

interface RawReadingsPanelProps {
  selectedSystemName: string | undefined;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  page: SystemReadingsPage | undefined;
}

/** Tabla paginada de lecturas crudas del sistema seleccionado. */
export function RawReadingsPanel({
  selectedSystemName,
  isPending,
  isError,
  onRetry,
  page,
}: RawReadingsPanelProps) {
  const { limit, offset } = useReadingsState();
  const dispatch = useReadingsDispatch();

  const readingColumns: Column<SystemReading>[] = [
    {
      key: "measuredAt",
      header: "Medida",
      accessor: (row) => row.measuredAt,
      sortable: true,
      render: (row) => formatDateTime(row.measuredAt),
    },
    {
      key: "sensorType",
      header: "Sensor",
      accessor: (row) => row.sensorType,
      sortable: true,
      render: (row) => (
        <Badge tone="info">{RAW_SENSOR_LABELS[row.sensorType]}</Badge>
      ),
    },
    {
      key: "value",
      header: "Valor",
      accessor: (row) => row.value,
      sortable: true,
      align: "right",
      render: (row) => (
        <strong className={styles.readingValue}>
          {formatNumber(row.value, 2)} {RAW_SENSOR_UNITS[row.sensorType]}
        </strong>
      ),
    },
  ];

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>
            Lecturas crudas del sistema
          </h2>
          <p className={sharedStyles.panelSubtitle}>
            Últimas lecturas almacenadas para{" "}
            {selectedSystemName ?? "el sistema"}.
          </p>
        </div>
        <div className={styles.panelActions}>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Lecturas por página"
            value={limit}
            onChange={(event) =>
              dispatch({
                type: "limit/selected",
                limit: Number(event.target.value),
              })
            }
          >
            {[20, 50, 100].map((value) => (
              <option key={value} value={value}>
                {value} por página
              </option>
            ))}
          </select>
          <Badge tone="neutral">{page?.total ?? 0} lecturas</Badge>
        </div>
      </div>
      <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
        {isPending ? (
          <LoadingState label="Cargando lecturas crudas…" />
        ) : isError ? (
          <ErrorState
            message="No fue posible cargar las lecturas crudas."
            onRetry={onRetry}
          />
        ) : page && page.items.length > 0 ? (
          <>
            <DataTable
              rows={page.items}
              columns={readingColumns}
              getRowId={(row) =>
                `${row.sensorType}-${row.measuredAt.toISOString()}`
              }
              caption={`Lecturas crudas de ${selectedSystemName ?? "sistema"}`}
              initialSort={{ key: "measuredAt", direction: "desc" }}
              emptyMessage="El sistema no tiene lecturas para los filtros."
            />
            <div className={styles.pager}>
              <span>
                Mostrando {offset + 1}–
                {Math.min(offset + limit, page.total)} de {page.total}
              </span>
              <div className={styles.pagerActions}>
                <Button
                  variant="secondary"
                  size="small"
                  disabled={offset === 0}
                  onClick={() =>
                    dispatch({
                      type: "offset/changed",
                      offset: Math.max(0, offset - limit),
                    })
                  }
                >
                  Anterior
                </Button>
                <Button
                  variant="secondary"
                  size="small"
                  disabled={offset + limit >= page.total}
                  onClick={() =>
                    dispatch({
                      type: "offset/changed",
                      offset: offset + limit,
                    })
                  }
                >
                  Siguiente
                </Button>
              </div>
            </div>
          </>
        ) : (
          <EmptyState
            title="Sin lecturas crudas"
            description="Cuando el simulador automático o la ingesta envíen lecturas aparecerán aquí."
          />
        )}
      </div>
    </section>
  );
}
