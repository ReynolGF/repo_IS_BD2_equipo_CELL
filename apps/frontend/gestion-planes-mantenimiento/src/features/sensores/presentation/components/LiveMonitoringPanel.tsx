/**
 * Panel de monitoreo en vivo con selector de sistema, tres tarjetas (temperatura, vibración, presión) y gráficos de los últimos 60 registros.
 */

import { Radio } from "lucide-react";
import { Badge } from "#/shared/components/Badge";
import { AreaChart } from "#/shared/components/charts/AreaChart";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { SENSOR_METRIC_LABELS } from "#/shared/types/domain";
import { formatNumber } from "#/shared/utils/formatNumber";
import { SENSOR_METRIC_UNITS } from "../../domain/entities/sensorMetrics";
import type { LiveSensorSystem } from "../../domain/entities/sensorSeries";
import type { LiveChartPoint } from "../state/liveHistoryStore";
import {
  METRIC_COLORS,
  METRIC_ICONS,
  SENSOR_METRICS,
  STATUS_META,
  liveClockFormatter,
  type ChartPoint,
} from "../utils/sensorPresentation";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensors.module.css";

interface LiveMonitoringPanelProps {
  systemOptions: ReadonlyArray<{ id: string; name: string }>;
  selectedSystemId: string;
  onSelectSystem: (systemId: string) => void;
  focusedLiveSystem: LiveSensorSystem | undefined;
  liveScopeLabel: string;
  updatedLabel: string;
  isPending: boolean;
  isError: boolean;
  isSuccess: boolean;
  onRetry: () => void;
  liveHistory: LiveChartPoint[];
}

/**
 * Monitoreo en vivo por sistema.
 *
 * @param props - `systemOptions`, `selectedSystemId`, `onSelectSystem`, `focusedLiveSystem`, `liveScopeLabel`, `updatedLabel`, estados de consulta, `onRetry` y `liveHistory`.
 */
export function LiveMonitoringPanel({
  systemOptions,
  selectedSystemId,
  onSelectSystem,
  focusedLiveSystem,
  liveScopeLabel,
  updatedLabel,
  isPending,
  isError,
  isSuccess,
  onRetry,
  liveHistory,
}: LiveMonitoringPanelProps) {
  const chartDataFor = (metric: (typeof SENSOR_METRICS)[number]): ChartPoint[] =>
    liveHistory.flatMap((point) => {
      const value = point.values[metric];
      return value === undefined
        ? []
        : [
            {
              label: liveClockFormatter.format(point.timestamp),
              value,
            },
          ];
    });

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Monitoreo en vivo</h2>
          <p className={sharedStyles.panelSubtitle}>
            Temperatura, vibración y presión actualizadas cada segundo. La
            gráfica conserva los últimos 60 registros.
          </p>
        </div>
        <div className={styles.liveHeaderActions}>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Sistema para monitoreo en vivo"
            value={selectedSystemId}
            onChange={(event) => onSelectSystem(event.target.value)}
          >
            {systemOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <Badge tone={isError ? "danger" : "success"} dot>
            <Radio size={12} aria-hidden="true" /> {updatedLabel}
          </Badge>
        </div>
      </div>
      <div className={sharedStyles.panelBody}>
        {isPending ? (
          <LoadingState label="Conectando con los sensores en vivo…" />
        ) : null}
        {isError ? (
          <ErrorState
            message="No fue posible obtener las lecturas en vivo. Se reintentará automáticamente."
            onRetry={onRetry}
          />
        ) : null}
        {isSuccess ? (
          <div className={styles.liveGrid}>
            {SENSOR_METRICS.map((metric) => {
              const Icon = METRIC_ICONS[metric];
              const reading = focusedLiveSystem?.metrics[metric];
              const value = reading?.value;
              const unit = reading?.unit ?? SENSOR_METRIC_UNITS[metric];
              const status = reading?.status;
              return (
                <section className={styles.liveChartCard} key={metric}>
                  <div className={styles.liveChartHeader}>
                    <span className={styles.liveChartTitle}>
                      <Icon size={16} aria-hidden="true" />
                      {SENSOR_METRIC_LABELS[metric]}
                    </span>
                    {status ? (
                      <Badge tone={STATUS_META[status].tone} dot>
                        {STATUS_META[status].label}
                      </Badge>
                    ) : null}
                  </div>
                  <strong className={styles.liveChartValue}>
                    {value === undefined ? "—" : formatNumber(value, 2)}{" "}
                    <small>{unit}</small>
                  </strong>
                  <p className={styles.liveChartScope}>
                    {liveScopeLabel} · últimos 60 registros
                  </p>
                  <AreaChart
                    data={chartDataFor(metric)}
                    ariaLabel={`Serie en vivo de ${SENSOR_METRIC_LABELS[metric].toLowerCase()} de ${liveScopeLabel}`}
                    suffix={unit === "°C" ? "°" : ""}
                    color={METRIC_COLORS[metric]}
                    height={180}
                  />
                </section>
              );
            })}
          </div>
        ) : null}
      </div>
    </section>
  );
}
