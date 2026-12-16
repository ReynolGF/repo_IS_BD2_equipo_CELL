/**
 * Panel reutilizable para mostrar estadísticas agrupadas por sistema o por línea (sistema, sensor, periodo, cantidad, mín, máx y promedio).
 */

import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { formatNumber } from "#/shared/utils/formatNumber";
import {
  RAW_SENSOR_LABELS,
  type ReadingStatsRow,
} from "../../domain/entities/sensorReading";
import { useReadingsState } from "../state/readingsContext";
import { GRANULARITY_LABELS } from "../utils/readingLabels";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensor-readings.module.css";

interface ReadingStatsPanelProps {
  title: string;
  scopeName: string;
  caption: string;
  emptyMessage: string;
  errorMessage: string;
  rows: ReadingStatsRow[] | undefined;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  systemName: (id: string) => string;
}

/** Panel reutilizable de estadísticas agrupadas (por sistema o por línea). */
export function ReadingStatsPanel({
  title,
  scopeName,
  caption,
  emptyMessage,
  errorMessage,
  rows,
  isPending,
  isError,
  onRetry,
  systemName,
}: ReadingStatsPanelProps) {
  const { granularity } = useReadingsState();

  const statsColumns: Column<ReadingStatsRow>[] = [
    {
      key: "system",
      header: "Sistema",
      accessor: (row) => systemName(row.idSystem),
      sortable: true,
      render: (row) => (
        <div className={styles.statSystem}>
          <strong>{systemName(row.idSystem)}</strong>
          <small>{row.idSystem}</small>
        </div>
      ),
    },
    {
      key: "sensor",
      header: "Sensor",
      accessor: (row) => row.sensorType,
      sortable: true,
      render: (row) => (
        <Badge tone="info">{RAW_SENSOR_LABELS[row.sensorType]}</Badge>
      ),
    },
    {
      key: "period",
      header: "Período",
      accessor: (row) => row.periodStart ?? new Date(0),
      sortable: true,
      render: (row) =>
        row.periodStart ? formatDateTime(row.periodStart) : "Todo el período",
    },
    {
      key: "count",
      header: "Lecturas",
      accessor: (row) => row.count,
      sortable: true,
      align: "right",
    },
    {
      key: "min",
      header: "Mín.",
      accessor: (row) => row.min,
      sortable: true,
      align: "right",
      render: (row) => formatNumber(row.min, 2),
    },
    {
      key: "max",
      header: "Máx.",
      accessor: (row) => row.max,
      sortable: true,
      align: "right",
      render: (row) => formatNumber(row.max, 2),
    },
    {
      key: "avg",
      header: "Promedio",
      accessor: (row) => row.avg,
      sortable: true,
      align: "right",
      render: (row) => formatNumber(row.avg, 2),
    },
  ];

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>{title}</h2>
          <p className={sharedStyles.panelSubtitle}>
            {GRANULARITY_LABELS[granularity]} · {scopeName}
          </p>
        </div>
        <Badge tone="neutral">{rows?.length ?? 0} grupos</Badge>
      </div>
      <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
        {isPending ? (
          <LoadingState label="Calculando estadísticas…" />
        ) : isError ? (
          <ErrorState message={errorMessage} onRetry={onRetry} />
        ) : (
          <DataTable
            rows={rows ?? []}
            columns={statsColumns}
            getRowId={(row) =>
              `${row.idSystem}-${row.sensorType}-${row.periodStart?.toISOString() ?? "all"}`
            }
            caption={caption}
            emptyMessage={emptyMessage}
          />
        )}
      </div>
    </section>
  );
}
