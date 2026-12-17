/**
 * Panel con la última lectura recibida de cada tipo de sensor; se refresca según el indicador `live` del contexto de lecturas.
 */

import { useMemo } from "react";
import { Activity, Gauge, Radio, Thermometer } from "lucide-react";
import { Badge } from "#/shared/components/Badge";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { formatNumber } from "#/shared/utils/formatNumber";
import {
  RAW_SENSOR_LABELS,
  RAW_SENSOR_TYPES,
  RAW_SENSOR_UNITS,
  type RawSensorType,
  type SystemReading,
} from "../../domain/entities/sensorReading";
import { useReadingsState } from "../state/readingsContext";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensor-readings.module.css";

function metricIcon(type: RawSensorType) {
  if (type === "temperature") return Thermometer;
  if (type === "vibration") return Activity;
  return Gauge;
}

interface LiveReadingsPanelProps {
  items: SystemReading[] | undefined;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  liveTimestamp: string;
}

/** Panel de últimas lecturas por métrica; se refresca mientras «Tiempo real» está activo. */
export function LiveReadingsPanel({
  items,
  isPending,
  isError,
  onRetry,
  liveTimestamp,
}: LiveReadingsPanelProps) {
  const { live } = useReadingsState();
  const latestByType = useMemo(() => {
    const map = new Map<RawSensorType, SystemReading>();
    for (const reading of items ?? []) {
      if (!map.has(reading.sensorType)) map.set(reading.sensorType, reading);
    }
    return map;
  }, [items]);

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>
            Últimas lecturas recibidas
          </h2>
          <p className={sharedStyles.panelSubtitle}>
            Se actualizan automáticamente cada segundo cuando «Tiempo real»
            está activo. Última respuesta: {liveTimestamp}.
          </p>
        </div>
        <Badge tone={live ? "success" : "neutral"} dot>
          {live ? "En vivo" : "Pausado"}
        </Badge>
      </div>
      <div className={sharedStyles.panelBody}>
        {isPending ? (
          <LoadingState label="Cargando lecturas recientes…" />
        ) : isError ? (
          <ErrorState
            message="No fue posible cargar las lecturas recientes."
            onRetry={onRetry}
          />
        ) : (
          <div className={styles.liveGrid}>
            {RAW_SENSOR_TYPES.map((type) => {
              const reading = latestByType.get(type);
              const Icon = metricIcon(type);
              return (
                <article className={styles.liveCard} key={type}>
                  <div className={styles.liveCardHead}>
                    <span className={styles.liveIcon}>
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    <span>{RAW_SENSOR_LABELS[type]}</span>
                    <Radio size={13} aria-hidden="true" />
                  </div>
                  <strong className={styles.liveValue}>
                    {reading ? formatNumber(reading.value, 2) : "Sin dato"}
                    {reading ? (
                      <small>{RAW_SENSOR_UNITS[type]}</small>
                    ) : null}
                  </strong>
                  <span className={styles.liveMeta}>
                    {reading
                      ? `Medida: ${formatDateTime(reading.measuredAt)}`
                      : "Aún no hay lecturas registradas para esta métrica."}
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
