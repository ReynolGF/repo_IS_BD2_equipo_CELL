/**
 * Barra de filtros de la vista de sensores: línea, sistema para histórico, ventana temporal y métrica (control segmentado).
 */

import { Segmented } from "#/shared/components/Segmented";
import { SENSOR_METRIC_LABELS } from "#/shared/types/domain";
import sharedStyles from "#/shared/styles/components.module.css";
import {
  METRIC_ICONS,
  RANGE_LABELS,
  RANGE_OPTIONS,
  type SensorsSearch,
} from "../utils/sensorPresentation";

interface SensorFiltersProps {
  search: SensorsSearch;
  lineOptions: Array<[string, string]>;
  systemOptions: ReadonlyArray<{ id: string; name: string }>;
  onSearchChange: (patch: Partial<SensorsSearch>) => void;
}

const METRIC_OPTIONS = (
  ["temperature", "vibration", "pressure"] as const
).map((metric) => {
  const Icon = METRIC_ICONS[metric];
  return {
    value: metric,
    label: SENSOR_METRIC_LABELS[metric],
    icon: <Icon size={14} />,
  };
});

/**
 * Filtros de sensores.
 *
 * @param props - `search`, `lineOptions`, `systemOptions` y `onSearchChange`.
 * Al cambiar la línea limpia el sistema seleccionado.
 */
export function SensorFilters({
  search,
  lineOptions,
  systemOptions,
  onSearchChange,
}: SensorFiltersProps) {
  return (
    <div className={sharedStyles.toolbar}>
      <div className={sharedStyles.toolbarGroup}>
        <select
          className="select"
          style={{ width: "auto" }}
          aria-label="Filtrar por línea"
          value={search.line}
          onChange={(event) =>
            onSearchChange({ line: event.target.value, system: "" })
          }
        >
          <option value="">Todas las líneas</option>
          {lineOptions.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <select
          className="select"
          style={{ width: "auto" }}
          aria-label="Filtrar histórico por sistema"
          value={search.system}
          onChange={(event) => onSearchChange({ system: event.target.value })}
        >
          <option value="">Todos los sistemas (histórico)</option>
          {systemOptions.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <select
          className="select"
          style={{ width: "auto" }}
          aria-label="Ventana histórica"
          value={search.range}
          onChange={(event) =>
            onSearchChange({
              range: event.target.value as SensorsSearch["range"],
            })
          }
        >
          {RANGE_OPTIONS.map((range) => (
            <option key={range} value={range}>
              {RANGE_LABELS[range]}
            </option>
          ))}
        </select>
      </div>
      <div className={sharedStyles.toolbarGroup}>
        <Segmented
          value={search.metric}
          label="Métrica del histórico"
          onChange={(metric) => onSearchChange({ metric })}
          options={METRIC_OPTIONS}
        />
      </div>
    </div>
  );
}
