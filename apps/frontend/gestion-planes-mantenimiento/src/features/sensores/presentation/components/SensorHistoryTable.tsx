/**
 * Tabla de resumen histórico por sistema con última lectura, promedio, máximo, umbral y estado (sobre umbral/normal); cada fila abre el detalle del sistema.
 */

import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { SENSOR_METRIC_LABELS, type SensorMetric } from "#/shared/types/domain";
import { formatNumber } from "#/shared/utils/formatNumber";
import type { SensorSeries } from "../../domain/entities/sensorSeries";
import { average } from "../utils/sensorPresentation";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensors.module.css";

interface SensorHistoryTableProps {
  series: SensorSeries[];
  metric: SensorMetric;
  unit: string;
  onSelectSystem: (systemId: string) => void;
}

/**
 * Resumen histórico por sistema.
 *
 * @param props - `series`, `metric`, `unit` y `onSelectSystem(systemId)`.
 */
export function SensorHistoryTable({
  series,
  metric,
  unit,
  onSelectSystem,
}: SensorHistoryTableProps) {
  const columns: Column<SensorSeries>[] = [
    {
      key: "system",
      header: "Sistema",
      accessor: (item) => item.systemName,
      sortable: true,
      render: (item) => (
        <div className={styles.systemCell}>
          <strong>{item.systemName}</strong>
          <small>{item.lineName}</small>
        </div>
      ),
    },
    {
      key: "latest",
      header: `Última lectura (${unit})`,
      accessor: (item) => item.points.at(-1)?.value ?? 0,
      sortable: true,
      align: "right",
      render: (item) => {
        const value = item.points.at(-1)?.value ?? 0;
        return (
          <span className={styles.valueCell}>
            {formatNumber(value, 2)} {item.unit}
          </span>
        );
      },
    },
    {
      key: "average",
      header: `Promedio (${unit})`,
      accessor: (item) => average(item.points.map((point) => point.value)),
      sortable: true,
      align: "right",
      render: (item) =>
        formatNumber(average(item.points.map((point) => point.value)), 2),
    },
    {
      key: "max",
      header: `Máximo (${unit})`,
      accessor: (item) =>
        item.points.length > 0
          ? Math.max(...item.points.map((point) => point.value))
          : 0,
      sortable: true,
      align: "right",
      render: (item) =>
        formatNumber(
          item.points.length > 0
            ? Math.max(...item.points.map((point) => point.value))
            : 0,
          2,
        ),
    },
    {
      key: "threshold",
      header: `Umbral (${unit})`,
      accessor: (item) => item.threshold,
      sortable: true,
      align: "right",
      render: (item) => formatNumber(item.threshold, 2),
    },
    {
      key: "state",
      header: "Estado",
      accessor: (item) =>
        (item.points.at(-1)?.value ?? 0) > item.threshold ? "sobre" : "normal",
      sortable: true,
      render: (item) => {
        const over = (item.points.at(-1)?.value ?? 0) > item.threshold;
        return (
          <Badge tone={over ? "danger" : "success"} dot>
            {over ? "Sobre umbral" : "Normal"}
          </Badge>
        );
      },
    },
  ];

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>
            Resumen histórico por sistema
          </h2>
          <p className={sharedStyles.panelSubtitle}>
            Última lectura, promedio, máximo y umbral de la ventana. Toca una
            fila para ver el detalle del sistema.
          </p>
        </div>
        <Badge tone="neutral">{series.length} series</Badge>
      </div>
      <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
        <DataTable
          rows={series}
          columns={columns}
          getRowId={(item) => item.id}
          caption={`Resumen histórico de ${SENSOR_METRIC_LABELS[metric]}`}
          initialSort={{ key: "latest", direction: "desc" }}
          emptyMessage="No hay lecturas para la ventana seleccionada."
          onRowClick={(item) => onSelectSystem(item.systemId)}
        />
      </div>
    </section>
  );
}
