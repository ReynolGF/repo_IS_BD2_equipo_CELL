import { CRITICALITY_LABELS } from "#/shared/types/domain";
import {
  CRITICALITY_COLORS,
  CRITICALITY_DISPLAY_ORDER,
} from "./chartTheme";
import type { PlanSystemDatum, SeverityCounts } from "./chartTypes";
import styles from "../../styles/report-charts.module.css";

interface SystemSeverityChartProps {
  systems: PlanSystemDatum[];
  title?: string;
}

/**
 * Barras verticales agrupadas por sistema dentro de un plan.
 * Cada sistema muestra la cantidad de tareas por criticidad.
 */
export function SystemSeverityChart({
  systems,
  title = "Tareas por sistema y criticidad",
}: SystemSeverityChartProps) {
  const hasCounts = systems.every(
    (system): system is PlanSystemDatum & { counts: SeverityCounts } =>
      system.counts !== null,
  );
  if (!hasCounts) {
    return (
      <p className={styles.chartEmpty}>
        No disponible: el backend no desglosa la criticidad por sistema dentro
        de cada plan.
      </p>
    );
  }
  const max = Math.max(
    1,
    ...systems.flatMap((system) =>
      CRITICALITY_DISPLAY_ORDER.map(
        (criticality) => system.counts[criticality],
      ),
    ),
  );
  const ticks = [
    ...new Set(
      [0, 0.25, 0.5, 0.75, 1].map((fraction) => Math.round(max * fraction)),
    ),
  ];
  const axisTicks = [...ticks].reverse();
  const summary = systems
    .map(
      (system) =>
        `${system.name}: alta ${system.counts.high}, media ${system.counts.medium}, baja ${system.counts.low}`,
    )
    .join("; ");

  return (
    <figure
      className={styles.systemChart}
      role="img"
      aria-label={`${title}: ${summary || "sin sistemas"}`}
    >
      <figcaption className={styles.systemCaption}>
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

      {systems.length > 0 ? (
        <div className={styles.systemFrame}>
          <div className={styles.systemYAxis} aria-hidden="true">
            {axisTicks.map((tick) => (
              <span key={tick}>{tick}</span>
            ))}
          </div>
          <div className={styles.systemPlot}>
            <div className={styles.systemGrid} aria-hidden="true">
              {axisTicks.map((tick) => (
                <i key={tick} />
              ))}
            </div>
            <div className={styles.systemGroups}>
              {systems.map((system) => (
                <div className={styles.systemGroup} key={system.name}>
                  <div className={styles.systemBars}>
                    {CRITICALITY_DISPLAY_ORDER.map((criticality) => {
                      const value = system.counts[criticality];
                      return (
                        <div
                          className={styles.systemBar}
                          key={criticality}
                          style={{
                            height: `${Math.max(
                              value ? 3 : 1,
                              (value / max) * 100,
                            )}%`,
                            background: CRITICALITY_COLORS[criticality],
                          }}
                          title={`${system.name} · ${CRITICALITY_LABELS[criticality]}: ${value}`}
                        >
                          <span className={styles.systemValue}>{value}</span>
                        </div>
                      );
                    })}
                  </div>
                  <span className={styles.systemLabel} title={system.name}>
                    {system.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p className={styles.chartEmpty}>
          El plan no tiene sistemas con tareas.
        </p>
      )}
    </figure>
  );
}
