/**
 * Gráfico de área del histórico agregado por métrica y lista de estado operativo de hasta seis sistemas con sparklines.
 */

import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { Badge } from "#/shared/components/Badge";
import { SystemStatusBadge } from "#/shared/components/DomainBadge";
import { AreaChart } from "#/shared/components/charts/AreaChart";
import { Sparkline } from "#/shared/components/charts/Sparkline";
import { SENSOR_METRIC_LABELS, type SensorMetric } from "#/shared/types/domain";
import { formatRelative } from "#/shared/utils/formatRelative";
import type { EquipmentStatus } from "#/shared/types/domain";
import type { SensorSeries, SensorRange } from "../../domain/entities/sensorSeries";
import {
  METRIC_COLORS,
  RANGE_LABELS,
  type ChartPoint,
} from "../utils/sensorPresentation";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensors.module.css";

interface SensorStatusSystem {
  id: string;
  name: string;
  lineName: string;
  status: EquipmentStatus;
  statusUpdatedAt: Date;
}

interface SensorHistoryChartsProps {
  metric: SensorMetric;
  range: SensorRange;
  chartTitle: string;
  unit: string;
  chartData: ChartPoint[];
  metricSeries: SensorSeries[];
  systemStatus: SensorStatusSystem[];
  isFetching: boolean;
}

/**
 * Histórico y estado de sistemas.
 *
 * @param props - `metric`, `range`, `chartTitle`, `unit`, `chartData`, `metricSeries`, `systemStatus` e `isFetching`.
 */
export function SensorHistoryCharts({
  metric,
  range,
  chartTitle,
  unit,
  chartData,
  metricSeries,
  systemStatus,
  isFetching,
}: SensorHistoryChartsProps) {
  return (
    <div className={styles.sensorGrid}>
      <section className={sharedStyles.panel}>
        <div className={sharedStyles.panelHeader}>
          <div>
            <h2 className={sharedStyles.panelTitle}>
              {SENSOR_METRIC_LABELS[metric]} · {chartTitle}
            </h2>
            <p className={sharedStyles.panelSubtitle}>
              {RANGE_LABELS[range]} · promedio agregado. Unidad: {unit}.
            </p>
          </div>
          {isFetching ? (
            <Loader2
              size={15}
              className="spin"
              aria-label="Actualizando histórico"
            />
          ) : (
            <Badge tone="neutral">{RANGE_LABELS[range]}</Badge>
          )}
        </div>
        <div className={sharedStyles.panelBody}>
          <AreaChart
            data={chartData}
            ariaLabel={`Serie histórica de ${SENSOR_METRIC_LABELS[metric].toLowerCase()} de ${chartTitle}`}
            suffix={unit === "°C" ? "°" : ""}
            color={METRIC_COLORS[metric]}
            height={300}
          />
        </div>
      </section>

      <section className={sharedStyles.panel}>
        <div className={sharedStyles.panelHeader}>
          <div>
            <h2 className={sharedStyles.panelTitle}>Estado operativo</h2>
            <p className={sharedStyles.panelSubtitle}>
              Frescura y tendencia reciente por sistema.
            </p>
          </div>
          <Link to="/systems" className={styles.panelLink}>
            Ver sistemas <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </div>
        <div className={sharedStyles.panelBody}>
          <ul className={styles.statusList}>
            {systemStatus.slice(0, 6).map((item) => {
              const systemSeries = metricSeries.find(
                (seriesItem) => seriesItem.systemId === item.id,
              );
              return (
                <li key={item.id}>
                  <div className={styles.statusInfo}>
                    <strong>{item.name}</strong>
                    <small>
                      {item.lineName} · {formatRelative(item.statusUpdatedAt)}
                    </small>
                  </div>
                  {systemSeries ? (
                    <Sparkline
                      values={systemSeries.points
                        .slice(-14)
                        .map((point) => point.value)}
                      label={`Tendencia reciente de ${item.name}`}
                      color={METRIC_COLORS[metric]}
                    />
                  ) : null}
                  <SystemStatusBadge status={item.status} />
                </li>
              );
            })}
            {systemStatus.length === 0 ? (
              <li className={styles.emptyStatus}>
                No hay sistemas para los filtros.
              </li>
            ) : null}
          </ul>
        </div>
      </section>
    </div>
  );
}
