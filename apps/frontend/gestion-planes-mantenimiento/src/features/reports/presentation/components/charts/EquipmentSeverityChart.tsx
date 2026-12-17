/**
 * Gráfico de barras horizontales agrupadas por equipo con tres barras (alta, media, baja) y eje superior compartido.
 */

import { CRITICALITY_LABELS } from "#/shared/types/domain";
import { CRITICALITY_COLORS, CRITICALITY_DISPLAY_ORDER } from "./chartTheme";
import type { EquipmentSeverityRow } from "./chartTypes";
import styles from "../../styles/report-charts.module.css";

interface EquipmentSeverityChartProps {
  equipment: EquipmentSeverityRow[];
  title?: string;
}

/**
 * Barras horizontales agrupadas por equipo.
 *
 * Cada equipo muestra tres barras —alta, media y baja— y el eje superior
 * comparte la misma escala para todas las filas.
 */
export function EquipmentSeverityChart({
  equipment,
  title = "Tareas ejecutadas por equipo y criticidad",
}: EquipmentSeverityChartProps) {
  const max = Math.max(
    1,
    ...equipment.flatMap((row) =>
      CRITICALITY_DISPLAY_ORDER.map((criticality) => row.counts[criticality]),
    ),
  );
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) =>
    Math.round(max * fraction),
  );
  const summary = equipment
    .map(
      (row) =>
        `${row.name} (${row.line}): alta ${row.counts.high}, media ${row.counts.medium}, baja ${row.counts.low}`,
    )
    .join("; ");

  return (
    <figure
      className={styles.equipmentChart}
      role="img"
      aria-label={`${title}: ${summary || "sin equipos"}`}
    >
      <figcaption className={styles.chartCaption}>
        <strong>{title}</strong>
        <span className={styles.legend}>
          {CRITICALITY_DISPLAY_ORDER.map((criticality) => (
            <em key={criticality}>
              <i
                className={styles.legendDot}
                style={{ background: CRITICALITY_COLORS[criticality] }}
                aria-hidden="true"
              />
              {CRITICALITY_LABELS[criticality]}
            </em>
          ))}
        </span>
      </figcaption>

      <div className={styles.equipmentAxis} aria-hidden="true">
        <span />
        <div className={styles.equipmentTicks}>
          {ticks.map((tick, index) => (
            <span key={`${tick}-${index}`}>{tick}</span>
          ))}
        </div>
      </div>

      {equipment.length > 0 ? (
        <div className={styles.equipmentRows}>
          {equipment.map((row) => (
            <div
              className={styles.equipmentRow}
              key={`${row.line}-${row.name}`}
            >
              <div className={styles.equipmentName}>
                <strong>{row.name}</strong>
                <small>{row.line}</small>
              </div>
              <div className={styles.equipmentBars}>
                {CRITICALITY_DISPLAY_ORDER.map((criticality) => {
                  const value = row.counts[criticality];
                  return (
                    <div className={styles.equipmentBar} key={criticality}>
                      <span className={styles.equipmentTrack}>
                        <i
                          style={{
                            width: `${Math.max(
                              value ? 2 : 0,
                              (value / max) * 100,
                            )}%`,
                            background: CRITICALITY_COLORS[criticality],
                          }}
                        />
                      </span>
                      <span className={styles.equipmentValue}>{value}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.chartEmpty}>
          No hay equipos con ejecuciones para los filtros seleccionados.
        </p>
      )}

      <p className={styles.chartFootnote}>
        Cada barra acumula las ejecuciones de las tareas del sistema del equipo
        en la línea seleccionada.
      </p>
    </figure>
  );
}
