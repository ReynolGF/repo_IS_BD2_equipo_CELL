/**
 * Barra de filtros de lecturas: línea, sistema, tipo de sensor, granularidad de estadísticas e interruptor de tiempo real (1 s).
 */

import {
  RAW_SENSOR_LABELS,
  RAW_SENSOR_TYPES,
  type RawSensorType,
  type ReadingGranularity,
} from "../../domain/entities/sensorReading";
import { useReadingsDispatch, useReadingsState } from "../state/readingsContext";
import { GRANULARITY_LABELS } from "../utils/readingLabels";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensor-readings.module.css";

interface ReadingsFiltersProps {
  lines: Array<{ id: string; name: string }>;
  lineSystems: Array<{ id: string; name: string }>;
  selectedSystem:
    | { name: string; lineName: string }
    | undefined;
  canRead: boolean;
}

/** Barra de filtros de la página de lecturas (línea, sistema, sensor, agrupación y tiempo real). */
export function ReadingsFilters({
  lines,
  lineSystems,
  selectedSystem,
  canRead,
}: ReadingsFiltersProps) {
  const state = useReadingsState();
  const dispatch = useReadingsDispatch();

  return (
    <div className={sharedStyles.toolbar}>
      <div className={sharedStyles.toolbarGroup}>
        <select
          className="select"
          style={{ width: "auto" }}
          aria-label="Seleccionar línea"
          value={state.lineId}
          onChange={(event) =>
            dispatch({ type: "line/selected", lineId: event.target.value })
          }
        >
          {lines.map((line) => (
            <option key={line.id} value={line.id}>
              {line.name}
            </option>
          ))}
        </select>
        <select
          className="select"
          style={{ width: "auto", minWidth: 210 }}
          aria-label="Seleccionar sistema"
          value={state.systemId}
          onChange={(event) =>
            dispatch({ type: "system/selected", systemId: event.target.value })
          }
        >
          {lineSystems.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <select
          className="select"
          style={{ width: "auto" }}
          aria-label="Filtrar por tipo de sensor"
          value={state.sensorType}
          onChange={(event) =>
            dispatch({
              type: "sensorType/selected",
              sensorType: event.target.value as "" | RawSensorType,
            })
          }
        >
          <option value="">Todos los sensores</option>
          {RAW_SENSOR_TYPES.map((type) => (
            <option key={type} value={type}>
              {RAW_SENSOR_LABELS[type]}
            </option>
          ))}
        </select>
        <select
          className="select"
          style={{ width: "auto" }}
          aria-label="Agrupación de estadísticas"
          value={state.granularity}
          onChange={(event) =>
            dispatch({
              type: "granularity/selected",
              granularity: event.target.value as ReadingGranularity,
            })
          }
        >
          {(Object.keys(GRANULARITY_LABELS) as ReadingGranularity[]).map(
            (value) => (
              <option key={value} value={value}>
                {GRANULARITY_LABELS[value]}
              </option>
            ),
          )}
        </select>
        {canRead ? (
          <label className={styles.liveToggle}>
            <input
              type="checkbox"
              checked={state.live}
              onChange={(event) =>
                dispatch({ type: "live/toggled", live: event.target.checked })
              }
            />
            Tiempo real (1 s)
          </label>
        ) : null}
      </div>
      <span className={styles.filterSummary}>
        {selectedSystem
          ? `${selectedSystem.name} · ${selectedSystem.lineName}`
          : "Selecciona un sistema"}
      </span>
    </div>
  );
}
