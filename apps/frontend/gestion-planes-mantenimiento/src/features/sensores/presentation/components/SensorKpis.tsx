/**
 * Tarjetas de KPI con la última lectura de cada métrica del sistema enfocado, su estado y el conteo de sistemas con alerta.
 */

import { TriangleAlert } from "lucide-react";
import { SENSOR_METRIC_LABELS } from "#/shared/types/domain";
import { formatNumber } from "#/shared/utils/formatNumber";
import { SENSOR_METRIC_UNITS } from "../../domain/entities/sensorMetrics";
import type { LiveSensorSystem } from "../../domain/entities/sensorSeries";
import { METRIC_ICONS, SENSOR_METRICS, STATUS_META } from "../utils/sensorPresentation";
import styles from "../styles/sensors.module.css";

interface SensorKpisProps {
  focusedSystemName: string | undefined;
  focusedLiveSystem: LiveSensorSystem | undefined;
  liveRowsCount: number;
  liveAlerts: number;
  liveIsError: boolean;
  updatedLabel: string;
}

/**
 * KPIs de sensores.
 *
 * @param props - `focusedSystemName`, `focusedLiveSystem`, `liveRowsCount`, `liveAlerts`, `liveIsError` y `updatedLabel`.
 */
export function SensorKpis({
  focusedSystemName,
  focusedLiveSystem,
  liveRowsCount,
  liveAlerts,
  liveIsError,
  updatedLabel,
}: SensorKpisProps) {
  return (
    <div className={styles.kpiRow}>
      {SENSOR_METRICS.map((metric) => {
        const Icon = METRIC_ICONS[metric];
        const reading = focusedLiveSystem?.metrics[metric];
        const value = reading?.value;
        const unit = reading?.unit ?? SENSOR_METRIC_UNITS[metric];
        const status = reading?.status;
        return (
          <div className={styles.kpi} key={metric}>
            <span className={styles.kpiIcon}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <div>
              <span>
                {SENSOR_METRIC_LABELS[metric]}
                {focusedSystemName ? ` · ${focusedSystemName}` : ""}
              </span>
              <strong>
                {value === undefined ? "—" : formatNumber(value, 2)}{" "}
                <small>{unit}</small>
              </strong>
              {status ? (
                <span
                  className={styles.kpiStatus}
                  data-tone={STATUS_META[status].tone}
                >
                  {STATUS_META[status].label}
                </span>
              ) : null}
            </div>
          </div>
        );
      })}
      <div className={styles.kpi}>
        <span className={`${styles.kpiIcon} ${styles.kpiWarning}`}>
          <TriangleAlert size={18} aria-hidden="true" />
        </span>
        <div>
          <span>Sistemas con alerta</span>
          <strong>
            {liveAlerts} <small>de {liveRowsCount}</small>
          </strong>
          <span className={styles.kpiLiveNote}>
            {liveIsError ? "Reconectando…" : updatedLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
